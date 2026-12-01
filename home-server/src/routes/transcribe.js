import { Router } from 'express';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { db } from '../db.js';
import { consumeUploadedFile } from './uploads.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../data/uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MAX_GUEST_BYTES = 100 * 1024 * 1024; // 100 MB (solo audio)
const MAX_USER_BYTES = Number(process.env.MAX_UPLOAD_GB || 4) * 1024 * 1024 * 1024; // 4 GB por defecto (audio o video)
const MAX_GUEST_SECONDS = 15 * 60; // 15 min
const MAX_USER_SECONDS = 30 * 60; // 30 min
const MAX_PRO_SECONDS = 50 * 60; // 50 min (Plan Transcripciones Pro)
const MAX_ADMIN_SECONDS = 12 * 60 * 60; // 12 horas (sin límite práctico para Admin)

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: MAX_USER_BYTES },
});

const router = Router();

// Cola secuencial de 1 tarea a la vez para proteger la VRAM de la GPU (GTX 1060 6GB)
const jobQueue = [];
let isWorkerBusy = false;

const DAILY_GUEST_LIMIT = 3; // máx 3 de hasta 15 min cada 24h por IP
const DAILY_USER_LIMIT = 3; // máx 3 de hasta 30 min cada 24h por cuenta
const DAILY_IP_SAFETY_CAP = 6; // techo por IP (por si crean múltiples cuentas desde la misma red)

function getUserActivePlan(user) {
  if (!user?.sub) return 'free';
  const row = db.prepare('SELECT role, plan_id, plan_expires_at FROM users WHERE id = ?').get(user.sub);
  if (!row) return 'free';
  if (row.role === 'admin') return 'admin';
  if (row.plan_id && row.plan_id !== 'free') {
    if (!row.plan_expires_at || new Date(row.plan_expires_at).getTime() > Date.now()) {
      return row.plan_id;
    }
  }
  return 'free';
}

function check24hQuota(user, clientIp) {
  const activePlan = getUserActivePlan(user);
  if (activePlan === 'admin') {
    return { allowed: true, activePlan };
  }
  if (activePlan === 'transcripciones-pro') {
    const monthSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const proRow = db
      .prepare(`SELECT COUNT(*) as total FROM transcription_jobs WHERE user_id = ? AND status != 'failed' AND created_at >= ?`)
      .get(user.sub, monthSince);
    if (proRow.total >= 30) {
      return { allowed: false, oldest: null, limit: 30, isGuest: false, activePlan };
    }
    return { allowed: true, activePlan };
  }

  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  if (!user) {
    const row = db
      .prepare(
        `SELECT COUNT(*) as total, MIN(created_at) as oldest
         FROM transcription_jobs
         WHERE client_ip = ? AND (user_id IS NULL OR user_id = '') AND status != 'failed' AND created_at >= ?`
      )
      .get(clientIp, sinceIso);

    if (row.total >= DAILY_GUEST_LIMIT) {
      return {
        allowed: false,
        oldest: row.oldest,
        limit: DAILY_GUEST_LIMIT,
        isGuest: true,
      };
    }
    return { allowed: true };
  }

  const userRow = db
    .prepare(
      `SELECT COUNT(*) as total, MIN(created_at) as oldest
       FROM transcription_jobs
       WHERE user_id = ? AND status != 'failed' AND created_at >= ?`
    )
    .get(user.sub, sinceIso);

  if (userRow.total >= DAILY_USER_LIMIT) {
    return {
      allowed: false,
      oldest: userRow.oldest,
      limit: DAILY_USER_LIMIT,
      isGuest: false,
    };
  }

  const ipRow = db
    .prepare(
      `SELECT COUNT(*) as total, MIN(created_at) as oldest
       FROM transcription_jobs
       WHERE client_ip = ? AND status != 'failed' AND created_at >= ?`
    )
    .get(clientIp, sinceIso);

  if (ipRow.total >= DAILY_IP_SAFETY_CAP) {
    return {
      allowed: false,
      oldest: ipRow.oldest,
      limit: DAILY_IP_SAFETY_CAP,
      isGuest: false,
    };
  }

  return { allowed: true };
}

function formatRemainingTime(oldestIso) {
  if (!oldestIso) return '24 horas';
  const resetAt = new Date(oldestIso).getTime() + 24 * 60 * 60 * 1000;
  const diffMs = Math.max(60 * 1000, resetAt - Date.now());
  const hrs = Math.floor(diffMs / (60 * 60 * 1000));
  const mins = Math.ceil((diffMs % (60 * 60 * 1000)) / (60 * 1000));
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins} min`;
}

function getOptionalUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'synor_dev_jwt_secret_2026_local');
  } catch {
    return null;
  }
}

function isVideoFile(file) {
  const mime = (file.mimetype || '').toLowerCase();
  if (mime.startsWith('video/')) return true;
  const ext = path.extname(file.originalname || '').toLowerCase();
  return ['.mp4', '.mov', '.mkv', '.avi', '.flv', '.wmv', '.m4v'].includes(ext);
}

function updateJob(id, fields) {
  const now = new Date().toISOString();
  const sets = [];
  const values = [];
  for (const [k, v] of Object.entries(fields)) {
    sets.push(`${k} = ?`);
    values.push(v);
  }
  sets.push('updated_at = ?');
  values.push(now, id);
  db.prepare(`UPDATE transcription_jobs SET ${sets.join(', ')} WHERE id = ?`).run(...values);
}

async function getMediaDurationSeconds(filePath) {
  try {
    const ffprobeBin = process.env.FFPROBE_PATH || 'ffprobe';
    const { stdout } = await execFileAsync(ffprobeBin, [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const secs = parseFloat(stdout.trim());
    return Number.isFinite(secs) ? secs : 0;
  } catch {
    return 0;
  }
}

async function extractAudioWithFfmpeg(inputPath, wavPath) {
  const ffmpegBin = process.env.FFMPEG_PATH || 'ffmpeg';
  await execFileAsync(ffmpegBin, [
    '-y',
    '-i',
    inputPath,
    '-vn',
    '-acodec',
    'pcm_s16le',
    '-ar',
    '16000',
    '-ac',
    '1',
    wavPath,
  ]);
}

async function transcribeWithWorkerAsync(jobId, wavPath, lang) {
  const workerUrl = process.env.WHISPER_WORKER_URL?.trim().replace(/\/+$/, '');
  if (!workerUrl) return null;

  const fileBlob = await fs.openAsBlob(wavPath, { type: 'audio/wav' });
  const formData = new FormData();
  formData.append('audio', fileBlob, 'meeting-audio.wav');
  if (lang) formData.append('language', lang.slice(0, 2));

  const headers = {};
  if (process.env.WHISPER_WORKER_KEY?.trim()) {
    headers['X-Worker-Key'] = process.env.WHISPER_WORKER_KEY.trim();
  }

  const startRes = await fetch(`${workerUrl}/transcribe-async`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const startData = await startRes.json();
  if (!startRes.ok || !startData.jobId) {
    throw new Error(startData?.detail || startData?.error || `Worker HTTP ${startRes.status}`);
  }

  const workerJobId = startData.jobId;

  while (true) {
    await new Promise((r) => setTimeout(r, 900));
    const pollRes = await fetch(`${workerUrl}/jobs/${encodeURIComponent(workerJobId)}`, {
      headers,
    });
    if (!pollRes.ok) {
      throw new Error(`Worker poll HTTP ${pollRes.status}`);
    }
    const pollData = await pollRes.json();
    if (pollData.status === 'failed') {
      throw new Error(pollData.error || 'Worker transcription failed');
    }
    if (pollData.status === 'completed') {
      return pollData.text || '';
    }

    const mappedProgress = Math.min(99, 25 + Math.round(((pollData.progress || 0) * 74) / 100));
    updateJob(jobId, {
      status: 'transcribing',
      stage: 'transcribing',
      progress: mappedProgress,
    });
  }
}

async function processNextInQueue() {
  if (isWorkerBusy || jobQueue.length === 0) return;

  isWorkerBusy = true;
  const { jobId, inputPath, lang, maxSeconds } = jobQueue.shift();
  const wavPath = `${inputPath}.wav`;

  try {
    updateJob(jobId, { status: 'extracting', stage: 'extracting', progress: 10 });

    const duration = await getMediaDurationSeconds(inputPath);
    if (duration > maxSeconds) {
      const maxMins = Math.round(maxSeconds / 60);
      throw new Error(`La duración excede el límite permitido (${maxMins} min).`);
    }

    await extractAudioWithFfmpeg(inputPath, wavPath);

    updateJob(jobId, { status: 'transcribing', stage: 'transcribing', progress: 25 });
    const text = await transcribeWithWorkerAsync(jobId, wavPath, lang);

    if (text === null) {
      throw new Error('WHISPER_WORKER_URL is not configured in home-server/.env');
    }

    updateJob(jobId, {
      status: 'completed',
      stage: 'completed',
      progress: 100,
      result_text: text,
    });
  } catch (err) {
    console.error(`[Transcribe Job ${jobId} Error]`, err.message);
    updateJob(jobId, {
      status: 'failed',
      stage: 'failed',
      error_message: err.message,
    });
  } finally {
    for (const filePath of [inputPath, wavPath]) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (e) { }
    }
    isWorkerBusy = false;
    setImmediate(processNextInQueue);
  }
}

router.post('/', upload.single('media'), (req, res) => {
  const file = req.file || (req.body?.uploadId ? consumeUploadedFile(req.body.uploadId) : null);
  if (!file) {
    return res.status(400).json({ error: 'missing_media_file' });
  }

  const user = getOptionalUser(req);
  const clientIp = (req.headers['cf-connecting-ip'] || req.ip || req.socket?.remoteAddress || 'unknown').toString();
  const cleanupUpload = () => {
    try {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    } catch (e) { }
  };

  // Validaciones según tipo de usuario (Invitado vs Registrado)
  if (!user) {
    if (isVideoFile(file)) {
      cleanupUpload();
      return res.status(403).json({
        error: 'video_requires_auth',
        message: 'Para subir video directo debes iniciar sesión o usar nuestra herramienta gratuita Video a Audio.',
      });
    }
    if (file.size > MAX_GUEST_BYTES) {
      cleanupUpload();
      return res.status(413).json({
        error: 'size_limit_guest',
        message: 'Los invitados pueden subir audio de hasta 100 MB (15 min). Crea una cuenta gratis para subir hasta 30 min / 4 GB.',
      });
    }
  }

  const quota = check24hQuota(user, clientIp);
  if (!quota.allowed) {
    cleanupUpload();
    const waitStr = formatRemainingTime(quota.oldest);
    return res.status(429).json({
      error: quota.isGuest ? 'daily_limit_guest' : 'daily_limit_user',
      message: quota.isGuest
        ? `Alcanzaste el límite de ${quota.limit} transcripciones en 24h como invitado. Crea una cuenta gratis o vuelve en ${waitStr}.`
        : `Alcanzaste tu límite gratuito de ${quota.limit} transcripciones de hasta 30 min en 24h. Tu cupo se renueva en ${waitStr}.`,
    });
  }

  const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const lang = String(req.body?.language || 'es').trim();
  const filename = file.originalname || 'meeting-audio';
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO transcription_jobs (id, user_id, client_ip, filename, language, status, progress, stage, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'queued', 2, 'queued', ?, ?)`
  ).run(jobId, user?.sub || '', clientIp, filename, lang, now, now);

  jobQueue.push({
    jobId,
    inputPath: file.path,
    lang,
    maxSeconds:
      quota.activePlan === 'admin'
        ? MAX_ADMIN_SECONDS
        : quota.activePlan === 'transcripciones-pro'
          ? MAX_PRO_SECONDS
          : user
            ? MAX_USER_SECONDS
            : MAX_GUEST_SECONDS,
  });

  const queuePosition = isWorkerBusy ? jobQueue.length : 1;
  setImmediate(processNextInQueue);

  return res.status(202).json({
    ok: true,
    jobId,
    status: 'queued',
    progress: 2,
    queuePosition,
  });
});

router.get('/jobs/:id', (req, res) => {
  const row = db
    .prepare('SELECT * FROM transcription_jobs WHERE id = ?')
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'job_not_found' });
  }

  const idx = jobQueue.findIndex((item) => item.jobId === row.id);
  const queuePosition = row.status === 'queued' && idx >= 0 ? idx + (isWorkerBusy ? 1 : 0) : 0;

  return res.json({
    id: row.id,
    filename: row.filename,
    language: row.language,
    status: row.status,
    progress: row.progress,
    stage: row.stage,
    queuePosition,
    text: row.status === 'completed' ? row.result_text : '',
    errorMessage: row.error_message || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
});

export default router;

import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { consumeUploadedFile } from './uploads.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../data/uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MAX_VIDEO_BYTES = Number(process.env.MAX_UPLOAD_GB || 4) * 1024 * 1024 * 1024;

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: MAX_VIDEO_BYTES },
});

const router = Router();
const extractJobs = new Map();

async function getDurationSeconds(filePath) {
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
    return Number.isFinite(secs) && secs > 0 ? secs : 0;
  } catch {
    return 0;
  }
}

function runExtractionJob(jobId, inputPath, mp3Path) {
  const ffmpegBin = process.env.FFMPEG_PATH || 'ffmpeg';

  getDurationSeconds(inputPath).then((totalSecs) => {
    const args = [
      '-y',
      '-i',
      inputPath,
      '-vn',
      '-acodec',
      'libmp3lame',
      '-b:a',
      '128k',
      '-progress',
      'pipe:1',
      '-nostats',
      mp3Path,
    ];

    const proc = spawn(ffmpegBin, args);
    let stderrBuf = '';

    proc.stdout.on('data', (chunk) => {
      const lines = chunk.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith('out_time_us=') && totalSecs > 0) {
          const us = parseInt(line.split('=')[1], 10);
          if (Number.isFinite(us)) {
            const secs = us / 1_000_000;
            const pct = Math.min(99, Math.max(5, Math.round((secs / totalSecs) * 100)));
            const job = extractJobs.get(jobId);
            if (job) job.progress = pct;
          }
        }
      }
    });

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString();
    });

    proc.on('close', (code) => {
      // Delete source video right away to free disk space
      try {
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
      } catch (e) {}

      const job = extractJobs.get(jobId);
      if (!job) return;

      if (code === 0 && fs.existsSync(mp3Path)) {
        job.status = 'completed';
        job.progress = 100;
        job.sizeBytes = fs.statSync(mp3Path).size;

        // Auto-limpieza si el usuario cierra la pestaña sin descargar (30 min)
        setTimeout(() => {
          try {
            if (fs.existsSync(mp3Path)) fs.unlinkSync(mp3Path);
          } catch (e) {}
          extractJobs.delete(jobId);
        }, 30 * 60 * 1000);
      } else {
        job.status = 'failed';
        job.errorMessage = stderrBuf.slice(-300) || `FFmpeg exited with code ${code}`;
        try {
          if (fs.existsSync(mp3Path)) fs.unlinkSync(mp3Path);
        } catch (e) {}
      }
    });
  });
}

router.post('/', upload.single('video'), (req, res) => {
  const file = req.file || (req.body?.uploadId ? consumeUploadedFile(req.body.uploadId) : null);
  if (!file) {
    return res.status(400).json({ error: 'missing_video_file' });
  }

  const jobId = `ext-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const inputPath = file.path;
  const mp3Path = `${inputPath}.mp3`;
  const baseName = path
    .basename(file.originalname || 'video', path.extname(file.originalname || ''))
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const downloadName = `${baseName || 'audio'}.mp3`;

  extractJobs.set(jobId, {
    id: jobId,
    status: 'extracting',
    progress: 1,
    mp3Path,
    downloadName,
    sizeBytes: 0,
    errorMessage: '',
  });

  setImmediate(() => runExtractionJob(jobId, inputPath, mp3Path));

  return res.status(202).json({
    ok: true,
    jobId,
    status: 'extracting',
    progress: 1,
  });
});

router.get('/jobs/:id', (req, res) => {
  const job = extractJobs.get(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'job_not_found' });
  }

  return res.json({
    id: job.id,
    status: job.status,
    progress: job.progress,
    filename: job.downloadName,
    sizeBytes: job.sizeBytes,
    errorMessage: job.errorMessage,
  });
});

router.get('/jobs/:id/download', (req, res) => {
  const job = extractJobs.get(req.params.id);
  if (!job || job.status !== 'completed' || !fs.existsSync(job.mp3Path)) {
    return res.status(404).json({ error: 'file_not_ready' });
  }

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Disposition', `attachment; filename="${job.downloadName}"`);

  const stream = fs.createReadStream(job.mp3Path);
  stream.on('close', () => {
    try {
      if (fs.existsSync(job.mp3Path)) fs.unlinkSync(job.mp3Path);
    } catch (e) {}
    extractJobs.delete(job.id);
  });
  stream.pipe(res);
});

export default router;

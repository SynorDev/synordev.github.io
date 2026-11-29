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

const MAX_MEDIA_BYTES = Number(process.env.MAX_UPLOAD_GB || 4) * 1024 * 1024 * 1024;

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: MAX_MEDIA_BYTES },
});

const router = Router();
const splitJobs = new Map();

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

function runFfmpegSegment(ffmpegBin, args, totalSecs, job) {
  return new Promise((resolve) => {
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
            job.progress = pct;
          }
        }
      }
    });

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString();
    });

    proc.on('close', (code) => resolve({ code, stderrBuf }));
  });
}

async function processSplitJob(jobId, inputPath, outDir, baseName, ext, mode, value) {
  const ffmpegBin = process.env.FFMPEG_PATH || 'ffmpeg';
  const job = splitJobs.get(jobId);
  if (!job) return;

  try {
    const totalSecs = await getDurationSeconds(inputPath);
    let segmentSecs = 25 * 60;

    if (mode === 'parts') {
      const parts = Math.min(12, Math.max(2, Number(value) || 2));
      segmentSecs = totalSecs > 0 ? Math.max(10, Math.ceil(totalSecs / parts)) : 15 * 60;
    } else {
      const mins = Math.min(180, Math.max(1, Number(value) || 25));
      segmentSecs = mins * 60;
    }

    const outPattern = path.join(outDir, `${baseName}_parte_%03d${ext}`);

    // Intentar primero con -c copy (ultra rápido, sin pérdida)
    let result = await runFfmpegSegment(
      ffmpegBin,
      [
        '-y',
        '-i',
        inputPath,
        '-f',
        'segment',
        '-segment_time',
        String(segmentSecs),
        '-reset_timestamps',
        '1',
        '-c',
        'copy',
        '-progress',
        'pipe:1',
        '-nostats',
        outPattern,
      ],
      totalSecs,
      job
    );

    // Fallback si el contenedor no permite stream copy limpio
    if (result.code !== 0) {
      result = await runFfmpegSegment(
        ffmpegBin,
        [
          '-y',
          '-i',
          inputPath,
          '-f',
          'segment',
          '-segment_time',
          String(segmentSecs),
          '-reset_timestamps',
          '1',
          '-progress',
          'pipe:1',
          '-nostats',
          outPattern,
        ],
        totalSecs,
        job
      );
    }

    if (result.code !== 0) {
      throw new Error(result.stderrBuf.slice(-300) || `FFmpeg exited with code ${result.code}`);
    }

    const files = fs
      .readdirSync(outDir)
      .sort()
      .map((filename, idx) => {
        const fullPath = path.join(outDir, filename);
        return {
          index: idx,
          filename,
          fullPath,
          sizeBytes: fs.statSync(fullPath).size,
        };
      });

    if (files.length === 0) {
      throw new Error('No se generaron segmentos.');
    }

    job.parts = files;
    job.status = 'completed';
    job.progress = 100;

    // Auto-limpieza a los 30 minutos para no acumular disco
    setTimeout(() => {
      try {
        fs.rmSync(outDir, { recursive: true, force: true });
      } catch (e) {}
      splitJobs.delete(jobId);
    }, 30 * 60 * 1000);
  } catch (err) {
    job.status = 'failed';
    job.errorMessage = err.message;
    try {
      fs.rmSync(outDir, { recursive: true, force: true });
    } catch (e) {}
  } finally {
    try {
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
    } catch (e) {}
  }
}

router.post('/', upload.single('media'), (req, res) => {
  const file = req.file || (req.body?.uploadId ? consumeUploadedFile(req.body.uploadId) : null);
  if (!file) {
    return res.status(400).json({ error: 'missing_media_file' });
  }

  const jobId = `split-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const outDir = path.join(UPLOADS_DIR, jobId);
  fs.mkdirSync(outDir, { recursive: true });

  const original = file.originalname || 'archivo.mp3';
  const ext = path.extname(original) || '.mp3';
  const baseName = path
    .basename(original, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_') || 'archivo';

  const mode = req.body?.mode === 'parts' ? 'parts' : 'minutes';
  const value = req.body?.value || 25;

  splitJobs.set(jobId, {
    id: jobId,
    status: 'splitting',
    progress: 1,
    parts: [],
    errorMessage: '',
  });

  setImmediate(() => {
    processSplitJob(jobId, file.path, outDir, baseName, ext, mode, value);
  });

  return res.status(202).json({ ok: true, jobId, status: 'splitting', progress: 1 });
});

router.get('/jobs/:id', (req, res) => {
  const job = splitJobs.get(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'job_not_found' });
  }

  return res.json({
    id: job.id,
    status: job.status,
    progress: job.progress,
    parts: job.parts.map((p) => ({
      index: p.index,
      filename: p.filename,
      sizeBytes: p.sizeBytes,
    })),
    errorMessage: job.errorMessage,
  });
});

router.get('/jobs/:id/download/:index', (req, res) => {
  const job = splitJobs.get(req.params.id);
  const idx = Number(req.params.index);
  const part = job?.parts?.[idx];

  if (!job || job.status !== 'completed' || !part || !fs.existsSync(part.fullPath)) {
    return res.status(404).json({ error: 'part_not_found' });
  }

  res.setHeader('Content-Disposition', `attachment; filename="${part.filename}"`);
  res.sendFile(part.fullPath);
});

export default router;

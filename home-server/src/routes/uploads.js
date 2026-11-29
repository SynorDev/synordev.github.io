import express, { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../data/uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const CHUNK_SIZE_BYTES = 40 * 1024 * 1024; // 40 MB (< 100 MB límite de Cloudflare Free)
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_GB || 4) * 1024 * 1024 * 1024;
const SESSION_TTL_MS = 60 * 60 * 1000; // 60 min

const uploadSessions = new Map();

function cleanupSession(uploadId) {
  const session = uploadSessions.get(uploadId);
  if (!session) return;
  clearTimeout(session.timeout);
  uploadSessions.delete(uploadId);
  try {
    if (fs.existsSync(session.filePath)) fs.unlinkSync(session.filePath);
  } catch (e) {}
}

/**
 * Consume una sesión de subida por fragmentos y transfiere el archivo al endpoint destino.
 */
export function consumeUploadedFile(uploadId) {
  const session = uploadSessions.get(String(uploadId || '').trim());
  if (!session || !fs.existsSync(session.filePath)) return null;
  clearTimeout(session.timeout);
  uploadSessions.delete(session.id);
  const stats = fs.statSync(session.filePath);
  return {
    path: session.filePath,
    originalname: session.originalname,
    mimetype: session.mimetype,
    size: stats.size,
  };
}

const router = Router();

router.post('/init', (req, res) => {
  const { filename, totalSize, mimeType } = req.body || {};
  const sizeNum = Number(totalSize);
  if (!Number.isFinite(sizeNum) || sizeNum <= 0) {
    return res.status(400).json({ error: 'invalid_total_size', message: 'Tamaño de archivo inválido.' });
  }
  if (sizeNum > MAX_UPLOAD_BYTES) {
    const maxGb = Number(process.env.MAX_UPLOAD_GB || 4);
    return res.status(413).json({
      error: 'file_too_large',
      message: `El archivo excede el límite máximo permitido (${maxGb} GB).`,
    });
  }

  const uploadId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const filePath = path.join(UPLOADS_DIR, uploadId);
  fs.writeFileSync(filePath, '');

  const timeout = setTimeout(() => cleanupSession(uploadId), SESSION_TTL_MS);
  uploadSessions.set(uploadId, {
    id: uploadId,
    filePath,
    originalname: String(filename || 'media').slice(0, 255),
    mimetype: String(mimeType || 'application/octet-stream'),
    totalSize: sizeNum,
    receivedBytes: 0,
    nextIndex: 0,
    timeout,
  });

  return res.status(201).json({
    ok: true,
    uploadId,
    chunkSize: CHUNK_SIZE_BYTES,
  });
});

router.post(
  '/chunk/:uploadId',
  express.raw({ type: 'application/octet-stream', limit: '60mb' }),
  (req, res) => {
    const session = uploadSessions.get(req.params.uploadId);
    if (!session) {
      return res.status(404).json({ error: 'upload_session_not_found', message: 'Sesión de subida expirada o inexistente.' });
    }

    const chunkIndex = Number(req.query.index);
    if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
      return res.status(400).json({ error: 'invalid_chunk_index' });
    }

    // Reintento idempotente del último fragmento ya guardado
    if (chunkIndex === session.nextIndex - 1) {
      return res.json({ ok: true, receivedBytes: session.receivedBytes, nextIndex: session.nextIndex });
    }

    if (chunkIndex !== session.nextIndex) {
      return res.status(409).json({
        error: 'unexpected_chunk_index',
        expected: session.nextIndex,
        received: chunkIndex,
      });
    }

    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (session.receivedBytes + buf.length > MAX_UPLOAD_BYTES) {
      cleanupSession(session.id);
      return res.status(413).json({ error: 'file_too_large' });
    }

    fs.appendFileSync(session.filePath, buf);
    session.receivedBytes += buf.length;
    session.nextIndex += 1;

    return res.json({
      ok: true,
      receivedBytes: session.receivedBytes,
      nextIndex: session.nextIndex,
    });
  }
);

router.delete('/:uploadId', (req, res) => {
  cleanupSession(req.params.uploadId);
  return res.json({ ok: true });
});

export default router;

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedInitialData } from './db.js';
import authRoutes from './routes/auth.js';
import newsRoutes from './routes/news.js';
import transcribeRoutes from './routes/transcribe.js';
import extractAudioRoutes from './routes/extractAudio.js';
import splitMediaRoutes from './routes/splitMedia.js';
import paymentsRoutes from './routes/payments.js';
import uploadsRoutes from './routes/uploads.js';
import aiRoutes from './routes/ai.js';
import newsletterRoutes from './routes/newsletter.js';
import adminRoutes from './routes/admin.js';

seedInitialData();

// Limpia archivos temporales huérfanos en data/uploads al iniciar el servidor
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../data/uploads');
if (fs.existsSync(uploadsDir)) {
  for (const entry of fs.readdirSync(uploadsDir)) {
    try {
      fs.rmSync(path.join(uploadsDir, entry), { recursive: true, force: true });
    } catch (e) {}
  }
}

const app = express();
const PORT = Number(process.env.PORT || 4000);

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
if (!allowedOrigins.includes('https://console.synorcloud.online')) {
  allowedOrigins.push('https://console.synorcloud.online');
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'synorcloud-home-server',
    platform: process.platform,
    timestamp: new Date().toISOString(),
  });
});

const consoleHtmlPath = path.resolve(__dirname, '../console/index.html');

// Si entra por console.synorcloud.online o /console, sirve el Backoffice privado
app.get('/', (req, res, next) => {
  if ((req.hostname || '').toLowerCase() === 'console.synorcloud.online') {
    return res.sendFile(consoleHtmlPath);
  }
  return next();
});
app.get('/console', (req, res) => res.sendFile(consoleHtmlPath));

app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/transcribe', transcribeRoutes);
app.use('/api/extract-audio', extractAudioRoutes);
app.use('/api/split-media', splitMediaRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/admin', adminRoutes);

// Manejador global de errores (incluyendo MulterError)
app.use((err, req, res, next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    const maxGb = Number(process.env.MAX_UPLOAD_GB || 4);
    return res.status(413).json({
      error: 'file_too_large',
      message: `El archivo excede el límite máximo permitido (${maxGb} GB).`,
    });
  }
  console.error('[Server Error]', err?.message || err);
  return res.status(500).json({
    error: 'internal_error',
    message: err?.message || 'Error interno del servidor',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SynorCloud Home Server] Running on http://localhost:${PORT}`);
  console.log(`[SynorCloud Home Server] Platform: ${process.platform} | CORS: ${allowedOrigins.join(', ')}`);
});

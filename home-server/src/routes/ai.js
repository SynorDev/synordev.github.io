import { Router } from 'express';
import { requireAdminOrAgent } from '../middleware/auth.js';
import { formatTranscriptExecutive, generateNewsletterFromDb } from '../services/freellm.js';

const router = Router();

// Público para usuarios de la herramienta Transcripciones
router.post('/format-transcript', async (req, res) => {
  try {
    const { text, language } = req.body || {};
    const result = await formatTranscriptExecutive(text, language);
    return res.json({ ok: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      error: 'ai_format_error',
      message: err.message || 'No se pudo generar el formato empresarial.',
    });
  }
});

// Protegido: Admin JWT o X-Agent-Key (para generar Newsletter desde CMS o agentes)
router.post('/newsletter', requireAdminOrAgent, async (req, res) => {
  try {
    const { limit, language } = req.body || {};
    const result = await generateNewsletterFromDb({ limit, language });
    return res.json({ ok: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      error: 'ai_newsletter_error',
      message: err.message || 'No se pudo generar el newsletter.',
    });
  }
});

export default router;

import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAdminOrAgent } from '../middleware/auth.js';
import { generateNewsletterEmailData } from '../services/freellm.js';
import { buildNewsletterHtml, sendEmail, isMailerConfigured } from '../services/mailer.js';

const router = Router();

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Público: suscribirse al newsletter
router.post('/subscribe', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim().slice(0, 80);

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'invalid_email', message: 'Ingresa un correo electrónico válido.' });
  }

  const now = new Date().toISOString();
  const existing = db.prepare('SELECT id, status, unsubscribe_token FROM newsletter_subscribers WHERE email = ?').get(email);

  if (existing) {
    db.prepare('UPDATE newsletter_subscribers SET status = ?, name = COALESCE(NULLIF(?, \'\'), name), updated_at = ? WHERE id = ?').run(
      'active',
      name,
      now,
      existing.id
    );
    return res.json({ ok: true, status: 'active', reactivated: existing.status !== 'active' });
  }

  const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const token = crypto.randomBytes(20).toString('hex');

  db.prepare(
    `INSERT INTO newsletter_subscribers (id, email, name, unsubscribe_token, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'active', ?, ?)`
  ).run(id, email, name, token, now, now);

  return res.status(201).json({ ok: true, status: 'active' });
});

// Público: cancelar suscripción en 1 clic
router.get('/unsubscribe', (req, res) => {
  const token = String(req.query.token || '').trim();
  if (!token) {
    return res.status(400).send('Token inválido.');
  }

  const now = new Date().toISOString();
  const result = db
    .prepare("UPDATE newsletter_subscribers SET status = 'unsubscribed', updated_at = ? WHERE unsubscribe_token = ?")
    .run(now, token);

  const ok = result.changes > 0;
  return res.status(ok ? 200 : 404).send(`<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Suscripción | SynorCloud</title></head>
<body style="background:#070B0E;color:#E2E8F0;font-family:Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;">
  <div style="max-width:460px;background:#0D1317;border:1px solid rgba(16,185,129,0.3);border-radius:16px;padding:28px;text-align:center;">
    <h1 style="color:#fff;font-size:20px;margin:0 0 10px 0;">Synor<span style="color:#10B981;">Cloud</span></h1>
    <p style="color:#CBD5E1;font-size:14px;line-height:1.6;">
      ${ok ? 'Tu correo fue dado de baja del boletín SynorCloud Insights.' : 'No encontramos una suscripción activa asociada a este enlace.'}
    </p>
    <a href="https://synorcloud.online" style="display:inline-block;margin-top:14px;padding:10px 18px;background:#10B981;color:#070B0E;font-weight:700;text-decoration:none;border-radius:10px;font-size:13px;">Volver a SynorCloud</a>
  </div>
</body>
</html>`);
});

// Admin: listar suscriptores
router.get('/subscribers', requireAdminOrAgent, (req, res) => {
  const rows = db
    .prepare('SELECT id, email, name, status, created_at, updated_at FROM newsletter_subscribers ORDER BY created_at DESC')
    .all();
  const active = rows.filter((r) => r.status === 'active').length;
  return res.json({
    subscribers: rows,
    stats: {
      total: rows.length,
      active,
      unsubscribed: rows.length - active,
    },
    mailerConfigured: isMailerConfigured(),
  });
});

// Admin: generar borrador + vista previa HTML con FreeLLM
router.post('/preview', requireAdminOrAgent, async (req, res) => {
  try {
    const { limit = 5, language = 'es' } = req.body || {};
    const data = await generateNewsletterEmailData({ limit, language });
    const html = buildNewsletterHtml({
      subject: data.subject,
      intro: data.intro,
      articles: data.articles,
      unsubscribeUrl: 'https://api.synorcloud.online/api/newsletter/unsubscribe?token=preview',
    });
    return res.json({ ok: true, ...data, html });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      error: 'newsletter_preview_error',
      message: err.message || 'No se pudo generar la vista previa.',
    });
  }
});

// Admin: enviar boletín (a testEmail o a todos los suscriptores activos)
router.post('/send', requireAdminOrAgent, async (req, res) => {
  try {
    const { subject, intro, articles, testEmail, limit = 5, language = 'es' } = req.body || {};

    let finalSubject = subject;
    let finalIntro = intro;
    let finalArticles = Array.isArray(articles) && articles.length > 0 ? articles : null;

    if (!finalSubject || !finalIntro || !finalArticles) {
      const generated = await generateNewsletterEmailData({ limit, language });
      finalSubject = finalSubject || generated.subject;
      finalIntro = finalIntro || generated.intro;
      finalArticles = finalArticles || generated.articles;
    }

    const recipients = testEmail
      ? [{ email: String(testEmail).trim(), name: 'Prueba', unsubscribe_token: 'test' }]
      : db
          .prepare("SELECT email, name, unsubscribe_token FROM newsletter_subscribers WHERE status = 'active'")
          .all();

    if (recipients.length === 0) {
      return res.status(400).json({ error: 'no_subscribers', message: 'No hay suscriptores activos.' });
    }

    const publicApiBase = (process.env.PUBLIC_API_BASE_URL || 'https://api.synorcloud.online').replace(/\/+$/, '');
    let sent = 0;
    const errors = [];

    for (const sub of recipients) {
      const unsubUrl = `${publicApiBase}/api/newsletter/unsubscribe?token=${encodeURIComponent(sub.unsubscribe_token)}`;
      const html = buildNewsletterHtml({
        subject: finalSubject,
        intro: finalIntro,
        articles: finalArticles,
        unsubscribeUrl: unsubUrl,
        subscriberName: sub.name || '',
      });
      const text = `${finalIntro}\n\n` + finalArticles.map((a) => `- ${a.title}: ${a.url}`).join('\n') + `\n\nCancelar suscripción: ${unsubUrl}`;

      try {
        await sendEmail({ to: sub.email, subject: finalSubject, html, text });
        sent += 1;
      } catch (err) {
        errors.push({ email: sub.email, error: err.message });
      }
    }

    return res.json({
      ok: sent > 0,
      sent,
      failed: errors.length,
      errors,
    });
  } catch (err) {
    return res.status(err.statusCode || 500).json({
      error: 'newsletter_send_error',
      message: err.message || 'Error al enviar el boletín.',
    });
  }
});

export default router;

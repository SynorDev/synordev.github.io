import nodemailer from 'nodemailer';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function isMailerConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() ||
      (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim())
  );
}

/**
 * Construye la plantilla HTML personalizada del Newsletter de SynorCloud.
 */
export function buildNewsletterHtml({
  subject = 'SynorCloud Insights',
  intro = '',
  articles = [],
  unsubscribeUrl = 'https://synorcloud.online',
  subscriberName = '',
}) {
  const greeting = subscriberName ? `Hola ${escapeHtml(subscriberName)},` : 'Hola, emprendedor/a,';

  const cardsHtml = articles
    .map(
      (a) => `
        <tr>
          <td style="padding:0 0 16px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0D1317;border:1px solid rgba(255,255,255,0.10);border-radius:14px;">
              <tr>
                <td style="padding:20px 22px;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td style="font-family:'Courier New',monospace;font-size:11px;color:#34D399;letter-spacing:0.06em;text-transform:uppercase;">
                        ${escapeHtml(a.cat || a.product || 'SynorCloud')}
                      </td>
                      <td align="right" style="font-family:'Courier New',monospace;font-size:11px;color:#94A3B8;">
                        ${escapeHtml(a.date || '')}
                      </td>
                    </tr>
                  </table>
                  <h2 style="margin:10px 0 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:18px;line-height:1.35;color:#FFFFFF;font-weight:700;">
                    ${escapeHtml(a.title)}
                  </h2>
                  <p style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#CBD5E1;">
                    ${escapeHtml(a.summary)}
                  </p>
                  <a href="${escapeHtml(a.url)}" target="_blank" style="display:inline-block;padding:10px 18px;background-color:#10B981;color:#070B0E;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;text-decoration:none;border-radius:10px;">
                    Leer nota completa →
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#070B0E;color:#E2E8F0;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#070B0E;padding:28px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;">
          <!-- Header -->
          <tr>
            <td style="padding:20px 24px;background-color:#0D1317;border:1px solid rgba(16,185,129,0.30);border-radius:16px 16px 0 0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:800;color:#FFFFFF;">
                    Synor<span style="color:#10B981;">Cloud</span>
                  </td>
                  <td align="right" style="font-family:'Courier New',monospace;font-size:11px;color:#34D399;letter-spacing:0.08em;">
                    BOLETÍN · IA &amp; TECH
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding-top:6px;font-size:12px;color:#94A3B8;">
                    Integración Empresarial y de Medios · Colombia
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Intro -->
          <tr>
            <td style="padding:24px;background-color:#0A0F14;border-left:1px solid rgba(255,255,255,0.08);border-right:1px solid rgba(255,255,255,0.08);">
              <p style="margin:0 0 10px 0;font-size:15px;font-weight:700;color:#FFFFFF;">${greeting}</p>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#CBD5E1;">
                ${escapeHtml(intro)}
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                ${cardsHtml}
              </table>

              <!-- CTA Herramientas -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;background-color:#0F1F1C;border:1px solid rgba(16,185,129,0.35);border-radius:14px;">
                <tr>
                  <td style="padding:20px 22px;">
                    <p style="margin:0 0 6px 0;font-family:'Courier New',monospace;font-size:11px;color:#34D399;text-transform:uppercase;">
                      Herramientas Gratuitas SynorCloud
                    </p>
                    <p style="margin:0 0 14px 0;font-size:14px;line-height:1.55;color:#E2E8F0;">
                      Transcribe reuniones con Whisper GPU, separa audio MP3 o divide archivos largos directo en tu navegador.
                    </p>
                    <a href="https://synorcloud.online/herramientas.html" target="_blank" style="display:inline-block;padding:10px 18px;background-color:#10B981;color:#070B0E;font-size:13px;font-weight:700;text-decoration:none;border-radius:10px;">
                      Abrir Centro de Herramientas →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 24px;background-color:#0D1317;border:1px solid rgba(255,255,255,0.08);border-radius:0 0 16px 16px;text-align:center;">
              <p style="margin:0 0 8px 0;font-size:12px;color:#94A3B8;">
                ¿Dudas o proyectos? Escríbenos a <a href="mailto:info@synorcloud.online" style="color:#34D399;text-decoration:underline;">info@synorcloud.online</a>
              </p>
              <p style="margin:0 0 8px 0;font-size:11px;color:#64748B;">
                © 2026 SynorCloud · Colombia
              </p>
              <p style="margin:0;font-size:11px;color:#64748B;">
                ¿No deseas recibir más correos? <a href="${escapeHtml(unsubscribeUrl)}" style="color:#94A3B8;text-decoration:underline;">Cancelar suscripción</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Envía un correo usando Resend (si RESEND_API_KEY está configurada) o Gmail SMTP (GMAIL_USER + GMAIL_APP_PASSWORD).
 */
export async function sendEmail({ to, subject, html, text }) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const replyTo = process.env.NEWSLETTER_REPLY_TO?.trim() || 'info@synorcloud.online';

  if (resendKey) {
    const from = process.env.RESEND_FROM?.trim() || 'SynorCloud <info@synorcloud.online>';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject, html, text }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Resend HTTP ${res.status}`);
    }
    return { via: 'resend', id: data.id };
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim();
  if (!gmailUser || !gmailPass) {
    const err = new Error(
      'Falta configurar GMAIL_USER y GMAIL_APP_PASSWORD (o RESEND_API_KEY) en home-server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: gmailUser, pass: gmailPass },
  });

  const info = await transporter.sendMail({
    from: `"SynorCloud Insights" <${gmailUser}>`,
    replyTo,
    to,
    subject,
    text,
    html,
  });

  return { via: 'gmail', id: info.messageId };
}

import { db, mapNewsRow } from '../db.js';

function getFreeLlmConfig() {
  return {
    baseUrl: (process.env.FREELLM_BASE_URL || 'http://127.0.0.1:3001/v1').trim().replace(/\/+$/, ''),
    apiKey: (process.env.FREELLM_API_KEY || 'freellm-local').trim(),
    model: (process.env.FREELLM_MODEL || 'auto').trim(),
  };
}

/**
 * Llama a FreeLLMAPI (endpoint compatible con OpenAI /v1/chat/completions).
 */
export async function callFreeLlm({ systemPrompt, userPrompt, temperature = 0.3, maxTokens = 2200 }) {
  const { baseUrl, apiKey, model } = getFreeLlmConfig();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 90_000);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || data?.message || `FreeLLM HTTP ${res.status}`;
      const err = new Error(msg);
      err.statusCode = res.status >= 500 ? 503 : res.status;
      throw err;
    }

    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error('FreeLLM devolvió una respuesta vacía.');
    }
    return {
      content,
      model: data?.model || model,
    };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Tiempo de espera agotado al consultar FreeLLM.');
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }
    if (err.cause?.code === 'ECONNREFUSED' || /fetch failed|ECONNREFUSED/i.test(err.message)) {
      const connErr = new Error(
        `No se pudo conectar con FreeLLMAPI en ${baseUrl}. Verifica que freellmapi esté iniciado en tu PC.`
      );
      connErr.statusCode = 503;
      throw connErr;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Da formato empresarial (Acta Ejecutiva) a una transcripción cruda de Whisper.
 */
export async function formatTranscriptExecutive(rawText, language = 'es') {
  const cleanText = String(rawText || '').trim();
  if (!cleanText) {
    const err = new Error('El texto de transcripción está vacío.');
    err.statusCode = 400;
    throw err;
  }

  // Recortar de forma segura si supera el límite típico de contexto gratuito
  const maxChars = 24_000;
  const truncated = cleanText.length > maxChars;
  const inputSlice = truncated ? `${cleanText.slice(0, maxChars)}\n\n[...Transcripción recortada por longitud...]` : cleanText;

  const isEn = String(language).toLowerCase().startsWith('en');
  const systemPrompt = isEn
    ? 'You are an executive assistant. Transform raw meeting transcripts into clean, structured corporate meeting minutes. Never invent facts or names not present in the transcript.'
    : 'Eres un asistente ejecutivo corporativo. Transforma transcripciones crudas de reuniones en un Acta Empresarial clara, profesional y accionable en español. Nunca inventes datos, cifras ni nombres que no estén en la transcripción.';

  const userPrompt = isEn
    ? `Format this raw Whisper transcript into executive meeting minutes with these exact sections:
1. EXECUTIVE SUMMARY (3-5 lines)
2. KEY DECISIONS & AGREEMENTS (bullet list)
3. ACTION ITEMS & OWNERS (bullet list with Owner | Task | Deadline if mentioned)
4. OPEN QUESTIONS / RISKS
5. CLEANED TRANSCRIPT (well-punctuated paragraphs)

Transcript:
${inputSlice}`
    : `Convierte esta transcripción cruda de Whisper en un Acta Ejecutiva Empresarial con estas secciones exactas:
1. RESUMEN EJECUTIVO (3 a 5 líneas claras)
2. DECISIONES Y ACUERDOS CLAVE (viñetas)
3. COMPROMISOS Y TAREAS (Responsable | Tarea | Fecha si se mencionó)
4. TEMAS PENDIENTES O RIESGOS
5. TRANSCRIPCIÓN LIMPIA Y PUNTUADA (en párrafos ordenados y legibles)

Transcripción:
${inputSlice}`;

  const result = await callFreeLlm({ systemPrompt, userPrompt, temperature: 0.2, maxTokens: 2600 });
  return {
    formattedText: result.content,
    model: result.model,
    truncated,
  };
}

/**
 * Resume las últimas noticias de SQLite en un Newsletter listo para enviar.
 */
export async function generateNewsletterFromDb({ limit = 6, language = 'es' } = {}) {
  const safeLimit = Math.min(12, Math.max(1, Number(limit) || 6));
  const rows = db.prepare('SELECT * FROM news ORDER BY created_at DESC LIMIT ?').all(safeLimit);
  if (rows.length === 0) {
    const err = new Error('No hay noticias publicadas para resumir.');
    err.statusCode = 404;
    throw err;
  }

  const isEn = String(language).toLowerCase().startsWith('en');
  const articles = rows.map(mapNewsRow).map((art) => {
    const loc = isEn ? art.en || art.es : art.es || art.en;
    return {
      id: art.id,
      product: art.product,
      date: loc?.date || '',
      title: loc?.title || art.id,
      summary: loc?.summary || '',
      url: `https://synorcloud.online/noticia.html?id=${encodeURIComponent(art.id)}`,
    };
  });

  const digestInput = articles
    .map((a, i) => `${i + 1}. [${a.product} | ${a.date}] ${a.title}\nResumen: ${a.summary}\nEnlace: ${a.url}`)
    .join('\n\n');

  const systemPrompt = isEn
    ? 'You are the editor of SynorCloud Newsletter. Write a concise, engaging B2B technology and AI newsletter using only the provided articles and exact URLs.'
    : 'Eres el editor del Newsletter de SynorCloud (Colombia). Redacta un boletín profesional, cercano y accionable para emprendedores y pymes usando únicamente las noticias y URLs exactas proporcionadas.';

  const userPrompt = isEn
    ? `Create a ready-to-send newsletter summarizing these latest SynorCloud articles. Include:
- Suggested Email Subject (2 options)
- Short opening greeting
- Brief highlight for each article with its exact URL
- Closing CTA inviting readers to try SynorCloud tools or reply to info@synorcloud.online

Articles:
${digestInput}`
    : `Redacta un Newsletter listo para enviar resumiendo estas últimas noticias de SynorCloud. Incluye:
- Asunto sugerido del correo (2 opciones)
- Introducción breve y cercana
- Resumen atractivo de cada noticia (2-3 líneas) con su enlace exacto
- Cierre con llamado a la acción invitando a probar las herramientas gratuitas en https://synorcloud.online/herramientas.html o escribir a info@synorcloud.online

Noticias:
${digestInput}`;

  const result = await callFreeLlm({ systemPrompt, userPrompt, temperature: 0.4, maxTokens: 2400 });
  return {
    newsletter: result.content,
    articlesCount: articles.length,
    model: result.model,
  };
}

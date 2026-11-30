import { db, mapNewsRow } from '../db.js';

function buildProvidersList() {
  const providers = [];

  if (process.env.GROQ_API_KEY?.trim()) {
    providers.push({
      name: 'groq-primary',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: process.env.GROQ_API_KEY.trim(),
      model: (process.env.GROQ_MODEL || 'openai/gpt-oss-20b').trim(),
    });
    providers.push({
      name: 'groq-secondary',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: process.env.GROQ_API_KEY.trim(),
      model: 'qwen/qwen3.8-27b',
    });
  }

  if (process.env.OPENROUTER_API_KEY?.trim()) {
    providers.push({
      name: 'openrouter-gemma',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: process.env.OPENROUTER_API_KEY.trim(),
      model: (process.env.OPENROUTER_MODEL || 'google/gemma-4-31b-it:free').trim(),
      extraHeaders: {
        'HTTP-Referer': 'https://synorcloud.online',
        'X-Title': 'SynorCloud AI',
      },
    });
    providers.push({
      name: 'openrouter-auto',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: process.env.OPENROUTER_API_KEY.trim(),
      model: 'openrouter/free',
      extraHeaders: {
        'HTTP-Referer': 'https://synorcloud.online',
        'X-Title': 'SynorCloud AI',
      },
    });
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    providers.push({
      name: 'gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      apiKey: process.env.GEMINI_API_KEY.trim(),
      model: (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim(),
    });
  }

  if (process.env.FREELLM_BASE_URL?.trim() || providers.length === 0) {
    const baseUrl = (process.env.FREELLM_BASE_URL || 'http://127.0.0.1:3001/v1').trim().replace(/\/+$/, '');
    providers.push({
      name: 'freellmapi-local',
      url: `${baseUrl}/chat/completions`,
      apiKey: (process.env.FREELLM_API_KEY || 'freellm-local').trim(),
      model: (process.env.FREELLM_MODEL || 'auto').trim(),
    });
  }

  return providers;
}

async function requestProvider(provider, { systemPrompt, userPrompt, temperature, maxTokens }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45_000);

  try {
    const res = await fetch(provider.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey}`,
        ...(provider.extraHeaders || {}),
      },
      body: JSON.stringify({
        model: provider.model,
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
      throw new Error(`${provider.name} HTTP ${res.status}: ${data?.error?.message || data?.message || 'error'}`);
    }

    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error(`${provider.name} devolvió una respuesta vacía.`);
    }

    return {
      content,
      model: `${provider.name}:${data?.model || provider.model}`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Llama a los proveedores configurados (Groq -> Gemini -> OpenRouter -> FreeLLMAPI local) con failover automático.
 */
export async function callFreeLlm({ systemPrompt, userPrompt, temperature = 0.3, maxTokens = 2200 }) {
  const providers = buildProvidersList();
  const errors = [];

  for (const provider of providers) {
    try {
      return await requestProvider(provider, { systemPrompt, userPrompt, temperature, maxTokens });
    } catch (err) {
      console.warn(`[FreeLLM Failover] ${provider.name} falló: ${err.message}`);
      errors.push(`${provider.name}: ${err.message}`);
    }
  }

  const finalErr = new Error(
    `Todos los proveedores de IA fallaron (${errors.join(' | ')}).`
  );
  finalErr.statusCode = 503;
  throw finalErr;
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

/**
 * Genera asunto + introducción personalizada con FreeLLM junto a las tarjetas estructuradas para el correo HTML.
 */
export async function generateNewsletterEmailData({ limit = 5, language = 'es' } = {}) {
  const safeLimit = Math.min(8, Math.max(1, Number(limit) || 5));
  const rows = db.prepare('SELECT * FROM news ORDER BY created_at DESC LIMIT ?').all(safeLimit);
  if (rows.length === 0) {
    const err = new Error('No hay noticias publicadas para el boletín.');
    err.statusCode = 404;
    throw err;
  }

  const isEn = String(language).toLowerCase().startsWith('en');
  const articles = rows.map(mapNewsRow).map((art) => {
    const loc = isEn ? art.en || art.es : art.es || art.en;
    return {
      id: art.id,
      product: art.product,
      cat: loc?.cat || art.product,
      date: loc?.date || '',
      title: loc?.title || art.id,
      summary: loc?.summary || '',
      url: `https://synorcloud.online/noticia.html?id=${encodeURIComponent(art.id)}`,
    };
  });

  const titlesList = articles.map((a, i) => `${i + 1}. ${a.title}`).join('\n');
  let subject = isEn
    ? 'SynorCloud Insights: AI & Automation News for Your Business'
    : 'SynorCloud Insights: Novedades de IA y Automatización para tu Empresa';
  let intro = isEn
    ? 'Here are our latest practical guides on AI, media workflows, and automation.'
    : 'Esta semana seleccionamos las guías más prácticas sobre inteligencia artificial, automatización y productividad para emprendedores y empresas.';
  let model = 'fallback';

  try {
    const aiRes = await callFreeLlm({
      systemPrompt:
        'Responde ÚNICAMENTE con un objeto JSON válido con las claves "subject" (asunto atractivo de máx 65 caracteres) e "intro" (párrafo breve de 2 frases para abrir el boletín). Sin markdown ni texto adicional.',
      userPrompt: `Noticias incluidas en esta edición:\n${titlesList}`,
      temperature: 0.4,
      maxTokens: 350,
    });
    model = aiRes.model;
    const rawJson = aiRes.content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(rawJson);
    if (parsed.subject) subject = String(parsed.subject).trim();
    if (parsed.intro) intro = String(parsed.intro).trim();
  } catch (e) {
    // Si la IA falla o no devuelve JSON válido, usa subject/intro limpios por defecto
  }

  return {
    subject,
    intro,
    articles,
    model,
  };
}

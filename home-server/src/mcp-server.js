import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { db, seedInitialData, mapNewsRow } from './db.js';
import { generateNewsletterFromDb } from './services/freellm.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

seedInitialData();

const server = new McpServer({
  name: 'synorcloud-news-mcp',
  version: '1.0.0',
});

const localizedArticleSchema = z.object({
  cat: z.string().describe('Categoría corta (ej. IA EMPRESARIAL · CO)'),
  date: z.string().describe('Fecha visible (ej. 26 NOV 2026)'),
  readTime: z.string().describe('Tiempo de lectura (ej. 4 MIN DE LECTURA)'),
  alt: z.string().optional().describe('Texto alternativo de la imagen'),
  title: z.string().describe('Título de la noticia'),
  summary: z.string().describe('Resumen corto para la tarjeta'),
  paragraphs: z.array(z.string()).min(1).describe('Párrafos completos del artículo'),
});

server.tool(
  'list_news',
  'Lista todas las noticias almacenadas actualmente en el Home Server de SynorCloud.',
  {},
  async () => {
    const rows = db.prepare('SELECT * FROM news ORDER BY created_at DESC').all();
    const articles = rows.map(mapNewsRow);
    return {
      content: [{ type: 'text', text: JSON.stringify(articles, null, 2) }],
    };
  }
);

server.tool(
  'create_or_update_news',
  'Crea o actualiza una noticia bilingüe (es/en) en la base de datos SQLite del Home Server.',
  {
    id: z.string().optional().describe('ID único (opcional, si existe actualiza; si se omite se genera)'),
    product: z.string().default('SynorCloud').describe('Producto asociado (InTake Suite, MediaHub, NEXUS SYNOR, SynorCloud)'),
    image: z.string().optional().describe('URL de imagen principal'),
    es: localizedArticleSchema,
    en: localizedArticleSchema.optional(),
  },
  async ({ id, product, image, es, en }) => {
    const finalId = id?.trim() || `n-${Date.now()}`;
    const finalImage =
      image?.trim() ||
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80';
    const fallback = `https://placehold.co/900x420/0D1317/10B981?text=${encodeURIComponent(product)}`;
    const esPayload = { ...es, alt: es.alt || es.title };
    const enPayload = en ? { ...en, alt: en.alt || en.title } : esPayload;
    const now = new Date().toISOString();

    const existing = db.prepare('SELECT id FROM news WHERE id = ?').get(finalId);
    if (existing) {
      db.prepare(
        `UPDATE news SET product = ?, image = ?, fallback = ?, es_json = ?, en_json = ?, updated_at = ? WHERE id = ?`
      ).run(
        product,
        finalImage,
        fallback,
        JSON.stringify(esPayload),
        JSON.stringify(enPayload),
        now,
        finalId
      );
    } else {
      db.prepare(
        `INSERT INTO news (id, product, image, fallback, es_json, en_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        finalId,
        product,
        finalImage,
        fallback,
        JSON.stringify(esPayload),
        JSON.stringify(enPayload),
        now,
        now
      );
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            ok: true,
            id: finalId,
            action: existing ? 'updated' : 'created',
            url: `https://synorcloud.online/noticia.html?id=${encodeURIComponent(finalId)}`,
          }),
        },
      ],
    };
  }
);

server.tool(
  'delete_news',
  'Elimina una noticia por su ID de la base de datos SQLite.',
  {
    id: z.string().describe('ID de la noticia a eliminar'),
  },
  async ({ id }) => {
    const result = db.prepare('DELETE FROM news WHERE id = ?').run(id);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ ok: result.changes > 0, id }),
        },
      ],
    };
  }
);

server.tool(
  'generate_newsletter',
  'Genera un borrador de Newsletter usando FreeLLMAPI resumiendo las últimas noticias publicadas en SQLite.',
  {
    limit: z.number().int().min(1).max(12).default(6).describe('Cantidad de noticias recientes a incluir (1-12)'),
    language: z.enum(['es', 'en']).default('es').describe('Idioma del boletín (es o en)'),
  },
  async ({ limit, language }) => {
    const result = await generateNewsletterFromDb({ limit, language });
    return {
      content: [{ type: 'text', text: result.newsletter }],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);

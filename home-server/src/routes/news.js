import { Router } from 'express';
import { db, mapNewsRow } from '../db.js';
import { requireAdminOrAgent } from '../middleware/auth.js';

const router = Router();

// Público: la web en GitHub Pages o Vite consulta este endpoint
router.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM news ORDER BY created_at DESC')
    .all();
  return res.json({ articles: rows.map(mapNewsRow) });
});

// Público: obtener una noticia puntual por ID (para noticia.html?id=...)
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM news WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'news_not_found' });
  }
  return res.json({ article: mapNewsRow(row) });
});

// Protegido: solo Admin (JWT) o PC de Agentes (X-Agent-Key)
router.post('/', requireAdminOrAgent, (req, res) => {
  const body = req.body || {};
  const es = body.es;
  if (!es || !es.title || !es.summary) {
    return res.status(400).json({ error: 'missing_es_fields' });
  }

  const id = String(body.id || `n-${Date.now()}`).trim();
  const product = String(body.product || 'SynorCloud').trim();
  const image =
    String(body.image || '').trim() ||
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80';
  const fallback =
    String(body.fallback || '').trim() ||
    `https://placehold.co/900x420/0D1317/10B981?text=${encodeURIComponent(product)}`;
  const en = body.en && body.en.title ? body.en : es;
  const now = new Date().toISOString();

  const existing = db.prepare('SELECT id FROM news WHERE id = ?').get(id);
  if (existing) {
    db.prepare(
      `UPDATE news
       SET product = ?, image = ?, fallback = ?, es_json = ?, en_json = ?, updated_at = ?
       WHERE id = ?`
    ).run(product, image, fallback, JSON.stringify(es), JSON.stringify(en), now, id);
  } else {
    db.prepare(
      `INSERT INTO news (id, product, image, fallback, es_json, en_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, product, image, fallback, JSON.stringify(es), JSON.stringify(en), now, now);
  }

  const saved = db.prepare('SELECT * FROM news WHERE id = ?').get(id);
  return res.status(existing ? 200 : 201).json({ article: mapNewsRow(saved) });
});

router.delete('/:id', requireAdminOrAgent, (req, res) => {
  const result = db.prepare('DELETE FROM news WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'not_found' });
  }
  return res.json({ ok: true, id: req.params.id });
});

export default router;

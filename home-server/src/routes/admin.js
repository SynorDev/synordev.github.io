import { Router } from 'express';
import { db } from '../db.js';
import { requireAdminOrAgent } from '../middleware/auth.js';

const router = Router();

router.get('/users', requireAdminOrAgent, (req, res) => {
  const users = db
    .prepare(
      'SELECT id, name, email, company, phone, role, plan_id, plan_expires_at, created_at FROM users ORDER BY created_at DESC'
    )
    .all();

  const orders = db
    .prepare(
      `SELECT o.id, o.reference, o.user_id, o.items_json, o.amount_in_cents, o.currency, o.status, o.wompi_transaction_id, o.created_at,
              u.name AS customer_name, u.email AS customer_email
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC
       LIMIT 100`
    )
    .all()
    .map((o) => ({
      ...o,
      items: JSON.parse(o.items_json || '[]'),
      amountCop: Math.round((o.amount_in_cents || 0) / 100),
    }));

  return res.json({ users, orders });
});

router.patch('/users/:id/role', requireAdminOrAgent, (req, res) => {
  const role = req.body?.role === 'admin' ? 'admin' : 'client';
  const result = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'user_not_found' });
  }
  return res.json({ ok: true, id: req.params.id, role });
});

router.patch('/users/:id/plan', requireAdminOrAgent, (req, res) => {
  const planId = String(req.body?.planId || 'free').trim();
  const days = Math.max(1, Number(req.body?.days) || 30);
  const expiresAt = planId === 'free' ? '' : new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const result = db
    .prepare('UPDATE users SET plan_id = ?, plan_expires_at = ? WHERE id = ?')
    .run(planId, expiresAt, req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'user_not_found' });
  }
  return res.json({ ok: true, id: req.params.id, planId, planExpiresAt: expiresAt });
});

router.delete('/orders/:id', requireAdminOrAgent, (req, res) => {
  const result = db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'order_not_found' });
  }
  return res.json({ ok: true, id: req.params.id });
});

router.delete('/orders', requireAdminOrAgent, (req, res) => {
  const status = String(req.query.status || 'PENDING').trim().toUpperCase();
  if (status !== 'PENDING') {
    return res.status(400).json({ error: 'only_pending_cleanup_allowed' });
  }
  const result = db.prepare("DELETE FROM orders WHERE status = 'PENDING'").run();
  return res.json({ ok: true, deleted: result.changes });
});

export default router;

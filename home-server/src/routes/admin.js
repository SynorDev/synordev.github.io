import { Router } from 'express';
import { db } from '../db.js';
import { requireAdminOrAgent } from '../middleware/auth.js';

const router = Router();

router.get('/users', requireAdminOrAgent, (req, res) => {
  const users = db
    .prepare('SELECT id, name, email, company, phone, role, created_at FROM users ORDER BY created_at DESC')
    .all();

  const orders = db
    .prepare('SELECT id, reference, user_id, items_json, amount_in_cents, currency, status, wompi_transaction_id, created_at FROM orders ORDER BY created_at DESC LIMIT 100')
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

export default router;

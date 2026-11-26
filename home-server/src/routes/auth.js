import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { signUserToken, requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const company = String(req.body?.company || '').trim();
  const phone = String(req.body?.phone || '').trim();

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'invalid_input' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'email_exists' });
  }

  const id = `usr-${Date.now()}`;
  const passwordHash = bcrypt.hashSync(password, 10);
  const role = 'client'; // Rol cliente por defecto para futuras compras

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, company, phone, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name, email, passwordHash, company, phone, role, new Date().toISOString());

  const user = { id, name, email, company, phone, role };
  const token = signUserToken(user);

  return res.status(201).json({ user, token });
});

router.post('/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const row = db
    .prepare('SELECT id, name, email, password_hash, company, phone, role FROM users WHERE email = ?')
    .get(email);

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company || '',
    phone: row.phone || '',
    role: row.role,
  };
  const token = signUserToken(user);

  return res.json({ user, token });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({
    user: {
      id: req.auth.sub,
      name: req.auth.name,
      email: req.auth.email,
      company: req.auth.company || '',
      phone: req.auth.phone || '',
      role: req.auth.role,
    },
  });
});

export default router;

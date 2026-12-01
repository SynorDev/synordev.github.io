import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { serverPlans, findPlanById } from '../data/plans.js';

const router = Router();

function getWompiConfig() {
  const env = (process.env.WOMPI_ENV || 'sandbox').trim().toLowerCase();
  const apiBase = env === 'production' ? 'https://production.wompi.co/v1' : 'https://sandbox.wompi.co/v1';
  return {
    env,
    apiBase,
    publicKey: (process.env.WOMPI_PUBLIC_KEY || '').trim(),
    integritySecret: (process.env.WOMPI_INTEGRITY_SECRET || '').trim(),
    eventsSecret: (process.env.WOMPI_EVENTS_SECRET || '').trim(),
    redirectUrl: (process.env.WOMPI_REDIRECT_URL || 'https://synorcloud.online/planes.html').trim(),
  };
}

// Catálogo público de planes y productos
router.get('/plans', (req, res) => {
  return res.json({ plans: serverPlans });
});

// Crear orden y generar firma de integridad SHA-256 oficial de Wompi
router.post('/checkout', requireAuth, (req, res) => {
  const itemIds = Array.isArray(req.body?.itemIds) ? req.body.itemIds : [];
  if (itemIds.length === 0) {
    return res.status(400).json({ error: 'empty_cart', message: 'Tu carrito está vacío.' });
  }

  const resolvedItems = [];
  let totalCop = 0;

  for (const rawId of itemIds) {
    const plan = findPlanById(String(rawId));
    if (!plan) {
      return res.status(400).json({ error: 'invalid_plan', message: `Plan no válido: ${rawId}` });
    }
    resolvedItems.push({ id: plan.id, name: plan.name, priceCop: plan.priceCop });
    totalCop += plan.priceCop;
  }

  const wompi = getWompiConfig();
  if (!wompi.publicKey || !wompi.integritySecret) {
    return res.status(501).json({
      error: 'wompi_not_configured',
      message: 'Falta configurar WOMPI_PUBLIC_KEY y WOMPI_INTEGRITY_SECRET en home-server/.env.',
    });
  }

  const amountInCents = totalCop * 100;
  const currency = 'COP';
  const reference = `SYNOR-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const signature = crypto
    .createHash('sha256')
    .update(`${reference}${amountInCents}${currency}${wompi.integritySecret}`)
    .digest('hex');

  const now = new Date().toISOString();
  const orderId = `ord-${Date.now()}`;

  db.prepare(
    `INSERT INTO orders (id, reference, user_id, items_json, amount_in_cents, currency, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`
  ).run(orderId, reference, req.auth.sub, JSON.stringify(resolvedItems), amountInCents, currency, now, now);

  return res.status(201).json({
    ok: true,
    orderId,
    reference,
    amountInCents,
    currency,
    publicKey: wompi.publicKey,
    signature,
    redirectUrl: wompi.redirectUrl,
    customerEmail: req.auth.email,
    customerName: req.auth.name,
  });
});

// Historial de órdenes del usuario autenticado
router.get('/orders', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.auth.sub);

  return res.json({
    orders: rows.map((r) => ({
      id: r.id,
      reference: r.reference,
      items: JSON.parse(r.items_json),
      amountCop: Math.round(r.amount_in_cents / 100),
      currency: r.currency,
      status: r.status,
      wompiTransactionId: r.wompi_transaction_id,
      createdAt: r.created_at,
    })),
  });
});

// Verificar transacción al regresar de Wompi (?id=<wompi_tx_id>)
router.get('/verify-tx/:txId', requireAuth, async (req, res) => {
  const wompi = getWompiConfig();
  try {
    const response = await fetch(`${wompi.apiBase}/transactions/${encodeURIComponent(req.params.txId)}`);
    const payload = await response.json();
    const tx = payload?.data;
    if (!response.ok || !tx) {
      return res.status(404).json({ error: 'transaction_not_found' });
    }

    db.prepare(
      `UPDATE orders SET status = ?, wompi_transaction_id = ?, updated_at = ? WHERE reference = ? AND user_id = ?`
    ).run(tx.status, tx.id, new Date().toISOString(), tx.reference, req.auth.sub);

    return res.json({
      ok: true,
      reference: tx.reference,
      status: tx.status,
      amountCop: Math.round((tx.amount_in_cents || 0) / 100),
      paymentMethod: tx.payment_method_type || '',
    });
  } catch (err) {
    return res.status(500).json({ error: 'verify_failed', message: err.message });
  }
});

// Webhook oficial de Wompi para confirmar pagos en segundo plano
router.post('/webhook', (req, res) => {
  const wompi = getWompiConfig();
  const event = req.body;
  const tx = event?.data?.transaction;

  if (!tx?.reference || !tx?.status) {
    return res.status(400).json({ error: 'invalid_webhook_payload' });
  }

  // Verificar firma del evento si WOMPI_EVENTS_SECRET está configurado
  if (wompi.eventsSecret && event?.signature?.checksum && Array.isArray(event?.signature?.properties)) {
    const values = event.signature.properties
      .map((prop) => prop.split('.').reduce((acc, k) => acc?.[k], event.data))
      .join('');
    const computed = crypto
      .createHash('sha256')
      .update(`${values}${event.timestamp}${wompi.eventsSecret}`)
      .digest('hex');

    if (computed !== event.signature.checksum) {
      return res.status(401).json({ error: 'invalid_webhook_signature' });
    }
  }

  db.prepare(
    `UPDATE orders SET status = ?, wompi_transaction_id = ?, updated_at = ? WHERE reference = ?`
  ).run(tx.status, tx.id || '', new Date().toISOString(), tx.reference);

  // Si Wompi aprueba el pago, activa el plan automáticamente en la cuenta del usuario
  if (tx.status === 'APPROVED') {
    const orderRow = db.prepare('SELECT user_id, items_json FROM orders WHERE reference = ?').get(tx.reference);
    if (orderRow?.user_id) {
      try {
        const items = JSON.parse(orderRow.items_json || '[]');
        const mainPlan = items[0]?.id;
        if (mainPlan) {
          const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
          db.prepare('UPDATE users SET plan_id = ?, plan_expires_at = ? WHERE id = ?').run(
            mainPlan,
            expiresAt,
            orderRow.user_id
          );
        }
      } catch (e) {}
    }
  }

  return res.json({ ok: true });
});

export default router;

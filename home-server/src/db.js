import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'synorcloud.db');
const SEED_NEWS_PATH = path.resolve(__dirname, '../../src/data/news.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

// Enable WAL mode for better concurrency between API and MCP server
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    company TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'client',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS news (
    id TEXT PRIMARY KEY,
    product TEXT NOT NULL,
    image TEXT NOT NULL,
    fallback TEXT NOT NULL,
    es_json TEXT NOT NULL,
    en_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transcription_jobs (
    id TEXT PRIMARY KEY,
    user_id TEXT DEFAULT '',
    client_ip TEXT DEFAULT '',
    filename TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'es',
    status TEXT NOT NULL DEFAULT 'queued',
    progress INTEGER NOT NULL DEFAULT 0,
    stage TEXT NOT NULL DEFAULT '',
    result_text TEXT DEFAULT '',
    error_message TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    reference TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    items_json TEXT NOT NULL,
    amount_in_cents INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'COP',
    status TEXT NOT NULL DEFAULT 'PENDING',
    wompi_transaction_id TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT DEFAULT '',
    unsubscribe_token TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

// Migraciones seguras para bases de datos existentes
const userCols = db.prepare("PRAGMA table_info('users')").all();
if (!userCols.some((col) => col.name === 'phone')) {
  db.exec("ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''");
}
if (!userCols.some((col) => col.name === 'plan_id')) {
  db.exec("ALTER TABLE users ADD COLUMN plan_id TEXT DEFAULT 'free'");
}
if (!userCols.some((col) => col.name === 'plan_expires_at')) {
  db.exec("ALTER TABLE users ADD COLUMN plan_expires_at TEXT DEFAULT ''");
}

const jobCols = db.prepare("PRAGMA table_info('transcription_jobs')").all();
if (!jobCols.some((col) => col.name === 'user_id')) {
  db.exec("ALTER TABLE transcription_jobs ADD COLUMN user_id TEXT DEFAULT ''");
}
if (!jobCols.some((col) => col.name === 'client_ip')) {
  db.exec("ALTER TABLE transcription_jobs ADD COLUMN client_ip TEXT DEFAULT ''");
}

export function seedInitialData() {
  // 1. Seed initial admin user if configured
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@synorcloud.co').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'SynorAdmin2026!';
  const adminName = process.env.ADMIN_NAME || 'Administrador SynorCloud';

  const existingAdminById = db.prepare('SELECT id, email, password_hash FROM users WHERE id = ?').get('usr-admin-1');
  const existingAdminByEmail = db.prepare('SELECT id, password_hash, role FROM users WHERE email = ?').get(adminEmail);

  if (existingAdminByEmail) {
    const passChanged = !bcrypt.compareSync(adminPassword, existingAdminByEmail.password_hash);
    if (existingAdminByEmail.role !== 'admin' || passChanged) {
      const hash = passChanged ? bcrypt.hashSync(adminPassword, 10) : existingAdminByEmail.password_hash;
      db.prepare('UPDATE users SET role = ?, password_hash = ?, name = ? WHERE id = ?').run(
        'admin',
        hash,
        adminName,
        existingAdminByEmail.id
      );
    }
  } else if (existingAdminById) {
    const hash = bcrypt.hashSync(adminPassword, 10);
    db.prepare('UPDATE users SET email = ?, password_hash = ?, name = ? WHERE id = ?').run(
      adminEmail,
      hash,
      adminName,
      'usr-admin-1'
    );
  } else {
    const hash = bcrypt.hashSync(adminPassword, 10);
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, company, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'usr-admin-1',
      adminName,
      adminEmail,
      hash,
      'SynorCloud',
      'admin',
      new Date().toISOString()
    );
  }

  // 2. Seed initial news from frontend fallback JSON if table is empty
  const countRow = db.prepare('SELECT COUNT(*) as total FROM news').get();
  if (countRow.total === 0 && fs.existsSync(SEED_NEWS_PATH)) {
    try {
      const raw = JSON.parse(fs.readFileSync(SEED_NEWS_PATH, 'utf8'));
      const articles = Array.isArray(raw.articles) ? raw.articles : [];
      const insertStmt = db.prepare(
        `INSERT INTO news (id, product, image, fallback, es_json, en_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const now = new Date().toISOString();
      for (const art of articles) {
        insertStmt.run(
          art.id,
          art.product || 'SynorCloud',
          art.image || '',
          art.fallback || '',
          JSON.stringify(art.es || {}),
          JSON.stringify(art.en || art.es || {}),
          now,
          now
        );
      }
    } catch (err) {
      console.error('[DB] Error seeding news:', err.message);
    }
  }
}

export function mapNewsRow(row) {
  return {
    id: row.id,
    product: row.product,
    image: row.image,
    fallback: row.fallback,
    es: JSON.parse(row.es_json),
    en: JSON.parse(row.en_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

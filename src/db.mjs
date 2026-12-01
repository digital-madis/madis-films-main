/**
 * Base de datos de Madis Films (SQLite nativo de Node ≥ 22.13: sin dependencias que compilar en Windows).
 * Archivo: data/madis.db  ·  Respaldo: /admin → Ajustes → Descargar respaldo.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.join(ROOT, 'data');
mkdirSync(DATA_DIR, { recursive: true });
export const DB_PATH = process.env.MADIS_DB || path.join(DATA_DIR, 'madis.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');

const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
   -- ===== Usuarios y seguridad =====
   CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, role TEXT NOT NULL DEFAULT 'ventas', pass_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, last_login TEXT, created_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires_at TEXT NOT NULL, ip TEXT, ua TEXT, created_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE audit (id INTEGER PRIMARY KEY, user_id INTEGER, action TEXT, entity TEXT, entity_id TEXT, detail TEXT, at TEXT DEFAULT (datetime('now')));
   -- ===== CMS =====
   CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
   CREATE TABLE pages (slug TEXT PRIMARY KEY, title TEXT, description TEXT, eyebrow TEXT, heading TEXT, intro TEXT, updated_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE services (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, label TEXT NOT NULL, text TEXT, image TEXT, alt TEXT NOT NULL DEFAULT '', sort INTEGER DEFAULT 0, active INTEGER DEFAULT 1);
   CREATE TABLE projects (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, client TEXT, year TEXT, category TEXT, image TEXT, alt TEXT NOT NULL DEFAULT '', summary TEXT, body TEXT, video_url TEXT, gallery TEXT DEFAULT '[]', featured INTEGER DEFAULT 0, sort INTEGER DEFAULT 0, published INTEGER DEFAULT 1, updated_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE brands (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, name TEXT NOT NULL, fg TEXT, bg TEXT, mono TEXT, color TEXT, url TEXT, sort INTEGER DEFAULT 0, active INTEGER DEFAULT 1);
   CREATE TABLE faqs (id INTEGER PRIMARY KEY, q TEXT NOT NULL, a TEXT NOT NULL, category TEXT DEFAULT 'General', sort INTEGER DEFAULT 0, active INTEGER DEFAULT 1);
   CREATE TABLE posts (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT, body TEXT, image TEXT, alt TEXT NOT NULL DEFAULT '', author TEXT, author_role TEXT, category TEXT, status TEXT DEFAULT 'borrador', published_at TEXT, updated_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE media (id INTEGER PRIMARY KEY, filename TEXT, path TEXT UNIQUE, mime TEXT, size INTEGER, width INTEGER, height INTEGER, alt TEXT NOT NULL DEFAULT '', created_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE subscribers (id INTEGER PRIMARY KEY, email TEXT UNIQUE COLLATE NOCASE, source TEXT, consent INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')));
   -- ===== CRM =====
   CREATE TABLE companies (id INTEGER PRIMARY KEY, name TEXT NOT NULL, rut TEXT, industry TEXT, website TEXT, city TEXT, notes TEXT, created_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE contacts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT COLLATE NOCASE, phone TEXT, company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL, position TEXT, source TEXT, tags TEXT, visitor_id TEXT, consent INTEGER DEFAULT 0, notes TEXT, created_at TEXT DEFAULT (datetime('now')));
   CREATE INDEX idx_contacts_email ON contacts(email);
   CREATE TABLE deals (id INTEGER PRIMARY KEY, title TEXT NOT NULL, contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL, company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL, stage TEXT NOT NULL DEFAULT 'nuevo', value_clp INTEGER DEFAULT 0, service TEXT, event_date TEXT, audience TEXT, budget TEXT, source TEXT, owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL, probability INTEGER DEFAULT 10, message TEXT, lost_reason TEXT, visitor_id TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
   CREATE INDEX idx_deals_stage ON deals(stage);
   CREATE TABLE activities (id INTEGER PRIMARY KEY, deal_id INTEGER REFERENCES deals(id) ON DELETE CASCADE, contact_id INTEGER REFERENCES contacts(id) ON DELETE CASCADE, type TEXT DEFAULT 'nota', body TEXT, due_at TEXT, done INTEGER DEFAULT 0, user_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
   -- ===== Cotizaciones =====
   CREATE TABLE catalog (id INTEGER PRIMARY KEY, sku TEXT UNIQUE, name TEXT NOT NULL, category TEXT, unit TEXT DEFAULT 'jornada', price INTEGER DEFAULT 0, description TEXT, active INTEGER DEFAULT 1);
   CREATE TABLE quotes (id INTEGER PRIMARY KEY, number TEXT UNIQUE, deal_id INTEGER REFERENCES deals(id) ON DELETE SET NULL, contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL, status TEXT DEFAULT 'borrador', issue_date TEXT DEFAULT (date('now')), valid_until TEXT, items TEXT DEFAULT '[]', discount_pct REAL DEFAULT 0, subtotal INTEGER DEFAULT 0, iva INTEGER DEFAULT 0, total INTEGER DEFAULT 0, terms TEXT, notes TEXT, public_token TEXT, accepted_at TEXT, created_at TEXT DEFAULT (datetime('now')));
   -- ===== Agenda / reservas =====
   CREATE TABLE bookings (id INTEGER PRIMARY KEY, title TEXT NOT NULL, type TEXT DEFAULT 'evento', status TEXT DEFAULT 'tentativa', start_at TEXT NOT NULL, end_at TEXT NOT NULL, deal_id INTEGER REFERENCES deals(id) ON DELETE SET NULL, contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL, notes TEXT, created_by INTEGER, created_at TEXT DEFAULT (datetime('now')));
   CREATE INDEX idx_bookings_range ON bookings(start_at, end_at);
   -- ===== Inventario =====
   CREATE TABLE inventory (id INTEGER PRIMARY KEY, sku TEXT UNIQUE, name TEXT NOT NULL, category TEXT, qty INTEGER DEFAULT 1, unit TEXT DEFAULT 'un', status TEXT DEFAULT 'operativo', location TEXT, serial TEXT, brand TEXT, purchase_date TEXT, value_clp INTEGER DEFAULT 0, next_maintenance TEXT, image TEXT, notes TEXT, updated_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE inventory_moves (id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES inventory(id) ON DELETE CASCADE, booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL, type TEXT NOT NULL, qty INTEGER DEFAULT 1, note TEXT, user_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
   -- ===== Post venta =====
   CREATE TABLE aftersales (id INTEGER PRIMARY KEY, deal_id INTEGER REFERENCES deals(id) ON DELETE SET NULL, contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL, title TEXT, delivered_at TEXT, deliverables TEXT DEFAULT '[]', status TEXT DEFAULT 'entregado', survey_token TEXT UNIQUE, survey_sent_at TEXT, nps INTEGER, csat INTEGER, comment TEXT, responded_at TEXT, followup_at TEXT, created_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE tickets (id INTEGER PRIMARY KEY, number TEXT UNIQUE, contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL, deal_id INTEGER REFERENCES deals(id) ON DELETE SET NULL, subject TEXT NOT NULL, category TEXT DEFAULT 'soporte', priority TEXT DEFAULT 'media', status TEXT DEFAULT 'abierto', channel TEXT DEFAULT 'web', assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL, public_token TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
   CREATE TABLE ticket_messages (id INTEGER PRIMARY KEY, ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE, author TEXT, body TEXT NOT NULL, internal INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
   -- ===== Analítica (sólo con consentimiento) =====
   CREATE TABLE events (id INTEGER PRIMARY KEY, t TEXT DEFAULT (datetime('now')), type TEXT, vid TEXT, sid TEXT, path TEXT, label TEXT, value INTEGER, ref TEXT, utm TEXT, lang TEXT, vw INTEGER, device TEXT);
   CREATE INDEX idx_events_t ON events(t); CREATE INDEX idx_events_vid ON events(vid);`
];

export function migrate() {
  db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)');
  const v = Number(db.prepare("SELECT value FROM meta WHERE key='schema'").get()?.value || 0);
  for (let i = v; i < MIGRATIONS.length; i++) {
    db.exec('BEGIN');
    try { db.exec(MIGRATIONS[i].replace('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);', '')); db.prepare("INSERT OR REPLACE INTO meta(key,value) VALUES('schema',?)").run(String(i + 1)); db.exec('COMMIT'); }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  }
}

// ---------- Helpers ----------
export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const get = (sql, ...p) => db.prepare(sql).get(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export function tx(fn) { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }
export const nowIso = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
export function nextNumber(prefix, table) {
  const year = new Date().getFullYear();
  const row = get(`SELECT number FROM ${table} WHERE number LIKE ? ORDER BY id DESC LIMIT 1`, `${prefix}-${year}-%`);
  const n = row ? Number(row.number.split('-').pop()) + 1 : 1;
  return `${prefix}-${year}-${String(n).padStart(4, '0')}`;
}
export function setting(key, fallback = null) {
  const row = get('SELECT value FROM settings WHERE key=?', key);
  if (!row) return fallback;
  try { return JSON.parse(row.value); } catch { return row.value; }
}
export function setSetting(key, value) { run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(value)); }

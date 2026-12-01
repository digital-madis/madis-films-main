/** API privada del panel /admin: CRUD genérico + módulos (CRM, cotizaciones, agenda, inventario, post venta, tickets, CMS, analítica). */
import express from 'express';
import path from 'node:path';
import { mkdirSync, writeFileSync, unlinkSync, existsSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db, all, get, run, tx, nextNumber, setting, setSetting, DATA_DIR } from './db.mjs';
import { ENTITIES, CMS_TABLES, PIPELINE, STAGE_PROB, cleanInput } from './entities.mjs';
import { requireUser, currentUser, createSession, destroySession, verifyPassword, hashPassword, audit, can, ROLES, ACCESS } from './auth.mjs';
import { sendMail } from './mailer.mjs';
import { refreshContent } from './content.mjs';
import { SITE } from './site-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UPLOADS = path.join(ROOT, 'public', 'uploads');
export const router = express.Router();
const loginLog = new Map();
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clp = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CL')}`;
const token = () => randomBytes(18).toString('base64url');

// ---------- Sesión ----------
router.post('/login', express.json(), (req, res) => {
  const ip = req.ip || 'x'; const now = Date.now();
  const tries = (loginLog.get(ip) || []).filter((t) => now - t < 15 * 60e3);
  if (tries.length >= 8) return res.status(429).json({ ok: false, message: 'Demasiados intentos. Espera 15 minutos.' });
  const { email = '', password = '' } = req.body || {};
  const login = String(email).trim().toLowerCase(); // acepta correo o nombre de usuario
  let user = get('SELECT * FROM users WHERE (lower(email)=? OR lower(email)=?) AND active=1', login, login.includes('@') ? login : `${login}@madisfilms.local`);
  if (!user && !login.includes('@')) { const byName = all('SELECT * FROM users WHERE lower(name)=? AND active=1', login); if (byName.length === 1) user = byName[0]; } // también por nombre de usuario
  if (!user || !verifyPassword(String(password), user.pass_hash)) { tries.push(now); loginLog.set(ip, tries); return res.status(401).json({ ok: false, message: 'Usuario o contraseña incorrectos.' }); }
  loginLog.delete(ip);
  const csrf = createSession(res, user, req);
  audit(user, 'login', 'users', user.id);
  res.json({ ok: true, csrf, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
router.post('/logout', (req, res) => { destroySession(req, res); res.json({ ok: true }); });
router.get('/me', (req, res) => {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ ok: false, needsSetup: !get('SELECT id FROM users LIMIT 1') });
  res.json({ ok: true, user: u, csrf: u.csrf, access: Object.fromEntries(Object.keys(ACCESS).map((m) => [m, can(u, m)])), roles: ROLES });
});
/** Primer administrador: sólo si no existen usuarios y la petición viene del propio equipo (localhost). */
router.post('/setup', express.json(), (req, res) => {
  if (get('SELECT id FROM users LIMIT 1')) return res.status(403).json({ ok: false, message: 'El panel ya está configurado.' });
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  if (!local && req.body?.setupToken !== process.env.MADIS_SETUP_TOKEN) return res.status(403).json({ ok: false, message: 'La configuración inicial sólo puede hacerse desde el servidor (localhost) o con MADIS_SETUP_TOKEN.' });
  const { name, email, password } = req.body || {};
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') || String(password || '').length < 12) return res.status(422).json({ ok: false, message: 'Completa nombre, correo válido y contraseña de 12+ caracteres.' });
  const id = Number(run('INSERT INTO users(name,email,role,pass_hash) VALUES(?,?,?,?)', name, email, 'admin', hashPassword(password)).lastInsertRowid);
  const csrf = createSession(res, { id }, req);
  res.json({ ok: true, csrf });
});

// ---------- Esquema para el panel ----------
router.get('/schema', requireUser(), (req, res) => {
  const entities = Object.fromEntries(Object.entries(ENTITIES).filter(([, d]) => can(req.user, d.module)).map(([k, d]) => [k, { label: d.label, module: d.module, title: d.title, pk: d.pk || 'id', custom: d.custom || null, fields: d.fields }]));
  res.json({ ok: true, entities, pipeline: PIPELINE, settings: { quotes: setting('quotes'), visits: setting('visits') } });
});

// ---------- Opciones para campos de referencia ----------
router.get('/options/:entity', requireUser(), (req, res) => {
  const def = ENTITIES[req.params.entity];
  if (!def) return res.status(404).json({ ok: false });
  const pk = def.pk || 'id';
  const q = `%${String(req.query.q || '').trim()}%`;
  const rows = all(`SELECT ${pk} AS id, ${def.title} AS label FROM ${def.table} WHERE ${def.title} LIKE ? ORDER BY ${pk} DESC LIMIT 200`, q);
  res.json({ ok: true, rows });
});

// ---------- CRUD genérico ----------
const withEntity = (req, res, next) => {
  const def = ENTITIES[req.params.entity];
  if (!def) return res.status(404).json({ ok: false, message: 'Módulo inexistente' });
  return requireUser(def.module)(req, res, () => { req.def = def; next(); });
};
function listQuery(def, query) {
  const pk = def.pk || 'id';
  const where = []; const params = [];
  if (query.q) { where.push(`(${def.search.map((c) => `${c} LIKE ?`).join(' OR ')})`); def.search.forEach(() => params.push(`%${query.q}%`)); }
  for (const fd of def.fields) { const v = query[`f_${fd.name}`]; if (v !== undefined && v !== '') { where.push(`${fd.name} = ?`); params.push(v); } }
  const sortField = def.fields.find((fd) => fd.name === query.sort)?.name;
  const order = sortField ? `${sortField} ${query.dir === 'asc' ? 'ASC' : 'DESC'}` : def.order || `${pk} DESC`;
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return { sql: `SELECT * FROM ${def.table} ${sqlWhere} ORDER BY ${order}`, count: `SELECT COUNT(*) c FROM ${def.table} ${sqlWhere}`, params };
}
function decorate(def, rows) {
  const refs = def.fields.filter((fd) => fd.type === 'ref');
  for (const fd of refs) {
    const rdef = ENTITIES[fd.ref]; const ids = [...new Set(rows.map((r) => r[fd.name]).filter(Boolean))];
    if (!ids.length) continue;
    const map = Object.fromEntries(all(`SELECT ${rdef.pk || 'id'} id, ${rdef.title} label FROM ${rdef.table} WHERE ${rdef.pk || 'id'} IN (${ids.map(() => '?').join(',')})`, ...ids).map((r) => [r.id, r.label]));
    rows.forEach((r) => { r[`${fd.name}__label`] = map[r[fd.name]] || ''; });
  }
  rows.forEach((r) => { delete r.pass_hash; });
  return rows;
}
router.get('/e/:entity', withEntity, (req, res) => {
  const { sql, count, params } = listQuery(req.def, req.query);
  const limit = Math.min(500, Number(req.query.limit) || 50); const page = Math.max(1, Number(req.query.page) || 1);
  const rows = decorate(req.def, all(`${sql} LIMIT ? OFFSET ?`, ...params, limit, (page - 1) * limit));
  res.json({ ok: true, rows, total: get(count, ...params).c, page, limit });
});
router.get('/e/:entity/export.csv', withEntity, (req, res) => {
  const { sql, params } = listQuery(req.def, req.query);
  const rows = decorate(req.def, all(sql, ...params));
  const cols = req.def.fields.filter((fd) => fd.type !== 'password').map((fd) => fd.name);
  const cell = (v) => { let t = String(v ?? ''); if (/^[\s\u0000-\u001f]*[=+@-]/.test(t)) t = `'${t}`; return `"${t.replaceAll('"', '""')}"`; };
  const lines = [req.def.fields.filter((fd) => fd.type !== 'password').map((fd) => fd.label), ...rows.map((r) => cols.map((c) => r[`${c}__label`] || r[c]))];
  res.type('text/csv; charset=utf-8').setHeader('Content-Disposition', `attachment; filename="madis-${req.params.entity}.csv"`);
  res.send(`﻿${lines.map((l) => l.map(cell).join(',')).join('\r\n')}`);
});
router.get('/e/:entity/:id', withEntity, (req, res) => {
  const row = get(`SELECT * FROM ${req.def.table} WHERE ${req.def.pk || 'id'}=?`, req.params.id);
  if (!row) return res.status(404).json({ ok: false, message: 'No encontrado' });
  res.json({ ok: true, row: decorate(req.def, [row])[0] });
});

// Hooks por entidad antes de guardar
const hooks = {
  deals(data, prev) { if (data.stage && (!prev || prev.stage !== data.stage) && data.probability == null) data.probability = STAGE_PROB[data.stage]; data.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' '); },
  quotes(data, prev) {
    const conf = setting('quotes', { iva: 0.19, validityDays: 15 });
    let items = []; try { items = JSON.parse(data.items ?? prev?.items ?? '[]'); } catch { items = []; }
    items = items.map((it) => ({ name: String(it.name || '').slice(0, 200), qty: Number(it.qty) || 0, unit: String(it.unit || ''), price: Math.round(Number(it.price) || 0) }));
    data.items = JSON.stringify(items);
    const gross = items.reduce((s, it) => s + it.qty * it.price, 0);
    const disc = Number(data.discount_pct ?? prev?.discount_pct ?? 0);
    data.subtotal = Math.round(gross * (1 - disc / 100)); data.iva = Math.round(data.subtotal * conf.iva); data.total = data.subtotal + data.iva;
    if (!prev) { data.number = nextNumber('COT', 'quotes'); data.public_token = token(); if (!data.valid_until) data.valid_until = new Date(Date.now() + conf.validityDays * 864e5).toISOString().slice(0, 10); if (!data.terms) data.terms = conf.terms; }
  },
  tickets(data, prev) { if (!prev) { data.number = nextNumber('TK', 'tickets'); data.public_token = token(); } data.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' '); },
  aftersales(data, prev) { if (!prev) data.survey_token = token(); },
  bookings(data) { if (data.start_at && data.end_at && data.end_at <= data.start_at) throw Object.assign(new Error('El término debe ser posterior al inicio.'), { status: 422 }); },
  projects(data) { data.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' '); },
  posts(data) { data.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' '); },
  pages(data) { data.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' '); },
  inventory(data) { data.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' '); },
  users(data, prev, body) {
    if (body.password) { if (String(body.password).length < 12) throw Object.assign(new Error('La contraseña debe tener 12+ caracteres.'), { status: 422 }); data.pass_hash = hashPassword(String(body.password)); }
    else if (!prev) throw Object.assign(new Error('Define una contraseña inicial.'), { status: 422 });
  }
};
function afterSave(entity, row, prev, user) {
  if (CMS_TABLES.has(entity)) refreshContent();
  if (entity === 'inventory_moves' && !prev) {
    const delta = { alta: row.qty, baja: -row.qty }[row.type] || 0;
    if (delta) run('UPDATE inventory SET qty=MAX(0,qty+?) WHERE id=?', delta, row.item_id);
    const status = { salida: 'en uso', retorno: 'operativo', mantención: 'mantención', reparado: 'operativo' }[row.type];
    if (status) run('UPDATE inventory SET status=? WHERE id=?', status, row.item_id);
  }
  if (entity === 'deals' && prev && prev.stage !== row.stage) {
    run('INSERT INTO activities(deal_id,contact_id,type,body,user_id) VALUES(?,?,?,?,?)', row.id, row.contact_id, 'nota', `Etapa: ${prev.stage} → ${row.stage}`, user.id);
    if (row.stage === 'ganado' && !get('SELECT id FROM aftersales WHERE deal_id=?', row.id)) run('INSERT INTO aftersales(deal_id,contact_id,title,status,survey_token,followup_at) VALUES(?,?,?,?,?,?)', row.id, row.contact_id, row.title, 'en producción', token(), row.event_date);
  }
}
function save(req, res, prev) {
  const def = req.def;
  const { data, errors } = cleanInput(def, req.body, { partial: Boolean(prev) });
  if (Object.keys(errors).length) return res.status(422).json({ ok: false, message: 'Revisa los campos marcados.', fields: errors });
  try { hooks[req.params.entity]?.(data, prev, req.body || {}); } catch (e) { return res.status(e.status || 400).json({ ok: false, message: e.message }); }
  if (req.params.entity === 'users') delete data.password;
  for (const k of Object.keys(data)) if (data[k] === undefined) delete data[k]; else if (typeof data[k] === 'object' && data[k] !== null) data[k] = JSON.stringify(data[k]); else if (typeof data[k] === 'boolean') data[k] = data[k] ? 1 : 0;
  const cols = Object.keys(data);
  const pk = def.pk || 'id';
  try {
    let id;
    if (prev) { if (cols.length) run(`UPDATE ${def.table} SET ${cols.map((c) => `${c}=?`).join(',')} WHERE ${pk}=?`, ...cols.map((c) => data[c]), prev[pk]); id = data[pk] ?? prev[pk]; }
    else { const r = run(`INSERT INTO ${def.table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, ...cols.map((c) => data[c])); id = data[pk] ?? Number(r.lastInsertRowid); }
    const row = get(`SELECT * FROM ${def.table} WHERE ${pk}=?`, id);
    afterSave(req.params.entity, row, prev, req.user);
    audit(req.user, prev ? 'update' : 'create', req.params.entity, id);
    let warning = '';
    if (req.params.entity === 'bookings' && row.status !== 'cancelada') {
      const clash = all("SELECT title, start_at, end_at FROM bookings WHERE id<>? AND status<>'cancelada' AND start_at < ? AND end_at > ?", row.id, row.end_at, row.start_at);
      if (clash.length) warning = `Atención: se superpone con ${clash.map((c) => `“${c.title}”`).join(', ')}.`;
    }
    delete row.pass_hash;
    res.status(prev ? 200 : 201).json({ ok: true, row, warning });
  } catch (e) {
    res.status(409).json({ ok: false, message: /UNIQUE/.test(e.message) ? 'Ya existe un registro con ese valor único (slug, código o correo).' : e.message });
  }
}
router.post('/e/:entity', withEntity, express.json({ limit: '2mb' }), (req, res) => save(req, res, null));
router.put('/e/:entity/:id', withEntity, express.json({ limit: '2mb' }), (req, res) => {
  const prev = get(`SELECT * FROM ${req.def.table} WHERE ${req.def.pk || 'id'}=?`, req.params.id);
  if (!prev) return res.status(404).json({ ok: false, message: 'No encontrado' });
  save(req, res, prev);
});
router.delete('/e/:entity/:id', withEntity, (req, res) => {
  if (req.params.entity === 'users' && Number(req.params.id) === req.user.id) return res.status(422).json({ ok: false, message: 'No puedes eliminar tu propio usuario.' });
  const prev = get(`SELECT * FROM ${req.def.table} WHERE ${req.def.pk || 'id'}=?`, req.params.id);
  if (!prev) return res.status(404).json({ ok: false });
  run(`DELETE FROM ${req.def.table} WHERE ${req.def.pk || 'id'}=?`, req.params.id);
  if (req.params.entity === 'media' && prev.path?.startsWith('/uploads/')) { try { unlinkSync(path.join(ROOT, 'public', prev.path)); } catch { /* ya no existe */ } }
  if (CMS_TABLES.has(req.params.entity)) refreshContent();
  audit(req.user, 'delete', req.params.entity, req.params.id);
  res.json({ ok: true });
});

// ---------- Dashboard ----------
router.get('/dashboard', requireUser('dashboard'), (req, res) => {
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const stages = Object.fromEntries(all('SELECT stage, COUNT(*) n, COALESCE(SUM(value_clp),0) v FROM deals GROUP BY stage').map((r) => [r.stage, r]));
  const open = all("SELECT COALESCE(SUM(value_clp*probability/100.0),0) w, COALESCE(SUM(value_clp),0) v, COUNT(*) n FROM deals WHERE stage NOT IN ('ganado','perdido')")[0];
  res.json({ ok: true,
    kpis: {
      leads30: get('SELECT COUNT(*) c FROM deals WHERE created_at >= ?', since).c,
      pipelineValue: open.v, weighted: Math.round(open.w), openDeals: open.n,
      won30: get("SELECT COUNT(*) c FROM deals WHERE stage='ganado' AND updated_at >= ?", since).c,
      winRate: (() => { const w = stages.ganado?.n || 0; const l = stages.perdido?.n || 0; return w + l ? Math.round((w / (w + l)) * 100) : 0; })(),
      quotesSent: get("SELECT COUNT(*) c FROM quotes WHERE status IN ('enviada','aceptada')").c,
      ticketsOpen: get("SELECT COUNT(*) c FROM tickets WHERE status NOT IN ('resuelto','cerrado')").c,
      nps: (() => { const r = all('SELECT nps FROM aftersales WHERE nps IS NOT NULL'); if (!r.length) return null; const p = r.filter((x) => x.nps >= 9).length; const d = r.filter((x) => x.nps <= 6).length; return Math.round(((p - d) / r.length) * 100); })(),
      visitors30: get('SELECT COUNT(DISTINCT vid) c FROM events WHERE t >= ?', since).c,
      maintenanceDue: get("SELECT COUNT(*) c FROM inventory WHERE next_maintenance IS NOT NULL AND next_maintenance <= date('now','+14 days')").c
    },
    stages: PIPELINE.map(([k, l]) => ({ key: k, label: l, n: stages[k]?.n || 0, v: stages[k]?.v || 0 })),
    upcoming: all("SELECT id,title,type,status,start_at,end_at FROM bookings WHERE end_at >= datetime('now') AND status<>'cancelada' ORDER BY start_at LIMIT 8"),
    tasks: all("SELECT a.id,a.body,a.due_at,a.type,d.title deal FROM activities a LEFT JOIN deals d ON d.id=a.deal_id WHERE a.done=0 AND a.due_at IS NOT NULL ORDER BY a.due_at LIMIT 8"),
    recentLeads: all('SELECT d.id,d.title,d.stage,d.service,d.created_at,c.name contact FROM deals d LEFT JOIN contacts c ON c.id=d.contact_id ORDER BY d.id DESC LIMIT 8'),
    leadsByDay: all("SELECT date(created_at) d, COUNT(*) n FROM deals WHERE created_at >= ? GROUP BY d ORDER BY d", since)
  });
});

// ---------- CRM: pipeline y ficha ----------
router.get('/pipeline', requireUser('crm'), (req, res) => {
  const rows = all('SELECT d.id,d.title,d.stage,d.value_clp,d.service,d.event_date,d.probability,d.updated_at,c.name contact,co.name company FROM deals d LEFT JOIN contacts c ON c.id=d.contact_id LEFT JOIN companies co ON co.id=d.company_id ORDER BY d.updated_at DESC LIMIT 500');
  res.json({ ok: true, stages: PIPELINE, rows });
});
router.post('/deals/:id/stage', requireUser('crm'), express.json(), (req, res) => {
  const prev = get('SELECT * FROM deals WHERE id=?', req.params.id);
  if (!prev || !PIPELINE.some(([k]) => k === req.body?.stage)) return res.status(422).json({ ok: false, message: 'Etapa inválida' });
  run("UPDATE deals SET stage=?, probability=?, updated_at=datetime('now') WHERE id=?", req.body.stage, STAGE_PROB[req.body.stage], prev.id);
  afterSave('deals', get('SELECT * FROM deals WHERE id=?', prev.id), prev, req.user);
  audit(req.user, 'stage', 'deals', prev.id, req.body.stage);
  res.json({ ok: true });
});
router.get('/deals/:id/timeline', requireUser('crm'), (req, res) => {
  const deal = get('SELECT * FROM deals WHERE id=?', req.params.id);
  if (!deal) return res.status(404).json({ ok: false });
  const contact = deal.contact_id ? get('SELECT * FROM contacts WHERE id=?', deal.contact_id) : null;
  const vid = deal.visitor_id || contact?.visitor_id;
  res.json({ ok: true, deal, contact, company: deal.company_id ? get('SELECT * FROM companies WHERE id=?', deal.company_id) : null,
    activities: all('SELECT a.*, u.name user FROM activities a LEFT JOIN users u ON u.id=a.user_id WHERE a.deal_id=? ORDER BY a.created_at DESC', deal.id),
    quotes: all('SELECT id,number,status,total,issue_date FROM quotes WHERE deal_id=? ORDER BY id DESC', deal.id),
    bookings: all('SELECT id,title,type,status,start_at,end_at FROM bookings WHERE deal_id=? ORDER BY start_at', deal.id),
    journey: vid ? all('SELECT t,type,path,label,value FROM events WHERE vid=? ORDER BY t LIMIT 300', vid) : [] });
});
router.post('/deals/:id/activities', requireUser('crm'), express.json(), (req, res) => {
  const deal = get('SELECT id, contact_id FROM deals WHERE id=?', req.params.id);
  if (!deal || !req.body?.body) return res.status(422).json({ ok: false, message: 'Escribe la actividad.' });
  run('INSERT INTO activities(deal_id,contact_id,type,body,due_at,user_id) VALUES(?,?,?,?,?,?)', deal.id, deal.contact_id, req.body.type || 'nota', String(req.body.body).slice(0, 4000), req.body.due_at || null, req.user.id);
  run("UPDATE deals SET updated_at=datetime('now') WHERE id=?", deal.id);
  res.status(201).json({ ok: true });
});
router.post('/activities/:id/done', requireUser('crm'), (req, res) => { run('UPDATE activities SET done=1-done WHERE id=?', req.params.id); res.json({ ok: true }); });

// ---------- Cotizaciones ----------
router.post('/quotes/from-deal/:id', requireUser('quotes'), (req, res) => {
  const deal = get('SELECT * FROM deals WHERE id=?', req.params.id);
  if (!deal) return res.status(404).json({ ok: false });
  req.params.entity = 'quotes'; req.def = ENTITIES.quotes; req.body = { deal_id: deal.id, contact_id: deal.contact_id, status: 'borrador', items: '[]', discount_pct: 0 };
  save(req, res, null);
});
router.post('/quotes/:id/send', requireUser('quotes'), async (req, res) => {
  const q = get('SELECT q.*, c.email, c.name FROM quotes q LEFT JOIN contacts c ON c.id=q.contact_id WHERE q.id=?', req.params.id);
  if (!q?.email) return res.status(422).json({ ok: false, message: 'La cotización necesita un contacto con correo.' });
  const link = `${SITE.origin}/cotizacion/${q.public_token}`;
  const r = await sendMail({ to: q.email, subject: `Cotización ${q.number} · Madis Films`, title: `Hola ${esc(q.name.split(' ')[0])}, aquí está tu cotización`, html: `<p>Preparamos la propuesta <b>${q.number}</b> por un total de <b>${clp(q.total)}</b> (IVA incluido), válida hasta el ${q.valid_until}.</p><p><a href="${link}" style="display:inline-block;background:#ff4b1a;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">Ver y aceptar la cotización</a></p>` });
  run("UPDATE quotes SET status='enviada' WHERE id=? AND status='borrador'", q.id);
  if (q.deal_id) run("UPDATE deals SET stage=CASE WHEN stage IN ('nuevo','contactado','visita') THEN 'propuesta' ELSE stage END, probability=MAX(probability,60), updated_at=datetime('now') WHERE id=?", q.deal_id);
  audit(req.user, 'send', 'quotes', q.id);
  res.json({ ok: true, sent: r.sent, link, message: r.sent ? 'Cotización enviada por correo.' : 'SMTP no configurado: copia el enlace y envíalo manualmente.' });
});

// ---------- Agenda ----------
router.get('/calendar', requireUser('agenda'), (req, res) => {
  const from = String(req.query.from || new Date().toISOString().slice(0, 8) + '01'); const to = String(req.query.to || '2999-12-31');
  res.json({ ok: true, rows: all('SELECT b.*, d.title deal FROM bookings b LEFT JOIN deals d ON d.id=b.deal_id WHERE b.end_at >= ? AND b.start_at <= ? ORDER BY b.start_at', from, `${to} 23:59`) });
});

// ---------- Inventario ----------
router.get('/inventory/summary', requireUser('inventory'), (req, res) => {
  res.json({ ok: true,
    byStatus: all('SELECT status, COUNT(*) n, SUM(qty) qty FROM inventory GROUP BY status'),
    byCategory: all('SELECT category, COUNT(*) n, SUM(value_clp*qty) value FROM inventory GROUP BY category ORDER BY value DESC'),
    maintenance: all("SELECT id,name,next_maintenance,status FROM inventory WHERE next_maintenance IS NOT NULL ORDER BY next_maintenance LIMIT 20"),
    out: all("SELECT m.id, i.name, m.qty, m.created_at, b.title booking FROM inventory_moves m JOIN inventory i ON i.id=m.item_id LEFT JOIN bookings b ON b.id=m.booking_id WHERE m.type='salida' AND NOT EXISTS (SELECT 1 FROM inventory_moves r WHERE r.item_id=m.item_id AND r.type='retorno' AND r.created_at>=m.created_at) ORDER BY m.created_at DESC LIMIT 30") });
});

// ---------- Post venta ----------
router.post('/aftersales/:id/survey', requireUser('aftersales'), async (req, res) => {
  const a = get('SELECT a.*, c.email, c.name FROM aftersales a LEFT JOIN contacts c ON c.id=a.contact_id WHERE a.id=?', req.params.id);
  if (!a?.email) return res.status(422).json({ ok: false, message: 'Asigna un contacto con correo.' });
  const link = `${SITE.origin}/encuesta/${a.survey_token}`;
  const r = await sendMail({ to: a.email, subject: '¿Cómo fue tu experiencia en Madis Films?', title: `Gracias por confiar en nosotros, ${esc(a.name.split(' ')[0])}`, html: `<p>Nos ayudarías mucho respondiendo 2 preguntas sobre <b>${esc(a.title || 'tu proyecto')}</b>. Toma menos de un minuto.</p><p><a href="${link}" style="display:inline-block;background:#ff4b1a;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">Responder encuesta</a></p>` });
  run("UPDATE aftersales SET status='encuesta enviada', survey_sent_at=datetime('now') WHERE id=?", a.id);
  res.json({ ok: true, link, message: r.sent ? 'Encuesta enviada.' : 'SMTP no configurado: comparte el enlace manualmente.' });
});

// ---------- Tickets ----------
router.get('/tickets/:id/messages', requireUser('tickets'), (req, res) => res.json({ ok: true, rows: all('SELECT * FROM ticket_messages WHERE ticket_id=? ORDER BY id', req.params.id), ticket: get('SELECT t.*, c.email, c.name FROM tickets t LEFT JOIN contacts c ON c.id=t.contact_id WHERE t.id=?', req.params.id) }));
router.post('/tickets/:id/messages', requireUser('tickets'), express.json(), async (req, res) => {
  const t = get('SELECT t.*, c.email, c.name FROM tickets t LEFT JOIN contacts c ON c.id=t.contact_id WHERE t.id=?', req.params.id);
  if (!t || !req.body?.body) return res.status(422).json({ ok: false, message: 'Escribe una respuesta.' });
  const internal = req.body.internal ? 1 : 0;
  run('INSERT INTO ticket_messages(ticket_id,author,body,internal) VALUES(?,?,?,?)', t.id, req.user.name, String(req.body.body).slice(0, 8000), internal);
  run("UPDATE tickets SET updated_at=datetime('now'), status=CASE WHEN status='abierto' THEN 'en curso' ELSE status END WHERE id=?", t.id);
  if (!internal && t.email) await sendMail({ to: t.email, subject: `Re: ${t.subject} [${t.number}]`, title: 'Tienes una respuesta de Madis Films', html: `<p>${esc(req.body.body).replace(/\n/g, '<br>')}</p><p><a href="${SITE.origin}/soporte/${t.public_token}">Ver conversación</a></p>` });
  res.status(201).json({ ok: true });
});

// ---------- Medios ----------
router.post('/media', requireUser('cms'), express.raw({ type: ['image/*', 'application/pdf', 'video/mp4'], limit: '25mb' }), (req, res) => {
  const name = String(req.headers['x-filename'] || 'archivo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80);
  const mime = req.headers['content-type'];
  if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(422).json({ ok: false, message: 'Archivo vacío o formato no permitido (imágenes, PDF o MP4).' });
  const d = new Date(); const dir = path.join(UPLOADS, String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'));
  mkdirSync(dir, { recursive: true });
  let file = name; let i = 1; while (existsSync(path.join(dir, file))) file = name.replace(/(\.[^.]+)?$/, `-${i++}$1`);
  writeFileSync(path.join(dir, file), req.body);
  const rel = `/uploads/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${file}`;
  const alt = String(req.headers['x-alt'] || '').slice(0, 300);
  const id = Number(run('INSERT INTO media(filename,path,mime,size,alt) VALUES(?,?,?,?,?)', file, rel, mime, req.body.length, alt).lastInsertRowid);
  audit(req.user, 'upload', 'media', id, rel);
  res.status(201).json({ ok: true, row: get('SELECT * FROM media WHERE id=?', id) });
});

// ---------- Analítica ----------
const countBy = (sql, ...p) => all(sql, ...p).map((r) => [r.k, r.n]);
router.get('/analytics', requireUser('analytics'), (req, res) => {
  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 19).replace('T', ' ');
  const by = (type, col = 'label') => countBy(`SELECT ${col} k, COUNT(*) n FROM events WHERE type=? AND t>=? AND ${col} IS NOT NULL AND ${col}<>'' GROUP BY k ORDER BY n DESC LIMIT 12`, type, since);
  res.json({ ok: true, days,
    totals: { visitors: get("SELECT COUNT(DISTINCT vid) c FROM events WHERE type='page_view' AND t>=?", since).c, sessions: get("SELECT COUNT(DISTINCT sid) c FROM events WHERE type='page_view' AND t>=?", since).c, pageViews: get("SELECT COUNT(*) c FROM events WHERE type='page_view' AND t>=?", since).c, leads: get('SELECT COUNT(*) c FROM deals WHERE created_at>=?', since).c, downloads: get("SELECT COUNT(*) c FROM events WHERE type='download' AND t>=?", since).c, avgSeconds: Math.round(get("SELECT AVG(value) a FROM events WHERE type='page_exit' AND t>=?", since).a || 0) },
    byDay: countBy("SELECT date(t) k, COUNT(*) n FROM events WHERE type='page_view' AND t>=? GROUP BY k ORDER BY k", since),
    pages: by('page_view', 'path'), sections: by('section_view'), clicks: by('click'), downloads: by('download'), zones: by('zone'), logos: by('logo'), video: by('video'), searches: by('search'),
    sources: countBy("SELECT COALESCE(NULLIF(utm,''), NULLIF(ref,''), 'directo') k, COUNT(*) n FROM events WHERE type='page_view' AND t>=? GROUP BY k ORDER BY n DESC LIMIT 12", since),
    devices: by('page_view', 'device'), scroll: by('scroll') });
});

// ---------- Ajustes, auditoría y respaldo ----------
router.get('/settings', requireUser('settings'), (req, res) => res.json({ ok: true, settings: Object.fromEntries(all('SELECT key, value FROM settings').map((r) => [r.key, JSON.parse(r.value)])) }));
router.put('/settings', requireUser('settings'), express.json(), (req, res) => {
  const allowed = ['contact', 'social', 'visits', 'quotes', 'announcement'];
  for (const [k, v] of Object.entries(req.body || {})) if (allowed.includes(k)) setSetting(k, v);
  refreshContent(); audit(req.user, 'update', 'settings', '-');
  res.json({ ok: true });
});
router.get('/audit', requireUser('settings'), (req, res) => res.json({ ok: true, rows: all('SELECT a.*, u.name user FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 300') }));
router.get('/backup', requireUser('settings'), (req, res) => {
  const file = path.join(DATA_DIR, `respaldo-${Date.now()}.db`);
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  audit(req.user, 'backup', 'db', '-');
  res.download(file, `madis-respaldo-${new Date().toISOString().slice(0, 10)}.db`, () => { try { unlinkSync(file); } catch { /* */ } });
});

// ---------- Impresión de cotización (HTML → PDF desde el navegador) ----------
export function renderQuoteDocument(q, { publicView = false } = {}) {
  const items = JSON.parse(q.items || '[]');
  const c = q.contact_id ? get('SELECT c.*, co.name company, co.rut FROM contacts c LEFT JOIN companies co ON co.id=c.company_id WHERE c.id=?', q.contact_id) : {};
  const contact = setting('contact', {});
  return `<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Cotización ${esc(q.number)} · Madis Films</title>
  <style>@page{size:A4;margin:16mm}body{font-family:Montserrat,Arial,sans-serif;color:#111;margin:0;background:#f4f4f2}.doc{max-width:820px;margin:24px auto;background:#fff;padding:48px;border-radius:16px}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #ff4b1a;padding-bottom:20px}h1{font-family:'Bebas Neue',Impact,sans-serif;font-weight:400;font-size:44px;margin:0;letter-spacing:.02em}table{width:100%;border-collapse:collapse;margin:24px 0}th{text-align:left;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#666;border-bottom:1px solid #ddd;padding:8px}td{padding:10px 8px;border-bottom:1px solid #eee;font-size:14px}td.n{text-align:right;white-space:nowrap}.tot td{border:0}.tot .big td{font-size:20px;font-weight:700}.meta{display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:13px;margin-top:20px}.muted{color:#666}.terms{font-size:12px;color:#555;white-space:pre-line;margin-top:24px}.btn{display:inline-block;background:#ff4b1a;color:#fff;border:0;padding:14px 26px;border-radius:999px;font-weight:700;font-size:15px;cursor:pointer;text-decoration:none}.actions{display:flex;gap:12px;justify-content:flex-end;margin:24px auto;max-width:820px}@media print{.actions{display:none}body{background:#fff}.doc{margin:0;padding:0}}</style></head><body>
  <div class="actions"><button class="btn" onclick="print()" style="background:#111">Descargar PDF / imprimir</button>${publicView && q.status !== 'aceptada' && q.status !== 'rechazada' ? `<form method="post" action="/api/cotizacion/${esc(q.public_token)}/aceptar"><button class="btn">Aceptar cotización</button></form>` : ''}</div>
  <article class="doc"><header><div><img src="/assets/images/logo-madis-films-dark.svg" alt="Madis Films" width="110"><p class="muted" style="font-size:12px;margin:8px 0 0">${esc(contact.address || '')}<br>${esc(contact.email || '')} · ${esc(contact.whatsappNumber || '')}</p></div><div style="text-align:right"><h1>Cotización</h1><p style="margin:0"><b>${esc(q.number)}</b></p><p class="muted" style="margin:4px 0 0;font-size:13px">Emisión ${esc(q.issue_date || '')} · Válida hasta ${esc(q.valid_until || '')}</p>${q.status === 'aceptada' ? '<p style="color:#0a7d36;font-weight:700">✓ Aceptada</p>' : ''}</div></header>
  <div class="meta"><div><span class="muted">Cliente</span><br><b>${esc(c.company || c.name || '—')}</b>${c.rut ? `<br>RUT ${esc(c.rut)}` : ''}</div><div><span class="muted">Contacto</span><br>${esc(c.name || '—')}<br>${esc(c.email || '')}</div></div>
  <table><thead><tr><th>Descripción</th><th>Cant.</th><th>Unidad</th><th style="text-align:right">Precio neto</th><th style="text-align:right">Total</th></tr></thead><tbody>${items.map((it) => `<tr><td>${esc(it.name)}</td><td>${it.qty}</td><td>${esc(it.unit)}</td><td class="n">${clp(it.price)}</td><td class="n">${clp(it.qty * it.price)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Sin ítems</td></tr>'}</tbody></table>
  <table class="tot" style="width:320px;margin-left:auto">${q.discount_pct ? `<tr><td>Descuento</td><td class="n">${q.discount_pct}%</td></tr>` : ''}<tr><td>Neto</td><td class="n">${clp(q.subtotal)}</td></tr><tr><td>IVA 19 %</td><td class="n">${clp(q.iva)}</td></tr><tr class="big"><td>Total</td><td class="n">${clp(q.total)}</td></tr></table>
  <div class="terms">${esc(q.terms || '')}</div></article></body></html>`;
}
router.get('/quotes/:id/print', requireUser('quotes'), (req, res) => {
  const q = get('SELECT * FROM quotes WHERE id=?', req.params.id);
  if (!q) return res.status(404).send('No encontrada');
  res.type('html').send(renderQuoteDocument(q));
});

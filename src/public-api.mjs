/** API pública: cotizaciones, agenda de visitas, búsqueda, analítica consentida, newsletter, post venta y soporte. */
import express from 'express';
import { all, get, run, setting } from './db.mjs';
import { createLeadFromWeb } from './seed.mjs';
import { sendMail } from './mailer.mjs';
import { SERVICES, SITE } from './site-data.mjs';
import { searchSite } from './content.mjs';
import { randomBytes } from 'node:crypto';
import { nextNumber } from './db.mjs';

export const router = express.Router();
router.use(express.json({ limit: '40kb', type: ['application/json', 'text/plain'] }));
router.use(express.urlencoded({ extended: false, limit: '40kb' }));

const rate = new Map();
function limited(key, max, windowMs = 15 * 60e3) { const now = Date.now(); const l = (rate.get(key) || []).filter((t) => now - t < windowMs); l.push(now); rate.set(key, l); return l.length > max; }
setInterval(() => { const now = Date.now(); for (const [k, v] of rate) if (!v.some((t) => now - t < 15 * 60e3)) rate.delete(k); }, 15 * 60e3).unref();
const ip = (req) => req.ip || req.socket.remoteAddress || 'x';
const norm = (v, max = 4000) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=').map(decodeURIComponent)).filter(([k]) => k));
const consent = (req) => /analytics:1/.test(cookies(req).mf_consent || '');
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Cotización (formulario) ----------
const BUDGETS = new Set(['', 'Hasta $5 MM', '$5–15 MM', '$15–30 MM', 'Sobre $30 MM', 'Prefiero conversarlo']);
const AUDIENCE = new Set(['', 'Hasta 50', '50–150', '150–300', '300–600', 'Solo grabación / sin público']);
router.post('/cotizaciones', async (req, res) => {
  if (limited(`q:${ip(req)}`, 5)) return res.status(429).json({ ok: false, message: 'Recibimos varias solicitudes. Espera unos minutos.' });
  const b = req.body || {};
  const v = { name: norm(b.name, 120), email: norm(b.email, 160), company: norm(b.company, 160), phone: norm(b.phone, 40), projectType: norm(b.projectType, 80), eventDate: norm(b.eventDate, 10), audience: norm(b.audience, 40), budget: norm(b.budget, 40), message: norm(b.message, 3000), source: norm(b.source, 200) };
  const e = {};
  if (norm(b.website)) e.form = 'No fue posible procesar la solicitud.';
  if (v.name.length < 2) e.name = 'Escribe tu nombre (mínimo 2 letras).';
  if (!emailOk(v.email)) e.email = 'Revisa el correo: debe verse como nombre@empresa.cl';
  if (v.company.length < 2) e.company = 'Indica una empresa, marca o productora (o “Particular”).';
  if (v.phone && !/^[+\d\s()-]{7,20}$/.test(v.phone)) e.phone = 'Usa sólo números, espacios y +. Ej.: +56 9 1234 5678';
  if (!SERVICES.some((s) => s.label === v.projectType)) e.projectType = 'Elige el formato que más se parezca a tu idea (o “Otro”).';
  if (v.eventDate && (!/^\d{4}-\d{2}-\d{2}$/.test(v.eventDate) || new Date(v.eventDate) < new Date(Date.now() - 864e5))) e.eventDate = 'La fecha debe ser hoy o posterior.';
  if (!BUDGETS.has(v.budget)) e.budget = 'Selecciona un rango de la lista.';
  if (!AUDIENCE.has(v.audience)) v.audience = '';
  if (v.message.length < 20) e.message = `Cuéntanos un poco más: faltan ${20 - v.message.length} caracteres.`;
  if (!(b.consent === true || b.consent === 'on')) e.consent = 'Necesitamos tu autorización para responderte.';
  if (Object.keys(e).length) return res.status(422).json({ ok: false, message: e.form || 'Revisa los campos marcados; el resto de tu información se mantiene.', fields: e });
  const visitorId = consent(req) ? norm(cookies(req).mf_vid, 64) : '';
  const { dealId } = createLeadFromWeb({ ...v, visitorId });
  if (visitorId) run('INSERT INTO events(type,vid,sid,path,label) VALUES(?,?,?,?,?)', 'lead', visitorId, cookies(req).mf_sid || '', '/contacto/', v.projectType);
  const notify = process.env.MADIS_NOTIFY_TO || setting('contact', {}).email;
  sendMail({ to: notify, replyTo: v.email, subject: `Nueva cotización · ${v.projectType} · ${v.company}`, title: 'Nueva solicitud desde la web', html: `<p><b>${esc(v.name)}</b> (${esc(v.company)}) · ${esc(v.email)} · ${esc(v.phone)}</p><p>${esc(v.projectType)} · ${esc(v.eventDate || 'fecha por definir')} · ${esc(v.audience || '—')} · ${esc(v.budget || '—')}</p><p>${esc(v.message)}</p><p>Oportunidad #${dealId} en el CRM.</p>` });
  sendMail({ to: v.email, subject: 'Recibimos tu solicitud · Madis Films', title: `Gracias, ${esc(v.name.split(' ')[0])}`, html: `<p>Recibimos tu solicitud para <b>${esc(v.projectType)}</b>. Un productor te responderá en menos de 24 horas hábiles.</p><p>Si es urgente, escríbenos por WhatsApp al ${esc(SITE.whatsappNumber || '+56 9 8729 5932')}.</p>` });
  res.status(201).json({ ok: true, message: `Gracias, ${v.name.split(' ')[0]}. Recibimos tu solicitud: te responderemos en menos de 24 horas hábiles y te enviamos una copia a ${v.email}.` });
});

// ---------- Visitas técnicas (agendamiento) ----------
function slots() {
  const c = setting('visits', { days: [1, 2, 3, 4, 5], from: 10, to: 18, slotMinutes: 60, leadDays: 2, horizonDays: 45 });
  const busy = all("SELECT start_at, end_at FROM bookings WHERE status<>'cancelada' AND end_at >= datetime('now')");
  const out = [];
  for (let d = c.leadDays; d <= c.horizonDays; d++) {
    const day = new Date(Date.now() + d * 864e5);
    if (!c.days.includes(day.getDay())) continue;
    const date = day.toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
    const times = [];
    for (let m = c.from * 60; m + c.slotMinutes <= c.to * 60; m += c.slotMinutes) {
      const hh = (x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
      const s = `${date} ${hh(m)}`; const e = `${date} ${hh(m + c.slotMinutes)}`;
      if (!busy.some((b) => b.start_at < e && b.end_at > s)) times.push(hh(m));
    }
    if (times.length) out.push({ date, times });
  }
  return { slots: out, minutes: c.slotMinutes };
}
router.get('/visitas/slots', (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json({ ok: true, ...slots() }); });
router.post('/visitas', async (req, res) => {
  if (limited(`v:${ip(req)}`, 4)) return res.status(429).json({ ok: false, message: 'Demasiadas solicitudes. Intenta más tarde.' });
  const b = req.body || {}; const name = norm(b.name, 120); const email = norm(b.email, 160); const date = norm(b.date, 10); const time = norm(b.time, 5); const company = norm(b.company, 160);
  const e = {};
  if (name.length < 2) e.name = 'Escribe tu nombre.'; if (!emailOk(email)) e.email = 'Correo inválido.';
  const { slots: av, minutes } = slots(); if (!av.find((d) => d.date === date)?.times.includes(time)) e.time = 'Ese horario ya no está disponible. Elige otro.';
  if (!(b.consent === true || b.consent === 'on')) e.consent = 'Necesitamos tu autorización para confirmar la visita.';
  if (Object.keys(e).length) return res.status(422).json({ ok: false, message: 'Revisa los datos de la visita.', fields: e });
  const { dealId, contactId } = createLeadFromWeb({ name, email, company, phone: norm(b.phone, 40), projectType: 'Visita técnica', message: norm(b.message, 1000) || 'Solicitud de visita técnica al estudio', source: 'Agenda de visitas', visitorId: consent(req) ? norm(cookies(req).mf_vid, 64) : '' });
  run("UPDATE deals SET stage='visita', probability=40 WHERE id=?", dealId);
  const [h, m] = time.split(':').map(Number); const endM = h * 60 + m + minutes;
  const end = `${date} ${String(Math.floor(endM / 60)).padStart(2, '0')}:${String(endM % 60).padStart(2, '0')}`;
  run('INSERT INTO bookings(title,type,status,start_at,end_at,deal_id,contact_id,notes) VALUES(?,?,?,?,?,?,?,?)', `Visita técnica · ${company || name}`, 'visita', 'tentativa', `${date} ${time}`, end, dealId, contactId, norm(b.message, 1000));
  sendMail({ to: email, subject: 'Tu visita al Estudio 4 · Madis Films', title: 'Visita técnica agendada', html: `<p>Te esperamos el <b>${date}</b> a las <b>${time} h</b> en el Estudio N.º 4 de TVN (Av. Bellavista 099, Providencia). Te confirmaremos por correo antes de la visita.</p><p>Si necesitas cambiarla, responde este correo.</p>` });
  sendMail({ to: process.env.MADIS_NOTIFY_TO || setting('contact', {}).email, subject: `Visita agendada ${date} ${time} · ${company || name}`, title: 'Nueva visita técnica', html: `<p>${esc(name)} · ${esc(email)} · ${esc(company)}</p>` });
  res.status(201).json({ ok: true, message: `¡Listo! Reservamos tu visita el ${date} a las ${time} h. Te enviamos la confirmación a ${email}.` });
});

// ---------- Búsqueda ----------
let pagesForSearch = () => [];
export const setSearchPages = (fn) => { pagesForSearch = fn; };
router.get('/buscar', (req, res) => {
  const q = norm(req.query.q, 80);
  if (q && consent(req)) run('INSERT INTO events(type,vid,sid,path,label) VALUES(?,?,?,?,?)', 'search', norm(cookies(req).mf_vid, 64), norm(cookies(req).mf_sid, 64), '/buscar/', q);
  res.json({ ok: true, q, results: q ? searchSite(q, pagesForSearch()).map(({ score, ...r }) => r) : [] });
});

// ---------- Newsletter ----------
router.post('/newsletter', (req, res) => {
  if (limited(`n:${ip(req)}`, 5)) return res.status(429).json({ ok: false, message: 'Intenta más tarde.' });
  const email = norm(req.body?.email, 160);
  if (!emailOk(email)) return res.status(422).json({ ok: false, message: 'Escribe un correo válido.' });
  run('INSERT OR IGNORE INTO subscribers(email,source) VALUES(?,?)', email, norm(req.body?.source, 80) || 'footer');
  res.json({ ok: true, message: 'Listo: te avisaremos de novedades del estudio (máx. 1 correo al mes).' });
});

// ---------- Analítica consentida ----------
const TRACK = new Set(['page_view', 'section_view', 'scroll', 'click', 'download', 'zone', 'video', 'form_start', 'form_submit', 'page_exit', 'logo', 'consent', 'search']);
const deviceOf = (ua = '') => (/iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'móvil' : 'escritorio');
router.post('/track', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!consent(req) || limited(`t:${ip(req)}`, 600)) return res.status(204).end();
  const c = cookies(req); const vid = norm(c.mf_vid, 64); const sid = norm(c.mf_sid, 64);
  if (!/^[a-z0-9-]{8,64}$/i.test(vid)) return res.status(204).end();
  const stmt = 'INSERT INTO events(type,vid,sid,path,label,value,ref,utm,lang,vw,device) VALUES(?,?,?,?,?,?,?,?,?,?,?)';
  for (const ev of (Array.isArray(req.body?.events) ? req.body.events : []).slice(0, 40)) {
    if (!TRACK.has(ev?.type)) continue;
    const pv = ev.type === 'page_view';
    run(stmt, ev.type, vid, sid, norm(ev.path, 200), norm(ev.label, 120), Number.isFinite(+ev.value) ? Math.round(+ev.value) : null, pv ? norm(ev.ref, 300) : null, pv ? norm(ev.utm, 200) : null, pv ? norm(ev.lang, 20) : null, pv ? Math.round(+ev.vw || 0) : null, pv ? deviceOf(req.headers['user-agent']) : null);
  }
  res.status(204).end();
});

// ---------- Cotización pública: aceptar ----------
router.post('/cotizacion/:token/aceptar', (req, res) => {
  const q = get('SELECT * FROM quotes WHERE public_token=?', req.params.token);
  if (!q) return res.status(404).send('Cotización no encontrada');
  if (!['aceptada', 'rechazada', 'vencida'].includes(q.status)) {
    run("UPDATE quotes SET status='aceptada', accepted_at=datetime('now') WHERE id=?", q.id);
    if (q.deal_id) run("UPDATE deals SET stage='ganado', probability=100, value_clp=?, updated_at=datetime('now') WHERE id=?", q.total, q.deal_id);
    if (q.deal_id && !get('SELECT id FROM aftersales WHERE deal_id=?', q.deal_id)) { const d = get('SELECT * FROM deals WHERE id=?', q.deal_id); run('INSERT INTO aftersales(deal_id,contact_id,title,status,survey_token,followup_at) VALUES(?,?,?,?,?,?)', d.id, d.contact_id, d.title, 'en producción', randomBytes(18).toString('base64url'), d.event_date); }
    sendMail({ to: process.env.MADIS_NOTIFY_TO || setting('contact', {}).email, subject: `✔ Cotización ${q.number} aceptada`, title: 'Cotización aceptada por el cliente', html: `<p>Total ${q.total.toLocaleString('es-CL')} CLP.</p>` });
  }
  res.redirect(303, `/cotizacion/${req.params.token}?aceptada=1`);
});

// ---------- Encuesta post venta ----------
router.post('/encuesta/:token', (req, res) => {
  const a = get('SELECT * FROM aftersales WHERE survey_token=?', req.params.token);
  if (!a) return res.status(404).json({ ok: false, message: 'Encuesta no encontrada.' });
  const nps = Number(req.body?.nps); const csat = Number(req.body?.csat);
  if (!(nps >= 0 && nps <= 10) || !(csat >= 1 && csat <= 5)) return res.status(422).json({ ok: false, message: 'Elige una puntuación en ambas preguntas.' });
  run("UPDATE aftersales SET nps=?, csat=?, comment=?, responded_at=datetime('now'), status='respondida' WHERE id=?", nps, csat, norm(req.body?.comment, 2000), a.id);
  if (nps <= 6) run("INSERT INTO tickets(number,contact_id,deal_id,subject,category,priority,status,channel,public_token) VALUES(?,?,?,?,?,?,?,?,?)", nextNumber('TK', 'tickets'), a.contact_id, a.deal_id, `Seguimiento NPS ${nps}: ${a.title || ''}`, 'reclamo', 'alta', 'abierto', 'encuesta', randomBytes(18).toString('base64url'));
  res.json({ ok: true, message: '¡Gracias! Tu respuesta ya llegó al equipo.' });
});

// ---------- Soporte post venta ----------
router.post('/soporte', async (req, res) => {
  if (limited(`s:${ip(req)}`, 5)) return res.status(429).json({ ok: false, message: 'Intenta más tarde.' });
  const b = req.body || {}; const name = norm(b.name, 120); const email = norm(b.email, 160); const subject = norm(b.subject, 160); const body = norm(b.body, 4000); const category = norm(b.category, 40) || 'soporte';
  const e = {};
  if (name.length < 2) e.name = 'Escribe tu nombre.'; if (!emailOk(email)) e.email = 'Correo inválido.'; if (subject.length < 4) e.subject = 'Escribe un asunto breve.'; if (body.length < 10) e.body = 'Cuéntanos qué necesitas (mínimo 10 caracteres).';
  if (Object.keys(e).length) return res.status(422).json({ ok: false, message: 'Revisa los campos marcados.', fields: e });
  let contact = get('SELECT id FROM contacts WHERE email=?', email);
  if (!contact) contact = { id: Number(run('INSERT INTO contacts(name,email,source,consent) VALUES(?,?,?,1)', name, email, 'soporte web').lastInsertRowid) };
  const deal = norm(b.reference, 40) ? get("SELECT deal_id FROM quotes WHERE number=?", norm(b.reference, 40)) : null;
  const tk = randomBytes(18).toString('base64url'); const number = nextNumber('TK', 'tickets');
  const id = Number(run('INSERT INTO tickets(number,contact_id,deal_id,subject,category,priority,status,channel,public_token) VALUES(?,?,?,?,?,?,?,?,?)', number, contact.id, deal?.deal_id || null, subject, ['soporte', 'material / copias', 'facturación', 'reclamo', 'nueva solicitud'].includes(category) ? category : 'soporte', 'media', 'abierto', 'web', tk).lastInsertRowid);
  run('INSERT INTO ticket_messages(ticket_id,author,body) VALUES(?,?,?)', id, name, body);
  const link = `${SITE.origin}/soporte/${tk}`;
  sendMail({ to: email, subject: `Recibimos tu solicitud ${number}`, title: 'Ticket de soporte creado', html: `<p>Tu solicitud <b>${number}</b> fue registrada. Puedes seguirla y responder aquí:</p><p><a href="${link}">${link}</a></p>` });
  sendMail({ to: process.env.MADIS_NOTIFY_TO || setting('contact', {}).email, subject: `Nuevo ticket ${number}: ${subject}`, title: 'Nuevo ticket de post venta', html: `<p>${esc(name)} · ${esc(email)}</p><p>${esc(body)}</p>` });
  res.status(201).json({ ok: true, message: `Ticket ${number} creado. Te enviamos el enlace de seguimiento a ${email}.`, url: `/soporte/${tk}` });
});
router.post('/soporte/:token/mensajes', (req, res) => {
  const t = get('SELECT t.*, c.name FROM tickets t LEFT JOIN contacts c ON c.id=t.contact_id WHERE public_token=?', req.params.token);
  const body = norm(req.body?.body, 4000);
  if (!t) return res.status(404).json({ ok: false });
  if (body.length < 2) return res.status(422).json({ ok: false, message: 'Escribe tu mensaje.' });
  run('INSERT INTO ticket_messages(ticket_id,author,body) VALUES(?,?,?)', t.id, t.name || 'Cliente', body);
  run("UPDATE tickets SET status=CASE WHEN status IN ('resuelto','cerrado','esperando cliente') THEN 'abierto' ELSE status END, updated_at=datetime('now') WHERE id=?", t.id);
  res.status(201).json({ ok: true });
});

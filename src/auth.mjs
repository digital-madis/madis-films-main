/** Autenticación del panel: contraseñas scrypt, sesiones en cookie HttpOnly, CSRF y roles. */
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { get, run } from './db.mjs';

export const ROLES = {
  admin: 'Administración (todo)',
  ventas: 'Ventas / CRM',
  produccion: 'Producción (agenda, inventario, post venta)',
  editor: 'Contenido (CMS, noticias, medios)'
};
/** Permisos por módulo. */
export const ACCESS = {
  dashboard: ['admin', 'ventas', 'produccion', 'editor'],
  crm: ['admin', 'ventas'],
  quotes: ['admin', 'ventas'],
  catalog: ['admin', 'ventas'],
  agenda: ['admin', 'ventas', 'produccion'],
  inventory: ['admin', 'produccion'],
  aftersales: ['admin', 'ventas', 'produccion'],
  tickets: ['admin', 'ventas', 'produccion'],
  cms: ['admin', 'editor'],
  analytics: ['admin', 'ventas', 'editor'],
  users: ['admin'],
  settings: ['admin']
};

const SESSION_HOURS = 12;
const COOKIE = 'mf_admin';

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(pw, stored = '') {
  const [, s, h] = stored.split('$');
  if (!s || !h) return false;
  const hash = scryptSync(pw, Buffer.from(s, 'base64'), 64, { N: 16384, r: 8, p: 1 });
  const ref = Buffer.from(h, 'base64');
  return ref.length === hash.length && timingSafeEqual(ref, hash);
}

const parseCookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

export function createSession(res, user, req) {
  const token = randomBytes(32).toString('base64url');
  const csrf = randomBytes(24).toString('base64url');
  const expires = new Date(Date.now() + SESSION_HOURS * 3600e3);
  run('INSERT INTO sessions(token,user_id,csrf,expires_at,ip,ua) VALUES(?,?,?,?,?,?)', token, user.id, csrf, expires.toISOString(), req.ip || '', (req.headers['user-agent'] || '').slice(0, 200));
  run("UPDATE users SET last_login=datetime('now') WHERE id=?", user.id);
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
  return csrf;
}
export function destroySession(req, res) {
  const t = parseCookies(req)[COOKIE];
  if (t) run('DELETE FROM sessions WHERE token=?', t);
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}
export function currentUser(req) {
  const t = parseCookies(req)[COOKIE];
  if (!t) return null;
  const row = get(`SELECT s.csrf, s.expires_at, u.id, u.name, u.email, u.role, u.active FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?`, t);
  if (!row || !row.active || new Date(row.expires_at) < new Date()) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role, csrf: row.csrf };
}

/** Middleware: exige sesión; en métodos que escriben valida el token CSRF. */
export function requireUser(module) {
  return (req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const user = currentUser(req);
    if (!user) return res.status(401).json({ ok: false, message: 'Sesión expirada. Ingresa nuevamente.' });
    if (module && !ACCESS[module]?.includes(user.role)) return res.status(403).json({ ok: false, message: 'Tu rol no tiene acceso a este módulo.' });
    if (!['GET', 'HEAD'].includes(req.method) && req.headers['x-csrf-token'] !== user.csrf) return res.status(403).json({ ok: false, message: 'Token de seguridad inválido. Recarga el panel.' });
    req.user = user;
    next();
  };
}
export const can = (user, module) => Boolean(user && ACCESS[module]?.includes(user.role));
export function audit(user, action, entity, id, detail = '') { run('INSERT INTO audit(user_id,action,entity,entity_id,detail) VALUES(?,?,?,?,?)', user?.id ?? null, action, entity, String(id ?? ''), String(detail).slice(0, 500)); }

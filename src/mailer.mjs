/** Envío de correos (SMTP opcional). Si no hay SMTP configurado, registra el correo en data/outbox.ndjson. */
import { appendFile } from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from './db.mjs';

let transport = null;
async function getTransport() {
  if (transport || !process.env.SMTP_HOST) return transport;
  const { default: nodemailer } = await import('nodemailer');
  transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === 'true', auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  return transport;
}

const wrap = (title, html) => `<!doctype html><html lang="es"><body style="margin:0;background:#0b0b0d;font-family:Arial,sans-serif;color:#f5f5f2"><table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px"><table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#141417;border-radius:20px;padding:32px"><tr><td><p style="font-size:12px;letter-spacing:3px;color:#ff4b1a;margin:0 0 12px">MADIS FILMS</p><h1 style="font-size:22px;margin:0 0 16px">${title}</h1><div style="font-size:15px;line-height:1.6;color:#d6d8dc">${html}</div><p style="font-size:12px;color:#8a8f99;margin-top:28px">Estudio N.º 4 de TVN · Av. Bellavista 099, Providencia · Santiago de Chile<br>contacto@madis.cl · +56 9 8729 5932</p></td></tr></table></td></tr></table></body></html>`;

export async function sendMail({ to, subject, title, html, replyTo }) {
  const message = { from: process.env.SMTP_FROM || process.env.SMTP_USER || 'Madis Films <contacto@madis.cl>', to, subject, replyTo, html: wrap(title || subject, html) };
  try {
    const t = await getTransport();
    if (t) { await t.sendMail(message); return { sent: true }; }
  } catch (e) { console.error('SMTP:', e.message); }
  await appendFile(path.join(DATA_DIR, 'outbox.ndjson'), `${JSON.stringify({ at: new Date().toISOString(), to, subject })}\n`).catch(() => {});
  return { sent: false, queued: true };
}

import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const { migrate, get } = await import('./src/db.mjs');
migrate();
const { seed } = await import('./src/seed.mjs');
seed();
const { refreshContent } = await import('./src/content.mjs');
refreshContent();
const { getPage, PUBLIC_PATHS, SITEMAP_PAGES, SEARCH_PAGES } = await import('./src/pages.mjs');
const { dynamicSitemap } = await import('./src/pages/extra.mjs');
const { renderDocument, renderNotFound } = await import('./src/template.mjs');
const { ASSETS, SITE, heroVideoSources } = await import('./src/site-data.mjs');
const adminApi = await import('./src/admin-api.mjs');
const publicApi = await import('./src/public-api.mjs');
publicApi.setSearchPages(SEARCH_PAGES);

const PORT = Number(process.env.PORT || 3000);
const PROD = process.env.NODE_ENV === 'production';
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression({ filter: (req, res) => !/\.(mp4|glb|zip|png|webp|avif|jpg|woff2)$/i.test(req.path) && compression.filter(req, res) }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  if (PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// ---------- SEO ----------
app.get('/sitemap.xml', (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const video = heroVideoSources().find((s) => s.codec === 'h264');
  const entry = (p, extra = '') => `<url><loc>${SITE.origin}${p.path}</loc><lastmod>${p.lastmod || today}</lastmod>${extra}${p.image ? `<image:image><image:loc>${SITE.origin}${p.image}</image:loc></image:image>` : ''}</url>`;
  const pages = SITEMAP_PAGES().map((p) => {
    const alt = Object.entries(p.alternates || (p.path === '/' ? { 'es-CL': '/', en: '/en/', 'x-default': '/' } : { 'es-CL': p.path }));
    const vid = p.path === '/' && video ? `<video:video><video:thumbnail_loc>${SITE.origin}${ASSETS.hero}</video:thumbnail_loc><video:title>Madis Films · Video portafolio</video:title><video:description>Producciones en el estudio virtual con muro LED de Madis Films, Santiago de Chile.</video:description><video:content_loc>${SITE.origin}${video.src}</video:content_loc></video:video>` : '';
    return entry(p, `<priority>${p.path === '/' ? '1.0' : '0.8'}</priority>${alt.map(([h, href]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${SITE.origin}${href}"/>`).join('')}${vid}`);
  });
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${pages.join('')}${dynamicSitemap().map((p) => entry(p, '<priority>0.6</priority>')).join('')}</urlset>`);
});
app.get('/robots.txt', (_req, res) => res.type('text').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /soporte/\nDisallow: /encuesta/\nDisallow: /cotizacion/\nDisallow: /buscar/\n\nSitemap: ${SITE.origin}/sitemap.xml\n`));

// ---------- Estáticos ----------
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'], index: false,
  setHeaders(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.avif') res.setHeader('Content-Type', 'image/avif');
    if (ext === '.glb') res.setHeader('Content-Type', 'model/gltf-binary');
    if (ext === '.dae') res.setHeader('Content-Type', 'model/vnd.collada+xml');
    if (ext === '.webmanifest') res.setHeader('Content-Type', 'application/manifest+json');
    if (filePath.includes(`${path.sep}descargas${path.sep}`)) { res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`); res.setHeader('X-Robots-Tag', 'noindex'); }
    const media = ['.mp4', '.webp', '.avif', '.png', '.jpg', '.jpeg', '.svg', '.glb', '.woff2', '.ico'].includes(ext);
    res.setHeader('Cache-Control', PROD ? (media ? 'public, max-age=2592000, stale-while-revalidate=86400' : 'public, max-age=3600') : 'no-cache');
  }
}));

// ---------- APIs ----------
app.use('/api/admin', adminApi.router);
app.use('/api', publicApi.router);

// ---------- Panel /admin (SPA) ----------
app.get(['/admin', '/admin/', '/admin/*'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

// ---------- Cotización pública ----------
app.get('/cotizacion/:token', (req, res) => {
  const q = get('SELECT * FROM quotes WHERE public_token=?', req.params.token);
  if (!q) return res.status(404).type('html').send(renderNotFound(req.path));
  res.setHeader('X-Robots-Tag', 'noindex'); res.type('html').send(adminApi.renderQuoteDocument(q, { publicView: true }));
});

// ---------- Páginas ----------
app.get(PUBLIC_PATHS.map((p) => p.replace(/\/$/, '')).filter(Boolean), (req, res, next) => (req.path.endsWith('/') ? next() : res.redirect(301, `${req.path}/`)));
app.get(['/noticias/:slug', '/portafolio/:slug'], (req, res, next) => (req.path.endsWith('/') ? next() : res.redirect(301, `${req.path}/`)));
app.get('*', (req, res, next) => {
  const page = getPage(req.path, req.query);
  if (!page) return next();
  res.setHeader('Cache-Control', PROD && !page.dynamic && !page.dynamicQuery ? 'public, max-age=120' : 'no-cache');
  if (page.noindex) res.setHeader('X-Robots-Tag', 'noindex');
  res.type('html').send(renderDocument(page));
});
app.use((req, res) => res.status(404).type('html').send(renderNotFound(req.path)));
app.use((error, req, res, _next) => { console.error(error); res.status(500).json({ ok: false, message: 'No pudimos procesar la solicitud.' }); });

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Madis Films disponible en http://localhost:${PORT}  ·  Panel: http://localhost:${PORT}/admin`);
  if (!get('SELECT id FROM users LIMIT 1')) console.log('Primer ingreso: abre http://localhost:%d/admin para crear el usuario administrador.', PORT);
});

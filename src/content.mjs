/** Puente CMS → sitio público. Lee la base de datos y actualiza los datos que usan las plantillas. */
import { all, get, setting } from './db.mjs';
import { SITE, SERVICES, PORTFOLIO_PROJECTS, CLIENT_LOGOS, FAQ } from './site-data.mjs';

const replace = (arr, rows) => { arr.splice(0, arr.length, ...rows); };
let pagesMeta = {};
let lastUpdated = new Date().toISOString();

export function refreshContent() {
  const svc = all('SELECT * FROM services WHERE active=1 ORDER BY sort, id');
  if (svc.length) replace(SERVICES, svc.map((s, i) => ({ id: s.slug || String(s.id), label: s.label, index: String(i + 1).padStart(2, '0'), image: s.image, alt: s.alt || s.label, text: s.text || '' })));
  const prj = all('SELECT * FROM projects WHERE published=1 ORDER BY sort, id');
  if (prj.length) replace(PORTFOLIO_PROJECTS, prj.map((p) => ({ id: p.slug, title: p.title, image: p.image, alt: p.alt, client: p.client, category: p.category, year: p.year, summary: p.summary, body: p.body, video: p.video_url, gallery: safeJson(p.gallery, []), featured: Boolean(p.featured), updated: p.updated_at })));
  const br = all('SELECT * FROM brands WHERE active=1 ORDER BY sort, id');
  if (br.length) replace(CLIENT_LOGOS, br.map((b) => ({ id: b.slug, name: b.name, fg: b.fg, bg: b.bg || '', mono: b.mono, color: b.color, url: b.url })));
  const fq = all('SELECT * FROM faqs WHERE active=1 ORDER BY sort, id');
  if (fq.length) replace(FAQ, fq.map((x) => ({ q: x.q, a: x.a, category: x.category })));
  const contact = setting('contact');
  if (contact) Object.assign(SITE, { phone: contact.phone, phoneHref: contact.phoneHref, whatsapp: contact.whatsapp, email: contact.email, address: contact.address, hours: contact.hours, whatsappNumber: contact.whatsappNumber });
  const social = setting('social'); if (social) Object.assign(SITE.social, social);
  pagesMeta = Object.fromEntries(all('SELECT * FROM pages').map((p) => [p.slug, p]));
  lastUpdated = get(`SELECT MAX(u) u FROM (SELECT MAX(updated_at) u FROM projects UNION ALL SELECT MAX(updated_at) FROM posts UNION ALL SELECT MAX(updated_at) FROM pages UNION ALL SELECT MAX(created_at) FROM media)`)?.u || lastUpdated;
}
const safeJson = (s, d) => { try { return JSON.parse(s); } catch { return d; } };

/** Sobrescrituras SEO/encabezado editables desde Admin → Páginas. */
export const pageOverride = (slug) => pagesMeta[slug] || null;
export const siteLastUpdated = () => lastUpdated;
export const announcement = () => setting('announcement', null);

export const publishedPosts = () => all("SELECT * FROM posts WHERE status='publicado' ORDER BY published_at DESC, id DESC");
export const postBySlug = (slug) => get("SELECT * FROM posts WHERE slug=? AND status='publicado'", slug);
export const projectBySlug = (slug) => PORTFOLIO_PROJECTS.find((p) => p.id === slug);

/** Índice de búsqueda interno (páginas, proyectos, noticias, FAQ, servicios). */
export function searchSite(q, pages) {
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const terms = norm(q).split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return [];
  const docs = [
    ...pages.map((p) => ({ type: 'Página', title: p.title.split('|')[0].trim(), url: p.path, text: `${p.description} ${p.searchText || ''}` })),
    ...PORTFOLIO_PROJECTS.map((p) => ({ type: 'Proyecto', title: p.title, url: `/portafolio/${p.id}/`, text: `${p.client || ''} ${p.category || ''} ${p.summary || ''}`, image: p.image })),
    ...publishedPosts().map((p) => ({ type: 'Noticia', title: p.title, url: `/noticias/${p.slug}/`, text: `${p.excerpt} ${p.body}`, image: p.image })),
    ...FAQ.map((f) => ({ type: 'Pregunta frecuente', title: f.q, url: '/ayuda/#faq', text: f.a })),
    ...SERVICES.map((s) => ({ type: 'Formato', title: s.label, url: `/servicios/#formato-${s.id}`, text: s.text, image: s.image }))
  ];
  return docs.map((d) => {
    const hay = norm(`${d.title} ${d.text}`); const title = norm(d.title);
    let score = 0; for (const t of terms) { if (title.includes(t)) score += 5; if (hay.includes(t)) score += 1 + (hay.split(t).length - 2) * 0.2; else return null; }
    const idx = hay.indexOf(terms[0]); const raw = `${d.text}`.replace(/\s+/g, ' ');
    return { ...d, score, snippet: raw.slice(Math.max(0, idx - 60), idx + 140).trim() };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 30);
}

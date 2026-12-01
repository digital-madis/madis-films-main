/** Páginas que resuelven hallazgos del análisis heurístico: Ayuda/FAQ, Buscador, Noticias (autor + fecha),
 *  detalle de proyectos con migas de pan, Términos, Soporte post venta, encuesta y cotización pública. */
import { ASSETS, FAQ, PORTFOLIO_PROJECTS, SITE } from '../site-data.mjs';
import { arrow, escapeHtml as e } from '../template.mjs';
import { ctaBand, faqSchema, pageHero, cardGrid } from '../components/ui.mjs';
import { publishedPosts, postBySlug, projectBySlug } from '../content.mjs';
import { get, all } from '../db.mjs';

const fmtDate = (d) => (d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const paragraphs = (t = '') => String(t).split(/\n\s*\n/).map((p) => `<p>${e(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');

function helpPage() {
  const cats = [...new Set(FAQ.map((f) => f.category || 'General'))];
  return {
    key: 'help', path: '/ayuda/', crumb: 'Ayuda',
    title: 'Ayuda y preguntas frecuentes · Estudio virtual | Madis Films',
    description: 'Resuelve dudas sobre el Estudio 4: capacidades del muro LED, reservas, tiempos de montaje, logística, pagos y soporte post venta.',
    searchText: FAQ.map((f) => `${f.q} ${f.a}`).join(' '),
    structuredData: faqSchema(),
    body: `${pageHero({ eyebrow: 'Centro de ayuda', title: '¿En qué te <mark>ayudamos?</mark>', copy: 'Respuestas rápidas sobre el estudio, reservas, producción y post venta. Si no encuentras lo que buscas, escríbenos y te responde una persona.' })}
    <section class="section-pad pt-0"><div class="container-xxl">
      <form class="help-search" action="/buscar/" role="search"><label class="visually-hidden" for="help-q">Buscar en el sitio</label><input id="help-q" name="q" type="search" class="form-control" placeholder="Busca: montaje, aforo, Unreal, facturación…"><button class="btn btn-mf btn-mf-primary" type="submit">Buscar</button></form>
      <div class="row g-3 mt-4 help-shortcuts">${[['Cotizar un proyecto', '/contacto/', 'Formulario en 2 minutos'], ['Agendar visita técnica', '/contacto/#agendar', 'Elige día y hora'], ['Soporte post venta', '/soporte/', 'Material, copias, facturación'], ['Planta y ficha técnica', '/estudio-virtual/#plano', 'PDF, 3D y fotos']].map(([t, h, s]) => `<div class="col-12 col-sm-6 col-lg-3"><a class="download-card" href="${h}" title="${e(t)}"><span><b>${t}</b><small>${s}</small></span><span class="download-arrow" aria-hidden="true">→</span></a></div>`).join('')}</div>
      <div class="row g-5 mt-2" id="faq">
        <div class="col-12 col-lg-3"><nav class="faq-cats" aria-label="Categorías de preguntas">${cats.map((c) => `<a href="#cat-${encodeURIComponent(c)}">${e(c)}</a>`).join('')}</nav></div>
        <div class="col-12 col-lg-9">${cats.map((c, ci) => `<h2 class="h4 mt-4 mb-3" id="cat-${encodeURIComponent(c)}">${e(c)}</h2><div class="accordion accordion-mf" id="acc-${ci}">${FAQ.filter((f) => (f.category || 'General') === c).map((f, i) => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#q-${ci}-${i}" aria-expanded="false" aria-controls="q-${ci}-${i}" data-track="faq" data-track-label="${e(f.q.slice(0, 60))}">${e(f.q)}</button></h3><div id="q-${ci}-${i}" class="accordion-collapse collapse"><div class="accordion-body">${e(f.a)}</div></div></div>`).join('')}</div>`).join('')}</div>
      </div>
    </div></section>
    ${ctaBand('¿Sigues con dudas?', `Escríbenos a ${SITE.email} o por WhatsApp: respondemos en horario hábil.`)}`
  };
}

function searchPage(q = '') {
  return {
    key: 'search', path: '/buscar/', crumb: 'Buscar', noindex: true, dynamicQuery: true,
    title: q ? `Resultados para “${q}” | Madis Films` : 'Buscar en el sitio | Madis Films',
    description: 'Busca proyectos, formatos, noticias y preguntas frecuentes de Madis Films.',
    body: `<section class="section-pad contact-section"><div class="container-xxl"><div class="row"><div class="col-12 col-lg-9">
      <p class="eyebrow">Buscador</p><h1 class="h-display">Busca en <mark>Madis Films.</mark></h1>
      <form class="help-search" action="/buscar/" role="search" data-search-form><label class="visually-hidden" for="q">Término de búsqueda</label><input id="q" name="q" type="search" class="form-control form-control-lg" value="${e(q)}" placeholder="Ej.: lanzamiento de auto, aforo, podcast, Unreal" autocomplete="off" autofocus aria-describedby="search-hint"><button class="btn btn-mf btn-mf-primary btn-lg" type="submit">Buscar</button></form>
      <p id="search-hint" class="small text-muted-mf mt-2">Busca en proyectos, formatos, noticias, preguntas frecuentes y páginas. Mientras escribes verás resultados.</p>
      <div class="search-results mt-4" data-search-results aria-live="polite"></div>
    </div></div></div></section>`
  };
}

function newsPage() {
  const posts = publishedPosts();
  return {
    key: 'news', path: '/noticias/', crumb: 'Noticias',
    title: 'Noticias y producción virtual en Chile | Madis Films',
    description: 'Novedades del Estudio 4, producciones, workshops y tecnología LED de Madis Films, con autor y fecha en cada artículo.',
    searchText: posts.map((p) => p.title).join(' '),
    structuredData: { '@context': 'https://schema.org', '@type': 'Blog', name: 'Noticias Madis Films', blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, datePublished: p.published_at, author: { '@type': 'Person', name: p.author }, url: `${SITE.origin}/noticias/${p.slug}/` })) },
    body: `${pageHero({ eyebrow: 'Noticias', title: 'Lo nuevo <mark>en el estudio.</mark>', copy: 'Producciones, aprendizajes y tecnología, contados por el equipo que las hace.' })}
    <section class="section-pad pt-0"><div class="container-xxl">${posts.length ? `<div class="row g-4">${posts.map((p) => `<div class="col-12 col-md-6 col-lg-4"><article class="card card-mf h-100"><div class="card-media"><img class="card-img-top" src="${e(p.image || ASSETS.hero)}" alt="${e(p.alt)}" loading="lazy" width="800" height="560"></div><div class="card-body"><p class="eyebrow mb-2">${e(p.category || 'Noticia')} · <time datetime="${e(p.published_at)}">${fmtDate(p.published_at)}</time></p><h2 class="card-title">${e(p.title)}</h2><p class="card-text">${e(p.excerpt || '')}</p><p class="small text-muted-mf mb-0">Por ${e(p.author)}${p.author_role ? ` · ${e(p.author_role)}` : ''}</p><a class="card-link stretched-link" href="/noticias/${e(p.slug)}/" title="Leer: ${e(p.title)}">Leer noticia ${arrow}</a></div></article></div>`).join('')}</div>` : '<p class="text-muted-mf">Pronto publicaremos novedades.</p>'}</div></section>`
  };
}

function postPage(p) {
  const url = `/noticias/${p.slug}/`;
  return {
    key: 'post', path: url, dynamic: true, ogType: 'article', image: p.image,
    crumbs: [['Inicio', '/'], ['Noticias', '/noticias/'], [p.title, url]],
    title: `${p.title} | Madis Films`, description: p.excerpt || p.title, imageAlt: p.alt,
    structuredData: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, image: `${SITE.origin}${p.image}`, datePublished: p.published_at, dateModified: p.updated_at, author: { '@type': 'Person', name: p.author, jobTitle: p.author_role }, publisher: { '@id': `${SITE.origin}/#organization` } },
    body: `<article class="section-pad contact-section"><div class="container-xxl"><div class="row justify-content-center"><div class="col-12 col-lg-8">
      <p class="eyebrow">${e(p.category || 'Noticia')}</p><h1 class="h-display">${e(p.title)}</h1>
      <p class="post-meta">Por <b>${e(p.author)}</b>${p.author_role ? ` · ${e(p.author_role)}` : ''} · <time datetime="${e(p.published_at)}">${fmtDate(p.published_at)}</time>${p.updated_at && p.updated_at.slice(0, 10) !== p.published_at ? ` · Actualizado ${fmtDate(p.updated_at)}` : ''}</p>
      ${p.image ? `<figure class="media-frame my-4"><img src="${e(p.image)}" alt="${e(p.alt)}" width="1200" height="800"></figure>` : ''}
      <div class="prose">${paragraphs(p.body)}</div>
      <a class="btn btn-mf btn-mf-ghost mt-4" href="/noticias/">← Volver a noticias</a>
    </div></div></div></article>${ctaBand()}`
  };
}

function projectPage(p) {
  const url = `/portafolio/${p.id}/`;
  const idx = PORTFOLIO_PROJECTS.findIndex((x) => x.id === p.id);
  const next = PORTFOLIO_PROJECTS[(idx + 1) % PORTFOLIO_PROJECTS.length];
  const related = PORTFOLIO_PROJECTS.filter((x) => x.id !== p.id && x.category === p.category).concat(PORTFOLIO_PROJECTS.filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 3);
  const video = p.video ? (/youtu/.test(p.video) ? `<div class="ratio ratio-16x9 media-frame my-4"><iframe src="https://www.youtube-nocookie.com/embed/${e((p.video.match(/(?:v=|be\/|embed\/)([\w-]{11})/) || [])[1] || '')}" title="Video: ${e(p.title)}" allowfullscreen loading="lazy"></iframe></div>` : `<video class="media-frame my-4 w-100" src="${e(p.video)}" controls preload="none"></video>`) : '';
  return {
    key: 'project', path: url, dynamic: true, image: p.image, imageAlt: p.alt,
    crumbs: [['Inicio', '/'], ['Portafolio', '/portafolio/'], [p.title, url]],
    title: `${p.title}${p.category ? ` · ${p.category}` : ''} | Portafolio Madis Films`, description: p.summary || `${p.title}: producción realizada en el estudio virtual de Madis Films.`,
    structuredData: { '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.title, image: `${SITE.origin}${p.image}`, creator: { '@id': `${SITE.origin}/#organization` }, about: p.category },
    body: `<section class="page-hero"><img class="page-hero-img" src="${e(p.image)}" alt="${e(p.alt)}" fetchpriority="high" width="1600" height="900"><div class="container-xxl page-hero-inner"><div class="row"><div class="col-12 col-lg-9"><p class="eyebrow">${e(p.category || 'Proyecto')}${p.year ? ` · ${e(p.year)}` : ''}</p><h1 class="h-display">${e(p.title)}</h1><p class="lead-mf">${e(p.summary || '')}</p></div></div></div></section>
    <section class="section-pad pt-0"><div class="container-xxl"><div class="row g-5"><div class="col-12 col-lg-8"><div class="prose">${paragraphs(p.body || '')}</div>${video}${(p.gallery || []).length ? `<div class="row g-3 mt-2">${p.gallery.map((g) => `<div class="col-6"><figure class="gallery-item"><img src="${e(g)}" alt="${e(p.title)} · imagen de la producción" loading="lazy"></figure></div>`).join('')}</div>` : ''}</div>
      <aside class="col-12 col-lg-4"><dl class="project-facts"><div><dt>Cliente</dt><dd>${e(p.client || p.title)}</dd></div><div><dt>Formato</dt><dd>${e(p.category || '—')}</dd></div><div><dt>Lugar</dt><dd>Estudio 4 · TVN, Santiago</dd></div></dl><a class="btn btn-mf btn-mf-primary w-100 mt-3" href="/contacto/?ref=${e(p.id)}" data-track="cta" data-track-label="proyecto-${e(p.id)}">Quiero algo así ${arrow}</a><a class="btn btn-mf btn-mf-ghost w-100 mt-2" href="/portafolio/${e(next.id)}/" title="Siguiente proyecto: ${e(next.title)}">Siguiente: ${e(next.title)} →</a></aside></div></div></section>
    <section class="section-pad pt-0"><div class="container-xxl"><h2 class="h-section mb-4">Proyectos <mark>relacionados</mark></h2>${cardGrid(related.map((r) => ({ image: r.image, alt: r.alt, kicker: r.category, title: r.title, href: `/portafolio/${r.id}/`, cta: 'Ver proyecto' })))}</div></section>`
  };
}

function termsPage() {
  return {
    key: 'terms', path: '/terminos/', crumb: 'Términos del servicio',
    title: 'Términos del servicio | Madis Films', description: 'Condiciones de uso del sitio y términos generales de cotización, reserva y uso del Estudio 4 de Madis Films.',
    body: `${pageHero({ eyebrow: 'Legal', title: 'Términos del <mark>servicio.</mark>', copy: `Vigentes desde el 6 de octubre de 2026. Para dudas legales escribe a ${SITE.email}.` })}
    <section class="section-pad pt-0"><div class="container-xxl"><div class="row"><div class="col-12 col-lg-8 prose legal">
      <h2 class="h4">1. Uso del sitio</h2><p>El contenido de madisfilms.com (textos, fotografías, videos, planos y modelos 3D) pertenece a Madis Films o a sus clientes y se ofrece para evaluar servicios. Los planos y modelos descargables son referenciales y no reemplazan una visita técnica.</p>
      <h2 class="h4">2. Cotizaciones</h2><p>Las cotizaciones son válidas por el plazo indicado en cada documento, en pesos chilenos más IVA. Una cotización se considera aceptada al confirmarla en línea o por escrito.</p>
      <h2 class="h4">3. Reservas y pagos</h2><p>La fecha queda reservada con el anticipo indicado en la cotización. El saldo se paga antes del evento o grabación, según lo acordado. Se emite factura electrónica.</p>
      <h2 class="h4">4. Cambios y cancelaciones</h2><p>Los cambios de fecha se gestionan según disponibilidad del estudio. Las condiciones de cancelación se informan en cada cotización.</p>
      <h2 class="h4">5. Material audiovisual</h2><p>La propiedad y uso del material producido se rigen por el acuerdo comercial de cada proyecto. Madis Films puede mostrar extractos en su portafolio salvo acuerdo de confidencialidad.</p>
      <h2 class="h4">6. Datos personales</h2><p>El tratamiento de datos se describe en la <a href="/privacidad/">política de privacidad y cookies</a>.</p>
      <p class="small text-muted-mf">Documento base para revisión legal de Madis Films.</p>
    </div></div></div></section>`
  };
}

function supportPage() {
  return {
    key: 'support', path: '/soporte/', crumb: 'Soporte post venta',
    title: 'Soporte post venta para clientes | Madis Films', description: 'Solicita copias de material, ajustes, facturación o reporta un problema después de tu evento o grabación en Madis Films.',
    scripts: '<script src="/assets/scripts/support.js" defer></script>',
    body: `${pageHero({ eyebrow: 'Post venta', title: 'Seguimos contigo <mark>después del rodaje.</mark>', copy: 'Material, copias, facturación o cualquier ajuste: crea un ticket y sigue su estado con un enlace privado.' })}
    <section class="section-pad pt-0"><div class="container-xxl"><div class="row g-5"><div class="col-12 col-lg-4"><ul class="list-unstyled contact-data"><li>Respuesta en 1 día hábil</li><li>Seguimiento con enlace privado</li><li>Encuesta de satisfacción al cerrar</li></ul><p class="small text-muted-mf mt-3">¿Urgente el día del evento? Llama al ${e(SITE.whatsappNumber || '+56 9 8729 5932')}.</p></div>
    <div class="col-12 col-lg-8"><form class="quote-form" data-support-form novalidate><div class="form-status" role="status" aria-live="polite" tabindex="-1"></div><div class="row g-3">
      <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="s-name" name="name" placeholder="Nombre" autocomplete="name" required><label for="s-name">Nombre *</label></div><small class="field-error" data-error-for="name"></small></div>
      <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="s-email" name="email" type="email" placeholder="Correo" autocomplete="email" required><label for="s-email">Correo *</label></div><small class="field-error" data-error-for="email"></small></div>
      <div class="col-12 col-md-6"><div class="form-floating"><select class="form-select" id="s-cat" name="category"><option>soporte</option><option>material / copias</option><option>facturación</option><option>reclamo</option><option>nueva solicitud</option></select><label for="s-cat">Tipo de solicitud</label></div></div>
      <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="s-ref" name="reference" placeholder="COT-2026-0001"><label for="s-ref">N.º de cotización (opcional)</label></div><small class="field-help">Aparece en tu cotización, ej. COT-2026-0012.</small></div>
      <div class="col-12"><div class="form-floating"><input class="form-control" id="s-subject" name="subject" placeholder="Asunto" required><label for="s-subject">Asunto *</label></div><small class="field-error" data-error-for="subject"></small></div>
      <div class="col-12"><div class="form-floating"><textarea class="form-control" id="s-body" name="body" placeholder="Detalle" style="height:150px" required></textarea><label for="s-body">¿Qué necesitas? *</label></div><small class="field-error" data-error-for="body"></small></div>
      <div class="col-12"><button class="btn btn-mf btn-mf-primary btn-lg" type="submit">Crear ticket ${arrow}</button></div></div></form></div></div></div></section>`
  };
}

function ticketPage(token) {
  const t = get('SELECT t.*, c.name FROM tickets t LEFT JOIN contacts c ON c.id=t.contact_id WHERE public_token=?', token);
  if (!t) return null;
  const msgs = all('SELECT * FROM ticket_messages WHERE ticket_id=? AND internal=0 ORDER BY id', t.id);
  return {
    key: 'ticket', path: `/soporte/${token}`, dynamic: true, noindex: true, crumbs: [['Inicio', '/'], ['Soporte', '/soporte/'], [t.number, '#']],
    title: `Ticket ${t.number} | Madis Films`, description: 'Seguimiento de solicitud de soporte.', scripts: '<script src="/assets/scripts/support.js" defer></script>',
    body: `<section class="section-pad contact-section"><div class="container-xxl"><div class="row justify-content-center"><div class="col-12 col-lg-8">
      <p class="eyebrow">Ticket ${e(t.number)} · ${e(t.category)}</p><h1 class="h-section">${e(t.subject)}</h1><p><span class="status-pill status-${e(t.status.replace(/\s/g, '-'))}">${e(t.status)}</span></p>
      <ol class="list-unstyled thread mt-4">${msgs.map((m) => `<li class="${m.author === t.name ? 'is-client' : 'is-team'}"><p class="small text-muted-mf mb-1">${e(m.author)} · ${e(m.created_at)}</p><div>${e(m.body).replace(/\n/g, '<br>')}</div></li>`).join('')}</ol>
      ${t.status !== 'cerrado' ? `<form class="quote-form mt-4" data-ticket-reply="${e(token)}" novalidate><div class="form-status" role="status" aria-live="polite"></div><label class="form-label" for="r-body">Responder</label><textarea class="form-control" id="r-body" name="body" rows="4" required></textarea><button class="btn btn-mf btn-mf-primary mt-3" type="submit">Enviar mensaje</button></form>` : '<p class="text-muted-mf">Este ticket está cerrado. Si necesitas algo más, crea uno nuevo.</p>'}
    </div></div></div></section>`
  };
}

function surveyPage(token) {
  const a = get('SELECT * FROM aftersales WHERE survey_token=?', token);
  if (!a) return null;
  const done = a.responded_at;
  return {
    key: 'survey', path: `/encuesta/${token}`, dynamic: true, noindex: true, breadcrumb: false,
    title: 'Encuesta de satisfacción | Madis Films', description: 'Cuéntanos cómo fue tu experiencia.', scripts: '<script src="/assets/scripts/support.js" defer></script>',
    body: `<section class="section-pad contact-section"><div class="container-xxl"><div class="row justify-content-center"><div class="col-12 col-lg-7">
      <p class="eyebrow">Post venta · ${e(a.title || 'Tu proyecto')}</p><h1 class="h-section">¿Cómo fue tu experiencia <mark>con nosotros?</mark></h1>
      ${done ? '<p class="lead-mf mt-4">¡Gracias! Ya recibimos tu respuesta.</p>' : `<form class="quote-form mt-4" data-survey="${e(token)}" novalidate><div class="form-status" role="status" aria-live="polite" tabindex="-1"></div>
        <fieldset><legend class="form-label">1. ¿Qué tan probable es que recomiendes Madis Films? (0 = nada, 10 = totalmente)</legend><div class="nps-scale">${Array.from({ length: 11 }, (_, i) => `<label><input type="radio" name="nps" value="${i}" required><span>${i}</span></label>`).join('')}</div></fieldset>
        <fieldset class="mt-4"><legend class="form-label">2. ¿Qué tan satisfecho quedaste con el resultado?</legend><div class="nps-scale csat">${['Muy insatisfecho', 'Insatisfecho', 'Neutral', 'Satisfecho', 'Muy satisfecho'].map((l, i) => `<label title="${l}"><input type="radio" name="csat" value="${i + 1}" required><span>${i + 1}</span></label>`).join('')}</div></fieldset>
        <label class="form-label mt-4" for="sv-c">3. ¿Algo que debamos mejorar o destacar? (opcional)</label><textarea class="form-control" id="sv-c" name="comment" rows="3"></textarea>
        <button class="btn btn-mf btn-mf-primary btn-lg mt-4" type="submit">Enviar respuesta</button></form>`}
    </div></div></div></section>`
  };
}

export function buildExtraPages() { return [helpPage(), searchPage(), newsPage(), termsPage(), supportPage()]; }

/** Rutas dinámicas (detalle de noticias y proyectos, ticket, encuesta). */
export function dynamicPage(pathname, query = {}) {
  let m;
  if (pathname === '/buscar/') return searchPage(String(query.q || '').slice(0, 80));
  if ((m = pathname.match(/^\/noticias\/([\w-]+)\/$/))) { const p = postBySlug(m[1]); return p ? postPage(p) : null; }
  if ((m = pathname.match(/^\/portafolio\/([\w-]+)\/$/))) { const p = projectBySlug(m[1]); return p ? projectPage(p) : null; }
  if ((m = pathname.match(/^\/soporte\/([\w-]{16,})$/))) return ticketPage(m[1]);
  if ((m = pathname.match(/^\/encuesta\/([\w-]{16,})$/))) return surveyPage(m[1]);
  return null;
}
export const dynamicSitemap = () => [...publishedPosts().map((p) => ({ path: `/noticias/${p.slug}/`, image: p.image, lastmod: (p.updated_at || p.published_at || '').slice(0, 10) })), ...PORTFOLIO_PROJECTS.map((p) => ({ path: `/portafolio/${p.id}/`, image: p.image, lastmod: (p.updated || '').slice(0, 10) }))];

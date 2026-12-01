import { ASSETS, NAVIGATION, SITE, SOCIALS } from './site-data.mjs';
import { siteLastUpdated } from './content.mjs';

const escapeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SOCIAL_ICONS = {
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.7" cy="6.4" r=".8" fill="currentColor" stroke="none"/>',
  youtube: '<rect x="2.5" y="4.5" width="19" height="15" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/>',
  linkedin: '<path d="M5 9v10M5 5.2v.2M9.5 19V9h4v1.6c.7-1.2 1.9-1.9 3.3-1.9 2.3 0 3.7 1.5 3.7 4.3V19h-4v-5.2c0-1.4-.5-2.2-1.6-2.2s-1.6.8-1.6 2.2V19z" stroke-linecap="round" stroke-linejoin="round"/>',
  tiktok: '<path d="M14 4v10.2a4.1 4.1 0 1 1-3.4-4.05M14 4c.7 2.7 2.5 4.1 5.5 4.3" stroke-linecap="round" stroke-linejoin="round"/>',
  facebook: '<path d="M14.5 20v-7h2.4l.4-3h-2.8V8.1c0-.9.3-1.5 1.6-1.5h1.4V3.9c-.7-.1-1.5-.2-2.4-.2-2.4 0-4.1 1.5-4.1 4.2V10H8.5v3H11v7z" stroke="none" fill="currentColor"/>'
};

export const arrow = '<svg class="i-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function socialLinks(className = 'social-links') {
  return `<ul class="${className} list-unstyled" aria-label="Redes sociales de Madis Films">${SOCIALS.map(({ id, label, href }) => `<li><a class="social-link" data-track="social" data-track-label="${id}" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${label} · Madis Films" title="${label}" data-cursor="${label}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">${SOCIAL_ICONS[id]}</svg></a></li>`).join('')}</ul>`;
}

function header(currentPath, lang) {
  const isEn = lang === 'en';
  const nav = NAVIGATION.map(({ href, label }) => `<li class="nav-item"><a class="nav-link" href="${href}"${currentPath === href || (href !== '/' && currentPath.startsWith(href)) ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<a class="skip-link visually-hidden-focusable" href="#contenido">${isEn ? 'Skip to content' : 'Saltar al contenido'}</a>
  <header class="site-header" data-header>
    <nav class="navbar navbar-expand-xl navbar-dark container-xxl" aria-label="Navegación principal">
      <a class="navbar-brand brand" href="/" aria-label="Madis Films, inicio"><img src="${ASSETS.logo}" alt="Madis Films" width="74" height="44"></a>
      <div class="d-flex align-items-center gap-2 order-xl-last">
        <a class="btn btn-mf btn-mf-primary btn-sm d-none d-sm-inline-flex" data-track="cta" data-track-label="nav-cotiza" href="/contacto/" data-magnetic>${isEn ? 'Get a quote' : 'Cotiza tu evento'} ${arrow}</a>
        <button class="lang-switch search-open" type="button" data-search-open aria-label="${isEn ? 'Search' : 'Buscar en el sitio'}" aria-controls="site-search" title="${isEn ? 'Search' : 'Buscar'}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
        <a class="lang-switch" href="${isEn ? '/' : '/en/'}" hreflang="${isEn ? 'es-CL' : 'en'}" lang="${isEn ? 'es' : 'en'}" aria-label="${isEn ? 'Ver sitio en español' : 'View site in English'}">${isEn ? 'ES' : 'EN'}</a>
        <button class="navbar-toggler menu-toggle" type="button" data-bs-toggle="offcanvas" data-bs-target="#menu" aria-controls="menu" aria-expanded="false" aria-label="Abrir menú"><span></span><span></span></button>
      </div>
      <div class="offcanvas offcanvas-end offcanvas-mf" tabindex="-1" id="menu" aria-labelledby="menu-title">
        <div class="offcanvas-header"><p class="offcanvas-title eyebrow" id="menu-title">Menú</p><button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Cerrar menú"></button></div>
        <div class="offcanvas-body">
          <ul class="navbar-nav ms-xl-auto me-xl-3">${nav}</ul>
          <div class="d-xl-none mt-auto pt-4">
            <a class="btn btn-mf btn-mf-primary w-100 mb-4" href="/contacto/" data-track="cta" data-track-label="menu-cotiza">Cotiza tu evento ${arrow}</a>
            ${socialLinks('social-links')}
          </div>
        </div>
      </div>
    </nav>
  </header>`;
}

function searchOverlay() {
  return `<div class="search-overlay" id="site-search" role="dialog" aria-modal="true" aria-label="Buscar en Madis Films" hidden><div class="container-xxl"><form action="/buscar/" role="search" class="search-overlay-form" data-search-form><label class="visually-hidden" for="overlay-q">Buscar</label><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><input id="overlay-q" name="q" type="search" placeholder="Busca proyectos, formatos, preguntas…" autocomplete="off"><button type="button" class="btn-close btn-close-white" data-search-close aria-label="Cerrar buscador"></button></form><div class="search-overlay-results" data-search-results aria-live="polite"></div><p class="small text-muted-mf mt-3">Sugerencias: <a href="/buscar/?q=aforo">aforo</a> · <a href="/buscar/?q=muro+LED">muro LED</a> · <a href="/buscar/?q=lanzamiento">lanzamiento</a> · <a href="/buscar/?q=podcast">podcast</a> · <a href="/ayuda/">centro de ayuda</a></p></div></div>`;
}

export function crumbsOf(page) {
  if (page.path === '/' || page.breadcrumb === false) return null;
  return page.crumbs || [['Inicio', '/'], [page.crumb || page.title.split('|')[0].trim(), page.path]];
}
function breadcrumbs(page) {
  const c = crumbsOf(page); if (!c) return '';
  return `<nav class="breadcrumbs container-xxl" aria-label="Migas de pan"><ol>${c.map(([label, href], i) => i === c.length - 1 ? `<li aria-current="page">${escapeHtml(label)}</li>` : `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join('')}</ol></nav>`;
}

function footer() {
  return `<footer class="site-footer" data-cursor-theme="dark">
    <div class="footer-marquee" aria-hidden="true"><div class="marquee-track"><span>La innovación nos mueve</span><span>Producción virtual</span><span>Estudio 4 · TVN</span><span>Santiago · Chile</span><span>La innovación nos mueve</span><span>Producción virtual</span><span>Estudio 4 · TVN</span><span>Santiago · Chile</span></div></div>
    <div class="container-xxl">
      <div class="row g-5">
        <div class="col-12 col-lg-4"><img class="footer-logo" src="${ASSETS.logo}" alt="Madis Films" width="114" height="68" loading="lazy"><p class="mt-4 text-muted-mf">Creatividad, diseño y tecnología para transformar escenarios, eventos y contenidos desde Santiago de Chile para el mundo.</p>${socialLinks('social-links mt-4')}</div>
        <div class="col-6 col-md-4 col-lg-2"><p class="eyebrow">Explora</p><ul class="list-unstyled footer-links">${NAVIGATION.map(({ href, label }) => `<li><a href="${href}">${label}</a></li>`).join('')}<li><a href="/workshop/">Workshop</a></li><li><a href="/buscar/">Buscar</a></li><li><a href="/en/" hreflang="en">English</a></li></ul></div>
        <div class="col-6 col-md-4 col-lg-3"><p class="eyebrow">Contacto</p><ul class="list-unstyled footer-links"><li><a href="${SITE.phoneHref}">${SITE.phone}</a></li><li><a href="mailto:${SITE.email}">${SITE.email}</a></li><li><a data-track="whatsapp" data-track-label="footer" href="${SITE.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp cotizaciones</a></li><li><a href="/contacto/">Cotiza tu evento</a></li></ul></div>
        <div class="col-12 col-md-4 col-lg-3"><p class="eyebrow">Estudio</p><address class="text-muted-mf">${SITE.address}</address><ul class="list-unstyled footer-links"><li><a href="https://maps.google.com/?q=${encodeURIComponent(SITE.address)}" target="_blank" rel="noopener noreferrer" data-track="map">Cómo llegar ${arrow}</a></li><li><a href="/ayuda/">Ayuda y preguntas frecuentes</a></li><li><a href="/soporte/">Soporte post venta</a></li><li><a href="/privacidad/">Política de privacidad y cookies</a></li><li><a href="/terminos/">Términos del servicio</a></li><li><button class="link-button" type="button" data-cookie-settings>Preferencias de cookies</button></li></ul></div>
      </div>
      <form class="newsletter" data-newsletter novalidate><label for="nl-email" class="eyebrow mb-0">Novedades del estudio (1 correo al mes)</label><div class="d-flex gap-2 flex-wrap"><input id="nl-email" name="email" type="email" class="form-control" placeholder="tu@empresa.cl" autocomplete="email" required><button class="btn btn-mf btn-mf-ghost" type="submit">Suscribirme</button></div><small class="newsletter-status" role="status" aria-live="polite"></small></form>
      <div class="footer-bottom"><span>© <span data-current-year>2026</span> Madis Films SpA · Chile · Sitio actualizado el <time datetime="${siteLastUpdated().slice(0, 10)}">${new Date(siteLastUpdated().replace(' ', 'T')).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}</time></span><a href="#contenido" class="to-top" data-cursor="Subir">Volver arriba ↑</a></div>
    </div>
  </footer>`;
}

function cookieBanner() {
  return `<section class="cookie-banner" data-cookie-banner role="dialog" aria-modal="false" aria-labelledby="cookie-title" aria-describedby="cookie-text" hidden>
    <div class="cookie-card">
      <div class="cookie-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-5-5Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8.5" cy="11" r="1.1" fill="currentColor"/><circle cx="12" cy="16" r="1.1" fill="currentColor"/><circle cx="15.5" cy="13" r="1" fill="currentColor"/></svg></div>
      <div>
        <p class="eyebrow mb-1">Cookies</p>
        <h2 id="cookie-title" class="h5">Mejoremos tu experiencia</h2>
        <p id="cookie-text">Usamos cookies propias para recordar tus preferencias y entender qué secciones del estudio te interesan, así preparamos mejores propuestas. Tú decides. <a href="/privacidad/">Más información</a>.</p>
        <form class="cookie-options" data-cookie-options hidden>
          <label class="form-check form-switch"><input class="form-check-input" type="checkbox" checked disabled> <span><b>Necesarias</b> · funcionamiento, seguridad y tu elección de cookies.</span></label>
          <label class="form-check form-switch"><input class="form-check-input" type="checkbox" name="analytics" checked> <span><b>Analítica</b> · páginas vistas, secciones, descargas y clics (sin datos de contacto).</span></label>
          <label class="form-check form-switch"><input class="form-check-input" type="checkbox" name="personalization" checked> <span><b>Experiencia</b> · recordar audio del video, idioma y recorrido.</span></label>
        </form>
        <div class="cookie-actions">
          <button type="button" class="btn btn-mf btn-mf-primary btn-sm" data-cookie-accept>Aceptar todas</button>
          <button type="button" class="btn btn-mf btn-mf-ghost btn-sm" data-cookie-reject>Solo necesarias</button>
          <button type="button" class="btn btn-link link-button btn-sm" data-cookie-configure aria-expanded="false">Configurar</button>
          <button type="button" class="btn btn-mf btn-mf-ghost btn-sm" data-cookie-save hidden>Guardar selección</button>
        </div>
      </div>
    </div>
  </section>`;
}

const fxChrome = `<div class="preloader" data-preloader aria-hidden="true"><div class="preloader-inner"><img src="${ASSETS.logo}" alt="" width="160" height="95"><span class="preloader-count" data-preloader-count>000</span></div><div class="preloader-shutter"></div></div>
  <div class="cursor" data-cursor-el aria-hidden="true"><span class="cursor-dot"></span><span class="cursor-ring"><span class="cursor-label" data-cursor-label></span></span></div>
  <div class="grain" aria-hidden="true"></div>`;

export function renderDocument(page) {
  const lang = page.lang || 'es';
  const canonical = `${SITE.origin}${page.path}`;
  const absoluteImage = `${SITE.origin}${page.image || ASSETS.hero}`;
  const sameAs = [SITE.social.instagram, SITE.social.youtube, SITE.social.linkedin, SITE.social.facebook];
  if (!SITE.social.tiktokIsSearch) sameAs.push(SITE.social.tiktok);
  const organization = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'EventVenue', 'ProfessionalService'],
    '@id': `${SITE.origin}/#organization`,
    name: SITE.name,
    alternateName: ['Madis Films Chile', 'Madis Estudio Virtual'],
    slogan: 'La innovación nos mueve',
    description: SITE.description,
    url: SITE.origin,
    logo: `${SITE.origin}/assets/icons/icon-512.png`,
    image: absoluteImage,
    telephone: SITE.phone,
    email: SITE.email,
    priceRange: '$$$',
    currenciesAccepted: 'CLP, USD',
    knowsLanguage: ['es', 'en'],
    address: { '@type': 'PostalAddress', streetAddress: 'Av. Bellavista 099, Estudio N.º 4 de TVN', addressLocality: 'Providencia', addressRegion: 'Región Metropolitana', postalCode: '7500775', addressCountry: 'CL' },
    geo: { '@type': 'GeoCoordinates', latitude: SITE.geo.lat, longitude: SITE.geo.lng },
    hasMap: `https://maps.google.com/?q=${SITE.geo.lat},${SITE.geo.lng}`,
    areaServed: [{ '@type': 'Country', name: 'Chile' }, { '@type': 'Place', name: 'Latinoamérica' }, { '@type': 'Place', name: 'Worldwide' }],
    maximumAttendeeCapacity: 600,
    sameAs,
    contactPoint: [{ '@type': 'ContactPoint', telephone: '+56987295932', contactType: 'sales', availableLanguage: ['Spanish', 'English'], areaServed: ['CL', 'Worldwide'] }]
  };
  const crumbList = crumbsOf(page);
  const breadcrumb = crumbList ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbList.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: href.startsWith('#') ? canonical : `${SITE.origin}${href}` })) } : null;
  const structuredData = [organization, breadcrumb, ...[].concat(page.structuredData || [])].filter(Boolean);
  const alternates = page.alternates || (page.path === '/' ? { 'es-CL': '/', es: '/', en: '/en/', 'x-default': '/' } : { 'es-CL': page.path, es: page.path, 'x-default': page.path });
  const desc = escapeHtml(page.description);
  const title = escapeHtml(page.title);
  const imageAlt = escapeHtml(page.imageAlt || 'Estudio virtual y muro LED de Madis Films en Santiago, Chile');
  return `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'es-CL'}" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <meta name="robots" content="${page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
  <link rel="canonical" href="${canonical}">
  ${Object.entries(alternates).map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${SITE.origin}${href}">`).join('\n  ')}
  <meta name="theme-color" content="#050505">
  <meta name="color-scheme" content="dark">
  <meta name="author" content="Madis Films">
  <meta name="geo.region" content="CL-RM">
  <meta name="geo.placename" content="Providencia, Santiago, Chile">
  <meta name="geo.position" content="${SITE.geo.lat};${SITE.geo.lng}">
  <meta name="ICBM" content="${SITE.geo.lat}, ${SITE.geo.lng}">
  <meta name="format-detection" content="telephone=no">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="${ASSETS.favicon}" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
  <link rel="mask-icon" href="/assets/icons/safari-pinned-tab.svg" color="#FF4B1A">
  <link rel="manifest" href="/assets/manifest.webmanifest">
  <link rel="preload" href="/assets/fonts/bebas-neue-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/montserrat-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  ${page.preload || ''}
  <link rel="stylesheet" href="${ASSETS.bootstrap}">
  <link rel="stylesheet" href="/assets/styles/main.css">
  <meta property="og:type" content="${page.ogType || 'website'}">
  <meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'es_CL'}">
  <meta property="og:locale:alternate" content="${lang === 'en' ? 'es_CL' : 'en_US'}">
  <meta property="og:site_name" content="Madis Films">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${absoluteImage}">
  <meta property="og:image:alt" content="${imageAlt}">
  ${page.ogVideo ? `<meta property="og:video" content="${SITE.origin}${page.ogVideo}"><meta property="og:video:type" content="video/mp4">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${desc}">
  <meta name="twitter:image" content="${absoluteImage}">
  <meta name="twitter:image:alt" content="${imageAlt}">
  <script type="application/ld+json">${escapeJson(structuredData)}</script>
  <script>document.documentElement.classList.replace('no-js','js');try{if(sessionStorage.getItem('mf-loaded'))document.documentElement.classList.add('is-loaded')}catch(e){}</script>
  <script src="${ASSETS.bootstrapJs}" defer></script>
  <script src="/assets/scripts/consent.js" data-ga="${SITE.analyticsId}" defer></script>
  <script src="/assets/scripts/forms-common.js" defer></script>
  <script src="/assets/scripts/main.js" defer></script>
  <script src="/assets/scripts/search.js" defer></script>
  <script src="/assets/scripts/fx.js" defer></script>
  ${page.scripts || ''}
</head>
<body class="page-${page.key}">
  ${fxChrome}
  ${header(page.path, lang)}
  ${searchOverlay()}
  <main id="contenido" tabindex="-1">${breadcrumbs(page)}${page.body}</main>
  <a class="whatsapp-float" data-track="whatsapp" data-track-label="flotante" href="${SITE.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="Cotiza por WhatsApp al +56 9 8729 5932" data-cursor="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.1 11.8a8 8 0 0 1-11.9 7l-4.3 1.1L5 15.7a8 8 0 1 1 15.1-3.9ZM8.4 8.1c-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4s-1 1-1 2.4 1 2.8 1.2 3c.1.2 2 3.2 4.9 4.3 2.4 1 2.9.8 3.4.7.5-.1 1.6-.7 1.8-1.4.2-.7.2-1.3.1-1.4-.1-.1-.3-.2-.6-.3l-1.8-.9c-.3-.1-.5-.2-.7.2-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.2-1.4-.8-.7-1.4-1.6-1.6-1.9-.2-.3 0-.4.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6z" fill="currentColor"/></svg></a>
  ${footer()}
  ${cookieBanner()}
</body>
</html>`;
}

export function renderNotFound(pathname) {
  return renderDocument({
    key: 'not-found', path: pathname, title: 'Página no encontrada | Madis Films', breadcrumb: false,
    description: 'La página solicitada no existe. Explora el estudio virtual y las experiencias de Madis Films.',
    noindex: true,
    body: `<section class="section-pad"><div class="container-xxl"><div class="row"><div class="col-12 col-lg-8"><p class="eyebrow">Error 404</p><h1 class="display-mf">La escena cambió <mark>de lugar.</mark></h1><p class="lead-mf">La dirección que buscas no está disponible. Vuelve al inicio o conoce nuestro estudio virtual.</p><a class="btn btn-mf btn-mf-primary" href="/">Ir al inicio ${arrow}</a></div></div></div></section>`
  });
}

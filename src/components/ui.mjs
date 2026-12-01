import { CAPACITIES, FAQ, INCLUDED_TEAM, PORTFOLIO_PROJECTS, STATS } from '../site-data.mjs';
import { arrow, escapeHtml } from '../template.mjs';

export const sectionHead = (eyebrow, title, copy = '', id = '') => `<div class="row g-4 align-items-end mb-4 mb-lg-5">
  <div class="col-12 col-lg-7"><p class="eyebrow" data-reveal>${eyebrow}</p><h2 class="h-section" data-split${id ? ` id="${id}"` : ''}>${title}</h2></div>
  ${copy ? `<div class="col-12 col-lg-5"><p class="text-muted-mf mb-0" data-reveal>${copy}</p></div>` : ''}
</div>`;

/** Tarjeta Bootstrap con puntas redondeadas; hover = zoom de imagen + elevación (sin bordes naranjos). */
export const mfCard = ({ id = '', image, alt = '', index = '', kicker = '', title, text = '', href = '', cta = '', track = '' }) => `<article ${id ? `id="${id}" ` : ''}class="card card-mf h-100"${track ? ` data-track="card" data-track-label="${escapeHtml(track)}"` : ''}>
  <div class="card-media"><img class="card-img-top" src="${image}" alt="${escapeHtml(alt || title)}" loading="lazy" decoding="async" width="800" height="560">${index ? `<span class="card-index">${index}</span>` : ''}</div>
  <div class="card-body">
    ${kicker ? `<p class="eyebrow mb-2">${kicker}</p>` : ''}
    <h3 class="card-title">${title}</h3>
    ${text ? `<p class="card-text">${text}</p>` : ''}
    ${href ? `<a class="card-link stretched-link" href="${href}" title="${escapeHtml(`${cta || 'Ver más'}: ${String(title).replace(/<[^>]+>/g, '')}`)}" data-cursor="Ver">${cta || 'Ver más'} ${arrow}</a>` : ''}
  </div>
</article>`;

export const cardGrid = (items, cols = 'col-12 col-md-6 col-lg-4') => `<div class="row g-4">${items.map((item) => `<div class="${cols}" data-reveal>${mfCard(item)}</div>`).join('')}</div>`;

export const statsBand = () => `<div class="row g-3 g-lg-4 stats">${STATS.map((s) => `<div class="col-6 col-lg-3"><div class="stat-tile"><strong><span data-count="${s.value}">${s.value}</span><em>${s.unit}</em></strong><span>${s.label}</span></div></div>`).join('')}</div>`;

export const capacityCards = () => cardGrid(CAPACITIES.map((c) => ({ image: c.image, alt: c.alt, kicker: c.format, title: `${c.guests} <small>personas</small>` })), 'col-12 col-sm-6 col-xl-3');

export const teamList = () => `<ul class="row g-3 list-unstyled mb-0">${INCLUDED_TEAM.map((p, i) => `<li class="col-12 col-sm-6 col-xl-3"><div class="team-tile"><span>${String(i + 1).padStart(2, '0')}</span><h3>${p}</h3></div></li>`).join('')}</ul>`;

/** Reel horizontal arrastrable (estilo estudio creativo) con inclinación según velocidad. */
export const reel = () => `<section class="reel-section section-pad" aria-labelledby="reel-title" data-cursor-theme="dark">
  <div class="container-xxl">${sectionHead('Portafolio', 'Escenas que <mark>se viven.</mark>', 'Arrastra para recorrer proyectos realizados en el Estudio 4. Cada uno empezó como una idea.', 'reel-title')}</div>
  <div class="reel" data-reel tabindex="0" aria-label="Proyectos destacados, desplazamiento horizontal" data-cursor="Arrastra">
    <ul class="reel-track list-unstyled" data-reel-track>
      ${PORTFOLIO_PROJECTS.map((p, i) => `<li class="reel-item"><a href="/portafolio/${p.id}/" title="Ver proyecto: ${escapeHtml(p.title)}" data-track="portfolio" data-track-label="${p.id}" draggable="false"><figure><div class="reel-img"><img src="${p.image}" alt="${escapeHtml(p.alt || `Proyecto ${p.title} producido por Madis Films`)}" loading="lazy" decoding="async" draggable="false" width="720" height="900"></div><figcaption><span>${String(i + 1).padStart(2, '0')}</span>${p.title}</figcaption></figure></a></li>`).join('')}
    </ul>
  </div>
  <div class="container-xxl mt-4"><a class="btn btn-mf btn-mf-ghost" href="/portafolio/" data-magnetic>Ver portafolio completo ${arrow}</a></div>
</section>`;

export const faqSection = () => `<section class="section-pad faq" aria-labelledby="faq-title">
  <div class="container-xxl"><div class="row g-5">
    <div class="col-12 col-lg-4"><p class="eyebrow">Preguntas frecuentes</p><h2 id="faq-title" class="h-section" data-split>Todo lo que <mark>necesitas saber.</mark></h2></div>
    <div class="col-12 col-lg-8"><div class="accordion accordion-mf" id="faq-acc">${FAQ.map((f, i) => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button${i ? ' collapsed' : ''}" type="button" data-bs-toggle="collapse" data-bs-target="#faq-${i}" aria-expanded="${!i}" aria-controls="faq-${i}" data-track="faq" data-track-label="${i + 1}">${f.q}</button></h3><div id="faq-${i}" class="accordion-collapse collapse${i ? '' : ' show'}" data-bs-parent="#faq-acc"><div class="accordion-body">${f.a}</div></div></div>`).join('')}</div></div>
  </div></div>
</section>`;

export const faqSchema = () => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });

export const ctaBand = (title = 'Imagina tu escenario.', copy = 'Cuéntanos qué quieres transformar. Diseñamos cómo hacerlo visible en tiempo real.') => `<section class="cta-band" data-cursor-theme="light">
  <div class="container-xxl"><div class="row g-4 align-items-center">
    <div class="col-12 col-lg-8"><p class="eyebrow">Tu próxima producción</p><h2 class="h-display" data-split>${title}</h2><p class="mb-0">${copy}</p></div>
    <div class="col-12 col-lg-4 text-lg-end"><a class="btn btn-mf btn-mf-dark btn-lg" data-track="cta" data-track-label="cta-band" href="/contacto/" data-magnetic>Cotiza tu evento ${arrow}</a></div>
  </div></div>
</section>`;

export const pageHero = ({ eyebrow, title, copy, image, alt }) => `<section class="page-hero" data-cursor-theme="dark">
  ${image ? `<img class="page-hero-img" src="${image}" alt="${escapeHtml(alt || '')}" fetchpriority="high" decoding="async" width="1600" height="900">` : ''}
  <div class="container-xxl page-hero-inner"><div class="row"><div class="col-12 col-lg-9 col-xl-8">
    <p class="eyebrow" data-reveal>${eyebrow}</p><h1 class="h-display" data-split>${title}</h1>${copy ? `<p class="lead-mf" data-reveal>${copy}</p>` : ''}
  </div></div></div>
</section>`;

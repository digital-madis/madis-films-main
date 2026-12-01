import { CLIENT_LOGOS } from '../site-data.mjs';

const luminance = (hex = '#000') => {
  const [r, g, b] = hex.replace('#', '').match(/../g).map((v) => parseInt(v, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Muro de marcas: logo blanco apagado → color de marca al hover / foco / al centrarse en móvil. */
export function renderClientWall({ title = 'Marcas que han confiado <mark>en Madis Films.</mark>' } = {}) {
  return `<section class="section-pad client-wall" aria-labelledby="client-wall-title">
    <div class="container-xxl">
      <div class="row align-items-end g-4 mb-5">
        <div class="col-12 col-lg-7"><p class="eyebrow" data-reveal>Confianza · colaboración · producción</p><h2 id="client-wall-title" class="h-section" data-split>${title}</h2></div>
        <div class="col-12 col-lg-5"><p class="text-muted-mf" data-reveal>Pasa el cursor (o desliza en móvil) para encender cada marca con su color.</p></div>
      </div>
      <ul class="row g-3 g-lg-4 list-unstyled mb-0 logo-grid">
        ${CLIENT_LOGOS.map((logo) => {
          const tileBg = logo.bg || '';
          const dark = tileBg ? luminance(tileBg) < 0.5 : true;
          return `<li class="col-6 col-md-4 col-lg-3 col-xxl-2">
            <div class="logo-tile${dark ? '' : ' is-light'}" tabindex="0" data-logo-tile data-track="logo" data-track-label="${logo.id}" style="--brand:${logo.fg};--brand-bg:${tileBg || 'var(--mf-surface-2)'}">
              <img class="logo-mono" src="${logo.mono}" alt="${logo.name}" loading="lazy" decoding="async">
              <img class="logo-color" src="${logo.color}" alt="" aria-hidden="true" loading="lazy" decoding="async">
            </div>
          </li>`;
        }).join('')}
      </ul>
    </div>
  </section>`;
}

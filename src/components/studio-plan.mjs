import { ASSETS, DOWNLOADS, PLAN } from '../site-data.mjs';
import { escapeHtml } from '../template.mjs';

const ICONS = {
  pdf: '<path d="M7 3h7l5 5v13H7z M14 3v5h5" /><path d="M9.5 14h5M9.5 17h5"/>',
  cube: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z M4 7.5 12 12l8-4.5 M12 12v9"/>',
  zip: '<path d="M6 3h9l4 4v14H6z M11 3v2h2v2h-2v2h2v2h-2v2"/><rect x="10" y="14" width="4" height="4" rx="1"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>'
};

/** Botones de descarga (planta PDF, SketchUp, paquete 3D, fotos). */
export function renderDownloads(className = '') {
  return `<ul class="row g-3 list-unstyled download-grid ${className}">${DOWNLOADS.map((d) => `<li class="col-12 col-sm-6 col-xl-3"><a class="download-card" href="${d.href}" download data-track="download" data-track-label="${d.id}" data-cursor="Descargar"><span class="download-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${ICONS[d.icon]}</svg></span><span><b>${d.label}</b><small>${d.format}</small></span><span class="download-arrow" aria-hidden="true">↓</span></a></li>`).join('')}</ul>`;
}

/**
 * Plano interactivo: SVG vectorial (no se recorta), 11 ambientes numerados dentro del mapa,
 * panel de detalle, lista accesible, vista 3D (model-viewer) y descargas.
 */
export function renderStudioPlan() {
  const zones = PLAN.zones;
  const first = zones[0];
  return `<section class="section-pad studio-plan" id="plano" aria-labelledby="studio-plan-title" data-cursor-theme="dark">
    <div class="container-xxl">
      <div class="row g-4 align-items-end mb-4 mb-lg-5">
        <div class="col-12 col-lg-6">
          <p class="plan-kicker" data-reveal><span>Vista cenital</span>Planta estudio</p>
          <h2 id="studio-plan-title" class="h-section" data-split>Explora el Estudio <mark>4.</mark></h2>
        </div>
        <div class="col-12 col-md-7 col-lg-3"><p class="text-muted-mf mb-0" data-reveal>Toca un número dentro del plano: cada uno indica un ambiente real del recinto de 35,5 × 22,55 m. Cambia a 3D para recorrer el volumen.</p></div>
        <div class="col-12 col-md-5 col-lg-3 text-md-end">
          <div class="segmented" role="tablist" aria-label="Tipo de vista">
            <button role="tab" id="tab-2d" aria-controls="plan-2d" aria-selected="true" data-plan-tab="2d">Planta 2D</button>
            <button role="tab" id="tab-3d" aria-controls="plan-3d" aria-selected="false" data-plan-tab="3d" tabindex="-1">Modelo 3D</button>
          </div>
        </div>
      </div>
      <div class="row g-4">
        <div class="col-12 col-xl-8">
          <div class="plan-stage">
            <div id="plan-2d" role="tabpanel" aria-labelledby="tab-2d" class="plan-canvas" data-plan-map style="aspect-ratio:${PLAN.viewBox[0]} / ${PLAN.viewBox[1]}">
              <img src="${ASSETS.plan}" alt="Planta cenital del Estudio 4 de TVN con 11 ambientes numerados: accesos, bodega, kitchenette y escaleras al control de pantallas, catering, lounge, piso de escena, pantalla curva LED, techo LED, núcleo de procesamiento y pasillo técnico" width="${PLAN.viewBox[0]}" height="${PLAN.viewBox[1]}" loading="lazy" decoding="async">
              ${zones.map((z, i) => `<button type="button" class="plan-pin${i === 0 ? ' is-active' : ''}" style="left:${z.left}%;top:${z.top}%" data-zone="${z.id}" aria-pressed="${i === 0}" aria-controls="plan-panel" aria-label="Ambiente ${z.n}: ${escapeHtml(z.title)}" data-cursor="${escapeHtml(z.short)}"><span>${z.n}</span></button>`).join('')}
            </div>
            <div id="plan-3d" role="tabpanel" aria-labelledby="tab-3d" class="plan-3d" data-plan-3d hidden>
              <p class="plan-3d-loading" data-plan-3d-status>Cargando modelo 3D…</p>
            </div>
          </div>
        </div>
        <div class="col-12 col-xl-4">
          <aside id="plan-panel" class="plan-panel" aria-live="polite">
            <div class="plan-panel-head"><span class="plan-panel-number" data-panel-n>${first.n}</span><div><p class="eyebrow mb-1" data-panel-spec>${escapeHtml(first.spec)}</p><h3 class="h4 mb-0" data-panel-title>${escapeHtml(first.title)}</h3></div></div>
            <p class="text-muted-mf mt-3" data-panel-text>${escapeHtml(first.text)}</p>
            <div class="plan-panel-nav"><button type="button" class="btn btn-mf btn-mf-ghost btn-sm" data-zone-step="-1" aria-label="Ambiente anterior">←</button><span data-panel-count>01 / ${String(zones.length).padStart(2, '0')}</span><button type="button" class="btn btn-mf btn-mf-ghost btn-sm" data-zone-step="1" aria-label="Ambiente siguiente">→</button></div>
            <ol class="zone-list list-unstyled">${zones.map((z, i) => `<li><button type="button" data-zone-select="${z.id}" class="${i === 0 ? 'is-active' : ''}" aria-pressed="${i === 0}"><span>${z.n}</span>${escapeHtml(z.title)}</button></li>`).join('')}</ol>
          </aside>
        </div>
      </div>
      <script type="application/json" id="plan-data">${JSON.stringify(zones.map(({ id, n, title, spec, text }) => ({ id, n, title, spec, text }))).replace(/</g, '\\u003c')}</script>
      <div class="mt-5"><p class="eyebrow mb-3">Descargas opcionales</p>${renderDownloads()}</div>
      <p class="small text-muted-mf mt-4 mb-0">Plano y modelo referenciales para preproducción (cotas en centímetros). Montaje, aforos y accesos se validan con el equipo técnico en cada proyecto.</p>
    </div>
  </section>`;
}

/* Plano interactivo del Estudio 4: números dentro del mapa ↔ panel ↔ lista, teclado y vista 3D. */
(() => {
  const map = document.querySelector('[data-plan-map]');
  if (!map) return;
  const zones = JSON.parse(document.getElementById('plan-data')?.textContent || '[]');
  const pins = [...map.querySelectorAll('[data-zone]')];
  const items = [...document.querySelectorAll('[data-zone-select]')];
  const $ = (s) => document.querySelector(s);
  const n = $('[data-panel-n]'), title = $('[data-panel-title]'), spec = $('[data-panel-spec]'), text = $('[data-panel-text]'), count = $('[data-panel-count]');
  let current = 0;

  const select = (index, { focus = false, silent = false } = {}) => {
    current = (index + zones.length) % zones.length;
    const z = zones[current];
    n.textContent = z.n; title.textContent = z.title; spec.textContent = z.spec; text.textContent = z.text;
    count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(zones.length).padStart(2, '0')}`;
    pins.forEach((p, i) => { p.classList.toggle('is-active', i === current); p.setAttribute('aria-pressed', String(i === current)); });
    items.forEach((b, i) => { b.classList.toggle('is-active', i === current); b.setAttribute('aria-pressed', String(i === current)); });
    if (focus) pins[current].focus();
    if (!silent) window.dispatchEvent(new CustomEvent('mf:track', { detail: { type: 'zone', label: z.id } }));
  };
  pins.forEach((p, i) => p.addEventListener('click', () => select(i)));
  items.forEach((b, i) => b.addEventListener('click', () => select(i)));
  document.querySelectorAll('[data-zone-step]').forEach((b) => b.addEventListener('click', () => select(current + Number(b.dataset.zoneStep))));
  map.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); select(current + 1, { focus: true }); }
    if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); select(current - 1, { focus: true }); }
  });
  select(0, { silent: true });

  // ---------- Pestañas 2D / 3D ----------
  const tabs = [...document.querySelectorAll('[data-plan-tab]')];
  const panel3d = document.querySelector('[data-plan-3d]');
  let loaded = false;
  const show = (which) => {
    tabs.forEach((t) => { const on = t.dataset.planTab === which; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    map.hidden = which !== '2d'; panel3d.hidden = which !== '3d';
    if (which === '3d' && !loaded) {
      loaded = true;
      const s = document.createElement('script'); s.type = 'module'; s.src = '/assets/vendor/model-viewer.min.js';
      s.onload = () => {
        const mv = document.createElement('model-viewer');
        Object.entries({ src: '/assets/plano/estudio4.glb', alt: 'Modelo 3D del Estudio 4 con muro LED curvo y techo LED', 'camera-controls': '', 'auto-rotate': '', 'auto-rotate-delay': '0', 'rotation-per-second': '12deg', 'camera-orbit': '-30deg 62deg 48m', 'shadow-intensity': '0.6', exposure: '1.1', 'interaction-prompt': 'auto', 'environment-image': 'neutral', 'touch-action': 'pan-y' }).forEach(([k, v]) => mv.setAttribute(k, v));
        panel3d.querySelector('[data-plan-3d-status]')?.remove(); panel3d.append(mv);
      };
      s.onerror = () => { panel3d.querySelector('[data-plan-3d-status]').textContent = 'No se pudo cargar el visor 3D. Descarga el modelo más abajo.'; };
      document.head.append(s);
      window.dispatchEvent(new CustomEvent('mf:track', { detail: { type: 'click', label: 'plano:3d' } }));
    }
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.planTab)));
  tabs.forEach((t, i) => t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const next = tabs[(i + 1) % 2]; next.focus(); show(next.dataset.planTab); } }));
})();

/* Madis Films · Consentimiento de cookies + analítica propia (y GA4 opcional).
   Nada se mide hasta que la persona acepta. API pública: window.MF.track(type, label, value) */
(() => {
  const CONSENT = 'mf_consent';
  const DAY = 864e5;
  const gaId = document.currentScript?.dataset.ga || '';
  const getCookie = (name) => document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=').slice(1).join('=') || '';
  const setCookie = (name, value, days) => {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${value}; Path=/; SameSite=Lax${days ? `; Max-Age=${Math.round(days * 86400)}` : ''}${secure}`;
  };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

  const parse = (raw) => ({ analytics: /analytics:1/.test(raw), personalization: /personalization:1/.test(raw), decided: Boolean(raw) });
  let state = parse(decodeURIComponent(getCookie(CONSENT)));
  const queue = [];
  let started = false;

  function track(type, label = '', value) {
    if (!state.analytics) return;
    queue.push({ type, label: String(label).slice(0, 120), value, path: location.pathname });
    if (window.gtag && gaId) window.gtag('event', type, { event_label: label, value });
    if (queue.length >= 20) flush();
  }
  function flush(useBeacon = false) {
    if (!queue.length || !state.analytics) return;
    const body = JSON.stringify({ events: queue.splice(0, 40) });
    if (useBeacon && navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'text/plain' }));
    else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' }).catch(() => {});
  }

  function loadGA() {
    if (!gaId || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
    const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`; document.head.append(s);
  }

  function start() {
    if (started || !state.analytics) return;
    started = true;
    if (!getCookie('mf_vid')) setCookie('mf_vid', uid(), 365);
    if (!getCookie('mf_sid')) setCookie('mf_sid', uid());
    loadGA();
    const params = new URLSearchParams(location.search);
    const utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => params.get(k)).filter(Boolean).join(' / ');
    queue.push({ type: 'page_view', path: location.pathname, ref: document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : '', utm, lang: navigator.language, vw: innerWidth, label: document.title.slice(0, 120) });
    flush();

    // Secciones vistas (con tiempo de permanencia)
    const seen = new Map();
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const name = (e.target.querySelector('h1, h2')?.textContent || e.target.id || 'sección').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (e.isIntersecting) seen.set(e.target, performance.now());
      else if (seen.has(e.target)) { const secs = (performance.now() - seen.get(e.target)) / 1000; seen.delete(e.target); if (secs > 1.5) track('section_view', name, secs); }
    }), { threshold: .4 });
    document.querySelectorAll('main section').forEach((s) => io.observe(s));

    // Profundidad de scroll
    const marks = new Set();
    addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - innerHeight; if (max <= 0) return;
      const pct = Math.floor((scrollY / max) * 4) * 25;
      if (pct && !marks.has(pct)) { marks.add(pct); track('scroll', `${pct}%`, pct); }
    }, { passive: true });

    // Tiempo activo en la página
    let active = 0; let last = performance.now();
    const tick = () => { if (!document.hidden) active += performance.now() - last; last = performance.now(); };
    document.addEventListener('visibilitychange', () => { tick(); if (document.hidden) { seen.forEach((t0, el) => { const secs = (performance.now() - t0) / 1000; if (secs > 1.5) track('section_view', (el.querySelector('h1, h2')?.textContent || '').trim().slice(0, 80), secs); seen.set(el, performance.now()); }); flush(true); } });
    addEventListener('pagehide', () => { tick(); track('page_exit', document.title.slice(0, 60), active / 1000); flush(true); });
    setInterval(() => flush(), 8000);
  }

  // Clics declarativos: data-track="cta|download|logo|social|whatsapp|..." data-track-label="..."
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-track]');
    if (!el) return;
    const kind = el.dataset.track; const label = el.dataset.trackLabel || el.textContent.trim().slice(0, 60);
    if (kind === 'download') track('download', label);
    else if (kind === 'logo') track('logo', label);
    else track('click', `${kind}:${label}`);
  });
  document.addEventListener('mouseenter', (event) => {
    const el = event.target.closest?.('[data-logo-tile]');
    if (el && !el.dataset.tracked) { el.dataset.tracked = '1'; track('logo', el.dataset.trackLabel); }
  }, true);
  document.addEventListener('focusin', (event) => {
    const form = event.target.closest?.('[data-quote-form]');
    if (form && !form.dataset.started) { form.dataset.started = '1'; track('form_start', 'cotizador'); }
  });
  window.addEventListener('mf:track', (e) => track(e.detail.type, e.detail.label, e.detail.value));

  // ---------- Banner ----------
  const banner = document.querySelector('[data-cookie-banner]');
  const options = banner?.querySelector('[data-cookie-options]');
  const save = (analytics, personalization) => {
    state = { analytics, personalization, decided: true };
    setCookie(CONSENT, encodeURIComponent(`v1|analytics:${analytics ? 1 : 0}|personalization:${personalization ? 1 : 0}|${new Date().toISOString().slice(0, 10)}`), 180);
    if (!analytics) { setCookie('mf_vid', '', -1); setCookie('mf_sid', '', -1); }
    if (!personalization) setCookie('mf_pref', '', -1);
    banner.hidden = true;
    if (analytics) { start(); track('consent', personalization ? 'todas' : 'analitica'); }
    window.dispatchEvent(new CustomEvent('mf:consent', { detail: state }));
  };
  const open = () => {
    banner.hidden = false;
    if (options) { options.elements.analytics.checked = state.decided ? state.analytics : true; options.elements.personalization.checked = state.decided ? state.personalization : true; }
  };
  if (banner) {
    banner.querySelector('[data-cookie-accept]').addEventListener('click', () => save(true, true));
    banner.querySelector('[data-cookie-reject]').addEventListener('click', () => save(false, false));
    const cfg = banner.querySelector('[data-cookie-configure]');
    const saveBtn = banner.querySelector('[data-cookie-save]');
    cfg.addEventListener('click', () => { const show = options.hidden; options.hidden = !show; saveBtn.hidden = !show; cfg.setAttribute('aria-expanded', String(show)); });
    saveBtn.addEventListener('click', () => save(options.elements.analytics.checked, options.elements.personalization.checked));
    document.addEventListener('click', (e) => { if (e.target.closest('[data-cookie-settings]')) open(); });
    if (!state.decided) setTimeout(open, 1600);
  }

  // Preferencias de experiencia (p. ej. audio del hero)
  const prefs = () => { try { return JSON.parse(decodeURIComponent(getCookie('mf_pref')) || '{}'); } catch { return {}; } };
  const setPref = (key, value) => { if (!state.personalization) return; const p = { ...prefs(), [key]: value }; setCookie('mf_pref', encodeURIComponent(JSON.stringify(p)), 365); };

  window.MF = { track, flush, get consent() { return state; }, prefs, setPref };
  if (state.analytics) start();
})();

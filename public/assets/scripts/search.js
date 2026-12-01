/* Buscador interno: resultados mientras escribes, sugerencias y ayuda cuando no hay coincidencias. */
(() => {
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const render = (box, q, results) => {
    if (!q) { box.innerHTML = ''; return; }
    if (!results.length) { box.innerHTML = `<div class="search-empty"><p><b>No encontramos resultados para “${esc(q)}”.</b></p><p class="text-muted-mf">Prueba con otra palabra (ej. “evento”, “LED”, “podcast”), revisa la ortografía o visita el <a href="/ayuda/">centro de ayuda</a>. También puedes <a href="/contacto/">preguntarnos directamente</a>.</p></div>`; return; }
    box.innerHTML = `<p class="small text-muted-mf">${results.length} resultado${results.length === 1 ? '' : 's'} para “${esc(q)}”</p><ul class="list-unstyled search-list">${results.map((r) => `<li><a href="${esc(r.url)}" title="${esc(r.title)}">${r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : '<span class="search-icon" aria-hidden="true">→</span>'}<span><small>${esc(r.type)}</small><b>${esc(r.title)}</b><span>${esc(r.snippet || '')}</span></span></a></li>`).join('')}</ul>`;
  };
  document.querySelectorAll('[data-search-form]').forEach((form) => {
    const input = form.querySelector('input[type=search]'); const box = form.parentElement.querySelector('[data-search-results]') || document.querySelector('[data-search-results]');
    let t; const run = () => { const q = input.value.trim(); if (q.length < 2) { render(box, '', []); return; } fetch(`/api/buscar?q=${encodeURIComponent(q)}`).then((r) => r.json()).then((r) => render(box, q, r.results || [])).catch(() => {}); };
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 220); });
    if (input.value) run();
  });
  const overlay = document.getElementById('site-search');
  const open = () => { overlay.hidden = false; document.body.classList.add('search-is-open'); setTimeout(() => overlay.querySelector('input').focus(), 30); };
  const close = () => { overlay.hidden = true; document.body.classList.remove('search-is-open'); };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-search-open]')) open(); if (e.target.closest('[data-search-close]') || e.target === overlay) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay && !overlay.hidden) close(); if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });
})();

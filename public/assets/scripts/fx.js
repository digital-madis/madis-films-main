/* Madis Films · Capa “wow” (inspirada en estudios como Resn): preloader, cursor con etiquetas,
   texto que se revela, botones magnéticos, reel arrastrable con inercia, marcas que se encienden
   y las marcas que se encienden al pasar.
   Todo se desactiva con prefers-reduced-motion. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- Preloader (sólo primera visita de la sesión) ----------
  const pre = document.querySelector('[data-preloader]');
  if (pre && !root.classList.contains('is-loaded') && !reduce) {
    const count = pre.querySelector('[data-preloader-count]');
    let n = 0; const t0 = performance.now();
    const step = () => {
      const target = document.readyState === 'complete' ? 100 : Math.min(90, (performance.now() - t0) / 9);
      n = Math.min(100, n + Math.max(1, (target - n) * .12));
      count.textContent = String(Math.floor(n)).padStart(3, '0');
      if (n < 100) requestAnimationFrame(step);
      else { pre.classList.add('is-leaving'); setTimeout(() => { pre.classList.add('is-done'); root.classList.add('is-loaded'); }, 900); try { sessionStorage.setItem('mf-loaded', '1'); } catch {} }
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (!pre.classList.contains('is-done')) { pre.classList.add('is-done'); root.classList.add('is-loaded'); } }, 4000);
  } else { pre?.remove(); root.classList.add('is-loaded'); }

  // ---------- Texto dividido en palabras + revelado ----------
  document.querySelectorAll('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'split-word';
            const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
            w.append(inner); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') walk(child);
      });
    };
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    el.querySelectorAll('.split-word').forEach((w) => w.setAttribute('aria-hidden', 'true'));
  });
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal], [data-split]').forEach((el) => io.observe(el));

  // ---------- Contadores ----------
  const counter = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return; counter.unobserve(e.target);
    const end = parseFloat(e.target.dataset.count); const dec = (e.target.dataset.count.split('.')[1] || '').length; const t0 = performance.now();
    const tick = (t) => { const p = Math.min(1, (t - t0) / 1600); e.target.textContent = (end * (1 - Math.pow(1 - p, 4))).toFixed(dec); if (p < 1) requestAnimationFrame(tick); };
    if (!reduce) requestAnimationFrame(tick);
  }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach((el) => counter.observe(el));

  // ---------- Marcas: en táctil se encienden al pasar por el centro de la pantalla ----------
  if (!fine) {
    const lit = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-lit', e.isIntersecting)), { rootMargin: '-42% 0px -42% 0px' });
    document.querySelectorAll('[data-logo-tile]').forEach((t) => lit.observe(t));
  }

  // ---------- Parallax suave ----------
  const par = [...document.querySelectorAll('[data-parallax]')];
  if (par.length && !reduce) addEventListener('scroll', () => par.forEach((el) => { const r = el.getBoundingClientRect(); const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; el.querySelector('img')?.style.setProperty('--py', `${-7 + p * 8}%`); }), { passive: true });

  if (reduce) return;

  // ---------- Cursor personalizado con etiquetas ----------
  const cursor = document.querySelector('[data-cursor-el]');
  if (cursor && fine) {
    root.classList.add('has-cursor');
    const dot = cursor.querySelector('.cursor-dot'); const ring = cursor.querySelector('.cursor-ring'); const label = cursor.querySelector('[data-cursor-label]');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate3d(${mx}px,${my}px,0)`; }, { passive: true });
    addEventListener('pointerdown', () => cursor.classList.add('is-down')); addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor]');
      const text = t?.dataset.cursor || '';
      label.textContent = text; cursor.classList.toggle('has-label', Boolean(text));
    });
    document.addEventListener('pointerleave', () => { cursor.style.opacity = 0; }); document.addEventListener('pointerenter', () => { cursor.style.opacity = 1; });
    const loop = () => { rx = lerp(rx, mx, .18); ry = lerp(ry, my, .18); ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(loop); };
    loop();
  }

  // ---------- Botones magnéticos ----------
  if (fine) document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // ---------- Reel arrastrable con inercia, sesgo por velocidad y parallax interno ----------
  document.querySelectorAll('[data-reel]').forEach((reel) => {
    const track = reel.querySelector('[data-reel-track]');
    let x = 0, target = 0, down = false, startX = 0, startT = 0, moved = 0, vel = 0;
    const bounds = () => Math.min(0, reel.clientWidth - track.scrollWidth);
    reel.addEventListener('pointerdown', (e) => { down = true; moved = 0; startX = e.clientX; startT = target; reel.classList.add('is-dragging'); });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - startX; moved = Math.abs(dx); target = startT + dx * 1.2; });
    addEventListener('pointerup', () => { down = false; reel.classList.remove('is-dragging'); });
    reel.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    reel.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { target -= e.deltaX; e.preventDefault(); } }, { passive: false });
    reel.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') target -= 300; if (e.key === 'ArrowLeft') target += 300; });
    const items = [...track.children];
    const loop = () => {
      const min = bounds();
      if (!down) target = Math.max(min, Math.min(0, target));
      const prev = x; x = lerp(x, target, .1); vel = lerp(vel, x - prev, .2);
      track.style.transform = `translate3d(${x}px,0,0)`;
      const skew = Math.max(-8, Math.min(8, vel * .35));
      items.forEach((it) => { const r = it.getBoundingClientRect(); const p = (r.left + r.width / 2) / innerWidth - .5; it.style.setProperty('--px', `${p * -6}%`); it.style.setProperty('--skew', `${skew}deg`); });
      requestAnimationFrame(loop);
    };
    loop();
  });

})();

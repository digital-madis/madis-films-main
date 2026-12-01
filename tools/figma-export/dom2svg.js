// DOM → SVG con capas editables para Figma.
// Se inyecta en la página (Playwright) y devuelve { svg, captures } donde captures son
// elementos (video, canvas, model-viewer) que se reemplazan luego por un PNG.
// Jerarquía: cada sección/elemento con contenido = <g id="nombre">, Figma lo importa como grupo con ese nombre.
async (opts) => {
  const W = document.documentElement.clientWidth;
  const H = Math.ceil(document.documentElement.scrollHeight);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = (v) => Math.round(v * 100) / 100;
  const sy = window.scrollY;
  const imgCache = new Map();
  const captures = [];
  const topLayer = []; // header fijo y elementos sticky se dibujan encima (orden de capas)
  let capId = 0;

  const isTransparent = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
  const colorAttr = (c, name = 'fill') => {
    const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return `${name}="${c}"`;
    const p = m[1].split(',').map((x) => x.trim()); const a = p[3] !== undefined ? Number(p[3]) : 1;
    const hex = '#' + p.slice(0, 3).map((x) => Math.round(Number(x)).toString(16).padStart(2, '0')).join('');
    return `${name}="${hex}"${a < 1 ? ` ${name}-opacity="${n(a)}"` : ''}`;
  };
  async function toDataUri(src, maxW) {
    const key = src + '|' + maxW; if (imgCache.has(key)) return imgCache.get(key);
    const p = (async () => {
      try {
        if (src.startsWith('data:')) return src;
        const r = await fetch(src); const blob = await r.blob();
        if (/svg/.test(blob.type)) { const t = await blob.text(); return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t))); }
        const bmp = await createImageBitmap(blob);
        const scale = Math.min(1, maxW / bmp.width);
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale));
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        const alpha = /png|gif/.test(blob.type) || /logo|icon|marca|brand/i.test(src);
        return c.toDataURL(alpha ? 'image/png' : 'image/jpeg', 0.8);
      } catch { return ''; }
    })();
    imgCache.set(key, p); return p;
  }
  const nameOf = (el) => {
    const lab = el.getAttribute('aria-label') || el.getAttribute('data-figma') || '';
    const id = el.id ? '#' + el.id : '';
    const cls = [...el.classList].filter((c) => !/^(js-|is-|col-|g-|row$|d-|p[xytbse]?-|m[xytbse]?-|align|justify|text-|w-|h-|flex|position|visually)/.test(c)).slice(0, 2).join('.');
    let base = el.tagName.toLowerCase();
    if (/^H[1-6]$/.test(el.tagName)) base = 'Heading ' + el.tagName[1];
    else if (el.tagName === 'A' && /btn/.test(el.className)) base = 'Button';
    else if (el.tagName === 'BUTTON') base = 'Button';
    else if (/card/.test(el.className)) base = 'Card';
    else if (el.tagName === 'SECTION') base = 'Section';
    else if (el.tagName === 'HEADER') base = 'Header';
    else if (el.tagName === 'FOOTER') base = 'Footer';
    else if (el.tagName === 'NAV') base = 'Nav';
    return (lab ? `${base} · ${lab}` : `${base}${id}${cls ? '.' + cls : ''}`).slice(0, 60);
  };
  const radius = (cs, w, h) => { const r = parseFloat(cs.borderTopLeftRadius) || 0; return Math.min(r, w / 2, h / 2); };

  function textLines(node, cs) {
    // Agrupa palabras por línea según sus rectángulos reales.
    const out = []; const txt = node.textContent; if (!txt.trim()) return out;
    const range = document.createRange(); const re = /\S+/g; let m; let line = null;
    const transform = cs.textTransform;
    while ((m = re.exec(txt))) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = range.getClientRects(); if (!rects.length) continue;
      const r = rects[0]; if (r.width === 0) continue;
      let word = m[0]; if (transform === 'uppercase') word = word.toUpperCase();
      if (line && Math.abs(r.top - line.top) < r.height * 0.5) { line.text += ' ' + word; line.right = r.right; }
      else { if (line) out.push(line); line = { text: word, left: r.left, top: r.top, bottom: r.bottom, right: r.right, height: r.height }; }
    }
    if (line) out.push(line);
    return out;
  }
  function textSvg(node, el) {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) return '';
    let sc = 1; for (let a = el; a && a !== document.body; a = a.parentElement) { const t = getComputedStyle(a).transform; const m = t && t !== 'none' && t.match(/matrix\(([^,]+),\s*([^,]+)/); if (m) sc *= Math.hypot(parseFloat(m[1]), parseFloat(m[2])); }
    const fs = parseFloat(cs.fontSize) * sc; const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const weight = cs.fontWeight; const ls = (parseFloat(cs.letterSpacing) || 0) * sc;
    const stroke = cs.webkitTextStrokeWidth && parseFloat(cs.webkitTextStrokeWidth) > 0 && isTransparent(cs.webkitTextFillColor) ? cs.webkitTextStrokeColor : '';
    const fillC = stroke ? '' : (cs.webkitTextFillColor && !isTransparent(cs.webkitTextFillColor) ? cs.webkitTextFillColor : cs.color);
    return textLines(node, cs).map((l) => {
      const baseline = l.top + sy + (l.height + fs * 0.7) / 2; // aproximación de línea base centrada
      const paint = stroke ? `fill="none" ${colorAttr(stroke, 'stroke')} stroke-width="${parseFloat(cs.webkitTextStrokeWidth)}"` : colorAttr(fillC);
      return `<text x="${n(l.left)}" y="${n(baseline)}" font-family="${esc(family)}" font-size="${n(fs)}" font-weight="${weight}"${ls ? ` letter-spacing="${n(ls)}"` : ''}${cs.fontStyle === 'italic' ? ' font-style="italic"' : ''} ${paint}${cs.textDecorationLine.includes('underline') ? ' text-decoration="underline"' : ''}>${esc(l.text)}</text>`;
    }).join('');
  }

  async function walk(el, depth) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' && !el.children.length) return '';
    if (el.closest('[hidden], [aria-hidden="true"].sr-only, .visually-hidden, .visually-hidden-focusable:not(:focus)')) return '';
    if (opts.skip && el.matches(opts.skip)) return '';
    const op = Number(cs.opacity); if (op === 0) return '';
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) { if (cs.overflow === 'hidden' || !el.children.length) return ''; }
    if (b.right < 0 || b.left > W + 4) return '';
    const x = b.left, y = b.top + sy, w = b.width, h = b.height;
    const parts = [];
    const tag = el.tagName;
    if (cs.visibility === 'hidden' && !el.children.length) return '';
    if (cs.visibility === 'hidden' && /^(IMG|svg|INPUT|TEXTAREA|SELECT|VIDEO|CANVAS|MODEL-VIEWER|IFRAME)$/.test(tag)) return '';

    // Capturas rasterizadas (video, canvas WebGL, 3D)
    if (['VIDEO', 'CANVAS', 'MODEL-VIEWER', 'IFRAME'].includes(tag)) {
      const id = `cap${capId++}`; captures.push({ id, x, y, w, h, sel: id });
      el.setAttribute('data-cap', id);
      return `<g id="${esc(nameOf(el))} (captura)"><rect data-capture="${id}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(radius(cs, w, h))}" fill="#222"/></g>`;
    }
    // Fondo y borde
    const bg = cs.backgroundColor; const bimg = cs.backgroundImage;
    const bw = parseFloat(cs.borderTopWidth) || 0; const bc = cs.borderTopColor;
    const rx = radius(cs, w, h);
    const selfHidden = cs.visibility === 'hidden';
    if (selfHidden) { /* contenedor invisible: sólo sus hijos visibles */ }
    else if (!isTransparent(bg) || (bw > 0 && cs.borderTopStyle !== 'none' && !isTransparent(bc))) {
      const stroke = bw > 0 && cs.borderTopStyle !== 'none' && !isTransparent(bc) ? ` ${colorAttr(bc, 'stroke')} stroke-width="${bw}"` : '';
      parts.push(`<rect id="fondo" x="${n(x + (stroke ? bw / 2 : 0))}" y="${n(y + (stroke ? bw / 2 : 0))}" width="${n(w - (stroke ? bw : 0))}" height="${n(h - (stroke ? bw : 0))}" rx="${n(rx)}" ${isTransparent(bg) ? 'fill="none"' : colorAttr(bg)}${stroke}/>`);
    } else if ((parseFloat(cs.borderBottomWidth) || 0) > 0 && cs.borderBottomStyle !== 'none' && !isTransparent(cs.borderBottomColor)) {
      parts.push(`<rect id="línea" x="${n(x)}" y="${n(y + h - parseFloat(cs.borderBottomWidth))}" width="${n(w)}" height="${parseFloat(cs.borderBottomWidth)}" ${colorAttr(cs.borderBottomColor)}/>`);
    }
    if (!selfHidden && bimg && bimg !== 'none') {
      const url = bimg.match(/url\("?([^")]+)"?\)/);
      if (url) {
        const d = await toDataUri(url[1], Math.min(opts.maxImg, Math.ceil(w * 1.5)));
        const bs = cs.backgroundSize.split(',')[0].trim();
        if (d && /px/.test(bs)) {
          const [sw, sh0] = bs.split(/\s+/).map(parseFloat); const sh = isNaN(sh0) ? sw : sh0;
          const pos = (v, box, size) => { v = v.trim(); let m;
            if ((m = v.match(/^calc\(100% - ([\d.]+)px\)$/))) return box - size - parseFloat(m[1]);
            if ((m = v.match(/^right\s+([\d.]+)px$/)) || (m = v.match(/^right$/))) return box - size - (m[1] ? parseFloat(m[1]) : 0);
            if ((m = v.match(/^([\d.]+)%$/))) return (box - size) * parseFloat(m[1]) / 100;
            if ((m = v.match(/^([\d.\-]+)px$/))) return parseFloat(m[1]);
            if (v === 'center') return (box - size) / 2; return 0; };
          parts.push(`<image id="icono de fondo" x="${n(x + pos(cs.backgroundPositionX.split(',')[0], w, sw))}" y="${n(y + pos(cs.backgroundPositionY.split(',')[0], h, sh))}" width="${n(sw)}" height="${n(sh)}" href="${d}"/>`);
        } else if (d) {
          const fit = bs === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice';
          parts.push(`<image id="imagen de fondo" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" href="${d}" preserveAspectRatio="${fit}"/>`);
        }
      }
      else if (/gradient/.test(bimg)) {
        // gradientes: se rasterizan como captura para fidelidad
        const id = `cap${capId++}`; captures.push({ id, x, y, w, h, bgOnly: true }); el.setAttribute('data-cap', id);
        parts.push(`<rect data-capture="${id}" id="degradado" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="#111"/>`);
      }
    }
    if (tag === 'IMG' || (tag === 'IMAGE')) {
      const src = el.currentSrc || el.src; const d = src ? await toDataUri(src, Math.min(opts.maxImg, Math.ceil(w * 2))) : '';
      const fit = cs.objectFit === 'contain' ? 'xMidYMid meet' : cs.objectFit === 'cover' ? 'xMidYMid slice' : 'none';
      if (d) {
        const cid = `c${capId++}`;
        parts.push(rx ? `<clipPath id="${cid}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"/></clipPath><image id="${esc(el.alt || 'imagen')}" clip-path="url(#${cid})" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" href="${d}" preserveAspectRatio="${fit}"/>` : `<image id="${esc(el.alt || 'imagen')}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" href="${d}" preserveAspectRatio="${fit}"/>`);
      }
      return `<g id="${esc(nameOf(el))}"${op < 1 ? ` opacity="${n(op)}"` : ''}>${parts.join('')}</g>`;
    }
    if (tag === 'svg' || el instanceof SVGSVGElement) {
      const clone = el.cloneNode(true); clone.setAttribute('x', n(x)); clone.setAttribute('y', n(y)); clone.setAttribute('width', n(w)); clone.setAttribute('height', n(h));
      clone.removeAttribute('class'); clone.removeAttribute('style');
      // hereda color actual
      let s = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, cs.color);
      if (!el.getAttribute('fill') && !/fill=/.test(s.slice(0, 200))) s = s.replace('<svg', `<svg fill="${cs.color}"`);
      return `<g id="icono">${s}</g>`;
    }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      const phC = getComputedStyle(el, '::placeholder').color;
      const phHidden = isTransparent(phC) || !!el.closest('.form-floating');
      const val = tag === 'SELECT' ? (el.selectedOptions[0]?.text || '') : (el.value || (el.type === 'date' ? 'dd-mm-aaaa' : el.type === 'datetime-local' ? 'dd-mm-aaaa --:--' : '') || (phHidden ? '' : el.placeholder) || '');
      if (val && el.type !== 'checkbox' && el.type !== 'radio' && el.type !== 'hidden') {
        const fs = parseFloat(cs.fontSize); const pl = parseFloat(cs.paddingLeft);
        const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0; const ty = tag === 'TEXTAREA' ? y + pt + fs : y + pt + (h - pt - pb) / 2 + fs * 0.35;
        const col = el.value || tag === 'SELECT' ? cs.color : phC;
        parts.push(`<text id="${el.value ? 'valor' : 'placeholder'}" x="${n(x + pl + bw)}" y="${n(ty)}" font-family="${esc(cs.fontFamily.split(',')[0].replace(/["']/g, ''))}" font-size="${n(fs)}" font-weight="${cs.fontWeight}" ${colorAttr(col)}>${esc(val)}</text>`);
      }
      if (el.type === 'checkbox') parts.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="3" fill="none" stroke="#888"/>`);
      return parts.length ? `<g id="${esc(nameOf(el))}">${parts.join('')}</g>` : '';
    }
    for (const child of el.childNodes) {
      if (child.nodeType === 3) { const t = textSvg(child, el); if (t) parts.push(t); }
      else if (child.nodeType === 1) { const s = await walk(child, depth + 1); if (!s) continue; const pcs = getComputedStyle(child); const inFixed = (() => { for (let a = el; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === 'fixed') return true; return false; })(); if (pcs.position === 'fixed' && !inFixed) topLayer.push(s); else parts.push(s); }
    }
    // ::before / ::after con fondo (puntos, viñetas decorativas)
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(el, pseudo);
      if (ps.content && ps.content !== 'none' && !isTransparent(ps.backgroundColor) && ps.display !== 'none' && parseFloat(ps.width) > 0 && parseFloat(ps.width) < 40) {
        const pw = parseFloat(ps.width), ph = parseFloat(ps.height) || pw;
        const left = ps.position === 'absolute' ? x + (parseFloat(ps.left) || 0) : x;
        const top = ps.position === 'absolute' ? y + (parseFloat(ps.top) || (h - ph) / 2) : y + (h - ph) / 2;
        parts.push(`<rect id="decoración" x="${n(left)}" y="${n(top)}" width="${n(pw)}" height="${n(ph)}" rx="${n(parseFloat(ps.borderTopLeftRadius) || 0)}" ${colorAttr(ps.backgroundColor)}/>`);
      }
    }
    if (!parts.length) return '';
    if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.overflow === 'clip') && el !== document.body && tag !== 'HTML') {
      const cid = `clip${capId++}`;
      const bgRect = parts[0] && parts[0].startsWith('<rect id="fondo"') ? parts.shift() : '';
      return `<g id="${esc(nameOf(el))}"${op < 1 ? ` opacity="${n(op)}"` : ''}><clipPath id="${cid}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"/></clipPath>${bgRect}<g id="contenido" clip-path="url(#${cid})">${parts.join('')}</g></g>`;
    }
    if (parts.length === 1 && !/^<g /.test(parts[0]) && depth > 3 && !el.id && !el.getAttribute('aria-label') && !/^(H\d|A|BUTTON|SECTION|LI|P)$/.test(tag)) return parts[0];
    return `<g id="${esc(nameOf(el))}"${op < 1 ? ` opacity="${n(op)}"` : ''}>${parts.join('')}</g>`;
  }

  const bodyBg = getComputedStyle(document.body).backgroundColor;
  const inner = await walk(document.body, 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="page"><rect width="${W}" height="${H}"/></clipPath></defs><g id="${esc(opts.name)}" clip-path="url(#page)"><rect id="fondo página" width="${W}" height="${H}" ${colorAttr(isTransparent(bodyBg) ? 'rgb(5,5,7)' : bodyBg)}/>${inner}${topLayer.join('')}</g></svg>`;
  return { svg, captures, W, H };
}

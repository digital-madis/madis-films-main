/* Madis Films · Interacciones base: header, video hero (calidad adaptativa, pausa, audio), formulario. */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const emit = (type, label, value) => window.dispatchEvent(new CustomEvent('mf:track', { detail: { type, label, value } }));

document.querySelectorAll('[data-current-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });

// ---------- Header persistente ----------
const header = document.querySelector('[data-header]');
if (header) {
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-scrolled', y > 40);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}
const menu = document.querySelector('#menu');
const menuToggle = document.querySelector('.menu-toggle');
if (menu && menuToggle) {
  menu.addEventListener('show.bs.offcanvas', () => {
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Cerrar menú');
  });
  menu.addEventListener('hidden.bs.offcanvas', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menú');
  });
}

// ---------- Video hero ----------
const video = document.querySelector('[data-hero-video]');
if (video) {
  const toggle = document.querySelector('[data-video-toggle]');
  const toggleLabel = document.querySelector('[data-video-toggle-label]');
  const audio = document.querySelector('[data-audio-toggle]');
  const quality = document.querySelector('[data-video-quality]');
  const audioPreference = window.MF?.prefs()?.audio;
  const wantsAudio = audioPreference !== false;
  let audioAutoplayBlocked = false;
  video.muted = !wantsAudio;
  let sources = [];
  try { sources = JSON.parse(video.dataset.sources || '[]'); } catch { sources = []; }

  // Elige la versión: ancho físico de pantalla, conexión y soporte AV1.
  const pick = () => {
    const conn = navigator.connection || {};
    const slow = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
    const target = Math.max(
      Math.min(screen.height, screen.width) * Math.min(devicePixelRatio || 1, 2) * (innerWidth > innerHeight ? 1 : 1.6),
      innerWidth >= 1600 ? 1568 : 0
    );
    const av1 = video.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably';
    const usable = sources.filter((s) => (s.codec === 'h264' || (s.codec === 'av1' && av1)) && !(s.width >= 3840 && (innerWidth < 1600 || slow)));
    const heights = [...new Set(usable.map((s) => s.height))].sort((a, b) => a - b);
    if (!heights.length) return null;
    let h = heights.find((x) => x >= target * 0.9) || heights.at(-1);
    if (slow) h = heights[0];
    if (h >= 2160 && (conn.downlink && conn.downlink < 15)) h = heights.filter((x) => x < 2160).at(-1) || h;
    const chosen = usable.find((s) => s.height === h && s.codec === 'av1') || usable.find((s) => s.height === h);
    if (chosen?.width >= 3840 && conn.downlink && conn.downlink < 15) return usable.filter((s) => s.height < h).at(-1) || chosen;
    return chosen;
  };

  const setPaused = (paused) => {
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? 'Reproducir video' : 'Pausar video');
    toggle.dataset.cursor = paused ? 'Play' : 'Pausa';
    toggleLabel.textContent = paused ? 'Play' : 'Pausa';
  };
  const setAudio = (on) => {
    audio.setAttribute('aria-pressed', String(on));
    audio.setAttribute('aria-label', on ? 'Silenciar audio' : 'Activar audio');
    audio.title = on ? 'Silenciar la música' : 'Activar la música';
  };
  setAudio(wantsAudio);

  const load = () => {
    const chosen = pick();
    if (chosen) {
      video.querySelectorAll('source').forEach((s) => s.remove());
      video.src = chosen.src;
      if (quality) quality.textContent = chosen.width >= 3840 || chosen.height >= 2160 ? '4K' : `${chosen.height}p`;
    } else {
      const s = video.querySelector('source[data-src]'); if (s) { s.src = s.dataset.src; video.load(); }
    }
    video.preload = 'auto';
    if (reducedMotion.matches) {
      video.muted = true;
      setAudio(false);
      setPaused(true);
      return;
    }
    video.play().then(() => setPaused(false)).catch(() => {
      if (video.muted) { setPaused(true); return; }
      audioAutoplayBlocked = true;
      video.muted = true;
      setAudio(false);
      video.play().then(() => setPaused(false)).catch(() => setPaused(true));
    });
  };
  video.addEventListener('playing', () => {
    video.classList.add('is-ready');
    setPaused(false);
  });
  video.addEventListener('pause', () => setPaused(true));
  const media = video.closest('.hero-media');
  const videoTypographyRanges = [[9.84, 12.6], [21.82, 23.38], [42.91, 44.36]];
  const updateVideoTypography = () => {
    const time = video.currentTime;
    document.querySelector('.hero-title')?.classList.toggle(
      'is-video-type',
      videoTypographyRanges.some(([start, end]) => time >= start && time < end)
    );
  };
  video.addEventListener('timeupdate', updateVideoTypography);
  video.addEventListener('seeked', updateVideoTypography);
  const initPointerDistortion = () => {
    if (!media || reducedMotion.matches || innerWidth < 768 || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-cursor-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.visibility = 'hidden';
    media.insertBefore(canvas, media.querySelector('.hero-shade'));
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) { canvas.remove(); return; }
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Hero pointer distortion shader failed:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };
    const program = gl.createProgram();
    const vertexShader = compile(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }');
    const fragmentShader = compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 uv;
      uniform sampler2D frame;
      uniform vec2 pointer;
      uniform vec2 resolution;
      uniform vec2 sourceScale;
      uniform float active;
      uniform float clock;
      void main() {
        vec2 base = (uv - .5) * sourceScale + .5;
        vec2 delta = uv - pointer;
        delta.x *= resolution.x / resolution.y;
        float radius = length(delta);
        float falloff = (1. - smoothstep(0., .14, radius)) * active;
        float ripple = sin(radius * 95. - clock * 7.) * .0035 * falloff;
        vec2 offset = normalize(delta + vec2(.00001)) * ripple;
        offset.x /= resolution.x / resolution.y;
        vec4 color = texture2D(frame, base + offset);
        float split = falloff * .004;
        color.r = texture2D(frame, base + offset + vec2(split, 0.)).r;
        color.b = texture2D(frame, base + offset - vec2(split, 0.)).b;
        gl_FragColor = color;
      }
    `);
    if (!vertexShader || !fragmentShader) { gl.deleteProgram(program); canvas.remove(); return; }
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Hero pointer distortion program failed:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      canvas.remove();
      return;
    }
    gl.useProgram(program);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, 'frame'), 0);
    const pointerLocation = gl.getUniformLocation(program, 'pointer');
    const resolutionLocation = gl.getUniformLocation(program, 'resolution');
    const sourceScaleLocation = gl.getUniformLocation(program, 'sourceScale');
    const activeLocation = gl.getUniformLocation(program, 'active');
    const clockLocation = gl.getUniformLocation(program, 'clock');
    let pointerX = .5;
    let pointerY = .5;
    let active = 0;
    let frame = 0;
    const scheduleFrame = (callback) => video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(callback)
      : requestAnimationFrame(callback);
    const cancelFrame = (id) => video.cancelVideoFrameCallback && video.requestVideoFrameCallback
      ? video.cancelVideoFrameCallback(id)
      : cancelAnimationFrame(id);
    const movePointer = (event) => {
      const bounds = media.getBoundingClientRect();
      const inside = event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
      if (inside) {
        pointerX = (event.clientX - bounds.left) / bounds.width;
        pointerY = 1 - (event.clientY - bounds.top) / bounds.height;
        active = 1;
        if (!frame && !document.hidden) draw(performance.now());
      } else if (active) {
        active = 0;
        cancelFrame(frame);
        frame = 0;
        canvas.style.visibility = 'hidden';
      }
    };
    addEventListener('pointermove', movePointer, { passive: true });
    document.addEventListener('pointerleave', () => {
      active = 0;
      cancelFrame(frame);
      frame = 0;
      canvas.style.visibility = 'hidden';
    });
    const draw = (now) => {
      frame = 0;
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight) {
        const bounds = media.getBoundingClientRect();
        const ratio = Math.min(devicePixelRatio || 1, 1.25);
        const width = Math.max(1, Math.round(bounds.width * ratio));
        const height = Math.max(1, Math.round(bounds.height * ratio));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        }
        const canvasAspect = width / height;
        const videoAspect = video.videoWidth / video.videoHeight;
        gl.uniform2f(resolutionLocation, width, height);
        gl.uniform2f(sourceScaleLocation, videoAspect > canvasAspect ? canvasAspect / videoAspect : 1, videoAspect > canvasAspect ? 1 : videoAspect / canvasAspect);
        gl.uniform2f(pointerLocation, pointerX, pointerY);
        gl.uniform1f(activeLocation, active);
        gl.uniform1f(clockLocation, now * .001);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        canvas.style.visibility = 'visible';
      }
      if (active && !document.hidden && !video.paused) frame = scheduleFrame(draw);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelFrame(frame);
        frame = 0;
        canvas.style.visibility = 'hidden';
      } else if (active && !frame) draw(performance.now());
    });
  };
  initPointerDistortion();
  // Carga después del primer render para no competir con el contenido crítico.
  if (document.readyState === 'complete') setTimeout(load, 150);
  else addEventListener('load', () => (window.requestIdleCallback ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300)));

  toggle.addEventListener('click', () => {
    if (video.paused) { video.play().then(() => setPaused(false)).catch(() => setPaused(true)); emit('video', 'play'); }
    else { video.pause(); setPaused(true); emit('video', 'pausa'); }
  });
  const enableAudioAfterGesture = (event) => {
    if (!audioAutoplayBlocked || event.target.closest?.('[data-audio-toggle], [data-video-toggle]')) return;
    video.muted = false;
    video.play().then(() => {
      audioAutoplayBlocked = false;
      setAudio(true);
      setPaused(false);
    }).catch(() => { video.muted = true; });
  };
  document.addEventListener('pointerdown', enableAudioAfterGesture);
  document.addEventListener('keydown', enableAudioAfterGesture);

  const hasAudio = () => {
    if (typeof video.mozHasAudio === 'boolean') return video.mozHasAudio;
    if (video.audioTracks) return video.audioTracks.length > 0;
    return true;
  };
  video.addEventListener('loadeddata', () => setTimeout(() => {
    if (!hasAudio()) { audio.classList.add('is-silent'); audio.title = 'Este archivo de video no tiene pista de audio. Codifica el master con `npm run video:hero`.'; }
  }, 1500));
  audio.addEventListener('click', () => {
    const on = video.muted;
    if (!on) {
      video.muted = true;
      setAudio(false);
      window.MF?.setPref('audio', false);
      emit('video', 'audio-off');
      return;
    }
    video.muted = false;
    video.volume = 0;
    video.play().then(() => {
      audioAutoplayBlocked = false;
      let volume = 0;
      const fade = setInterval(() => {
        volume = Math.min(1, volume + .08);
        video.volume = volume;
        if (volume >= 1) clearInterval(fade);
      }, 40);
      setPaused(false);
      setAudio(true);
      window.MF?.setPref('audio', true);
      emit('video', 'audio-on');
    }).catch(() => {
      video.muted = true;
      setAudio(false);
      setPaused(true);
      audio.title = 'El navegador bloqueó la música. Intenta activarla otra vez.';
    });
  });
  // Pausa cuando el hero sale de pantalla (fluidez + batería)
  new IntersectionObserver(([e]) => {
    if (toggle.getAttribute('aria-pressed') === 'true' || !video.src) return;
    if (e.isIntersecting) video.play().catch(() => {}); else video.pause();
  }, { threshold: .15 }).observe(video);
}

// ---------- Formulario de cotización ----------
const form = document.querySelector('[data-quote-form]');
if (form) {
  const status = form.querySelector('.form-status');
  const params = new URLSearchParams(location.search);
  const preset = params.get('formato');
  if (preset) { const opt = [...form.elements.projectType.options].find((o) => o.value === preset); if (opt) form.elements.projectType.value = preset; }
  const today = new Date().toISOString().slice(0, 10);
  if (form.elements.eventDate) form.elements.eventDate.min = today;
  const setStatus = (message, ok = false) => { status.textContent = message; status.className = `form-status is-visible${ok ? ' is-success' : ''}`; };
  const clear = () => { form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid')); form.querySelectorAll('[data-error-for]').forEach((n) => { n.textContent = ''; }); };

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); clear(); status.className = 'form-status';
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.consent = form.elements.consent.checked;
    payload.source = params.get('ref') || params.get('utm_source') || document.referrer.replace(location.origin, '').slice(0, 120);
    const button = form.querySelector('[type="submit"]'); const original = button.innerHTML;
    button.disabled = true; button.textContent = 'Enviando…'; form.setAttribute('aria-busy', 'true');
    emit('form_submit', payload.projectType || 'sin formato');
    try {
      const res = await fetch('/api/cotizaciones', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) {
        Object.entries(data.fields || {}).forEach(([name, msg]) => { form.elements[name]?.setAttribute('aria-invalid', 'true'); const n = form.querySelector(`[data-error-for="${name}"]`); if (n) n.textContent = msg; });
        const first = Object.keys(data.fields || {}).find((n) => form.elements[n]); if (first) form.elements[first].focus();
        setStatus(data.message || 'Revisa los campos del formulario.');
        return;
      }
      form.reset(); setStatus(data.message, true); status.focus?.();
      window.MF?.flush();
    } catch { setStatus('No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo nuevamente.'); }
    finally { button.disabled = false; button.innerHTML = original; form.removeAttribute('aria-busy'); }
  });
}

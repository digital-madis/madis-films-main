/* Agenda de visitas técnicas: disponibilidad real desde la agenda del estudio. */
(() => {
  const form = document.querySelector('[data-visit-form]'); if (!form) return;
  const daysEl = form.querySelector('[data-visit-days]'); const timesEl = form.querySelector('[data-visit-times]');
  let data = []; let day = null; let time = null;
  const fmt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });
  const pick = (container, value, cb) => { container.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === value))); cb(value); };
  const renderTimes = () => {
    const d = data.find((x) => x.date === day);
    timesEl.innerHTML = d ? d.times.map((t) => `<button type="button" role="radio" aria-checked="false" class="chip" data-v="${t}">${t}</button>`).join('') : '<p class="text-muted-mf small">Primero elige un día.</p>';
    timesEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pick(timesEl, b.dataset.v, (v) => { time = v; })));
  };
  fetch('/api/visitas/slots').then((r) => r.json()).then((r) => {
    data = r.slots || [];
    if (!data.length) { daysEl.innerHTML = '<p class="text-muted-mf small">No hay horarios disponibles en las próximas semanas. Escríbenos por WhatsApp y coordinamos.</p>'; return; }
    daysEl.innerHTML = data.slice(0, 20).map((d) => `<button type="button" role="radio" aria-checked="false" class="chip" data-v="${d.date}">${fmt(d.date)}<small>${d.times.length} horarios</small></button>`).join('');
    daysEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pick(daysEl, b.dataset.v, (v) => { day = v; time = null; renderTimes(); })));
  }).catch(() => { daysEl.innerHTML = '<p class="text-muted-mf small">No pudimos cargar la agenda. Recarga la página o escríbenos.</p>'; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!day || !time) { MFForm.status(form.querySelector('.form-status'), 'Elige un día y una hora para tu visita.'); return; }
    const ok = await MFForm.submit(form, '/api/visitas', { extra: () => ({ date: day, time }) });
    if (ok) { form.reset(); window.dispatchEvent(new CustomEvent('mf:track', { detail: { type: 'click', label: 'visita:agendada' } })); }
  });
})();

/* Post venta: crear ticket, responder ticket y encuesta NPS. */
document.querySelector('[data-support-form]')?.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.currentTarget;
  const r = await MFForm.submit(f, '/api/soporte'); if (r?.url) { f.reset(); setTimeout(() => { location.href = r.url; }, 1600); }
});
document.querySelector('[data-ticket-reply]')?.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.currentTarget;
  const r = await MFForm.submit(f, `/api/soporte/${f.dataset.ticketReply}/mensajes`); if (r) location.reload();
});
document.querySelector('[data-survey]')?.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.currentTarget;
  const r = await MFForm.submit(f, `/api/encuesta/${f.dataset.survey}`); if (r) f.querySelectorAll('fieldset, textarea, button').forEach((x) => { x.disabled = true; });
});

/* Utilidades de formularios: envío JSON, errores por campo (no alarmistas), estado accesible. */
window.MFForm = {
  async submit(form, url, { onSuccess, extra } = {}) {
    const status = form.querySelector('.form-status');
    form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'));
    form.querySelectorAll('[data-error-for]').forEach((n) => { n.textContent = ''; });
    const data = Object.fromEntries(new FormData(form).entries());
    form.querySelectorAll('input[type=checkbox]').forEach((c) => { data[c.name] = c.checked; });
    Object.assign(data, extra ? extra() : {});
    const btn = form.querySelector('[type=submit]'); const label = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
    form.setAttribute('aria-busy', 'true');
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        Object.entries(out.fields || {}).forEach(([n, m]) => { form.elements[n]?.setAttribute?.('aria-invalid', 'true'); const el = form.querySelector(`[data-error-for="${n}"]`); if (el) el.textContent = m; });
        const first = Object.keys(out.fields || {}).find((n) => form.elements[n]?.focus); if (first) form.elements[first].focus();
        this.status(status, out.message || 'Revisa los campos marcados.');
        return null;
      }
      this.status(status, out.message || 'Enviado.', true);
      onSuccess?.(out);
      return out;
    } catch { this.status(status, 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo; tus datos siguen en el formulario.'); return null; }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = label; } form.removeAttribute('aria-busy'); }
  },
  status(el, msg, ok = false) { if (!el) return; el.textContent = msg; el.className = `form-status is-visible${ok ? ' is-success' : ''}`; el.focus?.(); }
};
// Validación en vivo (al salir del campo) para ayudar antes de enviar
document.addEventListener('focusout', (e) => {
  const f = e.target; if (!f.matches?.('form [required], form [type=email]')) return;
  const err = f.form?.querySelector(`[data-error-for="${f.name}"]`); if (!err) return;
  let msg = '';
  if (f.required && !f.value.trim() && f.type !== 'checkbox') msg = 'Este campo es necesario.';
  else if (f.type === 'email' && f.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value)) msg = 'Revisa el correo: debe verse como nombre@empresa.cl';
  else if (f.name === 'message' && f.value && f.value.trim().length < 20) msg = `Faltan ${20 - f.value.trim().length} caracteres para que podamos entender tu proyecto.`;
  err.textContent = msg; if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
});
// Newsletter del footer
document.querySelector('[data-newsletter]')?.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.currentTarget; const st = f.querySelector('.newsletter-status');
  const r = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.email.value, source: location.pathname }) }).then((x) => x.json()).catch(() => ({ message: 'Sin conexión.' }));
  st.textContent = r.message || ''; if (r.ok) f.reset();
});

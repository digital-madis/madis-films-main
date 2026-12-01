/* Madis Films · Panel de gestión (SPA sin dependencias). CRM, cotizaciones, agenda, inventario, post venta, tickets, CMS y analítica. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clp = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-CL')}`;
const fdate = (v) => (v ? new Date(v.replace(' ', 'T')).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const fdt = (v) => (v ? new Date(v.replace(' ', 'T')).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const state = { csrf: '', user: null, access: {}, schema: null };

function toast(msg, err = false) { const t = document.createElement('div'); t.className = `toast-x${err ? ' err' : ''}`; t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), 4200); }
async function api(url, opts = {}) {
  const res = await fetch(`/api/admin${url}`, { ...opts, headers: { Accept: 'application/json', ...(opts.body && !(opts.body instanceof Blob) && !(opts.body instanceof ArrayBuffer) ? { 'Content-Type': 'application/json' } : {}), 'X-CSRF-Token': state.csrf, ...(opts.headers || {}) } });
  if (res.status === 401 && !url.startsWith('/me') && !url.startsWith('/login')) { showAuth(); throw new Error('Sesión expirada'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.message || 'Error'); e.data = data; throw e; }
  return data;
}
const post = (u, b) => api(u, { method: 'POST', body: JSON.stringify(b || {}) });
const put = (u, b) => api(u, { method: 'PUT', body: JSON.stringify(b || {}) });

// ================= Autenticación =================
let setupMode = false;
function showAuth(needsSetup = false) {
  setupMode = needsSetup;
  $('#app').hidden = true; $('#auth').hidden = false;
  $('#setup-fields').hidden = !needsSetup; $('#pass-hint').hidden = !needsSetup;
  $('#auth-title').textContent = needsSetup ? 'Crear administrador' : 'Panel de gestión';
  $('#auth-sub').textContent = needsSetup ? 'Primer ingreso: crea la cuenta principal (sólo desde este equipo).' : 'Ingresa con tu correo y contraseña.';
  $('#auth-btn').textContent = needsSetup ? 'Crear y entrar' : 'Ingresar';
  $('#a-pass').autocomplete = needsSetup ? 'new-password' : 'current-password';
}
$('#auth-form').addEventListener('submit', async (e) => {
  e.preventDefault(); $('#auth-error').textContent = '';
  try {
    const body = { email: $('#a-email').value, password: $('#a-pass').value, name: $('#a-name').value };
    const r = await post(setupMode ? '/setup' : '/login', body);
    state.csrf = r.csrf; boot();
  } catch (err) { $('#auth-error').textContent = err.message; }
});
$('#logout').addEventListener('click', async () => { await post('/logout'); location.hash = '#/'; showAuth(); });
$('#menu-btn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

async function boot() {
  try {
    const me = await api('/me'); state.user = me.user; state.csrf = me.csrf; state.access = me.access; state.roles = me.roles;
  } catch (e) { const r = await fetch('/api/admin/me').then((x) => x.json()).catch(() => ({})); showAuth(Boolean(r.needsSetup)); return; }
  state.schema = await api('/schema');
  $('#auth').hidden = true; $('#app').hidden = false;
  $('#me-name').textContent = state.user.name; $('#me-role').textContent = state.roles[state.user.role] || state.user.role;
  buildNav(); route();
}

// ================= Navegación =================
const NAV = [
  ['', [['#/', 'Inicio', 'dashboard']]],
  ['Ventas · CRM', [['#/pipeline', 'Pipeline', 'crm'], ['#/e/deals', 'Oportunidades', 'crm'], ['#/e/contacts', 'Contactos', 'crm'], ['#/e/companies', 'Empresas', 'crm'], ['#/e/activities', 'Tareas y actividades', 'crm'], ['#/e/quotes', 'Cotizaciones', 'quotes'], ['#/e/catalog', 'Catálogo y precios', 'catalog']]],
  ['Producción', [['#/agenda', 'Agenda del estudio', 'agenda'], ['#/e/bookings', 'Reservas (lista)', 'agenda'], ['#/inventario', 'Inventario', 'inventory'], ['#/e/inventory_moves', 'Movimientos', 'inventory']]],
  ['Post venta', [['#/e/aftersales', 'Entregas y encuestas', 'aftersales'], ['#/e/tickets', 'Tickets de soporte', 'tickets']]],
  ['Sitio web · CMS', [['#/e/pages', 'Páginas y SEO', 'cms'], ['#/e/services', 'Formatos', 'cms'], ['#/e/projects', 'Portafolio', 'cms'], ['#/e/posts', 'Noticias', 'cms'], ['#/e/faqs', 'Preguntas frecuentes', 'cms'], ['#/e/brands', 'Marcas clientes', 'cms'], ['#/medios', 'Medios', 'cms']]],
  ['Datos', [['#/analitica', 'Analítica web', 'analytics'], ['#/e/subscribers', 'Suscriptores', 'crm']]],
  ['Sistema', [['#/e/users', 'Usuarios y roles', 'users'], ['#/ajustes', 'Ajustes y respaldo', 'settings']]]
];
function buildNav() {
  $('#nav').innerHTML = NAV.map(([g, items]) => { const vis = items.filter(([, , m]) => state.access[m]); return vis.length ? `<div class="nav-group">${g ? `<p>${g}</p>` : ''}${vis.map(([h, l]) => `<a class="nav-link-a" href="${h}">${l}</a>`).join('')}</div>` : ''; }).join('');
}
window.addEventListener('hashchange', route);
function setTitle(t) { $('#view-title').textContent = t; document.title = `${t} · Madis Films`; }
async function route() {
  const h = location.hash || '#/';
  $$('.nav-link-a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === h || (h.startsWith(a.getAttribute('href')) && a.getAttribute('href') !== '#/')));
  $('#sidebar').classList.remove('open');
  const view = $('#view'); view.innerHTML = '<p class="muted">Cargando…</p>';
  try {
    if (h === '#/' || h === '#') return await dashboard(view);
    if (h === '#/pipeline') return await pipeline(view);
    if (h === '#/agenda') return await agenda(view);
    if (h === '#/inventario') return await inventoryView(view);
    if (h === '#/medios') return await mediaView(view);
    if (h === '#/analitica') return await analytics(view);
    if (h === '#/ajustes') return await settingsView(view);
    const m = h.match(/^#\/e\/(\w+)(?:\/(\w+))?/);
    if (m) { await listView(view, m[1]); if (m[2]) openRecord(m[1], m[2] === 'nuevo' ? null : m[2]); return; }
    view.innerHTML = '<p class="empty">Sección no encontrada.</p>';
  } catch (e) { view.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}

// ================= Dashboard =================
async function dashboard(view) {
  setTitle(`Hola, ${state.user.name.split(' ')[0]}`);
  const d = await api('/dashboard'); const k = d.kpis;
  const maxStage = Math.max(1, ...d.stages.map((s) => s.n)); const maxDay = Math.max(1, ...d.leadsByDay.map((x) => x.n));
  view.innerHTML = `<div class="row g-3 mb-3">${[['Leads 30 días', k.leads30, 'nuevas oportunidades'], ['Pipeline abierto', clp(k.pipelineValue), `${k.openDeals} oportunidades`], ['Pronóstico ponderado', clp(k.weighted), 'según probabilidad'], ['Tasa de cierre', `${k.winRate}%`, `${k.won30} ganadas en 30 días`], ['Tickets abiertos', k.ticketsOpen, 'post venta'], ['NPS', k.nps ?? '—', 'encuestas respondidas'], ['Visitantes 30 días', k.visitors30, 'con cookies aceptadas'], ['Mantenciones', k.maintenanceDue, 'vencen en 14 días']].map(([l, v, s]) => `<div class="col-6 col-md-3"><div class="kpi"><span>${l}</span><strong>${esc(v)}</strong><small>${s}</small></div></div>`).join('')}</div>
  <div class="row g-3">
    <div class="col-12 col-xl-5"><div class="box"><h2>Embudo de ventas</h2>${d.stages.map((s) => `<div class="bar"><span>${s.label}</span><b>${s.n} · ${clp(s.v)}</b><i><b style="width:${(s.n / maxStage) * 100}%"></b></i></div>`).join('')}<a class="btn btn-ghost btn-sm mt-2" href="#/pipeline">Abrir pipeline</a></div></div>
    <div class="col-12 col-md-6 col-xl-3"><div class="box"><h2>Próximo en el estudio</h2><ul class="mini-list">${d.upcoming.map((b) => `<li><span>${esc(b.title)}<br><small class="muted">${fdt(b.start_at)}</small></span><span class="pill ${esc(b.status)}">${esc(b.type)}</span></li>`).join('') || '<li class="muted">Sin reservas próximas</li>'}</ul><a class="btn btn-ghost btn-sm mt-2" href="#/agenda">Ver agenda</a></div></div>
    <div class="col-12 col-md-6 col-xl-4"><div class="box"><h2>Tareas pendientes</h2><ul class="mini-list">${d.tasks.map((t) => `<li><span>${esc(t.body)}<br><small class="muted">${esc(t.deal || '')}</small></span><small>${fdt(t.due_at)}</small></li>`).join('') || '<li class="muted">Sin tareas con fecha</li>'}</ul></div></div>
    <div class="col-12 col-xl-7"><div class="box"><h2>Últimos leads</h2><ul class="mini-list">${d.recentLeads.map((l) => `<li><a href="#/e/deals/${l.id}">${esc(l.title)}</a><span><span class="pill ${esc(l.stage)}">${esc(l.stage)}</span> <small class="muted">${fdate(l.created_at)}</small></span></li>`).join('') || '<li class="muted">Aún no hay leads</li>'}</ul></div></div>
    <div class="col-12 col-xl-5"><div class="box"><h2>Leads por día (30 días)</h2><div class="spark">${d.leadsByDay.map((x) => `<span title="${x.d}: ${x.n}" style="height:${(x.n / maxDay) * 100}%"></span>`).join('') || '<p class="muted">Sin datos</p>'}</div></div></div>
  </div>`;
}

// ================= Lista genérica =================
const listState = {};
async function listView(view, entity) {
  const def = state.schema.entities[entity]; if (!def) { view.innerHTML = '<p class="empty">Sin acceso.</p>'; return; }
  setTitle(def.label);
  const st = listState[entity] ||= { q: '', page: 1, sort: '', dir: 'desc', filters: {} };
  const selects = def.fields.filter((f) => f.type === 'select' && f.list);
  view.innerHTML = `<div class="toolbar"><input class="form-control" type="search" placeholder="Buscar…" value="${esc(st.q)}" data-q aria-label="Buscar">${selects.map((f) => `<select class="form-select" data-filter="${f.name}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}: todos</option>${f.options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${st.filters[f.name] === v ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`).join('')}<span class="ms-auto"></span><a class="btn btn-ghost btn-sm" data-export>Exportar CSV</a>${entity !== 'media' ? '<button class="btn btn-mf btn-sm" data-new>+ Nuevo</button>' : ''}</div><div class="tbl-wrap" data-table></div><div class="pager" data-pager></div>`;
  const load = async () => {
    const params = new URLSearchParams({ q: st.q, page: st.page, sort: st.sort, dir: st.dir, limit: 50 });
    Object.entries(st.filters).forEach(([k, v]) => v && params.set(`f_${k}`, v));
    $('[data-export]', view).href = `/api/admin/e/${entity}/export.csv?${params}`;
    const r = await api(`/e/${entity}?${params}`);
    const cols = def.fields.filter((f) => f.list);
    $('[data-table]', view).innerHTML = r.rows.length ? `<table class="tbl"><thead><tr>${cols.map((c) => `<th data-sort="${c.name}">${esc(c.label)}${st.sort === c.name ? (st.dir === 'asc' ? ' ↑' : ' ↓') : ''}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row) => `<tr data-id="${esc(row[def.pk])}" tabindex="0">${cols.map((c) => `<td>${cellHtml(c, row)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p class="empty">No hay registros${st.q ? ' para esa búsqueda' : ''}. ${entity !== 'media' ? '<button class="btn btn-mf btn-sm" data-new>Crear el primero</button>' : ''}</p>`;
    $('[data-pager]', view).innerHTML = `<span>${r.total} registros</span><button class="btn btn-ghost btn-sm" ${st.page <= 1 ? 'disabled' : ''} data-prev>←</button><span>${st.page} / ${Math.max(1, Math.ceil(r.total / r.limit))}</span><button class="btn btn-ghost btn-sm" ${st.page * r.limit >= r.total ? 'disabled' : ''} data-next>→</button>`;
  };
  view.onclick = (e) => {
    const tr = e.target.closest('tr[data-id]'); if (tr) return openRecord(entity, tr.dataset.id, load);
    if (e.target.closest('[data-new]')) return openRecord(entity, null, load);
    const th = e.target.closest('th[data-sort]'); if (th) { st.dir = st.sort === th.dataset.sort && st.dir === 'desc' ? 'asc' : 'desc'; st.sort = th.dataset.sort; load(); }
    if (e.target.closest('[data-prev]')) { st.page--; load(); } if (e.target.closest('[data-next]')) { st.page++; load(); }
  };
  view.onkeydown = (e) => { const tr = e.target.closest('tr[data-id]'); if (tr && e.key === 'Enter') openRecord(entity, tr.dataset.id, load); };
  let t; $('[data-q]', view).addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; st.page = 1; load(); }, 250); });
  $$('[data-filter]', view).forEach((s) => s.addEventListener('change', () => { st.filters[s.dataset.filter] = s.value; st.page = 1; load(); }));
  await load();
}
function cellHtml(f, row) {
  const v = row[f.name];
  if (f.type === 'ref') return esc(row[`${f.name}__label`] || '');
  if (f.type === 'image') return v ? `<img class="thumb" src="${esc(v)}" alt="">` : '';
  if (f.type === 'bool') return v ? '✓' : '—';
  if (f.type === 'money') return clp(v);
  if (f.type === 'select') { const o = (f.options || []).find((x) => (Array.isArray(x) ? x[0] : x) === v); return v ? `<span class="pill ${esc(v)}">${esc(Array.isArray(o) ? o[1] : v)}</span>` : ''; }
  if (f.type === 'datetime') return fdt(v);
  if (f.type === 'date') return fdate(v);
  return esc(v ?? '');
}

// ================= Formulario genérico (drawer) =================
const drawer = () => bootstrap.Offcanvas.getOrCreateInstance('#drawer');
async function openRecord(entity, id, reload) {
  const def = state.schema.entities[entity];
  const row = id ? (await api(`/e/${entity}/${encodeURIComponent(id)}`)).row : {};
  $('#drawer-title').textContent = id ? `${SINGULAR[entity] || def.label} · ${row[def.title] ?? ''}`.slice(0, 80) : `Nuevo · ${SINGULAR[entity] || def.label}`;
  const body = $('#drawer-body');
  const tabs = []; // [id, label, html]
  if (entity === 'deals' && id) tabs.push(['tl', 'Actividad y recorrido', '<div data-timeline>Cargando…</div>']);
  if (entity === 'tickets' && id) tabs.push(['msgs', 'Conversación', '<div data-messages>Cargando…</div>']);
  const formHtml = `<form data-rec novalidate>${def.fields.map((f) => fieldHtml(f, row, entity)).join('')}
    <div class="form-actions"><button class="btn btn-mf" type="submit">Guardar</button>${extraActions(entity, row)}${id ? '<button class="btn btn-danger-soft ms-auto" type="button" data-del>Eliminar</button>' : ''}</div></form>`;
  body.innerHTML = tabs.length ? `<ul class="nav nav-tabs mb-3" role="tablist"><li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-form" type="button">Datos</button></li>${tabs.map(([t, l]) => `<li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-${t}" type="button">${l}</button></li>`).join('')}</ul><div class="tab-content"><div class="tab-pane fade show active" id="tab-form">${formHtml}</div>${tabs.map(([t, , h]) => `<div class="tab-pane fade" id="tab-${t}">${h}</div>`).join('')}</div>` : formHtml;
  drawer().show();
  await hydrateRefs(body, def, row);
  if (entity === 'quotes') quoteEditor(body, row);
  if (entity === 'aftersales' || (entity === 'projects')) jsonListEditor(body, entity === 'aftersales' ? 'deliverables' : 'gallery');
  if (entity === 'deals' && id) loadTimeline(id);
  if (entity === 'tickets' && id) loadMessages(id);
  const form = $('[data-rec]', body);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); $$('.invalid-msg', form).forEach((n) => n.remove());
    const data = {};
    for (const f of def.fields) {
      if (f.readonly) continue; const el = form.elements[f.name]; if (!el) continue;
      if (f.type === 'bool') data[f.name] = el.checked ? 1 : 0;
      else if (f.type === 'datetime') data[f.name] = el.value ? el.value.replace('T', ' ') : '';
      else if (f.type === 'password') { if (el.value) data.password = el.value; }
      else data[f.name] = el.value;
    }
    try {
      const r = id ? await put(`/e/${entity}/${encodeURIComponent(id)}`, data) : await post(`/e/${entity}`, data);
      toast(r.warning || 'Guardado ✓', Boolean(r.warning)); reload?.();
      if (!id) { drawer().hide(); if (['quotes', 'deals', 'tickets'].includes(entity)) setTimeout(() => openRecord(entity, r.row[def.pk], reload), 350); }
    } catch (err) {
      toast(err.message, true);
      Object.entries(err.data?.fields || {}).forEach(([n, m]) => { const el = form.elements[n]; el?.insertAdjacentHTML('afterend', `<div class="invalid-msg">${esc(m)}</div>`); });
    }
  });
  form.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]');
    if (e.target.closest('[data-del]')) { if (!confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return; await api(`/e/${entity}/${encodeURIComponent(id)}`, { method: 'DELETE' }); toast('Eliminado'); drawer().hide(); reload?.(); }
    if (e.target.closest('[data-pick]')) pickMedia(e.target.closest('[data-pick]').dataset.pick, form);
    if (!b) return;
    try {
      if (b.dataset.act === 'print') window.open(`/api/admin/quotes/${id}/print`, '_blank');
      if (b.dataset.act === 'send') { const r = await post(`/quotes/${id}/send`); toast(r.message); prompt('Enlace público de la cotización:', r.link); reload?.(); }
      if (b.dataset.act === 'link') prompt('Enlace público para el cliente:', `${location.origin}/cotizacion/${row.public_token}`);
      if (b.dataset.act === 'survey') { const r = await post(`/aftersales/${id}/survey`); toast(r.message); prompt('Enlace de la encuesta:', r.link); reload?.(); }
      if (b.dataset.act === 'quote') { const r = await post(`/quotes/from-deal/${id}`); toast(`Cotización ${r.row.number} creada`); drawer().hide(); location.hash = `#/e/quotes/${r.row.id}`; }
      if (b.dataset.act === 'booking') { drawer().hide(); setTimeout(() => newBooking({ title: row.title, deal_id: row.id, contact_id: row.contact_id }), 350); }
    } catch (err) { toast(err.message, true); }
  });
}
function extraActions(entity, row) {
  if (!row.id) return '';
  if (entity === 'quotes') return '<button class="btn btn-ghost" type="button" data-act="print">PDF / imprimir</button><button class="btn btn-ghost" type="button" data-act="send">Enviar al cliente</button><button class="btn btn-ghost" type="button" data-act="link">Enlace público</button>';
  if (entity === 'deals') return '<button class="btn btn-ghost" type="button" data-act="quote">+ Cotización</button><button class="btn btn-ghost" type="button" data-act="booking">+ Reserva</button>';
  if (entity === 'aftersales') return '<button class="btn btn-ghost" type="button" data-act="survey">Enviar encuesta NPS</button>';
  return '';
}
const SINGULAR = { companies: 'Empresa', contacts: 'Contacto', deals: 'Oportunidad', activities: 'Actividad', catalog: 'Ítem de catálogo', quotes: 'Cotización', bookings: 'Reserva', inventory: 'Equipo', inventory_moves: 'Movimiento', aftersales: 'Entrega', tickets: 'Ticket', pages: 'Página', services: 'Formato', projects: 'Proyecto', brands: 'Marca', faqs: 'Pregunta', posts: 'Noticia', media: 'Archivo', subscribers: 'Suscriptor', users: 'Usuario' };
function fieldHtml(f, row, entity) {
  if (!row.id && f.readonly && f.type !== 'json') return `<div class="mb-3"><span class="form-label d-block">${esc(f.label)}</span><span class="muted small">Se asigna automáticamente al guardar.</span></div>`;
  const today = new Date().toISOString().slice(0, 10);
  const autoDef = f.type === 'select' && f.options?.length && /^(status|stage|priority|role)$/.test(f.name) ? (Array.isArray(f.options[0]) ? f.options[0][0] : f.options[0]) : /issue_date|delivered_at/.test(f.name) ? today : '';
  const v = row[f.name] ?? (row.id ? '' : f.default ?? autoDef);
  const id = `f-${f.name}`; const ro = f.readonly ? 'readonly disabled' : ''; const req = f.required ? 'required' : '';
  const help = f.help ? `<div class="form-text muted">${esc(f.help)}</div>` : '';
  const label = `<label class="form-label" for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>`;
  let input;
  switch (f.type) {
    case 'textarea': input = `<textarea class="form-control" id="${id}" name="${f.name}" rows="${f.name === 'body' ? 8 : 3}" ${ro} ${req}>${esc(v)}</textarea>`; break;
    case 'json': input = `<textarea class="form-control font-monospace" id="${id}" name="${f.name}" rows="3" ${ro} ${entity === 'quotes' ? 'hidden' : ''}>${esc(v || '[]')}</textarea>${entity === 'quotes' ? '<div data-items></div>' : `<div data-jsonlist="${f.name}"></div>`}`; break;
    case 'select': input = `<select class="form-select" id="${id}" name="${f.name}" ${ro} ${req}><option value="">—</option>${f.options.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(v) === String(ov) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`; break;
    case 'bool': return `<div class="form-check form-switch mb-3"><input class="form-check-input" type="checkbox" role="switch" id="${id}" name="${f.name}" ${Number(v) ? 'checked' : ''} ${ro}><label class="form-check-label" for="${id}">${esc(f.label)}</label>${help}</div>`;
    case 'ref': input = `<select class="form-select" id="${id}" name="${f.name}" data-ref="${f.ref}" data-value="${esc(v)}" ${ro} ${req}><option value="">—</option>${v ? `<option value="${esc(v)}" selected>${esc(row[`${f.name}__label`] || `#${v}`)}</option>` : ''}</select>`; break;
    case 'image': input = `<div class="img-field"><img src="${esc(v || '')}" alt="" data-preview="${f.name}"><input class="form-control" id="${id}" name="${f.name}" value="${esc(v)}" ${ro} placeholder="/assets/… o /uploads/…">${f.readonly ? '' : `<button class="btn btn-ghost btn-sm" type="button" data-pick="${f.name}">Elegir</button>`}</div>`; break;
    case 'money': case 'number': input = `<input class="form-control" type="number" step="${f.type === 'money' ? 1 : 'any'}" id="${id}" name="${f.name}" value="${esc(v)}" ${ro} ${req}>`; break;
    case 'date': input = `<input class="form-control" type="date" id="${id}" name="${f.name}" value="${esc(String(v).slice(0, 10))}" ${ro} ${req}>`; break;
    case 'datetime': input = `<input class="form-control" type="datetime-local" id="${id}" name="${f.name}" value="${esc(String(v).slice(0, 16).replace(' ', 'T'))}" ${ro} ${req}>`; break;
    case 'color': input = `<input class="form-control form-control-color" type="color" id="${id}" name="${f.name}" value="${esc(v || '#ffffff')}">`; break;
    case 'password': input = `<input class="form-control" type="password" id="${id}" name="${f.name}" autocomplete="new-password" minlength="12">`; break;
    default: input = `<input class="form-control" type="${f.type === 'email' ? 'email' : f.type === 'url' ? 'text' : 'text'}" id="${id}" name="${f.name}" value="${esc(v)}" ${ro} ${req} ${f.max ? `maxlength="${f.max}"` : ''}>`;
  }
  return `<div class="mb-3">${label}${input}${help}${f.max ? `<div class="form-text muted" data-count="${f.name}"></div>` : ''}</div>`;
}
async function hydrateRefs(body, def, row) {
  for (const sel of $$('select[data-ref]', body)) {
    const r = await api(`/options/${sel.dataset.ref}`).catch(() => ({ rows: [] }));
    const cur = sel.dataset.value;
    sel.innerHTML = `<option value="">—</option>${r.rows.map((o) => `<option value="${esc(o.id)}" ${String(o.id) === String(cur) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}`;
  }
  $$('[data-preview]', body).forEach((img) => { const inp = img.parentElement.querySelector('input'); inp.addEventListener('input', () => { img.src = inp.value; }); });
  $$('[maxlength]', body).forEach((inp) => { const c = body.querySelector(`[data-count="${inp.name}"]`); const upd = () => { if (c) c.textContent = `${inp.value.length} caracteres`; }; inp.addEventListener('input', upd); upd(); });
}
function jsonListEditor(body, name) {
  const ta = body.querySelector(`[name="${name}"]`); const box = body.querySelector(`[data-jsonlist="${name}"]`); if (!ta || !box) return;
  ta.hidden = true; let list = []; try { list = JSON.parse(ta.value || '[]'); } catch { list = []; }
  const render = () => { box.innerHTML = `${list.map((x, i) => `<div class="d-flex gap-2 mb-2"><input class="form-control" value="${esc(x)}" data-i="${i}"><button class="btn btn-ghost btn-sm" type="button" data-rm="${i}">✕</button></div>`).join('')}<button class="btn btn-ghost btn-sm" type="button" data-add>+ Agregar enlace / imagen</button>`; ta.value = JSON.stringify(list); };
  box.addEventListener('input', (e) => { if (e.target.dataset.i) { list[e.target.dataset.i] = e.target.value; ta.value = JSON.stringify(list); } });
  box.addEventListener('click', (e) => { if (e.target.dataset.rm) { list.splice(Number(e.target.dataset.rm), 1); render(); } if ('add' in e.target.dataset) { list.push(''); render(); } });
  render();
}

// ---------- Cotizador ----------
async function quoteEditor(body, row) {
  const ta = body.querySelector('[name="items"]'); const box = body.querySelector('[data-items]');
  const conf = state.schema.settings.quotes || { iva: 0.19 };
  const catalog = (await api('/e/catalog?limit=500&f_active=1').catch(() => ({ rows: [] }))).rows;
  let items = []; try { items = JSON.parse(ta.value || '[]'); } catch { items = []; }
  const disc = body.querySelector('[name="discount_pct"]');
  const render = () => {
    const gross = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
    const sub = Math.round(gross * (1 - (Number(disc.value) || 0) / 100)); const iva = Math.round(sub * conf.iva);
    box.innerHTML = `<div class="tbl-wrap mb-2"><table class="tbl items"><thead><tr><th>Ítem</th><th>Cant.</th><th>Unidad</th><th>Precio neto</th><th></th></tr></thead><tbody>${items.map((it, i) => `<tr><td><input class="form-control form-control-sm" data-k="name" data-i="${i}" value="${esc(it.name)}"></td><td><input class="form-control form-control-sm" type="number" min="0" data-k="qty" data-i="${i}" value="${esc(it.qty)}"></td><td><input class="form-control form-control-sm" data-k="unit" data-i="${i}" value="${esc(it.unit)}"></td><td><input class="form-control form-control-sm" type="number" min="0" data-k="price" data-i="${i}" value="${esc(it.price)}"></td><td><button class="btn btn-ghost btn-sm" type="button" data-rmi="${i}">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Agrega ítems desde el catálogo o en blanco.</td></tr>'}</tbody></table></div>
    <div class="d-flex gap-2 flex-wrap mb-3"><select class="form-select form-select-sm" style="max-width:360px" data-cat><option value="">+ Agregar del catálogo…</option>${catalog.map((c) => `<option value="${c.id}">${esc(c.name)} · ${clp(c.price)}/${esc(c.unit)}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" type="button" data-blank>+ Ítem en blanco</button></div>
    <div class="totals"><div><span>Neto</span><b>${clp(sub)}</b></div><div><span>IVA ${Math.round(conf.iva * 100)} %</span><b>${clp(iva)}</b></div><div class="big"><span>Total</span><b>${clp(sub + iva)}</b></div></div>`;
    ta.value = JSON.stringify(items);
  };
  box.addEventListener('input', (e) => { const i = e.target.dataset.i; if (i === undefined) return; items[i][e.target.dataset.k] = ['qty', 'price'].includes(e.target.dataset.k) ? Number(e.target.value) : e.target.value; ta.value = JSON.stringify(items); clearTimeout(box._t); box._t = setTimeout(() => { const f = document.activeElement; const sel = f?.dataset ? [f.dataset.i, f.dataset.k] : null; render(); if (sel) box.querySelector(`[data-i="${sel[0]}"][data-k="${sel[1]}"]`)?.focus(); }, 600); });
  box.addEventListener('change', (e) => { if (e.target.dataset.cat !== undefined && e.target.value) { const c = catalog.find((x) => String(x.id) === e.target.value); items.push({ name: c.name, qty: 1, unit: c.unit, price: c.price }); render(); } });
  box.addEventListener('click', (e) => { if (e.target.dataset.rmi) { items.splice(Number(e.target.dataset.rmi), 1); render(); } if ('blank' in e.target.dataset) { items.push({ name: '', qty: 1, unit: 'un', price: 0 }); render(); } });
  disc.addEventListener('input', render);
  render();
}

// ---------- Timeline de oportunidad ----------
async function loadTimeline(id) {
  const box = $('[data-timeline]'); const t = await api(`/deals/${id}/timeline`);
  const icon = { page_view: 'Vio', section_view: 'Leyó', download: 'Descargó', click: 'Clic', zone: 'Plano', video: 'Video', lead: 'Cotizó', scroll: 'Scroll', search: 'Buscó', logo: 'Marca', page_exit: 'Salió' };
  box.innerHTML = `<form class="mb-3" data-act-form><div class="d-flex gap-2 mb-2"><select class="form-select form-select-sm" name="type" style="max-width:150px">${['nota', 'llamada', 'email', 'reunión', 'visita', 'tarea'].map((x) => `<option>${x}</option>`).join('')}</select><input class="form-control form-control-sm" type="datetime-local" name="due_at" title="Vencimiento (para tareas)"></div><textarea class="form-control" name="body" rows="2" placeholder="Registrar actividad, llamada o próxima tarea…" required></textarea><button class="btn btn-mf btn-sm mt-2">Agregar</button></form>
    <h3 class="h6 muted">Actividad</h3><ul class="timeline">${t.activities.map((a) => `<li><small>${fdt(a.created_at)} · ${esc(a.type)}${a.user ? ` · ${esc(a.user)}` : ''}${a.due_at ? ` · vence ${fdt(a.due_at)}` : ''}</small>${esc(a.body)} ${a.due_at ? `<button class="btn btn-ghost btn-sm py-0" data-done="${a.id}">${a.done ? '✓ hecha' : 'marcar hecha'}</button>` : ''}</li>`).join('') || '<li>Sin actividad</li>'}</ul>
    ${t.quotes.length ? `<h3 class="h6 muted mt-3">Cotizaciones</h3><ul class="mini-list">${t.quotes.map((q) => `<li><a href="#/e/quotes/${q.id}">${esc(q.number)}</a><span><span class="pill ${esc(q.status)}">${esc(q.status)}</span> ${clp(q.total)}</span></li>`).join('')}</ul>` : ''}
    ${t.bookings.length ? `<h3 class="h6 muted mt-3">Reservas</h3><ul class="mini-list">${t.bookings.map((b) => `<li>${esc(b.title)}<small>${fdt(b.start_at)}</small></li>`).join('')}</ul>` : ''}
    <h3 class="h6 muted mt-3">Recorrido en el sitio antes de cotizar</h3>${t.journey.length ? `<ul class="timeline">${t.journey.map((j) => `<li><small>${fdt(j.t)}</small>${icon[j.type] || j.type} · ${esc(j.path || '')} ${j.label ? `· ${esc(j.label)}` : ''}${j.value ? ` · ${j.value}` : ''}</li>`).join('')}</ul>` : '<p class="muted small">El cliente no aceptó cookies de analítica o no hay recorrido asociado.</p>'}`;
  $('[data-act-form]', box).addEventListener('submit', async (e) => { e.preventDefault(); const f = e.currentTarget; await post(`/deals/${id}/activities`, { type: f.type.value, body: f.body.value, due_at: f.due_at.value ? f.due_at.value.replace('T', ' ') : null }); toast('Actividad registrada'); loadTimeline(id); });
  box.addEventListener('click', async (e) => { const d = e.target.dataset.done; if (d) { await post(`/activities/${d}/done`); loadTimeline(id); } });
}
// ---------- Conversación de ticket ----------
async function loadMessages(id) {
  const box = $('[data-messages]'); const r = await api(`/tickets/${id}/messages`);
  box.innerHTML = `${r.ticket?.email ? `<p class="small muted">Cliente: ${esc(r.ticket.name)} · ${esc(r.ticket.email)} · <a href="/soporte/${esc(r.ticket.public_token)}" target="_blank">vista del cliente ↗</a></p>` : ''}<ul class="timeline">${r.rows.map((m) => `<li><small>${fdt(m.created_at)} · ${esc(m.author)}${m.internal ? ' · nota interna' : ''}</small>${esc(m.body).replace(/\n/g, '<br>')}</li>`).join('') || '<li>Sin mensajes</li>'}</ul>
  <form data-reply><textarea class="form-control" name="body" rows="3" placeholder="Responder al cliente…" required></textarea><div class="form-check mt-2"><input class="form-check-input" type="checkbox" id="internal" name="internal"><label class="form-check-label" for="internal">Nota interna (no se envía al cliente)</label></div><button class="btn btn-mf btn-sm mt-2">Enviar</button></form>`;
  $('[data-reply]', box).addEventListener('submit', async (e) => { e.preventDefault(); const f = e.currentTarget; await post(`/tickets/${id}/messages`, { body: f.body.value, internal: f.internal.checked }); toast('Respuesta registrada'); loadMessages(id); });
}

// ================= Pipeline (kanban) =================
async function pipeline(view) {
  setTitle('Pipeline de ventas');
  const r = await api('/pipeline');
  view.innerHTML = `<div class="toolbar"><input class="form-control" type="search" placeholder="Filtrar oportunidades…" data-kq><span class="ms-auto muted small">Arrastra las tarjetas entre etapas. En móvil, abre la tarjeta y cambia la etapa.</span><a class="btn btn-mf btn-sm" href="#/e/deals/nuevo">+ Oportunidad</a></div>
  <div class="kanban">${r.stages.map(([k, l]) => { const rows = r.rows.filter((d) => d.stage === k); return `<section class="kcol" data-stage="${k}" aria-label="${l}"><header>${l}<small>${rows.length} · ${clp(rows.reduce((s, d) => s + (d.value_clp || 0), 0))}</small></header>${rows.map((d) => `<article class="kcard" draggable="true" data-id="${d.id}" tabindex="0"><b>${esc(d.title)}</b><small>${esc(d.contact || '')}${d.company ? ` · ${esc(d.company)}` : ''}</small><small>${d.value_clp ? clp(d.value_clp) : 'Sin valor'}${d.event_date ? ` · 📅 ${fdate(d.event_date)}` : ''}</small></article>`).join('')}</section>`; }).join('')}</div>`;
  let dragId = null;
  view.addEventListener('dragstart', (e) => { const c = e.target.closest('.kcard'); if (c) { dragId = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; } });
  $$('.kcol', view).forEach((col) => {
    col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drop'); });
    col.addEventListener('dragleave', () => col.classList.remove('drop'));
    col.addEventListener('drop', async (e) => { e.preventDefault(); col.classList.remove('drop'); if (!dragId) return; try { await post(`/deals/${dragId}/stage`, { stage: col.dataset.stage }); toast('Etapa actualizada'); pipeline(view); } catch (err) { toast(err.message, true); } });
  });
  view.addEventListener('click', (e) => { const c = e.target.closest('.kcard'); if (c) openRecord('deals', c.dataset.id, () => pipeline(view)); });
  view.addEventListener('keydown', (e) => { const c = e.target.closest('.kcard'); if (c && e.key === 'Enter') openRecord('deals', c.dataset.id, () => pipeline(view)); });
  $('[data-kq]', view).addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); $$('.kcard', view).forEach((c) => { c.hidden = !c.textContent.toLowerCase().includes(q); }); });
}

// ================= Agenda (calendario mensual) =================
let calMonth = new Date(); calMonth.setDate(1);
function newBooking(pre = {}) {
  openRecord('bookings', null, () => route()).then(() => { const f = $('[data-rec]'); Object.entries(pre).forEach(([k, v]) => { if (f.elements[k]) f.elements[k].value = v ?? ''; }); });
}
async function agenda(view) {
  setTitle('Agenda del estudio');
  const y = calMonth.getFullYear(); const m = calMonth.getMonth();
  const first = new Date(y, m, 1); const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const end = new Date(start); end.setDate(start.getDate() + 41);
  const iso = (d) => d.toLocaleDateString('sv-SE');
  const r = await api(`/calendar?from=${iso(start)}&to=${iso(end)}`);
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const todayIso = iso(new Date());
  view.innerHTML = `<div class="toolbar"><button class="btn btn-ghost btn-sm" data-m="-1">←</button><h2 class="m-0" style="min-width:200px;text-transform:capitalize">${first.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })}</h2><button class="btn btn-ghost btn-sm" data-m="1">→</button><button class="btn btn-ghost btn-sm" data-m="0">Hoy</button><span class="ms-auto small muted"><span class="pill">visita</span> <span class="pill warn">montaje</span> <span class="pill bad">evento</span></span><button class="btn btn-mf btn-sm" data-newb>+ Reserva</button></div>
  <div class="cal">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="dow">${d}</div>`).join('')}${days.map((d) => { const di = iso(d); const evs = r.rows.filter((b) => b.start_at.slice(0, 10) <= di && b.end_at.slice(0, 10) >= di); return `<div class="day${d.getMonth() !== m ? ' out' : ''}${di === todayIso ? ' today' : ''}" data-day="${di}"><b>${d.getDate()}</b>${evs.map((b) => `<span class="ev ${esc(b.type)} ${esc(b.status)}" data-b="${b.id}" title="${esc(b.title)} · ${fdt(b.start_at)} → ${fdt(b.end_at)}">${b.start_at.slice(0, 10) === di ? b.start_at.slice(11, 16) : '↳'} ${esc(b.title)}</span>`).join('')}</div>`; }).join('')}</div>`;
  view.onclick = (e) => {
    const mb = e.target.closest('[data-m]'); if (mb) { const k = Number(mb.dataset.m); if (k === 0) { calMonth = new Date(); calMonth.setDate(1); } else calMonth.setMonth(calMonth.getMonth() + k); return agenda(view); }
    const ev = e.target.closest('[data-b]'); if (ev) return openRecord('bookings', ev.dataset.b, () => agenda(view));
    if (e.target.closest('[data-newb]')) return newBooking();
    const day = e.target.closest('[data-day]'); if (day) newBooking({ start_at: `${day.dataset.day}T09:00`, end_at: `${day.dataset.day}T19:00` });
  };
}

// ================= Inventario =================
async function inventoryView(view) {
  setTitle('Inventario');
  const s = await api('/inventory/summary');
  view.innerHTML = `<div class="row g-3 mb-3">${s.byStatus.map((x) => `<div class="col-6 col-md-3"><div class="kpi"><span>${esc(x.status)}</span><strong>${x.n}</strong><small>${x.qty} unidades</small></div></div>`).join('')}</div>
  <div class="row g-3 mb-4"><div class="col-12 col-lg-4"><div class="box"><h2>Valor por categoría</h2>${s.byCategory.map((c) => `<div class="bar"><span>${esc(c.category || 'Sin categoría')}</span><b>${clp(c.value)}</b><i><b style="width:${(c.value / Math.max(1, ...s.byCategory.map((z) => z.value))) * 100}%"></b></i></div>`).join('')}</div></div>
  <div class="col-12 col-lg-4"><div class="box"><h2>Mantenciones</h2><ul class="mini-list">${s.maintenance.map((x) => `<li>${esc(x.name)}<small>${fdate(x.next_maintenance)}</small></li>`).join('') || '<li class="muted">Sin mantenciones programadas</li>'}</ul></div></div>
  <div class="col-12 col-lg-4"><div class="box"><h2>Equipos fuera (sin retorno)</h2><ul class="mini-list">${s.out.map((x) => `<li>${esc(x.name)} ×${x.qty}<small>${esc(x.booking || '')} ${fdate(x.created_at)}</small></li>`).join('') || '<li class="muted">Todo en el estudio</li>'}</ul><a class="btn btn-ghost btn-sm mt-2" href="#/e/inventory_moves/nuevo">Registrar salida / retorno</a></div></div></div>
  <div data-list></div>`;
  await listView($('[data-list]', view), 'inventory'); setTitle('Inventario');
}

// ================= Medios =================
async function mediaView(view) {
  setTitle('Medios');
  const r = await api('/e/media?limit=300');
  view.innerHTML = `<label class="dropzone" data-drop>Arrastra imágenes, PDF o MP4 aquí, o <u>haz clic para elegir</u>. Recuerda escribir el texto alternativo (alt) de cada imagen.<input type="file" multiple accept="image/*,application/pdf,video/mp4" hidden data-file></label>
  <div class="media-grid">${r.rows.map((m) => `<figure data-id="${m.id}"><img src="${esc(m.path)}" alt="${esc(m.alt)}" loading="lazy"><figcaption class="${m.alt ? '' : 'no-alt'}">${esc(m.alt || '⚠ Falta texto alternativo')}</figcaption></figure>`).join('') || '<p class="muted">Aún no hay archivos subidos. Las imágenes del sitio actual están en /assets/images.</p>'}</div>`;
  const upload = async (files) => { for (const f of files) { const alt = prompt(`Texto alternativo para “${f.name}” (describe la imagen):`, '') || ''; try { await api('/media', { method: 'POST', body: f, headers: { 'Content-Type': f.type, 'X-Filename': f.name, 'X-Alt': encodeURIComponent(alt).slice(0, 900) ? alt : '' } }); toast(`Subido: ${f.name}`); } catch (e) { toast(e.message, true); } } mediaView(view); };
  const dz = $('[data-drop]', view);
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); }); dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('over'); upload([...e.dataTransfer.files]); });
  $('[data-file]', view).addEventListener('change', (e) => upload([...e.target.files]));
  view.querySelector('.media-grid').addEventListener('click', (e) => { const f = e.target.closest('figure'); if (f) openRecord('media', f.dataset.id, () => mediaView(view)); });
}
async function pickMedia(field, form) {
  const r = await api('/e/media?limit=300');
  const local = ['/assets/images/estudio/estudio-vista-aerea-muro-led-1920.webp', '/assets/images/estudio/estudio-evento-help-seguros-1920.webp', '/assets/images/estudio/estudio-lanzamiento-subaru-1920.webp', '/assets/images/estudio/estudio-cena-subaru-1920.webp', '/assets/images/estudio/estudio-lounge-rojo-1920.webp', '/assets/images/madis-led-tracking.webp'];
  const all = [...r.rows.map((m) => m.path), ...local];
  const box = document.createElement('div'); box.className = 'media-grid mt-3'; box.innerHTML = all.map((p) => `<figure data-p="${esc(p)}"><img src="${esc(p)}" alt=""><figcaption>${esc(p.split('/').pop())}</figcaption></figure>`).join('');
  const holder = form.querySelector(`[name="${field}"]`).closest('.mb-3'); holder.querySelector('.media-grid')?.remove(); holder.append(box);
  box.addEventListener('click', (e) => { const f = e.target.closest('figure'); if (!f) return; const inp = form.elements[field]; inp.value = f.dataset.p; inp.dispatchEvent(new Event('input')); box.remove(); });
}

// ================= Analítica =================
async function analytics(view, days = 30) {
  setTitle('Analítica web');
  const a = await api(`/analytics?days=${days}`);
  const max = Math.max(1, ...a.byDay.map((d) => d[1]));
  const block = (t, rows) => `<div class="col-12 col-md-6 col-xl-4"><div class="box"><h2>${t}</h2>${rows.length ? rows.map(([k, n]) => `<div class="bar"><span>${esc(k)}</span><b>${n}</b><i><b style="width:${(n / Math.max(1, ...rows.map((x) => x[1]))) * 100}%"></b></i></div>`).join('') : '<p class="muted small">Sin datos todavía.</p>'}</div></div>`;
  view.innerHTML = `<div class="toolbar">${[7, 30, 90, 365].map((d) => `<button class="btn ${d === days ? 'btn-mf' : 'btn-ghost'} btn-sm" data-d="${d}">${d} días</button>`).join('')}<span class="ms-auto small muted">Sólo visitantes que aceptaron cookies de analítica.</span></div>
  <div class="row g-3 mb-3">${[['Visitantes', a.totals.visitors], ['Sesiones', a.totals.sessions], ['Páginas vistas', a.totals.pageViews], ['Tiempo medio', `${a.totals.avgSeconds}s`], ['Descargas', a.totals.downloads], ['Leads', a.totals.leads]].map(([l, v]) => `<div class="col-6 col-md-2"><div class="kpi"><span>${l}</span><strong>${v}</strong></div></div>`).join('')}</div>
  <div class="box mb-3"><h2>Páginas vistas por día</h2><div class="spark">${a.byDay.map(([d, n]) => `<span title="${d}: ${n}" style="height:${(n / max) * 100}%"></span>`).join('') || '<p class="muted">Sin datos</p>'}</div></div>
  <div class="row g-3">${block('Páginas', a.pages)}${block('Secciones con más interés', a.sections)}${block('Clics (CTA, WhatsApp, redes)', a.clicks)}${block('Búsquedas internas', a.searches)}${block('Descargas', a.downloads)}${block('Ambientes del plano', a.zones)}${block('Marcas exploradas', a.logos)}${block('Origen', a.sources)}${block('Dispositivo', a.devices)}${block('Video', a.video)}${block('Profundidad de scroll', a.scroll)}</div>`;
  view.onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) analytics(view, Number(b.dataset.d)); };
}

// ================= Ajustes =================
async function settingsView(view) {
  setTitle('Ajustes y respaldo');
  const s = (await api('/settings')).settings; const c = s.contact || {}; const so = s.social || {}; const v = s.visits || {}; const q = s.quotes || {};
  const inp = (n, l, val, t = 'text') => `<div class="col-12 col-md-6"><label class="form-label" for="s-${n}">${l}</label><input class="form-control" id="s-${n}" name="${n}" type="${t}" value="${esc(val ?? '')}"></div>`;
  view.innerHTML = `<form data-settings class="row g-3">
    <div class="col-12"><div class="box"><h2>Contacto (se usa en todo el sitio)</h2><div class="row g-3">${inp('phone', 'Teléfono oficina', c.phone)}${inp('phoneHref', 'Enlace teléfono (tel:+56…)', c.phoneHref)}${inp('whatsappNumber', 'WhatsApp visible', c.whatsappNumber)}${inp('whatsapp', 'Enlace WhatsApp (wa.me)', c.whatsapp)}${inp('email', 'Correo', c.email, 'email')}${inp('hours', 'Horario de atención', c.hours)}<div class="col-12"><label class="form-label" for="s-address">Dirección</label><input class="form-control" id="s-address" name="address" value="${esc(c.address)}"></div></div></div></div>
    <div class="col-12 col-xl-6"><div class="box"><h2>Redes sociales</h2><div class="row g-3">${['instagram', 'youtube', 'linkedin', 'tiktok', 'facebook'].map((k) => inp(`so_${k}`, k, so[k], 'url')).join('')}</div></div></div>
    <div class="col-12 col-xl-6"><div class="box"><h2>Agenda de visitas técnicas</h2><div class="row g-3">${inp('v_from', 'Desde (hora)', v.from, 'number')}${inp('v_to', 'Hasta (hora)', v.to, 'number')}${inp('v_slot', 'Duración (min)', v.slotMinutes, 'number')}${inp('v_lead', 'Anticipación mínima (días)', v.leadDays, 'number')}${inp('v_hz', 'Horizonte (días)', v.horizonDays, 'number')}${inp('v_days', 'Días (0=dom … 6=sáb)', (v.days || []).join(','))}</div></div></div>
    <div class="col-12"><div class="box"><h2>Cotizaciones</h2><div class="row g-3">${inp('q_valid', 'Validez (días)', q.validityDays, 'number')}${inp('q_iva', 'IVA (0.19)', q.iva, 'number')}<div class="col-12"><label class="form-label" for="s-terms">Condiciones por defecto</label><textarea class="form-control" id="s-terms" name="q_terms" rows="3">${esc(q.terms)}</textarea></div></div></div></div>
    <div class="col-12"><button class="btn btn-mf">Guardar ajustes</button></div></form>
    <div class="row g-3 mt-2"><div class="col-12 col-lg-4"><div class="box"><h2>Respaldo</h2><p class="muted small">Descarga una copia completa de la base de datos (CRM, cotizaciones, agenda, inventario, contenido). Guárdala en un lugar seguro: contiene datos personales.</p><a class="btn btn-ghost" href="/api/admin/backup">Descargar respaldo .db</a></div></div>
    <div class="col-12 col-lg-8"><div class="box"><h2>Auditoría reciente</h2><ul class="mini-list" data-audit><li class="muted">Cargando…</li></ul></div></div></div>`;
  api('/audit').then((r) => { $('[data-audit]', view).innerHTML = r.rows.slice(0, 40).map((a) => `<li><span>${esc(a.user || 'sistema')} · ${esc(a.action)} · ${esc(a.entity)} #${esc(a.entity_id)}</span><small>${fdt(a.at)}</small></li>`).join(''); });
  $('[data-settings]', view).addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.currentTarget; const g = (n) => f.elements[n]?.value ?? '';
    try {
      await put('/settings', {
        contact: { phone: g('phone'), phoneHref: g('phoneHref'), whatsappNumber: g('whatsappNumber'), whatsapp: g('whatsapp'), email: g('email'), hours: g('hours'), address: g('address') },
        social: { ...so, instagram: g('so_instagram'), youtube: g('so_youtube'), linkedin: g('so_linkedin'), tiktok: g('so_tiktok'), facebook: g('so_facebook') },
        visits: { from: Number(g('v_from')), to: Number(g('v_to')), slotMinutes: Number(g('v_slot')), leadDays: Number(g('v_lead')), horizonDays: Number(g('v_hz')), days: g('v_days').split(',').map(Number).filter((n) => n >= 0 && n <= 6) },
        quotes: { validityDays: Number(g('q_valid')), iva: Number(g('q_iva')), terms: g('q_terms') }
      });
      toast('Ajustes guardados ✓');
    } catch (err) { toast(err.message, true); }
  });
}

boot();

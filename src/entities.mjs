/** Registro de entidades del backend: define tablas, campos, validación y formularios del panel. */
const STAGES = [['nuevo', 'Nuevo'], ['contactado', 'Contactado'], ['visita', 'Visita técnica'], ['propuesta', 'Propuesta enviada'], ['negociacion', 'Negociación'], ['ganado', 'Ganado'], ['perdido', 'Perdido']];
export const PIPELINE = STAGES;
export const STAGE_PROB = { nuevo: 10, contactado: 20, visita: 40, propuesta: 60, negociacion: 80, ganado: 100, perdido: 0 };

const f = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });

export const ENTITIES = {
  // ---------------- CRM ----------------
  companies: { label: 'Empresas', module: 'crm', table: 'companies', title: 'name', search: ['name', 'rut', 'industry'], order: 'name', fields: [
    f('name', 'Nombre', 'text', { required: true, list: true }), f('rut', 'RUT', 'text', { list: true }), f('industry', 'Industria', 'select', { options: ['Agencia', 'Productora', 'Marca', 'Medio / TV', 'Educación', 'Música', 'Gobierno', 'Otro'], list: true }),
    f('website', 'Sitio web', 'url'), f('city', 'Ciudad', 'text', { list: true }), f('notes', 'Notas', 'textarea')] },
  contacts: { label: 'Contactos', module: 'crm', table: 'contacts', title: 'name', search: ['name', 'email', 'phone'], order: 'created_at DESC', fields: [
    f('name', 'Nombre', 'text', { required: true, list: true }), f('email', 'Correo', 'email', { list: true }), f('phone', 'Teléfono', 'text', { list: true }),
    f('company_id', 'Empresa', 'ref', { ref: 'companies', list: true }), f('position', 'Cargo'), f('source', 'Origen', 'text', { list: true }), f('tags', 'Etiquetas', 'text', { help: 'Separadas por coma' }),
    f('consent', 'Autorizó contacto', 'bool'), f('notes', 'Notas', 'textarea'), f('created_at', 'Creado', 'datetime', { readonly: true, list: true })] },
  deals: { label: 'Oportunidades', module: 'crm', table: 'deals', title: 'title', search: ['title', 'service', 'message'], order: 'updated_at DESC', fields: [
    f('title', 'Oportunidad', 'text', { required: true, list: true }), f('stage', 'Etapa', 'select', { options: STAGES, list: true }),
    f('contact_id', 'Contacto', 'ref', { ref: 'contacts', list: true }), f('company_id', 'Empresa', 'ref', { ref: 'companies' }),
    f('service', 'Formato', 'text', { list: true }), f('value_clp', 'Valor estimado (CLP)', 'money', { list: true }), f('probability', 'Probabilidad %', 'number'),
    f('event_date', 'Fecha evento', 'date', { list: true }), f('audience', 'Asistentes'), f('budget', 'Rango inversión'), f('source', 'Origen'),
    f('owner_id', 'Responsable', 'ref', { ref: 'users' }), f('message', 'Brief del cliente', 'textarea'), f('lost_reason', 'Motivo de pérdida', 'text'),
    f('updated_at', 'Actualizado', 'datetime', { readonly: true, list: true })] },
  activities: { label: 'Actividades', module: 'crm', table: 'activities', title: 'body', search: ['body'], order: 'created_at DESC', fields: [
    f('type', 'Tipo', 'select', { options: ['nota', 'llamada', 'email', 'reunión', 'visita', 'tarea', 'web'], list: true }), f('body', 'Detalle', 'textarea', { required: true, list: true }),
    f('deal_id', 'Oportunidad', 'ref', { ref: 'deals', list: true }), f('contact_id', 'Contacto', 'ref', { ref: 'contacts' }), f('due_at', 'Vence', 'datetime', { list: true }), f('done', 'Hecha', 'bool', { list: true })] },
  // ---------------- Ventas ----------------
  catalog: { label: 'Catálogo y precios', module: 'catalog', table: 'catalog', title: 'name', search: ['name', 'sku', 'category'], order: 'category, name', fields: [
    f('sku', 'Código', 'text', { list: true }), f('name', 'Ítem', 'text', { required: true, list: true }), f('category', 'Categoría', 'text', { list: true }), f('unit', 'Unidad', 'text', { list: true }),
    f('price', 'Precio neto (CLP)', 'money', { list: true }), f('description', 'Descripción', 'textarea'), f('active', 'Activo', 'bool', { list: true, default: 1 })] },
  quotes: { label: 'Cotizaciones', module: 'quotes', table: 'quotes', title: 'number', search: ['number', 'notes'], order: 'id DESC', custom: 'quote', fields: [
    f('number', 'N.º', 'text', { readonly: true, list: true }), f('status', 'Estado', 'select', { options: ['borrador', 'enviada', 'aceptada', 'rechazada', 'vencida'], list: true }),
    f('deal_id', 'Oportunidad', 'ref', { ref: 'deals', list: true }), f('contact_id', 'Contacto', 'ref', { ref: 'contacts', list: true }),
    f('issue_date', 'Emisión', 'date', { list: true }), f('valid_until', 'Válida hasta', 'date'), f('items', 'Ítems', 'json'), f('discount_pct', 'Descuento %', 'number'),
    f('subtotal', 'Neto', 'money', { readonly: true }), f('iva', 'IVA', 'money', { readonly: true }), f('total', 'Total', 'money', { readonly: true, list: true }), f('terms', 'Condiciones', 'textarea'), f('notes', 'Notas internas', 'textarea')] },
  // ---------------- Producción ----------------
  bookings: { label: 'Agenda del estudio', module: 'agenda', table: 'bookings', title: 'title', search: ['title', 'notes'], order: 'start_at DESC', fields: [
    f('title', 'Título', 'text', { required: true, list: true }), f('type', 'Tipo', 'select', { options: ['visita', 'montaje', 'evento', 'grabación', 'desmontaje', 'mantención', 'bloqueo'], list: true }),
    f('status', 'Estado', 'select', { options: ['tentativa', 'confirmada', 'cancelada'], list: true }), f('start_at', 'Inicio', 'datetime', { required: true, list: true }), f('end_at', 'Término', 'datetime', { required: true, list: true }),
    f('deal_id', 'Oportunidad', 'ref', { ref: 'deals' }), f('contact_id', 'Contacto', 'ref', { ref: 'contacts' }), f('notes', 'Notas', 'textarea')] },
  inventory: { label: 'Inventario', module: 'inventory', table: 'inventory', title: 'name', search: ['name', 'sku', 'serial', 'brand', 'category'], order: 'category, name', fields: [
    f('sku', 'Código', 'text', { list: true }), f('name', 'Equipo', 'text', { required: true, list: true }), f('category', 'Categoría', 'select', { options: ['Pantallas LED', 'Procesamiento', 'Tracking', 'Cámaras', 'Lentes', 'Iluminación', 'Audio', 'Grip', 'Escenografía', 'Mobiliario', 'Computación', 'Otro'], list: true }),
    f('qty', 'Cantidad', 'number', { list: true }), f('unit', 'Unidad'), f('status', 'Estado', 'select', { options: ['operativo', 'en uso', 'mantención', 'dañado', 'baja'], list: true }), f('location', 'Ubicación', 'text', { list: true }),
    f('brand', 'Marca / modelo'), f('serial', 'N.º de serie'), f('purchase_date', 'Fecha compra', 'date'), f('value_clp', 'Valor (CLP)', 'money'), f('next_maintenance', 'Próxima mantención', 'date', { list: true }), f('image', 'Foto', 'image'), f('notes', 'Notas', 'textarea')] },
  inventory_moves: { label: 'Movimientos de inventario', module: 'inventory', table: 'inventory_moves', title: 'type', search: ['note'], order: 'created_at DESC', fields: [
    f('item_id', 'Equipo', 'ref', { ref: 'inventory', required: true, list: true }), f('type', 'Movimiento', 'select', { options: ['salida', 'retorno', 'mantención', 'reparado', 'alta', 'baja'], required: true, list: true }),
    f('qty', 'Cantidad', 'number', { list: true, default: 1 }), f('booking_id', 'Reserva / evento', 'ref', { ref: 'bookings', list: true }), f('note', 'Nota', 'textarea', { list: true }), f('created_at', 'Fecha', 'datetime', { readonly: true, list: true })] },
  // ---------------- Post venta ----------------
  aftersales: { label: 'Post venta', module: 'aftersales', table: 'aftersales', title: 'title', search: ['title', 'comment'], order: 'id DESC', fields: [
    f('title', 'Proyecto entregado', 'text', { required: true, list: true }), f('deal_id', 'Oportunidad', 'ref', { ref: 'deals' }), f('contact_id', 'Contacto', 'ref', { ref: 'contacts', list: true }),
    f('delivered_at', 'Fecha de entrega', 'date', { list: true }), f('status', 'Estado', 'select', { options: ['entregado', 'encuesta enviada', 'respondida', 'seguimiento', 'cerrado'], list: true }),
    f('deliverables', 'Entregables (enlaces)', 'json', { help: 'Lista de enlaces de descarga / material entregado' }), f('followup_at', 'Próximo seguimiento', 'date', { list: true }),
    f('nps', 'NPS (0–10)', 'number', { readonly: true, list: true }), f('csat', 'Satisfacción (1–5)', 'number', { readonly: true }), f('comment', 'Comentario del cliente', 'textarea', { readonly: true })] },
  tickets: { label: 'Tickets de soporte', module: 'tickets', table: 'tickets', title: 'subject', search: ['subject', 'number'], order: 'updated_at DESC', custom: 'ticket', fields: [
    f('number', 'N.º', 'text', { readonly: true, list: true }), f('subject', 'Asunto', 'text', { required: true, list: true }), f('category', 'Tipo', 'select', { options: ['soporte', 'material / copias', 'facturación', 'reclamo', 'nueva solicitud'], list: true }),
    f('priority', 'Prioridad', 'select', { options: ['baja', 'media', 'alta', 'urgente'], list: true }), f('status', 'Estado', 'select', { options: ['abierto', 'en curso', 'esperando cliente', 'resuelto', 'cerrado'], list: true }),
    f('contact_id', 'Contacto', 'ref', { ref: 'contacts', list: true }), f('deal_id', 'Oportunidad', 'ref', { ref: 'deals' }), f('assigned_to', 'Asignado a', 'ref', { ref: 'users', list: true }), f('updated_at', 'Actualizado', 'datetime', { readonly: true, list: true })] },
  // ---------------- CMS ----------------
  pages: { label: 'Páginas y SEO', module: 'cms', table: 'pages', pk: 'slug', title: 'slug', search: ['slug', 'title'], order: 'slug', fields: [
    f('slug', 'Ruta', 'text', { required: true, list: true, help: 'Ej. /, /estudio-virtual/' }), f('title', 'Title SEO (≤ 60)', 'text', { list: true, max: 70 }), f('description', 'Meta description (≤ 160)', 'textarea', { max: 170 }),
    f('eyebrow', 'Antetítulo'), f('heading', 'Título principal (H1)', 'text', { list: true }), f('intro', 'Bajada', 'textarea')] },
  services: { label: 'Formatos / servicios', module: 'cms', table: 'services', title: 'label', search: ['label', 'text'], order: 'sort', fields: [
    f('label', 'Nombre', 'text', { required: true, list: true }), f('slug', 'Slug'), f('text', 'Descripción', 'textarea'), f('image', 'Imagen', 'image', { list: true }),
    f('alt', 'Texto alternativo (alt)', 'text', { required: true, help: 'Obligatorio: describe la imagen para accesibilidad y SEO' }), f('sort', 'Orden', 'number', { list: true }), f('active', 'Visible', 'bool', { list: true, default: 1 })] },
  projects: { label: 'Portafolio', module: 'cms', table: 'projects', title: 'title', search: ['title', 'client', 'category'], order: 'sort', fields: [
    f('title', 'Proyecto', 'text', { required: true, list: true }), f('slug', 'Slug (URL)', 'text', { required: true }), f('client', 'Cliente', 'text', { list: true }), f('category', 'Categoría', 'text', { list: true }), f('year', 'Año'),
    f('image', 'Imagen principal', 'image', { list: true }), f('alt', 'Texto alternativo (alt)', 'text', { required: true }), f('summary', 'Resumen', 'textarea'), f('body', 'Descripción', 'textarea'),
    f('video_url', 'Video (YouTube/Vimeo/MP4)', 'url'), f('gallery', 'Galería', 'json', { help: 'Lista de rutas de imagen' }), f('featured', 'Destacado', 'bool', { list: true }), f('sort', 'Orden', 'number'), f('published', 'Publicado', 'bool', { list: true, default: 1 })] },
  brands: { label: 'Marcas clientes', module: 'cms', table: 'brands', title: 'name', search: ['name'], order: 'sort', fields: [
    f('name', 'Marca', 'text', { required: true, list: true }), f('slug', 'Slug'), f('mono', 'Logo apagado (PNG blanco)', 'image', { list: true }), f('color', 'Logo encendido (PNG color)', 'image', { list: true }),
    f('fg', 'Color de marca', 'color'), f('bg', 'Fondo al encender', 'color'), f('url', 'Enlace a caso', 'url'), f('sort', 'Orden', 'number'), f('active', 'Visible', 'bool', { list: true, default: 1 })] },
  faqs: { label: 'Preguntas frecuentes', module: 'cms', table: 'faqs', title: 'q', search: ['q', 'a'], order: 'sort', fields: [
    f('q', 'Pregunta', 'text', { required: true, list: true }), f('a', 'Respuesta', 'textarea', { required: true }), f('category', 'Categoría', 'select', { options: ['Estudio', 'Reservas', 'Producción', 'Logística', 'Pagos', 'Post venta', 'General'], list: true }), f('sort', 'Orden', 'number', { list: true }), f('active', 'Visible', 'bool', { list: true, default: 1 })] },
  posts: { label: 'Noticias', module: 'cms', table: 'posts', title: 'title', search: ['title', 'excerpt', 'body'], order: 'COALESCE(published_at, updated_at) DESC', fields: [
    f('title', 'Título', 'text', { required: true, list: true }), f('slug', 'Slug (URL)', 'text', { required: true }), f('excerpt', 'Bajada', 'textarea'), f('body', 'Contenido', 'textarea', { help: 'Párrafos separados por línea en blanco. 1 párrafo = 1 idea.' }),
    f('image', 'Imagen', 'image'), f('alt', 'Texto alternativo (alt)', 'text', { required: true }), f('author', 'Autor', 'text', { required: true, list: true }), f('author_role', 'Cargo del autor'), f('category', 'Categoría', 'text', { list: true }),
    f('status', 'Estado', 'select', { options: ['borrador', 'publicado'], list: true }), f('published_at', 'Fecha publicación', 'date', { list: true })] },
  media: { label: 'Medios', module: 'cms', table: 'media', title: 'filename', search: ['filename', 'alt'], order: 'id DESC', custom: 'media', fields: [
    f('path', 'Archivo', 'image', { readonly: true, list: true }), f('filename', 'Nombre', 'text', { readonly: true, list: true }), f('alt', 'Texto alternativo', 'text', { required: true, list: true }), f('size', 'Peso (bytes)', 'number', { readonly: true, list: true })] },
  subscribers: { label: 'Suscriptores', module: 'crm', table: 'subscribers', title: 'email', search: ['email'], order: 'id DESC', fields: [f('email', 'Correo', 'email', { required: true, list: true }), f('source', 'Origen', 'text', { list: true }), f('created_at', 'Fecha', 'datetime', { readonly: true, list: true })] },
  users: { label: 'Usuarios', module: 'users', table: 'users', title: 'name', search: ['name', 'email'], order: 'name', custom: 'user', fields: [
    f('name', 'Nombre', 'text', { required: true, list: true }), f('email', 'Correo (usuario)', 'email', { required: true, list: true }), f('role', 'Rol', 'select', { options: [['admin', 'Administración'], ['ventas', 'Ventas / CRM'], ['produccion', 'Producción'], ['editor', 'Contenido']], list: true }),
    f('password', 'Contraseña nueva', 'password', { help: 'Mínimo 12 caracteres. Déjalo vacío para no cambiarla.' }), f('active', 'Activo', 'bool', { list: true, default: 1 }), f('last_login', 'Último ingreso', 'datetime', { readonly: true, list: true })] }
};

export const CMS_TABLES = new Set(['pages', 'services', 'projects', 'brands', 'faqs', 'posts', 'media']);

/** Valida y normaliza el cuerpo de una petición según la entidad. */
export function cleanInput(def, body = {}, { partial = false } = {}) {
  const out = {}; const errors = {};
  for (const fd of def.fields) {
    if (fd.readonly || fd.type === 'password') continue;
    if (!(fd.name in body)) { if (!partial && fd.default !== undefined) out[fd.name] = fd.default; else if (!partial && fd.required) errors[fd.name] = 'Campo obligatorio'; continue; }
    let v = body[fd.name];
    if (v === '' || v === undefined) v = null;
    switch (fd.type) {
      case 'number': case 'money': case 'ref': v = v === null ? null : Number(v); if (v !== null && !Number.isFinite(v)) errors[fd.name] = 'Número inválido'; break;
      case 'bool': v = v === true || v === 1 || v === '1' || v === 'on' ? 1 : 0; break;
      case 'json': if (v !== null && typeof v !== 'string') v = JSON.stringify(v); if (v) { try { JSON.parse(v); } catch { errors[fd.name] = 'JSON inválido'; } } break;
      case 'email': if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[fd.name] = 'Correo inválido'; break;
      case 'url': if (v && !/^(https?:\/\/|\/)/.test(v)) errors[fd.name] = 'Debe comenzar con https:// o /'; break;
      case 'select': { const opts = (fd.options || []).map((o) => (Array.isArray(o) ? o[0] : o)); if (v !== null && !opts.includes(v)) errors[fd.name] = 'Opción inválida'; break; }
      default: if (typeof v === 'string') v = v.trim().slice(0, fd.max ? fd.max * 3 : 20000);
    }
    if (fd.required && (v === null || v === '')) errors[fd.name] = 'Campo obligatorio';
    out[fd.name] = v;
  }
  return { data: out, errors };
}

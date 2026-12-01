/** Carga inicial: contenido actual del sitio → CMS, catálogo, inventario y FAQs. Sólo rellena tablas vacías. */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { db, get, run, all, tx, DATA_DIR, setSetting, setting, nextNumber } from './db.mjs';
import { SITE, SERVICES, PORTFOLIO_PROJECTS, CLIENT_LOGOS, FAQ, VENUE_EQUIPMENT } from './site-data.mjs';
import { hashPassword } from './auth.mjs';

const count = (t) => get(`SELECT COUNT(*) c FROM ${t}`).c;
const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const PROJECT_INFO = {
  'mercado-libre': ['Mercado Libre', 'Producción virtual', 'Producción de marca con escenografía virtual sobre el muro LED curvo.'],
  raiza: ['Raiza', 'Videoclip', 'Videoclip musical con entornos en tiempo real.'],
  'zumbale-primo': ['Zumbale Primo', 'Videoclip', 'Videoclip con escenario virtual y estética de playa.'],
  'omoda-2024': ['OMODA', 'Lanzamiento', 'Lanzamiento automotriz sobre volumen LED.'],
  'great-place-to-work': ['Great Place to Work', 'Evento corporativo', 'Evento corporativo con identidad de marca en pantalla.'],
  'chevrolet-2023': ['Chevrolet', 'Comercial', 'Producción comercial automotriz.'],
  'myriam-hernandez': ['Myriam Hernández', 'Espectáculo', 'Producción musical en vivo con atmósferas LED.'],
  'fig-2024': ['FIG', 'Evento corporativo', 'Producción corporativa con muro LED y techo LED.'],
  'polima-wescoast': ['Polimá Westcoast', 'Videoclip', 'Videoclip urbano con escenarios virtuales.'],
  'al-piano-con-lucho': ['Al Piano con Lucho', 'Podcast / TV', 'Set de conversación y música con identidad visual propia.'],
  'global-66': ['Global66', 'Producción virtual', 'Contenido de marca en entorno virtual.'],
  'spot-vina': ['Festival de Viña', 'Spot', 'Spot audiovisual para Viña del Mar.']
};

const EXTRA_FAQ = [
  ['Reservas', '¿Con cuánta anticipación debo reservar el estudio?', 'Recomendamos 3 a 6 semanas para eventos y 2 a 4 semanas para grabaciones. Con fechas próximas, consúltanos por WhatsApp: revisamos disponibilidad en el momento.'],
  ['Reservas', '¿Puedo visitar el estudio antes de cotizar?', 'Sí. Agenda una visita técnica desde la página de contacto: eliges día y hora disponibles y te confirmamos por correo.'],
  ['Producción', '¿Cuánto demora el montaje?', 'Una grabación con escenario virtual se prepara en 1 jornada; un evento con escenografía, catering y mobiliario requiere normalmente 1 a 2 jornadas de montaje y 1 de desmontaje.'],
  ['Producción', '¿Ustedes crean los entornos 3D?', 'Sí. Nuestro equipo diseña y adapta entornos en Unreal Engine, o puede trabajar con los activos de tu agencia o productora.'],
  ['Producción', '¿Qué formatos de archivo debo entregar para las pantallas?', 'Video en H.264/ProRes a la resolución del muro, o proyectos de Unreal Engine. Te enviamos la ficha técnica al confirmar la reserva.'],
  ['Logística', '¿Hay estacionamiento y acceso de carga?', 'El Estudio 4 tiene acceso lateral de doble hoja para carga y descarga de equipos. Coordinamos estacionamiento con la administración de TVN según el evento.'],
  ['Pagos', '¿Cómo se paga y qué incluye la cotización?', 'La cotización detalla jornadas, tecnología, personal y extras con IVA. Se reserva con un anticipo y el saldo se paga antes del evento; emitimos factura electrónica.'],
  ['Post venta', '¿Qué pasa después de mi evento o grabación?', 'Te entregamos el material acordado, una encuesta breve de satisfacción y un canal de soporte post venta para copias, ajustes o facturación.']
];

const CATALOG = [
  ['EST-JOR', 'Arriendo Estudio 4 · jornada (10 h)', 'Estudio', 'jornada'],
  ['EST-MON', 'Jornada de montaje / desmontaje', 'Estudio', 'jornada'],
  ['LED-VOL', 'Volumen LED (muro curvo + techo) operado', 'Tecnología', 'jornada'],
  ['UE-ENV', 'Diseño de entorno Unreal Engine', 'Contenido', 'entorno'],
  ['TRK-CAM', 'Tracking de cámara adicional', 'Tecnología', 'cámara'],
  ['STAFF-PT', 'Productor técnico adicional', 'Personal', 'jornada'],
  ['CAT-BAS', 'Catering base por persona', 'Servicios', 'persona'],
  ['STR-STM', 'Streaming / transmisión en vivo', 'Servicios', 'evento'],
  ['WRK-ICV', 'Workshop / masterclass ICVFX', 'Formación', 'sesión']
];

export function seed() {
  tx(() => {
    if (!get("SELECT value FROM settings WHERE key='contact'")) {
      setSetting('contact', { phone: SITE.phone, phoneHref: SITE.phoneHref, whatsapp: SITE.whatsapp, whatsappNumber: '+56 9 8729 5932', email: SITE.email, address: SITE.address, hours: 'Lunes a viernes · 09:00 a 19:00' });
      setSetting('social', SITE.social);
      setSetting('visits', { days: [1, 2, 3, 4, 5], from: 10, to: 18, slotMinutes: 60, leadDays: 2, horizonDays: 45 });
      setSetting('quotes', { validityDays: 15, iva: 0.19, terms: 'Valores en pesos chilenos más IVA. Reserva con 50 % de anticipo; saldo hasta 5 días antes del evento. Cotización válida por 15 días.' });
      setSetting('pipeline', ['nuevo', 'contactado', 'visita', 'propuesta', 'negociacion', 'ganado', 'perdido']);
    }
    if (!count('services')) SERVICES.forEach((s, i) => run('INSERT INTO services(slug,label,text,image,alt,sort) VALUES(?,?,?,?,?,?)', s.id, s.label, s.text, s.image, s.alt, i));
    if (!count('projects')) PORTFOLIO_PROJECTS.forEach((p, i) => { const [client, cat, sum] = PROJECT_INFO[p.id] || [p.title, 'Producción', '']; run('INSERT INTO projects(slug,title,client,category,image,alt,summary,body,featured,sort) VALUES(?,?,?,?,?,?,?,?,?,?)', p.id, p.title, client, cat, p.image, `${p.title} · ${cat} producido por Madis Films en el Estudio 4 TVN`, sum, `${sum} Realizado en el estudio virtual de Madis Films (Estudio 4 TVN, Santiago).`, i < 4 ? 1 : 0, i); });
    if (!count('brands')) CLIENT_LOGOS.forEach((b, i) => run('INSERT INTO brands(slug,name,fg,bg,mono,color,sort) VALUES(?,?,?,?,?,?,?)', b.id, b.name, b.fg, b.bg, b.mono, b.color, i));
    if (!count('faqs')) { FAQ.forEach((f, i) => run('INSERT INTO faqs(q,a,category,sort) VALUES(?,?,?,?)', f.q, f.a, 'Estudio', i)); EXTRA_FAQ.forEach(([c, q, a], i) => run('INSERT INTO faqs(q,a,category,sort) VALUES(?,?,?,?)', q, a, c, 10 + i)); }
    if (!count('catalog')) CATALOG.forEach(([sku, name, cat, unit]) => run('INSERT INTO catalog(sku,name,category,unit,price,description) VALUES(?,?,?,?,0,?)', sku, name, cat, unit, 'Definir precio en Admin → Catálogo'));
    if (!count('inventory')) {
      const items = [
        ['LED-MURO', 'Muro LED curvo inmersivo 26,8 × 5,12 m (P2.5, 10 bit)', 'Pantallas LED', 1, 'Estudio 4 · escenario'],
        ['LED-TECHO', 'Techo LED 10,7 × 6,3 m (P7.0, 8 bit)', 'Pantallas LED', 1, 'Estudio 4 · parrilla'],
        ['SRV-RENDER', 'Servidores de render y control gráfico', 'Procesamiento', 1, 'Núcleo de procesamiento'],
        ['TRK-SYS', 'Sistema de tracking de cámara en tiempo real', 'Tracking', 1, 'Núcleo de procesamiento'],
        ['PROC-LED', 'Procesadores de video LED', 'Procesamiento', 1, 'Núcleo de procesamiento'],
        ['ESC-01', 'Escenario modular', 'Escenografía', 1, 'Bodega'],
        ['LNG-SOF', 'Sillones lounge', 'Mobiliario', 3, 'Lounge']
      ];
      items.forEach(([sku, name, cat, qty, loc]) => run('INSERT INTO inventory(sku,name,category,qty,location,status) VALUES(?,?,?,?,?,?)', sku, name, cat, qty, loc, 'operativo'));
    }
    if (!count('posts')) run(`INSERT INTO posts(slug,title,excerpt,body,image,alt,author,author_role,category,status,published_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
      'masterclass-virtual-production-icvfx-2024', 'Así fue la Masterclass de Virtual Production ICVFX 2024',
      'Profesionales, estudiantes y aficionados del audiovisual aprendieron producción virtual dentro del Estudio 4.',
      'La masterclass de Virtual Production ICVFX fue una instancia educativa donde la tecnología y la creatividad se unieron para crear una experiencia de aprendizaje dentro del estudio.\n\nLos asistentes recorrieron la cadena completa de producción virtual: cámara, tracking, Unreal Engine y volumen LED, con demostraciones en vivo frente al muro curvo.\n\nRevisa la galería completa en la sección Workshop.',
      '/assets/images/workshop/workshop-01.webp', 'Participantes de la Masterclass ICVFX 2024 frente al muro LED de Madis Films', 'Equipo Madis Films', 'Producción virtual', 'Formación', 'publicado', '2024-11-15');
    // Usuario administrador inicial desde .env
    if (!count('users') && process.env.MADIS_ADMIN_USER && (process.env.MADIS_ADMIN_PASSWORD || '').length >= 12) {
      const email = process.env.MADIS_ADMIN_USER.includes('@') ? process.env.MADIS_ADMIN_USER : `${process.env.MADIS_ADMIN_USER}@madisfilms.local`;
      run('INSERT INTO users(name,email,role,pass_hash) VALUES(?,?,?,?)', (process.env.MADIS_ADMIN_NAME || 'Administrador').trim(), email, 'admin', hashPassword(process.env.MADIS_ADMIN_PASSWORD));
    }
  });
  importLegacyQuotes();
}

/** Migra cotizaciones antiguas (data/cotizaciones.ndjson) al CRM, una sola vez. */
function importLegacyQuotes() {
  const file = path.join(DATA_DIR, 'cotizaciones.ndjson');
  if (!existsSync(file) || setting('legacyImported')) return;
  const lines = readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
  for (const line of lines) { try { createLeadFromWeb(JSON.parse(line), { legacy: true }); } catch { /* línea inválida */ } }
  setSetting('legacyImported', true);
}

/** Crea (o reutiliza) empresa + contacto y abre una oportunidad en el pipeline. */
export function createLeadFromWeb(q, { legacy = false } = {}) {
  return tx(() => {
    let companyId = null;
    if (q.company) { companyId = get('SELECT id FROM companies WHERE name=? COLLATE NOCASE', q.company)?.id ?? Number(run('INSERT INTO companies(name) VALUES(?)', q.company).lastInsertRowid); }
    let contact = q.email ? get('SELECT id FROM contacts WHERE email=?', q.email) : null;
    if (!contact) contact = { id: Number(run('INSERT INTO contacts(name,email,phone,company_id,source,visitor_id,consent) VALUES(?,?,?,?,?,?,1)', q.name, q.email || null, q.phone || null, companyId, legacy ? 'web (histórico)' : (q.source ? `web · ${q.source}` : 'web'), q.visitorId || null).lastInsertRowid) };
    else run('UPDATE contacts SET phone=COALESCE(?,phone), company_id=COALESCE(?,company_id), visitor_id=COALESCE(?,visitor_id) WHERE id=?', q.phone || null, companyId, q.visitorId || null, contact.id);
    const dealId = Number(run(`INSERT INTO deals(title,contact_id,company_id,stage,service,event_date,audience,budget,source,message,visitor_id,created_at,probability) VALUES(?,?,?,?,?,?,?,?,?,?,?,COALESCE(?,datetime('now')),10)`,
      `${q.projectType || 'Proyecto'} · ${q.company || q.name}`, contact.id, companyId, 'nuevo', q.projectType || null, q.eventDate || null, q.audience || null, q.budget || null, q.source || 'Formulario web', q.message || null, q.visitorId || null, q.receivedAt ? q.receivedAt.slice(0, 19).replace('T', ' ') : null).lastInsertRowid);
    run('INSERT INTO activities(deal_id,contact_id,type,body) VALUES(?,?,?,?)', dealId, contact.id, 'web', q.message || 'Solicitud desde el sitio web');
    return { dealId, contactId: contact.id };
  });
}

export function createTicketNumber() { return nextNumber('TK', 'tickets'); }
export { slugify };

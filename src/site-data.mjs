import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import dotenv from 'dotenv';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SRC_DIR, '..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });
const readJson = (file) => JSON.parse(readFileSync(path.join(SRC_DIR, 'data', file), 'utf8'));

const analyticsId = /^[Gg]-[A-Za-z0-9]{4,20}$/.test(process.env.GA_MEASUREMENT_ID || '')
  ? process.env.GA_MEASUREMENT_ID
  : '';

const tiktokUrl = /^https:\/\/(www\.)?tiktok\.com\/@[A-Za-z0-9._-]+\/?$/.test(process.env.MADIS_TIKTOK_URL || '')
  ? process.env.MADIS_TIKTOK_URL
  : 'https://www.tiktok.com/@madisfilmscl';

export const SITE = {
  name: 'Madis Films',
  origin: (process.env.SITE_ORIGIN || 'https://www.madisfilms.com').replace(/\/$/, ''),
  geo: { lat: -33.4329, lng: -70.6339 },
  founded: '2023',
  phone: '+56 9 3917 6679',
  phoneHref: 'tel:+56939176679',
  whatsapp: 'https://wa.me/56987295932?text=Hola%20Madis%20Films%2C%20quiero%20cotizar%20un%20proyecto.',
  email: 'contacto@madis.cl',
  address: 'Estudio N.º 4 de TVN, Av. Bellavista 099, Providencia, Santiago, Chile',
  description: 'Estudio virtual y venue inmersivo en Santiago: diseño escenográfico, muro LED curvo, tracking y Unreal Engine en tiempo real.',
  analyticsId,
  social: {
    instagram: 'https://www.instagram.com/madisfilmschile/',
    youtube: 'https://www.youtube.com/@MadisfilmsCL',
    linkedin: 'https://www.linkedin.com/company/madisfilms',
    tiktok: tiktokUrl,
    tiktokIsSearch: tiktokUrl.includes('/search?'),
    facebook: 'https://www.facebook.com/100093099354271/'
  }
};

export const ASSETS = {
  logo: '/assets/images/logo-madis-films.svg',
  logoDark: '/assets/images/logo-madis-films-dark.svg',
  studioAerial: '/assets/images/estudio/estudio-vista-aerea-muro-led-1920.webp',
  hero: '/assets/videos/hero/hero-poster.webp',
  heroLqip: '/assets/videos/hero/hero-lqip.webp',
  technology: '/assets/images/madis-led-tracking.webp',
  experiences: '/assets/images/madis-experiences.webp',
  studioPlan: '/assets/images/estudioplano.avif',
  video: '/assets/videos/madis-portfolio-loop.mp4',
  workshopHero: '/assets/images/workshop/workshop-01.webp',
  favicon: '/assets/icons/favicon.svg',
  bootstrap: '/assets/vendor/bootstrap.min.css',
  bootstrapJs: '/assets/vendor/bootstrap.bundle.min.js',
  plan: '/assets/plano/planta-estudio4.svg',
  model: '/assets/plano/estudio4.glb'
};

/** Versiones del video hero disponibles en disco (ver tools/encode-hero.mjs). */
export function heroVideoSources() {
  const dir = path.join(ROOT_DIR, 'public/assets/videos/hero');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((file) => file.match(/^hero-(?:(\d+)x)?(\d+)\.(av1|h264)\.mp4$/))
    .filter(Boolean)
    .map(([file, width, height, codec]) => ({ src: `/assets/videos/hero/${file}`, width: width ? Number(width) : null, height: Number(height), codec, bytes: statSync(path.join(dir, file)).size }))
    .sort((a, b) => a.height - b.height || (a.codec === 'av1' ? -1 : 1));
}

export const DOWNLOADS = [
  { id: 'planta-pdf', label: 'Planta del estudio', format: 'PDF · A3', href: '/descargas/madis-films-planta-estudio4.pdf', icon: 'pdf' },
  { id: 'sketchup', label: 'Modelo 3D SketchUp', format: 'COLLADA .dae', href: '/descargas/madis-films-estudio4-sketchup.dae', icon: 'cube' },
  { id: 'pack-3d', label: 'Paquete 3D', format: 'ZIP · DAE · OBJ · GLB', href: '/descargas/madis-films-estudio4-3d.zip', icon: 'zip' },
  { id: 'fotos', label: 'Fotos del estudio', format: 'ZIP · 33 JPG', href: '/descargas/madis-films-fotos-estudio.zip', icon: 'photo' }
];

export const PLAN = readJson('plan-meta.json');

export const FAQ = [
  { q: '¿Dónde está el estudio de Madis Films?', a: 'En el Estudio N.º 4 de TVN, Av. Bellavista 099, Providencia, Santiago de Chile. Es un recinto insonorizado y climatizado de cerca de 800 m².' },
  { q: '¿Qué es la producción virtual con muro LED?', a: 'Es grabar frente a un muro LED curvo que muestra entornos de Unreal Engine en tiempo real. Con tracking de cámara, el fondo cambia de perspectiva con el movimiento y la imagen final queda en cámara, sin croma.' },
  { q: '¿Cuántas personas caben en el estudio?', a: 'Referencialmente 600 personas en formato fiesta, 500 en auditorio, 360 en cena y 300 en lounge. El aforo final se valida según montaje.' },
  { q: '¿Qué incluye el arriendo?', a: 'Muro LED curvo, techo LED, servidores de control gráfico, tracking y un equipo base: productor general, productor técnico, técnico especialista y operador de pantallas LED / Unreal Engine.' },
  { q: '¿Atienden proyectos internacionales?', a: 'Sí. Recibimos producciones de Chile y del extranjero: comerciales, videoclips, series, eventos de marca y transmisiones. Escríbenos en español o inglés.' }
];

export const NAVIGATION = [
  { href: '/estudio-virtual/', label: 'Estudio' },
  { href: '/servicios/', label: 'Formatos' },
  { href: '/portafolio/', label: 'Portafolio' },
  { href: '/tecnologia/', label: 'Tecnología' },
  { href: '/experiencias/', label: 'Experiencias' },
  { href: '/noticias/', label: 'Noticias' },
  { href: '/nosotros/', label: 'Nosotros' },
  { href: '/ayuda/', label: 'Ayuda' }
];

export const SOCIALS = [
  { id: 'instagram', label: 'Instagram', href: SITE.social.instagram },
  { id: 'youtube', label: 'YouTube', href: SITE.social.youtube },
  { id: 'linkedin', label: 'LinkedIn', href: SITE.social.linkedin },
  { id: 'tiktok', label: SITE.social.tiktokIsSearch ? 'Buscar Madis Films en TikTok' : 'TikTok', href: SITE.social.tiktok },
  { id: 'facebook', label: 'Facebook', href: SITE.social.facebook }
];

export const SERVICES = [
  { id: 'corporativos', label: 'Eventos corporativos', index: '01', image: '/assets/images/estudio/estudio-evento-help-seguros-960.webp', alt: 'Evento corporativo Help Seguros frente al muro LED curvo del Estudio 4', text: 'Convierte una convención, cena, premiación o encuentro interno en una experiencia de marca inmersiva.' },
  { id: 'lanzamientos', label: 'Lanzamientos', index: '02', image: '/assets/images/estudio/estudio-lanzamiento-subaru-960.webp', alt: 'Lanzamiento del Subaru Forester con muro LED y techo LED en Madis Films', text: 'Presenta productos, autos o campañas en entornos digitales creados a la medida de tu relato.' },
  { id: 'podcast', label: 'Podcast', index: '03', image: '/assets/images/portfolio/al-piano-con-lucho.webp', alt: 'Set audiovisual de Al Piano con Lucho en Madis Films', text: 'Un set controlado, insonorizado y con identidad visual propia para conversaciones que merecen verse y escucharse bien.' },
  { id: 'espectaculos', label: 'Espectáculos y bandas', index: '04', image: '/assets/images/portfolio/myriam-hernandez.webp', alt: 'Myriam Hernández en una producción musical de Madis Films', text: 'Crea una atmósfera en vivo que cambia con la música, escala con la audiencia y permanece en la memoria.' },
  { id: 'virtual', label: 'Producción virtual', index: '05', image: '/assets/images/workshop/workshop-03.webp', alt: 'Demostración de tecnología LED en la página oficial del Workshop ICVFX', text: 'Cámara, tracking, Unreal Engine y LED volume integrados para capturar la imagen final directamente en cámara.' },
  { id: 'otro', label: 'Otro', index: '06', image: '/assets/images/portfolio/spot-vina.webp', alt: 'Producción audiovisual del caso Spot Viña en Madis Films', text: '¿Tienes una idea distinta? Cuéntanos qué necesitas y diseñaremos una propuesta a la medida.' },
  { id: 'workshop', label: 'Workshop / formación', index: '07', image: '/assets/images/workshop/workshop-01.webp', alt: 'Participantes del Workshop Virtual Production ICVFX de Madis Films', text: 'Experiencias formativas sobre producción virtual y creación de contenido en tiempo real.' }
];

export const EXPERIENCE_CARDS = [
  { index: '01', title: 'Un mundo que cambia', format: 'Producción virtual', image: '/assets/images/portfolio/polima-wescoast.webp', alt: 'Escenario inmersivo de Polimá y Wescoast publicado en el portafolio de Madis Films', text: 'De un paisaje a una cabina: el escenario evoluciona junto al relato y la cámara.' },
  { index: '02', title: 'Una marca envolvente', format: 'Lanzamientos', image: '/assets/images/portfolio/omoda-2024.webp', alt: 'Experiencia de lanzamiento OMODA 2024 en pantalla LED', text: 'Identidad, movimiento y producto se integran en una escena creada para la audiencia.' },
  { index: '03', title: 'Una historia para conversar', format: 'Podcast', image: '/assets/images/portfolio/al-piano-con-lucho.webp', alt: 'Conversación de Al Piano con Lucho en una producción de Madis Films', text: 'Un set controlado y una atmósfera visual propia para contenidos y conversaciones.' },
  { index: '04', title: 'Un escenario en movimiento', format: 'Espectáculos y bandas', image: '/assets/images/portfolio/myriam-hernandez.webp', alt: 'Presentación musical de Myriam Hernández en producción Madis Films', text: 'Una atmósfera en vivo que cambia con la música y escala con la audiencia.' }
];

export const VALUE_CARDS = [
  { index: '01', title: 'Innovación visual', image: '/assets/images/portfolio/omoda-2024.webp', alt: 'Escenario audiovisual dinámico en el caso OMODA 2024', text: 'Cada desafío es una oportunidad para estrenar una nueva forma de mirar.' },
  { index: '02', title: 'Transformación', image: '/assets/images/portfolio/global-66.webp', alt: 'Producción virtual y entorno de marca Global 66', text: 'Un espacio negro se enciende y se convierte en otra realidad.' },
  { index: '03', title: 'Precisión técnica', image: '/assets/images/portfolio/fig-2024.webp', alt: 'Montaje técnico LED del proyecto FIG 2024', text: 'Datos visibles, equipos preparados y producción sin improvisación.' },
  { index: '04', title: 'Flexibilidad', image: '/assets/images/portfolio/spot-vina.webp', alt: 'Escenario de espectáculo para Spot Viña', text: 'Un estudio, muchos formatos y una solución a tu medida.' }
];

export const PORTFOLIO_PROJECTS = [
  { id: 'mercado-libre', title: 'Mercado Libre', image: '/assets/images/portfolio/mercado-libre.webp' },
  { id: 'raiza', title: 'Raiza', image: '/assets/images/portfolio/raiza.webp' },
  { id: 'zumbale-primo', title: 'Zumbale Primo', image: '/assets/images/portfolio/zumbale-primo.webp' },
  { id: 'omoda-2024', title: 'OMODA 2024', image: '/assets/images/portfolio/omoda-2024.webp' },
  { id: 'great-place-to-work', title: 'Great Place to Work', image: '/assets/images/portfolio/great-place-to-work.webp' },
  { id: 'chevrolet-2023', title: 'Chevrolet 2023', image: '/assets/images/portfolio/chevrolet-2023.webp' },
  { id: 'myriam-hernandez', title: 'Myriam Hernández', image: '/assets/images/portfolio/myriam-hernandez.webp' },
  { id: 'fig-2024', title: 'FIG 2024', image: '/assets/images/portfolio/fig-2024.webp' },
  { id: 'polima-wescoast', title: 'Polimá · Wescoast', image: '/assets/images/portfolio/polima-wescoast.webp' },
  { id: 'al-piano-con-lucho', title: 'Al Piano con Lucho', image: '/assets/images/portfolio/al-piano-con-lucho.webp' },
  { id: 'global-66', title: 'Global 66', image: '/assets/images/portfolio/global-66.webp' },
  { id: 'spot-vina', title: 'Spot Viña', image: '/assets/images/portfolio/spot-vina.webp' }
];

export const CLIENT_LOGOS = readJson('brands.json').map((brand) => ({
  id: brand.file, name: brand.name, fg: brand.fg, bg: brand.bg || '',
  mono: `/assets/images/clients/mono/${brand.file}.png`,
  color: `/assets/images/clients/color/${brand.file}.png`
}));



export const WORKSHOP_GALLERY = [
  { id: '01', image: '/assets/images/workshop/workshop-01.webp', alt: 'Participantes durante el Workshop de Virtual Production ICVFX de Madis Films, 2024' },
  { id: '02', image: '/assets/images/workshop/workshop-02.webp', alt: 'Asistentes y equipo técnico en una actividad de producción virtual, 2024' },
  { id: '03', image: '/assets/images/workshop/workshop-03.webp', alt: 'Demostración de tecnologías LED durante el Workshop ICVFX' },
  { id: '04', image: '/assets/images/workshop/workshop-04.webp', alt: 'Exhibición de un producto en la galería oficial del Workshop ICVFX 2024' },
  { id: '05', image: '/assets/images/workshop/workshop-05.webp', alt: 'Actividad formativa de producción virtual en el estudio' },
  { id: '06', image: '/assets/images/workshop/workshop-06.webp', alt: 'Equipo del Workshop trabajando en un entorno LED inmersivo' },
  { id: '07', image: '/assets/images/workshop/workshop-07.webp', alt: 'Toma de backstage del Workshop de Virtual Production ICVFX' },
  { id: '08', image: '/assets/images/workshop/workshop-08.webp', alt: 'Backstage y marca colaboradora visibles en la galería oficial del Workshop ICVFX' },
  { id: '09', image: '/assets/images/workshop/workshop-09.webp', alt: 'Sesión práctica del Workshop en Estudio 4' },
  { id: '10', image: '/assets/images/workshop/workshop-10.webp', alt: 'Espacio de exhibición de productos publicado en la galería oficial del Workshop 2024' },
  { id: '11', image: '/assets/images/workshop/workshop-11.webp', alt: 'Participantes y producción en el evento formativo ICVFX' },
  { id: '12', image: '/assets/images/workshop/workshop-12.webp', alt: 'Ambiente del Workshop de producción virtual de Madis Films' },
  { id: '13', image: '/assets/images/workshop/workshop-backstage.webp', alt: 'Backstage del Workshop de Virtual Production ICVFX publicado por Madis Films' }
];

export const STATS = [
  { value: '770', unit: 'm²', label: 'área operativa' },
  { value: '172', unit: 'm²', label: 'muro LED curvo' },
  { value: '90', unit: 'm²', label: 'techo LED' },
  { value: '5.8', unit: 'UE', label: 'Unreal Engine' }
];

export const CAPACITIES = [
  { format: 'Fiesta', guests: '600', note: 'personas', image: '/assets/images/estudio/estudio-lounge-rojo-960.webp', alt: 'Montaje de fiesta y lounge con iluminación roja en el Estudio 4' },
  { format: 'Auditorio', guests: '500', note: 'personas', image: '/assets/images/estudio/estudio-evento-help-seguros-960.webp', alt: 'Auditorio frente al muro LED curvo durante un evento corporativo' },
  { format: 'Cena', guests: '360', note: 'personas', image: '/assets/images/estudio/estudio-cena-subaru-960.webp', alt: 'Cena de lanzamiento para 360 invitados en Madis Films' },
  { format: 'Lounge', guests: '300', note: 'personas', image: '/assets/images/estudio/estudio-vista-aerea-muro-led-960.webp', alt: 'Vista aérea del estudio con pasarela, mesas y muro LED' }
];

export const VENUE_EQUIPMENT = [
  'Muro LED curvo inmersivo: 172 m² · P2.5 · 10 bit',
  'Techo LED: 90 m² · P7.0 · 8 bit',
  'Servidores de control gráfico',
  'Sistema de tracking en tiempo real / LED Volume',
  'Pantalla LED y escenario',
  'Espacio multipropósito y entrada'
];

export const INCLUDED_TEAM = [
  'Productor general',
  'Productor técnico',
  'Técnico especialista',
  'Operador de pantallas LED · Unreal Engine 5.8'
];

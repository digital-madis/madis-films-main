import { ASSETS, EXPERIENCE_CARDS, SERVICES, SITE, VALUE_CARDS, VENUE_EQUIPMENT, heroVideoSources } from './site-data.mjs';
import { arrow } from './template.mjs';
import { renderHeroVideo } from './components/hero-video.mjs';
import { renderClientWall } from './components/client-wall.mjs';
import { renderStudioPlan, renderDownloads } from './components/studio-plan.mjs';
import { capacityCards, cardGrid, ctaBand, faqSchema, faqSection, pageHero, reel, sectionHead, statsBand, teamList } from './components/ui.mjs';
import { portfolioPage } from './pages/portfolio.mjs';
import { workshopPage } from './pages/workshop.mjs';
import { englishPage } from './pages/english.mjs';

const serviceItems = (items = SERVICES) => items.map((s) => ({ id: `formato-${s.id}`, image: s.image, alt: s.alt, index: s.index, title: s.label, text: s.text, href: `/contacto/?formato=${encodeURIComponent(s.label)}`, cta: 'Cotizar esta idea', track: s.label }));
const planScripts = '<script src="/assets/scripts/venue-map.js" defer></script>';

const heroVideoObject = () => {
  const src = heroVideoSources().find((s) => s.codec === 'h264');
  return src ? { '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Madis Films · Video portafolio', description: 'Producciones realizadas en el estudio virtual con muro LED de Madis Films, Estudio 4 TVN, Santiago de Chile.', thumbnailUrl: `${SITE.origin}${ASSETS.hero}`, contentUrl: `${SITE.origin}${src.src}`, uploadDate: '2024-01-15', duration: 'PT48.96S', inLanguage: 'es-CL' } : null;
};

const techFeature = () => `<section class="section-pad tech-feature" id="tecnologia" data-cursor-theme="dark">
  <div class="container-xxl"><div class="row g-5 align-items-center">
    <div class="col-12 col-lg-6"><div class="media-frame" data-parallax><img src="${ASSETS.technology}" alt="Cámara con tracking frente al muro LED de producción virtual" loading="lazy" decoding="async" width="1200" height="800"></div></div>
    <div class="col-12 col-lg-6">
      <p class="eyebrow" data-reveal>Tecnología que se ve</p>
      <h2 class="h-section" data-split>Lo que ve la cámara es <mark>la imagen final.</mark></h2>
      <p class="text-muted-mf" data-reveal>El tracking lee la posición de la cámara y Unreal Engine recalcula el escenario en tiempo real. Sin croma, con el resultado visible durante la producción.</p>
      <ul class="spec-list list-unstyled">${['Muro LED curvo · 26,8 × 5,12 m · P2.5 · 10 bit', 'Techo LED · 10,7 × 6,3 m · P7.0 · 8 bit', 'Tracking en tiempo real · LED Volume', 'Unreal Engine 5 · servidores de control gráfico'].map((t, i) => `<li data-reveal><span>${String(i + 1).padStart(2, '0')}</span>${t}</li>`).join('')}</ul>
      <a class="btn btn-mf btn-mf-ghost" href="/tecnologia/" data-magnetic>Explora la tecnología ${arrow}</a>
    </div>
  </div></div>
</section>`;

function buildCorePages() {
const home = {
  key: 'home', path: '/', image: ASSETS.hero, ogVideo: '/assets/videos/hero/hero-540.h264.mp4',
  title: 'Madis Films | Estudio de producción virtual y muro LED en Santiago, Chile',
  description: 'Estudio virtual con muro LED curvo, techo LED, tracking y Unreal Engine en el Estudio 4 de TVN, Santiago. Eventos, lanzamientos, comerciales y producción virtual para Chile y el mundo.',
  imageAlt: 'Video portafolio del estudio virtual Madis Films en Santiago de Chile',
  preload: `<link rel="preload" as="image" href="${ASSETS.hero}" fetchpriority="high">`,
  scripts: planScripts,
  get structuredData() { return [{ '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE.origin}/#website`, name: SITE.name, url: SITE.origin, inLanguage: ['es-CL', 'en'], publisher: { '@id': `${SITE.origin}/#organization` } }, heroVideoObject(), faqSchema()]; },
  get body() {
    return `${renderHeroVideo({
      eyebrow: 'Estudio virtual · Santiago de Chile',
      title: 'La innovación<br>nos <mark>mueve.</mark>',
      copy: 'Ideas sin límites de espacio ni montaje. El Estudio 4 de TVN se convierte en el escenario que tu proyecto necesita, en tiempo real.',
      actions: `<a class="btn btn-mf btn-mf-primary btn-lg" data-track="cta" data-track-label="hero-cotiza" href="/contacto/" data-magnetic>Cotiza tu evento ${arrow}</a><a class="btn btn-mf btn-mf-ghost btn-lg" href="#plano" data-magnetic>Explora el estudio ${arrow}</a>`
    })}
  <section id="propuesta" class="section-pad intro">
    <div class="container-xxl">
      <div class="row g-5 mb-5">
        <div class="col-12 col-lg-6"><p class="eyebrow" data-reveal>Creatividad · Diseño · Tecnología</p><h2 class="h-section" data-split>Una idea puede transformar <mark>todo.</mark></h2></div>
        <div class="col-12 col-lg-5 offset-lg-1"><p class="lead-mf" data-reveal>Madis Films convierte cualquier idea en una experiencia inmersiva. Integramos un estudio de 770 m² operativos, diseño escenográfico y tecnología LED en tiempo real para crear escenas que se viven, se recuerdan y se comparten.</p><a class="link-arrow" href="/nosotros/">Conoce cómo trabajamos ${arrow}</a></div>
      </div>
      ${statsBand()}
    </div>
  </section>
  <section id="formatos" class="section-pad formats"><div class="container-xxl">${sectionHead('Formatos', 'Una escena para <mark>cada idea.</mark>', 'Elige un formato y cotízalo directamente: el servicio queda preseleccionado en el formulario.')}${cardGrid(serviceItems(SERVICES.slice(0, 6)))}</div></section>
  ${reel()}
  ${renderClientWall()}
  ${techFeature()}
  ${renderStudioPlan()}
  <section class="section-pad capacity"><div class="container-xxl">${sectionHead('Estudio 4 · TVN', 'Un venue. <mark>Cuatro formas</mark> de vivirlo.', 'Aforo de referencia según configuración; confirma montaje y capacidad final al cotizar.')}${capacityCards()}</div></section>
  ${faqSection()}
  ${ctaBand('La innovación nos mueve.', 'Tu idea, el equipo Madis y un escenario que todavía no existe.')}`;
  }
};

const studio = {
  key: 'studio', path: '/estudio-virtual/', image: ASSETS.studioAerial, crumb: 'Estudio virtual', scripts: planScripts,
  title: 'Estudio 4 TVN · Arriendo de estudio virtual y venue en Santiago | Madis Films',
  description: 'Arrienda el Estudio 4 de TVN: 770 m² insonorizados y climatizados, muro LED curvo, techo LED, tracking y hasta 600 personas. Descarga la planta en PDF y el modelo 3D.',
  imageAlt: 'Planta cenital del Estudio 4 de TVN con ambientes numerados',
  structuredData: [{ '@context': 'https://schema.org', '@type': 'EventVenue', name: 'Estudio 4 de TVN · Madis Films', address: SITE.address, maximumAttendeeCapacity: 600, floorSize: { '@type': 'QuantitativeValue', value: 800, unitCode: 'MTK' }, amenityFeature: ['Insonorizado', 'Climatizado', 'Muro LED curvo', 'Techo LED', 'Tracking de cámara', 'Escenario', 'Catering', 'Lounge'].map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })), hasMap: `${SITE.origin}/descargas/madis-films-planta-estudio4.pdf` }, faqSchema()],
  get body() {
    return `${pageHero({ eyebrow: 'Estudio 4 · TVN · Providencia', title: '770 <mark>m²</mark> para tu próxima gran escena.', copy: 'Un espacio insonorizado, climatizado y multipropósito. La tecnología y el equipo técnico base ya están incluidos.', image: ASSETS.studioAerial, alt: 'Vista aérea del Estudio 4 de TVN con muro LED curvo, pasarela y mesas' })}
  <section class="section-pad pt-0"><div class="container-xxl">${statsBand()}</div></section>
  ${renderStudioPlan()}
  <section class="section-pad capacity"><div class="container-xxl">${sectionHead('Aforo por configuración', 'Tu formato encuentra <mark>su escala.</mark>', 'Capacidades referenciales. La producción valida plano, escenario, mobiliario y aforo definitivo para cada proyecto.')}${capacityCards()}</div></section>
  <section class="section-pad"><div class="container-xxl">${sectionHead('Tecnología incluida', 'Un volumen de <mark>posibilidades.</mark>')}<ul class="row g-3 list-unstyled">${VENUE_EQUIPMENT.map((t, i) => `<li class="col-12 col-md-6 col-xl-4"><div class="team-tile"><span>${String(i + 1).padStart(2, '0')}</span><h3>${t}</h3></div></li>`).join('')}</ul></div></section>
  <section class="section-pad"><div class="container-xxl">${sectionHead('Personal incluido', 'La operación también <mark>está en escena.</mark>')}${teamList()}</div></section>
  ${faqSection()}
  ${ctaBand('Conoce el Estudio 4.', 'Agenda una visita técnica, valida el formato y conversemos tu cotización.')}`;
  }
};

const technology = {
  key: 'technology', path: '/tecnologia/', image: ASSETS.technology, crumb: 'Tecnología',
  title: 'Muro LED, tracking y Unreal Engine · Producción virtual en Chile | Madis Films',
  description: 'Tecnología incluida en Madis Films: muro LED curvo P2.5/10 bit, techo LED P7/8 bit, servidores de control gráfico, tracking de cámara y Unreal Engine en tiempo real.',
  imageAlt: 'Cámara y sistemas de producción virtual con iluminación LED',
  structuredData: { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Producción virtual (ICVFX) con muro LED', provider: { '@id': `${SITE.origin}/#organization` }, areaServed: ['CL', 'Worldwide'] },
  body: `${pageHero({ eyebrow: 'Tecnología · LED Volume', title: 'El escenario se mueve <mark>con</mark> la cámara.', copy: 'Una cadena técnica integrada para hacer visible tu escena desde el primer encuadre.', image: ASSETS.technology, alt: 'Cámara y muro LED de producción virtual' })}
  <section class="section-pad"><div class="container-xxl">${sectionHead('Pantallas y sistemas', 'La escala también <mark>es un dato.</mark>', 'Tecnología incluida en el espacio y operada por un equipo que conoce la sala.')}
    <div class="row g-4">${[['Muro LED curvo inmersivo', '26,8 × 5,12', 'm', 'P2.5 · 10 bit'], ['Techo LED', '10,7 × 6,3', 'm', 'P7.0 · 8 bit'], ['Motor gráfico', 'UE', '5', 'Unreal Engine · servidores de render']].map(([t, v, u, s]) => `<div class="col-12 col-md-4"><div class="spec-tile" data-reveal><p>${t}</p><strong>${v} <em>${u}</em></strong><span>${s}</span></div></div>`).join('')}</div>
  </div></section>
  <section class="section-pad workflow-section"><div class="container-xxl">${sectionHead('Producción virtual', 'Cinco pasos. <mark>Una imagen final.</mark>', 'Cámara, tracking, render en tiempo real, pantallas y operación técnica trabajan como una sola cadena.')}
    <ol class="row g-3 list-unstyled workflow">${[['Cámara', 'Captura la escena'], ['Tracking', 'Ubica su movimiento'], ['Unreal', 'Actualiza el mundo'], ['LED Volume', 'Proyecta el escenario'], ['Imagen final', 'Se ve en cámara']].map(([b, s], i) => `<li class="col-12 col-sm-6 col-lg"><div class="workflow-step" data-reveal><span>0${i + 1}</span><b>${b}</b><small>${s}</small></div></li>`).join('')}</ol>
  </div></section>
  <section class="section-pad"><div class="container-xxl">${sectionHead('Personal incluido', 'La tecnología <mark>tiene operadores.</mark>')}${teamList()}</div></section>
  ${ctaBand('La idea llega. La escena aparece.')}`
};

const services = {
  key: 'services', path: '/servicios/', image: ASSETS.experiences, crumb: 'Formatos',
  title: 'Eventos corporativos, lanzamientos, podcast y producción virtual | Madis Films',
  description: 'Cotiza eventos corporativos, lanzamientos de producto, podcast, espectáculos, producción virtual o workshop en el venue LED de Madis Films, Santiago de Chile.',
  imageAlt: 'Escenario para eventos y contenidos inmersivos Madis Films',
  structuredData: { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Service', name: s.label, description: s.text, provider: { '@id': `${SITE.origin}/#organization` } } })) },
  body: `${pageHero({ eyebrow: 'Formatos Madis Films', title: 'Una idea. Muchas <mark>formas</mark> de vivirla.', copy: 'Elige el servicio que imaginas. Si no aparece, selecciona “Otro” y cuéntanos tu propuesta.' })}
  <section class="section-pad pt-0"><div class="container-xxl">${cardGrid(serviceItems())}</div></section>
  ${ctaBand('¿Tu formato no aparece?', 'Elige “Otro” en el cotizador y describe tu idea; revisamos cada propuesta a medida.')}`
};

const experiences = {
  key: 'experiences', path: '/experiencias/', image: ASSETS.experiences, crumb: 'Experiencias',
  title: 'Experiencias inmersivas de marca y eventos LED | Madis Films Chile',
  description: 'Diseñamos experiencias inmersivas para marcas, públicos y contenidos en el venue LED Madis Films, Estudio 4 de TVN en Santiago.',
  imageAlt: 'Evento de marca dentro de un espacio inmersivo LED',
  structuredData: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Experiencias Madis Films' },
  body: `${pageHero({ eyebrow: 'Experiencias', title: 'La audiencia no solo mira. <mark>Entra.</mark>', copy: 'Diseñamos momentos donde el contenido, el espacio y las personas se convierten en una misma escena.', image: '/assets/images/estudio/estudio-lanzamiento-subaru-1920.webp', alt: 'Audiencia en un evento inmersivo con escenario LED' })}
  <section class="section-pad"><div class="container-xxl"><div class="row g-5"><div class="col-12 col-lg-5"><p class="eyebrow">Propuesta de valor</p><h2 class="h-section" data-split>Impacto visual. <mark>Producción real.</mark></h2></div><div class="col-12 col-lg-6 offset-lg-1"><p class="lead-mf" data-reveal>No se trata de sumar pantallas: se trata de diseñar una experiencia completa. Cada proyecto combina concepto, espacio, tecnología y operación desde el inicio.</p></div></div></div></section>
  <section class="section-pad pt-0"><div class="container-xxl">${sectionHead('Posibilidades', 'Diseña el momento que <mark>quieres recordar.</mark>')}${cardGrid(EXPERIENCE_CARDS.map((e) => ({ image: e.image, alt: e.alt, index: e.index, kicker: e.format, title: e.title, text: e.text, href: `/contacto/?formato=${encodeURIComponent(e.format)}`, cta: 'Cotizar esta idea', track: e.format })), 'col-12 col-sm-6 col-xl-3')}</div></section>
  ${ctaBand('Imagina. Crea. Vive.')}`
};

const about = {
  key: 'about', path: '/nosotros/', image: ASSETS.hero, crumb: 'Nosotros',
  title: 'Nosotros · Creatividad, diseño y tecnología | Madis Films Chile',
  description: 'Conoce Madis Films: estudio virtual y equipo chileno que integra creatividad, diseño y tecnología para crear experiencias inmersivas.',
  structuredData: { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'Nosotros | Madis Films' },
  body: `${pageHero({ eyebrow: 'Nosotros · Chile', title: 'La magia necesita <mark>precisión.</mark>', copy: 'Somos un estudio virtual y venue de eventos. Hacemos que una idea se transforme en una experiencia visual, con oficio, diseño y tecnología.' })}
  <section class="section-pad pt-0"><div class="container-xxl"><div class="row g-5"><div class="col-12 col-lg-6"><p class="eyebrow">Propósito</p><h2 class="h-section" data-split>Transformar una idea en una experiencia que se vive, <mark>se recuerda y se comparte.</mark></h2></div><div class="col-12 col-lg-5 offset-lg-1"><p class="lead-mf"><b>Misión.</b> Crear eventos y contenidos en escenarios virtuales a medida, con tecnología LED en tiempo real y un equipo que acompaña cada proyecto.</p><p class="lead-mf"><b>Visión.</b> Ser un estudio de referencia en Chile y Latinoamérica para marcas, agencias, productoras y artistas.</p></div></div></div></section>
  <section class="section-pad"><div class="container-xxl">${sectionHead('Valores', 'La forma en que hacemos <mark>visible una idea.</mark>', 'Mágicos en el resultado; técnicos en el proceso; cercanos en cada conversación.')}${cardGrid(VALUE_CARDS.map((v) => ({ image: v.image, alt: v.alt, index: v.index, title: v.title, text: v.text })), 'col-12 col-sm-6 col-xl-3')}</div></section>
  ${renderClientWall({ title: 'Han confiado <mark>en nosotros.</mark>' })}
  ${ctaBand('Conversemos tu próxima transformación.')}`
};

const contact = {
  key: 'contact', path: '/contacto/', scripts: '<script src="/assets/scripts/visit.js" defer></script>', image: ASSETS.hero, crumb: 'Contacto',
  title: 'Cotiza tu evento o producción virtual | Madis Films Santiago',
  description: 'Cotiza eventos, lanzamientos, podcast, producción virtual u otro formato en Madis Films, Estudio 4 TVN, Providencia, Santiago de Chile. Respuesta del equipo comercial.',
  structuredData: { '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Cotiza con Madis Films' },
  body: `<section class="section-pad contact-section"><div class="container-xxl"><div class="row g-5">
    <div class="col-12 col-lg-5">
      <p class="eyebrow">Cotizaciones · Chile y el mundo</p><h1 class="h-display" data-split>Tu próximo mundo empieza <mark>aquí.</mark></h1>
      <p class="lead-mf">Cuéntanos formato, audiencia y objetivo. El equipo de Madis Films te orientará en el siguiente paso.</p>
      <ul class="list-unstyled contact-data"><li><a href="${SITE.whatsapp}" data-track="whatsapp" data-track-label="contacto" target="_blank" rel="noopener noreferrer">WhatsApp · +56 9 8729 5932</a></li><li><a href="${SITE.phoneHref}">Oficina · ${SITE.phone}</a></li><li><a href="mailto:${SITE.email}" data-track="email">${SITE.email}</a></li><li><address class="mb-0">${SITE.address}</address></li></ul>
      <div class="mt-4"><p class="eyebrow mb-3">Material para tu propuesta</p>${renderDownloads('download-grid-stack')}</div>
    </div>
    <div class="col-12 col-lg-7">
      <form class="quote-form" data-quote-form novalidate>
        <div class="form-status" role="status" aria-live="polite"></div>
        <div class="honeypot" aria-hidden="true"><label for="website">Sitio web</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="row g-3">
          <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="name" name="name" autocomplete="name" placeholder="Nombre" required aria-describedby="help-name error-name"><label for="name">Nombre *</label></div><small class="field-help" id="help-name">Como quieres que te llamemos.</small><small class="field-error" id="error-name" data-error-for="name"></small></div>
          <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="email" name="email" type="email" autocomplete="email" placeholder="Correo" required aria-describedby="help-email error-email"><label for="email">Correo *</label></div><small class="field-help" id="help-email">Te enviaremos una copia de la solicitud.</small><small class="field-error" id="error-email" data-error-for="email"></small></div>
          <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="company" name="company" autocomplete="organization" placeholder="Empresa" required aria-describedby="help-company error-company"><label for="company">Empresa o productora *</label></div><small class="field-help" id="help-company">Si es personal, escribe “Particular”.</small><small class="field-error" id="error-company" data-error-for="company"></small></div>
          <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="phone" name="phone" type="tel" autocomplete="tel" placeholder="Teléfono"><label for="phone">Teléfono / WhatsApp</label></div><small class="field-error" data-error-for="phone"></small></div>
          <div class="col-12 col-md-6"><div class="form-floating"><select class="form-select" id="projectType" name="projectType" required aria-describedby="help-projectType error-projectType"><option value="">Selecciona</option>${SERVICES.map((s) => `<option>${s.label}</option>`).join('')}</select><label for="projectType">Servicio *</label></div><small class="field-help" id="help-projectType">¿No calza? Elige “Otro” y descríbelo abajo.</small><small class="field-error" id="error-projectType" data-error-for="projectType"></small></div>
          <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="eventDate" name="eventDate" type="date" placeholder="Fecha" aria-describedby="help-eventDate"><label for="eventDate">Fecha estimada</label></div><small class="field-help" id="help-eventDate">Aproximada: nos ayuda a revisar disponibilidad.</small><small class="field-error" data-error-for="eventDate"></small></div>
          <div class="col-12 col-md-6"><div class="form-floating"><select class="form-select" id="audience" name="audience"><option value="">Por definir</option><option>Hasta 50</option><option>50–150</option><option>150–300</option><option>300–600</option><option>Solo grabación / sin público</option></select><label for="audience">Asistentes</label></div></div>
          <div class="col-12 col-md-6"><div class="form-floating"><select class="form-select" id="budget" name="budget" aria-describedby="help-budget"><option value="">Prefiero conversarlo</option><option>Hasta $5 MM</option><option>$5–15 MM</option><option>$15–30 MM</option><option>Sobre $30 MM</option></select><label for="budget">Rango de inversión (CLP)</label></div><small class="field-help" id="help-budget">Opcional. Nos permite proponer el formato adecuado.</small><small class="field-error" data-error-for="budget"></small></div>
          <div class="col-12"><div class="form-floating"><textarea class="form-control" id="message" name="message" placeholder="Proyecto" style="height:150px" required aria-describedby="help-message error-message"></textarea><label for="message">Háblanos de tu proyecto *</label></div><small class="field-help" id="help-message">Objetivo, audiencia, referencias y necesidades técnicas (mín. 20 caracteres).</small><small class="field-error" id="error-message" data-error-for="message"></small></div>
          <div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="consent" name="consent" required aria-describedby="error-consent"><label class="form-check-label" for="consent">Autorizo a Madis Films a contactarme para responder esta solicitud. *</label></div><small class="field-error" id="error-consent" data-error-for="consent"></small></div>
          <div class="col-12 d-flex flex-wrap gap-3 align-items-center"><button class="btn btn-mf btn-mf-primary btn-lg" type="submit" data-magnetic>Enviar solicitud ${arrow}</button><p class="small text-muted-mf mb-0">Ver <a href="/privacidad/">política de privacidad</a>.</p></div>
        </div>
      </form>
    </div>
  </div></div></section>
  <section class="section-pad visit-section" id="agendar" aria-labelledby="visit-title"><div class="container-xxl"><div class="row g-5">
    <div class="col-12 col-lg-5"><p class="eyebrow">Agenda una visita técnica</p><h2 id="visit-title" class="h-section" data-split>Conoce el estudio <mark>en persona.</mark></h2><p class="lead-mf">Elige día y hora: recorres el Estudio 4, ves el muro LED encendido y resolvemos tus dudas técnicas con un productor. Dura 60 minutos.</p><p class="text-muted-mf small">Disponibilidad en tiempo real según la agenda del estudio. Recibirás la confirmación por correo y puedes cambiarla respondiendo ese mensaje.</p></div>
    <div class="col-12 col-lg-7"><form class="quote-form visit-form" data-visit-form novalidate>
      <div class="form-status" role="status" aria-live="polite" tabindex="-1"></div>
      <fieldset><legend class="eyebrow mb-3">1 · Elige el día</legend><div class="visit-days" data-visit-days role="radiogroup" aria-label="Días disponibles"><p class="text-muted-mf small">Cargando disponibilidad…</p></div></fieldset>
      <fieldset class="mt-4"><legend class="eyebrow mb-3">2 · Elige la hora</legend><div class="visit-times" data-visit-times role="radiogroup" aria-label="Horarios disponibles"><p class="text-muted-mf small">Primero elige un día.</p></div><small class="field-error" data-error-for="time"></small></fieldset>
      <fieldset class="mt-4"><legend class="eyebrow mb-3">3 · Tus datos</legend><div class="row g-3">
        <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="v-name" name="name" autocomplete="name" placeholder="Nombre" required><label for="v-name">Nombre *</label></div><small class="field-error" data-error-for="name"></small></div>
        <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="v-email" name="email" type="email" autocomplete="email" placeholder="Correo" required><label for="v-email">Correo *</label></div><small class="field-error" data-error-for="email"></small></div>
        <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="v-company" name="company" autocomplete="organization" placeholder="Empresa"><label for="v-company">Empresa</label></div></div>
        <div class="col-12 col-md-6"><div class="form-floating"><input class="form-control" id="v-phone" name="phone" type="tel" autocomplete="tel" placeholder="Teléfono"><label for="v-phone">Teléfono</label></div></div>
        <div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="v-consent" name="consent" required><label class="form-check-label" for="v-consent">Autorizo a Madis Films a contactarme para coordinar la visita. *</label></div><small class="field-error" data-error-for="consent"></small></div>
        <div class="col-12"><button class="btn btn-mf btn-mf-primary btn-lg" type="submit" data-magnetic>Reservar visita ${arrow}</button></div>
      </div></fieldset>
    </form></div>
  </div></div></section>`
};

const privacy = {
  key: 'privacy', path: '/privacidad/', image: ASSETS.hero, noindex: true, crumb: 'Privacidad',
  title: 'Privacidad y cookies | Madis Films Chile',
  description: 'Cómo Madis Films trata los datos de cotizaciones y las cookies de experiencia y analítica.',
  body: `${pageHero({ eyebrow: 'Privacidad · Cookies · Chile', title: 'Datos para <mark>conversar mejor.</mark>', copy: 'Usamos tus datos de contacto para responder solicitudes y, solo si lo autorizas, cookies para mejorar la experiencia y entender qué contenido resulta útil.' })}
  <section class="section-pad pt-0"><div class="container-xxl"><div class="row g-5 legal">
    <div class="col-12 col-lg-4"><p class="eyebrow">Cotizaciones</p><p>El formulario recopila nombre, correo, empresa, teléfono opcional, formato, fecha, asistentes, rango de inversión y detalles del proyecto para evaluar y responder la cotización. Se almacenan en el servidor de Madis Films con acceso restringido.</p></div>
    <div class="col-12 col-lg-4"><p class="eyebrow">Cookies</p><ul><li><b>mf_consent</b> (necesaria, 180 días): guarda tu elección.</li><li><b>mf_vid</b> (analítica, 365 días): identificador anónimo aleatorio del navegador.</li><li><b>mf_sid</b> (analítica, sesión): agrupa las páginas de una visita.</li><li><b>mf_pref</b> (experiencia, 365 días): audio del video y recorrido.</li></ul><p>Con analítica activa registramos páginas vistas, secciones vistas y tiempo, profundidad de scroll, clics en botones, descargas, ambientes del plano, uso del video y origen de la visita (UTM / referente). No registramos el contenido del formulario en la analítica. Si envías una cotización con analítica activa, el equipo comercial puede ver el recorrido previo asociado a esa solicitud para preparar una mejor propuesta.</p>${SITE.analyticsId ? '<p>Google Analytics 4 se carga únicamente si aceptas la analítica.</p>' : ''}</div>
    <div class="col-12 col-lg-4"><p class="eyebrow">Tus derechos</p><p>Puedes cambiar tu elección en cualquier momento desde “Preferencias de cookies” al pie del sitio, y solicitar acceso, rectificación o eliminación de tus datos (Ley N.º 19.628 y Ley N.º 21.719) escribiendo a <a href="mailto:${SITE.email}">${SITE.email}</a>.</p><button class="btn btn-mf btn-mf-ghost" type="button" data-cookie-settings>Preferencias de cookies</button></div>
  </div></div></section>`
};

  return [home, studio, technology, services, experiences, about, contact, privacy];
}

import { buildExtraPages, dynamicPage } from './pages/extra.mjs';
import { pageOverride } from './content.mjs';
const allPages = () => [...buildCorePages(), portfolioPage, workshopPage, englishPage, ...buildExtraPages()];
const STATIC = allPages();
export const PUBLIC_PATHS = STATIC.filter((p) => !p.dynamic).map((p) => p.path);
export const SITEMAP_PAGES = () => allPages().filter((p) => !p.noindex);
export const SEARCH_PAGES = () => allPages().filter((p) => !p.noindex && !p.dynamic);
/** Página por ruta con las sobrescrituras SEO del CMS (Admin → Páginas). */
export function getPage(pathname, query = {}) {
  const page = (pathname === '/buscar/' ? null : allPages().find((pg) => pg.path === pathname)) || dynamicPage(pathname, query);
  if (!page) return null;
  const o = pageOverride(pathname);
  if (o) { if (o.title) page.title = o.title; if (o.description) page.description = o.description; }
  return page;
}

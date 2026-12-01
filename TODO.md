# Entregables y estado

## Previamente entregado

- [x] **Auditoría experta de madis.cl.** Hallazgos de TI, diseño gráfico, UX/UI, contenido y SEO, más revisión de las 10 heurísticas de Jakob Nielsen en `docs/auditoria-heuristica-seo.md`.
- [x] **Sitio multipágina y documentación Windows.** Inicio, estudio virtual, tecnología, servicios, experiencias, nosotros, contacto y privacidad indexables según corresponda; carpetas documentadas, README y guía de VS Code/Windows 11.
- [x] **Cotizador con backend.** Validación cliente/servidor, formato `Otro`, consentimiento, honeypot, límite de solicitudes y persistencia local.

## Ampliación del 5 de octubre de 2026

- [x] **Admin protegido.** `/admin/` requiere Basic Auth mediante valores de `.env`, permite revisar/buscar/resumir/exportar solicitudes; la API no autorizada retorna `401` y las respuestas privadas usan `noindex` y `no-store`. El `.env` con credenciales de esta instancia se entrega separadamente del ZIP y queda excluido de Git.
- [x] **Hero audiovisual.** Video exacto provisto por Madis Films `https://video.wixstatic.com/video/b5f2ed_de46e2c91dab4453b54f6413bfe06ef4/720p/mp4/file.mp4` (59 segundos, optimizado a MP4 silencioso 960×540 de ~4,1 MB), poster del mismo recurso, control accesible de reproducción y titular “LA INNOVACIÓN NOS MUEVE.”
- [x] **Redes y WhatsApp.** Iconos/enlaces accesibles de Instagram `@madisfilmschile`, YouTube `@MadisfilmsCL`, LinkedIn `company/madisfilms`, TikTok `@madisfilmscl` y Facebook Madisfilms; iconos dispuestos después del botón de cotizar en navbar; botón flotante WhatsApp al `+56987295932`.
- [x] **Bloques de color y Bootstrap.** Secciones diferenciadas con naranja `#FF4B1A`, blanco `#FFFFFF` y negro; paleta minimalista con naranja solo en CTA y microdetalles; tarjetas Bootstrap fotográficas usan opacidad al hover/focus, sin relleno naranja. Títulos Bebas Neue, cuerpo Montserrat.
- [x] **Especificaciones del venue.** Estudio 4, TVN; espacio insonorizado/climatizado de 770 m²; muro LED curvo 172 m² P2.5 / 10 bit; techo LED 90 m² P7.0 / 8 bit; servidores de control, tracking/LED Volume, staff con Unreal Engine 5.8; aforo fiesta 600, auditorio 500, cena 360, lounge 300; pantalla, escenario, usos multipropósito y entrada.
- [x] **SEO técnico y enlaces internos.** Metadatos por página, canonical, Open Graph, Twitter Card, idioma `es-CL`, área Chile, favicon, JSON-LD, robots, sitemap y manifiesto de 11 rutas (9 páginas públicas indexables y 2 privadas/noindex). `/admin/` y `/api/` no se indexan; los links entre páginas, contacto y CTA se verificaron.
- [x] **GA4 preparado con consentimiento.** Código para vistas, secciones consultadas, scroll, selección de servicio, CTA, WhatsApp/redes y leads; Google Analytics no se carga antes del consentimiento y no recibe datos del formulario. La integración está inactiva en tanto no se proporcione el ID real.
- [x] **Seguridad y documentación.** `.gitignore` protege `.env`, datos locales y CSV; las credenciales no se incluyen en el ZIP/código versionado; README y guía Windows documentan ejecución, panel, privacidad y límites de almacenamiento.

## Pendiente de confirmación de Madis Films

- [ ] **ID real de GA4** (`G-XXXXXXXXXX`) para activar las métricas en lugar de la configuración preparada.

## Refinamiento visual solicitado el 5 de octubre de 2026

- [x] **Inspiración 555 Studios y naranja de acento.** Hero cinematográfico y estructura editorial inspirados en la referencia, sin copiar sus contenidos; superficies neutras y titulares más contenidos.
- [x] **Orden de portada.** Retirar las cifras/especificaciones de debajo del video del hero; mantener la explicación técnica en secciones posteriores y páginas internas.
- [x] **Escala tipográfica.** Reducir tamaño de H1/H2 y métricas en escritorio y móvil para mantener jerarquía sin titulares excesivos.
- [x] **Responsive y gutters.** Normalizar márgenes horizontales y comportamiento de navegación, formularios y bloques para que las páginas se lean dentro del viewport móvil sin quedar al borde.


## Ampliación solicitada — 6 de octubre de 2026

- [x] **Grilla universal.** Diagramar todas las páginas en una grilla Bootstrap de 12 columnas responsive para pantallas digitales; alinear títulos y bloques a gutters coherentes, corregir los títulos pegados al borde izquierdo señalados en Tecnología, Experiencias y Nosotros, y evitar overflow horizontal en móvil/tablet/escritorio.
- [x] **Tarjetas de formatos con fotografía.** Las tarjetas deben corresponder a la estructura Bootstrap `card` + `img.card-img-top` + `card-body`; usar una foto coherente y distintiva para cada servicio/caso. Hover/focus debe cambiar sólo la opacidad (sin hover naranja), preservar texto/acciones y funcionar con teclado/touch.
- [x] **Marcas cliente.** Incorporar todas las marcas que aparecen en la sección “Han confiado en nosotros” de la portada oficial de Madis Films, usando sus logos correctos, alt/nombres accesibles y enlaces a los casos cuando la fuente provea destino.
- [x] **Estudio interactivo.** En `/estudio-virtual/` colocar el plano cenital adjunto `estudioplano.avif`, permitir explorar áreas/características mediante marcadores numerados y mostrar una explicación asociada a cada número; la misma información debe ser accesible por teclado/touch y en pantallas pequeñas.
- [x] **Workshop.** Añadir un enlace “WORKSHOP” al menú y al footer que abra una página con la información real de `https://www.madisfilms.com/workshop`; distinguir claramente que la fuente describe la masterclass ICVFX de 2024 y no inventar una nueva fecha/inscripción.
- [x] **Portafolio.** Añadir un enlace “PORTAFOLIO” al menú y al footer que abra una página basada en `https://www.madisfilms.com/portafolio/`, con casos/marcas descritos por la fuente y fotografías relevantes.
- [x] **SEO y conectividad.** Añadir ambas rutas al HTML server-rendered, navegación, footer, `manus-routes.json` y `sitemap.xml`; incorporar metadatos por página, alt text útil, enlaces internos y estados activos para que cada nodo navegue o explique su función.
- [x] **Nielsen.** Mantener feedback de estado, correspondencia con el mundo real, control del usuario, consistencia, prevención de errores, reconocimiento, flexibilidad, diseño minimalista, recuperación de errores y ayuda; asegurar que los hotspots y tarjetas no dependan sólo del color/hover.

### Pendiente de resolver antes de editar las cifras del venue
La ficha previa indicaba 770 m² de área operativa / muro LED 172 m² / techo LED 90 m²; la página oficial Estudio vigente declara 800 m² y dimensiones de muro 26,8 × 5,12 m / techo 10,7 × 6,3 m, sin etiquetar esas superficies en m². Se mantiene la ficha existente hasta confirmar qué conjunto publicar.

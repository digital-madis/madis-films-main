# Plan de implementación — Madis Films

## Objetivo
Rediseñar y desarrollar el sitio público de **Madis Films** como estudio virtual y venue inmersivo de 770 m² en el Estudio N.º 4 de TVN. El producto reúne una auditoría del sitio actual, evaluación con las 10 heurísticas de Jakob Nielsen, una experiencia web multipágina de conversión y SEO técnico, y una guía para operar el proyecto en Windows 11 con Visual Studio Code.

## Enfoque de implementación

- **Frontend:** páginas HTML semánticas server-rendered con Bootstrap 5 local y sistema responsivo de 12 columnas; JavaScript progresivo para menú móvil, formulario inline de cotización, reproducción de video, hotspots del plano y analítica consentida.
- **Backend:** Node.js + Express. Sirve la web pública y recibe `POST /api/cotizaciones`; valida los campos requeridos, responde estados claros y deja preparada la sustitución por CRM, correo o base de datos. Las cotizaciones se guardan localmente en `data/cotizaciones.ndjson` (archivo excluido de Git) para que el flujo funcione en desarrollo; antes de producción se debe conectar a CRM, correo o base de datos con retención definida.
- **SEO:** cada ruta se entrega como HTML inicial con contenido y metadatos propios; posee title, meta description, canonical, Open Graph/Twitter Card, JSON-LD apropiado al contenido, H1/H2, URLs limpias, `sitemap.xml`, `robots.txt`, manifiesto de rutas, imágenes locales con alt y enlaces internos contextuales.
- **Páginas:** `/`, `/estudio-virtual/`, `/tecnologia/`, `/servicios/`, `/experiencias/`, `/nosotros/`, `/contacto/`, `/portafolio/`, `/workshop/` y `/privacidad/`. `/admin/` es privado y no indexable. Los detalles de formatos usan enlaces contextuales desde Servicios/Cotiza.
- **Activos:** se reutiliza el logotipo del brandbook, el plano aportado por el usuario, el video oficial del hero optimizado localmente, 21 logos de clientes, 12 fotos de casos y 13 fotos de Workshop descargadas de las páginas oficiales.

## Dirección de diseño aprobada

### Movimiento visual
**Editorial técnico-cinematográfico.** La interfaz toma el contraste de una sala negra que se enciende con una pantalla LED: superficies oscuras, títulos expresivos pero contenidos, fotografía auténtica y acentos controlados.

### Principios
1. **Tecnología visible:** cada bloque relevante incorpora una especificación, un paso de proceso o una señal de operación real.
2. **Conversión sin fricción:** el siguiente paso (visitar, conocer, cotizar) se mantiene inequívoco y contextual.
3. **Asombro con precisión:** grandes titulares y visuales inmersivos se equilibran con detalles técnicos legibles.
4. **Accesibilidad esencial:** contraste alto, foco visible, navegación por teclado, etiquetas de formulario y mensajes de estado.

### Color
El negro profundo crea un espacio escénico; el blanco sostiene legibilidad; **Naranja Madis `#FF4B1A`** se reserva a CTA, unidades breves y estados interactivos. Se evita en bloques extensos, hover de tarjetas y textos largos.

### Paradigma de layout
Composición **editorial asimétrica** alineada a una grilla Bootstrap de 12 columnas, con fotografías a sangre, gutters regulares y módulos técnicos. La navegación agrupa siete páginas internas y un CTA permanente, seguidos por los iconos de redes sociales.

### Elementos distintivos
- Hotspots numerados enlazados al panel de áreas del plano.
- Fotografías de clientes/casos en tarjetas, con cambio de opacidad.
- Titulares Bebas Neue y datos técnicos con énfasis naranja sólo en unidades cortas.

### Interacción y movimiento
Las transiciones son breves y respetan `prefers-reduced-motion`. Las tarjetas modifican sólo opacidad de imagen al hover/focus, el plano responde a teclado/touch y el formulario informa validación por campo y resultado. No se depende del color o la animación para comprender el contenido.

### Tipografía
- **Bebas Neue:** titulares, cifras, tabs, servicios y datos de alto impacto, en mayúsculas.
- **Montserrat:** cuerpo, navegación, formularios y notas técnicas.
- Titulares cortos, alineados a la izquierda; cuerpo en 16/24 equivalente, como indica el manual.

### Esencia y voz
> Madis Films transforma una idea en una experiencia inmersiva, integrando estudio, diseño y tecnología en tiempo real.

Personalidad: **mágica, técnica y cercana**.

Voz: segura, cercana y sorprendente. Ejemplos: “Imagina tu escenario. Lo hacemos visible en tiempo real.” / “Trae la idea; diseñamos cómo darle vida.”

### Logotipo
El logotipo oficial se usa como activo de marca extraído del brandbook. No se recrea con tipografías. La interfaz de respaldo emplea un tratamiento textual claramente marcado como temporal solo si el activo original no puede cargarse.

## Arquitectura del proyecto

```text
madisfilms/
├── docs/                         # Auditoría y documentación de instalación/arquitectura
├── public/                       # Recursos públicos, documentos SEO y manifiesto de rutas
│   ├── assets/
│   │   ├── images/               # Logo, plano, clientes, portfolio, workshop y posters
│   │   ├── videos/               # Clip oficial optimizado para el hero
│   │   ├── icons/                # Favicon SVG de marca
│   │   ├── vendor/               # Bootstrap servido localmente
│   │   ├── styles/main.css       # Grilla de 12 columnas y sistema visual responsive
│   │   └── scripts/              # Cotizador, panel, mapa y analítica consentida
│   ├── robots.txt                # Rastreo público; bloquea admin/API
│   ├── sitemap.xml               # URLs públicas indexables
│   └── manus-routes.json         # Nueve páginas indexables + privacidad + panel privado
├── src/
│   ├── components/               # Plano interactivo y franja de marcas
│   ├── pages/                    # Módulos de Portafolio y Workshop
│   ├── pages.mjs                 # Contenido, rutas públicas y SEO local
│   ├── site-data.mjs             # Configuración de marca, redes y venue
│   ├── template.mjs              # Navegación, meta tags y JSON-LD
│   └── admin.mjs                 # HTML del panel privado
├── data/.gitkeep                 # Reservar carpeta de cotizaciones privadas
├── server.mjs                    # Express, validación y admin autenticado
├── .env.example                  # Plantilla de configuración (sin secretos)
├── .gitignore                    # Excluye .env y datos personales
├── package-lock.json             # Árbol de dependencias reproducible
├── package.json                  # Scripts y dependencias del proyecto
├── README.md                     # Guía rápida, estructura y operación en Windows
├── TODO.md                       # Resultados comprometidos y su estado
└── plan.md                       # Decisiones aprobadas de implementación
```

## Restricciones y supuestos

- Las especificaciones actualizadas que indicó el usuario (techo LED 90 m²/P7.0/8 bit y capacidades fiesta 600, auditorio 500, cena 360 y lounge 300) se publican tal cual; antes de material promocional definitivo, verificar el aforo autorizado según configuración y seguridad.
- La URL canónica configurada es `https://www.madisfilms.com`, dominio público activo indicado por el brandbook y validado durante la auditoría. El preview interno no se utiliza como canonical.
- Las fotografías de Portafolio, Workshop y logos de marca se descargan de las páginas oficiales de Madis Films y se sirven localmente; verificar permisos de reproducción antes de publicar. El plano cenital es el archivo aportado directamente por el usuario.
- La API no envía correo por sí misma: se entrega validada y desacoplada para conectar un CRM, correo u otra plataforma sin modificar el formulario.


## Ampliación solicitada — 5 de octubre de 2026

### Experiencia y sistema visual
- La portada abre con el video de portafolio oficial que indicó el usuario (`https://video.wixstatic.com/video/b5f2ed_de46e2c91dab4453b54f6413bfe06ef4/720p/mp4/file.mp4`), optimizado localmente, silenciado, en loop, adaptativo y con poster generado desde el mismo clip. El H1 literal es **“LA INNOVACIÓN NOS MUEVE.”**
- La proporción inicial **45 % negro, 30 % naranja y 25 % blanco** queda sustituida por el refinamiento solicitado: composición minimalista inspirada en la estructura editorial y visual de 555 Studios, con fotografía/video protagonistas, negros, blancos y neutros, espacios generosos y naranja Madis reservado a acentos, CTA y estados de interacción.
- La sección “Una escena para cada idea” usa tarjetas Bootstrap con fotografías específicas por servicio; al hover/focus cambia la opacidad de la imagen/superposición, sin convertir la tarjeta en naranja.
- El header lleva enlaces accesibles con iconos SVG de Instagram, YouTube, LinkedIn, TikTok y Facebook; los iconos aparecen después del botón “Cotiza”. Instagram, YouTube, LinkedIn y TikTok usan los perfiles indicados por el usuario; se conserva Facebook.
- Botón WhatsApp flotante naranja con iconografía propia y enlace `https://wa.me/56987295932`.
- El footer presenta la propuesta de valor: “Convertimos cualquier idea en una experiencia inmersiva, sin límites de espacio ni montaje.”

### Contenido del venue
La página Estudio detalla Estudio 4 de TVN, 770 m², recinto insonorizado y climatizado; muro LED curvo 172 m² P2.5 / 10 bit; techo LED 90 m² P7.0 / 8 bit; servidores de control gráfico; tracking en tiempo real / LED Volume; productor general, productor técnico, técnico especialista y operador de pantallas LED Unreal Engine 5.8; capacidades: fiesta 600, auditorio 500, cena 360 y lounge 300; pantalla LED, escenario, espacio multipropósito y acceso/entrada.

### Formulario, administración y datos
- Ampliar catálogo de cotización con todos los formatos existentes y “Otro”, manteniendo validación cliente/servidor y preselección contextual.
- Incorporar `/admin/` con autenticación Basic, usuario y clave definidos en `.env` (`MADIS_ADMIN_USER`, `MADIS_ADMIN_PASSWORD`). El panel muestra cotizaciones del archivo local privado, búsqueda, resumen y exportación CSV; todas sus respuestas llevan `no-store`, `noindex` y `X-Robots-Tag`. `.env`, exportaciones/datos y secretos nunca ingresan al repositorio; solo `.env.example` se versiona. No hay credenciales por defecto.
- Google Analytics 4 se configura con `GA_MEASUREMENT_ID` en `.env`. No se inventa el Measurement ID: la integración queda inactiva hasta que Madis Films introduzca el identificador real. Con consentimiento analítico explícito, GA4 recibe vistas, secciones consultadas, scroll, formatos seleccionados, clics de cotización/WhatsApp/redes y leads efectivamente registrados.
- Antes de producción, el almacenamiento local requiere un host con disco persistente o una base de datos/CRM para mantener y respaldar cotizaciones.

### SEO y arquitectura actualizada
Añadir favicon de marca, OG image dimensions/alt, Twitter image alt y URL, zona `es_CL`, metadatos de autor/aplicación/referrer, JSON-LD `sameAs` con perfiles de marca, sitemap solo para páginas indexables y bloqueo de `/admin/` y `/api/` en robots. Añadir `admin.mjs`, `admin.js`, `analytics.js`, `.env.example` y Bootstrap alojado localmente. La página privada de privacidad no se indexa. El ID de GA4 permanece configurable y no se inventa; las redes sociales usan las URLs oficiales proporcionadas por el usuario.

### Refinamiento visual solicitado — 5 de octubre de 2026
- Referencia 555 Studios: priorizar un hero cinematográfico, navegación compacta, jerarquía editorial, superficies neutras y tecnología en su propia sección; adaptar su claridad visual sin copiar sus contenidos ni su marca.
- Retirar la banda de cifras técnicas inmediatamente posterior al video del hero. La tecnología se explica más adelante en las secciones dedicadas y en su página interna.
- Reducir escala tipográfica de H1/H2/estadísticas y gutters horizontales; asegurar que menús, formularios, tarjetas y títulos se ajusten a móviles/tablets sin empujar texto a los bordes ni generar scroll horizontal.
- Orden del navbar: navegación y botón “Cotiza tu evento”, después iconos sociales. Incorporar Instagram `madisfilmschile`, YouTube `@MadisfilmsCL`, LinkedIn `company/madisfilms`, TikTok `@madisfilmscl` y el Facebook existente.


## Nueva ampliación solicitada — 6 de octubre de 2026

### Dirección de implementación
- Mantener Node.js + Express y el HTML semántico server-rendered. Conservar Bootstrap 5 local y estructurar el contenido por su **rejilla de 12 columnas responsive**, usando `.container-fluid`, `.row` y columnas que colapsan en 1/2/3/4/6/12 según breakpoint; gutters horizontales constantes y títulos alineados al mismo sistema. Revisar 320/375/576/768/992/1200/1400 px y eliminar overflow horizontal.
- Añadir rutas públicas indexables `/portafolio/` y `/workshop/`, nav y footer enlazados. Sintetizar únicamente información comprobada de `madisfilms.com/portafolio` y `madisfilms.com/workshop`; el workshop descrito es la masterclass ICVFX de 2024, por lo que no inventar fechas futuras, cupos ni matrícula abierta.
- Incorporar todos los logos/marcas de la sección “Han confiado en nosotros” de la portada oficial con sus imágenes de marca, legibilidad, escala consistente y tratamiento monocromo/neutral; enlazar a casos cuando la fuente provea un destino.
- Usar la foto/plano `estudioplano.avif` suministrada como plano cenital de Estudio. Crear hotspots SVG/HTML numerados y accesibles (botón, foco visible, teclado, toque); cada número actualiza un panel de detalle equivalente y a la inversa, de modo que todo nodo tenga explicación y vínculo/uso claro.
- Rehacer tarjetas de formatos y casos con fotografía específica por servicio, estructura Bootstrap `card` / `card-img-top` / `card-body`, columnas fluidas y overlays discretos. Hover/focus sólo ajusta la opacidad de la foto/superposición —sin convertir la tarjeta a naranja— y no oculta contenido esencial.
- Mantener navegación clara, acceso visible a Cotiza, enlaces internos contextuales, alt text, foco/estados, mensajes de sistema, prevención de error y opción accesible para hotspots, en línea con las 10 heurísticas de Nielsen.

### Sistema visual para esta ampliación
- **Movimiento:** editorial cinematográfico contemporáneo, inspirada en la claridad espacial de 555 Studios, sin copiar su diseño/contenido.
- **Principios:** grilla de 12 columnas; autenticidad fotográfica; minimalismo negro/blanco con naranja `#FF4B1A` restringido a llamadas y pequeños acentos; consistencia de gutters y legibilidad táctil.
- **Composición:** filas Bootstrap responsivas con asimetría editorial en el ancho/posicionamiento de medios y textos. Titulares siempre alineados al gutter, nunca al borde de pantalla.
- **Elementos distintivos:** números del plano con panel vinculado; fotografía con hover de opacidad; franja de marcas clientas auténticas.
- **Movimiento:** transiciones cortas; respetar `prefers-reduced-motion`; no depender del hover y ofrecer interacción equivalente con foco/click.
- **Tipografía/voz:** conservar Bebas Neue para titulares y Montserrat para cuerpo; tono técnico, seguro y cercano. Reutilizar logotipo original.

### Contenido oficial y datos a verificar
- Página Estudio: sumar el plano aportado, mapa de hotspots, amenidades y datos publicados en la URL oficial enlazada por el usuario.
- La ficha anterior del usuario indicaba 770 m² / muro 172 m² / techo 90 m²; la URL oficial vigente declara 800 m² y dimensiones de muro 26,8 × 5,12 m / techo 10,7 × 6,3 m. No sustituir ni combinar silenciosamente las fuentes ni inferir áreas; se mantiene la serie ya implementada hasta que el usuario indique qué serie publicar.
- Actualizar `site-data.mjs`, `pages.mjs`, `template.mjs`, el menú/footer, CSS/JS, servidor Express, `manus-routes.json` y sitemap para que las nuevas páginas se entreguen con HTML inicial indexable y no haya nodos huérfanos.

### Estructura adicional
- `public/assets/images/clients/`: logos auténticos del strip oficial “Han confiado en nosotros”.
- `public/assets/images/portfolio/` y `public/assets/images/workshop/`: fotografías auténticas de casos y evento oficial, optimizadas localmente.
- `public/assets/images/estudioplano.avif`: plano original suministrado.
- `public/assets/scripts/venue-map.js`: interacción accesible de hotspots y panel de áreas del estudio.
- `src/components/`: mapa interactivo y strip de marcas; `src/pages/`: módulos propios de Portafolio y Workshop.

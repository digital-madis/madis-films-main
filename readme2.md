# Madis Films — sitio web 2026 (madisfilms.com)

Estudio virtual con muro LED en el Estudio 4 de TVN (Santiago, Chile). Sitio público **SSR con Bootstrap 5.3 (grilla de 12 columnas)** y un **backend completo** en Node.js + Express + SQLite: CMS, CRM, cotizaciones, agenda del estudio, inventario, post venta, tickets de soporte, analítica con consentimiento, usuarios y roles.

## Puesta en marcha (Windows 11)

```powershell
# Requiere Node.js 22.13 o superior (usa SQLite integrado, sin instalar nada más)
npm install
Copy-Item .env.example .env      # define MADIS_ADMIN_USER y MADIS_ADMIN_PASSWORD (12+ caracteres)
npm run dev                      # sitio: http://localhost:3000 · panel: http://localhost:3000/admin
```

Primer ingreso al panel: si `.env` trae usuario y clave, el administrador se crea solo; si no, abre `/admin` **desde el mismo servidor** y créalo en pantalla. Producción: `npm run start:win` (Windows) o `npm start` (Linux), siempre detrás de HTTPS.

## Sitio público

| Página | Ruta | Qué resuelve |
|---|---|---|
| Inicio | `/` | Video del portafolio en el hero (pausa + Audio), formatos, reel, marcas, tecnología, plano, FAQ |
| Estudio virtual | `/estudio-virtual/` | Plano con 11 ambientes numerados, vista 3D, descargas (PDF, SketchUp, fotos) |
| Formatos | `/servicios/` | Eventos, lanzamientos, podcast, espectáculos, producción virtual |
| Portafolio | `/portafolio/` y `/portafolio/<proyecto>/` | Ficha por proyecto: cliente, formato, video, galería, relacionados, siguiente |
| Tecnología · Experiencias · Nosotros | `/tecnologia/` … | Contenido editable desde el CMS |
| Noticias | `/noticias/` y `/noticias/<slug>/` | Autor y fecha visibles en cada nota |
| Contacto | `/contacto/` | Cotizador con ayudas por campo + **agenda de visita técnica** (día y hora reales) |
| Ayuda | `/ayuda/` | Buscador, atajos y preguntas frecuentes por categoría |
| Buscar | lupa en el menú o tecla `/` | Resultados en vivo, ayuda cuando no hay coincidencias |
| Soporte post venta | `/soporte/` | El cliente abre un ticket y sigue la conversación en su enlace privado |
| Encuesta | `/encuesta/<token>` | NPS 0–10 y satisfacción 1–5 tras la entrega |
| Cotización | `/cotizacion/<token>` | El cliente ve, imprime y **acepta** la cotización en línea |
| Legales | `/privacidad/`, `/terminos/` | Enlazados en el pie, junto a “Sitio actualizado el …” |
| English | `/en/` | Landing para clientes internacionales |

## Panel de gestión `/admin`

| Módulo | Funciones |
|---|---|
| Inicio | KPIs: leads 30 días, pipeline abierto, pronóstico ponderado, tasa de cierre, tickets, NPS, visitantes, mantenciones |
| CRM | Pipeline arrastrable (Nuevo → Contactado → Visita técnica → Propuesta → Negociación → Ganado/Perdido), oportunidades, contactos, empresas, actividades y tareas, **recorrido web del lead antes de cotizar** |
| Cotizaciones | Ítems desde el catálogo de precios, descuento, IVA 19 %, numeración COT-AAAA-0001, PDF/impresión, envío por correo, enlace público con aceptación (pasa la oportunidad a *Ganado*) |
| Producción | Agenda mensual del estudio (visitas, montajes, eventos, grabaciones) con aviso de choques; reservas |
| Inventario | Equipos por categoría, estado y ubicación; movimientos (salida, retorno, mantención, baja) que actualizan el stock |
| Post venta | Entregas al ganar una oportunidad, encuesta NPS; NPS ≤ 6 abre un ticket automático. Tickets con mensajes públicos y notas internas |
| CMS | Páginas y SEO (title/description), formatos, portafolio, marcas, preguntas frecuentes, noticias, biblioteca de medios (**texto alternativo obligatorio**), suscriptores |
| Analítica | Sólo visitantes que aceptaron cookies: páginas, secciones, clics, descargas, plano, marcas, video, búsquedas, fuentes, dispositivos, scroll |
| Ajustes | Contacto, redes, horarios de visita, condiciones de cotización, usuarios y roles, auditoría, **respaldo .db** |

Roles: **Administración** (todo), **Ventas / CRM**, **Producción** (agenda, inventario, post venta), **Contenido** (CMS y medios). Sesión con cookie HttpOnly + token CSRF, contraseñas con scrypt, registro de auditoría. Todo se exporta a CSV.

## Cómo responde al análisis heurístico (madis.cl como ejemplo)

| Hallazgo en el ejemplo | Solución en madisfilms.com |
|---|---|
| Imágenes sin texto alternativo | Campo `alt` obligatorio en el CMS y en la carga de medios |
| Sin ayuda ni preguntas frecuentes | `/ayuda/` en el menú, FAQ por categoría con datos estructurados |
| El usuario no sabe dónde está | Migas de pan en todas las páginas internas (también en JSON-LD) |
| Sin buscador | Buscador global con lupa, atajo `/`, resultados en vivo y ayuda sin resultados |
| Faltan legales | Privacidad/cookies y Términos en el pie; preferencias de cookies siempre accesibles |
| Noticias sin autor ni fecha | Autor y fecha en listado y detalle |
| Contenido sin fecha de actualización | “Sitio actualizado el …” en el pie, calculado desde el CMS |
| Enlaces de imagen sin contexto | Atributo `title` y texto descriptivo en tarjetas e imágenes enlazadas |
| Formularios con errores genéricos | Validación en vivo, mensajes por campo y textos de ayuda (`aria-describedby`); los datos no se pierden |
| No se puede agendar | Agenda de visitas con días y horas disponibles en tiempo real |
| Dominio y marca duplicados | Un solo dominio canónico: `www.madisfilms.com` |

## Diseño editable en Figma

`figma-import/` contiene **47 SVG editables**: las 19 páginas del sitio en desktop 1440 y mobile 390, más 9 pantallas del panel. Cada SVG conserva la jerarquía (Header, Section, Card, Button…), los textos como capas de texto (Bebas Neue + Montserrat, ambas disponibles en Figma), tarjetas como rectángulos con radio y las fotos del Drive como rellenos de imagen. En `figma-import/referencia/` hay una captura de cada página para comparar.

Importar: en Figma, arrastra los `.svg` al lienzo (o *Archivo → Importar*). Regenerar tras cambios: `npm run dev` y luego `npm run figma` (requiere Python + Playwright).

## Video del hero en 4K (con audio)

```powershell
winget install Gyan.FFmpeg      # una vez
npm run video:hero -- "C:\ruta\master.mp4" "C:\ruta\musica.wav"
```

Genera 4K/1080p/720p/392p en AV1 + H.264 con audio AAC. El servidor los detecta solo y cada visitante descarga sólo la versión que su pantalla necesita.
El montaje actual dura 48,96 segundos, usa solo música e inicia desde un pulso. Alterna aceleraciones y pausas sobre compases completos (72 fotogramas a 25 fps) y cierra con fundidos cruzados de imagen y música para un loop limpio, antes de la placa del master. El reproductor intenta iniciar con sonido; si el navegador bloquea el autoplay, inicia silenciado y permite activar la música con el botón Audio.

## Estructura

```text
server.mjs                 Express: arranque, SEO (sitemap/robots), estáticos, APIs, páginas
src/
  db.mjs                   SQLite (node:sqlite), migraciones, numeración
  seed.mjs                 Datos iniciales y alta de leads desde la web
  auth.mjs                 Sesiones, roles, CSRF, auditoría
  entities.mjs             Esquema de todos los módulos (CRUD genérico + validación)
  admin-api.mjs            /api/admin/* (CRM, cotizaciones, agenda, inventario, post venta, CMS, analítica, respaldo)
  public-api.mjs           /api/* (cotizar, visitas, buscar, newsletter, soporte, encuesta, aceptar cotización, track)
  content.mjs              Contenido del CMS para las páginas y el buscador
  mailer.mjs               Correos con marca (SMTP o bandeja local)
  template.mjs, pages.mjs, pages/, components/
public/
  admin/                   Panel (index.html, admin.css, app.js)
  assets/                  estilos, scripts, fuentes, imágenes, video, plano
  descargas/               PDF, SketchUp, 3D, fotos
tools/                     logos, plano, video, figma-export/
data/                      madis.db, outbox y respaldos (privado, fuera de Git)
```

## Notas

- `data/` y `public/uploads/` contienen datos personales y archivos subidos: respáldalos y limita el acceso.
- Los precios del catálogo parten en 0: complétalos en *Catálogo y precios* antes de cotizar.
- Los colores de marca de los logos son aproximaciones: valídalos con cada manual (`src/data/brands.json`).

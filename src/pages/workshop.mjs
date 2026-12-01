import { ASSETS, WORKSHOP_GALLERY } from '../site-data.mjs';
import { arrow } from '../template.mjs';
import { ctaBand, pageHero } from '../components/ui.mjs';

const gallery = () => `<div class="row g-3 g-lg-4 gallery">${WORKSHOP_GALLERY.map((p, i) => `<div class="${i % 5 === 0 ? 'col-12 col-md-8' : 'col-6 col-md-4'}" data-reveal><figure class="gallery-item"><img src="${p.image}" alt="${p.alt}" loading="lazy" decoding="async" width="900" height="600"><figcaption>${p.id} · Workshop ICVFX 2024</figcaption></figure></div>`).join('')}</div>`;

export const workshopPage = {
  key: 'workshop', path: '/workshop/', image: ASSETS.workshopHero, crumb: 'Workshop',
  title: 'Workshop de Virtual Production ICVFX 2024 | Madis Films',
  description: 'Revive la Masterclass de Virtual Production ICVFX 2024 de Madis Films: una instancia educativa para profesionales, estudiantes y aficionados del sector audiovisual en Chile.',
  imageAlt: 'Asistentes y equipo en el Workshop de Virtual Production ICVFX de Madis Films, 2024',
  structuredData: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Workshop ICVFX 2024 · Madis Films' },
  body: `${pageHero({ eyebrow: 'Formación · Producción virtual · 2024', title: 'Workshop de <mark>Virtual Production.</mark>', copy: 'Una masterclass que reunió a profesionales, estudiantes y aficionados del sector audiovisual para aprender y experimentar con ICVFX.', image: ASSETS.workshopHero, alt: 'Participantes del Workshop ICVFX 2024' })}
  <section class="section-pad"><div class="container-xxl"><div class="row g-5"><div class="col-12 col-lg-5"><p class="eyebrow">Masterclass ICVFX · 2024</p><h2 class="h-section" data-split>Aprender con la escena <mark>encendida.</mark></h2></div><div class="col-12 col-lg-6 offset-lg-1"><p class="lead-mf">La masterclass de Virtual Production ICVFX fue una instancia educativa donde la tecnología y la creatividad se unieron para crear una experiencia de aprendizaje dentro del estudio.</p><p class="text-muted-mf">Esta página documenta la edición 2024; no anuncia nuevas fechas ni cupos.</p><a class="link-arrow" href="/contacto/?formato=Workshop%20%2F%20formaci%C3%B3n">Consultar por formación ${arrow}</a></div></div></div></section>
  <section class="section-pad pt-0"><div class="container-xxl">${gallery()}</div></section>
  ${ctaBand('Hablemos de una experiencia <mark>a tu medida.</mark>', 'Formación para equipos, universidades y productoras.')}`
};

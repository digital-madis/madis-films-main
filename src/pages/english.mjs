import { ASSETS, SITE } from '../site-data.mjs';
import { arrow } from '../template.mjs';
import { renderHeroVideo } from '../components/hero-video.mjs';
import { renderClientWall } from '../components/client-wall.mjs';
import { renderDownloads } from '../components/studio-plan.mjs';
import { reel } from '../components/ui.mjs';

/** Landing en inglés para búsquedas internacionales (virtual production studio Chile / LED volume South America). */
export const englishPage = {
  key: 'en', lang: 'en', path: '/en/', image: ASSETS.hero, crumb: 'English',
  alternates: { 'es-CL': '/', es: '/', en: '/en/', 'x-default': '/' },
  title: 'Madis Films | Virtual Production Studio & LED Volume in Santiago, Chile',
  description: 'LED volume virtual production studio in Santiago, Chile: curved LED wall, LED ceiling, camera tracking and Unreal Engine. Commercials, music videos, events and brand launches for international productions.',
  imageAlt: 'Madis Films virtual production studio reel, Santiago de Chile',
  structuredData: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Madis Films · Virtual production studio in Chile', inLanguage: 'en', about: { '@id': `${SITE.origin}/#organization` } },
  get body() {
    return `${renderHeroVideo({ eyebrow: 'Virtual production studio · Santiago, Chile', title: 'Innovation<br><mark>moves us.</mark>', copy: 'A 770 m² sound-proofed LED volume inside TVN Studio 4. In-camera VFX, live events and brand experiences — for Chile and the world.', actions: `<a class="btn btn-mf btn-mf-primary btn-lg" href="/contacto/" data-track="cta" data-track-label="en-hero">Request a quote ${arrow}</a><a class="btn btn-mf btn-mf-ghost btn-lg" href="${SITE.whatsapp}" data-track="whatsapp" data-track-label="en" target="_blank" rel="noopener noreferrer">WhatsApp ${arrow}</a>` })}
    <section id="propuesta" class="section-pad"><div class="container-xxl"><div class="row g-5">
      <div class="col-12 col-lg-5"><p class="eyebrow">Why shoot in Chile</p><h2 class="h-section">Final pixels <mark>in camera.</mark></h2></div>
      <div class="col-12 col-lg-6 offset-lg-1"><ul class="spec-list list-unstyled"><li><span>01</span>Curved LED wall 26.8 × 5.12 m · P2.5 · 10-bit</li><li><span>02</span>LED ceiling 10.7 × 6.3 m · P7.0</li><li><span>03</span>Real-time camera tracking · Unreal Engine 5</li><li><span>04</span>Crew included: producer, technical producer, specialist and LED/Unreal operator</li><li><span>05</span>Capacity: 600 party · 500 theatre · 360 dinner · 300 lounge</li></ul><p class="text-muted-mf">Bilingual team, competitive production costs and southern-hemisphere seasons. We work with agencies and production companies from the Americas and Europe.</p></div>
    </div></div></section>
    ${reel()}
    ${renderClientWall({ title: 'Brands that <mark>trusted us.</mark>' })}
    <section class="section-pad"><div class="container-xxl"><p class="eyebrow mb-3">Technical downloads</p><h2 class="h-section mb-4">Floor plan, 3D model <mark>& photos.</mark></h2>${renderDownloads()}</div></section>`;
  }
};

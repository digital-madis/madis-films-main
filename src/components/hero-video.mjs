import { ASSETS, heroVideoSources } from '../site-data.mjs';
import { arrow } from '../template.mjs';

/**
 * Hero con video del portafolio: póster inmediato + LQIP, carga diferida del video,
 * selección adaptativa de calidad (hasta 4K) en el cliente, pausa y audio.
 */
export function renderHeroVideo({ eyebrow, title, copy, actions = '' }) {
  const sources = heroVideoSources();
  const fallback = sources.find((s) => s.codec === 'h264') || sources[0];
  const manifest = JSON.stringify(sources.map(({ src, width, height, codec }) => ({ src, width, height, codec }))).replace(/"/g, '&quot;');
  return `<section class="hero" aria-labelledby="home-title" data-cursor-theme="dark">
    <div class="hero-media" style="background-image:url(${ASSETS.heroLqip})">
      <img class="hero-poster" src="${ASSETS.hero}" alt="" width="960" height="392" fetchpriority="high" decoding="async">
      <video class="hero-video" data-hero-video data-sources="${manifest}" loop playsinline preload="none" poster="${ASSETS.hero}" aria-label="Video portafolio de Madis Films: producciones en el estudio virtual">
        ${fallback ? `<source data-src="${fallback.src}" type="video/mp4">` : ''}
      </video>
      <div class="hero-shade"></div>
    </div>
    <div class="container-xxl hero-inner">
      <div class="row">
        <div class="col-12">
          <p class="eyebrow hero-eyebrow" data-reveal>${eyebrow}</p>
          <h1 id="home-title" class="hero-title" data-split>${title}</h1>
          <p class="hero-copy" data-reveal>${copy}</p>
          <div class="hero-actions" data-reveal>${actions}</div>
        </div>
      </div>
    </div>
    <div class="hero-controls" role="group" aria-label="Controles del video">
      <button class="media-button js-button" type="button" data-video-toggle aria-pressed="false" aria-label="Pausar video" data-cursor="Pausa">
        <span class="media-icon icon-pause" aria-hidden="true"><i></i><i></i></span>
        <span class="js-button__text button__text" data-video-toggle-label>Pausa</span>
      </button>
      <button class="media-button js-button" type="button" data-audio-toggle aria-pressed="true" aria-label="Silenciar audio" data-cursor="Audio">
        <span class="media-icon icon-audio" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span class="js-button__text button__text">Audio</span>
      </button>
      <span class="hero-quality" data-video-quality aria-live="polite"></span>
    </div>
    <a class="hero-scroll" href="#propuesta" data-cursor="Scroll"><span>Scroll</span><i></i></a>
  </section>`;
}

import { PORTFOLIO_PROJECTS, SITE } from '../site-data.mjs';
import { cardGrid, ctaBand, pageHero, reel } from '../components/ui.mjs';

export const portfolioPage = {
  key: 'portfolio', path: '/portafolio/', image: PORTFOLIO_PROJECTS[0].image, crumb: 'Portafolio',
  title: 'Portafolio · Producciones con muro LED en Chile | Madis Films',
  description: 'Proyectos realizados en Madis Films: Mercado Libre, OMODA, Chevrolet, Myriam Hernández, Polimá/Wescoast y más producciones audiovisuales y eventos en el Estudio 4 TVN.',
  imageAlt: 'Proyecto Mercado Libre publicado en el portafolio oficial de Madis Films',
  structuredData: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Portafolio Madis Films', mainEntity: { '@type': 'ItemList', itemListElement: PORTFOLIO_PROJECTS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, image: `${SITE.origin}${p.image}` })) } },
  get body() {
    return `${pageHero({ eyebrow: 'Portafolio · Madis Films', title: 'Proyectos que <mark>se viven.</mark>', copy: 'Una selección de producciones: cada una convierte una idea en una escena que se puede experimentar, grabar y compartir.' })}
    ${reel()}
    <section class="section-pad pt-0"><div class="container-xxl">${cardGrid(PORTFOLIO_PROJECTS.map((p, i) => ({ id: `proyecto-${p.id}`, image: p.image, alt: p.alt || `Fotografía del proyecto ${p.title} en Madis Films`, index: String(i + 1).padStart(2, '0'), kicker: p.category || 'Proyecto', title: p.title, text: p.summary || 'Producción visual realizada en el estudio virtual de Madis Films.', href: `/portafolio/${p.id}/`, cta: 'Ver proyecto', track: p.id })))}</div></section>
    ${ctaBand('Imagina qué podríamos crear <mark>juntos.</mark>')}`;
  }
};

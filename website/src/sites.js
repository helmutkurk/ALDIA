// Regional editions — Codex, 2026-12-03.
import { createContext, createElement, useContext } from 'react';
import { colombiaSources, sources } from './content.js';

// Optional files are supplied independently — Codex, 2026-12-19.
const mexicoModule = import.meta.glob('./sources/mexico.js', { eager: true });
const mexicoSources = mexicoModule['./sources/mexico.js']?.mexicoSources ?? [];
const creditsModule = import.meta.glob('./regionalPhotos.js', { eager: true });
export const regionalPhotoCredits =
  creditsModule['./regionalPhotos.js']?.regionalPhotoCredits ?? {};

export const sites = {
  gt: {
    code: 'gt',
    country: 'Guatemala',
    city: 'Ciudad de Guatemala',
    owner: 'Isa',
    hero: './img/sites/gt/hero.webp',
    heroAlt: 'Vista de Ciudad de Guatemala.',
    illustration: false,
    photoCredit: '',
    currency: 'GTQ',
    draft: false,
    vocabulary: {
      bache: 'bache',
      banqueta: 'banqueta',
      tragante: 'tragante',
      lámpara: 'lámpara / poste de luz',
      plurals: { lámpara: 'lámparas / postes de luz' },
      grafiti: 'grafiti',
      rampa: 'rampa',
      colonia: 'colonia',
      government: { singular: 'municipalidad', plural: 'Municipalidades' },
      place: {
        withArticle: 'la colonia',
        ofArticle: 'de la colonia',
        toArticle: 'a la colonia',
        indefinite: 'una colonia',
      },
      zona: 'zona',
    },
    sources: [sources[1], sources[2]],
    metrics: [0, 1],
  },
  co: {
    // DRAFT: Helmut must confirm Bogotá before publication.
    code: 'co',
    country: 'Colombia',
    city: 'Bogotá',
    owner: 'Helmut',
    hero: './img/sites/co/hero.webp',
    heroAlt: 'Vista de Bogotá.',
    illustration: false,
    photoCredit: '',
    currency: 'COP',
    draft: true,
    vocabulary: {
      bache: 'hueco',
      banqueta: 'andén',
      tragante: 'sumidero',
      lámpara: 'poste de alumbrado / luminaria',
      plurals: {
        banqueta: 'andenes',
        lámpara: 'postes de alumbrado / luminarias',
      },
      grafiti: 'grafiti',
      rampa: 'rampa',
      colonia: 'barrio',
      government: { singular: 'alcaldía', plural: 'Alcaldías' },
      place: {
        withArticle: 'el barrio',
        ofArticle: 'del barrio',
        toArticle: 'al barrio',
        indefinite: 'un barrio',
      },
      zona: 'localidad',
    },
    sources: colombiaSources,
    metrics: [0, 1, 2],
  },
  mx: {
    code: 'mx',
    country: 'México',
    city: 'Ciudad de México', // DRAFT: Fernando/Helmut must confirm
    owner: 'Fernando',
    hero: './img/sites/mx/hero.webp',
    heroAlt: 'Vista de la ciudad en México.',
    illustration: false,
    photoCredit: '',
    currency: 'MXN',
    draft: true,
    vocabulary: {
      bache: 'bache',
      banqueta: 'banqueta',
      tragante: 'coladera',
      lámpara: 'luminaria / poste de luz',
      plurals: { lámpara: 'luminarias / postes de luz' },
      grafiti: 'grafiti',
      rampa: 'rampa',
      colonia: 'colonia',
      government: { singular: 'gobierno local', plural: 'Gobiernos locales' },
      place: {
        withArticle: 'la colonia',
        ofArticle: 'de la colonia',
        toArticle: 'a la colonia',
        indefinite: 'una colonia',
      },
      zona: 'alcaldía',
    },
    sources: mexicoSources,
    metrics: mexicoSources.flatMap((source, index) =>
      source.metric ? [index] : [],
    ),
  },
};

export function selectSite(
  search = window.location.search,
  buildSite = import.meta.env.VITE_SITE,
) {
  const preview = new URLSearchParams(search).get('sitio');
  return Object.hasOwn(sites, preview)
    ? sites[preview]
    : Object.hasOwn(sites, buildSite)
      ? sites[buildSite]
      : sites.gt;
}

const SiteContext = createContext(sites.gt);
export function SiteProvider({ site, children }) {
  return createElement(SiteContext.Provider, { value: site }, children);
}
export function useSite() {
  return useContext(SiteContext);
}

const regionalPhotos = import.meta.glob('/public/img/sites/*/hero.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
export function hasSitePhoto(site) {
  return `/public/img/sites/${site.code}/hero.webp` in regionalPhotos;
}

// Regional editions — Codex, 2026-12-03.
import { createContext, createElement, useContext } from 'react';
import { colombiaSources, sources } from './content.js';

export const sites = {
  gt: {
    code: 'gt',
    country: 'Guatemala',
    city: 'Ciudad de Guatemala',
    owner: 'Isa',
    hero: './img/k0-portada.webp',
    heroAlt:
      'Calle de Guatemala al atardecer, con casas de colores, baches y un volcán al fondo.',
    illustration: true,
    photoCredit: '',
    currency: 'GTQ',
    draft: false,
    vocabulary: { banqueta: 'banqueta', tragante: 'tragante' },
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
    vocabulary: { banqueta: 'andén', tragante: 'sumidero', colonia: 'barrio' },
    sources: colombiaSources,
    metrics: [0, 1, 2],
  },
  mx: {
    code: 'mx',
    country: 'México',
    city: '',
    owner: 'Fernando',
    hero: './img/sites/mx/hero.webp',
    heroAlt: 'Vista de la ciudad en México.',
    illustration: false,
    photoCredit: '',
    currency: 'MXN',
    draft: true,
    vocabulary: { banqueta: 'banqueta', tragante: 'coladera' },
    sources: [],
    metrics: [],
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
  return (
    site.code === 'gt' ||
    `/public/img/sites/${site.code}/hero.webp` in regionalPhotos
  );
}

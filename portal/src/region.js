/** City edition of the portal: names, map start, time zone, words and departments.
 * Chosen at build time with VITE_REGION ("co" or "gt"); Colombia is the default because the
 * first presentation is there. Everything that depends on the city lives here and in
 * `zones-<region>.data.json`; the rest of the code must not name a city or a country. */

const REGIONS = Object.freeze({
  co: {
    id: 'co',
    intl: 'es-CO',
    timeZone: 'America/Bogota',
    geocoderCountry: 'co',
    csvDelimiter: 'semicolon',
    // Start view and the area (with neighbours) where a linked map view is accepted.
    center: [4.648, -74.1],
    zoom: 12,
    area: { west: -74.5, south: 3.7, east: -73.9, north: 4.95 },
    // Bogotá D.C. entities. TO CONFIRM with the city before a real deployment.
    departments: [
      'UMV (malla vial)',
      'IDU (vías y andenes)',
      'UAESP (alumbrado y aseo)',
      'Acueducto de Bogotá (EAAB)',
      'Secretaría de Movilidad',
      'Alcaldía Local',
    ],
    departmentByCategory: {
      pothole: 'UMV (malla vial)',
      sidewalk: 'IDU (vías y andenes)',
      accessibility: 'IDU (vías y andenes)',
      street_light: 'UAESP (alumbrado y aseo)',
      open_drain: 'Acueducto de Bogotá (EAAB)',
      graffiti: 'UAESP (alumbrado y aseo)',
    },
    es: {
      city: 'Bogotá',
      country: 'Colombia',
      government: 'Alcaldía de ejemplo',
      governmentKind: 'Alcaldía',
      staffOnly: 'Solo para personal de la alcaldía.',
      timeName: 'hora de Colombia',
      zone: 'Localidad',
      allZones: 'Todas las localidades',
      drain: 'un sumidero sin tapa',
      categories: {
        accessibility: 'Accesibilidad (rampas, sardineles)',
        sidewalk: 'Andén en mal estado',
        pothole: 'Hueco en la vía',
        graffiti: 'Grafiti',
        open_drain: 'Sumidero sin tapa',
        street_light: 'Luminaria dañada',
      },
    },
    en: {
      city: 'Bogotá',
      country: 'Colombia',
      government: 'Example city government',
      governmentKind: 'City government',
      timeName: 'Colombia time',
      zone: 'District',
      allZones: 'All districts',
    },
  },
  gt: {
    id: 'gt',
    intl: 'es-GT',
    timeZone: 'America/Guatemala',
    geocoderCountry: 'gt',
    csvDelimiter: 'comma',
    center: [14.6349, -90.5069],
    zoom: 13,
    area: { west: -90.85, south: 14.35, east: -90.25, north: 14.95 },
    departments: [
      'Obras Públicas',
      'Alumbrado Público',
      'EMPAGUA (agua y drenajes)',
      'Limpieza y Ornato',
      'Movilidad y Accesibilidad',
    ],
    departmentByCategory: {
      pothole: 'Obras Públicas',
      sidewalk: 'Obras Públicas',
      accessibility: 'Movilidad y Accesibilidad',
      street_light: 'Alumbrado Público',
      open_drain: 'EMPAGUA (agua y drenajes)',
      graffiti: 'Limpieza y Ornato',
    },
    es: {
      city: 'Ciudad de Guatemala',
      country: 'Guatemala',
      government: 'Municipalidad de ejemplo',
      governmentKind: 'Municipalidad',
      staffOnly: 'Solo para personal municipal.',
      timeName: 'hora de Guatemala',
      zone: 'Zona',
      allZones: 'Todas las zonas',
      drain: 'un tragante abierto',
      categories: {
        accessibility: 'Accesibilidad (rampas, bordillos)',
        sidewalk: 'Banqueta en mal estado',
        pothole: 'Bache',
        graffiti: 'Grafiti',
        open_drain: 'Tragante abierto',
        street_light: 'Lámpara (poste de luz) dañada',
      },
    },
    en: {
      city: 'Guatemala City',
      country: 'Guatemala',
      government: 'Example municipality',
      governmentKind: 'Municipality',
      timeName: 'Guatemala time',
      zone: 'Zone',
      allZones: 'All zones',
    },
  },
});

/** @param {string|undefined} id @returns {typeof REGIONS.co} */
export function selectRegion(id) {
  return Object.hasOwn(REGIONS, id ?? '') ? REGIONS[id] : REGIONS.co;
}

// `env` is missing when vite.config.js loads this module in Node.
export const region = selectRegion(import.meta.env?.VITE_REGION);

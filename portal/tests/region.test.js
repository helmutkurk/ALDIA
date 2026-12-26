import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// The other suites run with the Guatemala edition; this one checks the default, Bogotá.
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('VITE_REGION', '');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('uses Bogotá when no region is set and refuses an unknown one', async () => {
  const { region, selectRegion } = await import('../src/region.js');
  expect(region.id).toBe('co');
  expect(region.intl).toBe('es-CO');
  expect(region.timeZone).toBe('America/Bogota');
  expect(region.geocoderCountry).toBe('co');
  expect(region.csvDelimiter).toBe('semicolon');
  expect(selectRegion('gt').es.city).not.toBe('Bogotá');
  const { west, east, south, north } = region.area;
  const [lat, lon] = region.center;
  expect(lon > west && lon < east && lat > south && lat < north).toBe(true);
});

it('lists the 20 localidades with an outline inside the accepted area', async () => {
  const { region } = await import('../src/region.js');
  const { ZONES, zoneLabel } = await import('../src/zones.js');
  expect(ZONES).toHaveLength(20);
  expect(new Set(ZONES.map(({ id }) => id)).size).toBe(20);
  expect(zoneLabel('2', 'Localidad')).toBe('Chapinero');
  for (const { bbox, polygons } of ZONES) {
    expect(bbox[0]).toBeGreaterThan(region.area.west);
    expect(bbox[1]).toBeGreaterThan(region.area.south);
    expect(bbox[2]).toBeLessThan(region.area.east);
    expect(bbox[3]).toBeLessThan(region.area.north);
    expect(polygons[0][0].length).toBeGreaterThan(3);
  }
});

it('names categories and departments in Colombian Spanish', async () => {
  const { categoryLabel, CATEGORIES } = await import('../src/categories.js');
  const { DEPARTMENTS, suggestedDepartment } =
    await import('../src/departments.js');
  expect(categoryLabel('pothole')).toBe('Hueco en la vía');
  expect(categoryLabel('sidewalk')).toBe('Andén en mal estado');
  for (const { id } of CATEGORIES)
    expect(DEPARTMENTS).toContain(suggestedDepartment(id));
});

it('never names Guatemala in the Bogotá edition', async () => {
  const { t, ui } = await import('../src/i18n.js');
  const words = [];
  const walk = (value) => {
    if (typeof value === 'string') words.push(value);
    else if (value && typeof value === 'object')
      Object.values(value).forEach(walk);
  };
  walk(t);
  walk(ui);
  expect(words.length).toBeGreaterThan(200);
  expect(words.join(' ')).not.toMatch(/guatemala|municipalidad|empagua|bache/i);
});

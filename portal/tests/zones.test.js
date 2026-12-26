import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ZONES, ZONE_IDS, zoneById } from '../src/zones.js';
import { parseFilters, filtersHash, API_FILTER_KEYS } from '../src/filters.js';
import { createReportMap } from '../src/map.js';
import { createPortal } from '../src/main.js';
import { report } from './fixtures.js';

let view;
let app;
beforeEach(() =>
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  })),
);
afterEach(() => {
  view?.destroy();
  view = null;
  app?.destroy();
  app = null;
  document.body.replaceChildren();
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('lists the zones of Guatemala City with a bbox inside the city', () => {
  expect(ZONE_IDS).toEqual([
    ...Array.from({ length: 19 }, (_, i) => String(i + 1)),
    '21',
    '24',
    '25',
  ]);
  for (const zone of ZONES) {
    const [west, south, east, north] = zone.bbox;
    expect(west).toBeLessThan(east);
    expect(south).toBeLessThan(north);
    expect(west).toBeGreaterThan(-90.7);
    expect(east).toBeLessThan(-90.3);
    expect(south).toBeGreaterThan(14.4);
    expect(north).toBeLessThan(14.8);
    expect(zone.polygons[0][0].length).toBeGreaterThan(3);
  }
  expect(zoneById('10').osm).toBeTypeOf('number');
  expect(zoneById('20')).toBeUndefined();
});

it('keeps the zone in the link but never sends it to the API', () => {
  expect(parseFilters('#/?zone=10').zone).toBe('10');
  expect(parseFilters('#/?zone=20').zone).toBeUndefined();
  expect(parseFilters('#/?zone=../x').zone).toBeUndefined();
  expect(filtersHash('#/', { zone: '4', category: 'pothole' })).toBe(
    '#/?category=pothole&zone=4',
  );
  expect(API_FILTER_KEYS).not.toContain('zone');
  expect(API_FILTER_KEYS).not.toContain('bbox');
});

it('draws the zone outline, fits the map to it and removes it again', () => {
  const container = document.createElement('div');
  document.body.append(container);
  Object.defineProperties(container, {
    clientWidth: { value: 800, configurable: true },
    clientHeight: { value: 600, configurable: true },
  });
  view = createReportMap(container, {
    onBoundsChange: vi.fn(),
    onSelect: vi.fn(),
  });
  view.renderReports([report()]);
  const zone = zoneById('10');
  view.showZone(zone);
  expect(container.querySelector('path.zone-outline')).not.toBeNull();
  const [west, south, east, north] = view.getBbox();
  const middle = [
    (zone.bbox[0] + zone.bbox[2]) / 2,
    (zone.bbox[1] + zone.bbox[3]) / 2,
  ];
  expect(west).toBeLessThan(middle[0]);
  expect(east).toBeGreaterThan(middle[0]);
  expect(south).toBeLessThan(middle[1]);
  expect(north).toBeGreaterThan(middle[1]);
  view.showZone(null);
  expect(container.querySelector('path.zone-outline')).toBeNull();
});

it('moves the map when a zone is chosen in the filter and keeps it in the filters', async () => {
  vi.useFakeTimers();
  const panelElement = document.createElement('aside');
  const mapElement = document.createElement('div');
  const wrapper = document.createElement('div');
  wrapper.append(panelElement, mapElement);
  document.body.append(wrapper);
  const map = {
    getBbox: vi.fn(() => [-91, 14, -90, 15]),
    renderReports: vi.fn(),
    focusReport: vi.fn(),
    showZone: vi.fn(),
    invalidateSize: vi.fn(),
    destroy: vi.fn(),
  };
  const api = {
    getReports: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    getReport: vi.fn(),
    getStats: vi.fn().mockResolvedValue(null),
  };
  app = createPortal({ panelElement, mapElement, api, mapFactory: () => map });
  const select = panelElement.querySelector('#zone-filter');
  expect(select.options[0].textContent).toBe('Todas');
  select.value = '10';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  expect(map.showZone).toHaveBeenLastCalledWith(zoneById('10'), { fit: true });
  await vi.advanceTimersByTimeAsync(300);
  expect(api.getReports.mock.calls.at(-1)[0].zone).toBe('10');
  select.value = '';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));
  expect(map.showZone).toHaveBeenLastCalledWith(null, { fit: true });
});

it('"Ver toda la ciudad" also drops the zone', async () => {
  vi.useFakeTimers();
  window.history.replaceState(null, '', '/#/?zone=10');
  const panelElement = document.createElement('aside');
  const mapElement = document.createElement('div');
  const wrapper = document.createElement('div');
  wrapper.append(panelElement, mapElement);
  document.body.append(wrapper);
  const map = {
    getBbox: vi.fn(() => [-91, 14, -90, 15]),
    renderReports: vi.fn(),
    focusReport: vi.fn(),
    showZone: vi.fn(),
    showStart: vi.fn(),
    invalidateSize: vi.fn(),
    destroy: vi.fn(),
  };
  const api = {
    getReports: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    getReport: vi.fn(),
    getStats: vi.fn().mockResolvedValue(null),
  };
  app = createPortal({ panelElement, mapElement, api, mapFactory: () => map });
  expect(map.showZone).toHaveBeenLastCalledWith(zoneById('10'), { fit: true });
  await vi.advanceTimersByTimeAsync(300);
  const city = [...wrapper.querySelectorAll('.map-empty button')].find(
    (button) => button.textContent === 'Ver toda la ciudad',
  );
  city.click();
  expect(map.showZone).toHaveBeenLastCalledWith(null, { fit: true });
  expect(map.showStart).toHaveBeenCalled();
  expect(panelElement.querySelector('#zone-filter').value).toBe('');
});

it('keeps the centre and zoom when the map changes size or a link is opened again', () => {
  const container = document.createElement('div');
  document.body.append(container);
  let height = 600;
  Object.defineProperties(container, {
    clientWidth: { get: () => 800, configurable: true },
    clientHeight: { get: () => height, configurable: true },
  });
  view = createReportMap(container, {
    onBoundsChange: vi.fn(),
    onSelect: vi.fn(),
  });
  const middle = ([west, south, east, north]) => [
    (west + east) / 2,
    (south + north) / 2,
  ];
  const start = middle(view.getBbox());
  const zoom = view.getZoom();
  // Before 2026-12-26 each round moved the map north and zoomed it out.
  for (height of [640, 600, 570, 640]) {
    const link = view.getBbox();
    view.invalidateSize();
    view.setViewBounds(link);
  }
  const end = middle(view.getBbox());
  expect(view.getZoom()).toBe(zoom);
  expect(end[0]).toBeCloseTo(start[0], 3);
  expect(end[1]).toBeCloseTo(start[1], 3);
});

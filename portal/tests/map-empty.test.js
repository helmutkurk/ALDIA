import { afterEach, expect, it, vi } from 'vitest';
import { activeFilters, createMapEmptyNotice } from '../src/map-empty.js';
import { ui } from '../src/i18n.js';
import { report } from './fixtures.js';

let notice;
afterEach(() => {
  notice?.destroy();
  document.body.replaceChildren();
});
function setup() {
  const root = document.createElement('section');
  document.body.append(root);
  const onShowCity = vi.fn();
  const onClearFilters = vi.fn();
  notice = createMapEmptyNotice(root, { onShowCity, onClearFilters });
  return { root, onShowCity, onClearFilters };
}

it('stays hidden while loading and when the area has reports', () => {
  const { root } = setup();
  const card = root.querySelector('.map-empty');
  notice.render({ phase: 'loading', reports: [], filters: {} });
  expect(card.hidden).toBe(true);
  notice.render({ phase: 'success', reports: [report()], filters: {} });
  expect(card.hidden).toBe(true);
});

it('shows a clear card with the city action when an unfiltered area is empty', () => {
  const { root, onShowCity } = setup();
  notice.render({ phase: 'success', reports: [], filters: { sort: 'newest' } });
  const card = root.querySelector('.map-empty');
  expect(card.hidden).toBe(false);
  expect(card.getAttribute('role')).toBe('status');
  expect(card.querySelector('.map-empty-title').textContent).toBe(
    ui.mapEmpty.title,
  );
  expect(card.querySelector('.map-empty-help').textContent).toBe(
    ui.mapEmpty.helpArea,
  );
  const [clear, city] = card.querySelectorAll('button');
  expect(clear.hidden).toBe(true);
  expect(city.className).toBe('map-empty-primary');
  city.click();
  expect(onShowCity).toHaveBeenCalledOnce();
});

it('offers to clear the filters when filters hide every report', () => {
  const { root, onClearFilters } = setup();
  notice.render({
    phase: 'success',
    reports: [],
    filters: { category: 'pothole' },
  });
  const [clear, city] = root.querySelectorAll('.map-empty button');
  expect(root.querySelector('.map-empty-help').textContent).toBe(
    ui.mapEmpty.helpFiltered,
  );
  expect(clear.hidden).toBe(false);
  expect(clear.className).toBe('map-empty-primary');
  expect(city.className).toBe('map-empty-secondary');
  clear.click();
  expect(onClearFilters).toHaveBeenCalledOnce();
});

it('does not count sort, the map area or blank values as filters', () => {
  expect(
    activeFilters({
      sort: 'oldest',
      bbox: '1,2,3,4',
      status: '',
      category: 'graffiti',
    }),
  ).toEqual([['category', 'graffiti']]);
});

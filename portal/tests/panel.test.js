import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPanel, createReportDetails } from '../src/panel.js';
import { createStore } from '../src/state.js';
import { report } from './fixtures.js';
import { formatDate } from '../src/i18n.js';

let panel;
afterEach(() => {
  panel?.destroy();
  document.body.replaceChildren();
  vi.useRealTimers();
});

function setup() {
  const root = document.createElement('aside');
  document.body.append(root);
  const onSelect = vi.fn();
  const onFiltersChange = vi.fn();
  const onRetry = vi.fn();
  panel = createPanel(root, { onSelect, onFiltersChange, onRetry });
  const store = createStore();
  store.subscribe(panel.render);
  return { root, store, onSelect, onFiltersChange, onRetry };
}

describe('accessible panel', () => {
  it('labels filters and emits both selected values', () => {
    const { root, onFiltersChange } = setup();
    const category = root.querySelector('#category-filter');
    expect(root.querySelector('label[for="category-filter"]').textContent).toBe(
      'Categoría',
    );
    // No verifier-result filter: only verified reports reach the portal.
    expect(root.querySelector('#status-filter')).toBeNull();
    category.value = 'pothole';
    category.dispatchEvent(new window.Event('change'));
    expect(onFiltersChange).toHaveBeenCalledWith({
      category: 'pothole',
      resolution: '',
    });
  });

  it('renders loading, empty, error and retry states', () => {
    const { root, store, onRetry } = setup();
    store.startLoading();
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.textContent).toContain('Cargando reportes');
    store.setReports({ items: [], total: 0 });
    expect(root.textContent).toContain('No hay reportes');
    store.setError({ code: 'bad', message: '<img src=x onerror=alert(1)>' });
    expect(root.querySelector('[role="alert"]').textContent).toContain('<img');
    expect(root.querySelector('img')).toBeNull();
    [...root.querySelectorAll('button')]
      .find((button) => button.textContent === 'Volver a intentar')
      .click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders reports, selects and retains keyboard focus', () => {
    const { root, store, onSelect } = setup();
    store.setReports({ items: [report()], total: 501 });
    expect(root.textContent).toContain('1 de 501 reportes');
    expect(root.textContent).toContain('Página 1 de 21');
    // One state chip only: no verifier badge (every report here is verified).
    expect(root.querySelector('.status-badge')).toBeNull();
    const button = root.querySelector('.report-button');
    button.focus();
    button.click();
    expect(onSelect).toHaveBeenCalledWith(report().id);
    store.selectReport(report().id);
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('list layout', () => {
  it('shows the reference filters first and the rest in a disclosure', () => {
    const { root } = setup();
    const main = [...root.querySelectorAll('.filters-main label')].map(
      (node) => node.textContent,
    );
    expect(main).toEqual([
      'Estado',
      'Categoría',
      'Ordenar',
      'Zona',
      'Incluir reportes antiguos',
    ]);
    expect(
      root.querySelector(
        '.filters-more #state-filter, .filters-more #status-filter',
      ),
    ).not.toBeNull();
  });

  it('prints a range count and a decorative lazy thumbnail per row', () => {
    const { root, store } = setup();
    store.setReports({
      items: [report(), report({ id: '12345678-1234-4234-8234-123456789abd' })],
      total: 86,
    });
    expect(root.querySelector('.result-count').textContent).toBe(
      '1 a 2 de 86 reportes',
    );
    const row = root.querySelector('.report-button');
    expect(row.querySelector('.report-category').textContent).toBe('Bache');
    expect(row.querySelector('.report-date')).not.toBeNull();
    expect(row.querySelector('.state-chip').textContent).toBe('Nuevo');
    const thumb = row.querySelector('img.row-thumbnail');
    expect(thumb.getAttribute('loading')).toBe('lazy');
    expect(thumb.alt).toBe('');
    expect(thumb.width).toBe(72);
    expect(thumb.height).toBe(72);
    expect(thumb.src).toContain('/thumbnail');
    thumb.dispatchEvent(new window.Event('error'));
    expect(row.querySelector('img')).toBeNull();
    expect(row.querySelector('p')).toBeNull();
    expect(row.querySelector('.row-thumbnail.thumb-missing').textContent).toBe(
      'sin foto',
    );
    expect(row.querySelector('.thumb-missing svg')).not.toBeNull();
  });

  it('never creates an image from a hostile photo URL', () => {
    const { root, store } = setup();
    store.setReports({
      items: [report({ photo_url: 'javascript:alert(1)' })],
      total: 1,
    });
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('.thumb-missing').textContent).toBe('sin foto');
  });
});

describe('popup content', () => {
  it('renders API strings as literal text and blocks unsafe image URLs', () => {
    const node = createReportDetails(
      report({
        note: '<script>alert(1)</script>',
        photo_url: 'javascript:alert(1)',
        verification: {
          mode: 'stub',
          passed: true,
          checks: [
            {
              name: '<img src=x>',
              passed: false,
              detail: '<svg onload=alert(1)>',
            },
          ],
        },
      }),
    );
    expect(node.querySelector('script, [onload], img')).toBeNull();
    expect(node.textContent).toContain('<script>alert(1)</script>');
    expect(node.textContent).not.toContain('No superada');
  });

  it('shows captured date and a photo with meaningful alternative text, without the per-check report', () => {
    const node = createReportDetails(report());
    expect(node.querySelector('img').alt).toContain('Bache');
    expect(node.querySelector('time').dateTime).toBe(report().captured_at);
    expect(node.querySelector('.verification-checks')).toBeNull();
    expect(node.textContent).not.toContain('Superada');
    expect(node.textContent).not.toContain('Comprobaciones');
    node.querySelector('img').dispatchEvent(new window.Event('error'));
    expect(node.textContent).toContain('Foto no disponible');
  });

  it('handles a pending report without verification', () => {
    const node = createReportDetails(
      report({ status: 'pending', verification: null }),
    );
    expect(node.querySelector('h2').textContent).toBe('Bache');
    expect(node.textContent).not.toContain('Comprobaciones');
  });
});

it('keeps compact filters closed, hides empty chips and includes the note', () => {
  const { root, store } = setup();
  store.setReports({
    items: [report({ note: 'Junto a la escuela' })],
    total: 1,
  });
  expect(root.querySelector('.filters-more').open).toBe(false);
  expect(root.querySelector('.filter-chips').hidden).toBe(true);
  expect(root.querySelector('.report-snippet').textContent).toBe(
    'Junto a la escuela',
  );
  expect(root.querySelector('.report-date').tagName).toBe('TIME');
});

it('shows a relative date with the Guatemala absolute date as a title and a category icon', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-22T18:30:00Z'));
  const { root, store } = setup();
  store.setReports({ items: [report()], total: 1 });
  const date = root.querySelector('.report-date');
  expect(date.textContent).toBe('hace 3 días');
  expect(date.title).toBe(formatDate(report().captured_at));
  expect(date.dateTime).toBe(report().captured_at);
  expect(
    root.querySelector('.report-category svg[aria-hidden="true"]'),
  ).not.toBeNull();
});

describe('"Más filtros" popover', () => {
  it('closes on a click outside or Escape, and stays open for clicks inside', () => {
    const { root } = setup();
    const more = root.querySelector('.filters-more');
    const body = more.querySelector('.filters-more-body');
    body.style.position = 'absolute'; // desktop popover layout
    const outside = document.createElement('button');
    document.body.append(outside);
    more.open = true;
    body
      .querySelector('select')
      .dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    expect(more.open).toBe(true);
    outside.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    expect(more.open).toBe(false);
    more.open = true;
    body
      .querySelector('select')
      .dispatchEvent(
        new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
    expect(more.open).toBe(false);
    expect(document.activeElement).toBe(more.querySelector('summary'));
  });
  it('stays open as an inline section in the phone filter sheet', () => {
    const { root } = setup();
    const more = root.querySelector('.filters-more');
    more.open = true;
    document.body.dispatchEvent(
      new window.Event('pointerdown', { bubbles: true }),
    );
    expect(more.open).toBe(true);
  });
});

it('offers no "Pendiente" or "Ocultos" group and only the six working states', () => {
  const { root } = setup();
  const groups = [...root.querySelectorAll('#state-group-filter option')].map(
    (option) => option.textContent,
  );
  expect(groups).not.toContain('Pendiente');
  expect(groups).not.toContain('Ocultos');
  const states = [...root.querySelectorAll('#state-filter option')]
    .map((option) => option.value)
    .filter(Boolean);
  expect(states).toEqual([
    'nuevo',
    'en_revision',
    'en_proceso',
    'resuelto',
    'no_procede',
    'duplicado',
  ]);
});

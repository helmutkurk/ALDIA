import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { Calculator, Story } from './components.jsx';
import { annualVisitSavings, documentedRecovery } from './calculator.js';
import { readConfig } from './config.js';
import { BeforeAfter } from './Product.jsx';

const emptyConfig = { android: '', ios: '', portal: '', email: '' };
let container;
let root;

beforeEach(() => {
  window.history.replaceState(null, '', '#/');
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  vi.clearAllMocks();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback();
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

function mount(element = <App config={emptyConfig} />) {
  act(() => root.render(element));
}
function changeHash(hash) {
  act(() => {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  });
}
function changeValue(selector, value) {
  const input = container.querySelector(selector);
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  ).set;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
}

describe('public navigation', () => {
  it.each([
    ['#/', 'Cada reporte de la calle'],
    ['#/pitch', 'La calle avisa.'],
    ['#/tecnologia', 'Una arquitectura clara.'],
    ['#/legal/privacidad', 'Privacidad'],
    ['#/legal/terminos', 'Términos de uso'],
    ['#/legal/aviso', 'Aviso legal'],
  ])('renders %s and focuses its main heading', (hash, heading) => {
    mount();
    changeHash(hash);
    const h1 = container.querySelector('main h1');
    expect(h1.textContent).toContain(heading);
    expect(document.activeElement).toBe(h1);
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: 'instant',
    });
    if (hash.startsWith('#/legal/'))
      expect(container.textContent).toContain(
        'Borrador — pendiente de revisión legal',
      );
  });

  it('handles an unknown route and returns home', () => {
    window.history.replaceState(null, '', '#/missing');
    mount();
    expect(container.querySelector('h1').textContent).toBe(
      'Página no encontrada',
    );
    changeHash('#/');
    expect(container.querySelector('#historia')).not.toBeNull();
  });

  it('supports direct and repeated section links', () => {
    window.history.replaceState(null, '', '#/?seccion=equipo');
    mount();
    const heading = container.querySelector('#equipo h2');
    expect(document.activeElement).toBe(heading);
    document.activeElement.blur();
    act(() => container.querySelector('a[href="#/?seccion=equipo"]').click());
    expect(document.activeElement).toBe(heading);
  });

  it('keeps unavailable action labels with badges and screen reader explanations', () => {
    mount();
    const buttons = [
      ...container.querySelectorAll('button[aria-disabled="true"]'),
    ];
    expect(buttons.length).toBeGreaterThan(3);
    const labels = new Set([
      'Descargar para Android',
      'Descargar para iOS',
      'Descargar la app',
      'Portal municipal',
    ]);
    expect(
      new Set(buttons.map((button) => button.firstElementChild.textContent)),
    ).toEqual(labels);
    for (const button of buttons) {
      expect(button.disabled).toBe(true);
      const label = button.firstElementChild.textContent;
      expect(button.getAttribute('aria-label')).toBeNull();
      expect(button.querySelector('.availability-badge').textContent).toBe(
        'Próximamente',
      );
      const description = document.getElementById(
        button.getAttribute('aria-describedby'),
      );
      expect(description.textContent).toBe(
        `${label}: enlace aún no disponible.`,
      );
      expect(description.classList.contains('visually-hidden')).toBe(true);
    }
    for (const actions of container.querySelectorAll(
      '.header-actions, .mobile-actions',
    ))
      expect(
        [...actions.querySelectorAll('button')].map(
          (button) => button.firstElementChild.textContent,
        ),
      ).toEqual(['Descargar la app', 'Portal municipal']);
    expect(container.querySelector('.availability-note')).toBeNull();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it('uses configured platform, portal and contact links', () => {
    const config = readConfig({
      VITE_APP_ANDROID_URL: 'https://example.org/android',
      VITE_APP_IOS_URL: 'https://example.org/ios',
      VITE_PORTAL_URL: 'https://example.org/portal',
      VITE_CONTACT_EMAIL: 'team@example.org',
    });
    mount(<App config={config} />);
    for (const target of ['android', 'ios', 'portal'])
      expect(
        container.querySelector(`a[href="https://example.org/${target}"]`),
      ).not.toBeNull();
    expect(
      container.querySelector('a[href="mailto:team@example.org"]'),
    ).not.toBeNull();
    expect(container.querySelector('.availability-badge')).toBeNull();
    expect(container.querySelector('button[aria-disabled="true"]')).toBeNull();
  });

  it('rejects executable URLs and email header injection', () => {
    expect(
      readConfig({
        VITE_PORTAL_URL: 'javascript:alert(1)',
        VITE_CONTACT_EMAIL: 'team@example.org?bcc=other@example.org',
      }),
    ).toEqual(emptyConfig);
  });
});

describe('pitch interaction', () => {
  it('advances with the keyboard, updates progress and preserves range keys', () => {
    window.history.replaceState(null, '', '#/pitch');
    mount();
    act(() =>
      container.querySelector('h1').dispatchEvent(
        new window.KeyboardEvent('keydown', {
          key: 'PageDown',
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(container.querySelector('progress').value).toBe(2);
    expect(document.activeElement.textContent).toContain('Menos visitas');
    act(() =>
      container.querySelector('#cost').dispatchEvent(
        new window.KeyboardEvent('keydown', {
          key: 'ArrowRight',
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(container.querySelector('progress').value).toBe(2);
    act(() =>
      container.querySelector('[aria-label="Bloque anterior"]').click(),
    );
    expect(container.querySelector('progress').value).toBe(1);
  });
});

describe('savings estimates', () => {
  it('calculates the requested reference cases and zero amounts', () => {
    expect(annualVisitSavings(537, 70, 30)).toBe(135324);
    expect(documentedRecovery(1000, 25)).toBe(94678);
    expect(annualVisitSavings(0, 70, 30)).toBe(0);
    expect(documentedRecovery(0, 50)).toBe(0);
  });

  it('updates both separate outputs from the visible controls', () => {
    mount(<Calculator />);
    expect(
      [...container.querySelectorAll('output')].map(
        (output) => output.textContent,
      ),
    ).toEqual(['Q135,324', 'Q94,678']);
    changeValue('#visits', '100');
    changeValue('#cost', '120');
    changeValue('#avoided', '50');
    changeValue('#area', '2000');
    changeValue('#recovered', '50');
    expect(
      [...container.querySelectorAll('output')].map(
        (output) => output.textContent,
      ),
    ).toEqual(['Q72,000', 'Q378,710']);
    changeValue('#visits', '-2');
    expect(container.querySelector('output').textContent).toBe('Q0');
    expect(container.textContent).toContain(
      'No se suman: horizontes distintos',
    );
  });
});

describe('story accessibility', () => {
  it('changes the described frame when a step becomes visible and disconnects', () => {
    let callback;
    const disconnect = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(handler) {
          callback = handler;
        }
        observe() {}
        disconnect() {
          disconnect();
        }
      },
    );
    mount(<Story />);
    const step = container.querySelector('[data-step="7"]');
    act(() => callback([{ isIntersecting: true, target: step }]));
    expect(
      container.querySelector('.frame-visible').getAttribute('src'),
    ).toContain('k6-cierre');
    expect(
      container.querySelector('.frame-visible').getAttribute('alt'),
    ).toContain('Reparación terminada');
    act(() => root.render(null));
    expect(disconnect).toHaveBeenCalled();
  });

  it('uses static frames for reduced motion', () => {
    window.matchMedia.mockReturnValueOnce({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    mount(<Story />);
    expect(container.querySelector('.story-enhanced')).toBeNull();
    expect(container.querySelectorAll('.static-frame')).toHaveLength(8);
  });
});

describe('product presentation', () => {
  it('lets readers compare both illustrated scenes and announces the position', () => {
    mount(<BeforeAfter />);
    const slider = container.querySelector('input[type="range"]');
    expect(container.querySelector('label').htmlFor).toBe(slider.id);
    expect(slider.getAttribute('aria-valuetext')).toBe(
      '50 % de la imagen anterior',
    );
    changeValue('input[type="range"]', '0');
    expect(slider.getAttribute('aria-valuetext')).toBe(
      '0 % de la imagen anterior',
    );
    changeValue('input[type="range"]', '100');
    expect(slider.getAttribute('aria-valuetext')).toBe(
      '100 % de la imagen anterior',
    );
    expect(container.textContent).toContain('Foto de cierre en desarrollo');
    expect([...container.querySelectorAll('img')].every((img) => img.alt)).toBe(
      true,
    );
  });

  it('compacts navigation on scroll and keeps the mobile menu operable', () => {
    mount();
    act(() => {
      window.scrollY = 100;
      window.dispatchEvent(new window.Event('scroll'));
    });
    expect(
      container.querySelector('header').classList.contains('header-compact'),
    ).toBe(true);
    const menu = container.querySelector('.menu-toggle');
    act(() => menu.click());
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    act(() =>
      container
        .querySelector('nav')
        .dispatchEvent(
          new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        ),
    );
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menu);
    act(() => {
      window.scrollY = 0;
      window.dispatchEvent(new window.Event('scroll'));
    });
    expect(
      container.querySelector('header').classList.contains('header-compact'),
    ).toBe(false);
  });

  it('keeps content visible when reduced motion is enabled during viewing', () => {
    const updateMotion = [];
    let reveal;
    const motion = {
      matches: false,
      addEventListener: vi.fn((event, callback) => {
        updateMotion.push(callback);
      }),
      removeEventListener: vi.fn(),
    };
    window.matchMedia.mockReturnValueOnce(motion).mockReturnValueOnce(motion);
    const disconnect = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback) {
          reveal = callback;
        }
        observe() {}
        unobserve() {}
        disconnect() {
          disconnect();
        }
      },
    );
    mount();
    const card = container.querySelector('.bento-card');
    expect(card.classList.contains('reveal-pending')).toBe(true);
    act(() => reveal([{ target: card, isIntersecting: true }]));
    expect(card.classList.contains('reveal-pending')).toBe(false);
    act(() => {
      motion.matches = true;
      updateMotion.forEach((update) => update());
    });
    expect(container.querySelector('.reveal-pending')).toBeNull();
    expect(disconnect).toHaveBeenCalled();
  });
});

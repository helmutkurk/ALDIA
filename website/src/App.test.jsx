import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { Calculator, Story } from './components.jsx';
import { annualVisitSavings, documentedRecovery } from './calculator.js';
import { readConfig } from './config.js';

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

  it('disables unavailable destinations with an explanation and hides email', () => {
    mount();
    const buttons = [
      ...container.querySelectorAll('button[aria-disabled="true"]'),
    ];
    expect(buttons.length).toBeGreaterThan(3);
    for (const button of buttons) {
      expect(button.disabled).toBe(true);
      expect(button.textContent).toBe('Próximamente');
      expect(
        document.getElementById(button.getAttribute('aria-describedby'))
          .textContent,
      ).toContain('enlace aún no disponible');
    }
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

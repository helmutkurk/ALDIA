import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App, { TeamAvatar } from './App.jsx';
import { selectSite, SiteProvider, sites } from './sites.js';
import { languageStorageKey, LanguageProvider, useT } from './i18n.jsx';
import es from './i18n/es.js';
import en from './i18n/en.js';
import { sources, storySteps, team } from './content.js';
import { Calculator, Story } from './components.jsx';
import { annualVisitSavings, documentedRecovery } from './calculator.js';
import { readConfig } from './config.js';
import { BeforeAfter } from './Product.jsx';

const emptyConfig = { android: '', ios: '', portal: '', email: '' };
let container;
let root;

beforeEach(() => {
  window.history.replaceState(null, '', '/#/');
  window.localStorage.clear();
  window.localStorage.setItem(languageStorageKey, 'es');
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  vi.clearAllMocks();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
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
    ['#/', 'Problemas de la ciudad.'],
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

describe('retired pitch links', () => {
  it('falls back to home without pitch navigation or controls', () => {
    window.history.replaceState(null, '', '#/pitch');
    mount();
    expect(container.querySelector('main h1').textContent).toContain(
      'Problemas de la ciudad.',
    );
    expect(document.activeElement).toBe(container.querySelector('main h1'));
    expect(container.querySelector('a[href="#/pitch"]')).toBeNull();
    expect(container.querySelector('.pitch, progress')).toBeNull();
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

describe('language and regional editions', () => {
  function languageButton(code) {
    return [...container.querySelectorAll('.language-switch button')].find(
      (button) => button.textContent === code,
    );
  }
  it('switches the whole page, preserves keyboard focus and persists after remount', () => {
    mount();
    const english = languageButton('EN');
    english.focus();
    act(() => english.click());
    expect(document.activeElement).toBe(english);
    expect(english.getAttribute('aria-pressed')).toBe('true');
    expect(languageButton('ES').getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('AlDía — From the street to a solution');
    expect(container.querySelector('h1').textContent).toBe(
      'City problems. Reports with evidence and follow-up.',
    );
    expect(container.querySelector('.menu-toggle').textContent).toContain(
      'Menu',
    );
    expect(container.querySelector('.team-grid').textContent).toContain(
      'Backend and verifier',
    );
    expect(container.querySelector('.story-card h3').textContent).toBe(
      'A pothole appears.',
    );
    expect(container.querySelector('.bento-app img').alt).toContain(
      'AlDía app home',
    );
    expect(
      container.querySelector('.verification-checks').textContent,
    ).toContain('Declared location');
    expect(container.querySelector('.states').textContent).toContain(
      'Received',
    );
    expect(
      container.querySelector('.source-ref').getAttribute('aria-label'),
    ).toContain('Source 2:');
    expect(window.localStorage.getItem(languageStorageKey)).toBe('en');
    act(() => root.render(null));
    mount();
    expect(languageButton('EN').getAttribute('aria-pressed')).toBe('true');
    changeHash('#/tecnologia');
    expect(container.querySelector('h1').textContent).toContain(
      'A clear architecture.',
    );
    expect(document.title).toBe('AlDía — Technology');
    changeHash('#/legal/privacidad');
    expect(container.querySelector('.legal-page').lang).toBe('es');
    expect(container.querySelector('[lang="en"]').textContent).toContain(
      'The Spanish version is the reference.',
    );
    act(() => languageButton('ES').click());
    expect(document.documentElement.lang).toBe('es');
    expect(container.querySelector('.legal-language-note')).toBeNull();
    expect(window.localStorage.getItem(languageStorageKey)).toBe('es');
  });

  it.each([
    ['en-US', 'en'],
    ['es-GT', 'es'],
    ['de-DE', 'es'],
  ])('uses browser language %s initially', (browser, expected) => {
    window.localStorage.removeItem(languageStorageKey);
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(browser);
    mount();
    expect(document.documentElement.lang).toBe(expected);
  });

  it('uses the saved preference before the browser language', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('en-US');
    mount();
    expect(document.documentElement.lang).toBe('es');
  });

  it('keeps the language switch usable when browser storage is blocked', () => {
    vi.spyOn(window.Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    vi.spyOn(window.Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    mount();
    act(() => languageButton('EN').click());
    expect(document.documentElement.lang).toBe('en');
  });

  it('previews Colombia with its own sources, law and local vocabulary', () => {
    window.history.replaceState(null, '', '/?sitio=co#/');
    mount();
    expect(container.querySelector('.site-edition').textContent).toContain(
      'Colombia · Bogotá · Borrador regional',
    );
    expect(container.querySelector('.hero-subtitle').textContent).toContain(
      'sumideros y andenes',
    );
    expect(
      [...container.querySelectorAll('.metrics strong')].map(
        (node) => node.textContent,
      ),
    ).toEqual(['105.157', '645 mil', '7 %']);
    const sourceLinks = [...container.querySelectorAll('.sources li > a')];
    expect(sourceLinks.map((link) => link.getAttribute('href'))).toEqual(
      sites.co.sources.map((source) => source.url),
    );
    expect(
      [...container.querySelectorAll('.sources li')].map((li) => li.value),
    ).toEqual([1, 2, 3, 4, 5]);
    [...container.querySelectorAll('.metrics .source-ref')].forEach(
      (link, index) => {
        expect(link.getAttribute('href')).toBe(
          sourceLinks[index].getAttribute('href'),
        );
        expect(link.textContent).toBe(`[${index + 1}]`);
      },
    );
    expect(container.textContent).toContain(
      'Garantía de estabilidad y calidad de la obra',
    );
    expect(container.textContent).not.toMatch(
      /LCE|artículo 67|15 %|18 meses|Muniguate|colonia|banquetas|tragantes/,
    );
    expect(sites.co.draft).toBe(true);
    expect(
      container.querySelector('.hero-image').getAttribute('src'),
    ).toContain('k0-portada.webp');
    expect(container.querySelector('.hero-caption').textContent).toContain(
      'foto local pendiente',
    );
    expect(container.querySelector('.regional-note').textContent).toContain(
      'Guatemala',
    );
    for (const route of [
      '#/tecnologia',
      '#/legal/privacidad',
      '#/legal/terminos',
      '#/legal/aviso',
    ]) {
      changeHash(route);
      expect(container.textContent).not.toMatch(
        /LCE|artículo 67|15 %|18 meses|Muniguate|colonia/,
      );
    }
    changeHash('#/');
    expect(container.querySelector('.site-edition').textContent).toContain(
      'Colombia',
    );
    act(() => languageButton('EN').click());
    expect(container.querySelector('.metrics').textContent).toContain(
      'requests received in 2025',
    );
    expect(container.textContent).not.toMatch(/LCE|18 months|15 %|Muniguate/);
    expect(container.querySelector('.hero-subtitle').textContent).toContain(
      'drains, and sidewalks',
    );
  });

  it('does not expose the retired Guatemala calculator in Colombia', () => {
    mount(
      <SiteProvider site={sites.co}>
        <Calculator />
      </SiteProvider>,
    );
    expect(container.textContent).toBe('');
  });

  it('uses Bogotá vocabulary in singular and plural', () => {
    function Vocabulary() {
      const { t } = useT();
      return (
        <p>{t('banqueta banquetas tragante tragantes colonia colonias')}</p>
      );
    }
    mount(
      <SiteProvider site={sites.co}>
        <LanguageProvider>
          <Vocabulary />
        </LanguageProvider>
      </SiteProvider>,
    );
    expect(container.textContent).toBe(
      'andén andenes sumidero sumideros barrio barrios',
    );
  });

  it('keeps Mexico a draft without a city or numeric metrics', () => {
    window.history.replaceState(null, '', '/?sitio=mx#/');
    mount();
    expect(container.querySelector('.site-edition').textContent).toContain(
      'México · Ciudad por definir · Borrador regional',
    );
    expect(container.querySelector('.hero-subtitle').textContent).toContain(
      'coladeras y banquetas',
    );
    expect(container.querySelector('.metrics').textContent).not.toMatch(/\d/);
  });

  it('selects a known preview before the build site and defaults safely', () => {
    expect(selectSite('?sitio=co', 'mx')).toBe(sites.co);
    expect(selectSite('', 'mx')).toBe(sites.mx);
    expect(selectSite('', undefined)).toBe(sites.gt);
    expect(selectSite('?sitio=unknown', 'co')).toBe(sites.co);
    expect(selectSite('?sitio=toString', 'constructor')).toBe(sites.gt);
  });

  it('labels the Guatemala pothole example and uses figures from the source records', () => {
    mount();
    expect(container.querySelector('.metric-context').textContent).toBe(
      'Ejemplo: baches en Ciudad de Guatemala',
    );
    expect(
      [...container.querySelectorAll('.metrics strong')].map(
        (node) => node.textContent,
      ),
    ).toEqual([sources[1].metric.value, sources[2].metric.value]);
    expect(container.querySelector('.hero-stage').textContent).not.toMatch(
      /\d/,
    );
    expect(container.querySelector('.bento-app img').getAttribute('src')).toBe(
      './img/product/app-home.webp',
    );
    // The story retains its original Spanish copy.
    expect(
      [...container.querySelectorAll('.story-card h3')].map(
        (node) => node.textContent,
      ),
    ).toEqual(storySteps.map((step) => step.title));
  });

  it('has a complete English entry for every Spanish key', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
    expect(
      Object.values(en).every(
        (value) => typeof value === 'string' && value.length,
      ),
    ).toBe(true);
  });
});

describe('team portraits', () => {
  it('shows initials until approved photos are listed', () => {
    mount();
    expect(container.querySelectorAll('.team-photo')).toHaveLength(0);
    expect(
      [...container.querySelectorAll('.avatar')].map(
        (node) => node.textContent,
      ),
    ).toEqual(team.map((member) => member[0]));
  });

  it('renders a listed portrait with alt text and falls back when loading fails', () => {
    mount(
      <TeamAvatar
        initials="HK"
        name="Helmut Kurk Sierra"
        slug="helmut"
        photos={['helmut']}
      />,
    );
    const photo = container.querySelector('img');
    expect(photo.getAttribute('src')).toBe('./img/team/helmut.webp');
    expect(photo.alt).toBe('Helmut Kurk Sierra');
    act(() => photo.dispatchEvent(new window.Event('error')));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.avatar').textContent).toBe('HK');
  });
});

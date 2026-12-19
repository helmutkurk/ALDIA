import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App, { HeroMedia, TeamAvatar } from './App.jsx';
import {
  selectSite,
  SiteProvider,
  sites,
  hasSitePhoto,
  regionalPhotoCredits,
} from './sites.js';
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
    ['#/', 'Problemas del espacio público.'],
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
      'Problemas del espacio público.',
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
    expect(document.title).toBe('AlDía — Public space reports');
    expect(container.querySelector('h1').textContent).toBe(
      'Public space problems. Start with a photo.',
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
      'Huecos, andenes, sumideros sin tapa',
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
    expect(container.querySelector('.hero-image').getAttribute('src')).toBe(
      hasSitePhoto(sites.co) ? sites.co.hero : './img/k0-portada.webp',
    );
    expect(container.querySelector('.hero-caption').textContent).toContain(
      hasSitePhoto(sites.co)
        ? 'Foto de la ciudad'
        : 'Imagen ilustrativa de Guatemala',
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
      'Potholes, sidewalks, open drains',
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

  it('keeps Mexico a draft with a provisional city and edition-specific metrics', () => {
    window.history.replaceState(null, '', '/?sitio=mx#/');
    mount();
    expect(container.querySelector('.site-edition').textContent).toContain(
      'México · Ciudad de México · Borrador regional',
    );
    expect(container.querySelector('.hero-subtitle').textContent).toContain(
      'Baches, banquetas, coladeras sin tapa',
    );
    expect(
      [...container.querySelectorAll('.metrics strong')].map(
        (node) => node.textContent,
      ),
    ).toEqual(
      sites.mx.metrics.map((index) => sites.mx.sources[index].metric.value),
    );
  });

  it.each([
    ['gt', 'Tragante', 'Banqueta en mal estado', 'Bache'],
    ['co', 'Sumidero', 'Andén en mal estado', 'Hueco'],
    ['mx', 'Coladera', 'Banqueta en mal estado', 'Bache'],
  ])(
    'renders exactly the six supported categories for %s',
    (code, drain, sidewalk, pothole) => {
      window.history.replaceState(null, '', `/?sitio=${code}#/`);
      mount();
      const section = container.querySelector('#categorias');
      expect(section.querySelector('h2').textContent).toBe(
        '¿Qué puedes reportar?',
      );
      expect(
        [...section.querySelectorAll('h3')].map((node) => node.textContent),
      ).toEqual([
        pothole,
        sidewalk,
        drain,
        code === 'co'
          ? 'Poste de alumbrado / luminaria'
          : code === 'mx'
            ? 'Luminaria / poste de luz'
            : 'Lámpara / poste de luz',
        'Grafiti',
        'Accesibilidad',
      ]);
      expect(
        [...section.querySelectorAll('.category-group')].map(
          (node) => node.textContent,
        ),
      ).toEqual([
        'Movilidad',
        'Movilidad',
        'Servicios',
        'Servicios',
        'Espacio público',
        'Movilidad',
      ]);
      expect(section.querySelectorAll('svg[aria-hidden="true"]').length).toBe(
        6,
      );
      expect(section.textContent).toContain(
        'Estas son las seis categorías que la app admite hoy.',
      );
      expect(container.querySelector('.hero-subtitle').textContent).not.toMatch(
        /basura/,
      );
      expect(container.querySelector('#historia h2').textContent).toContain(
        code === 'co' ? 'Un ejemplo: un hueco' : 'Un ejemplo: un bache',
      );
      expect(container.querySelectorAll('h1').length).toBe(1);
      act(() => languageButton('EN').click());
      expect(
        [...section.querySelectorAll('h3')].map((node) => node.textContent),
      ).toEqual([
        'Pothole',
        'Damaged sidewalk',
        'Drain',
        'Street light',
        'Graffiti',
        'Accessibility',
      ]);
      expect(section.querySelector('.product-note').textContent).toBe(
        'These are the six categories the app supports today.',
      );
    },
  );

  it.each(['gt', 'co', 'mx'])(
    'links all editions from %s while preserving the route and language',
    (code) => {
      window.history.replaceState(
        null,
        '',
        `/?sitio=${code}&idioma=en#/tecnologia`,
      );
      mount();
      const links = [...container.querySelectorAll('.edition-switch-footer a')];
      expect(links.map((link) => link.textContent)).toEqual([
        'Guatemala',
        'Colombia (draft)',
        'Mexico (draft)',
      ]);
      links.forEach((link, index) => {
        const edition = ['gt', 'co', 'mx'][index];
        const url = new URL(link.href);
        expect(url.searchParams.get('sitio')).toBe(edition);
        expect(url.searchParams.get('idioma')).toBe('en');
        expect(url.hash).toBe('#/tecnologia');
        expect(link.getAttribute('aria-current')).toBe(
          edition === code ? 'true' : null,
        );
      });
      expect(document.documentElement.lang).toBe('en');
    },
  );

  it('uses the explicit link language even when local storage is blocked', () => {
    window.history.replaceState(null, '', '/?sitio=mx&idioma=en#/');
    vi.spyOn(window.Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    mount();
    expect(document.documentElement.lang).toBe('en');
    expect(container.querySelector('h1').textContent).toBe(
      'Public space problems. Start with a photo.',
    );
  });

  it.each(
    ['gt', 'co', 'mx'].flatMap((code) =>
      ['es', 'en'].map((language) => [code, language]),
    ),
  )('renders a provided hero credit for %s in %s', (code, language) => {
    window.localStorage.setItem(languageStorageKey, language);
    const credits = {
      [code]: {
        credit: { author: 'Synthetic test credit', license: 'CC0' },
        alt: { es: 'Vista de prueba', en: 'Test view' },
      },
    };
    mount(
      <LanguageProvider>
        <HeroMedia site={sites[code]} credits={credits} available />
      </LanguageProvider>,
    );
    const image = container.querySelector('img');
    expect(image.getAttribute('src')).toBe(sites[code].hero);
    expect(image.alt).toBe(language === 'es' ? 'Vista de prueba' : 'Test view');
    expect(container.querySelector('.hero-caption').textContent).toContain(
      'Synthetic test credit',
    );
    act(() => image.dispatchEvent(new window.Event('error')));
    expect(image.getAttribute('src')).toBe('./img/k0-portada.webp');
    expect(container.querySelector('.hero-caption').textContent).toContain(
      language === 'es'
        ? 'Imagen ilustrativa de Guatemala'
        : 'Guatemala illustration',
    );
    expect(container.textContent).not.toContain('Synthetic test credit');
  });

  it.each(['gt', 'co', 'mx'])(
    'uses the optional real photo metadata for %s when supplied',
    (code) => {
      window.history.replaceState(null, '', `/?sitio=${code}#/`);
      mount();
      const details = regionalPhotoCredits[code];
      const photo = hasSitePhoto(sites[code]);
      expect(container.querySelector('.hero-image').getAttribute('src')).toBe(
        photo ? sites[code].hero : './img/k0-portada.webp',
      );
      if (photo && details) {
        expect(container.querySelector('.hero-image').alt).toBe(details.alt.es);
        expect(container.querySelector('.hero-caption').textContent).toContain(
          details.credit.author,
        );
        act(() => languageButton('EN').click());
        expect(container.querySelector('.hero-image').alt).toBe(details.alt.en);
      } else {
        expect(container.querySelector('.hero-caption').textContent).toContain(
          photo ? 'Foto de la ciudad' : 'Imagen ilustrativa de Guatemala',
        );
      }
    },
  );

  it.each(['co', 'mx'])(
    'never shows Guatemalan law in the %s edition',
    (code) => {
      window.history.replaceState(null, '', `/?sitio=${code}#/`);
      mount();
      for (const route of [
        '#/',
        '#/tecnologia',
        '#/legal/privacidad',
        '#/legal/terminos',
        '#/legal/aviso',
      ]) {
        changeHash(route);
        expect(container.textContent).not.toMatch(
          /LCE|artículo 67|15 %|18 meses|Muniguate/,
        );
      }
    },
  );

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

// Full-page regional copy regression checks — Codex, 2026-12-19.
describe('reviewed edition copy and controls', () => {
  const editions = ['gt', 'co', 'mx'].flatMap((code) =>
    ['es', 'en'].map((language) => [code, language]),
  );
  it.each(editions)(
    'renders grammatical, localized copy for %s/%s',
    (code, language) => {
      window.history.replaceState(
        null,
        '',
        `/?sitio=${code}&idioma=${language}#/`,
      );
      mount();
      const text = container.textContent;
      expect(text).not.toMatch(
        /de la barrio|la barrio|el colonia|del colonia|a la barrio|una barrio|andenes rotas|huecos rotas|la hueco|una hueco|luzs|\{\w+\}/i,
      );
      const categories = container.querySelector('#categorias');
      expect(
        [...categories.querySelectorAll('[data-category]')].map(
          (card) => card.dataset.category,
        ),
      ).toEqual([
        'pothole',
        'sidewalk',
        'open_drain',
        'street_light',
        'graffiti',
        'accessibility',
      ]);
      if (language === 'es') {
        const { government, place } = sites[code].vocabulary;
        expect(
          container.querySelector(
            '.navigation a[href="#/?seccion=municipalidades"]',
          ).textContent,
        ).toBe(government.plural);
        expect(
          container.querySelector('#municipalidades .kicker').textContent,
        ).toBe(`Para ${government.plural.toLowerCase()}`);
        expect(
          container.querySelector('#municipalidades h2').textContent,
        ).toContain(government.singular);
        expect(container.querySelector('.closing h2').textContent).toBe(
          `¿Su ${government.singular} quiere probar AlDía?`,
        );
        expect(
          categories.querySelector('[data-category="accessibility"]')
            .textContent,
        ).toContain(`cruce ${place.ofArticle}`);
        expect(
          categories.querySelector('[data-category="pothole"]').textContent,
        ).toContain(`acceso ${place.toArticle}`);
        expect(
          container.querySelector('.closing p:not(.kicker)').textContent,
        ).toContain(place.indefinite);
        expect(categories.textContent).toContain(
          code === 'co' ? 'Andén' : 'Banqueta',
        );
        for (const heading of container.querySelectorAll('h1,h2,h3')) {
          if (heading.textContent.includes('?'))
            expect(heading.textContent).toContain('¿');
          if (heading.textContent.includes('!'))
            expect(heading.textContent).toContain('¡');
        }
      } else {
        expect(categories.querySelector('h2').textContent).toBe(
          'What can you report?',
        );
        expect(categories.textContent).not.toMatch(
          /banqueta|andén|hueco|tragante|coladera|rampa|grafiti|alumbrado/i,
        );
        expect(container.querySelector('.hero-caption').textContent).toContain(
          'Photo:',
        );
        expect(
          container.querySelector('.hero-caption').textContent,
        ).not.toMatch(/Foto:|vía|recortada|redimensionada/);
        expect(
          container.querySelector('.site-edition').textContent,
        ).not.toMatch(/México|Ciudad de|Borrador/);
      }
      for (const [index, card] of [
        ...container.querySelectorAll('.metrics article'),
      ].entries()) {
        const source = sites[code].sources[sites[code].metrics[index]];
        const details = card.querySelector('details');
        expect(details.open).toBe(false);
        expect(details.querySelector('summary').textContent).toBe(
          language === 'es'
            ? 'Qué mide esta cifra'
            : 'What this figure measures',
        );
        expect(details.querySelector('p').textContent).toBe(
          language === 'es'
            ? (es[source.note] ?? source.note)
            : en[source.note],
        );
        const ref = card.querySelector('.source-ref');
        expect(details.contains(ref)).toBe(false);
        expect(ref.href).toBe(source.url);
        act(() => {
          details.open = true;
        });
        expect(details.open).toBe(true);
      }
    },
  );

  it.each(editions)(
    'preserves section, query and language in header links for %s/%s',
    (code, language) => {
      window.history.replaceState(
        null,
        '',
        `/?sitio=${code}&idioma=${language}&preview=1#/?seccion=municipalidades`,
      );
      mount();
      for (const selector of [
        '.edition-switch-desktop',
        '.edition-switch-mobile',
      ]) {
        const links = [...container.querySelectorAll(`${selector} a`)];
        expect(links.map((link) => link.textContent)).toEqual([
          'GT',
          'CO',
          'MX',
        ]);
        links.forEach((link, index) => {
          const edition = sites[['gt', 'co', 'mx'][index]];
          const url = new URL(link.href);
          expect(url.searchParams.get('sitio')).toBe(edition.code);
          expect(url.searchParams.get('idioma')).toBe(language);
          expect(url.searchParams.get('preview')).toBe('1');
          expect(url.hash).toBe('#/?seccion=municipalidades');
          expect(link.getAttribute('aria-label')).toBe(
            language === 'es'
              ? edition.country
              : (en[edition.country] ?? edition.country),
          );
          expect(link.title).toBe(link.getAttribute('aria-label'));
          expect(link.getAttribute('aria-current')).toBe(
            edition.code === code ? 'true' : null,
          );
        });
      }
      const toggle = container.querySelector('.menu-toggle');
      act(() => toggle.click());
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      const link = container.querySelector('.edition-switch-mobile a');
      act(() => {
        link.focus();
        link.dispatchEvent(
          new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        );
      });
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(toggle);
    },
  );

  it('defines matching translation keys for both languages', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  });
});

it.each([
  ['gt', 'lámparas / postes de luz'],
  ['co', 'postes de alumbrado / luminarias'],
  ['mx', 'luminarias / postes de luz'],
])(
  'uses explicit plural forms for compound vocabulary in %s',
  (code, expected) => {
    function VocabularyProbe() {
      const { t } = useT();
      return <p>{t('lámparas')}</p>;
    }
    mount(
      <SiteProvider site={sites[code]}>
        <LanguageProvider>
          <VocabularyProbe />
        </LanguageProvider>
      </SiteProvider>,
    );
    expect(container.textContent).toBe(expected);
  },
);

describe('localizedMetricValue', () => {
  it('writes Spanish "mil" figures as thousands in English only', async () => {
    const { localizedMetricValue } = await import('./components.jsx');
    expect(localizedMetricValue('724 mil', 'en')).toBe('724,000');
    expect(localizedMetricValue('724 mil', 'es')).toBe('724 mil');
    expect(localizedMetricValue('257,214', 'en')).toBe('257,214');
  });
});

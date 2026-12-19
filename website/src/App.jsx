import { LanguageProvider, useT } from './i18n.jsx';
import {
  SiteProvider,
  selectSite,
  useSite,
  hasSitePhoto,
  sites,
  regionalPhotoCredits,
} from './sites.js';
import { Fragment, useEffect, useRef, useState } from 'react';
import { readConfig } from './config.js';
import { team, teamPhotos } from './content.js';
import { ProductBrowser, ProductPhone, useReveal } from './Product.jsx';
import {
  AppLinks,
  Architecture,
  ConfigLink,
  Municipalities,
  Problem,
  Solution,
  Sources,
  Story,
  Wordmark,
} from './components.jsx';
import Legal, { legalTitles } from './Legal.jsx';
import Technology from './Technology.jsx';
import Categories from './Categories.jsx';

const navigation = [
  ['Historia', 'historia'],
  ['Problema', 'problema'],
  ['Solución', 'solucion'],
  ['Tecnología', 'tecnologia'],
  ['{governmentPlural}', 'municipalidades'],
  ['Equipo', 'equipo'],
];

export function resolveRoute(hash) {
  let [path, query = ''] = hash.replace(/^#/, '').split('?');
  if (path === '/pitch') path = '/';
  const known = [
    '/',
    '/tecnologia',
    ...Object.keys(legalTitles).map((page) => `/legal/${page}`),
  ];
  return {
    path: known.includes(path || '/') ? path || '/' : '/404',
    section: new URLSearchParams(query).get('seccion') || '',
  };
}

function Header({ config }) {
  const { t, language, setLanguage } = useT();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const update = () => setCompact(window.scrollY > 48);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <header className={`site-header ${compact ? 'header-compact' : ''}`}>
      <div className="header-inner">
        <a
          className="wordmark"
          href="#/"
          aria-label={t('AlDía, inicio')}
          onClick={() => setOpen(false)}
        >
          <Wordmark />
        </a>
        <button
          className="menu-toggle"
          aria-label={t(open ? 'Cerrar menú' : 'Menú')}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
        >
          <span className="menu-label">{t(open ? 'Cerrar menú' : 'Menú')}</span>
          <span aria-hidden="true">{open ? ' −' : ' +'}</span>
        </button>
        <nav
          id="main-navigation"
          className={open ? 'navigation navigation-open' : 'navigation'}
          aria-label={t('Navegación principal')}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              document.querySelector('.menu-toggle')?.focus();
            }
          }}
        >
          {navigation.map(([label, section]) => (
            <a
              key={section}
              href={`#/?seccion=${section}`}
              onClick={() => setOpen(false)}
            >
              {t(label)}
            </a>
          ))}
          <EditionSwitcher variant="mobile" />
          <div
            className="mobile-actions"
            onClick={(event) => {
              if (event.target.closest('a')) setOpen(false);
            }}
          >
            <ConfigLink
              url={config.android || config.ios ? '#/?seccion=descargar' : ''}
              className="accent"
            >
              {t('Descargar la app')}
            </ConfigLink>
            <ConfigLink url={config.portal} className="outline">
              {t('Portal municipal')}
            </ConfigLink>
          </div>
        </nav>
        <EditionSwitcher variant="desktop" />
        <div className="language-switch" role="group" aria-label={t('Idioma')}>
          {['es', 'en'].map((code, index) => (
            <Fragment key={code}>
              {index > 0 && <span aria-hidden="true">|</span>}
              <button
                type="button"
                aria-pressed={language === code}
                onClick={() => setLanguage(code)}
              >
                {code.toUpperCase()}
              </button>
            </Fragment>
          ))}
        </div>
        <div className="header-actions">
          <ConfigLink
            url={config.android || config.ios ? '#/?seccion=descargar' : ''}
            className="accent"
          >
            {t('Descargar la app')}
          </ConfigLink>
          <ConfigLink url={config.portal} className="outline">
            {t('Portal municipal')}
          </ConfigLink>
        </div>
      </div>
    </header>
  );
}

function Closing({ config }) {
  const { t } = useT();
  return (
    <div className="closing-inner container">
      <p className="kicker">{t('Sigamos la conversación')}</p>
      <h2>
        {t('¿Su {government}')}{' '}
        <span className="heading-muted">{t('quiere probar AlDía?')}</span>
      </h2>
      <p>
        {t(
          'De una rampa dañada al alumbrado {placeIndefinite}: queremos conectar la evidencia ciudadana con el trabajo municipal. Conozca el proyecto y conversemos sobre una prueba.',
        )}
      </p>
      {config.email && (
        <a className="contact-link" href={`mailto:${config.email}`}>
          {config.email} ↗
        </a>
      )}
      <div id="descargar">
        <AppLinks config={config} />
      </div>
      <p className="closing-note">
        {t(
          'Proyecto en desarrollo. La disponibilidad de cada acceso se indica en sus botones.',
        )}
      </p>
    </div>
  );
}

function Home({ config }) {
  const { t } = useT();
  const site = useSite();
  const root = useRef(null);
  useReveal(root);
  return (
    <div className="home" ref={root}>
      <section className="hero" aria-labelledby="hero-title">
        <HeroMedia site={site} />
        <div className="hero-content container">
          <div className="hero-copy">
            <p className="kicker">{t('De la calle a la solución')}</p>
            <p className="site-edition">
              {t(site.country)} ·{' '}
              {site.city ? t(site.city) : t('Ciudad por definir')}
              {site.draft && <> · {t('Borrador regional')}</>}
            </p>
            <h1 id="hero-title" tabIndex="-1">
              {t('Problemas del espacio público. Una foto para empezar.')}
            </h1>
            <p className="hero-subtitle">
              {t(
                'Baches, banquetas, tragantes sin tapa, alumbrado dañado, grafiti y accesibilidad: envía una foto con ubicación y sigue el estado del reporte. AlDía está en desarrollo; la verificación usa comprobaciones heurísticas.',
              )}
            </p>
            <AppLinks config={config} />
            <a className="hero-story-link" href="#/?seccion=historia">
              {t('Un ejemplo: un bache')}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="hero-stage">
            <div className="hero-portal">
              <ProductBrowser priority />
            </div>
            <div className="hero-phone">
              <ProductPhone priority />
            </div>
            <div className="hero-data hero-data-first">
              <strong>{t('Foto')}</strong>
              <span>{t('El problema y su ubicación')}</span>
            </div>
            <div className="hero-data hero-data-second">
              <strong>{t('Historial')}</strong>
              <span>{t('Decisiones y seguimiento')}</span>
            </div>
          </div>
        </div>
      </section>
      <Categories />
      <section id="historia" className="section story-section">
        <div className="section-heading container">
          <p className="kicker">{t('Una cuadra. Dos posibilidades.')}</p>
          <h2 tabIndex="-1">
            {t('Un ejemplo: un bache')}{' '}
            <span className="heading-muted">
              {t('Una cuadra. Dos posibilidades.')}
            </span>
          </h2>
          <p>
            {t(
              'El problema no termina cuando alguien lo reporta. Sigue esta historia ilustrativa desde el primer aviso hasta el cierre que queremos documentar.',
            )}
          </p>
        </div>
        {site.code !== 'gt' && (
          <p className="container regional-note">
            {t(
              'Historia ilustrativa de Guatemala; no documenta una intervención en esta ciudad.',
            )}
          </p>
        )}
        <Story />
      </section>
      <section id="problema" className="section problem-band">
        <div className="container">
          <Problem />
        </div>
      </section>
      <section id="solucion" className="section container">
        <Solution />
      </section>
      <section id="municipalidades" className="section municipal-band">
        <div className="container">
          <Municipalities config={config} />
        </div>
      </section>
      <section id="tecnologia" className="section technology-band">
        <div className="container">
          <div className="section-heading">
            <p className="kicker">{t('Tecnología con los pies en la calle')}</p>
            <h2>
              {t('Construida para conectar.')}{' '}
              <span className="heading-muted">
                {t('Explicada con claridad.')}
              </span>
            </h2>
            <p>
              {t(
                'App Flutter, API Python y portal municipal JavaScript. Un verificador heurístico comprueba la foto; las decisiones municipales quedan en el historial.',
              )}
            </p>
          </div>
          <Architecture />
          <div className="technology-summary">
            <p>
              {t(
                'Open311 de lectura y exportación CSV ya disponibles. Cuentas nominales, sesiones revocables y fotos sin EXIF. Reconocimiento de imágenes y foto de cierre en desarrollo.',
              )}
            </p>
            <a className="button" href="#/tecnologia">
              {t('Conoce la tecnología ')}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
      <section id="equipo" className="section team-band">
        <div className="container">
          <div className="section-heading">
            <p className="kicker">{t('El equipo')}</p>
            <h2>
              {t('Cuatro personas.')}{' '}
              <span className="heading-muted">
                {t('Un trabajo compartido.')}
              </span>
            </h2>
            <p>
              {t(
                'Un equipo de estudiantes que desarrolla AlDía desde la app hasta la gestión municipal.',
              )}
            </p>
          </div>
          <div className="team-grid">
            {team.map(([initials, name, role, slug]) => (
              <article key={name}>
                <TeamAvatar initials={initials} name={name} slug={slug} />
                <h3>{name}</h3>
                <p>{t(role)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="closing section">
        <Closing config={config} />
      </section>
      <div className="container section source-section">
        <Sources />
      </div>
    </div>
  );
}

// Edition media and navigation — Codex, 2026-12-19.
export function HeroMedia({
  site,
  credits = regionalPhotoCredits,
  available = hasSitePhoto(site),
}) {
  const { t, language } = useT();
  const [failed, setFailed] = useState(false);
  const photo = available && !failed;
  const details = credits[site.code];
  return (
    <>
      <img
        className="hero-image"
        src={photo ? site.hero : './img/k0-portada.webp'}
        alt={
          photo
            ? (details?.alt?.[language] ?? t(site.heroAlt))
            : t(
                'Calle de Guatemala al atardecer, con casas de colores, baches y un volcán al fondo.',
              )
        }
        fetchPriority="high"
        width="1600"
        height="900"
        onError={() => setFailed(true)}
      />
      <p className="hero-caption">
        {t(
          photo
            ? 'Foto de la ciudad · Producto con datos de demostración'
            : 'Imagen ilustrativa de Guatemala · Producto con datos de demostración',
        )}
        {photo && details?.credit && (
          <>
            {' '}
            · {t('Foto:')} {details.credit.author}, {details.credit.license},{' '}
            {t('vía Wikimedia Commons (recortada y redimensionada).')}
          </>
        )}
      </p>
    </>
  );
}

function EditionSwitcher({ variant = 'footer' }) {
  const Element = variant === 'footer' ? 'nav' : 'div';
  const site = useSite();
  const { t, language } = useT();
  return (
    <Element
      className={`edition-switch edition-switch-${variant}`}
      role={variant === 'footer' ? undefined : 'group'}
      aria-label={t('Edición regional')}
    >
      <p className={variant === 'footer' ? 'footer-label' : 'edition-label'}>
        {t(variant === 'footer' ? 'Edición regional' : 'País')}
      </p>
      {Object.values(sites).map((edition) => {
        const query = new URLSearchParams(window.location.search);
        query.set('sitio', edition.code);
        query.set('idioma', language);
        return (
          <a
            key={edition.code}
            href={`?${query}${window.location.hash || '#/'}`}
            aria-current={edition.code === site.code ? 'true' : undefined}
            aria-label={variant === 'footer' ? undefined : t(edition.country)}
            title={t(edition.country)}
          >
            {variant === 'footer'
              ? t(edition.country)
              : edition.code.toUpperCase()}
            {variant === 'footer' && edition.draft && ` (${t('borrador')})`}
          </a>
        );
      })}
    </Element>
  );
}

function Footer({ config }) {
  const { t } = useT();
  return (
    <footer className="footer-shell">
      <div className="site-footer container">
        <div>
          <a className="wordmark" href="#/">
            <Wordmark onDark />
          </a>
          <p>{t('La evidencia sigue. La ciudad avanza.')}</p>
        </div>
        <nav aria-label={t('Navegación del pie')}>
          <p className="footer-label">{t('El proyecto')}</p>
          <a href="#/">{t('Inicio')}</a>
          <a href="#/?seccion=historia">{t('Historia')}</a>
          <a href="#/tecnologia">{t('Tecnología')}</a>
        </nav>
        <nav aria-label={t('Documentos legales')}>
          <p className="footer-label">{t('Legal')}</p>
          <a href="#/legal/privacidad">{t('Privacidad')}</a>
          <a href="#/legal/terminos">{t('Términos de uso')}</a>
          <a href="#/legal/aviso">{t('Aviso legal')}</a>
        </nav>
        <EditionSwitcher />
        <div className="footer-bottom">
          <span>{t('Equipo AlDía')}</span>
          <span>{t('Proyecto en desarrollo')}</span>
          <span>
            {config.email ? (
              <a href={`mailto:${config.email}`}>{config.email}</a>
            ) : (
              t('Contacto pendiente de publicación')
            )}
          </span>
        </div>
      </div>
      <div className="footer-wordmark" aria-hidden="true">
        <Wordmark onDark decorative />
      </div>
    </footer>
  );
}

function AppContent({ config }) {
  const { t, language } = useT();
  const [route, setRoute] = useState(() => resolveRoute(window.location.hash));
  const previousPath = useRef(null);
  useEffect(() => {
    const title =
      route.path === '/'
        ? 'Reportes del espacio público'
        : route.path === '/tecnologia'
          ? 'Tecnología'
          : legalTitles[route.path.split('/')[2]] || 'Página no encontrada';
    document.title = `AlDía — ${t(title)}`;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        t(
          'Reporta problemas del espacio público: baches, banquetas, tragantes, alumbrado, grafiti y accesibilidad. Fotos verificadas y seguimiento municipal.',
        ),
      );
  }, [route.path, language]);

  useEffect(() => {
    const change = () => setRoute(resolveRoute(window.location.hash));
    const repeatAnchor = (event) => {
      const link = event.target.closest('a');
      if (
        link?.getAttribute('href') === window.location.hash &&
        window.location.hash.startsWith('#/')
      ) {
        event.preventDefault();
        change();
      }
    };
    window.addEventListener('hashchange', change);
    document.addEventListener('click', repeatAnchor);
    return () => {
      window.removeEventListener('hashchange', change);
      document.removeEventListener('click', repeatAnchor);
    };
  }, []);
  useEffect(() => {
    const changedPath = previousPath.current !== route.path;
    previousPath.current = route.path;
    const frame = requestAnimationFrame(() => {
      if (changedPath || !route.section) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        document.querySelector('main h1')?.focus({ preventScroll: true });
      }
      if (route.path === '/' && route.section) {
        const target = document.getElementById(route.section);
        if (target && document.querySelector('main')?.contains(target)) {
          const heading = target.querySelector('h2') || target;
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
          target.scrollIntoView({ behavior: 'instant', block: 'start' });
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [route]);
  return (
    <>
      <a
        className="skip-link"
        href="#contenido"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('contenido').focus();
        }}
      >
        {t('Saltar al contenido')}
      </a>
      <Header config={config} />
      <main id="contenido" tabIndex="-1">
        {route.path === '/' ? (
          <Home config={config} />
        ) : route.path === '/tecnologia' ? (
          <Technology />
        ) : route.path.startsWith('/legal/') ? (
          <Legal page={route.path.split('/')[2]} config={config} />
        ) : (
          <section className="container section not-found">
            <h1 tabIndex="-1">{t('Página no encontrada')}</h1>
            <p>{t('El enlace no corresponde a una página de AlDía.')}</p>
            <a className="button" href="#/">
              {t('Volver al inicio')}
            </a>
          </section>
        )}
      </main>
      <Footer config={config} />
    </>
  );
}

export function TeamAvatar({ initials, name, slug, photos = teamPhotos }) {
  const [failed, setFailed] = useState(false);
  return photos.includes(slug) && !failed ? (
    <img
      className="team-photo"
      src={`./img/team/${slug}.webp`}
      alt={name}
      width="512"
      height="512"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="avatar" aria-hidden="true">
      {initials}
    </span>
  );
}

export default function App({ config = readConfig() }) {
  return (
    <SiteProvider site={selectSite()}>
      <LanguageProvider>
        <AppContent config={config} />
      </LanguageProvider>
    </SiteProvider>
  );
}

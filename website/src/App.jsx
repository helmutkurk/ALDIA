import { useEffect, useRef, useState } from 'react';
import { readConfig } from './config.js';
import { team } from './content.js';
import { ProductBrowser, ProductPhone, useReveal } from './Product.jsx';
import {
  AppLinks,
  Architecture,
  Calculator,
  ConfigLink,
  Municipalities,
  Photo,
  Problem,
  Solution,
  Sources,
  SourceRef,
  Story,
} from './components.jsx';
import Legal, { legalTitles } from './Legal.jsx';
import Technology from './Technology.jsx';

const navigation = [
  ['Historia', 'historia'],
  ['Problema', 'problema'],
  ['Solución', 'solucion'],
  ['Tecnología', 'tecnologia'],
  ['Municipalidades', 'municipalidades'],
  ['Equipo', 'equipo'],
];

export function resolveRoute(hash) {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const known = [
    '/',
    '/pitch',
    '/tecnologia',
    ...Object.keys(legalTitles).map((page) => `/legal/${page}`),
  ];
  return {
    path: known.includes(path || '/') ? path || '/' : '/404',
    section: new URLSearchParams(query).get('seccion') || '',
  };
}

function Header({ config, path }) {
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
          aria-label="AlDía, inicio"
          onClick={() => setOpen(false)}
        >
          AlDía<span aria-hidden="true">.</span>
        </a>
        <button
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Cerrar menú' : 'Menú'}
          <span aria-hidden="true">{open ? ' −' : ' +'}</span>
        </button>
        <nav
          id="main-navigation"
          className={open ? 'navigation navigation-open' : 'navigation'}
          aria-label="Navegación principal"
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
              {label}
            </a>
          ))}
          <a
            href="#/pitch"
            aria-current={path === '/pitch' ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            Pitch
          </a>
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
              Descargar la app
            </ConfigLink>
            <ConfigLink url={config.portal} className="outline">
              Portal municipal
            </ConfigLink>
          </div>
        </nav>
        <div className="header-actions">
          <ConfigLink
            url={config.android || config.ios ? '#/?seccion=descargar' : ''}
            className="accent"
          >
            Descargar la app
          </ConfigLink>
          <ConfigLink url={config.portal} className="outline">
            Portal municipal
          </ConfigLink>
        </div>
      </div>
    </header>
  );
}

function Closing({ config }) {
  return (
    <div className="closing-inner container">
      <p className="kicker">Sigamos la conversación</p>
      <h2>
        ¿Su municipalidad{' '}
        <span className="heading-muted">quiere probar AlDía?</span>
      </h2>
      <p>
        Estamos construyendo una forma de conectar la evidencia ciudadana con el
        trabajo municipal. Conozca el proyecto y conversemos sobre una prueba.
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
        Proyecto en desarrollo. La disponibilidad de cada acceso se indica en
        sus botones.
      </p>
    </div>
  );
}

function Home({ config }) {
  const root = useRef(null);
  useReveal(root);
  return (
    <div className="home" ref={root}>
      <section className="hero" aria-labelledby="hero-title">
        <img
          className="hero-image"
          src="./img/k0-portada.webp"
          alt="Calle de Guatemala al atardecer, con casas de colores, baches y un volcán al fondo."
          fetchPriority="high"
          width="1600"
          height="900"
        />
        <div className="hero-content container">
          <div className="hero-copy">
            <p className="kicker">De la calle a la solución</p>
            <h1 id="hero-title" tabIndex="-1">
              Cada reporte de la calle llega verificado. Cada reparación queda
              documentada.
            </h1>
            <p className="hero-subtitle">
              Ese es el horizonte de AlDía: una foto ciudadana, comprobaciones
              automáticas y un historial que su municipalidad puede seguir. La
              verificación funciona con heurísticas; la foto de cierre está en
              desarrollo.
            </p>
            <AppLinks config={config} />
            <a className="hero-story-link" href="#/?seccion=historia">
              Conozca la vida de un bache <span aria-hidden="true">↓</span>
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
              <strong>~537</strong>
              <span>
                puntos de bacheo al mes <SourceRef number={2} />
              </span>
            </div>
            <div className="hero-data hero-data-second">
              <strong>15 %</strong>
              <span>
                de garantía por 18 meses <SourceRef number={1} />
              </span>
            </div>
            <div className="hero-data hero-data-third">
              <strong>178,886</strong>
              <span>
                atenciones en 2025 <SourceRef number={3} />
              </span>
            </div>
          </div>
        </div>
        <p className="hero-caption">
          Imagen ilustrativa · Producto con datos de demostración
        </p>
      </section>
      <section id="historia" className="section story-section">
        <div className="section-heading container">
          <p className="kicker">Una cuadra. Dos posibilidades.</p>
          <h2 tabIndex="-1">
            La vida de un bache.{' '}
            <span className="heading-muted">
              Una cuadra. Dos posibilidades.
            </span>
          </h2>
          <p>
            El problema no termina cuando alguien lo reporta. Siga esta historia
            ilustrativa desde el primer aviso hasta el cierre que queremos
            documentar.
          </p>
        </div>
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
            <p className="kicker">Tecnología con los pies en la calle</p>
            <h2>
              Construida para conectar.{' '}
              <span className="heading-muted">Explicada con claridad.</span>
            </h2>
            <p>
              App Flutter, API Python y portal municipal JavaScript. Un
              verificador heurístico comprueba la foto; las decisiones
              municipales quedan en el historial.
            </p>
          </div>
          <Architecture />
          <div className="technology-summary">
            <p>
              Open311 de lectura y exportación CSV ya disponibles. Cuentas
              nominales, sesiones revocables y fotos sin EXIF. Reconocimiento de
              imágenes y foto de cierre en desarrollo.
            </p>
            <a className="button" href="#/tecnologia">
              Conozca la tecnología <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
      <section id="equipo" className="section team-band">
        <div className="container">
          <div className="section-heading">
            <p className="kicker">El equipo</p>
            <h2>
              Cuatro personas.{' '}
              <span className="heading-muted">Un trabajo compartido.</span>
            </h2>
            <p>
              Un equipo de estudiantes que desarrolla AlDía desde la app hasta
              la gestión municipal.
            </p>
          </div>
          <div className="team-grid">
            {team.map(([initials, name, role]) => (
              <article key={name}>
                <span className="avatar" aria-hidden="true">
                  {initials}
                </span>
                <h3>{name}</h3>
                <p>{role}</p>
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

function Pitch({ config }) {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  const total = 8;
  function navigateTo(index) {
    const blocks = root.current.querySelectorAll('[data-pitch-block]');
    const block = blocks[Math.max(0, Math.min(total - 1, index))];
    const heading = block.querySelector('h1, h2');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
    block.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    });
    setActive(Math.max(0, Math.min(total - 1, index)));
  }
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length)
          setActive(
            Number(visible[visible.length - 1].target.dataset.pitchBlock),
          );
      },
      { rootMargin: '-15% 0px -65% 0px', threshold: 0 },
    );
    root.current
      .querySelectorAll('[data-pitch-block]')
      .forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, []);
  function onKeyDown(event) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.target.closest(
        'input, textarea, select, button, a, [contenteditable="true"]',
      )
    )
      return;
    const forward = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(event.key);
    const back = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key);
    if (!forward && !back) return;
    event.preventDefault();
    navigateTo(active + (forward ? 1 : -1));
  }
  return (
    <div className="pitch" ref={root} onKeyDown={onKeyDown}>
      <div className="pitch-controls">
        <span>
          Pitch público · {active + 1} de {total}
        </span>
        <progress
          aria-label="Avance de la presentación"
          max={total}
          value={active + 1}
        />
        <button
          className="small-button"
          disabled={active === 0}
          onClick={() => navigateTo(active - 1)}
          aria-label="Bloque anterior"
        >
          ←
        </button>
        <button
          className="small-button"
          disabled={active === total - 1}
          onClick={() => navigateTo(active + 1)}
          aria-label="Bloque siguiente"
        >
          →
        </button>
      </div>
      <section className="pitch-block container" data-pitch-block="0">
        <p className="kicker">AlDía · Presentación pública</p>
        <h1 tabIndex="-1">
          La calle avisa.
          <br />
          La evidencia debe llegar.
        </h1>
        <p className="lead">
          Reportes ciudadanos, comprobaciones automáticas y seguimiento
          municipal.
        </p>
        <p className="keyboard-hint">
          Use las flechas o AvPág / RePág para cambiar de bloque. Los controles
          de la calculadora conservan sus teclas habituales.
        </p>
        <Problem />
      </section>
      <section className="pitch-block idea-band" data-pitch-block="1">
        <div className="container">
          <p className="kicker">La idea en una frase</p>
          <h2 tabIndex="-1">
            Menos visitas de verificación y garantías que sí se cobran
          </h2>
          <p className="lead">
            Es la hipótesis que queremos poner a prueba: evidencia útil desde el
            primer reporte y un historial que permita documentar lo que vuelve a
            fallar.
          </p>
          <p>
            El ahorro y la recuperación no están medidos. El cobro de garantías
            depende de las condiciones del contrato, de la evidencia y del
            procedimiento aplicable.
          </p>
        </div>
      </section>
      <section className="pitch-block container" data-pitch-block="2">
        <p className="kicker">La misma cuadra</p>
        <h2 tabIndex="-1">La vida de un bache</h2>
        <div className="pitch-story">
          <div>
            <h3>Hoy</h3>
            <p>
              Bache, visita, parche. Si vuelve a fallar, hace falta reconstruir
              qué pasó.
            </p>
            <div className="pitch-film">
              {[0, 1, 2, 3].map((frame) => (
                <Photo frame={frame} key={frame} />
              ))}
            </div>
          </div>
          <div>
            <h3>Con AlDía</h3>
            <p>
              Foto ciudadana → comprobaciones → portal e historial → cierre con
              foto y fecha como objetivo en desarrollo.
            </p>
            <div className="pitch-film">
              {[4, 5].map((frame) => (
                <Photo frame={frame} key={frame} />
              ))}
            </div>
            <p className="muted">
              Las escenas son ilustrativas. La foto de cierre todavía no se
              puede cargar como evidencia separada.
            </p>
          </div>
        </div>
      </section>
      <section className="pitch-block solution-band" data-pitch-block="3">
        <div className="container">
          <Solution />
        </div>
      </section>
      <section className="pitch-block container" data-pitch-block="4">
        <Municipalities config={config} />
      </section>
      <section className="pitch-block calculator-band" data-pitch-block="5">
        <div className="container">
          <Calculator />
        </div>
      </section>
      <section className="pitch-block container" data-pitch-block="6">
        <p className="kicker">Un piloto para aprender</p>
        <h2 tabIndex="-1">
          Una o dos zonas.
          <br />
          Tres meses de evidencia.
        </h2>
        <p className="lead">
          Una prueba acotada permitiría medir el cambio frente al proceso
          habitual, revisar los rechazos y ajustar el flujo con el personal
          municipal.
        </p>
        <ul className="pilot-metrics">
          <li>Visitas de verificación evitadas</li>
          <li>Tiempos de atención y resolución</li>
          <li>Rechazos del verificador y sus motivos</li>
          <li>Reparaciones que vuelven a fallar</li>
        </ul>
        <p>
          El protocolo de medición, la protección de datos y el registro de
          evidencia de cierre deben definirse antes de iniciar. El seguimiento
          de garantías puede requerir un horizonte mayor que el piloto.
        </p>
      </section>
      <section className="pitch-block closing" data-pitch-block="7">
        <Closing config={config} />
      </section>
      <div className="container section">
        <Sources />
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer-shell">
      <div className="site-footer container">
        <div>
          <a className="wordmark" href="#/">
            AlDía<span aria-hidden="true">.</span>
          </a>
          <p>La evidencia sigue. La ciudad avanza.</p>
        </div>
        <nav aria-label="Navegación del pie">
          <p className="footer-label">El proyecto</p>
          <a href="#/">Inicio</a>
          <a href="#/?seccion=historia">Historia</a>
          <a href="#/tecnologia">Tecnología</a>
          <a href="#/pitch">Pitch</a>
        </nav>
        <nav aria-label="Documentos legales">
          <p className="footer-label">Legal</p>
          <a href="#/legal/privacidad">Privacidad</a>
          <a href="#/legal/terminos">Términos de uso</a>
          <a href="#/legal/aviso">Aviso legal</a>
        </nav>
        <div className="footer-bottom">
          <span>© 2026 Equipo AlDía</span>
          <span>Proyecto en desarrollo</span>
        </div>
      </div>
      <div className="footer-wordmark" aria-hidden="true">
        AlDía<span>.</span>
      </div>
    </footer>
  );
}

export default function App({ config = readConfig() }) {
  const [route, setRoute] = useState(() => resolveRoute(window.location.hash));
  const previousPath = useRef(null);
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
    const title =
      route.path === '/'
        ? 'De la calle a la solución'
        : route.path === '/pitch'
          ? 'Pitch público'
          : route.path === '/tecnologia'
            ? 'Tecnología'
            : legalTitles[route.path.split('/')[2]] || 'Página no encontrada';
    document.title = `AlDía — ${title}`;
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
        Saltar al contenido
      </a>
      <Header config={config} path={route.path} />
      <main id="contenido" tabIndex="-1">
        {route.path === '/' ? (
          <Home config={config} />
        ) : route.path === '/pitch' ? (
          <Pitch config={config} />
        ) : route.path === '/tecnologia' ? (
          <Technology />
        ) : route.path.startsWith('/legal/') ? (
          <Legal page={route.path.split('/')[2]} config={config} />
        ) : (
          <section className="container section not-found">
            <h1 tabIndex="-1">Página no encontrada</h1>
            <p>El enlace no corresponde a una página de AlDía.</p>
            <a className="button" href="#/">
              Volver al inicio
            </a>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

import { useEffect, useId, useRef, useState } from 'react';
import { frames, sources, states, storySteps } from './content.js';
import wordmarkOnDark from './assets/aldia-wordmark-on-dark.svg';
import wordmarkOnLight from './assets/aldia-wordmark-on-light.svg';
import { BeforeAfter, ProductBrowser, ProductPhone } from './Product.jsx';
import {
  annualVisitSavings,
  documentedRecovery,
  quetzales,
} from './calculator.js';

export function Wordmark({ onDark = false, decorative = false }) {
  const logo = (
    <img
      src={onDark ? wordmarkOnDark : wordmarkOnLight}
      alt={decorative ? '' : 'AlDía'}
      width="368"
      height="116"
    />
  );
  return onDark ? (
    logo
  ) : (
    <picture>
      <source media="(prefers-color-scheme: dark)" srcSet={wordmarkOnDark} />
      {logo}
    </picture>
  );
}

export function ConfigLink({ url, children, className = '' }) {
  const id = useId();
  if (url)
    return (
      <a className={`button ${className}`} href={url}>
        {children}
        <span aria-hidden="true"> ↗</span>
      </a>
    );
  return (
    <span className="unavailable">
      <button
        className={`button ${className}`}
        disabled
        aria-disabled="true"
        aria-describedby={id}
      >
        <span>{children}</span>
        <span className="availability-badge">Próximamente</span>
      </button>
      <span id={id} className="visually-hidden">
        {children}: enlace aún no disponible.
      </span>
    </span>
  );
}

export function AppLinks({ config }) {
  return (
    <div className="actions">
      <ConfigLink url={config.android} className="accent">
        Descargar para Android
      </ConfigLink>
      <ConfigLink url={config.ios}>Descargar para iOS</ConfigLink>
      <ConfigLink url={config.portal} className="outline">
        Portal municipal
      </ConfigLink>
    </div>
  );
}

export function Photo({ frame, className = '' }) {
  const { file, alt } = frames[frame];
  return (
    <figure className={`photo ${className}`}>
      <img
        src={`./img/${file}.webp`}
        alt={alt}
        loading="lazy"
        width="1600"
        height="900"
      />
      <figcaption>Imagen ilustrativa</figcaption>
    </figure>
  );
}

export function SourceRef({ number }) {
  const source = sources[number - 1];
  return (
    <a
      className="source-ref"
      href={source.url}
      aria-label={`Fuente ${number}: ${source.title}`}
    >
      [{number}]
    </a>
  );
}

export function Sources() {
  return (
    <aside className="sources" aria-label="Fuentes públicas">
      <h2>Fuentes y alcance de las cifras</h2>
      <ol>
        {sources.map((source) => (
          <li key={source.title}>
            <a href={source.url}>{source.title}</a>
            <p>{source.note}</p>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function Story() {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let observer;
    function connect() {
      observer?.disconnect();
      if (motion.matches || !('IntersectionObserver' in window)) {
        setEnhanced(false);
        return;
      }
      setEnhanced(true);
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((entry) => entry.isIntersecting);
          if (visible.length)
            setActive(Number(visible[visible.length - 1].target.dataset.step));
        },
        { rootMargin: '-30% 0px -35% 0px', threshold: 0 },
      );
      root.current
        .querySelectorAll('[data-step]')
        .forEach((step) => observer.observe(step));
    }
    connect();
    motion.addEventListener('change', connect);
    return () => {
      observer?.disconnect();
      motion.removeEventListener('change', connect);
    };
  }, []);
  const currentFrame = storySteps[active].frame;
  return (
    <div ref={root} className={`story ${enhanced ? 'story-enhanced' : ''}`}>
      <div className="story-visual">
        <figure className="story-stack">
          <div className="frame-stack">
            {frames.map((frame, index) => (
              <img
                key={frame.file}
                src={`./img/${frame.file}.webp`}
                width="1600"
                height="900"
                loading="lazy"
                alt={index === currentFrame ? frame.alt : ''}
                aria-hidden={index !== currentFrame}
                className={index === currentFrame ? 'frame-visible' : ''}
              />
            ))}
          </div>
          <figcaption>
            Imagen ilustrativa{' '}
            <span aria-hidden="true">· {storySteps[active].phase}</span>
          </figcaption>
        </figure>
        <div className="story-trace" aria-hidden="true">
          <span>{storySteps[active].phase}</span>
          <span className="story-progress">
            {storySteps.map((step, index) => (
              <i
                key={step.title}
                className={index === active ? 'current' : ''}
              />
            ))}
          </span>
          <span>{String(active + 1).padStart(2, '0')} / 08</span>
        </div>
      </div>
      <div className="story-steps">
        {storySteps.map((step, index) => (
          <article
            data-step={index}
            key={step.title}
            className={`story-step ${active === index ? 'step-active' : ''}`}
          >
            <div className="story-card">
              <p className="phase">
                <span className="story-step-number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {step.phase}
              </p>
              <h3>{step.title}</h3>
              <p>
                {step.text.replace(' [2]', '')}
                {index === 1 && (
                  <>
                    {' '}
                    <SourceRef number={2} />
                  </>
                )}
              </p>
            </div>
            <Photo frame={step.frame} className="static-frame" />
          </article>
        ))}
      </div>
    </div>
  );
}

export function Problem() {
  return (
    <>
      <div className="section-heading">
        <p className="kicker">El problema</p>
        <h2>
          Reportar es el inicio.{' '}
          <span className="heading-muted">La evidencia debe seguir.</span>
        </h2>
        <p>
          Recibir una solicitud, comprobarla y saber qué pasó después son
          trabajos distintos.
        </p>
      </div>
      <div className="metrics">
        <article>
          <strong>~537</strong>
          <h3>puntos de bacheo al mes</h3>
          <p>
            Promedio publicado para la capital, de noviembre de 2025 a enero de
            2026. <SourceRef number={2} />
          </p>
        </article>
        <article>
          <strong>15 %</strong>
          <h3>de garantía de conservación</h3>
          <p>
            Sobre el valor original del contrato; 18 meses de responsabilidad
            desde la recepción de la obra, según la LCE.{' '}
            <SourceRef number={1} />
          </p>
        </article>
        <article>
          <strong>178,886</strong>
          <h3>atenciones en 2025</h3>
          <p>
            Por los canales del Call Center de Atención al Vecino. Incluye
            distintos servicios, no solo baches. <SourceRef number={3} />
          </p>
        </article>
        <article>
          <strong>13–52 %</strong>
          <h3>de parches con fallas</h3>
          <p>
            A los 18 meses, según el material en ensayos citados de EE. UU. Es
            contexto técnico, no una tasa de Guatemala. <SourceRef number={5} />{' '}
            <SourceRef number={6} />
          </p>
        </article>
      </div>
      <div className="market-gap">
        <h3>El espacio que queremos cubrir</h3>
        <p>
          El 1551 y las apps de reporte permiten avisar. El proceso de la
          capital incluye verificación en campo. AlDía busca añadir
          comprobaciones automáticas de la evidencia y conservar un vínculo
          entre reporte, decisiones y reparación.
        </p>
        <p>
          <a href="https://seeclickfix.com/">SeeClickFix</a> y{' '}
          <a href="https://fixmystreet.org/">FixMyStreet</a> gestionan reportes.
          La verificación automática de fotos no está documentada en las
          presentaciones públicas consultadas; esto no es una auditoría de todas
          sus funciones. El antes/después en AlDía todavía está en desarrollo.
        </p>
      </div>
    </>
  );
}

export function Solution() {
  return (
    <>
      <div className="section-heading">
        <p className="kicker">La solución</p>
        <h2>
          De una foto{' '}
          <span className="heading-muted">a un seguimiento claro.</span>
        </h2>
      </div>
      <div className="solution-grid">
        <article className="card bento-card bento-portal">
          <span className="bento-index">01 / Gestión municipal</span>
          <h3>Portal municipal</h3>
          <p>
            Mapa, asignación manual, roles e historial para que el personal
            organice el trabajo y deje constancia de sus decisiones.
          </p>
          <a
            className="bento-more"
            href="#/?seccion=municipalidades"
            aria-label="Conoce el portal municipal"
          >
            ↗
          </a>
          <div className="bento-product">
            <ProductBrowser />
          </div>
        </article>
        <article className="card bento-card bento-app">
          <span className="bento-index">02 / Desde la calle</span>
          <h3>App ciudadana</h3>
          <p>
            Foto, ubicación del problema, categoría y una descripción opcional.
            Puedes consultar el estado de tu reporte.
          </p>
          <a
            className="bento-more"
            href="#/?seccion=descargar"
            aria-label="Disponibilidad de la app ciudadana"
          >
            ↗
          </a>
          <div className="bento-product">
            <ProductPhone screen="app-report" />
          </div>
        </article>
        <article className="card bento-card bento-verifier">
          <span className="bento-index">03 / Evidencia primero</span>
          <h3>Verificador automático</h3>
          <p>
            Comprobaciones heurísticas de calidad, lugar y frescura declarados;
            búsqueda de duplicados en la API.
          </p>
          <a
            className="bento-more"
            href="#/tecnologia"
            aria-label="Cómo funciona el verificador"
          >
            ↗
          </a>
          <ul
            className="verification-checks"
            aria-label="Cuatro comprobaciones disponibles"
          >
            {[
              'Calidad de la foto',
              'Ubicación declarada',
              'Antigüedad declarada',
              'Duplicados · en la API',
            ].map((check) => (
              <li key={check}>
                <span aria-hidden="true">✓</span>
                <span>
                  {check}
                  <small>Disponible</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="bento-note">
            La categoría se valida como opción admitida: el reconocimiento de
            imágenes está en desarrollo.
          </p>
        </article>
        <article className="card bento-card bento-comparison">
          <span className="bento-index">04 / La misma cuadra</span>
          <h3>Antes y después</h3>
          <p>
            Objetivo en desarrollo: reunir foto inicial, foto de cierre y fecha.
            Hoy ya existen la foto inicial y el historial de estados y fechas.
          </p>
          <BeforeAfter />
        </article>
        <article className="card bento-card bento-export">
          <span className="bento-index">05 / Datos que conectan</span>
          <h3>Open311 y exportación</h3>
          <p>
            Lectura de reportes verificados y exportación CSV. El envío por
            entidad y la integración operativa requieren desarrollo.
          </p>
          <a
            className="bento-more"
            href="#/tecnologia"
            aria-label="Alcance de Open311 y la exportación"
          >
            ↗
          </a>
          <div className="bento-product">
            <ProductBrowser screen="portal-stats" />
          </div>
        </article>
      </div>
      <p className="product-note">
        Capturas reales del producto con datos de demostración. Las cifras de
        las pantallas no representan resultados de AlDía.
      </p>
      <div className="status-panel">
        <h3>El estado se lee, también sin color.</h3>
        <ul className="states">
          {states.map(([word, color]) => (
            <li key={word}>
              <span
                className={`status-dot state-${color}`}
                aria-hidden="true"
              />
              {word}
            </li>
          ))}
        </ul>
        <p className="muted">
          «Verificado» significa que pasó las comprobaciones disponibles. No
          prueba la autenticidad de la escena ni sustituye una inspección
          técnica.
        </p>
      </div>
    </>
  );
}

export function Municipalities({ config }) {
  return (
    <div className="municipal-layout">
      <div>
        <p className="kicker">Para municipalidades</p>
        <h2>
          El trabajo tiene{' '}
          <span className="heading-muted">responsable e historial.</span>
        </h2>
        <p>
          El portal reúne los reportes para que su equipo decida qué atender, a
          quién asignarlo y cómo comunicar el avance.
        </p>
        <ConfigLink url={config.portal}>Portal municipal</ConfigLink>
      </div>
      <div className="municipal-product">
        <ProductBrowser screen="portal-triage" />
        <div className="municipal-phone">
          <ProductPhone screen="app-explore" />
        </div>
        <p className="product-note">
          Del mapa ciudadano a la cola municipal · Datos de demostración.
        </p>
      </div>
      <ol className="workflow">
        <li>
          <span className="feature-state">Disponible hoy</span>
          <h3>Asignación manual y cuentas nominales</h3>
          <p>
            Operador, supervisor y administrador, con permisos distintos e
            historial de cambios. El administrador gestiona cuentas mediante la
            API.
          </p>
        </li>
        <li>
          <span className="feature-state">En desarrollo</span>
          <h3>Reglas por zona y categoría</h3>
          <p>
            El objetivo es orientar el reparto de trabajo según el territorio y
            el tipo de problema. Hoy la asignación es manual.
          </p>
        </li>
        <li>
          <span className="feature-state">
            Lectura disponible · envío en desarrollo
          </span>
          <h3>Integración con sus sistemas</h3>
          <p>
            Open311 GeoReport v2 permite consultar reportes verificados. El
            envío por entidad y la integración operativa requieren desarrollo.
          </p>
        </li>
      </ol>
    </div>
  );
}

export function Architecture() {
  return (
    <figure className="architecture">
      <figcaption>Cómo se conecta AlDía</figcaption>
      <div
        className="architecture-flow"
        aria-label="La app envía a la API; la API consulta al verificador. El portal intercambia datos con la API. Open311 expone lecturas para sistemas municipales."
      >
        <div className="arch-row">
          <span className="arch-node">
            App ciudadana
            <small>
              <code>Flutter</code> · Android / iOS
            </small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            →
          </span>
          <span className="arch-node">
            API
            <small>
              <code>FastAPI</code> · Python
            </small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            →
          </span>
          <span className="arch-node">
            Verificador<small>Python · heurísticas</small>
          </span>
        </div>
        <div className="arch-row">
          <span className="arch-node">
            Portal municipal<small>JavaScript · Vite · Leaflet</small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            ↔
          </span>
          <span className="arch-node">
            API<small>Reportes e historial</small>
          </span>
        </div>
        <div className="arch-row">
          <span className="arch-node">
            <code>Open311</code>
            <small>GeoReport v2 · lectura</small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            →
          </span>
          <span className="arch-node">
            Sistemas municipales<small>Consumo por integrar</small>
          </span>
        </div>
      </div>
    </figure>
  );
}

export function Calculator() {
  const [visits, setVisits] = useState(537);
  const [cost, setCost] = useState(70);
  const [avoided, setAvoided] = useState(30);
  const [area, setArea] = useState(1000);
  const [recovered, setRecovered] = useState(25);
  return (
    <div className="calculator">
      <p className="feature-state">Estimación</p>
      <h2>Explora tus propios supuestos.</h2>
      <p>
        Esto es un escenario ajustable. No son resultados medidos de AlDía ni
        una promesa de recuperación de garantías.
      </p>
      <div className="calculator-grid">
        <div className="card">
          <h3>Visitas de verificación</h3>
          <label htmlFor="visits">Visitas por mes</label>
          <input
            id="visits"
            type="number"
            min="0"
            max="100000"
            step="1"
            value={visits}
            onChange={(event) =>
              setVisits(
                Math.min(100000, Math.max(0, Number(event.target.value))),
              )
            }
          />
          <p className="field-note">
            537 es una referencia de puntos de bacheo, usada aquí como supuesto
            de visitas. <SourceRef number={2} />
          </p>
          <label htmlFor="cost">
            Costo por visita: {quetzales(cost)} <span>(Estimación)</span>
          </label>
          <input
            id="cost"
            type="range"
            min="36"
            max="120"
            value={cost}
            onChange={(event) => setCost(Number(event.target.value))}
          />
          <p className="range-ends">Q36–120 por visita · supuesto ajustable</p>
          <label htmlFor="avoided">Visitas evitadas: {avoided} %</label>
          <input
            id="avoided"
            type="range"
            min="10"
            max="50"
            value={avoided}
            onChange={(event) => setAvoided(Number(event.target.value))}
          />
          <p className="range-ends">10–50 % · supuesto ajustable</p>
          <div
            className="calculation-result"
            aria-live="polite"
            aria-atomic="true"
          >
            <span>Ahorro estimado en 12 meses</span>
            <output>
              {quetzales(annualVisitSavings(visits, cost, avoided))}
            </output>
            <small>
              {visits} × Q{cost} × {avoided} % × 12 meses
            </small>
          </div>
        </div>
        <div className="card">
          <h3>Reparaciones documentadas</h3>
          <label htmlFor="area">Metros cuadrados documentados</label>
          <input
            id="area"
            type="number"
            min="0"
            max="1000000"
            step="1"
            value={area}
            onChange={(event) =>
              setArea(
                Math.min(1000000, Math.max(0, Number(event.target.value))),
              )
            }
          />
          <p className="field-note">
            Referencia de obra: Q378.71/m², calculada a partir de un contrato
            publicado. <SourceRef number={4} />
          </p>
          <label htmlFor="recovered">Porcentaje cobrado: {recovered} %</label>
          <input
            id="recovered"
            type="range"
            min="25"
            max="50"
            value={recovered}
            onChange={(event) => setRecovered(Number(event.target.value))}
          />
          <p className="range-ends">
            25–50 % del valor documentado · supuesto ajustable
          </p>
          <p className="field-note">
            Escenario ilustrativo de recuperación de reparaciones durante el
            período de responsabilidad de 18 meses. No representa el monto legal
            de la fianza, que es el 15 % del contrato, ni acredita que un cobro
            proceda. <SourceRef number={1} />
          </p>
          <div
            className="calculation-result"
            aria-live="polite"
            aria-atomic="true"
          >
            <span>Recuperación estimada · escenario de garantía</span>
            <output>{quetzales(documentedRecovery(area, recovered))}</output>
            <small>
              {area} m² × Q378.71/m² × {recovered} %
            </small>
          </div>
        </div>
      </div>
      <p className="estimate-note">
        Estimaciones; el ahorro real se medirá en un piloto. No se suman:
        horizontes distintos.
      </p>
    </div>
  );
}

import { useT } from './i18n.jsx';
import { useSite } from './sites.js';
import { useEffect, useId, useRef, useState } from 'react';
import { frames, sources, states, storySteps } from './content.js';
import wordmarkOnDark from './assets/aldia-wordmark-on-dark.svg';
import wordmarkOnLight from './assets/aldia-wordmark-on-light.svg';
import {
  BeforeAfter,
  ProductBrowser,
  ProductPhone,
  PhoneFrame,
} from './Product.jsx';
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
  const { t } = useT();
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
        <span className="availability-badge">{t('Próximamente')}</span>
      </button>
      <span id={id} className="visually-hidden">
        {children}
        {t(': enlace aún no disponible.')}
      </span>
    </span>
  );
}

export function AppLinks({ config }) {
  const { t } = useT();
  return (
    <div className="actions">
      <ConfigLink url={config.android} className="accent">
        {t('Descargar para Android')}
      </ConfigLink>
      <ConfigLink url={config.ios}>{t('Descargar para iOS')}</ConfigLink>
      <ConfigLink url={config.portal} className="outline">
        {t('Portal municipal')}
      </ConfigLink>
    </div>
  );
}

export function Photo({ frame, className = '' }) {
  const { t } = useT();
  const { file, alt } = frames[frame];
  return (
    <figure className={`photo ${className}`}>
      <img
        src={`./img/${file}.webp`}
        alt={t(alt)}
        loading="lazy"
        width="1600"
        height="900"
      />
      <figcaption>{t('Imagen ilustrativa')}</figcaption>
    </figure>
  );
}

export function SourceRef({ number, source = sources[number - 1] }) {
  const { t } = useT();
  return (
    <a
      className="source-ref"
      href={source.url}
      aria-label={t('Fuente {number}: {title}', {
        number,
        title: t(source.title, {}, false),
      })}
    >
      [{number}]
    </a>
  );
}

export function Sources() {
  const { t } = useT();
  const site = useSite();
  const references = site.sources;
  if (!references.length) return null;
  return (
    <aside className="sources" aria-label={t('Fuentes públicas')}>
      <h2>{t('Fuentes y alcance de las cifras')}</h2>
      <ol>
        {references.map((source, index) => (
          <li
            key={source.title}
            value={site.code !== 'gt' ? index + 1 : sources.indexOf(source) + 1}
          >
            <a href={source.url}>{t(source.title, {}, false)}</a>
            <p>{t(source.note, {}, false)}</p>
          </li>
        ))}
      </ol>
    </aside>
  );
}

export function Story() {
  const { t } = useT();
  const site = useSite();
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
                alt={index === currentFrame ? t(frame.alt) : ''}
                aria-hidden={index !== currentFrame}
                className={index === currentFrame ? 'frame-visible' : ''}
              />
            ))}
          </div>
          <figcaption>
            {t('Imagen ilustrativa')}{' '}
            <span aria-hidden="true">· {t(storySteps[active].phase)}</span>
          </figcaption>
        </figure>
        <div className="story-trace" aria-hidden="true">
          <span>{t(storySteps[active].phase)}</span>
          <span className="story-progress">
            {storySteps.map((step, index) => (
              <i
                key={t(step.title)}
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
            key={t(step.title)}
            className={`story-step ${active === index ? 'step-active' : ''}`}
          >
            <div className="story-card">
              <p className="phase">
                <span className="story-step-number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {t(step.phase)}
              </p>
              <h3>{t(step.title)}</h3>
              <p>
                {t(
                  site.code !== 'gt' && index === 1
                    ? 'Revisar el lugar y la evidencia permite comprender el problema antes de intervenir. Esta historia es ilustrativa.'
                    : step.text,
                ).replace(' [2]', '')}
                {index === 1 && site.code === 'gt' && (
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

// Spanish sources write thousands as "645 mil"; English readers get 645,000.
export function localizedMetricValue(value, language) {
  return language === 'en' ? value.replace(/^(\d+) mil$/, '$1,000') : value;
}

export function Problem() {
  const { t, language } = useT();
  const site = useSite();
  return (
    <>
      <div className="section-heading">
        <p className="kicker">{t('El problema')}</p>
        <h2>
          {t('Reportar es el inicio.')}{' '}
          <span className="heading-muted">
            {t('La evidencia debe seguir.')}
          </span>
        </h2>
        <p>
          {t(
            'Banquetas en mal estado, tragantes sin tapa o rampas dañadas necesitan atención. Recibir el reporte, comprobarlo y saber qué pasó después son trabajos distintos.',
          )}
        </p>
      </div>
      <div
        className="metrics"
        aria-label={t('Reportes urbanos y contexto local')}
      >
        {site.metrics.length ? (
          site.metrics.map((sourceIndex) => {
            const source = site.sources[sourceIndex];
            return (
              <article key={source.url}>
                <p className="metric-context">
                  {t(
                    source.context ??
                      (source === sources[1]
                        ? 'Ejemplo: baches en Ciudad de Guatemala'
                        : 'Atención ciudadana en Ciudad de Guatemala'),
                  )}
                </p>
                <strong>
                  {localizedMetricValue(source.metric.value, language)}
                </strong>
                <h3>{t(source.metric.label, {}, false)}</h3>
                <details>
                  <summary>{t('Qué mide esta cifra')}</summary>
                  <p>{t(source.note, {}, false)}</p>
                </details>
                <SourceRef
                  source={source}
                  number={
                    site.code !== 'gt'
                      ? sourceIndex + 1
                      : sources.indexOf(source) + 1
                  }
                />
              </article>
            );
          })
        ) : (
          <article className="metrics-general">
            <h3>{t('Cada problema necesita seguimiento')}</h3>
            <p>
              {t(
                'Recibir el reporte, revisar su evidencia y documentar las decisiones. Las cifras locales se publicarán cuando tengan una fuente verificable.',
              )}
            </p>
          </article>
        )}
      </div>
      <div className="market-gap">
        <h3>{t('El espacio que queremos cubrir')}</h3>
        <p>
          {t(
            'AlDía conecta reportes de baches, banquetas, tragantes, alumbrado, grafiti y accesibilidad con el trabajo municipal: revisar la evidencia, organizar la atención y conservar las decisiones.',
          )}
        </p>
        <p>
          {t(
            'La verificación no sustituye una inspección técnica. El antes y después con foto de cierre sigue en desarrollo.',
          )}
        </p>
      </div>
    </>
  );
}

export function Solution() {
  const { t } = useT();
  return (
    <>
      <div className="section-heading">
        <p className="kicker">{t('La solución')}</p>
        <h2>
          {t('De una foto')}{' '}
          <span className="heading-muted">{t('a un seguimiento claro.')}</span>
        </h2>
      </div>
      <div className="solution-grid">
        <article className="card bento-card bento-portal">
          <span className="bento-index">{t('01 / Gestión municipal')}</span>
          <h3>{t('Portal municipal')}</h3>
          <p>
            {t(
              'Mapa, asignación manual, roles e historial para que el personal organice el trabajo y deje constancia de sus decisiones.',
            )}
          </p>
          <a
            className="bento-more"
            href="#/?seccion=municipalidades"
            aria-label={t('Conoce el portal municipal')}
          >
            ↗
          </a>
          <div className="bento-product">
            <ProductBrowser />
          </div>
        </article>
        <article className="card bento-card bento-app">
          <span className="bento-index">{t('02 / Desde la calle')}</span>
          <h3>{t('App ciudadana')}</h3>
          <p>
            {t(
              'Reporta baches, banquetas, tragantes abiertos, alumbrado dañado, grafiti o problemas de accesibilidad con foto, ubicación y categoría. Añade una descripción si hace falta y consulta el estado.',
            )}
          </p>
          <a
            className="bento-more"
            href="#/?seccion=descargar"
            aria-label={t('Disponibilidad de la app ciudadana')}
          >
            ↗
          </a>
          <div className="bento-product">
            <PhoneFrame screen="app-home" />
          </div>
        </article>
        <article className="card bento-card bento-verifier">
          <span className="bento-index">{t('03 / Evidencia primero')}</span>
          <h3>{t('Verificador automático')}</h3>
          <p>
            {t(
              'Comprobaciones heurísticas de calidad, lugar y frescura declarados; búsqueda de duplicados en la API.',
            )}
          </p>
          <a
            className="bento-more"
            href="#/tecnologia"
            aria-label={t('Cómo funciona el verificador')}
          >
            ↗
          </a>
          <ul
            className="verification-checks"
            aria-label={t('Comprobaciones disponibles')}
          >
            {[
              'Calidad de la foto',
              'Ubicación declarada',
              'Antigüedad declarada',
              'Duplicados · en la API',
            ].map((check) => (
              <li key={t(check)}>
                <span aria-hidden="true">✓</span>
                <span>
                  {t(check)}
                  <small>{t('Disponible')}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="bento-note">
            {t(
              'La categoría se valida como opción admitida: el reconocimiento de imágenes está en desarrollo.',
            )}
          </p>
        </article>
        <article className="card bento-card bento-comparison">
          <span className="bento-index">{t('04 / La misma cuadra')}</span>
          <h3>{t('Antes y después')}</h3>
          <p>
            {t(
              'Objetivo en desarrollo: reunir foto inicial, foto de cierre y fecha. Hoy ya existen la foto inicial y el historial de estados y fechas.',
            )}
          </p>
          <BeforeAfter />
        </article>
        <article className="card bento-card bento-export">
          <span className="bento-index">{t('05 / Datos que conectan')}</span>
          <h3>{t('Open311 y exportación')}</h3>
          <p>
            {t(
              'Lectura de reportes verificados y exportación CSV. El envío por entidad y la integración operativa requieren desarrollo.',
            )}
          </p>
          <a
            className="bento-more"
            href="#/tecnologia"
            aria-label={t('Alcance de Open311 y la exportación')}
          >
            ↗
          </a>
          <div className="bento-product">
            <ProductBrowser screen="portal-stats" />
          </div>
        </article>
      </div>
      <p className="product-note">
        {t(
          'Capturas reales del producto con datos de demostración. Las cifras de las pantallas no representan resultados de AlDía.',
        )}
      </p>
      <div className="status-panel">
        <h3>{t('El estado se lee, también sin color.')}</h3>
        <ul className="states">
          {states.map(([word, color]) => (
            <li key={t(word)}>
              <span
                className={`status-dot state-${color}`}
                aria-hidden="true"
              />
              {t(word)}
            </li>
          ))}
        </ul>
        <p className="muted">
          {t(
            '«Verificado» significa que pasó las comprobaciones disponibles. No prueba la autenticidad de la escena ni sustituye una inspección técnica.',
          )}
        </p>
      </div>
    </>
  );
}

export function Municipalities({ config }) {
  const { t } = useT();
  return (
    <div className="municipal-layout">
      <div>
        <p className="kicker">{t('Para {governments}')}</p>
        <h2>
          {t('El trabajo de su {government} tiene')}{' '}
          <span className="heading-muted">{t('responsable e historial.')}</span>
        </h2>
        <p>
          {t(
            'De los baches a las rampas y el alumbrado: el portal muestra los reportes en un mapa para que su equipo priorice la atención, cambie estados y publique avances.',
          )}
        </p>
        <ConfigLink url={config.portal}>{t('Portal municipal')}</ConfigLink>
      </div>
      <div className="municipal-product">
        <ProductBrowser screen="portal-triage" />
        <div className="municipal-phone">
          <ProductPhone screen="app-explore" />
        </div>
        <p className="product-note">
          {t('Del mapa ciudadano a la cola municipal · Datos de demostración.')}
        </p>
      </div>
      <ol className="workflow">
        <li>
          <span className="feature-state">{t('Disponible hoy')}</span>
          <h3>{t('Asignación manual y cuentas nominales')}</h3>
          <p>
            {t(
              'Operador, supervisor y administrador, con permisos distintos e historial de cambios. El administrador gestiona cuentas mediante la API.',
            )}
          </p>
        </li>
        <li>
          <span className="feature-state">{t('En desarrollo')}</span>
          <h3>{t('Reglas por zona y categoría')}</h3>
          <p>
            {t(
              'El objetivo es orientar el reparto de trabajo según el territorio y el tipo de problema. Hoy la asignación es manual.',
            )}
          </p>
        </li>
        <li>
          <span className="feature-state">
            {t('Lectura disponible · envío en desarrollo')}
          </span>
          <h3>{t('Integración con sus sistemas')}</h3>
          <p>
            {t(
              'Open311 GeoReport v2 permite consultar reportes verificados. El envío por entidad y la integración operativa requieren desarrollo.',
            )}
          </p>
        </li>
      </ol>
    </div>
  );
}

export function Architecture() {
  const { t } = useT();
  return (
    <figure className="architecture">
      <figcaption>{t('Cómo se conecta AlDía')}</figcaption>
      <div
        className="architecture-flow"
        aria-label={t(
          'La app envía a la API; la API consulta al verificador. El portal intercambia datos con la API. Open311 expone lecturas para sistemas municipales.',
        )}
      >
        <div className="arch-row">
          <span className="arch-node">
            {t('App ciudadana')}
            <small>
              <code>{t('Flutter')}</code>
              {t(' · Android / iOS')}
            </small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            →
          </span>
          <span className="arch-node">
            {t('API')}
            <small>
              <code>{t('FastAPI')}</code>
              {t(' · Python')}
            </small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            →
          </span>
          <span className="arch-node">
            {t('Verificador')}
            <small>{t('Python · heurísticas')}</small>
          </span>
        </div>
        <div className="arch-row">
          <span className="arch-node">
            {t('Portal municipal')}
            <small>{t('JavaScript · Vite · Leaflet')}</small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            ↔
          </span>
          <span className="arch-node">
            {t('API')}
            <small>{t('Reportes e historial')}</small>
          </span>
        </div>
        <div className="arch-row">
          <span className="arch-node">
            <code>{t('Open311')}</code>
            <small>{t('GeoReport v2 · lectura')}</small>
          </span>
          <span className="arch-arrow" aria-hidden="true">
            →
          </span>
          <span className="arch-node">
            {t('Sistemas municipales')}
            <small>{t('Consumo por integrar')}</small>
          </span>
        </div>
      </div>
    </figure>
  );
}

export function Calculator() {
  const { t } = useT();
  const site = useSite();
  const [visits, setVisits] = useState(537);
  const [cost, setCost] = useState(70);
  const [avoided, setAvoided] = useState(30);
  const [area, setArea] = useState(1000);
  const [recovered, setRecovered] = useState(25);
  // This retired scenario uses Guatemala-specific law, currency and costs.
  if (site.code !== 'gt') return null;
  return (
    <div className="calculator">
      <p className="feature-state">{t('Estimación')}</p>
      <h2>{t('Explora tus propios supuestos.')}</h2>
      <p>
        {t(
          'Esto es un escenario ajustable. No son resultados medidos de AlDía ni una promesa de recuperación de garantías.',
        )}
      </p>
      <div className="calculator-grid">
        <div className="card">
          <h3>{t('Visitas de verificación')}</h3>
          <label htmlFor="visits">{t('Visitas por mes')}</label>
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
            {t(
              '537 es una referencia de puntos de bacheo, usada aquí como supuesto de visitas. ',
            )}
            <SourceRef number={2} />
          </p>
          <label htmlFor="cost">
            {t('Costo por visita: ')}
            {quetzales(cost)} <span>{t('(Estimación)')}</span>
          </label>
          <input
            id="cost"
            type="range"
            min="36"
            max="120"
            value={cost}
            onChange={(event) => setCost(Number(event.target.value))}
          />
          <p className="range-ends">
            {t('Q36–120 por visita · supuesto ajustable')}
          </p>
          <label htmlFor="avoided">
            {t('Visitas evitadas: ')}
            {avoided} %
          </label>
          <input
            id="avoided"
            type="range"
            min="10"
            max="50"
            value={avoided}
            onChange={(event) => setAvoided(Number(event.target.value))}
          />
          <p className="range-ends">{t('10–50 % · supuesto ajustable')}</p>
          <div
            className="calculation-result"
            aria-live="polite"
            aria-atomic="true"
          >
            <span>{t('Ahorro estimado en 12 meses')}</span>
            <output>
              {quetzales(annualVisitSavings(visits, cost, avoided))}
            </output>
            <small>
              {visits}
              {t(' × Q')}
              {cost} × {avoided}
              {t(' % × 12 meses')}
            </small>
          </div>
        </div>
        <div className="card">
          <h3>{t('Reparaciones documentadas')}</h3>
          <label htmlFor="area">{t('Metros cuadrados documentados')}</label>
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
            {t(
              'Referencia de obra: Q378.71/m², calculada a partir de un contrato publicado. ',
            )}
            <SourceRef number={4} />
          </p>
          <label htmlFor="recovered">
            {t('Porcentaje cobrado: ')}
            {recovered} %
          </label>
          <input
            id="recovered"
            type="range"
            min="25"
            max="50"
            value={recovered}
            onChange={(event) => setRecovered(Number(event.target.value))}
          />
          <p className="range-ends">
            {t('25–50 % del valor documentado · supuesto ajustable')}
          </p>
          <p className="field-note">
            {t(
              'Escenario ilustrativo de recuperación de reparaciones durante el período de responsabilidad de 18 meses. No representa el monto legal de la fianza, que es el 15 % del contrato, ni acredita que un cobro proceda. ',
            )}
            <SourceRef number={1} />
          </p>
          <div
            className="calculation-result"
            aria-live="polite"
            aria-atomic="true"
          >
            <span>{t('Recuperación estimada · escenario de garantía')}</span>
            <output>{quetzales(documentedRecovery(area, recovered))}</output>
            <small>
              {area}
              {t(' m² × Q378.71/m² × ')}
              {recovered} %
            </small>
          </div>
        </div>
      </div>
      <p className="estimate-note">
        {t(
          'Estimaciones; el ahorro real se medirá en un piloto. No se suman: horizontes distintos.',
        )}
      </p>
    </div>
  );
}

import { useT } from './i18n.jsx';
import { useEffect, useId, useRef, useState } from 'react';

export function PhoneFrame({ screen = 'app-home', priority = false }) {
  const { t } = useT();
  const descriptions = {
    'app-home':
      'Inicio de la app AlDía con las opciones de reportar y explorar.',
    'app-report': 'Primer paso del reporte: elegir la ubicación en el mapa.',
    'app-explore':
      'Mapa de la app con grupos de reportes y leyenda de estados.',
  };
  return (
    <div className="product-phone">
      <span className="phone-island" aria-hidden="true" />
      <img
        src={`./img/product/${screen}.webp`}
        alt={t(descriptions[screen])}
        width="1080"
        height="2400"
        loading={priority ? 'eager' : 'lazy'}
      />
    </div>
  );
}

export function ProductBrowser({ screen = 'portal-map', priority = false }) {
  const { t } = useT();
  const descriptions = {
    'portal-map':
      'Portal AlDía: lista de reportes y mapa de Ciudad de Guatemala.',
    'portal-triage':
      'Cola de triaje del portal con verificación, asignación y acciones.',
    'portal-stats':
      'Panel del portal con indicadores y gráfico de recibidos y resueltos.',
  };
  return (
    <div className="product-browser">
      <div className="browser-bar" aria-hidden="true">
        <span className="browser-dots">
          <i />
          <i />
          <i />
        </span>
        <span>{t('portal.aldia')}</span>
        <span>↗</span>
      </div>
      <img
        src={`./img/product/${screen}.webp`}
        alt={t(descriptions[screen])}
        width="1600"
        height={screen === 'portal-stats' ? '715' : '1000'}
        loading={priority ? 'eager' : 'lazy'}
      />
    </div>
  );
}

export function BeforeAfter() {
  const { t } = useT();
  const id = useId();
  const [position, setPosition] = useState(50);
  const overlay = useRef(null);
  const divider = useRef(null);
  useEffect(() => {
    overlay.current.style.clipPath = `inset(0 ${100 - position}% 0 0)`;
    divider.current.style.left = `${position}%`;
  }, [position]);
  return (
    <figure className="comparison">
      <div className="comparison-images">
        <img
          src="./img/k6-cierre.webp"
          alt={t('Después: reparación terminada en la misma cuadra.')}
          loading="lazy"
          width="1600"
          height="900"
        />
        <img
          ref={overlay}
          className="comparison-before"
          src="./img/k1-bache.webp"
          alt={t('Antes: bache abierto frente a las casas de la cuadra.')}
          loading="lazy"
          width="1600"
          height="900"
        />
        <span className="comparison-label comparison-label-before">
          {t('Antes')}
        </span>
        <span className="comparison-label comparison-label-after">
          {t('Después')}
        </span>
        <span ref={divider} className="comparison-divider" aria-hidden="true">
          <span>↔</span>
        </span>
      </div>
      <label htmlFor={id}>
        {t('Desliza para comparar el antes y el después')}
      </label>
      <input
        id={id}
        type="range"
        min="0"
        max="100"
        value={position}
        aria-valuetext={t('{position} % de la imagen anterior', { position })}
        onChange={(event) => setPosition(Number(event.target.value))}
      />
      <figcaption>
        {t('Imágenes ilustrativas · Foto de cierre en desarrollo.')}
      </figcaption>
    </figure>
  );
}

export function useReveal(root) {
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const elements = root.current.querySelectorAll(
      '.section-heading, .bento-card, .metrics article, .team-grid article',
    );
    let observer;
    function connect() {
      observer?.disconnect();
      elements.forEach((element) => element.classList.remove('reveal-pending'));
      if (motion.matches || !('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.remove('reveal-pending');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 },
      );
      elements.forEach((element) => {
        element.classList.add('reveal-pending');
        observer.observe(element);
      });
    }
    connect();
    motion.addEventListener('change', connect);
    return () => {
      observer?.disconnect();
      motion.removeEventListener('change', connect);
    };
  }, [root]);
}

export const ProductPhone = PhoneFrame;

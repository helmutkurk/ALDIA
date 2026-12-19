// The six API categories, with edition vocabulary — Codex, 2026-12-19.
import { useT } from './i18n.jsx';

export const reportCategories = [
  {
    id: 'pothole',
    name: 'Bache',
    example: 'Bache en la calle de acceso {placeTo}.',
    group: 'Movilidad',
    path: 'M3 6h18M3 18h18M5 11l4 3 3-4 4 4 3-3',
  },
  {
    id: 'sidewalk',
    name: 'Banqueta en mal estado',
    example: 'Banqueta con losas rotas frente al parque.',
    group: 'Movilidad',
    path: 'M3 8h18M3 16h18M8 8v8m8-8v8M3 20h18',
  },
  {
    id: 'open_drain',
    name: 'Tragante',
    example: 'Tragante sin tapa junto al cruce.',
    group: 'Servicios',
    path: 'M3 6h18M3 18h18M5 10l4-2h6l4 2v4l-4 2H9l-4-2z',
  },
  {
    id: 'street_light',
    name: 'Lámpara',
    example: 'Alumbrado apagado en la calle del parque.',
    group: 'Servicios',
    path: 'M9 21V6a3 3 0 0 1 3-3h5M14 7h6l-1-4h-4zM5 21h8m2-11v3m4-3v3',
  },
  {
    id: 'graffiti',
    name: 'Grafiti',
    example: 'Grafiti en el muro de un espacio público.',
    group: 'Espacio público',
    path: 'M3 4h18v16H3zM3 10h18M3 15h18M8 4v6m8 0v5m-8 0v5',
  },
  {
    id: 'accessibility',
    name: 'Accesibilidad',
    example: 'Rampa dañada en el cruce {placeOf}.',
    group: 'Movilidad',
    path: 'M3 19h18M4 16h5l11-9M4 12V5m-2 2 2-2 2 2',
  },
];

export default function Categories() {
  const { t } = useT();
  return (
    <section
      id="categorias"
      className="section container categories-section"
      aria-labelledby="categories-title"
    >
      <div className="section-heading">
        <h2 id="categories-title">{t('¿Qué puedes reportar?')}</h2>
        <p>
          {t('Problemas cotidianos del espacio público, con foto y ubicación.')}
        </p>
      </div>
      <div className="category-grid">
        {reportCategories.map(({ id, name, example, group, path }) => (
          <article className="card category-card" key={id} data-category={id}>
            <span className="category-icon">
              <svg
                viewBox="0 0 24 24"
                width="40"
                height="40"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d={path} />
              </svg>
            </span>
            <div className="category-copy">
              <p className="category-group">{t(group)}</p>
              <h3>{t(name)}</h3>
              <p className="category-example">{t(example)}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="product-note">
        {t('Estas son las seis categorías que la app admite hoy.')}
      </p>
    </section>
  );
}

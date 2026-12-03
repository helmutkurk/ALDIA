export const sources = [
  {
    title: 'LCE, Decreto 57-92, artículo 67',
    url: 'https://www.rgae.gob.gt/wp-content/uploads/2024/06/LEY-DE-CONTRATACIONES-DEL-ESTADO-Y-SU-REGLAMENTO.pdf#page=20',
    note: 'Garantía del 15 % del valor original del contrato; responsabilidad de conservación por 18 meses desde la recepción. No implica un cobro automático.',
  },
  {
    title: 'Muniguate Al Frente — atención de baches (2026)',
    url: 'https://muniguatealfrente.com/tu-reporte-hace-la-diferencia-asi-se-atienden-los-baches-en-tu-colonia/',
    metric: { value: '~537', label: 'puntos de bacheo al mes' },
    note: 'Promedio de 537 puntos atendidos al mes entre noviembre de 2025 y enero de 2026; puntos de bacheo, no visitas de verificación medidas.',
  },
  {
    title: 'Memoria de Labores 2025 — Atención al Vecino, p. 12',
    url: 'https://docs.muniguate.com/2026/memoria/MEMORIAS_DE_LABORES_2025/48--MEMORIA-DE-LABORES-DIRECCION-DE-ATENCION-AL-VECINO.pdf#page=14',
    metric: { value: '178,886', label: 'atenciones en 2025' },
    note: '178,886 atenciones por los canales del Call Center en 2025. Incluye distintos servicios; no es una cifra de baches.',
  },
  {
    title: 'Prensa Comunitaria — bacheo de calles (2025)',
    url: 'https://prensacomunitaria.org/2025/08/municipalidad-de-guatemala-destina-q44-millones-para-bacheo-de-calles/',
    note: 'Referencia calculada: Q44,557,066 ÷ 117,654 m² = Q378.71/m². Es un promedio contractual, no una tarifa de AlDía ni un costo universal.',
  },
  {
    title: 'SHRP-H-674 (1993), p. 30, tabla 3-1',
    url: 'https://onlinepubs.trb.org/Onlinepubs/shrp/SHRP-H-674.pdf#page=43',
    note: 'Fallas del 13 % al 52 % a los 18 meses según el material en los ensayos citados de EE. UU. No es una medición de Guatemala.',
  },
  {
    title: 'FHWA-RD-98-073 (1998)',
    url: 'https://www.fhwa.dot.gov/publications/research/infrastructure/pavements/ltpp/98073/98073.pdf',
    note: 'Seguimiento de largo plazo: el desempeño depende del material, el procedimiento y las condiciones del sitio.',
  },
];

export const frames = [
  {
    file: 'k1-bache',
    alt: 'Bache abierto en una calle residencial, frente a las casas de la cuadra.',
  },
  {
    file: 'k2-visita',
    alt: 'Técnico con chaleco midiendo el bache durante una visita a la misma cuadra.',
  },
  {
    file: 'k3-parche',
    alt: 'Parche de asfalto recién colocado en el lugar del bache.',
  },
  {
    file: 'k4-falla',
    alt: 'El parche de la misma calle vuelve a deteriorarse.',
  },
  {
    file: 'k5-foto',
    alt: 'Una mano sostiene un celular para fotografiar el bache y su entorno.',
  },
  {
    file: 'k6-cierre',
    alt: 'Reparación terminada en la misma cuadra, como ilustración de un cierre documentado.',
  },
];

export const storySteps = [
  {
    phase: 'Hoy',
    title: 'Un bache aparece.',
    text: 'Una calle que conoces. Un problema que cambia tu recorrido.',
    frame: 0,
  },
  {
    phase: 'Hoy',
    title: 'Primero, ir a comprobar.',
    text: 'El proceso publicado de la capital incluye una visita de la alcaldía auxiliar para verificar el problema. [2]',
    frame: 1,
  },
  {
    phase: 'Hoy',
    title: 'Llega la reparación.',
    text: 'Se coloca un parche. Documentar cómo estaba y cómo quedó permite seguir la misma intervención.',
    frame: 2,
  },
  {
    phase: 'Hoy',
    title: '¿Y si vuelve a fallar?',
    text: 'Sin evidencia vinculada al lugar y a la fecha, reconstruir lo ocurrido resulta más difícil. Esta historia es ilustrativa.',
    frame: 3,
  },
  {
    phase: 'Con AlDía',
    title: 'La evidencia empieza contigo.',
    text: 'Toma una foto del problema, confirma la ubicación y elige una categoría. Evita personas, placas y datos privados.',
    frame: 4,
  },
  {
    phase: 'Con AlDía',
    title: 'Comprobar antes de gestionar.',
    text: 'El verificador revisa condiciones de la foto, ubicación y antigüedad declaradas. La API busca duplicados. El reconocimiento de la categoría está en desarrollo.',
    frame: 4,
  },
  {
    phase: 'Con AlDía',
    title: 'Un reporte, una persona responsable.',
    text: 'En el portal, el personal asigna el reporte, actualiza su estado y deja un historial de decisiones.',
    frame: 4,
  },
  {
    phase: 'Con AlDía · Objetivo en desarrollo',
    title: 'Cerrar con foto y fecha.',
    text: 'El historial ya registra cambios y fechas. La carga de una foto de cierre para comparar el antes y el después está pendiente de implementación.',
    frame: 5,
  },
];

export const states = [
  ['Recibido', 'open'],
  ['En revisión', 'open'],
  ['Programado', 'work'],
  ['En proceso', 'work'],
  ['Resuelto', 'resolved'],
  ['Cerrado', 'closed'],
  ['Falta ajustar la foto', 'danger'],
];

export const team = [
  ['MS', 'Maria Isabel Sagastume Giron', 'Portal municipal', 'isabel'],
  ['FM', 'Fernando Mayo', 'App ciudadana', 'fernando'],
  ['HK', 'Helmut Kurk Sierra', 'App ciudadana', 'helmut'],
  ['LH', 'Lorenz Hermannstädter', 'Backend y verificador', 'lorenz'],
];

// Add a slug only after its consented image is present in public/img/team/.
export const teamPhotos = [];

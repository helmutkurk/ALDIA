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

// Colombia public-source review — Codex, 2026-12-19.
export const colombiaSources = [
  {
    title: 'Portal Bogotá / UMV — balance de huecos atendidos (2026)',
    url: 'https://bogota.gov.co/mi-ciudad/movilidad/2026-11/lady-velandia-apoyo-administrativo-unidad-de-mantenimiento-vial-bogota',
    context: 'Mantenimiento vial en Bogotá',
    metric: { value: '105.157', label: 'huecos atendidos por la UMV en 2025' },
    note: 'La sección «Cifras récord» de la nota del 19 de noviembre de 2026 informa 105.157 huecos tapados por la UMV en 2025. Son atenciones de esa entidad, no reportes ciudadanos, metros cuadrados ni el total de intervenciones del Distrito. No se calcula un promedio mensual.',
  },
  {
    title:
      'Secretaría General — rendición de cuentas de la vigencia 2025 (2026)',
    url: 'https://secretariageneral.gov.co/noticias/mas-servicios-y-cercania-los-resultados-presentados-por-la-secretaria-general-en-rendicion-de-cuentas',
    context: 'Atención ciudadana en Bogotá',
    metric: { value: '645 mil', label: 'peticiones recibidas en 2025' },
    note: 'La sección «Respuestas más rápidas a las peticiones ciudadanas» informa 645 mil peticiones recibidas por el Distrito mediante Bogotá Te Escucha durante 2025. Se conserva la precisión publicada: incluye distintos temas, no solo huecos; no mide personas únicas, llamadas a la línea 195 ni reparaciones terminadas.',
  },
  {
    title: 'IDU — Informe de gestión y resultados 2025, pp. 20–21',
    url: 'https://martires.gobiernobogota.gov.co/sites/martires.gov.co/files/planeacion/30.01.2026_idu_info_gestion_y_resultados_final_lp_2_2.pdf#page=21',
    context: 'Estado de la malla vial de Bogotá',
    metric: { value: '7 %', label: 'de la malla vial en categoría «pobre»' },
    note: 'En «Gestión de resultados 2025», tras el inventario con corte al 30 de junio de 2025, el IDU publica siete categorías: bueno 37 %, satisfactorio 28 %, aceptable 12 %, pobre 7 %, muy pobre 6 %, grave 4 % y fallado 6 %. El 7 % corresponde solo a «pobre», no al total de vías en mal estado ni a un conteo de huecos. Se conservan los porcentajes publicados sin sumarlos ni recalcularlos.',
  },
  {
    title: 'Ley 80 de 1993 — artículo 4, numerales 1 y 4',
    url: 'https://normativa.colpensiones.gov.co/colpens/compilacion/docs/ley_0080_1993.htm#4',
    note: 'Las entidades estatales pueden exigir al garante la ejecución idónea y oportuna; deben revisar la calidad de las obras y promover acciones de responsabilidad contra contratistas y garantes cuando se incumpla. El numeral 4 dispone revisiones al menos cada seis meses durante la vigencia de las garantías. No establece un cobro automático por una foto ciudadana.',
  },
  {
    title: 'Decreto 1082 de 2015 — artículo 2.2.1.2.3.1.14',
    url: 'https://forseti.defensoria.gov.co/gestor/compilacion/docs/decreto_1082_2015.htm#2.2.1.2.3.1.14',
    note: 'Garantía de estabilidad y calidad de la obra: vigencia general no inferior a cinco años desde el recibo a satisfacción. El texto modificado por el Decreto 399 de 2021 permite un plazo menor con justificación técnica de un experto reflejada en los documentos del proceso, con mínimo de un año. La entidad determina el valor asegurado según el contrato; este artículo no fija un porcentaje universal ni acredita que un cobro proceda.',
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

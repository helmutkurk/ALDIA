/** Municipal departments offered when a report is assigned. Suggestions only: the field
 * stays free text (max 60 characters, API contract). Names to confirm with the municipality.
 */
export const DEPARTMENTS = Object.freeze([
  'Obras Públicas',
  'Alumbrado Público',
  'EMPAGUA (agua y drenajes)',
  'Limpieza y Ornato',
  'Movilidad y Accesibilidad',
]);

const BY_CATEGORY = Object.freeze({
  pothole: 'Obras Públicas',
  sidewalk: 'Obras Públicas',
  accessibility: 'Movilidad y Accesibilidad',
  street_light: 'Alumbrado Público',
  open_drain: 'EMPAGUA (agua y drenajes)',
  graffiti: 'Limpieza y Ornato',
});

/** @param {string} category @returns {string|null} */
export function suggestedDepartment(category) {
  return BY_CATEGORY[category] ?? null;
}

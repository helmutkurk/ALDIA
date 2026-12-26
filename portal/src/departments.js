import { region } from './region.js';

/** Departments offered when a report is assigned (operators and supervisors pick one, admins
 * may type another; max 60 characters, API contract). Names to confirm with the city. */
export const DEPARTMENTS = Object.freeze([...region.departments]);

/** @param {string} category @returns {string|null} */
export function suggestedDepartment(category) {
  return region.departmentByCategory[category] ?? null;
}

export function annualVisitSavings(visits, cost, avoidedPercent) {
  return Math.round((visits * cost * avoidedPercent * 12) / 100);
}

export function documentedRecovery(area, recoveredPercent) {
  return Math.round((area * 378.71 * recoveredPercent) / 100);
}

export function quetzales(value) {
  return `Q${new Intl.NumberFormat('es-GT', { maximumFractionDigits: 0 }).format(value)}`;
}

// City zones for the zone filter: zones of Guatemala City, localidades of Bogotá.
// Data in zones-<region>.data.json: bounding box [west, south, east, north] and a simplified
// outline ([lon, lat] rings) per zone. Source: OpenStreetMap administrative boundaries
// (relation id in `osm`), (c) OpenStreetMap contributors, ODbL. Guatemala City has no zones
// 20, 22 and 23. The JSON is generated once from OSM; regenerate it, do not hand-edit it.
import co from './zones-co.data.json';
import gt from './zones-gt.data.json';
import { region } from './region.js';

/** @typedef {{id: string, name?: string, osm: number, bbox: [number, number, number, number], polygons: number[][][][]}} Zone */

/** @type {ReadonlyArray<Zone>} */
export const ZONES = Object.freeze(
  /** @type {Zone[]} */ (region.id === 'gt' ? gt : co),
);

export const ZONE_IDS = Object.freeze(ZONES.map((zone) => zone.id));

/** @param {string|undefined} id @returns {Zone|undefined} */
export function zoneById(id) {
  return ZONES.find((zone) => zone.id === id);
}

/** "Chapinero" in Bogotá, "Zona 10" in Guatemala City. @param {string} id @param {string} word */
export function zoneLabel(id, word) {
  return zoneById(id)?.name ?? `${word} ${id}`;
}

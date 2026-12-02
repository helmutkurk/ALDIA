// Zones of Guatemala City (municipio de Guatemala) for the zone filter.
// Data in zones-gt.data.json: bounding box [west, south, east, north] and a simplified outline
// ([lon, lat] rings) per zone. Source: OpenStreetMap administrative boundaries (relation id in
// `osm`), (c) OpenStreetMap contributors, ODbL. Zones 20, 22 and 23 do not exist.
// The JSON is generated once from Nominatim; regenerate it, do not hand-edit it.
import data from './zones-gt.data.json';

/** @typedef {{id: string, osm: number, bbox: [number, number, number, number], polygons: number[][][][]}} Zone */

/** @type {ReadonlyArray<Zone>} */
export const ZONES = Object.freeze(/** @type {Zone[]} */ (data));

export const ZONE_IDS = Object.freeze(ZONES.map((zone) => zone.id));

/** @param {string|undefined} id @returns {Zone|undefined} */
export function zoneById(id) {
  return ZONES.find((zone) => zone.id === id);
}

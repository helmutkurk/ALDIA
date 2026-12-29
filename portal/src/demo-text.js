/** English versions of the sentences that `backend/api/scripts/seed_demo.py` writes. Only these
 * known demo sentences are translated; what a real person wrote always stays as written. */
import { locale } from './locale.js';

const PREFIX = '[demo] ';
const SENTENCES = Object.freeze({
  'Rampa bloqueada por un poste junto al cruce.':
    'Ramp blocked by a post next to the crossing.',
  'Borde alto sin rampa frente a la parada.':
    'High curb without a ramp in front of the bus stop.',
  'Rampa rota, una silla de ruedas no puede subir.':
    'Broken ramp, a wheelchair cannot get up.',
  'Andén levantado por raíces, riesgo de caída.':
    'Sidewalk lifted by tree roots, risk of falling.',
  'Losetas sueltas en el andén principal.':
    'Loose paving slabs on the main sidewalk.',
  'Andén hundido con escalón de 15 cm.': 'Sunken sidewalk with a 15 cm step.',
  'Hueco profundo en el carril derecho.': 'Deep pothole in the right lane.',
  'Hundimiento con agua acumulada tras la lluvia.':
    'Sunken road with standing water after the rain.',
  'Hueco grande cerca de la esquina.': 'Large pothole near the corner.',
  'Grafiti sobre el muro de la escuela.': 'Graffiti on the school wall.',
  'Pintura en la señal de tránsito.': 'Paint on the traffic sign.',
  'Grafiti en la pared de una parada.': 'Graffiti on the wall of a bus stop.',
  'Alcantarilla sin tapa junto al andén.':
    'Drain without a cover next to the sidewalk.',
  'Tapa de drenaje rota, hueco visible.':
    'Broken drain cover, the hole is visible.',
  'Rejilla ausente, peligro para peatones.':
    'Missing drain grate, danger for pedestrians.',
  'Luminaria apagada desde hace una semana.':
    'Streetlight out for the past week.',
  'Poste con la lámpara colgando.': 'Lamp hanging loose from its post.',
  'Tramo de tres luminarias sin luz.':
    'Stretch of three streetlights without light.',
  'Cruce A: borde sin rampa; se construyó un acceso peatonal.':
    'Crossing A: curb without a ramp; a pedestrian ramp was built.',
  'Pasaje B: andén roto; se sustituyeron y nivelaron las losetas.':
    'Passage B: broken sidewalk; the slabs were replaced and leveled.',
  'Calle C: hueco con agua; se reparó la superficie del carril.':
    'Street C: pothole with water; the lane surface was repaired.',
  'Material en bodega, asignar camión.':
    'Material is in the warehouse, assign a truck.',
});
const HIDDEN_NOTE = 'Contenido no apropiado en la foto (demo).';
const PLACE = / \(Barrio de demostración, ([^()]+)\)$/;

/** Text to show for a note: demo sentences in the portal language, anything else unchanged.
 * @param {string} text @param {string} [language] */
export function demoText(text, language = locale) {
  if (language !== 'en') return text;
  if (text === HIDDEN_NOTE) return 'Inappropriate content in the photo (demo).';
  if (!text.startsWith(PREFIX)) return text;
  const body = text.slice(PREFIX.length);
  const zone = PLACE.exec(body)?.[1];
  const sentence = body.replace(PLACE, '');
  if (!Object.hasOwn(SENTENCES, sentence)) return text;
  const place = zone
    ? ` (Demo neighborhood, ${zone.replace(/^Zona /, 'Zone ')})`
    : '';
  return `${PREFIX}${SENTENCES[sentence]}${place}`;
}

# AlDía logo concepts

Status: archived concepts; the team chose a mix on 2026-12-03.

The adopted identity combines a crossbar-free A with a coral check and the heavy **AlDía.** wordmark. Production vectors, usage guidance and platform exports live in [../logo/](../logo/). The concepts below remain as the record of the earlier options.

These concepts start from the product name and terminology in [GLOSSARY.md](../../../GLOSSARY.md), the existing blue-square A favicon direction, and the shared [design tokens](../../design-tokens.md). All symbols and the shared **AlDía** wordmark were drawn as vectors without external assets. The wordmark consists of hand-written paths, including the acute accent on **í**; it requires no installed fonts. The lowercase **l** ends in a short tail to the right, so it cannot be read as a capital **I** (“AIDía”); review feedback on #56.

## Concepts

**01 · Pin + check — Ubicación verificada.** A blue map pin contains a check-shaped opening, connecting a report's location with photo verification. Its two familiar ideas make the service easy to understand, and the single filled silhouette reverses cleanly for an app icon. Its risk is familiarity: pin/check combinations are common. The check refers to the verifier's usability and consistency checks; it must not imply proof that a problem is true, or that the municipality has already resolved it.

**02 · Sun/day — Al día.** A coral half-sun rises over a blue horizon inside a circle, giving the name's “up to date” meaning a warm, restrained day symbol. The broad ring and horizon remain identifiable at small sizes, while coral adds a citizen-friendly note without changing the existing palette. Its risk is category ambiguity: without the wordmark or product context, it could suggest weather or an unrelated sunrise service.

**03 · Pothole to patch — De bache a solución.** A horizontal road segment moves from an open zigzag crack to a clean green repair with a lane opening. It connects directly to street maintenance and the municipality's handling of reports; the broken and regular shapes communicate the change independently of color. Its risk is that it emphasizes potholes over other report categories, and its before/after story needs more interpretation at 16 px. Green represents the repair idea, rather than a promise that every report is resolved.

**04 · Lettermark — A de AlDía.** Two converging road sides form a rounded A, joined by a coral crossbar. This is the closest evolution of the current favicon: the launcher test keeps a white A on the primary blue rounded square, adding a warm connecting bar. Its strength is a simple, substantial silhouette and continuity with the existing identity. Its risk is distinctiveness: an A alone gives little information about citizen reports, and the road association is subtle.

**05 · Speech bubble + pin — Voz ciudadana.** A location pin is cut into a rounded speech bubble, bringing citizen voice and a report's point into one compact shape. The bubble's broad tail and the pin's center opening survive reduction, and the rounded silhouette feels approachable while retaining the civic blue. Its risk is that it can suggest a location-based chat service; the wordmark and product context should establish the reporting purpose.

## Color tokens used

| Token / role | Light | Dark |
|---|---|---|
| `primary` — symbol body | `#2A6FA8` | `#7DB8E6` |
| `accent` — sun and A crossbar | `#FF7A59` | `#FF9A80` |
| `resolved` — clean road repair | `#17735A` | `#4DB38A` |
| `text` — wordmark and preview labels | `#1F2933` | — |
| `background` — preview surfaces | `#FFFFFF` | `#12181D` |
| `card` — road concept launcher tile | `#EAF4FB` | — |

The other four launcher tiles use `primary` blue with white symbols; their coral details retain the light accent token. Dark marks have transparent backgrounds and use the lighter dark-mode tokens. Their preview tiles supply `#12181D`. Openings in marks are transparent vector cutouts, so the background shows through. No additional hues, gradients, filters, raster assets or font files are embedded.

## Files and review

Each prefix below has four SVG files: `-mark.svg` (64 × 64 viewBox), `-mark-dark.svg` (64 × 64), `-icon.svg` (64 × 64, tile radius 14), and `-lockup.svg` (240 × 64). Each also has a `-preview.png` row.

| Prefix | Concept |
|---|---|
| `01-pin-check` | Pin + check |
| `02-sun-day` | Sun/day |
| `03-road-patch` | Pothole to patch |
| `04-a-road` | Lettermark |
| `05-voice-pin` | Speech bubble + pin |

[Contact sheet](contact-sheet.png): 1440 × 1120 px. Each 1440 × 224 px row shows the mark at 128, 32 and 16 px on white; the launcher icon at 128 px; the dark mark at 128 px on the dark background; and the lockup at 480 px wide on white. SVGs were rasterized with `rsvg-convert`; ImageMagick assembled and labeled the rows. All five rendered rows were visually inspected in light and dark treatments, at the requested small sizes and in the larger lockups.

After the first visual review, concept 03's narrow blue sliver beside the crack was widened, and the repair and its lane opening were rebalanced across all four SVG variants. A second visual review confirmed the cleaner geometry; the final presentation places each numbered concept label on one line. The recommendation for team discussion is concept 01: it communicates location and verification most directly while staying readable at 16 px. Concept 04 offers the strongest continuity with the current favicon.

![Five AlDía logo concepts and size tests](contact-sheet.png)

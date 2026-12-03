# AlDía logo

Adopted by the team on 2026-12-03, combining the A lettermark and verification check. Vector implementation and export documentation: Codex, 2026-12-03.

## Production assets

| File                            | Use                                                                                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aldia-wordmark-on-dark.svg`    | White **AlDía.** lettering on navy or dark surfaces; coral check and period.                                                                                                                                                                                |
| `aldia-wordmark-on-light.svg`   | Navy lettering on white or light surfaces; coral check and period.                                                                                                                                                                                          |
| `aldia-mark.svg`                | Transparent navy A with coral check, for light backgrounds.                                                                                                                                                                                                 |
| `aldia-mark-on-light.svg`       | Explicitly named copy of `aldia-mark.svg`.                                                                                                                                                                                                                  |
| `aldia-mark-on-dark.svg`        | Transparent white A with coral check, for navy backgrounds.                                                                                                                                                                                                 |
| `aldia-app-icon.svg`            | 1024 square master: navy rounded square, thin coral border, white A and coral check.                                                                                                                                                                        |
| `aldia-app-icon-foreground.svg` | Transparent Android adaptive foreground, 108 × 108 dp viewBox. The A/check occupies x=30–78, y=26–74 dp, inside both the central 66 dp square and its circular safe zone. No baked-in tile or border: Android supplies the navy background and system mask. |
| `aldia-favicon.svg`             | Mark on a navy rounded tile, enlarged slightly and without the thin border for small browser tabs.                                                                                                                                                          |
| `png/`                          | Raster exports of every master SVG, 1024 px wide, preserving aspect ratio.                                                                                                                                                                                  |
| `preview.png`                   | Wordmarks on navy/white, marks at 128/32/16 px on both surfaces, and app icons at 192/48 px. Small samples are shown at actual pixel sizes.                                                                                                                 |

Every shape, including letters, acute accent, circular period, rounded tile and border, is a hand-written SVG path. There is no font dependency, `<text>`, raster embedding, gradient or shadow in the SVGs. Each SVG has a viewBox and a title. The A is built from two open-leg polygons with no crossbar; a separate six-vertex check crosses its left leg and rises past its upper right leg. The same geometry is reused in every treatment. The lowercase **l** has a curved rightward tail.

## Colours

| Role                                                                        | Value     |
| --------------------------------------------------------------------------- | --------- |
| Navy — light-surface lettering and icon background (`bar` dark / `darkBar`) | `#0B2A40` |
| Coral — check, period and icon border (`accent`)                            | `#FF7A59` |
| White — dark-surface lettering                                              | `#FFFFFF` |

These are fixed identity colours, including in dark mode. Do not substitute the lighter dark-mode accent token.

## Size and clear space

- Mark: **16 px minimum**, **32 px preferred**. At 16 px the A/check silhouette is the identifier; use the wordmark when the product name must be read.
- Wordmark: at least **112 px wide**, maintaining its 368:116 aspect ratio. Never remove the acute accent or coral period.
- App icon: use the platform export at native resolution. The 48 px launcher is the smallest standard Android launcher export.
- Clear space: keep at least **one quarter of the A's height** around the visible mark or wordmark. The transparent viewBox padding is not the full required clear space. The launcher tile has its own internal spacing; adaptive launchers use the platform safe zone.

Do preserve proportions, the lowercase l tail, the open A, the check direction and sufficient background contrast. Use the complete wordmark for headers and footers and the mark for compact icons. Keep the accessible name **AlDía** when embedding the artwork; hide a repeated decorative logo from assistive technology.

Do not stretch, rotate, add a conventional A crossbar, retype the letters, add outlines/shadows, recolour, replace the check, or place the transparent white version on a light surface. The check identifies the brand; it is not a report status or a promise that a report is authentic or resolved.

## Rebuild exports

Run from any directory:

```sh
/path/to/repo/documentation/brand/logo/export.sh
```

Requires the existing `rsvg-convert`, ImageMagick `magick`, Bash and Python 3; no package installation is needed. Preview labels use the system font `Adwaita-Sans` only in the contact-sheet raster. Override it with `BRAND_PREVIEW_FONT` if another installed ImageMagick font is needed. Fonts never enter the logo artwork.

The script rasterizes every SVG, copies favicon/wordmark assets into website and portal, regenerates Android legacy launcher PNGs at 48/72/96/144/192 px and adaptive foregrounds at 108/162/216/324/432 px, and reads iOS `Contents.json` to preserve every existing AppIcon filename and size. Existing Android round filenames, if present, are refreshed too. All iOS exports are flattened onto navy with alpha removed, including the 1024 px marketing image; iOS applies its own outer mask. The adaptive XML uses `@color/aldia_navy` for its solid background. Platform configuration files remain hand-maintained.

The production vectors deliberately flatten the reference images' lighting, texture and edge shadows into the three specified solid colours. Curves and spacing are optically normalized, and one consistent A/check replaces the slightly varying proportions across the reference images. The favicon omits the border for small-size clarity; the adaptive foreground omits it so launcher masks remain free to vary. The standalone app-icon master retains the thin coral border.

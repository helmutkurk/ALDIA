# Design tokens (Guatemala sky-blue palette, 2026-11-21)

Decision: [`decisions/ux-2026-11-21.md`](decisions/ux-2026-11-21.md) (items 5–8): one palette for the app **and** the
portal, based on the Guatemala flag sky blue, with a coral accent and status colors that are neither blue nor coral.
Rationale, contrast measurements and Material 3 roles: [`app/docs/ux/design-direction.md`](../app/docs/ux/design-direction.md).

**Status:** the app implements these values in `app/lib/core/theme.dart` (tested in `app/test/core/theme_test.dart`).
The portal (`portal/src/styles/tokens.css`) adopted the shared palette on 2026-12-03, with a navy shell,
coral key actions and light/dark modes (system default or saved preference).

| Token | Light | Dark | Use |
|---|---|---|---|
| `primary` | `#2A6FA8` | `#7DB8E6` | filled buttons, selected controls (white text 5.3:1; dark text `#0B2A40` 7.0:1 in dark) |
| `primary-dark` | `#235E8F` | — | pressed state, text links, focus ring (6.8:1 on white) |
| `brand` | `#4997D0` | — | logo, map clusters, chart lines; **non-text only** (3.2:1) |
| `accent` | `#FF7A59` | `#FF9A80` | badges, alerts, key call to action; text on it is `#1F2933`; never used as text |
| `bar` | `#0B2A40` | `#0B2A40` | top bar of the shell until those screens move to light surfaces |
| `background` / `surface` | `#FFFFFF` | `#12181D` / `#1B2329` | page, sheets |
| `card` | `#EAF4FB` | `#1B2329` | cards, tiles, metric cards |
| `primary-container` | `#D3E7F6` | `#22303A` | selected chip, navigation indicator, info banners (light text `#0B2A40`, dark text `#F3F4F6`) |
| `border` | `#C5D9E8` | `#313C45` | thin decorative borders and dividers |
| `outline` | `#6B7280` | `#C5CDD5` | input and control outlines (3:1 non-text) |
| `text` | `#1F2933` | `#F3F4F6` | main text |
| `text-muted` | `#52606D` | `#C5CDD5` | secondary text (5.8:1 on `card`) |
| `danger` | `#B91C1C` | `#F2A5A5` | errors, rejected |

Status colors paint dots, pins and chart series only, **always with the status word next to them in the normal
text color**:

| Group | Light | Dark | Word (examples) |
|---|---|---|---|
| open | `#B26A00` amber | `#E0A13A` | Recibido, En revisión |
| in work | `#7E57C2` violet | `#B39DDB` | Programado, En proceso |
| resolved | `#17735A` quetzal green | `#4DB38A` | Resuelto |
| closed | `#6B7280` gray | `#9CA3AF` | Cerrado, Ya está reportado |
| rejected / error | `#B91C1C` red | `#F2A5A5` | Falta ajustar la foto |
| pending | outlined `#52606D` | outlined `#C5CDD5` | En verificación |

Shapes: buttons and chips are pills (52 dp buttons, 48 dp minimum touch target), cards 20 dp radius with a 1 dp
`border`, tiles 16 dp, inputs 12 dp, sheets and dialogs 28 dp. Type: platform font, Material 3 scale with bold
headings (`displaySmall` 800, headlines 700, titles and labels 600).

Rules: text contrast at least 4.5:1 and non-text at least 3:1, tested in code; never color alone; dark mode keeps the
hues with lighter steps on dark surfaces; minimalist, generous spacing, no decoration without purpose.

## Code-derived UI rules (2026-12-02)

This section records this checkout, rather than a completed alignment. The earlier
sections remain intact to keep this addition separate from the state-word edits in PR #48. In particular, the
introductory description of the portal as teal is historical: its current tokens are blue/navy, with different status
hues. The UI notes in [`ui/`](ui/) include older implementations; source takes precedence for the inventory below.

### Typography: roles and current implementations

App source: [`theme.dart`](../app/lib/core/theme.dart), `ThemeData(useMaterial3: true)` and its `textTheme` overrides.
Sizes below are Flutter logical font sizes before accessibility scaling. A weight is the numeric `FontWeight` value.
Portal sources: [`tokens.css`](../portal/src/styles/tokens.css), [`base.css`](../portal/src/styles/base.css) and the
last-loaded [`redesign.css`](../portal/src/styles/redesign.css); [`app.css`](../portal/src/styles/app.css) defines the
cascade order. The portal root is **14 px**, so `1rem` is 14 px here, not 16 px. Decimal conversions below are rounded.
These are role comparisons, not declarations that the two products already have equivalent styles.

| Role | App style: size / weight / line height | Portal CSS in the current cascade |
|---|---|---|
| Display / large summary | `displaySmall`: inherited size and line height / 800 | No shared display token; `.stat-total-value` 30px / 600; `.stat-kpi-value` 28px / 600 / 1 |
| Large headline | `headlineLarge`: inherited size and line height / 700 | `.landing-headline` 34px / 600 / 1.15; 26px at widths ≤900px |
| Screen headline | `headlineMedium`: 28 / 700 / 34 | Generic `h1`: 1.43rem (20.02px) / 600 / 1.2. More-specific `.panel-header h1`: 1.25rem (17.5px) up to 1000px, 1.43rem from 1001px |
| Smaller headline | `headlineSmall`: 24 / 700 / 30 | `.landing-head h1`: 24px / 600; `.page h1` in `pages.css` retains `clamp(1.5rem, 3vw, 2.25rem)` (21–31.5px), except dashboard/triage headings overridden to 20px |
| Section / card title | `titleLarge`: 20 / 700 / 26 | `h2`: 1rem (14px) / 600 / 1.35; `.stat-card h2`: 14px / 600 |
| Row title | `titleMedium`: 16 / 600 / 24 | `.report-category`: 1rem (14px) / 500 / 1.3 |
| Compact title / report state line | `titleSmall`: 14 / 600 / 20 (`ReportTile` uses it for `StatusLabel`) | `.queue-title` in `staff-guide.css`: 1.125rem (15.75px) / 650; `.state-chip`: 0.8125rem (11.375px) / 400 |
| Primary body | `bodyLarge`: 16 / 400 / 24 | Root/body inherit 14px and normal weight, line-height 1.5; `.landing-sub` is 15px |
| Secondary body / help | `bodyMedium`: 14 / 400 / 20 | `.stat-card-sub`, `.triage-sub`, `.stat-row-label`: 13px; `.report-snippet`: 0.857rem (12px approximately) |
| Small body / metadata | `bodySmall`: 12 / 400 / 18 | `.report-date`: 0.857rem (about 12px); `.stat-note`, `.account-role`: 12px; `.stat-axis`, `.stat-time-unit`: 11px |
| Button / control label | `labelLarge`: 14 / 600 / 20; filled/outlined buttons override weight to 700 (filled also uses 0.5 letter spacing) | `button`, `input`, `textarea`, `select`: 0.93rem (13.02px); `.retry-button`, `.search-button`, `.landing-submit`: weight 600; triage controls also use explicit 12px |
| Small label / navigation | `labelMedium`: 12 / 600 / 16; navigation overrides weight to 700 selected, 500 otherwise | `.filter-chips button`: 0.857rem (about 12px); desktop `.site-nav a/button`: 1rem / 500 |
| Other Material slots | `displayLarge`, `displayMedium`, `labelSmall`: inherited unchanged | No one-to-one CSS role |

The app does not set a font family in this theme. The portal uses `--font`: locally installed Inter, then system
fallbacks; the token comment states that web fonts are not allowed by its CSP. Font availability and the numeric
sizes/weights of inherited Material slots cannot be confirmed from these project sources. Do not assign them an
invented size. Letter spacing explicitly set in the app: `headlineMedium` −0.3, `headlineSmall` −0.2, titles and
`bodyLarge`/`bodyMedium` 0, `bodySmall`/`labelLarge`/`labelMedium` 0.1. Local component overrides remain possible.

Other portal styles are local rather than a single type scale: `.map-kpi-value` is 1.57rem (21.98px),
`.stat-time-value` 18px, `.report-details h2` 1.1rem (15.4px), and legacy chart totals use rem-based sizes in
`dashboard.css` with phone overrides in `responsive.css`. Preserve the selector and breakpoint when comparing sizes;
the 12/13/14/16/20/28 scale in the redesign file's comment is not an exhaustive inventory of its declarations.

### Spacing: observed steps and proposed common scale

The scan covered `EdgeInsets` / `EdgeInsetsDirectional` and `SizedBox` in `app/lib`, and padding and gap declarations
in `portal/src/styles/*.css`. It records source operands, including responsive and overridden declarations, not
measured screen distances. Most app operands use 4, 8, 12, 16 and 24; 32 and 48 also occur. `SizedBox` can size a
control or photo, so its dimensions are not automatically spacing tokens.

| Source | Current steps | Relation to a 4-unit grid |
|---|---|---|
| App `AldiaSpace` | `xs` 4, `s` 8, `m` 12, `l` 16, `xl` 24, `xxl` 32, `xxxl` 48 dp | All on grid |
| Portal `--space-1` … `--space-6` | 0.25, 0.5, 0.75, 1, 1.5, 2.5rem = 3.5, 7, 10.5, 14, 21, 35px at the current root | **All deviate** from a 4px grid; their names do not imply matching app steps |
| Portal literal padding/gaps in `redesign.css` | Common operands: 8, 12, 16, 20, 24, 28, 32px | On grid (28px also occurs as 2rem) |
| App exceptions | 2 and 6dp in `PlaceText`, map attribution and compact rows; chip horizontal padding 6dp; input vertical padding 14dp | **Off grid**; intentional-looking local choices, not new shared steps |
| Portal literal exceptions | 1, 2, 3, 6, 9, 10, 11, 14, 18, 22px in `redesign.css` padding/gaps | **Off grid**, including report row padding 11px and workspace row-gap 14px |
| Portal rem exceptions | E.g. 0.35rem = 4.9px (status gap), 0.5rem = 7px, 0.75rem = 10.5px, 1rem = 14px, 1.25rem = 17.5px, 1.5rem = 21px | **Off grid**; other fractional rem operands must be converted using the same 14px root |

**Proposed common scale (not implemented):** 4, 8, 12, 16, 20, 24, 28, 32, 40, 48 logical units: dp in Flutter and
CSS px at default browser zoom. Keep the existing app names for 4/8/12/16/24/32/48; 20/28/40 are proposed extra
steps already present in portal layout. This is a scale for ordinary padding and gaps, not a requirement to round
every icon alignment, border, touch target or safe-area inset. Portal rem values need conversion against its actual
root before adopting that scale; no CSS root or token changes are made here.

Keep layout allowances separate: `AldiaSpace.target` is 48dp, `fabClearance` is 88dp; the report card reserves
`2 * target` for follow/share. The 20dp result spinner and 240/260dp `SizedBox` dimensions are control/media sizes.
Safe-area/keyboard additions, responsive gutters, `max()` and `calc()` expressions have no single fixed spacing
value without runtime geometry. Retain them as expressions rather than reporting a fabricated constant.

### Component rules supported by current code

| Component | Existing rule and source |
|---|---|
| Buttons | App theme: filled/outlined use stadium shapes and 52dp minimum height; text/icon controls use 48dp minimum targets. Filled primary darkens on press; outlined uses the darker link color. Keyboard focus adds a visible border. Portal `base.css`: neutral bordered default, primary `.retry-button` / `.search-button`, 2px focus ring with 2px offset; `redesign.css` adds primary submit styling. Preserve distinct primary and secondary actions and visible keyboard focus; dimensions differ below. |
| Filter chips | App `chipTheme`: stadium, outlined, surface background; selected uses `primaryContainer` and a check. Portal `.filter-chips button`: pill (999px radius), pale primary container, removal controls supplied by `panel.js`. These are filter actions, separate from report state indicators. |
| Cards / report rows | App `cardTheme`: zero elevation/margin, 20dp corners, 1dp outline-variant border. `ReportTile` overrides the card fill to `surface`, uses a 16:9 photo and 16dp content padding, and keeps detail, follow and share as separate semantic targets. Portal report sections use surface + 1px border + `--radius-lg`; the report list is a compact row with a 64×52px thumbnail, separate detail link and selected left inset highlight (`redesign.css`). Keep evidence, state and actions identifiable; the layouts are different. |
| Sheets / dialogs | App theme: surface, no tint, 28dp corners and bottom-sheet drag handle. `spring_bottom_sheet.dart` actually clips its `SheetContainer` to 16dp top corners; reduced motion uses the plain Material route without animation. `adaptive_sheet_route.dart` also uses package-owned platform sheets; their exact geometry is not established by this theme. Portal `mobile-filters.js` uses a native modal dialog, relocates the same controls, restores them/focus on close and closes on leaving the phone breakpoint. `.filter-sheet` caps height at 85dvh, scrolls and includes safe-area padding (`responsive.css`). |
| Empty states | App `EmptyState`: decorative 88dp circle / 40dp icon, title (`titleLarge`), optional help (`bodyMedium`) and optional single filled action; 24dp padding, max-width 360dp, scrolls at large text. Portal empty map results use title + help (move map/change filters), while errors have a separate retry action (`panel.js`); `.queue-empty` is text with 24px × 18px padding. Explain the empty condition and recovery; an icon or button is not universal across both products. |
| Status chip / label | Shared invariant: a visible word in normal text color accompanies the status encoding. App `StatusLabel`: 10dp dot with 2dp border, 8dp gap, flexible text; pending is hollow. Portal `.state-chip` / `.status-badge`: CSS circle (`::before`, 0.65rem = 9.1px) + word, gap 0.35rem = 4.9px. Pending case state uses a dashed outline. App detail chips are icon + word rather than dot + word; see differences below. |

### Known differences

These are source-confirmed differences, not implicit decisions to replace either implementation.

| Area | App today | Portal today |
|---|---|---|
| Palette / mode | Primary `#2A6FA8`, coral accent `#FF7A59`; light and dark themes | Shared primary `#2A6FA8`, coral `#FF7A59`, navy shell `#0B2A40`; full dark palette (`#12181D` background, `#1B2329` surface, `#22303A` container), system default and saved override. Coral key actions use `#1F2933` text. Adopted 2026-12-03. |
| Case-state hues (light) | Open amber `#B26A00`; work violet `#7E57C2`; resolved `#17735A`; closed `#6B7280` | Shared open amber `#B26A00`; work violet `#7E57C2`; resolved `#17735A`; closed `#6B7280` (2026-12-03) |
| Verifier verdict | `verified` uses the violet `inWork` color; rejected uses `danger` `#B91C1C` | Verified badge uses success green `#17735A`; rejected badge uses danger `#B91C1C`. `states.js` groups `rechazado_verificador` under `closed`, so its case chip is gray even though its verifier badge and rejected map pin are red |
| Pending encoding | Pending verdict and case dots are hollow, muted outline | Pending case and verifier dots use a hollow muted outline on the themed surface (2026-12-03) |
| State wording | `citizen_states.dart` provides citizen words, e.g. “Recibido”, “Cerrado”, “Ya está reportado” | `stateLabel()` uses the official `ui.states` dictionary even in public report details: “Nuevo”, “No procede”, “Duplicado”; groups also use “En trabajo” rather than app “En proceso” |
| Typography | Platform defaults, explicit app text overrides; `titleLarge` is 20 / 700 despite the older summary above saying titles 600 | Local Inter/system fallback, 14px root, mostly smaller 12/13/14px content and 600 headings; no shared typography tokens |
| Spacing | 4-based `AldiaSpace`, with local 2/6/14dp exceptions | Mixed rem and px, including off-grid padding/gaps; rem steps do not match app tokens |
| Controls | 52dp filled/outlined buttons; 48dp text/icon targets | Base buttons/selects start at 44px, but redesign inputs/search are 38px, filter chips 28px and pagination buttons 32px. Desktop toolbar rules (≥701px) set 30px period/queue tabs and 36px export/queue controls. Do not infer universal 44px phone targets: several overrides are unconditional |
| Shape / cards | 20dp themed cards, 12dp inputs, pill filter chips; `ReportTile` is a large-photo card | Radii: `--radius-lg` 0.75rem = 10.5px, `--radius` 0.625rem = 8.75px, `--radius-sm` 0.5rem = 7px; some dashboard cards explicitly use 12px; report list is a row |
| State chip shape | `StateChip` / `CitizenStateChip` / verdict `Chip` use an 18dp functional icon + word, 8dp corners, 8×4dp padding, not the themed pill/dot treatment | Case chip is a pill + dot + word; no equivalent functional state icon |
| Sheets | Theme 28dp; spring container 16dp; adaptive route shape delegated to its package | Filter sheet top corners use `--radius` (8.75px) and native dialog behavior |
| Empty state | Shared scrollable icon/title/help/action widget | Context-specific text/help, separate error retry; no equivalent shared illustrated empty component |

### Open question: status colors in Mis reportes

The team meeting of 2026-12-01 requested “azul en proceso, rojo rechazado, verde arreglado” in **Mis reportes**
(meeting request supplied with this documentation task, not an implemented token change). Two options remain open:

| Option | Trade-off |
|---|---|
| Keep current app tokens: violet work, red verification rejection, green resolved | Work remains distinct from blue primary/actions. It does not match the meeting's blue request, and the portal now shares the violet work color. Municipal closure currently remains gray, not red. |
| Adopt the meeting wording/colors: blue work, red rejected, green fixed | Matches the requested association, but blue would also mean primary/action; dot + word remains essential. The team must specify whether red “rechazado” means verifier failure, municipal refusal or both, and whether the change is local to Mis reportes or shared across products. No exact blue/red/green shades were supplied. |

No token or state mapping changes here. “Arreglado” is not the current `resuelto` label, and municipal rejection is
not a separate `rechazado` case state. See the [glossary clarifications](../GLOSSARY.md#ui-vocabulary-clarifications-2026-12-02)
before treating those meeting words as API identifiers or shipped UI text.

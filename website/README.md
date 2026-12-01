# AlDía public website

Public, Spanish-language project website for citizens, municipalities and partners.
It is a React 19 / JavaScript single-page application built with Vite. It includes a
scrolling story, an accessible public pitch, an estimate calculator, implementation
details and explicitly marked draft legal pages. No commercial terms or private
project material belong here.

Created by Codex, 2026-12-01.

## Run locally

Use Node.js 24 or newer. From `website/`:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Scripts: `dev`, `build`, `preview`, `test`, `lint`, `format`, `format:check`,
and `check`. `npm run check` runs lint, formatting verification, Vitest and the
production build. No browser is launched by any script.

## Build-time public configuration

`.env.example` contains **names only**, not a loadable configuration file. Do not
create or load environment files. Vite has `envDir: false`; provide these public
values through the process environment or the deployment service at build time.
They are embedded in the resulting public JavaScript and must never contain secrets.

| Variable               | Purpose                   | When missing or invalid                                             |
| ---------------------- | ------------------------- | ------------------------------------------------------------------- |
| `VITE_APP_ANDROID_URL` | Published Android app URL | Disabled “Próximamente” button with an explanation                  |
| `VITE_APP_IOS_URL`     | Published iOS app URL     | Disabled “Próximamente” button with an explanation                  |
| `VITE_PORTAL_URL`      | Municipal portal URL      | Disabled “Próximamente” button with an explanation                  |
| `VITE_CONTACT_EMAIL`   | Public project contact    | Email links are omitted; legal contact remains explicitly undefined |

Web destinations accept absolute HTTP/HTTPS URLs without embedded credentials.
Use HTTPS in production. Only public, authorized contact information should be set.
Changing a variable requires rebuilding; there is no runtime configuration endpoint.

## Routes and navigation

- `#/`: home
- `#/pitch`: public pitch; arrows, Page Down and Page Up move between blocks.
  Calculator controls retain their normal keyboard behavior. Buttons offer the
  same navigation and a native progress element exposes progress.
- `#/tecnologia`: implementation and limitations
- `#/legal/privacidad`, `#/legal/terminos`, `#/legal/aviso`: legal drafts

Home section links use `#/?seccion=historia` (also `problema`, `solucion`,
`tecnologia`, `municipalidades`, `equipo`, `descargar`) because the hash already
holds the route. Route changes reset scroll and focus the main heading; section
navigation scrolls and focuses the requested section. Unknown routes offer a
return home. Browser Back/Forward works through hash history.

## Static deployment

```sh
npm run check
npm run preview -- --host 127.0.0.1
```

Publish **the contents of `dist/`** to any static HTTPS host. Relative asset URLs
support deployment beneath a directory as well as a domain root. No server-side
router or SPA fallback is needed for hash routes. The website has no backend,
analytics, cookies, external fonts, embedded maps or third-party scripts. Source
links leave the site only when followed. Hosting access logs remain a hosting
operator responsibility.

The compiled site uses local scripts and styles and requires no inline script or
style permission. A compatible production response header is:

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'
```

Set it on the **production host**, not the Vite development server (which requires
a development WebSocket). Consider `X-Content-Type-Options: nosniff`,
`Referrer-Policy: no-referrer` and disabling camera, microphone and geolocation
through the host's Permissions Policy. The website itself requests none of these.

CI's `website` job copies the portal job's pinned checkout, Node 24 container,
`npm ci --ignore-scripts` and `npm run check`. The existing portal uses a container
rather than a `setup-node` action, so this job follows that same pattern.

## Content and assets

Brand and status values come from `../documentation/design-tokens.md`, with
system fonts, light/dark themes and status words alongside every colored dot.
The scene images in `public/img/k0-portada.webp` through `k6-cierre.webp` are
**illustrative AI-generated images**, supplied for this project. They depict the
same block at successive stages and will be replaced with real photographs that
the team has permission to publish. Every scene has a descriptive Spanish alt
text and an “Imagen ilustrativa” caption. No real citizen photographs are used.
The hero is prioritized; other scenes are lazy-loaded.

`src/content.js` holds the numbered public sources and their limitations. The
calculator's visit costs and percentages are scenario assumptions, not measured
savings. The Q378.71/m² reference is derived from the published contract total
and area. Annual visit savings and an illustrative recovery during a warranty
period are shown separately and must not be added.

Implementation claims were checked against `GLOSSARY.md`, API/verifier code and
READMEs, `documentation/operations.md`, and the citizen/staff authentication
decisions. Current limitations are visible: category recognition, completion-photo
upload, automatic assignment rules and outbound municipal integration are not
implemented. The legal drafts distinguish retention proposals from actual jobs,
include the newer pseudonymous citizen login data, and do not claim automatic
blurring, account deletion, certification or a deployed municipal integration.

## Visual composition and product captures

Updated by Codex, 2026-12-01. The home page uses a full-screen photographic
hero with overlapping app/browser frames and three sourced glass data cards;
a floating navigation pill that compacts on scroll; two-tone section headings;
a five-card solution bento; large problem metrics; a deep-blue architecture band
with chip nodes and a fine grid; full-width sticky story crossfades with glass
text cards and step progress; initial-based team cards; and an oversized cropped
footer wordmark. These patterns use AlDía tokens and original project content.

Motion enhancement is optional. Missing IntersectionObserver leaves content and
static story frames visible. Reduced motion disables entrance/hover movement and
crossfades and restores the static story, including when the preference changes
while viewing. The comparison uses a labeled native range control, supports
keyboard/touch, and describes its current position to assistive technology.

Only these reviewed captures are published under `public/img/product/`:

| Capture              | Placement                           | Processing                     |
| -------------------- | ----------------------------------- | ------------------------------ |
| `app-home.webp`      | Hero phone                          | Full capture, 1080 × 2400      |
| `app-report.webp`    | Solution phone                      | Full capture, 1080 × 2400      |
| `app-explore.webp`   | Municipal workflow phone            | Full capture, 1080 × 2400      |
| `portal-map.webp`    | Hero browser and wide solution card | Full capture, 1600 × 1000      |
| `portal-triage.webp` | Municipal workflow browser          | Full capture, 1600 × 1000      |
| `portal-stats.webp`  | Open311 / export card               | Upper content crop, 1600 × 715 |

All six were visually inspected before use. They contain demonstration data,
not product outcomes; captions state this distinction. Demo photo thumbnails
are synthetic. No login, detail, personal-data, empty-map or debug-banner capture
was added. Screenshots are static images, not embedded applications or maps.
ImageMagick converted the PNG sources to WebP at quality 80, stripped metadata,
and limited width to 1600px. The statistics crop uses the source rectangle
`2460x1100+420+0`, keeping the upper dashboard and excluding the sidebar and lower
charts. The original source PNGs and inspiration boards remain outside the repo.

## Verification status

Vitest checks route rendering and focus, unavailable/configured links, calculator
outputs and input updates, pitch keyboard behavior, story/reduced-motion
fallbacks, comparison announcements, navigation compaction/menu behavior and
live reduced-motion changes for entrance effects. These are DOM tests, not a visual or complete accessibility audit.

**Not verified in a browser in this environment.** Browser execution was prohibited
for this task. Follow [the manual verification script](VERIFICATION.md) outside
the sandbox before visual acceptance.

# AlDía public website

Public, Spanish/English project website for citizens, municipalities and partners.
It is a React 19 / JavaScript single-page application built with Vite, with a
scrolling story, product captures, technology overview and draft
legal pages. No commercial terms or private project material belong here.

## Run locally

Use Node.js 24 or newer. From `website/`:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Scripts: `dev`, `build`, `preview`, `test`, `lint`, `format`, `format:check`,
and `check`. `npm run check` runs ESLint, Prettier verification, Vitest and the
production build. No browser is launched by these scripts.

## Build-time public configuration

`.env.example` contains **names only**, not a loadable configuration file. Do not
create or load environment files. Vite has `envDir: false`; provide these public
values through the process environment or the deployment service at build time.
They are embedded in the resulting public JavaScript and must never contain secrets.

| Variable               | Purpose                            | When missing or invalid                                             |
| ---------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| `VITE_APP_ANDROID_URL` | Published Android app URL          | Disabled “Próximamente” button with an explanation                  |
| `VITE_APP_IOS_URL`     | Published iOS app URL              | Disabled “Próximamente” button with an explanation                  |
| `VITE_PORTAL_URL`      | Municipal portal URL               | Disabled “Próximamente” button with an explanation                  |
| `VITE_SITE`            | Regional edition: `gt`, `co`, `mx` | `gt` (Guatemala)                                                    |
| `VITE_CONTACT_EMAIL`   | Public project contact             | Email links are omitted; legal contact remains explicitly undefined |

Web destinations accept absolute HTTP/HTTPS URLs without embedded credentials.
Use HTTPS in production and only authorized public contact information.
Changing a variable requires rebuilding.

## Routes and navigation

- `#/`: home
- `#/tecnologia`: implementation and limitations
- `#/legal/privacidad`: privacy draft
- `#/legal/terminos`: terms draft
- `#/legal/aviso`: legal notice draft

Old `#/pitch` links now render home. There is no `#/producto` route; product
captures appear within home. Other unknown routes offer a return home.

Home section links use `#/?seccion=historia` (also `problema`, `solucion`,
`tecnologia`, `municipalidades`, `equipo`, `descargar`) because the hash already
holds the route. Route changes reset scroll and focus the main heading; section
navigation scrolls and focuses the requested section. Back/Forward uses hash history.

## Content and assets

`src/content.js` holds team names, approved photo slugs, story frames and public
sources with their limitations. Numeric claims belong in its `sources` records;
metric values and labels are stored alongside their source, not invented in UI
components. Guatemala shows citizen-service activity and one explicitly labeled
pothole example. Colombia shows UMV pothole activity, Bogotá Te Escucha requests and the IDU
road-condition category “poor”, with separate source limitations and Colombian
guarantee rules. Mexico uses its own optional source list and displays only metrics attached to those records; without records it shows general text without figures.
The original illustrative pothole story remains as an example, with local vocabulary;
regional drafts label it as Guatemala context; Colombia uses a generic inspection step without
linking the Guatemala municipal procedure. Product screenshots remain Guatemala demo data,
not evidence of deployments in other cities.

Team portraits are optional: add a consented photo, then list its slug in
`teamPhotos`. Missing, unlisted or failed images show initials. See the
[portrait specification](public/img/team/README.md).

The street scenes, `public/img/k0-portada.webp` through `k6-cierre.webp`, are
AI-generated illustrations of the same block. Captions label them “Imagen
ilustrativa” (plural in the comparison); the legal notice explicitly identifies
their AI origin. They do not document real citizen reports or municipal repairs.

The six static product captures in `public/img/product/` come from the local
app/portal stack with synthetic demo seed data: `app-home.webp`, `app-report.webp`,
`app-explore.webp`, `portal-map.webp`, `portal-triage.webp` and `portal-stats.webp`.
They are labeled as product demonstration data, not pilot results. Photo
thumbnails are synthetic. See [local stack setup](../documentation/dev-setup.md#without-docker)
and [demo seed](../backend/api/README.md#demo-data).

## Static deployment

From `website/`:

```sh
npm run check
npm run preview -- --host 127.0.0.1
```

Publish **the contents of `dist/`** to a static HTTPS host. Vite's `base: './'`
supports deployment beneath a directory or at a domain root. Hash routes do not
require a server-side router or SPA fallback.

The CI `website` job in `.github/workflows/ci.yml` runs in `node:24-slim`, uses
checkout pinned to a commit SHA with persisted credentials disabled, and runs
`npm ci --ignore-scripts` followed by `npm run check` from `website/`.

Before deploying:

- Confirm the team names and roles in `src/content.js` with the team.
- Have the legal drafts reviewed and resolve the pending operator/contact details.
- Set the public app, portal and contact values above and rebuild.
- Complete the [manual browser verification](VERIFICATION.md) against the build.

## Privacy and security headers

The website has no backend, analytics, cookies, external fonts, embedded maps or
third-party scripts. Source links leave the site only when followed. The compiled
site needs no inline script or style permission; a compatible production header is:

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'
```

Set it on the production host, not on the Vite development server (it needs a
development WebSocket). Also consider `X-Content-Type-Options: nosniff`,
`Referrer-Policy: no-referrer` and a Permissions Policy that disables camera,
microphone and geolocation.

## Design and stated limitations

Colors and status values come from
[`documentation/design-tokens.md`](../documentation/design-tokens.md), with system
fonts, light and dark themes, and a status word next to every colored dot. Motion
is optional: reduced motion disables entrance and hover movement and shows the
story as static frames.

Implementation claims follow `GLOSSARY.md`, the API and verifier code and the
authentication decisions. The site states what is not implemented yet: category
recognition, completion-photo upload, automatic assignment rules and outbound
municipal integration. The legal drafts do not claim automatic blurring, account
deletion, certification or a deployed municipal integration.

## Regional editions and languages

`src/sites.js` defines each edition's country, city, owner, hero path, currency,
local vocabulary, sources and metric source indices (zero-based). Ownership:

| Code | Country / city                  | Owner    | Status                              |
| ---- | ------------------------------- | -------- | ----------------------------------- |
| `gt` | Guatemala / Ciudad de Guatemala | Isa      | Default edition                     |
| `co` | Colombia / Bogotá               | Helmut   | DRAFT: Helmut must confirm the city |
| `mx` | México / Ciudad de México       | Fernando | DRAFT: Fernando/Helmut must confirm |

Select at build time without environment files:

```sh
VITE_SITE=co npm run build
```

Preview an edition on any build with `?sitio=co` **before the hash**, for example
`http://127.0.0.1:4173/?sitio=co#/`. The preview takes precedence over `VITE_SITE`.
Unknown preview codes use the configured build edition; an invalid build code
uses `gt`. Follow hash links normally; the edition stays selected.

To add a country:

1. Add an entry in `src/sites.js`, including an owner, currency and draft status.
2. Confirm the city and regional vocabulary with that owner. Spanish singulars and plurals for
   local pothole, sidewalk, drain and place terms are applied by `useT()`; English uses US terms.
3. Add a licensed representative image at `public/img/sites/<code>/hero.webp`,
   accurate alt text, and localized alt text and visible credits in `src/regionalPhotos.js`
   (`regionalPhotoCredits`, keyed by edition). Follow the
   [city image specification](public/img/sites/README.md). Images are detected at
   build time. Until then a clearly labeled Guatemala illustration is used.
4. Add verifiable source records to a regional list and select them in `src/sites.js`.
   Mexico loads the optional `src/sources/mexico.js` export `mexicoSources` and
   derives its metric indices from records with a `metric`. Leave both lists empty
   until sources exist. Do not copy Guatemala figures into another country.
5. Add new display strings and alt text to both translation objects, then run
   `npm run check` and the external browser checklist.

`src/i18n/es.js` and `src/i18n/en.js` are plain objects, keyed by Spanish source
copy. `src/i18n.jsx` supplies `useT()` and a language provider without a library.
Use `t(key, { name: value })` for interpolated strings. Spanish is the fallback;
English browser language selects English initially. An explicit `?idioma=es|en`
choice takes precedence, so edition links retain language even without storage. An explicit ES/EN choice
wins over browser language and is stored as `aldia-language` in localStorage.
The switch exposes `aria-pressed` and updates `<html lang>` and page titles.
Storage failure does not break it. Legal documents remain `lang="es"`; English
visitors see a note that the Spanish draft is the reference.

## Legal draft updates (2026-12-03)

- Consistent public name **AlDía**, project team **Equipo AlDía**, and explicit
  **proyecto en desarrollo** notice in legal documents and the footer.
- Contact remains an explicit unpublished placeholder unless a public email is
  configured. Operator, jurisdiction and deployment details require confirmation.
- Privacy now describes local language-preference storage. Removed unsupported
  proposed retention durations and exact session durations from public copy.
- Removed calculator references from legal pages after retiring the pitch route.
  Existing calculator code and isolated tests remain; it has no public route.
- Legal notice now marks the operating entity as pending confirmation. It does
  not assert incorporation status. Existing limitations on authenticity,
  municipal response, repairs, integrations and account deletion remain explicit.
- The English note identifies the Spanish documents as the reference; this is
  not a substitute for review of each future country's legal requirements.

## Verification

`npm run check` runs lint, formatting, DOM tests and the production build. Tests
cover routes and focus, retired pitch fallback, configured/unavailable links,
calculator controls, story and reduced motion, comparison announcements, menus,
language persistence/browser defaults/storage failure, legal language annotation,
regional selection and vocabulary, sourced metrics and portrait fallback.
They do not replace browser, visual or complete accessibility checks; follow
[VERIFICATION.md](VERIFICATION.md) outside the sandbox.

Meeting implementation and documentation: Codex, 2026-12-03.

## Colombia source review (2026-12-19)

Codex, 2026-12-19. `colombiaSources` keeps Colombian records separate from the
unchanged Guatemala list. Source notes include periods, scope and the location
of each figure. Colombia uses local reference numbers; Guatemala retains its
existing references. The retired Guatemala calculator is unavailable in other
editions because its law, currency and cost assumptions are specific to Guatemala.

The IDU report publishes seven condition categories rather than one “bad roads”
percentage; only the published 7% “poor” category is used as a metric. No combined
percentage is inferred. Bogotá Te Escucha publishes “645 thousand”; this precision
is retained. No separate line-195 volume or monthly pothole average is claimed.
The March 2026 pothole bulletin has an inconsistent accumulated total, so the
annual UMV figure is taken from the November 2026 official balance instead.
Bogotá remains a draft pending Helmut's city confirmation and local image review.

## Public-space categories and edition navigation (2026-12-19)

Codex, 2026-12-19. Home now introduces all six supported API categories immediately
following the hero, ordered as pothole, damaged sidewalk, open drain, street light,
graffiti and accessibility. `src/Categories.jsx` follows the API IDs and groups; Spanish
names and examples use each edition's vocabulary from `src/sites.js`. The pothole
story is explicitly one illustrated example. Sources still describe their actual
pothole or citizen-service scope; they do not quantify all six categories.

The footer edition navigation lists Guatemala, Colombia and Mexico, marks the
current edition with `aria-current`, and labels the latter two as drafts. Links
keep the hash route (including section), other query parameters and ES/EN choice.
All three editions can use `public/img/sites/<code>/hero.webp`; missing or failed
photos fall back to the labeled Guatemala illustration. Optional credit and Mexico
source modules are discovered with eager Vite globs, so builds also work before
those files arrive. Rebuild after adding a module or photo.

DOM tests use the existing Vitest / React DOM harness. Testing Library is not an
installed dependency; this update adds none. Browser acceptance, including 390px
layout and rendered contrast, still follows `VERIFICATION.md` outside the sandbox.

## Browser review corrections (2026-12-19)

Codex, 2026-12-19. Edition vocabulary includes contracted place phrases and local
city-government names. Templates use those forms or gender-neutral descriptions.
Header country links share the footer URLs, retaining route, query and language;
on small screens they appear inside the menu. Category cards use tinted icons and
compact horizontal rows up to 600px. Metric scope notes use native disclosures,
with references always outside them. Photo credit author and license are separate
from translated labels. Full-page tests cover all six country/language pairs;
visual height and layout still need browser review outside the sandbox.

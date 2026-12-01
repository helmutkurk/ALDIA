# AlDía public website

Public, Spanish-language project website for citizens, municipalities and partners.
It is a React 19 / JavaScript single-page application built with Vite, with a
scrolling story, public pitch, estimate calculator, technology overview and draft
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

| Variable               | Purpose                   | When missing or invalid                                             |
| ---------------------- | ------------------------- | ------------------------------------------------------------------- |
| `VITE_APP_ANDROID_URL` | Published Android app URL | Disabled “Próximamente” button with an explanation                  |
| `VITE_APP_IOS_URL`     | Published iOS app URL     | Disabled “Próximamente” button with an explanation                  |
| `VITE_PORTAL_URL`      | Municipal portal URL      | Disabled “Próximamente” button with an explanation                  |
| `VITE_CONTACT_EMAIL`   | Public project contact    | Email links are omitted; legal contact remains explicitly undefined |

Web destinations accept absolute HTTP/HTTPS URLs without embedded credentials.
Use HTTPS in production and only authorized public contact information.
Changing a variable requires rebuilding.

## Routes and navigation

- `#/`: home
- `#/pitch`: eight-block public pitch
- `#/tecnologia`: implementation and limitations
- `#/legal/privacidad`: privacy draft
- `#/legal/terminos`: terms draft
- `#/legal/aviso`: legal notice draft

There is no `#/producto` route; product captures appear within the home and pitch
pages. Unknown routes offer a return home.

The pitch supports normal scrolling, previous/next buttons, and arrow keys or
Page Down / Page Up while focus is within its content. Inputs, buttons, links and
other editable controls retain their normal keys; modified shortcuts are ignored.
Block navigation focuses the next heading and respects reduced motion. A native
progress element tracks the active block; scrolling updates it through
IntersectionObserver when available.

Home section links use `#/?seccion=historia` (also `problema`, `solucion`,
`tecnologia`, `municipalidades`, `equipo`, `descargar`) because the hash already
holds the route. Route changes reset scroll and focus the main heading; section
navigation scrolls and focuses the requested section. Back/Forward uses hash history.

## Content and assets

`src/content.js` holds team names, story frames and numbered public sources with
their limitations. Calculator outputs are illustrative assumptions, not measured
savings. Annual visit savings and warranty-period recovery are separate outputs
and must not be added.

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

## Verification

`npm run test` currently passes **19 tests in one file**. These DOM tests cover
routes and focus, configured/unavailable links, configuration validation,
calculator outputs and controls, pitch keyboard navigation, story behavior,
comparison announcements, navigation/menu behavior and reduced-motion changes.
They do not replace browser, visual or complete accessibility checks; follow
[VERIFICATION.md](VERIFICATION.md) for manual verification.

# Regional hero photos

Paths: `gt/hero.webp`, `co/hero.webp` and `mx/hero.webp` now exist. Each photograph
has its source, license, attribution and alt text in the README beside it.

Use a representative city view, landscape 16:9, at least 1600 × 900 pixels,
WebP, preferably under 250 KB. Avoid identifiable people, plates and private
information. Confirm the license permits public website use and redistribution
in this public repository before adding a photo.

Include a credit line in the site's `photoCredit` field and a README beside the
image with photographer, original source URL, license URL and any required
attribution. Supply Spanish and English alt text and set `illustration: false`
in `src/sites.js` when replacing the illustration. The website detects regional
hero files at build time; until supplied it shows a clearly labeled Guatemala
illustration. Do not present that fallback as a photograph of the selected city.

Codex, 2026-12-03.

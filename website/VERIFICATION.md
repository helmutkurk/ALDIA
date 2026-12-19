# Browser verification script

Manual script for visual acceptance. A first, partial run is recorded in
[Results](#results-2026-12-01-partial); the rows not listed there are still pending.
Do not install a browser automation dependency for this check.

## Start outside the sandbox

Run from the repository root in an unrestricted local terminal:

```sh
cd website
npm run check
npm run preview -- --host 127.0.0.1 --port 4173
```

Open `http://127.0.0.1:4173/#/` in your existing browser. Use developer tools to
set the viewport to **1440 × 900**, **720 × 1000**, then **390 × 844**. Repeat in
light and dark appearance, with normal and reduced motion. Save reviewed
screenshots locally under `website/verification/` (ignored by Git); use names
such as `home-390-dark.png`, `story-1440-light.png`, `story-720-reduced.png`.
Keep screenshots synthetic and exclude browser chrome and private information.

## Execute and record

| Screen / state                  | Action                                                                         | Expected result                                                                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home, all three widths          | Scroll the whole page; inspect console and Network                             | No horizontal overflow, clipped copy, overlapping cards, console errors, missing images or third-party requests. Fixed header remains usable.                  |
| Home hero                       | Read text and inspect image loading                                            | Readable headline and explanatory copy, visible image caption; hero prioritized, other scenes lazy-loaded.                                                     |
| Narrow navigation               | Open menu, Tab through links, press Escape                                     | Expanded state announced, links reachable, Escape closes and returns focus to menu button.                                                                     |
| Keyboard, every route           | Use Tab/Shift+Tab and skip link; follow routes, Back/Forward                   | Visible focus, meaningful labels, no trap. Route changes return to top and focus h1.                                                                           |
| Home sections                   | Follow each header link, including the same link twice                         | Target section is visible below the fixed header and receives focus.                                                                                           |
| Story, normal motion            | Scroll slowly through all eight steps, then upward                             | Sticky frame crossfades to the matching scene. Active step indicator and caption agree; no blank frame.                                                        |
| Story, reduced motion           | Enable reduced motion, including while already on the page                     | Sticky presentation disappears; static image and caption appear alongside each step; no animation.                                                             |
| Missing links                   | Build with variables absent; inspect all app/portal CTAs                       | “Próximamente” controls disabled with contextual explanations; no email link, `undefined` URL or dead active link.                                             |
| Configured links                | Rebuild with authorized public build variables                                 | Android, iOS, portal and email point to the supplied destinations. Test one platform configured and the other missing.                                         |
| Legal and technology            | Open all four routes directly and through links                                | Correct h1, legal draft marker, configurable/undefined contact, factual limitations; no automatic deletion or photo-recognition promises.                      |
| Unknown route                   | Open `#/missing`                                                               | Readable not-found page and working return-home link.                                                                                                          |
| Zoom / long content             | Set 200% zoom; inspect team names, legal text and CTA explanations             | Content reflows, remains readable and operable without horizontal scrolling.                                                                                   |
| Contrast / assistive technology | Check actual rendered colors with contrast tools and read with a screen reader | Text at least 4.5:1; control boundaries and focus at least 3:1. State words read alongside dots; headings, figures and live calculator outputs understandable. |

Record browser version, viewport, appearance, motion preference, console findings,
screenshots actually reviewed, and any corrective changes. Do not describe the UI
as visually accepted until these checks and screenshot reviews have been completed.

## Second visual pass — pending browser review

Use the same external preview command above.
Also review the following at each viewport and at 200% zoom:

- Hero: full-bleed scene, white copy at the lower left, readable source links,
  product phone and two non-numeric cards. Desktop
  includes an overlapping portal window; narrow screens keep the phone. Check
  that long configured CTAs and unavailable explanations remain readable.
- Floating navigation: scroll past 48px and back; the pill compacts and expands.
  At narrower widths, open the menu, follow a section link, and close with Escape.
- Story: photos stay in the right column; glass cards scroll in the left column, eight-step indicator follows the crossfades from k1 through k6. Switch
  reduced motion on while viewing: all eight static scenes and text remain visible.
- Bento: wide portal card, tall app card, four labeled verification checks,
  before/after comparison and the cropped statistics panel. The screenshot data
  must remain clearly marked as demonstration data.
- Comparison: focus the labeled slider; use arrows, Home and End, then touch/drag.
  Verify both image endpoints, divider position and announced percentage. The
  labels and development limitation stay visible with reduced motion.
- Technology: check the deep-blue band, thin connectors, chip labels and four
  corner crosses. Check text contrast in both system appearances.
- Entrance effects: cards move only 12px and become visible once in view. Keyboard
  focus must reveal cards. Reduced motion removes fades and hover movement.
- Footer and team: inspect names, roles, navigation, legal links and the deliberately
  cropped decorative wordmark. Only the decorative wordmark may be clipped.

## Meeting acceptance — 2026-12-03 (pending)

No browser was launched during this implementation. Run the preview above outside
the sandbox and record actual results here before visual acceptance.

- Open `#/pitch`: it renders home; no pitch links or controls remain.
- On desktop, confirm story text stays left, photos right throughout scrolling.
  The glass cards use white at 94%, blur and saturation, a light border and soft
  shadow. On mobile, each step is followed by its static image.
- Test reduced transparency and unsupported backdrop filtering: cards are solid.
  Test reduced motion both initially and while scrolling: static frames appear.
- Confirm the Problem metrics form one brand-blue box with white text, labeled
  Guatemala context and a sourced pothole example. Verify no figure overlaps.
- Preview `/?sitio=co#/` and `/?sitio=mx#/`: draft city labels, localized vocabulary,
  edition-specific metrics where sourced, labeled Guatemala fallback image and story.
- Switch ES/EN with keyboard. Check navigation, all sections, alt text, slider
  announcements, technology, not-found page and legal reference note. Reload:
  the chosen language remains; focus stays on the switch when toggling.
- Confirm the blue citizen-app card contains the home capture inside a phone.
- With no approved portraits, initials show. After consented portraits are added,
  check each crop and alt text; a missing file must fall back to initials.
- Check hero/header long English labels at 320px and 200% zoom, including menu
  dismissal with Escape and visible focus in both system appearances.
- Body text in glass cards is navy `#0B2A40`. Its theoretical worst case over a
  black backdrop with 94% white is above 4.5:1. White on the blue `#2A6FA8` metrics
  band is also above 4.5:1. Measure actual rendering and every other text/focus
  treatment in the browser; DOM tests do not establish visual acceptance.

The automated DOM tests do not establish visual acceptance.

Checklist update: Codex, 2026-12-03.

## Results 2026-12-01 (partial)

Google Chrome 157 on Linux, Vite development server, dark system appearance,
normal motion. Widths 390, 720 and 1440 px were tested in a same-origin iframe
(the tiling window manager does not allow resizing the window), at 844 px height.

| Check                                                                                             | Result                                                                     |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Horizontal overflow on `#/`, `#/pitch`, `#/tecnologia`, `#/legal/privacidad` at 390, 720, 1440 px | None (`scrollWidth` equals `clientWidth`)                                  |
| Every route renders an `h1`, including `#/legal/terminos`, `#/legal/aviso` and an unknown route   | Yes; unknown route shows «Página no encontrada»                            |
| Images on home (24) and pitch (13)                                                                | All loaded, none broken                                                    |
| Console after a reload of home and pitch                                                          | No errors or warnings                                                      |
| Pitch: Page Down from the first block, three times                                                | Progress 1/8 → 4/8, focus moves to each block heading                      |
| Bento portal card at 720 px                                                                       | The product capture is cropped by the card on purpose; copy is not clipped |

Not checked yet: light appearance, reduced motion, 200% zoom, screen reader and
contrast measurements, narrow navigation menu, comparison slider, configured
build-time links, and screenshot review at each width.

## Country edition acceptance — pending external browser review

Codex, 2026-12-19. With the preview running, repeat the widths and themes above
for `/?sitio=gt#/`, `/?sitio=co#/` and `/?sitio=mx#/`:

- The six category cards appear after the hero, with local names and examples.
  Guatemala uses tragante; Colombia uses sumidero and andén; Mexico uses coladera.
- Footer edition links mark the current edition and drafts. Change language,
  navigate to technology or a home section, then switch edition: route and
  language remain selected, including when localStorage is blocked.
- A supplied city photo has its localized alt and a visible credit. With a missing
  or failed photo, the Guatemala illustration and its label appear instead.
- Check the hero and credit at 200% zoom and 390px: neither clips nor overlaps.
  Hero actions stack, category cards fit one column, and no page overflows.
- Check keyboard focus on edition/source links and all controls. Check light/dark
  contrast, including the blue app card and story with reduced motion enabled.

No browser was launched in the sandbox for this update. External preview command:
`npm run preview -- --host 127.0.0.1 --port 4173` (from `website/`).

Static contrast calculation for the changed text treatments (not browser acceptance):
light token pairs ≥5.33:1, dark token pairs ≥6.95:1; white on the fixed blue
app/metrics cards 5.33:1; hero subtitle over the brightest possible photo through
the 72% navy overlay 5.49:1; navy story text over 94% white on a black photo
12.95:1. These calculations use WCAG relative luminance and sRGB compositing.

# Report flow review against SeeClickFix

Notion CC-TASK-64. 2026-12-02, Fernando's session. Compares the app's **Reportar** wizard on `develop` (904afef, checked
on the Android emulator, see #49) with the SeeClickFix reference in
[`documentation/ui/app-reference-seeclickfix.md`](../../../documentation/ui/app-reference-seeclickfix.md) and public city
guides for SeeClickFix (Richmond Hill GA, San Rafael CA, Las Vegas NV, Bellingham WA). City apps differ in details; the
reference screenshots are the baseline.

## Side by side

| # | SeeClickFix | AlDía today | Same? |
|---|---|---|---|
| 1 | Sign in or register only at submit, optional; anonymous allowed | **Entra a AlDía** right after onboarding; blocks the app | differs |
| 2 | Location: "Is this the correct address?", address search on the map, confirm button | **Ubicación**: summary row, search field **and** a separate **Buscar dirección en el mapa** link, map, **Confirmar ubicación** | mostly |
| 3 | Category: search field and grouped list | **Categoría**: search and groups (Movilidad, Espacio público, Servicios) | same |
| 4 | Nearby: "Is this your request?" cards with follow, then next | none; a duplicate is found only by the server after the photo is sent | differs |
| 5 | Photo or video, optional ("No photo"), more than one allowed | **Foto**: one live photo, required | differs on purpose |
| 6 | Description and per-category extra questions on one screen | **Detalles**: optional note only, its own step | differs |
| 7 | No separate review step; submit from the last screen | **Revisar y enviar**: repeats place and category twice (#49, bug 7) | differs |
| 8 | After submit: the request page, with follow and share | Result: title, full UUID reference, two chips, **Cerrar** | differs |

The order of the core steps (place → category → photo) already matches the reference.

## What the differences cost the citizen

- **No nearby step (4).** On the emulator, a second Grafiti report at the same point was rejected with
  `duplicate nearby` *after* the person had taken and sent the photo; the app then says *Falta ajustar la foto*, which
  points to the photo, not to the existing report. SeeClickFix shows the match before any photo work.
- **Login at start (1).** A first-time person must give a phone number before they can even look at the map.
- **Two steps for a note and a review (6, 7).** Five screens for one report; the last two repeat information.
- **Result screen (8).** The 36-character reference means nothing to a citizen, and there is no way to share or open
  the report from there.

## Proposals

| # | Change | Why | Effort | Status |
|---|---|---|---|---|
| A | Add the conditional **¿Es este tu reporte?** step after Categoría, only when `GET /api/reports/nearby` returns matches; skip it offline | Avoids the late `duplicate` rejection; decision 7 already chose this | M (`ReportRepository.duplicates` exists) | planned as Phase 3 step 6 |
| B | Move sign-in to **Enviar reporte** (phone sheet when there is no account) | Lets people explore first; decision 2 already chose this | M (app + `REQUIRE_CITIZEN_LOGIN`) | planned as Phase 3 step 5 |
| C | Merge **Detalles** into **Revisar y enviar**: the note field sits on the review screen; drop the duplicated place card | One screen less (5 → 4, or 5 with A); fixes #49 bug 7 | S | new |
| D | When the server rejects with `duplicate`, title the result *Ya está reportado* and show the existing report with **Seguir este reporte**, not *Falta ajustar la foto* | The problem is not the photo | S | new |
| E | Result screen: show the report card (photo, state, place) with **Ver en Mis reportes** and **Compartir**; a short reference instead of the UUID | Matches the reference; the short reference is an open to-do in `dashboard-shared.md` | S–M | new |
| F | Location step: keep one search entry (the field) and drop the **Buscar dirección en el mapa** link | Two controls for one action | S | new |
| G | Per-category questions (for example *¿Hay riesgo de caída?* for Tragante abierto) | Helps triage, but needs API and portal fields | L | later, not for the MVP |

Keep as they are, on purpose: the live photo is required and there is one photo per report (verification is the point of
AlDía); no anonymous reports (decision 1, phone code).

Suggested order: A and D together (same duplicate problem), then B, then C and E, then F.

## Sources

- [`documentation/ui/app-reference-seeclickfix.md`](../../../documentation/ui/app-reference-seeclickfix.md) (Helmut's
  screenshots, 2026-11-19)
- Richmond Hill GA, Concern or Complaint: https://richmondhill-ga.gov/389/Concern-or-Complaint
- San Rafael CA, SeeClickFix: https://cityofsanrafael.org/seeclickfix
- Las Vegas NV, Get things fixed with the SeeClickFix app:
  https://www.lasvegasnevada.gov/News/Blog/Detail/get-things-fixed-with-the-seeclickfix-app
- Bellingham WA, SeeClickFix FAQ: https://cob.org/about/contacts/report/seeclickfix-frequently-asked-questions

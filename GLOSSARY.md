# AlDía glossary

The shared language of the app, the portal, the API and the verifier. Use these words in code, docs, commits and
conversations. Each term gives the English word (code and docs), the contract identifier in backticks where one exists,
and the Spanish word the user sees. When two words exist for one idea, use the first one and avoid the others.

Folder glossaries add detail for one area: [app](app/GLOSSARY.md) (Explorar). If a folder glossary and this file
disagree, this file wins and the folder glossary is fixed.

## Product and people

**AlDía**:
The product: citizens send verified photo reports of street problems, and municipalities see and handle them.
Written "AlDía" in all user-facing text; "Aldia" or `aldia` only in code, folder and package names.
_Avoid_: Ciudad Check, CiudadCheck (old names)

**Mark** and **wordmark**:
The two forms of the AlDía logo. The **mark** is the open A with the coral check, for icons and small places. The
**wordmark** is the full **AlDía.** lettering, for headers and footers. Files and size rules:
[brand logo](documentation/brand/logo/README.md).
_Avoid_: icon (that is the app or tab icon), symbol

**Citizen** (`citizen`, UI *ciudadano*):
A person who uses the app to send or follow reports. A citizen may be anonymous or signed in with a phone code.
_Avoid_: user (ambiguous with staff), worker, reporter, client

**Municipality** (UI *municipio*):
The local government that receives reports and handles them. It is the customer of the portal.
_Avoid_: city, government (use only for the national level or the pitch), client, entity

**Staff** (`staff`, UI *personal*):
Municipality employees who sign in to the portal to handle reports. Every staff member has one role.
_Avoid_: admin (that is one role), operator (that is one role), user, official

**Role** (`role`):
What a staff member may do: **operator**, **supervisor** or **admin**. The system itself acts with the role `system`.

**Operator** (`operator`, UI *operador*):
Staff role for daily triage and handling of reports.

**Supervisor** (`supervisor`):
Staff role that may also override verifier rejections, reopen closed reports and hide reports.

**Admin** (`admin`):
Staff role with all supervisor rights that also manages staff accounts.

**Other entity** (UI *otra entidad*):
An institution that is not the municipality and is responsible for a problem (for example a utility company).

## Reports

**Report** (`report`, UI *reporte*):
One street problem sent by a citizen: one photo, one point, one category, an optional note. It is the core object of
AlDía.
_Avoid_: case, ticket, issue, incident, request, complaint, denuncia

**Category** (`category`, UI *categoría*):
The kind of street problem. The list is fixed: `accessibility`, `sidewalk`, `pothole`, `graffiti`, `open_drain`,
`street_light`. Ids are stable; only the Spanish labels may change.
_Avoid_: type, service (Open311 word only)

**Category group** (`group`):
A heading that bundles categories in the app and the portal: **Movilidad**, **Espacio público**, **Servicios**.

**Note** (`note`, UI *descripción* / *detalles*):
The citizen's optional text about the problem, at most 280 characters.
_Avoid_: comment, description (in code)

**Capture time** (`captured_at`):
When the citizen took the photo. Different from **created at**, when the API stored the report.

**Point** (`latitude`, `longitude`, UI *ubicación*):
The place of the problem that the citizen confirmed. It is public, like the photo.
_Avoid_: address (an address is only a search help), position, GPS

**Reference** (UI *Referencia*):
The report id as the citizen sees it, to quote it to the municipality.

**SLA** (`sla_hours`):
The target time, per category, in which the municipality should resolve a report.

**Overdue** (`vencidos`, UI *vencido*):
An open report older than the SLA of its category.

## Verification

**Verifier** (UI *verificador*):
The internal service that checks each photo before the report is accepted. It checks usability and consistency, not
truth: a passed report is not proof of a real problem.
_Avoid_: validator, AI

**Heuristic mode** and **model mode** (`VERIFIER_MODE`):
The two ways the verifier runs. **Heuristic mode** is the default: local checks only, and the category is not
recognized from the photo. **Model mode** is optional: it also checks the category by comparing the photo with
examples through an outside embedding provider. Say "model mode", not "the AI".

**Redaction**:
In model mode, hiding faces and licence plates in a copy of the photo before that copy leaves the server.
_Avoid_: blurring, anonymization (redaction lowers the risk; it does not make the photo anonymous)

**Check** (`check`):
One named test of the verifier or the API, with a pass or fail and a reason (`image`, `place`, `freshness`,
`sharpness`, `exposure`, `exif_time`, `exif_gps`, `screen_photo`, `category`, `duplicate`).

**Hard check**:
A check that rejects the report when it fails. All checks are hard except `screen_photo`.

**Soft check**:
A check that only gives a hint and never rejects. Today only `screen_photo`.

**Verification status** (`status`):
The verifier's verdict on a report: `pending` (no answer yet), `verified` or `rejected`. It never changes after the
answer, except by a supervisor override.
_Avoid_: state (that is the case state)

**Verified**:
A report whose verification status is `verified`. Only use it for photos, never for phone numbers (see **Phone
verification**). Only verified reports reach the portal, the public map and every public list; the citizen still sees
their own reports in the app.

**Verifier rejection** (`rechazado_verificador`, UI *Falta ajustar la foto*):
A report whose photo failed a hard check. The citizen can fix it and send it again.
_Avoid_: rejected report (ambiguous with a staff closure)

**Override**:
A supervisor's decision that moves a verifier rejection to `nuevo`, with an internal note.

**Duplicate check** (`duplicate`):
The API's check that rejects a new photo that is almost the same as a report of the same category close by.

**Nearby reports** (UI *¿Es este tu reporte?*):
Open reports of the same category near a point, so a citizen can follow one instead of sending a copy. The API offers
them; the app does not show them before sending yet (planned).

**Manual review** (UI *revisión manual*):
A future path in which a person checks a photo that the verifier rejected many times. Not built yet.

## Case handling

**Case state** (`state`, UI *estado*):
Where a report is in the municipality's handling, one of eleven values:
`pendiente_verificacion`, `rechazado_verificador`, `nuevo`, `en_revision`, `programado`, `en_proceso`, `resuelto`,
`no_procede`, `fuera_de_competencia`, `duplicado`, `oculto`.
_Avoid_: status (that is the verification status), resolution, stage

**State group** (`state_group`):
The public bucket of a case state: `pending`, `open`, `in_work`, `resolved`, `closed`, `hidden`. Map colors, legends
and filters use state groups.

**Resolution** (`resolution`):
A legacy summary of the case state (`open`, `acknowledged`, `fixed`, `closed`), kept only for old clients and Open311.
Do not use it in new work.

**Transition** (`transition`):
One legal change from one case state to another, done by the system or by staff. Illegal transitions are refused.

**Event** (`event`, UI *Historial*):
The record of one transition: when, who, from which state, to which state, and the public note. The list of events is
the report's **timeline**.
_Avoid_: log, activity, history (in code)

**Actor** (`actor`, `actor_role`):
Who did a transition: a staff username or `system`.

**Public note** (`public_note`, UI *Mensaje del municipio*):
A message from staff to citizens, shown on the report.

**Internal note** (`internal_note`):
A message only staff can read.

**Assignee** (`assignee`, UI *Departamento o cuadrilla*):
Who handles a report now: a municipal department (for example Obras Públicas) or a crew. Free text; the portal
suggests departments by category.
_Avoid_: owner, responsible

**Duplicate** (`duplicado`, `duplicate_of`, UI *Ya está reportado*):
A case state set by staff: the report describes the same problem as another report, the **main report**.
_Avoid_: using "duplicate" alone; say **duplicate check** or **duplicate (state)**

**Reopen**:
A supervisor's transition from a resolved or closed report back to `en_revision`.

**Hide** (`oculto`, UI *No disponible*):
A supervisor's moderation that removes a report from public views and from the portal's lists. Unhide restores the
previous state.

### Two vocabularies for one state

Citizens and public pages use the **citizen wording**; staff screens use the **official wording**
([UX decision 4](documentation/decisions/ux-2026-11-21.md)).

| State | Citizen wording | Official wording |
|---|---|---|
| `pendiente_verificacion` | En verificación | Pendiente de verificación |
| `rechazado_verificador` | Falta ajustar la foto | Rechazado por verificador |
| `nuevo` | Recibido | Nuevo |
| `en_revision` | En revisión | En revisión |
| `programado` | Programado | Programado |
| `en_proceso` | En proceso | En proceso |
| `resuelto` | Resuelto | Resuelto |
| `no_procede` | Cerrado | No procede |
| `fuera_de_competencia` | Corresponde a otra entidad | Fuera de competencia |
| `duplicado` | Ya está reportado | Duplicado |
| `oculto` | No disponible | Oculto |

State group words in legends and filters: En verificación, Abierto, En proceso, Resuelto, Cerrado.

## Citizen account

**Phone code login** (UI *Entra a AlDía*, *Solicitar código*):
How a citizen signs in: a phone number and a six-digit one-time code.
_Avoid_: register, sign up, SMS login

**Phone verification** (`otp`, UI *Verificar número*):
Proving that the citizen owns the phone number. Not related to photo verification.

**Device** (`device_id`):
One installation of the app. A citizen session belongs to one device.

**Citizen session**:
The proof that a citizen is signed in on one device. It lasts 90 days.

**Alias** (`alias`, UI *Nombre público*):
An optional display name. Private unless the citizen chooses to show it on new reports.

**Anonymous report**:
A report sent without a citizen session. It stays anonymous forever.

**Own report**:
A report the signed-in citizen sent.

**Test account** (UI *Cuenta de prueba*):
A temporary local mode of the MVP app for testers. It sends reports anonymously.

## App

**Inicio**, **Avisos**, **Reportar**, **Mis reportes**, **Perfil**:
The five tabs of the app's bottom bar, always with these names.

**Report flow** (UI *Reportar*):
The step-by-step screens that create one report: **Ubicación → Categoría → Foto → Detalles → Revisar y enviar**, then
the **result**.
_Avoid_: wizard (only in old docs), form

**Result** (UI *Resultado*):
The screen after sending that shows the verifier's verdict and what to do next.

**Draft** (UI *Borrador*):
A report the citizen has not finished. It lives only on the device.
_Avoid_: pending report

**Outbox** (UI *Sin enviar*, *Esperando conexión*, *Reenviar ahora*):
Finished reports that wait on the device for network. The app sends them again by itself; the citizen can also send
them at once.
_Avoid_: queue (the portal's triage queue), pending, Por enviar (old UI word)

**Idempotency key**:
The one id a report keeps on the device from draft to sent, so that a retry never makes a second report.

**Follow** (UI *Seguir este reporte*, heart icon):
To watch a report the citizen did not send. Follows live on the device only.
_Avoid_: favorite, like, subscribe

**Notice** (UI *Aviso*):
A message in Avisos that a report the citizen owns or follows changed state. Not a push notification.
_Avoid_: notification, alert

**Updated** (UI *Actualizado*):
The marker on a citizen's own report in Mis reportes whose state changed since their last visit. It goes away when
the citizen opens that report.
_Avoid_: new, unread

**Favoritos**:
The Mis reportes filter that lists the reports the citizen follows. Only a filter label: the action stays **Follow**.

**Map preview** (UI *Ver reportes cercanos*):
The small, still map on Inicio with the nearby reports and the line *Hoy se reportó…* about today's reports. Tapping it
opens Explorar.

**Explorar** (UI *Explorar*):
The full-screen map and list of public reports, opened from the map preview on Inicio. Details in the
[app glossary](app/GLOSSARY.md).

**Onboarding** (UI *Guía de AlDía*, *Ver la guía de nuevo*):
The guide on first run: one page for each tab, then a page about privacy. The citizen can open it again from the info
button on Inicio or from Perfil.
_Avoid_: tutorial (only for a future guide that points at the screen itself)

**What's new** (UI *Novedades*):
A short message that shows once, on the first open after an app update, with what changed.
_Avoid_: changelog (in UI text), release notes

## Portal

**Portal**:
The web application of the municipality: a public part and a staff part.
_Avoid_: dashboard (that is one page), web app, admin panel

**Mapa**:
The portal's public map and list of reports.

**Zone** (UI *Zona*):
One of the numbered zones of Guatemala City, used as a map filter in the portal. Reports have no zone field: the filter
uses the area of the zone on the map.
_Avoid_: district, neighborhood

**Report page**:
The public page of one report with photo, state and timeline. Shared links open it.

**Panel** (`stats`, UI *Panel de reportes*):
The portal's statistics page for the municipality.
_Avoid_: dashboard in UI text

**Staff mode** (UI *Modo personal*):
The portal after a staff member signs in: transitions, notes, assignment and the triage queue are available.

**Triage queue** (`queue`, UI *Triaje*, *Bandeja de revisión*):
The staff list of verified reports that wait for a decision, in two tabs: **Por revisar** (`review`, state `nuevo`)
and **En revisión** (`in_review`, state `en_revision`). Verifier rejections are not in it.
_Avoid_: inbox, backlog

**Pin**:
One report on a map, colored by state group.

**Cluster**:
One map mark that stands for several close reports, with their count.

## Integration

**Open311**:
A read-only view of verified reports in the Open311 GeoReport v2 standard, for municipal IT systems. In it, a category
is called a **service** and a report a **service request**; use those words only there.

**Appearance** and **language** (UI *Apariencia*, *Idioma*):
The display settings of the app and the portal. Appearance is *Sistema*, *Claro* or *Oscuro*; language is *Sistema*,
*Español* or *English*. *Sistema* follows the device. They change only labels and colors, never the data: notes
written by citizens and staff stay as written.

**CSV export**:
The download of filtered reports as a spreadsheet file, without personal data.

**API contract**:
[`documentation/api-contract.md`](documentation/api-contract.md), the binding description of every endpoint and field.
A term in this glossary that has a contract identifier must match the contract.

## UI vocabulary clarifications (2026-12-02)

This additive section leaves the existing state-word table separate from PR #48.
It clarifies requested synonyms and color groups without creating new contract states. **Proposed** means the
wording or behavior is not implemented in the inspected app/portal code. Color groups describe meaning; current
app/portal hues and exceptions are recorded in [UI rules](documentation/design-tokens.md#known-differences).

| Term for code/docs | Spanish UI word and meaning | State / color group and implementation |
|---|---|---|
| Verified | **Verificado**: the photo passed verification; it does not mean municipal work started or the problem is fixed. It is not proof of authenticity. | Verdict `status=verified`, not a case group. App verdict color is violet (`inWork`); portal verdict badge is success green. A newly accepted case reads **Recibido** (`nuevo`, `open`), independently of the verdict. |
| Verification failed / not approved | Current case wording **Falta ajustar la foto**; verdict badge **Rechazado**. **No aprobado** is **Proposed** wording for a failed hard verification check, not a municipality decision. The citizen can take another photo and send again. | `status=rejected`, case `rechazado_verificador`; rejection/error red in app and portal verdict badges. Portal `STATE_GROUPS` puts the case in `closed`, rendering its case chip gray; do not infer its verdict color from that group. |
| Municipal rejection | **Rechazado por el municipio** / requested phrase **rechazado por el gobierno**: **Proposed** wording for a municipality's refusal to proceed. Current citizen word is **Cerrado**, official word **No procede**; the reason belongs in the history. Use *municipio* for this actor, as defined above. | Existing `no_procede` is `closed` / gray, not a standalone `rechazado` state and not verifier rejection. A red municipal-rejection treatment is **Proposed**, with no approved token. Other closure reasons, such as another responsible entity, retain their own meanings. |
| In maintenance | **En mantenimiento**: **Proposed** synonym for active work on the reported problem. It is not a separate implemented maintenance stage or a scheduled appointment. | If adopted as an alias of `en_proceso`, it would use `in_work`; that mapping is **Proposed**. No separate identifier or color is implemented. |
| In progress | **En proceso**: the municipality is working on the problem. The same phrase also names the app's broader group including scheduled reports; group membership alone does not prove work has started. | `en_proceso` → `in_work`; violet in app, orange in portal. Portal group word is **En trabajo**. Blue work color is an open question, not the current token. |
| Scheduled | **Programado**: attention to the problem has a date; it does not mean the work has started. | `programado` → `in_work`, sharing the work color (app violet / portal orange), not a separate color. |
| Resolved / fixed | **Resuelto**: the municipality reports that the problem was attended to. **Arreglado** is **Proposed** alternate wording, not a separate state or a guarantee beyond that municipal update. | `resuelto` → `resolved` / green in both products (different shades). Do not use legacy `resolution=fixed` for new state modeling. |
| Closed | **Cerrado** for `no_procede`: the municipality ended handling without marking the problem resolved; the history gives the reason. The broader closed group also contains other closure reasons, including duplicates. | `no_procede` → `closed` / gray. “Closed” and “resolved” are not synonyms. Portal official wording is **No procede**. |
| Duplicate (case state) | **Ya está reportado**: staff linked this report to a main report covering the same problem; follow-up continues there. Portal currently shows official **Duplicado**. This differs from a duplicate photo failing verification. | `duplicado` → `closed` / gray. The duplicate check is a verification failure path instead, using rejection/error treatment. |
| Resubmitted report adding weight | **Resubido**: **Proposed** report behavior in which another submission supports an already reported problem and adds weight to it. This is distinct from retrying a failed upload, replacing a failed photo, marking a duplicate, or following. | **Proposed**: no implemented weight mechanism, state identifier, group or color confirmed in the inspected app/portal code. Do not map it to `duplicado` or `in_work` by assumption. |
| Follow / favorite | **Seguir este reporte** (heart); **Dejar de seguir reporte** to undo. The action stays **Seguir**; **Favoritos** is only the label of the Mis reportes filter that lists followed reports (team meeting 2026-12-01, PR #52), so the existing _Avoid: favorite_ rule still applies to the action and to code names. Following watches another report and supports local Avisos; it does not add weight or resubmit it. | Implemented local follow action, not a case/verifier state; no status color group. The heart's selected appearance is a control state, independent of the report's dot color. |

Evidence: [`citizen_states.dart`](app/lib/core/citizen_states.dart), [`theme.dart`](app/lib/core/theme.dart),
[`strings.dart`](app/lib/core/strings.dart), [`status_chips.dart`](app/lib/widgets/status_chips.dart),
[`report_tile.dart`](app/lib/widgets/report_tile.dart), portal [`states.js`](portal/src/states.js),
[`i18n.js`](portal/src/i18n.js), [`tokens.css`](portal/src/styles/tokens.css) and
[`workspace.css`](portal/src/styles/workspace.css). Proposed words and behavior above come from the requested
vocabulary review, not from an implemented API contract change.

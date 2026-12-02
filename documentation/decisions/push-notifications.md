# Push notifications for citizens (requirements)

Status: proposed for team decision, v2 2026-12-02 (Fernando). First draft 2026-11-20. Nothing is built yet.
The app today records state changes in **Avisos** only when it refreshes reports; `mobile-release.md` configures no push or
background capability. Notion task CC-TASK-65.

## What changed since the first draft

- **Citizen login (contract v0.5) exists.** Reports sent by a verified citizen have a server-side owner, so the server can
  reach that citizen's installations without the device listing report ids. Anonymous reports still need the device to
  register them.
- **Helmut's [city alerts proposal](city-alerts.md) (PR #54)** may move own-report changes to **Mis reportes** and rename
  Avisos to Alertas. Push does not depend on that choice: this document says what is sent and when, not which tab shows the
  history. Municipality news and zone alerts are out of scope here.
- The copy review (PR #48) confirmed the register: tú.
- New: payload format, the installation API sketch, the sender design, the reopen and verifier-override events, acceptance
  criteria. The open questions now carry a recommendation each.

## Goal

Tell a citizen, without opening the app, that the municipality moved a report they created or follow. The in-app history
stays the source of truth: every push also appears there, and a citizen who refuses push loses nothing except the
interruption.

## Scope of version 1

In: state changes of reports the citizen created or follows, on Android first. Out: municipality news, zone alerts,
verification results, moderation, reminders, marketing. iOS follows when the paid Apple developer account exists
([mobile-release.md](../mobile-release.md), Apple step 1).

## Decisions

1. **Events that notify:** municipal progress, resolution, closing and reopening, for reports the citizen created **and**
   reports they follow. The photo verification result does **not** notify: the citizen sees it on the result screen seconds
   after sending.
2. **Who receives push:** any installation, including anonymous ones. Phone verification is not required, which keeps the
   onboarding promise that no account is needed.
3. **When to ask for permission:** after the first report is sent, on the result screen, never at first launch. The app
   first shows its own short explanation, then the system prompt (Android 13+ `POST_NOTIFICATIONS`, iOS). If the citizen
   says no, the app does not ask again; **Perfil** shows the switch and, when the system permission is off, a link to the
   phone settings.
4. **Provider:** Firebase Cloud Messaging (FCM) HTTP v1 for Android, and for iOS through FCM with an APNs key.

## Events and text

States come from the [contract v0.2 case table](../api-contract.md) and `backend/api/app/state_machine.py`. Every staff
state change goes through `POST /api/reports/{id}/transition` and writes one `ReportEvent`; that event is the trigger.
The title is the category label (for example "Bache"); the body is fixed text, never staff names or notes.

| Transition | Push | Body (Spanish) |
|---|---|---|
| to `en_revision` (forward) | yes | El municipio está revisando tu reporte. |
| to `programado` | yes | La atención de tu reporte ya tiene fecha. |
| to `en_proceso` | yes | Se está trabajando en tu reporte. |
| to `resuelto` | yes | El municipio informa que el problema fue atendido. |
| to `no_procede` | yes | El municipio cerró tu reporte. Consulta el motivo en Aldia. |
| to `fuera_de_competencia` | yes | Este problema lo atiende otra institución. Consulta el motivo en Aldia. |
| to `duplicado` | yes | Tu reporte se unió a otro sobre el mismo problema. |
| `resuelto`, `no_procede`, `fuera_de_competencia` or `duplicado` → `en_revision` (reopen) | yes | El municipio volvió a abrir tu reporte. |
| `rechazado_verificador` → `nuevo` (supervisor override) | yes, owner only | El municipio revisó tu foto y aceptó tu reporte. |
| to `nuevo`, `rechazado_verificador`, `pendiente_verificacion` (by the verifier) | no | Shown on the result screen. |
| to `oculto` and its restore | no | Moderation is not announced. |
| Backward move between open states | no | Avoids noise from staff corrections. |

For a followed report, "tu reporte" becomes "un reporte que sigues". The override row reaches only the owner, because a
rejected report is not public and cannot be followed.

## Payload

One FCM message per installation and event, with a `notification` part (shown by the system) and a `data` part (read by
the app):

```json
{
  "notification": {"title": "Bache", "body": "Se está trabajando en tu reporte."},
  "data": {"kind": "report_state", "report_id": "<uuid>", "event_id": "<ReportEvent id>", "to_state": "en_proceso"},
  "android": {"notification": {"channel_id": "avances_reportes", "tag": "<report_id>"}},
  "apns": {"headers": {"apns-collapse-id": "<report_id>"}}
}
```

- Android channel `avances_reportes`, visible name "Avances de tus reportes".
- `tag` and `apns-collapse-id` are the report id: a newer push for the same report replaces the older one in the tray.
  This replaces the 10-minute server collapse window of the first draft, so the server needs no delay queue.
- No coordinates, photo, address, phone number, alias, `public_note` or internal note.

## App behavior

- **Tap:** opens the report detail. If the report is no longer public, the detail shows "No disponible".
- **Push received** (foreground or tap from background): the app refreshes that report through the existing repository
  path. The refresh creates the in-app notice as today, so a push never writes a second, separate notice. In foreground the
  system banner is not shown; the in-app badge and list update.
- **Perfil:** one switch, "Avisos en el teléfono". Off removes the installation on the server. Unfollowing a report removes
  its subscription.
- **Borrar mis datos:** removes the installation on the server, then the local data. Offline: retry on the next start;
  until then FCM can still deliver, and the tap shows "No disponible" for unknown reports.
- **Token refresh:** the app sends a new FCM token when Firebase reports one, and on every start if it changed.

## Server behavior

- **Registration.** An installation registers its FCM token and platform. An anonymous installation also sends the ids of
  the reports it sent from this device and the reports it follows (full list, replace, at most 200). A verified citizen
  sends bearer + `X-Device-ID` as for every citizen call; the server then also reaches that installation for reports the
  citizen owns, without a list.
- **Fan-out.** After the transition commits, the server finds the recipients: owner installations with push on, plus
  installations subscribed to the report id. One push per installation per event, even if it both owns and follows.
- **Delivery for version 1:** best effort, in a background task after the response. A lost push costs only the
  interruption, because the in-app history still shows the change on the next refresh. A durable outbox (as #54
  proposes) is for when news and zone alerts arrive.
- **Invalid tokens:** an FCM `UNREGISTERED` or `INVALID_ARGUMENT` answer deletes the installation's token.
- **Quiet hours: none in version 1.** Only staff create these events, in office hours. Add quiet hours with a delay
  queue if automation or news start to send at night.
- **Provider setting,** like `CITIZEN_SMS_PROVIDER`: `null` by default (sends nothing), `console` only in exact `ENV=dev`
  (logs the payload without the token), `fcm` with a service-account credential that is a server secret, never in the repo.

### API sketch (for Lorenz to define in the contract)

Paths follow PR #54. Credentials: registration returns an opaque installation secret, sent on later calls; a raw FCM
token or the device UUID alone is never enough to change an installation.

| Method and path | Purpose |
|---|---|
| `POST /api/notifications/installations` | `{device_id, platform, fcm_token}` → `{installation_secret}`. Optional bearer + `X-Device-ID` links it to the citizen. |
| `PUT /api/notifications/installations/me` | Token refresh, link or unlink after login or logout. |
| `PUT /api/notifications/installations/me/subscriptions` | `{report_ids: [...]}`, full replace, at most 200, public or own reports only. |
| `DELETE /api/notifications/installations/me` | Switch off or **Borrar mis datos**: deletes token and subscriptions. |

Logout unlinks the installation from the citizen: owned reports stop pushing to it unless they are also in its list.

## Privacy

- Anonymous delivery links one installation to report ids on the server. Disclose it in the store privacy forms
  ([mobile-release.md](../mobile-release.md): Data safety and App Store privacy labels; check whether the FCM token counts
  as a device identifier there) and in the app's privacy text.
- The server keeps a token only while it is active; failed tokens and removed installations are deleted, not archived.
- Lock-screen text shows only the category and the fixed body.

## What each area needs

- **API (Lorenz):** the contract change above, the installation tables, the sender after the transition route, the
  provider setting. New backend dependency for FCM (to be approved).
- **App (Fernando, Helmut):** `firebase_core` and `firebase_messaging` (new dependencies, to be approved), the
  explanation and prompt on the result screen, token refresh, tap handling, the Perfil switch (Notion CC-TASK-87 covers
  the profile notification settings), the refresh on receipt, Android channel and manifest permission.
- **Accounts (Helmut):** Firebase project, Android app registration (`google-services.json` stays out of the repo or is
  confirmed safe to commit), APNs key after the paid Apple developer account.

## Acceptance criteria (version 1, Android)

1. After the first report, the app explains and asks once; a refusal is never asked again by the app.
2. A staff transition from the portal to `en_proceso` on an own anonymous report shows one push with the category title and
   the fixed body within a minute.
3. A followed report pushes with "un reporte que sigues"; after unfollowing, it no longer pushes.
4. Two transitions on the same report leave one notification in the tray, the latest.
5. Tapping opens the detail; a report hidden in between shows "No disponible".
6. The in-app history has exactly one notice per change, with or without push.
7. Switch off or **Borrar mis datos** stops push; the server no longer holds the token.
8. `oculto`, its restore, verifier results and backward moves between open states send nothing.
9. The payload contains nothing beyond the fields in [Payload](#payload).

## Open questions (with recommendation)

| Question | Recommendation |
|---|---|
| Quiet hours | None in version 1 (staff-only events); revisit with news or automation. |
| 10-minute collapse | Replaced by per-report `tag` / `apns-collapse-id` on the device. |
| `public_note` in the body | No: fixed text only; the note is in the detail. Lock screens are visible to others. |
| Report ids per installation | At most 200; the app sends open reports first and drops the oldest closed ones. |
| Duplicate: should followers of a merged report follow the main report? | No automatic follow; the detail links the main report. |
| Does a municipality want to review the texts? | Yes, at the next municipality contact; the table is the list to show. |
| Where the in-app history lives (Avisos vs Mis reportes/Alertas) | Decided in [city-alerts.md](city-alerts.md); push works with either. |

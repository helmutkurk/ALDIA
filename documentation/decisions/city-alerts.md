# Own-report updates, followed reports and municipality alerts

Status: Proposed — needs team decision
Author: Helmut, 2026-12-02

## Context

- The [glossary](../../GLOSSARY.md) names the tabs **Inicio**, **Avisos**, **Reportar**, **Mis reportes**, **Perfil**.
  It defines a notice as an observed change on an owned/followed report, not a push notification.
- [LocalCitizenStore](../../app/lib/data/local_citizen_store.dart) persists follows, last observed states and up to
  100 notices on the device. Only changes after an initial observation create notices; it has no read/unread field,
  event cursor, zone subscription or news record. Observing only current state can miss intermediate transitions.
- [ReportRepository](../../app/lib/data/report_repository.dart) observes reports on submission, follow, individual
  refresh and `mine()` refresh. `mine()` combines local sent ids, local follows and authenticated account reports.
  [Citizen routes](../../backend/api/app/routes/citizens.py) provide ownership reads, not remote follows or an inbox.
- [ReportEvent](../../backend/api/app/models.py) records transitions; [serialization](../../backend/api/app/serialization.py)
  exposes the public timeline and includes internal notes only for staff. Models have no municipality/zone,
  announcement, subscription, delivery-token or notification-preference entities.
- [Push requirements](push-notifications.md) are proposed (v2, PR #57), not built: FCM (iOS through APNs), anonymous
  installations, permission after first submission, fixed public transition text, per-report collapse on the device,
  no quiet hours in version 1, and a **Perfil** switch.
  That draft places all report notices in **Avisos**; splitting streams would amend it rather than implement it unchanged.

## Options with trade-offs

| Option | Benefit | Cost or risk |
|---|---|---|
| Keep one Avisos feed for all changes | Consistent with current glossary/push draft | Own-report actions compete with news and follows |
| Own updates in Mis reportes; news/follows in Alertas | Clear separation by citizen intent | New unread model, routing and an agreed tab rename |
| Push-only alerts | Small visible inbox scope | Loses history and excludes citizens who refuse push |

## Recommendation

- Put changes on the citizen's own reports in **Mis reportes**, with an unread badge on that tab and changed report
  rows. Show public municipal messages and timeline on opening; mark only the viewed report's updates as read.
  Verification stays on the submission result and report detail, without push, as in the push draft.
- Rename **Avisos** to **Alertas**, subject to team approval, for municipality news and changes on followed reports.
  Own-report updates must not also appear there because the report is followed or lies in a followed zone.
  Resolve multiple subscriptions into one recipient/event item; own-report routing takes precedence.
- Offer **Seguir este reporte** and **Seguir una zona** independently. A report follow subscribes to public progress,
  resolution and closure, not to other supporters or their photos. Unfollow stops future deliveries.
  Confirmation is not implicit consent to follow ([resubmission proposal](report-resubmission.md)).
- Define a zone as a municipality-managed area with a stable id and boundary, not a stored live citizen position.
  Let citizens choose their municipality and zones manually; offer a separate municipality-wide news opt-in.
  Propose zone subscriptions cover published news and a digest of public report
  progress within the zone; leave individual report creation alerts off initially to control volume.
- Keep an in-app history available without push permission. Use a server inbox with stable event ids, pagination,
  stream (`own_reports` or `alerts`), source, timestamp, read cursor and derived unread count per recipient.
  An anonymous installation may register public report ids from its local sent list, as the push draft proposes;
  this is a delivery preference, not proof of ownership or access to nonpublic reports.
- Retain the delivery direction of [push-notifications.md](push-notifications.md): FCM, permission after the first
  report, fixed text, report-detail taps, no verification/moderation push. Push v2 (PR #57) drops the first draft's
  21:00–07:00 quiet hours and 10-minute server collapse: it collapses per report on the device (`tag` /
  `apns-collapse-id`) and has no quiet hours while only staff create events. Quiet hours return with news and zone
  digests, which can be sent at any hour.
  Municipality news and zone digests need additional event/text approval; tapping news opens the announcement.
  Collapse push interruptions without deleting distinct in-app events; use a durable outbox after committed events,
  idempotent fan-out, retries and invalid-token cleanup so refresh/push races cannot create duplicate inbox entries.
- In **Perfil**, offer **Avisos en el teléfono**, **Mis reportes**, **Reportes que sigo**, **Noticias del municipio**,
  **Zonas que sigo**, plus quiet-hours/digest controls. News/zones are opt-in. The master push switch affects delivery,
  not in-app history; disabling it removes delivery tokens, while unfollowing removes the relevant subscription.
  Explain OS permission denial and provide settings access; never repeatedly prompt after refusal.

## API/data changes needed

- **Lorenz (backend/verifier):** add installation registration/token refresh/revocation, authenticated report/zone
  subscription CRUD, installation-scoped equivalents for anonymous citizens, preferences, inbox/read APIs and
  durable delivery jobs. Proposed paths: `/api/notifications/installations`, `/subscriptions`, `/preferences`,
  `/inbox` and `/inbox/read` under that namespace; define credentials and ownership checks in the contract first.
  Add scoped municipality/zone ids and boundaries, report-to-zone assignment, and announcement publish/expiry records.
  Restrict announcement publishing to authorized municipality staff; define permissions rather than assuming them.
  Use stable event ids, visibility checks at fan-out/read/delivery, deduplication and aggregate unread counts.
  No new verifier behavior is needed; do not send private verification details through the notification service.
- **Isa (portal):** add scoped news authoring/preview/publish/expiry and zone targeting; require confirmation for broad
  publication, sanitize content and audit publisher/actions. Define zone administration before enabling zone follows.
- **Fernando/Helmut (app):** separate ownership/follow data in the repository; migrate local follows/notices with
  honest read state (legacy notices have none), render badges/Alertas/preferences, register/refresh tokens and handle
  taps/offline read reconciliation. Add FCM dependencies only after separate dependency approval.
- On acceptance update the [API contract](../api-contract.md), [glossary](../../GLOSSARY.md), navigation UX and push
  draft together. Define installation-to-account migration explicitly; login must not claim anonymous report ownership.

## Privacy and abuse considerations

- Follows, zones and delivery tokens reveal interests/location patterns. Keep them private, collect no background
  location, and disclose installation-to-report linkage. A phone login must not be required for anonymous delivery.
- Push payloads contain minimal ids/state/fixed text, never phone, coordinates, names, photos or internal notes.
  Offer generic lock-screen text; render announcement content in-app. Hidden reports yield **No disponible**;
  retract inaccessible inbox detail and queued delivery rather than leaking it through an old notification.
- Cap subscriptions/publication volume and deduplicate overlapping zones; audit spam/retaliation by publishers.
  Authenticate installation writes with revocable credentials, not a guessable installation id or raw push token.
- **Borrar mis datos** must revoke delivery and remove subscriptions/preferences/read history as agreed; coordinate
  account versus installation deletion and bounded inbox/outbox retention. Do not promise deletion APIs exist today.

## Open questions

- Approve Alertas as the tab name and the own-report badge/read behavior, replacing the current Avisos vocabulary?
- Which municipality staff may publish, who defines zones, and what public report events belong in zone digests?
- Should follows/preferences/read state sync across signed-in devices, and what survives logout or reinstall?
- Approve news opt-in defaults, digest frequency, quiet hours/timezone for news and digests, and maximum subscriptions?
- What inbox/token retention, local migration and generic lock-screen defaults should accompany the push decision?

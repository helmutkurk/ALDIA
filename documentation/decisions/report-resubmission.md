# Supporting confirmations and report resubmission

Status: Proposed — needs team decision
Author: Helmut, 2026-12-02

## Context

- [UX decision 3](ux-2026-11-21.md) specifies nearby suggestions after category selection: **Seguir este reporte**
  finishes without uploading, while **No, es otro problema** continues. Following is not a supporting confirmation.
  [ReportRepository.follow](../../app/lib/data/report_repository.dart) only stores a local follow and observes state.
- [App API client](../../app/lib/data/api_client.dart) requests `/api/reports/nearby` with a 150 m radius.
  [API schemas](../../backend/api/app/schemas.py) allow 20–500 m; [nearby lookup](../../backend/api/app/routes/triage.py)
  returns up to ten nearest verified reports in `nuevo`, `en_revision`, `programado` or `en_proceso`, of the same
  category, with a 30-day creation-date lookback using municipality day boundaries. Older open reports are omitted.
- [Verifier registry](../../backend/verifier/app/checks/registry.py) checks image, place, freshness, sharpness,
  exposure, EXIF time/GPS, a soft screen-photo hint and a stub category check. It returns a 64-bit difference hash
  ([hash implementation](../../backend/verifier/app/phash.py)); it has no report database or semantic matching model.
- [API duplicate comparison](../../backend/api/app/services/duplicates.py) checks same-category stored hashes:
  Hamming distance ≤ 4 and distance ≤ 50 m. There is no age, verification-status or case-state filter.
  [Creation](../../backend/api/app/services/report_creation.py) appends a hard `duplicate` check; a match stores a
  new rejected report in `rechazado_verificador`, with its photo, but no matched id in `duplicate_of`.
- Separately, [staff transitions](../../backend/api/app/routes/reports.py) can set state `duplicado` and
  `duplicate_of`, flattening chains and rejecting cycles/hidden targets. This neither adds support nor merges photos.
  [Models](../../backend/api/app/models.py) have no confirmation entity or supporter count; photo storage is keyed
  by report id ([storage](../../backend/api/app/services/storage.py)). The API strips EXIF before calling the verifier.
- [Queue ordering](../../backend/api/app/routes/triage.py) is by `verified_at`, then id;
  [portal triage](../../portal/src/triage.js) displays age, verification and actions, without support weight.

## Options with trade-offs

| Option | Benefit | Cost or risk |
|---|---|---|
| Keep follow-only suggestions and hard duplicate rejection | Smallest scope | No evidence of continuing impact; fresh views can evade image matching |
| Explicit photo confirmations plus suspected-resubmission review | One main report, attributable support | New upload/moderation/storage and reconciliation paths |
| Automatically merge nearby reports | Few visible copies | Adjacent distinct problems and recurrent damage can be merged incorrectly |

## Recommendation

- Re-introduce the nearby step (removed from the current report flow; see #51, proposal A) and have it ask
  **¿Es el mismo problema?** with **Confirmar con una foto**,
  **Seguir este reporte**, and **No, es otro problema**. Confirmation continues to photo capture, explains that it
  supports the main report, and finishes without creating another report. Following remains a separate choice.
- Start with the existing 150 m/category lookup, but include older open reports through explicit pagination or a
  bounded older-results query. Distance suggests candidates; neither distance nor an image hash proves identity.
  Skip unavailable suggestions without blocking a new report; revalidate the target when an offline upload arrives.
- Add a confirmation with its own id, main report id, private citizen id, capture/submission times, sanitized photo
  reference, verification result and moderation state. Require phone-code login for counted support initially;
  anonymous citizens can follow. One accepted confirmation per citizen/main report; the author cannot self-support.
- `supporters_count` = distinct non-author citizens with accepted, non-withdrawn confirmations; pending/rejected
  evidence adds zero. Proposed weight = `1 + supporters_count`. Retries, repeat photos and multiple devices add zero.
  Further evidence can be attached under a bounded policy without increasing the citizen's weight again.
- If **No, es otro problema** is chosen, Lorenz's verification workflow should detect near-duplicates and mark a
  suspected resubmission: proposed `resubmission_of` and `resubmission_status = suspected|confirmed|dismissed`.
  Keep database comparison in the API, using verifier hashes/hints. Return candidate ids and reasons rather than
  today's Boolean. Hard photo failures still reject; suspicion alone should enter review instead of hard rejection.
- Start with hash/location candidates; recognize that a different photo of the same problem may not match.
  Broader matching needs separately evaluated logic/model work. Do not claim semantic detection exists today.
  Staff confirms or dismisses the link; confirmed cases use the legal `duplicado` transition and atomically create
  at most one accepted confirmation from eligible evidence. No support is counted both as a report and confirmation.
  Preserve source-report provenance and allow correction; suspicion carries no credibility penalty.
- In portal triage, show **Confirmaciones** and last accepted evidence time; offer an explicit support sort with
  age as a tie-breaker. Keep oldest-first default and visible SLA/age so popularity cannot bury low-support hazards.
  Weight must not change case state, claim repair or become proof that a report is true.
- Photo choices: discard after checking (least storage, weak review); keep every photo (best history, most exposure);
  or retain bounded evidence (recommended). Keep sanitized accepted photos for authorized staff review, not a public
  gallery, through closure plus a proposed 30-day review window; discard redundant copies. Retain rejected evidence
  only for an agreed appeal window, then purge. Final durations and per-report caps need approval.

## API/data changes needed

- **Lorenz (backend/verifier):** add confirmation and resubmission-link migrations; unique citizen/report support,
  moderation/provenance records and atomic derived counts. Propose `POST /api/reports/{id}/confirmations`
  (multipart photo, capture time, point; idempotency key), withdrawal and staff review/photo endpoints.
  Enforce freshness/usability, target visibility/open state, proximity, anti-replay, upload/rate limits and sanctions.
  Distinguish an intentional confirmation from rejected copied evidence; hash identity alone cannot add support.
  Handle concurrent closure with a conflict response; transfer/deduplicate support safely when main reports merge.
  Add summary fields and explicit queue sort; update upload middleware for the new multipart route.
- **Isa (portal):** show support counts/evidence and suspected links; confirm/dismiss with audit, keep existing role
  checks, and explain ordering. Restrict additional-photo access; do not expose supporter identities.
- **Fernando/Helmut (app):** extend nearby choices, confirmation capture/result and offline idempotent uploads;
  separate follow from support, refresh counts, and handle closed/hidden/merged targets without silently making copies.
- Agree additive fields/endpoints in the [contract](../api-contract.md), update glossary terms and amend UX decision 3
  on acceptance. Confirmation counts are separate from authored-report profile statistics.

## Privacy and abuse considerations

- Extra photos can expose faces, plates and homes despite EXIF removal; add consent guidance, moderation/removal,
  access control and deletion of derivatives/backups under a retention policy. Never publish account/phone hashes.
- Cap support uploads per account, installation and short network window; shared/mobile IPs are not identities
  ([credibility proposal](citizen-credibility.md)). Phone login reduces casual inflation, not coordinated multi-account abuse.
- Exclude hidden/rejected/closed reports from automatic targets. Preserve a new-report path for distinct adjacent
  problems and recurrence after resolution. Audit support removal, staff merges and reversals without public identities.

## Open questions

- What radius/category rules and older-open lookup balance completeness, GPS error and query cost?
- Is counted support phone-only acceptable, and should authors add evidence without extra weight?
- What evidence makes a suspected resubmission confirmed, and how are mistaken merges reversed?
- Approve photo caps/retention, appeal windows and whether any moderated supporting photo may become public?
- Should support influence ordering beyond the optional sort, and how are recurrence and merged-report follows handled?

# Citizen statistics and credibility

Status: Proposed — needs team decision
Author: Helmut, 2026-12-02

## Context

- [Models](../../backend/api/app/models.py) link authenticated reports to a private `citizen_id`;
  `Citizen` has phone hash, last two digits and alias fields, but no statistics, score or sanctions.
- [Citizen routes](../../backend/api/app/routes/citizens.py) expose authenticated `/api/citizens/me/reports`,
  excluding hidden reports. Anonymous historical reports cannot be claimed ([login decision](citizen-login.md)).
- The [state policy](../../backend/api/app/state_machine.py) separates verifier `status` from municipal `state`.
  Staff can close as `no_procede`; [transitions](../../backend/api/app/routes/reports.py) record the actor and
  explanation without changing verification status. There is no structured invalidity verdict or citizen penalty.
- The [verifier registry](../../backend/verifier/app/checks/registry.py) checks image usability and metadata
  consistency; [category recognition is a stub](../../backend/verifier/app/checks/category.py), not proof of truth.
- [ReportRepository.mine](../../app/lib/data/report_repository.dart) merges account reports, local sent ids and
  follows. That combined list cannot directly supply statistics about reports the citizen sent.
- [Middleware](../../backend/api/app/middleware.py) limits report submissions by direct peer IP per process;
  [OTP routes](../../backend/api/app/routes/citizens.py) also use separate phone/IP budgets. These are throttles,
  not credibility controls or bans. The [contract](../api-contract.md) documents their current limits.

## Options with trade-offs

| Option | Benefit | Cost or risk |
|---|---|---|
| Profile statistics only | Simple, transparent feedback | Does not address repeated deliberate invalid reports |
| Private score plus reviewed, graduated restrictions | Explainable and reversible abuse response | Requires reasons, appeals, audit and moderation capacity |
| Automatic penalties on every `no_procede` | Easy to implement | Confuses invalidity with eligibility; punishes legitimate citizens |
| IP bans | Cheap network-level blocking | Shared connections block unrelated people; changing addresses enables evasion |

## Recommendation

- Show private **Perfil** statistics: **Reportes enviados**, **Verificados**, **Resueltos**, **Tasa de contribución**.
  Proposed cohort: all non-hidden reports owned by the authenticated citizen, without the public 90-day window.
  `reports_sent` counts distinct stored reports, including pending and verifier-rejected submissions; retries and
  [supporting confirmations](report-resubmission.md) do not count as additional reports.
  `reports_verified` counts `status == verified`; `reports_resolved` counts current `state == resuelto`.
  Contribution rate = `reports_resolved / reports_sent`, null when sent is zero; display a percentage or **Sin datos**.
  Reopening removes a report from resolved. Never infer verification success from `verified_at` alone.
- Explain that resolution depends on municipal action. Contribution rate must not determine credibility or access.
  Anonymous/test-mode local counts, if offered, must be labelled as device-only and kept separate from account totals.
- Add a private credibility score reduced only when a previously verified report receives an upheld municipal
  invalidity finding. Require a structured reason, evidence reference and supervisor approval; `no_procede` alone,
  verifier failure, duplicate detection and `fuera_de_competencia` must not trigger penalties.
- Illustrative policy for discussion: start at 100; subtract 10 per upheld finding within a rolling 90-day window,
  floor zero. Reverse the deduction on successful appeal or overturned finding; do not deduct twice per report.
  Explain each deduction and its expiry in **Perfil**; no public ranking.
- Illustrative escalation, separately approved by a supervisor: first finding → warning; third active finding →
  one new submission per 24 hours for seven days; fifth → seven-day submission ban. These thresholds are proposals.
  Restrictions expire automatically, cover confirmations too, and preserve browsing, history and appeals.
- Enforce restrictions across sessions/devices on the existing account; use the phone hash only for limited
  anti-evasion controls. Keep short-window account/installation and network rate limits as additional controls.
  Anonymous access cannot reliably enforce an account sanction; decide how to handle that bypass before rollout.

## API/data changes needed

- **Lorenz (backend/verifier):** propose authenticated `GET /api/citizens/me/stats` with counts, cohort definition,
  `contribution_rate`, `as_of`, score and current restriction; return `Cache-Control: no-store`.
  Add versioned invalidity findings, sanction/appeal events, actor, reason, report link and effective/expiry times.
  Provide staff finding/reversal actions and a citizen appeal path; authorize them independently of case closure.
  Update penalties atomically and idempotently; recheck restrictions on new reports and confirmations, including
  offline retries, while preserving successful idempotent replays. Use shared limiting before multiple API workers.
- **Isa (portal):** add structured findings, supervisor review/reversal and appeal handling; expose only information
  needed for review, without phone numbers, phone hashes or unrelated citizen history.
- **Fernando/Helmut (app):** render authoritative statistics, score explanations, warning/limit/expiry and appeal
  actions in **Perfil**; handle restriction responses and retain unsent drafts. Do not calculate from `mine()`.
- Publish an additive [API contract](../api-contract.md) update after agreement; no implementation is authorized here.

## Privacy and abuse considerations

- For Guatemala, explicitly design for shared household/public networks and mobile carrier NAT: one public IP can
  represent many citizens, while a citizen's address can change. Do not treat IP as identity or use long IP bans.
  Local carrier prevalence and false-positive rates still need validation; none is measured by this repository.
- Phone ownership is not personhood: shared/reassigned numbers and multiple SIMs cause unfairness and evasion.
  Installation ids are resettable. Combine bounded signals with review; avoid invasive device fingerprinting or DPI.
- Keep scores, findings and appeals private, with retention/deletion rules and access audit. Hashes remain personal
  data. Municipal error or retaliation must be contestable; hiding a report must not erase the sanction audit.
- Current models have no municipality ownership/scope. Before multi-municipality enforcement, define staff scope
  and whether findings affect one municipality or all; never give any municipality unrestricted sanction authority.

## Open questions

- Who defines invalidity and evidence standards, hears appeals, and reviews disputed municipal findings?
- Approve score formula, lookback, recovery, thresholds, durations and minimum evidence before restrictions?
- Should anonymous submissions remain available during an account restriction, or require login for limited actions?
- Should displayed totals exclude hidden reports as proposed, and how should supervisor overrides count as verified?
- What retention, number-reassignment recovery and municipality boundaries are required before real citizens use this?

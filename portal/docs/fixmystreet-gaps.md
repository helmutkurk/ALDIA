# Portal vs. FixMyStreet: structure and gaps (2026-12-15)

Review of the government portal against the structure of FixMyStreet (mySociety, open source, used by UK
councils and others). Reference: the FixMyStreet Platform as documented publicly (staff "inspector" tools,
admin, report pages, alerts). FixMyStreet behaviour is described from its public documentation; check a
detail there before copying it.

Scope: the portal only (map, list, report page, triage, statistics, sign-in). The citizen app and the API are
mentioned only where a portal gap needs them.

Priority: **P1** = needed before a pilot with a real municipality, **P2** = soon after, **P3** = later.

## 1. What already matches

| FixMyStreet                                       | ALDÍA portal                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| Map + list of reports in the visible area         | Map with clusters + paged list, bbox in the URL                     |
| Filters by category, state, area                  | State group, state, category, zone (Guatemala zones), date, sort    |
| Report page with photo, category, location, state | Report page and side detail with photo, chip, date, note            |
| Staff state changes with a public update          | State menu with public note (`public_note`, 280 characters)         |
| Duplicate handling                                | "Duplicado" state with master report                                |
| Category → department routing                     | Suggested department per category in triage (static list)           |
| Inspector triage                                  | Triage tabs "Por revisar" / "En revisión", assignment, detail panel |
| Dashboard and CSV export                          | Statistics page (plain language since 2026-12-15) and CSV           |
| Open311 for integration                           | Open311 endpoint in the API                                         |
| Roles (staff, inspector, admin)                   | operator / supervisor / admin with sessions and audit               |

## 2. Gaps

| #   | Area                    | FixMyStreet has                                                                       | ALDÍA today                                                                | Proposal                                                                                                            | Priority |
| --- | ----------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Moderation              | Staff can hide a report, edit its title/text and redact a photo; every edit is logged | Hiding was removed from the state menu (2026-12-03); no text or photo edit | Supervisor-only "Ocultar reporte" action outside the state menu, with a reason; later "Editar texto" and photo blur | P1       |
| 2   | Update history          | Public timeline of every update on the report page                                    | Status history removed from the UI (2026-12-03); only the last note        | Short public timeline ("Recibido → En proceso → Resuelto" with dates and public notes), no staff names              | P1       |
| 3   | Response templates      | Saved replies per category and state, inserted with one click                         | Free text only                                                             | 3–5 templates per state ("Programado para reparación", "No es competencia municipal…") in the state form            | P1       |
| 4   | Priority                | Inspectors set a priority per report (per category)                                   | No priority field                                                          | Priority (Alta / Media / Baja) in triage, filter and sort by it; needs an API field                                 | P1       |
| 5   | Department routing      | Category contacts per body, managed in admin; reports are sent automatically          | Suggested department is a static list in code; assignee is free text       | Admin page for departments and the category → department rule; assignee picked from a list                          | P2       |
| 6   | Area / ward views       | Per-ward pages and dashboard breakdown by ward                                        | Zone filter on the map; statistics have no breakdown by zone (API missing) | "Por zona" table or map shading on the statistics page; needs `by_zone` in `GET /stats`                             | P2       |
| 7   | Shortlists / routes     | Inspectors add reports to a shortlist and plan a route, also on a phone               | None                                                                       | "Mi lista" for a crew (save reports, order by distance, open in Google Maps)                                        | P2       |
| 8   | Bulk actions            | Select several reports and change state or category at once                           | One report at a time                                                       | Checkboxes in the triage list with "Asignar" and "Cambiar estado" for the selection                                 | P2       |
| 9   | Staff alerts            | Email/RSS alerts for new reports in an area or category                               | None; staff must open the portal                                           | Daily email digest per department (new and overdue reports); later push                                             | P2       |
| 10  | Reporter confirmation   | Questionnaire to the reporter after a few weeks: "Is it fixed?"; reopen if not        | None (the app shows state changes only)                                    | App asks "¿Ya está arreglado?" after "Resuelto"; a "No" reopens the report in triage                                | P2       |
| 11  | Category admin          | Admin UI for categories, forms, extra questions per category                          | Categories fixed in code (6)                                               | Keep fixed for the pilot; admin UI later                                                                            | P3       |
| 12  | User management / abuse | Admin user list, roles, ban/flag abusive users                                        | Staff accounts by script; no citizen abuse tools (backlog: credibility)    | Admin page for staff accounts (create, role, deactivate); citizen flags after the credibility work                  | P2       |
| 13  | Due dates / SLA         | Response priorities with target times per category                                    | One global "plazo" used in statistics only                                 | Show "Vence en 3 días" / "Vencido" on rows and in triage; target per category                                       | P2       |
| 14  | Heat map                | Heat map of report density for staff                                                  | Clusters only                                                              | Heat-map toggle on the map for the statistics period                                                                | P3       |
| 15  | Public "near me" / RSS  | Residents can browse and subscribe to an area                                         | The public map exists, but the sign-in screen covers it on every load      | See UI audit item A1; subscriptions are app work                                                                    | P3       |

## 3. Suggested order

1. P1 items 1–4: they decide whether staff can work with real citizens (moderation, history, templates,
   priority). Items 1 and 2 also close risks R1 and R14 in `documentation/security/risk-assessment.md`.
2. Departments as data (5) and zone breakdown (6), because both need small API changes.
3. Crew features (7, 8, 13) once a pilot department uses the portal daily.

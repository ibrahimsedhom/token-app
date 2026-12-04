# Requirements Traceability — TOKEN 0.10.0 (Preview 10)

Design-first interactive prototype. Fictional data only. Browser-local state; no backend, no real integrations.
Statuses use the Product Owner's vocabulary:

- **Implemented and tested** — built in the prototype and covered by executed automated tests.
- **Implemented, awaiting owner review** — built and tested, but the behaviour is a product decision the Product Owner has not confirmed yet.
- **Partially implemented** — part of the requirement exists; the missing part is named.
- **Missing** — not in the prototype.
- **Proposed policy** — a rule suggested by the team, off or labelled until approved.
- **Deferred to production** — can only be real with a backend / native app / external service; the prototype shows the UX only.

Test IDs refer to the suites in `test/` of the working copy (see `TEST_REPORT.md`). Nothing below is a final approval.

| § | Requirement (summary) | Status | Where in the prototype | Tests |
|---|---|---|---|---|
| 1–6 | Role of the work, design-first phase, product identity, smart design | Implemented and tested | whole app, branding settings | smoke, images |
| 7–10 | Hierarchy church → General Admin → family → class; roles; who grants permissions | Implemented and tested | `a-org`, `k-struct` | accept A1–A27 |
| 11–12 | Permission engine and roles/permissions screen | Implemented, awaiting owner review | `a-perms`, `k-perms`, `k-roles` | accept_pa P1–P18 |
| 13–14 | Full CRUD and delete/archive policy | Partially implemented | most modules have add/edit/archive; an entity-by-entity CRUD audit is open | flows, edge |
| 15–17 | Dashboards for General Admin, family admin, servant | Implemented and tested | `a-home`, `s-home` | smoke, routes |
| 18 | Servant adds a member directly | Implemented and tested (now subject to family registration policy) | `s-members` | accept A9–A12, accept_org G1–G7 |
| 19 | Unified member profile | Partially implemented | profile has bookings, account, attendance, exceptions, history, address; reading-plan and competition tabs inside the staff profile are missing | — |
| 20–21 | Assignments, transfers, class promotion, graduation | Implemented, awaiting owner review | `a-assign`, `a-org` | accept A15–A27, accept_exc X27 |
| 22–23 | Accounts, invitations, manual WhatsApp | Implemented and tested | `k-accounts`, `k-invites` | accept_cd D15–D22 |
| 24–26 | Member app, attendance, QR, sessions | Implemented and tested | `s-attend`, `k-sessions` | flows, accept_pa S1–S5 |
| 27–29 | Original token rules, engine, wallet | Implemented, awaiting owner review | `k-rules`, `a-rules`, wallet | accept_pa T1–T13 |
| 30 | No ranking / classification | Implemented and tested | — | accept A28 |
| 31 | Follow-up (افتقاد) | Implemented and tested | `s-follow`, `k-care` | accept_cd C12–C13 |
| 32 | Bible reading plans | Implemented, awaiting owner review | `k-plans`, `m-plans` | accept_cd C1–C11 |
| 33–45 | Daily competition, question bank, import, grading | Implemented and tested | `c-home` … `c-settings`, `c-fam` | accept_comp K1–K33, accept_live F1–F4 |
| 46–83 | Notifications, reports, privacy, accessibility, testing, remaining master-spec sections | Partially implemented | covered module by module; see `PRODUCT_GAPS.md` | all suites |
| 84–86 | Flutter, Shorebird, release management | Implemented (UX simulation), awaiting owner review; real code-push deferred to production | `x-updates`, `k-versions` | accept_cd D33–D40 |
| 87–89 | Addresses, Google Maps, visit location | Implemented (fictional map), awaiting owner review; Google Maps deferred to production | `x-address`, `k-visit`, address card in profiles | accept_cd D1–D9 |
| 90–95 | Central data management, bulk add, account provisioning | Implemented, awaiting owner review | `k-data`, `k-accounts` | accept_cd D10–D22 |
| 96–98 | Bulk WhatsApp invitations, exports | Implemented (simulated sending), awaiting owner review; WhatsApp API deferred to production | `k-invites`, `k-export` | accept_cd D16–D28 |
| 99–101 | Firebase notifications and settings | Implemented (simulation), awaiting owner review; FCM/APNs deferred to production | `x-devices`, `x-notices` | accept_cd D29–D32 |
| 102–112 | Member exceptions, booking eligibility, reports | Implemented and tested | `k-exc`, booking flow | accept_exc X1–X30 |
| 113 | Review decisions: competitions, ranking, promotion, graduation | Implemented, awaiting owner review | — | — |
| 114–115 | Demo scenario, acceptance tests, coverage report | Implemented and tested | `x-demo`, `x-docs` | accept_exc |
| 116–117 | One church with many families (not multi-tenant) | Implemented and tested | — | accept_org |
| 118–121 | Dynamic structure per family, safe changes | Implemented and tested | `k-struct` | accept_org S1–S10 |
| 122 | Base/optional roles, custom responsibilities | Implemented, awaiting owner review | `k-roles` | accept_org C1–C2 |
| 123–124 | General Admin and family admin experience | Implemented and tested | admin screens | accept_org |
| 125–126 | Class admin and servants coordinator | Implemented, awaiting owner review | `k-coord`, class admin card | accept_org |
| 127–128 | Servant and member experience | Implemented and tested | — | flows |
| 129–130 | Registration approval with dynamic routing | Implemented and tested | `k-reg` | accept_org G1–G7 |
| 131–133 | Attendance cancel/correct, exact token reversal | Implemented and tested | `k-att` | accept_org A1–A12 |
| 134–135 | Verification, matrices, demo centre, publishing | Implemented and tested | `x-docs`, `x-demo` | — |
| 136–139 | Individual permissions centre (inherit/allow/deny, templates, bundles, expiry, scope, explanation, precedence, guards, preview, audit) | Implemented, awaiting owner review | `k-perms` | accept_pa P1–P18 |
| 140 | Registration defaults (approval by default, class admin → family admin, direct per family) | Implemented, awaiting owner review | `k-struct`, `k-reg` | accept_pa G1, accept_org |
| 141 | Attendance sessions (activity, eligible families/classes, time, rule, open/close, manual, QR, correct/cancel, history); 48 h window while open; after close → approval | Implemented and tested | `k-sessions`, `s-attend`, `k-att` | accept_pa S1–S5, accept_org A1–A12 |
| 142 | Reconciliation: family admin reviews/requests; final waiver by General Admin or delegated financial authority | Implemented and tested | `k-att` → تسويات | accept_pa R1–R3, accept_org A6 |
| 143 | Exceptions review incl. voluntary token use (0/100/200 + cash, never automatic) | Implemented, awaiting owner review (policy off by default) | booking flow, `k-exc` settings | accept_pa V1–V2 |
| 144–145 | Versioned token earning rules + simulator; rule version on each reward; prospective changes; duplicate/conflict prevention; annual cap; no expiry; 1 token = 1 EGP; no transfers | Implemented, awaiting owner review | `k-rules` | accept_pa T1–T13 |
| 146 | Competition Centre (Daily Quiz preserved + TOKEN Live) | Implemented and tested | `c-home`, `c-live` | accept_live L1–L2 |
| 147 | TOKEN Live 6-step wizard; publish blocked without model answers | Implemented and tested | `c-live-edit` | accept_live L3–L8 |
| 148 | State machine (Draft … Archived) | Implemented and tested | `c-live`, `c-live-host` | accept_live L6–L41 |
| 149 | Synchronized per-question timers, lock at expiry, no early next question, no answer reveal while accepting; simulated clock & participants | Implemented and tested (local simulation; server-authoritative timing deferred to production) | `m-live`, `c-live-host` | accept_live L9–L22, L34–L38 |
| 150 | Participant screens and host control centre | Implemented and tested | `m-live`, `c-live-host` | accept_live |
| 151 | Grading (most correct → lowest total time → shared), points ≠ tokens, rewards via rule engine, celebration with reduced motion, encouragement, per-family settings, regrading with reversals, no permanent ranking | Implemented, awaiting owner review | `c-live-host`, `m-live`, `c-fam` | accept_live L23–L33, L39–L41, F1–F4 |
| 152 | Bible reading plans + pastoral follow-up review | Implemented, awaiting owner review | `k-plans`, `m-plans`, `k-care` | accept_cd C1–C13 |
| 153 | Structured addresses + interactive fictional map, permission/offline states, private access, pastoral visit, no tracking | Implemented, awaiting owner review | `x-address`, `k-visit` | accept_cd D1–D9 |
| 154 | Data Management Centre (migration from existing DB records), bulk provisioning | Implemented, awaiting owner review | `k-data`, `k-accounts` | accept_cd D10–D15 |
| 155 | Invitations & WhatsApp centre; exports with clipboard fallback and audit | Implemented, awaiting owner review | `k-invites`, `k-export` | accept_cd D16–D28 |
| 156 | Notifications (permission, devices, foreground/background, preferences, deep links, lock-screen privacy) and Shorebird update UX + version management | Implemented (simulation), awaiting owner review | `x-devices`, `x-updates`, `k-versions` | accept_cd D29–D40 |
| 157 | Full financial & UX audit | Partially implemented | `PRODUCT_GAPS.md` § Financial audit | regression suites |
| 158 | Gap analysis §1–160 | Implemented | this file + `PRODUCT_GAPS.md` | — |
| 159 | Mandatory tests | Partially implemented — see mapping in `TEST_REPORT.md`; 0 failures in executed suites | `test/` | all |
| 160 | Documentation, publishing, final report | Implemented; final approval belongs to the Product Owner | `docs/`, GitHub Pages, artifact | — |

Sections 84–101 are named from the coverage table the Product Owner received with 0.8.0–0.9.0; their full text was not part of the 136–160 prompt.

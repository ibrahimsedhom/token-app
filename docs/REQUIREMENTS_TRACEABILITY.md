# Requirements Traceability — TOKEN 0.14.0 (final design closure)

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


## Final Master Audit §161–195 (0.11.0)

| § | Requirement | Where | Tests | Status |
|---|---|---|---|---|
| 161–163 | Role, baseline, design-first boundary | No Flutter/backend/real integrations; everything labelled | — | Implemented |
| 164 | Restore and consolidate all requirements | `docs/requirements/*` (texts as received; §84–101 and voice transcripts listed as missing) | — | Partially implemented (missing source texts named) |
| 165 | Publish source code and tests | `app/`, `test/`, READMEs, lock file | full regression | Implemented and tested |
| 166 | Single-church architecture | One church per deployment; no church switching; family names from data | AZ*, routes | Implemented and tested |
| 167 | Resource-scoped authorization | `engine/authz.ts`, scoped overrides | AZ1–AZ15, P1–P18 | Implemented and tested |
| 168–169 | Custom permissions centre, smart administration | `screens/roles.tsx`, `store-roles.ts` | RL1–RL12 | Implemented and tested |
| 170 | Authorization regression audit | central engine, direct-mutation checks | AZ, RL, CP4–CP6, PR5 | Implemented and tested |
| 171 | Central account management | `screens/accounts.tsx`, `store-accounts.ts` | AC1–AC34 | Implemented and tested |
| 172 | Unique activation invitations | single-use, purpose, expiry, reissue | AC* | Implemented, awaiting owner review (72 h) |
| 173 | Unique password reset links | 30 min, single use, no auto sign-in | AC* | Implemented, awaiting owner review (30 min) |
| 174 | Delegated recovery permissions | `accounts.*` permissions, privileged protection | AC* | Implemented and tested |
| 175 | WhatsApp account communication | templates + wa.me (not delivery proof) | AC* | Implemented; real delivery deferred to production |
| 176 | Bulk provisioning | «تجهيز بالجملة» tab | D15–D18 (accept_cd) | Implemented and tested |
| 177 | Account security and mobile UX | link result screens, change password, suspended/expired screens | AC* | Implemented; real auth deferred to production |
| 178 | Unified financial correction | `engine/fin.ts` | FN1–FN4, FN18, CP8 | Implemented and tested |
| 179 | Versioned token rule engine fixes | `engine/tokrules.ts`, `store-pa.ts` | FN5–FN11, FN17 | Implemented and tested |
| 180 | Original token requirements audit | `DEFAULT_CONFIG` + rules | FN12, CP10 | Implemented and tested |
| 181 | Exceptions, bookings and financial audit | voluntary any whole amount | FN13–FN14, accept_exc | Implemented, awaiting owner review (policy off by default) |
| 182 | Account deletion and graduation | deletion review workflow | FN15–FN16 | Implemented; settlement policy unresolved (U1) |
| 183 | Smart competition platform vision | competition centre | CP* | Implemented (prototype scope) |
| 184 | Live competition permission fix | 16 competition permissions | CP4–CP7, CP20 | Implemented and tested |
| 185 | TOKEN Live synchronized experience | `engine/live.ts`, split view | L1–L46, CP16 | Implemented (single-device simulation); server timing deferred |
| 186 | Smart competition builder | assistant simulation | CP14, CP15 | Implemented as labelled simulation; real AI deferred |
| 187 | Question bank and types | `engine/smartcomp.ts`, `screens/smart.tsx` | CP12, CP17 | Partially implemented (order/match/short/poll engine-only; verse proposed; audio deferred) |
| 188 | Quality control | `qualityCheck` | CP13, CP15 | Implemented and tested |
| 189 | TOKEN Teams | teams in live competitions | CP9–CP11 | Implemented, awaiting owner review (formula, U4) |
| 190 | Fair winner selection | grading rewrite | CP1–CP3, CP19 | Implemented and tested |
| 191 | Smart practice | «تدريب ومراجعة» | CP18 | Implemented and tested |
| 192 | Celebrations and analytics | celebration text, per-question analytics | L*, CP7 | Implemented |
| 193 | Remaining modules | profile tabs, care alerts, offline review, import/export, CRUD, Mobile Review Center | PR1–PR13, UX1–UX4, MG1–MG2 | Implemented and tested (manual visual pass still recommended) |
| 194 | Acceptance and regression testing | `docs/ACCEPTANCE_60_MATRIX.md`, `docs/TEST_REPORT.md` | all suites | Implemented and tested |
| 195 | Release and PO acceptance | repo, Pages, artifact, final report | — | Delivered for review (not approved) |

## Recovery, Audit, Smart Competitions & Mobile Readiness §196–220 (0.12.0)

Full detail (roles, permissions, domain logic, configuration, limitations) is in `docs/requirements/MASTER_REQUIREMENTS_INDEX.md`; readiness classes in `docs/DESIGN_READINESS_REPORT.md`.

| § | Requirement | Where | Tests | Status |
|---|---|---|---|---|
| 196 | Role and scope of 0.12 (no Flutter/backend/real integrations) | — | — | Implemented and tested |
| 197 | Master requirements index | this file | — | Implemented and tested |
| 198 | Archive §84–101 consolidated restatement (not verbatim) | `docs/requirements/ADDENDUM_084_101_RESTATEMENT.md` | — | Implemented and tested |
| 199 | Audio requirement summary | `docs/requirements/VOICE_TRANSCRIPTS_SUMMARY.md` | — | Partially implemented |
| 200 | One-church deployment | — | accept_v11 AZ*, routes | Implemented and tested |
| 201 | Authorization audit (12 scenarios, fail closed, navigation checks never authorize mutations) | engine/authz.ts `checkCtx` | accept_v12 AU1–AU12 | Implemented and tested |
| 202 | Escalation paths; protected invariants; locked-deny exception; suspension and isolation precedence | store.tsx updateStaff, store-comp setResp | accept_v12 ES1–ES12 | Implemented and tested |
| 203 | Smart permission UX (presets, groups, search, effective explanation, expiry, scope/impact preview, high-risk warnings, comparison, restore inherited) | `k-perms--id`, `k-roles` | accept_pa P*, accept_v12 PX1–PX5 | Partially implemented |
| 204 | Account recovery incl. General Admin recovery (backup admin + offline procedure) | `k-accounts--sec` | accept_v12 GR1–GR4 | Policy awaiting approval |
| 205 | Closure settlement states and summary; no automatic forfeit/donate/transfer/refund | `k-accounts` deletion review | accept_v12 CL1–CL4, accept_v11 FN15–FN16 | Policy awaiting approval |
| 206 | Competition Hub | `c-home` | accept_comp, accept_v11 CP* | Implemented and tested |
| 207 | All question type interfaces (single, multi, tf, image, order, match, short, poll, verse, audio) with preview, validation, editing, duplication, reordering, import, bank reuse, version history | `c-bank`, QuestionForm, participant views | accept_v12 QT1–QT12 | Partially implemented |
| 208 | Complete-the-verse with approved source and human review; no fabricated verses | TypeEditor (verse) | accept_v12 QT6, QT7, QT11 | Policy awaiting approval |
| 209 | Assistant: labelled simulation, human review, never publish/fabricate/judge faith | `c-analytics` | accept_v12 AN2–AN4 | Implemented and tested |
| 210 | Learning analytics without spiritual scores or permanent ranking | `c-analytics`, `m-learning` | accept_v12 AN1–AN5 | Implemented and tested |
| 211 | Live rules (20 s default, accuracy-first, shared ties, accuracy-only option, zero never wins, frozen scoring, sims separate) | `c-live-edit`, engine/live.ts | accept_live, accept_v11 CP1–CP3, CP19 | Policy awaiting approval |
| 212 | Teams: auto + manual, names, colors, preview, size warnings, unassigned validation, freeze, 5 tokens per winning member via rules, no duplicates, practice no rewards | `c-live-host` ManualTeams | accept_v12 TM1–TM5, accept_v11 CP9–CP11 | Policy awaiting approval |
| 213 | Result privacy and separate permissions (own, named, aggregate, publish results, publish winners, regrade, rewards, export); consent-based winner display | `c-live-host`, results screens | accept_v12 RP1–RP6 | Policy awaiting approval |
| 214 | Financial integrity incl. reserved balances and already-spent rewards during regrading | engine/fin.ts | accept_v11 FN1–FN4, FN18, CP8 | Implemented and tested |
| 215 | Update protection: 10 critical scenarios, drafts preserved, urgent security vs optional | `x-updates`, `k-versions` | accept_v12 UP1–UP13 | Implemented, awaiting visual approval |
| 216 | Database-first onboarding tests | `k-data` | accept_v12 DB1–DB11 | Implemented and tested |
| 217 | Mobile UX audit (widths, orientation, RTL, theme, large text, keyboard, safe area, touch targets, long text, large data, states) | whole app; `x-states`; `docs/ux/` | accept_v12 UX1–UX10, accept_v11 UX1–UX4 | Implemented, awaiting visual approval |
| 218 | PRODUCT_DECISIONS update and in-app Arabic PO decision centre | `k-decisions`, `docs/PRODUCT_DECISIONS.md` | accept_v12 DC1–DC4 | Implemented, awaiting visual approval |
| 219 | Reproduce baseline, no weakened tests, separate tests, SHA-256 of tested/published build, CI validation workflow | `test/`, `.github/workflows/validate.yml` | run_all (14 suites) | Implemented and tested |
| 220 | Publish 0.12.0 with deliverables and DESIGN_READINESS_REPORT | repo, Pages, artifact | — | Implemented and tested |

## Product Decisions, Functional Completion & Final Design Closure §221–244 (0.13.0)

Full columns (role, permission, policy, visual approval, production dependency) in `docs/requirements/MASTER_REQUIREMENTS_INDEX.md`.

| § | Requirement | Where | Tests | Status |
|---|---|---|---|---|
| 221 | Continuity: same artifact, no new modules, no Flutter/backend/real providers | — | run_all | Implemented and tested |
| 222 | Product decision baseline (accounts, closed accounts) recorded | `k-decisions`, PRODUCT_DECISIONS | accept_v13 FD3–FD4, CR7, accept_v12 GR* | Implemented and tested |
| 223–224 | Organizational and permission decisions (precedence, scopes, delegation) | `k-perms`, `k-struct` | accept_v12 AU/ES, accept_v13 PM5 | Implemented and tested |
| 225 | Simple and advanced permission modes on one engine | `k-perms--id` | accept_v13 PM1–PM6 | Implemented, awaiting visual approval |
| 226 | Unified member profile as the operational workspace | `s-member--id`, `a-member--id` | accept_v13 MP1–MP7 | Implemented, awaiting visual approval |
| 227 | Entity-by-entity CRUD audit with lifecycle operations | CRUD_MATRIX | accept_v13 CR1–CR8 | Implemented and tested |
| 228–234 | Financial, exception, daily, live, team, privacy and verse decisions applied | competition centre, wallet, exceptions | accept_v13 FD1–FD5 + earlier suites | Implemented and tested |
| 235–237 | Structured question import/export, version history, private practice history | `c-import`, `c-bank`, `m-practice-history` | accept_v13 QI1–QI12, QH1–QH5, PH1–PH4 | Implemented and tested |
| 238–239 | Database-first onboarding and complete reports/exports (CSV, genuine XLSX, print-to-PDF, technical JSON) | `k-data`, `k-export` | accept_v12 DB1–DB11, accept_v13 EX1–EX8, OB1 | Implemented and tested |
| 240–244 | Documentation refresh, mobile design completion, production boundary, testing and readiness gate | docs/, `x-states` | run_all (16 suites), accept_v13 MX1–MX2, accept_v14 UX1–UX4 | Implemented, awaiting visual approval |

## 0.14.0 — original §84–101 (verbatim), voice transcripts, approved decisions

Full bullet-by-bullet comparison: `requirements/COMPLIANCE_084_101.md`.

| § | Requirement | Screen | Tests | Status |
|---|---|---|---|---|
| 84–88 | Continuity, native mobile UX, Shorebird updates, release management | every screen, `x-updates`, `k-versions` | accept_cd D33–D40, accept_v12 UP1–UP13, accept_v14 RL1–RL4, UX1–UX4 | Implemented (simulated where required); production-only integrations |
| 89–91 | Addresses, map picker, organisational locations, pastoral visits | `x-address`, `k-locations`, `k-visit` | accept_cd D1–D9, accept_v14 AD1–AD7, LC1–LC6, VS1–VS7 | Implemented and tested (map simulated) |
| 92–95 | Data centre, bulk import of all record types, organisational assignment, provisioning | `k-data`, `k-accounts--bulk` | accept_cd D10–D15, accept_v12 DB1–DB11, accept_v14 IM1–IM11, UN1–UN4 | Implemented and tested |
| 96–98 | Invitations, distribution centre, exports | `k-invites`, `k-export` | accept_cd D16–D28, accept_v13 EX1–EX8, accept_v14 WA1–WA10 | Implemented and tested (sending simulated) |
| 99 | Push notifications | `x-devices` | accept_cd D29–D32, accept_v14 ST9–ST10 | Implemented (simulated) |
| 100 | Settings centre (ten sections) | `k-settings` | accept_v14 ST1–ST10 | Implemented and tested |
| 101 | 30 design-review scenarios; matrices extended | `x-demo` | accept_v14 SC1 | Implemented and tested |
| voice | token01/02/04/05 transcriptions | booking, payments, collectors, exceptions, accounts | see COMPLIANCE | Implemented and tested |
| D58 | Settlement-pending closure separate from suspension | `k-accounts--del` | accept_v14 DC1–DC4 | Implemented and tested |
| D60–D63 | Permission mode per user; JSON for migration admins; verse drafts; practice summary in scope | `k-perms`, `k-export`, `c-bank`, member profile | accept_v14 DC5–DC12 | Implemented and tested |
| 251–263 | «Final Design Closure specification» named in the request | — | — | **Not supplied — not executed verbatim** |
| 0.16.0 §1–22 | Global mobile UX, TOKEN Live rooms | `m-live-join`, `c-live-screen`, `c-live-*` | accept_v16 (29) | Implemented and tested (emulated) |
| 0.16.1 A§1–12 | Mobile fixes from four iPhone screenshots; InputActionGroup, ButtonGroup, GlobalAppHeader, SmartSelect, manual attendance, premium waiting rooms | `s-attend`, `m-wallet`, `a-service`, `m-live--*`, `c-live-screen--*`, all screens (header) | accept_v161 G1–G8, M1–M4, S1–S5, W1–W4 | Implemented and tested (browser; not on a physical device) |
| 0.16.1 B§1–10 | Offline-First (mandatory architecture): Sync Center, outbox, duplicate prevention, financial integrity, run modes; 7 design documents | `x-sync`, review-mode panel, `s-attend`, `m-wallet`, `c-live-edit` | accept_v161 O1–O14 | Simulation implemented and tested; production **design only** (awaiting approval) |

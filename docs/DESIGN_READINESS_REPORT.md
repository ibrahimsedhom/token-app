# Design Readiness Report — TOKEN 0.12.0

Every requirement group from the master index (`docs/requirements/MASTER_REQUIREMENTS_INDEX.md`) classified into one of the six readiness classes of §220. This is a readiness assessment of the **interactive prototype**, not an approval: final approval belongs to the Product Owner.

| Class | Count |
|---|---|
| Implemented and tested | 37 |
| Implemented, awaiting visual approval | 4 |
| Partially implemented | 8 |
| Missing | 0 |
| Policy awaiting approval | 16 |
| Production-only | 5 |

## Implemented and tested (37)

| ID | § | Requirement | Evidence | Open point |
|---|---|---|---|---|
| R002 | 7–10 | Hierarchy church → General Admin → family → class; who grants permissions | accept A1–A27, accept_org | — |
| R003 | 11–12 | Permission engine and roles/permissions screen | accept_pa P1–P18, accept_v11 AZ/RL, accept_v12 AU1–AU12, ES1–ES12, PX1–PX5 | — |
| R005 | 15–17 | Dashboards: General Admin, family admin, servant | smoke, routes | — |
| R006 | 18 | Servant adds a member directly (subject to family registration policy) | accept A9–A12, accept_org G1–G7 | — |
| R010 | 24–26 | Member app, attendance, QR, sessions | flows, accept_pa S1–S5 | Camera scanning simulated |
| R012 | 30 | No ranking / classification of members | accept A28, accept_v12 AN1–AN5 | — |
| R013 | 31 | Follow-up (افتقاد) and escalation | accept_cd C12–C13, accept_v11 PR8–PR9, accept_v12 AU4/AU9 | — |
| R015 | 33–45 | Daily competition, question bank, import, grading | accept_comp K1–K33, accept_live F1–F4 | — |
| R019 | 90–95 | Central data management, database-first onboarding, bulk provisioning | accept_cd D10–D15, accept_v11 PR6–PR7, accept_v12 DB1–DB11 | Excel/CSV optional only (never the operational database) |
| R024 | 114–115 | Demo scenario, acceptance tests, coverage report | accept_exc | — |
| R025 | 116–117 | One church with many families (not multi-tenant) | accept_org, accept_v11 AZ* | — |
| R026 | 118–121 | Dynamic structure per family; safe changes | accept_org S1–S10, accept_v12 AU8 | — |
| R028 | 127–130 | Servant and member experience; registration approval routing | accept_org G1–G7, flows | — |
| R029 | 131–133 | Attendance cancel/correct with exact token reversal | accept_org A1–A12 | — |
| R030 | 134–135 | Verification, matrices, demo centre, publishing | gen_docs, gen_acceptance | — |
| R031 | 136–139 | Individual permissions centre (inherit/allow/deny, templates, bundles, expiry, scope, explanation, precedence, preview, audit) | accept_pa P1–P18, accept_v12 PX1–PX5 | — |
| R032 | 140–141 | Registration defaults; attendance sessions | accept_pa G1, S1–S5 | — |
| R034 | 146–151 | Competition Centre, TOKEN Live wizard, state machine, timers, host centre, grading | accept_live L1–L46, accept_v11 CP* | Single-device simulation; server timing production-only |
| R036 | 157–160 | Financial & UX audit; gap analysis; mandatory tests; documentation | all suites | — |
| R037 | 161–165 | Role, baseline, design-first boundary; restore requirements; publish source and tests | run_all | §84–101 original text still missing |
| R038 | 166 | Single-church architecture | accept_v11 AZ* | — |
| R039 | 167–170 | Resource-scoped authorization; smart permission administration; regression audit | accept_v11 AZ1–AZ15, RL1–RL12, accept_v12 AU1–AU12 | — |
| R042 | 183–192 | Smart competition platform, permissions, Live, builder, bank, quality, Teams, fair winners, practice, celebrations | accept_v11 CP1–CP20, accept_v12 QT/TM/AN | — |
| R043 | 193–195 | Remaining modules, acceptance/regression testing, release | all suites | — |
| R044 | 196 | Role and scope of 0.12 (no Flutter/backend/real integrations) | — | — |
| R045 | 197 | Master requirements index | — | — |
| R046 | 198 | Archive §84–101 consolidated restatement (not verbatim) | — | Original text not available — restatement labelled |
| R048 | 200 | One-church deployment | accept_v11 AZ*, routes | — |
| R049 | 201 | Authorization audit (12 scenarios, fail closed, navigation checks never authorize mutations) | accept_v12 AU1–AU12 | — |
| R050 | 202 | Escalation paths; protected invariants; locked-deny exception; suspension and isolation precedence | accept_v12 ES1–ES12 | — |
| R054 | 206 | Competition Hub | accept_comp, accept_v11 CP* | — |
| R057 | 209 | Assistant: labelled simulation, human review, never publish/fabricate/judge faith | accept_v12 AN2–AN4 | Real AI provider not connected (by requirement) |
| R058 | 210 | Learning analytics without spiritual scores or permanent ranking | accept_v12 AN1–AN5 | — |
| R062 | 214 | Financial integrity incl. reserved balances and already-spent rewards during regrading | accept_v11 FN1–FN4, FN18, CP8 | — |
| R064 | 216 | Database-first onboarding tests | accept_v12 DB1–DB11 | — |
| R067 | 219 | Reproduce baseline, no weakened tests, separate tests, SHA-256 of tested/published build, CI validation workflow | run_all (14 suites) | — |
| R068 | 220 | Publish 0.12.0 with deliverables and DESIGN_READINESS_REPORT | — | — |

## Implemented, awaiting visual approval (4)

| ID | § | Requirement | Evidence | Open point |
|---|---|---|---|---|
| R001 | 1–6 | Design-first prototype; product identity; smart, simple mobile design | smoke, images, UX1–UX10 | Real-device visual review pending |
| R063 | 215 | Update protection: 10 critical scenarios, drafts preserved, urgent security vs optional | accept_v12 UP1–UP13 | Shorebird restart simulated in one browser tab |
| R065 | 217 | Mobile UX audit (widths, orientation, RTL, theme, large text, keyboard, safe area, touch targets, long text, large data, states) | accept_v12 UX1–UX10, accept_v11 UX1–UX4 | Automated headless checks + screenshots; real-device review still required |
| R066 | 218 | PRODUCT_DECISIONS update and in-app Arabic PO decision centre | accept_v12 DC1–DC4 | Final sign-off happens outside the prototype |

## Partially implemented (8)

| ID | § | Requirement | Evidence | Open point |
|---|---|---|---|---|
| R004 | 13–14 | Full CRUD and delete/archive policy | flows, edge, accept_v11 PR* | Entity-by-entity CRUD audit still open for a few minor entities |
| R007 | 19 | Unified member profile | accept_v11 PR1–PR4 | Reading-plan tab inside staff profile still summary-only |
| R016 | 46–83 | Notifications, reports, privacy, accessibility, testing and remaining master sections | all suites | See PRODUCT_GAPS for the remaining items |
| R035 | 152–156 | Reading plans + follow-up review; addresses; data centre; invitations; notifications; updates | accept_cd | Production integrations simulated |
| R047 | 199 | Audio requirement summary | — | No transcript exists; summary only |
| R051 | 203 | Smart permission UX (presets, groups, search, effective explanation, expiry, scope/impact preview, high-risk warnings, comparison, restore inherited) | accept_pa P*, accept_v12 PX1–PX5 | No separate simple/advanced mode — presets + an all/allowed/custom filter instead |
| R055 | 207 | All question type interfaces (single, multi, tf, image, order, match, short, poll, verse, audio) with preview, validation, editing, duplication, reordering, import, bank reuse, version history | accept_v12 QT1–QT12 | Text import creates single/multi/true-false only (new types are made in the editor); audio is a simulated player |
| R069 | voice | Requirements given in voice notes | — | Only a summary exists; no verbatim transcript |

## Missing (0)

None.

## Policy awaiting approval (16)

| ID | § | Requirement | Evidence | Open point |
|---|---|---|---|---|
| R008 | 20–21 | Assignments, transfers, class promotion, graduation | accept A15–A27, accept_exc X27, accept_v12 AU* | Promotion/graduation policy (D-series) awaiting PO |
| R009 | 22–23 | Accounts, invitations, manual WhatsApp | accept_cd D15–D22, accept_v11 AC1–AC34 | 72 h / 30 min proposed (P1, P2) |
| R011 | 27–29 | Original token rules, engine, wallet | accept_pa T1–T13, accept_v11 FN5–FN12 | Rule values are proposals |
| R014 | 32 | Bible reading plans | accept_cd C1–C11 | Bonus policy proposed |
| R022 | 102–112 | Member exceptions, booking eligibility, reports | accept_exc X1–X30 | Voluntary token policy off by default |
| R023 | 113 | Review decisions: competitions, ranking, promotion, graduation | accept_v12 DC1–DC4 | Decisions listed for PO |
| R027 | 122–126 | Base/optional roles, responsibilities, class admin, servants coordinator | accept_org C1–C2, accept_v12 ES5 | Optional role set awaiting PO |
| R033 | 142–145 | Reconciliation; voluntary token use; versioned earning rules + simulator | accept_pa R1–R3, T1–T13, V1–V2 | Voluntary policy off by default |
| R040 | 171–177 | Central account management, activation, reset, delegated recovery, WhatsApp, bulk provisioning, account security UX | accept_v11 AC1–AC34, accept_v12 GR1–GR4 | Validity periods proposed |
| R041 | 178–182 | Unified financial correction, rule engine fixes, original token audit, exceptions/bookings audit, account deletion/graduation | accept_v11 FN1–FN18, accept_v12 CL1–CL4 | Closure settlement policy U1/P7 |
| R052 | 204 | Account recovery incl. General Admin recovery (backup admin + offline procedure) | accept_v12 GR1–GR4 | U5 |
| R053 | 205 | Closure settlement states and summary; no automatic forfeit/donate/transfer/refund | accept_v12 CL1–CL4, accept_v11 FN15–FN16 | U1/P7 settlement policy |
| R056 | 208 | Complete-the-verse with approved source and human review; no fabricated verses | accept_v12 QT6, QT7, QT11 | No approved Bible text selected (U3) |
| R059 | 211 | Live rules (20 s default, accuracy-first, shared ties, accuracy-only option, zero never wins, frozen scoring, sims separate) | accept_live, accept_v11 CP1–CP3, CP19 | P3/P4/P5 proposed defaults |
| R060 | 212 | Teams: auto + manual, names, colors, preview, size warnings, unassigned validation, freeze, 5 tokens per winning member via rules, no duplicates, practice no rewards | accept_v12 TM1–TM5, accept_v11 CP9–CP11 | N1 absent-member reward, U4 |
| R061 | 213 | Result privacy and separate permissions (own, named, aggregate, publish results, publish winners, regrade, rewards, export); consent-based winner display | accept_v12 RP1–RP6 | U2 |

## Production-only (5)

| ID | § | Requirement | Evidence | Open point |
|---|---|---|---|---|
| R017 | 84–86 | Flutter, Shorebird code push, release management | accept_cd D33–D40, accept_v12 UP1–UP13 | Real Shorebird/Flutter is production work; UX simulated |
| R018 | 87–89 | Addresses, Google Maps, pastoral visit | accept_cd D1–D9 | Fictional map; Google Maps production-only |
| R020 | 96–98 | Bulk WhatsApp invitations, exports | accept_cd D16–D28 | WhatsApp Business API production-only |
| R021 | 99–101 | Firebase notifications and settings | accept_cd D29–D32 | FCM/APNs production-only |
| R070 | prod | Production backend, database engine, real auth, providers | — | Framework/database not selected without PO approval |

## What "ready for design approval" means here

- **Implemented and tested**: behaviour exists and an executed automated test exercises it directly. Visual polish may still change after the PO review.
- **Implemented, awaiting visual approval**: behaviour is tested, but the screen design itself is what the PO needs to look at (on a real phone).
- **Partially implemented**: the open point names exactly what is missing.
- **Policy awaiting approval**: the prototype implements a proposed default; the decision is listed in the in-app decision centre (`k-decisions`) and in `docs/PRODUCT_DECISIONS.md`.
- **Production-only**: needs a backend, a native build or an external provider; the prototype only shows the user experience.

The full list of open decisions is in `docs/PRODUCT_DECISIONS.md`; known limitations in `docs/KNOWN_LIMITATIONS.md`.

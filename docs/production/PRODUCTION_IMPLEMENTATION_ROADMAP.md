# TOKEN — Production Implementation Roadmap (0.17.0)

> Status: plan. **No phase has started.** Phase 1 starts only after explicit written authorization from the Product Owner (0.17.0 §12). Durations assume one senior full-stack Flutter/NestJS developer plus part-time review; with two developers most phases shorten by ~40 %. They are estimates, not commitments.

## Phase overview

| Phase | Goal | Duration (1 dev) | Exit criteria |
|---|---|---|---|
| **0. Foundations & approvals** | PO decisions, accounts, repo, skeletons | 2–3 weeks (mostly waiting on decisions/accounts) | D67–D79 confirmed or changed; U5/U7/U8/M3/M4/M11/M12 answered; private repo with CI green on empty skeletons; staging VPS plan approved (purchase only with PO approval) |
| **1. Core platform & offline spine** | identity, tenancy, authz, org, people, devices, sync engine, attendance | 8–10 weeks | login + admin MFA; RLS + tenant suite green; signed permission snapshot; outbox/push/pull with contract fixtures; QR (signed) + manual attendance offline on real devices; Sync Center; audit; ported checks for these modules green |
| **2. Data import & communication** | database-first import, provisioning, invitations, consent, push, WhatsApp (test number) | 4–5 weeks | rehearsal 1 done on anonymised snapshot; D64 enforced on every send path; push privacy (D20) |
| **3. Tokens, wallet & finance** | rule engine, ledger, awards, withdrawals, reconciliation, budget, exceptions, events, bookings, payments, collectors | 7–8 weeks | property-based ledger tests; nightly reconciliation; all financial MUT checks ported; settlement-pending closure (D58) |
| **4. Competitions & TOKEN Live** | bank, daily competitions with offline packages without keys, practice, live online, LAN mode, teams, results review | 7–9 weeks | load test 300 participants; LAN mode on real devices (hotspot + router); keys never on participant devices (test); server-reviewed rewards |
| **5. Pastoral, content, releases & hardening** | follow-ups, visits, reading plans, content, exports, releases/Shorebird, settings, accessibility, performance, security review, pen-test | 5–6 weeks | ASVS L2 checklist; pen-test highs fixed; restore drill; store listings; real-device matrix passed |
| **6. Pilot** | one church, limited group (servants first), then all members | 4–6 weeks | pilot success criteria (below); PO go-live decision |

Total ≈ 37–47 weeks for one developer (≈ 9–11 months), ≈ 6–7 months with two.

## Phase 1 — detailed scope (the phase the GO/NO-GO is about)

| Work item | Output | Tests |
|---|---|---|
| Monorepo, CI, Compose dev env | backend/mobile/database/contracts skeletons; lint boundaries | CI green |
| Database baseline | Prisma schema for Phase 1 tables (platform, identity, authz, org, people, attendance, sync, audit) + SQL migrations (RLS, partial uniques, append-only triggers) | migration tests, tenant suite |
| Identity | login, refresh rotation, logout, activation/reset links, forgot, admin MFA (TOTP), device registration with Ed25519 | API e2e, security events |
| Authorization | permissions catalogue (110), role templates, custom roles, overrides, effective permissions, signed snapshot | ported AU/AZ/PA checks |
| Organisation & people | churches (Super Admin), services, families, classes, staff, members, assignments, transfers; searchable pickers | ported org/v15 checks |
| Attendance | sessions, QR keys + signed rotating QR, manual entry, corrections (without finance side effects until Phase 3: rewards queued as pending rule evaluation), offline review queue | ported attendance checks; sync fixtures |
| Sync | outbox (Drift), push/pull, change feed, scope reset, D78 policy, Sync Center | contract fixtures, device tests |
| Flutter shell | design system components, router with guards, app bar/offline chip, login, role homes, attendance, member search, Sync Center | widget + golden |
| Ops (staging) | Compose staging, backups to R2 (staging bucket), monitoring | restore drill on staging |

Phase 1 deliberately excludes money movement: attendance rewards are recorded as *pending reward evaluations* and become ledger entries in Phase 3, so no balance shown in Phase 1 can be wrong.

## Pilot success criteria (Phase 6)

- 4 consecutive weeks of attendance recorded offline in the church with **zero lost operations** and zero duplicate rewards.
- Sync rejection rate < 2 % (excluding genuine duplicates).
- Ledger nightly reconciliation always matches.
- No cross-church data access in audit review.
- Crash-free sessions ≥ 99.5 %.
- Servants rate attendance recording faster than the current process.

## Dependencies on the Product Owner

| Needed | By |
|---|---|
| Confirm/modify D67–D79 and the selected stack E1–E17 | Phase 0 |
| Legal owner of developer accounts (Apple, Google, Meta, Firebase, Cloudflare, Google Cloud, Shorebird) — U7/M3 | Phase 0 |
| Lawyer review of consent and privacy texts (U8/M4) | before real data (Phase 2) |
| Access to the existing church database (U9/M2) | Phase 2 |
| General Admin recovery policy (U5) | Phase 1 |
| Shared church devices policy (M11), expected scale (M12) | Phase 1 |
| Settlement policy (U1/M10) | Phase 3 |
| Results visibility (U2), teams (U4), Bible source (U3) | Phase 4 |
| Sound and store assets (M6), WhatsApp templates (M7) | Phases 2–5 |
| Authorization of any purchase (VPS, domain, developer accounts) | when needed, per item |

## Change control

- The prototype repository stays the visual reference and is changed only on PO request (e.g. the D79 alignment, U11).
- Requirements changes after Phase 1 starts go through a short change request: decision id, impact on schema/API/tests, phase affected.
- Each phase ends with a demo build (TestFlight / Play internal testing) for PO review.

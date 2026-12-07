# Production Implementation Backlog — TOKEN 0.14.1

Status: **design phase closed in the prototype, awaiting the Product Owner's explicit approval.** Nothing below has been started. No backend framework, database engine or Flutter project has been selected or created (decision centre R1). Every item needs PO approval before work starts.

Ordering is a suggestion for planning (dependencies first); sizes are rough relative estimates (S / M / L / XL) for discussion, not commitments.

## Dependency checklist (§262)

| Dependency | Prototype today | Backlog item |
|---|---|---|
| Flutter app | interactive web prototype | B1 |
| Backend and database | browser local state | A1, A2 |
| Real authentication | simulated accounts, activation and reset links | A3 |
| Camera scanning (attendance QR) | simulated scanner and manual code entry | B2 |
| Multi-device synchronization | single device | C6, A2 |
| Real-time competition server | local timing engine | C6 |
| WhatsApp Business API | wa.me hand-off and simulated queue, D64 consent enforced locally | C2 |
| Firebase FCM / APNs | simulated device registry and notifications | C3 |
| Google Maps | fictional simulated map | C1 |
| Private file storage | images kept on the device | C4 |
| Real payments | InstaPay evidence upload and manual approval only | C4 (+ PO decision if online payments are wanted) |
| Shorebird | simulated update states | B4 |
| Monitoring and backups | none | D4, A6 |
| Server-side generated PDF | browser print-to-PDF (labelled) | A2 / reporting service |

## A. Foundations

| # | Item | Prototype reference | Acceptance carried over | Size |
|---|---|---|---|---|
| A1 | Choose backend framework and database engine with the PO; one deployment per church | `docs/PRODUCTION_ARCHITECTURE.md` | — | S (decision) |
| A2 | Data model and migrations for every entity in `app/src/types.ts` (members, staff, families, classes, assignments, sessions, attendance, ledger, bookings, payments, reconciliations, competitions, questions with versions, plans, practice, visits, locations, invites, devices, releases, settings, audit) | `docs/CRUD_MATRIX.md`, `docs/MIGRATION_CONSIDERATIONS.md` | CRUD rules (no hard delete of financial/attendance/audit records) | XL |
| A3 | Authentication: hashed passwords, sessions, device binding, rate limits; single-use purpose-bound activation (configurable, default 72 h) and reset (30 min) links | `store-accounts.ts`, `docs/ACCOUNT_SECURITY.md` | accept_v11/v12 account suites as API tests | L |
| A4 | Authorization middleware deriving the resource context from stored records; fail closed; precedence inactive → scope → deny → allow → roles | `engine/authz.ts`, `docs/AUTHORIZATION_AUDIT.md` | AU/ES/AZ tests ported | L |
| A5 | Ledger: double entry, transactions, idempotency keys per reward source, reconciliation queue, no silent negative balance, D58 settlement-pending closure | `engine/fin.ts`, `docs/FINANCIAL_INTEGRITY_REPORT.md` | FN1–FN18, CL1–CL4, DC1–DC4 | L |
| A6 | Audit log storage (append-only), including sensitive location access and exports; alerting on refused privileged actions | audit screens | VS3, D25, EX8 | M |
| A7 | Settings service for the ten §100 sections with defaults, validation, audit and reset | `engine/opsset.ts`, `docs/SETTINGS_MATRIX.md` | ST1–ST10 | M |

## B. Mobile application

| # | Item | Prototype reference | Notes | Size |
|---|---|---|---|---|
| B1 | Flutter app (Android + iOS): RTL, light/dark, large text, safe areas, bottom navigation, sheets, keyboard-aware forms, pull-to-refresh, tablet layout | every screen; `docs/SCREEN_INVENTORY.md` | Prototype screens are the design reference | XL |
| B2 | Native permission flows: location, camera, gallery, notifications, with denied/unavailable states | x-address, image manager, x-devices | UX3, LC3, D29–D31 | M |
| B3 | Deep links with authorization re-check | routes | D32 | S |
| B4 | Shorebird code push from the first store release; critical-operation deferral; security minimum version; offline check | `x-updates`, `k-versions` | UP1–UP13, RL1–RL4; Dart-only patches — native/engine changes need store releases | M |
| B5 | Release management backend (Android/iOS releases, patches, backend configuration updates, rollout, rollback) behind a technical permission | `k-versions` | Store signing and release automation | M |

## C. Integrations

| # | Item | Prototype reference | Notes | Size |
|---|---|---|---|---|
| C1 | Google Maps Flutter, Places search/suggestions, geocoding and reverse geocoding; API keys server-side/restricted | MapSim, LocationPicker | No tracking, no background location, no map of minors' homes | M |
| C2 | WhatsApp Business API: approved templates, opt-in consent, queued/sent/delivered/read/failed webhooks | `k-invites` | Consent events and checks of D64 move server-side; guardian-facing opt-in flow; delivery never means activation | L |
| C3 | Firebase Cloud Messaging + APNs: device registry, topics/routing by account, family, class, role, responsibility, participants, collectors; scheduled reminders | `x-devices` | Lock-screen privacy | L |
| C4 | File storage for payment evidence and photos (virus scan, size limits, guardian consent) | booking flow, image manager | | M |
| C5 | Database-first onboarding: server-side import of members, servants, families, classes, assignments with preview, correction, audit, retry | `k-data` | DB1–DB11, IM1–IM11 | L |
| C6 | Server-authoritative TOKEN Live timing and answer acceptance (WebSocket) | `engine/live.ts` | Real multi-device sync | L |
| C7 | Approved Bible text source with licence for verse questions (PO decision U3) | Van Dyke suggested, unapproved | D62 drafts until approved | S (decision) + M |
| C8 | Optional AI assistant provider with a child-data policy; never publishes | `c-analytics` | Needs PO approval | M |

## D. Quality and operations

| # | Item | Notes | Size |
|---|---|---|---|
| D1 | Port the 16 Playwright suites' business assertions to API and widget tests | 0.14 suites are the acceptance baseline | L |
| D2 | Real-device review on Android and iPhone (not done in the prototype) | MOBILE_REVIEW_GUIDE final checklist | M |
| D3 | Load tests for daily competition 10–11 PM and TOKEN Live | | M |
| D4 | Backups, restore drill, data-retention and deletion policy (D58 final closure) | | M |
| D5 | Privacy review for minors' data (addresses, photos, practice, follow-ups) | | M |

## Open Product Owner decisions that affect production

Church: approval of the Bible text source and its usage rights (U3, conditional). Product Owner: framework/database selection (R1), the missing §245–250 text (R095), final visual approval.

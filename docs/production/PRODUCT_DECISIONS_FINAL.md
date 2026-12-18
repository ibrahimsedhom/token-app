# TOKEN — Product Decisions (final register for production, 0.17.0)

> Baseline: prototype **0.16.1** (commit `73274d3`, 994 regression checks, 120 routes, 110 permissions).
> This register **supersedes `docs/PRODUCT_DECISIONS.md` as the single entry point**. The older file keeps the full history (wording per release, tests per decision) and is not deleted.
> **Nothing in this file is a final approval.** Only the Product Owner (PO) approves. Every decision has a status; the PO confirms, changes or rejects each one before Phase 1 starts.

## 1. Status classes

| Class | Meaning |
|---|---|
| **Approved (PO)** | The PO's own wording approved it (0.14.0 / 0.14.1 approvals, original requirement values) |
| **Selected baseline (PO)** | Chosen by the PO as the prototype baseline (0.13.0 §222–234); not yet re-confirmed for production |
| **Proposed for confirmation (0.17.0)** | Listed by the PO in the 0.17.0 request «for Product Owner confirmation» — **pending** |
| **Proposed default** | Implemented as a configurable default by the team; needs PO review |
| **Unresolved** | Needs a PO choice; production cannot assume an answer |
| **Engineering decision** | Technical choice inside the selected architecture; PO informed, may veto |

## 2. Decisions recorded in the 0.17.0 request — pending PO confirmation

Wording in the «Decision» column is the PO's 0.17.0 wording (verbatim). The prototype column states what 0.16.1 actually does.

| ID | Decision (0.17.0 wording) | 0.16.1 prototype | Production implementation | Gap |
|---|---|---|---|---|
| D67–D72 | "Preserve multi-church administration, strict tenant isolation, optional organizational levels, scoped competition responsibilities, and audited temporary privileged access." | Super Admin area (`z-*`), churches isolated, service without families allowed, competition official per service, temporary sensitive access opened by another Super Admin until end of day | `church_id` on every tenant row + composite FKs + PostgreSQL RLS + API scope guard (DATABASE_ERD §1, SECURITY_ARCHITECTURE §3); optional levels via `services.structure`/`families.implicit`; `privileged_access_grants` (four-eyes, expiry, audit) | None |
| D67 | Super Admin has no sensitive read access by role; temporary audited access only | as above | `privileged_access_grants` + RLS bypass role is never used by the API | None |
| D68 | Existing families map to the new Church → Service → (Families) → Classes model | each existing family → a service without families | DATA_MIGRATION_PLAN §4 mapping | Needs the real church structure to confirm the mapping |
| D69 | One shared settings set across churches; each church can switch features off | implemented | `settings`/`feature_flags` with scope resolution | None |
| D70 | Competition responsibility scoped per service | implemented | `role_assignments` with scope | None |
| D71 | Suspending a church blocks its accounts' sign-in; nothing deleted | implemented | `churches.status` checked at login/refresh | None |
| D72 | No transfers between churches | refused | `transferPerson` refuses cross-church (409 `tenant_mismatch`) | None |
| D73 | "Approve unique six-digit active room codes. A room code is not authentication." | 6 digits, unique among active rooms; eligibility still checked | partial unique index on open rooms; join requires an authenticated session + eligibility; join attempts rate-limited | None |
| D74 | "First names only on shared competition screens by default, with a count-only option." | first names on participant/projector screens; host sees full names; «count only» switch | `live_rooms.show_names` (`first`/`count`); WebSocket screen channel never carries surnames | None |
| D75 | "Participant removal before competition start, with an audited reason." | host only, before start, reason, member notified, cannot re-enter | `removeLiveParticipant` (409 after start), audit entry | None |
| D76 | "Original application sounds enabled by default, respecting individual preferences." | synthesized original tones, on by default, own switch/volume, respects reduced motion | Flutter audio assets (original, no third-party sounds) + per-user preference | Final sound files must be produced (no licensing of third-party sounds) |
| D77 | "Offline-First is mandatory." | simulated outbox, Sync Center, D1/D2 device switch | OFFLINE_SYNC_SPECIFICATION.md | None (real-device verification pending) |
| D78 | "Warn after 24 hours without synchronization. Restrict sensitive operations after seven days without losing pending operations." | 24 h warning implemented; 7-day restriction documented only | `auth_sessions.offline_until`; Flutter `OfflinePolicy`; pending outbox never discarded (OFFLINE_SYNC §8) | 7-day restriction exists only in the design until Phase 1 |
| D79 | "All person selectors must support search. Other selectors become searchable above 20 options." | **Partly different:** person pickers become searchable only **above 8** people; manual attendance always searchable; other selectors above 20 | Flutter `PersonPicker` is always searchable; `AutoSelect` threshold 20 for other lists | **Prototype alignment gap (recorded, not changed in 0.17.0 because feature changes are out of scope).** Change the prototype threshold from 8 to 0 for people pickers if the PO wants the prototype to match before visual sign-off |

## 3. Approved and selected decisions carried forward unchanged

| ID | Decision | Class |
|---|---|---|
| Finance values | 1 token = 1 EGP in booking arithmetic; no expiry; no transfer; annual cap 4,000; monthly extra cap 80; withdrawal ≥ 1,000 once per quarter; 25 % minimum token share; budget 200,000 / 300,000 with alerts at 70 % / 90 %; reward table in FINAL_PRODUCT_SPECIFICATION §6 | Approved (original requirements) |
| D4 | Registration approval is the default for new families | Approved (PO §140) |
| D5 | Final waiver of a reconciliation difference needs the General Admin or `reconcile.waive` | Approved (PO §142) |
| D11 | Live points are display only, never tokens | Approved |
| D20 | No confidential details on lock-screen previews | Approved |
| D21 | Updates never interrupt live competitions, attendance, payments or unsaved forms | Approved (PO §156) |
| D23 | «TOKEN Live / المسابقة المباشرة», no Kahoot branding | Approved (PO §146) |
| D29 | Suspension revokes sessions and links, keeps balances; reactivation explicit; bulk never reactivates | Approved (PO §171) |
| D33 | Zero correct answers never wins | Approved (PO §190) |
| D35 | Smart Practice gives no tokens and no ranking | Approved (PO §191) |
| D36 | Competition assistant never publishes autonomously, never quotes scripture | Approved (PO §186) |
| D39 | Reward duplicates detected per source | Approved (PO §179) |
| D40 | Corrections reverse only what is available; remainder → reconciliation; ledger never deleted | Approved (PO §178) |
| D41 | Absence alerts to servants (3 weeks) and family admin (4 weeks); never automatic messages to member/guardian | Approved (PO §193) |
| D43 | No silent export row limit; CSV formula-injection guard | Approved (PO §193) |
| D58 | "Separate account suspension from final financial closure. Unresolved financial obligations must remain in a settlement-pending state." | Approved (0.14.0) |
| D60 | "Simple permission mode by default for Family Admins and Advanced mode for the General Admin. Remember each user's preference." | Approved (0.14.0) |
| D61 | "Restrict technical JSON exports to authorized migration administrators with appropriate export permissions." | Approved (0.14.0) |
| D62 | "Allow unreviewed Bible questions as drafts only. Block their use until the source and answers are approved." | Approved (0.14.0) |
| D63 | "Staff can view private practice summaries within their scope, but detailed questions and answers remain private to the member." | Approved (0.14.0) |
| D64 | "Recorded recipient opt-in is mandatory for outbound WhatsApp communication." | Approved (0.14.1) |
| D54, D55, D56, D57, D59 | Daily score after close; live review gate on; Van Dyke suggested **not approved**; cross-family transfer needs General Admin, graduates never deleted; permission precedence §224 | Selected baseline (0.13.0) |
| D1–D3, D6–D10, D12–D19, D22, D24–D28, D30–D32, D34, D37, D38, D42, D44–D53, D65, D66 | See `docs/PRODUCT_DECISIONS.md` for wording and tests | Proposed defaults — need PO review |

## 4. Decisions superseded or corrected by 0.15–0.17

| Earlier text | Now | Reason |
|---|---|---|
| BR-O1 «One church per deployment» (freeze 0.14.1) | Multi-church central platform with strict tenant isolation (D67–D72) | PO 0.15.0 request; confirmed as the production direction in 0.17.0 §2 |
| Freeze §6 «multi-church tenancy out of scope» | In scope | same |
| Freeze «107 permissions», «99 routes», «D1–D66» | 110 permissions, 120 routes, D1–D79 | 0.15.0–0.16.1 additions |
| U6 «backend stack not selected» | Stack selected by the PO in 0.17.0 §2 (Flutter, NestJS, PostgreSQL …) | 0.17.0 request; recorded as **Engineering decisions E1–E17** below |
| `docs/PRODUCTION_ARCHITECTURE.md` (0.13, generic) | `docs/production/PRODUCTION_ARCHITECTURE.md` | superseded |

## 5. Engineering decisions (selected stack, 0.17.0 §2)

| ID | Decision | Why |
|---|---|---|
| E1 | Flutter (stable channel) for Android and iOS, one codebase | PO selection |
| E2 | Riverpod (code generation) for state and dependency injection | PO selection |
| E3 | Drift over SQLCipher (encrypted SQLite); DB key generated on device, wrapped by Android Keystore / iOS Keychain (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`) | PO selection; protects data at rest on shared/lost devices |
| E4 | NestJS + TypeScript modular monolith; module boundaries enforced by lint rules | PO selection; one deployable for a small team |
| E5 | PostgreSQL 16 single cluster; Prisma for CRUD; explicit SQL migrations for RLS, partial/exclusion constraints, triggers | PO selection |
| E6 | REST + OpenAPI 3.1 as the contract; Dart client generated from it | PO selection |
| E7 | Server-authoritative WebSocket (Socket.IO-compatible gateway in NestJS, or `ws` + own protocol) for TOKEN Live only | PO selection |
| E8 | Redis **not** used in Phase 1; added only when one of: >1 API instance (WebSocket fan-out), queue backlog > 1 min, rate-limit store needed across instances | "Redis only when justified" |
| E9 | Background jobs in PostgreSQL (`pg-boss`/`graphile-worker` style) until E8 triggers | avoids an extra service |
| E10 | FCM for Android + APNs via FCM for iOS; data-only pushes carry no personal data (D20) | PO selection |
| E11 | Crashlytics with a redaction layer (no names, phones, notes, tokens, URLs with ids) | PO selection |
| E12 | Cloudflare R2 private buckets; presigned PUT/GET (≤ 5 min); no public objects | PO selection |
| E13 | Google Maps Platform for church/event locations and address pin only; no member home map, no background location | PO selection + BR-P3 |
| E14 | WhatsApp Business Cloud API, approved templates only, D64 opt-in checked before every send | PO selection |
| E15 | Shorebird Code Push for Dart-only patches; store releases for native/permission changes | PO selection |
| E16 | Docker Compose for local, staging and Option A production | PO selection |
| E17 | GitHub Actions CI/CD; production repo **private** | PO selection |

## 6. Unresolved — needs a PO choice before the phase that depends on it

| ID | Question | Blocks | Proposed default |
|---|---|---|---|
| U1 | Settlement policy for the balance of a closed account (keep / cash refund / donate / other) | Phase 3 (finance) final closure | keep recorded, no payout path (D53) |
| U2 | Who sees competition results by name besides staff | Phase 4 | D46 (separate permissions + consent) |
| U3 | Complete-the-verse questions: keep? which approved Bible text and with what usage rights? | Phase 4 verse questions only | stay blocked as drafts (D47/D62) |
| U4 | Team formation policy | Phase 4 Teams | D48 automatic + manual |
| U5 | Recovery for the General Admin account | Phase 1 (identity) | D45 backup administrator + offline written procedure |
| U7 | Legal entity that owns the apps, the Meta business, Apple/Google developer accounts and the data-controller role (church / diocese / individual) | Phase 0 store & WhatsApp setup | — (PO must decide) |
| U8 | Data-protection basis for minors: guardian consent wording and storage under Egypt's Personal Data Protection Law (Law 151/2020) — needs a lawyer | Phase 1 go-live with real data | consent recorded per guardian, minimal data |
| U9 | Which real church database is the import source, its owner, and read-only access method | Phase 2 import | DATA_MIGRATION_PLAN §2 |
| U10 | §245–250 of the consolidated approval were never supplied (R095) | Nothing technical; documentation completeness | treat as not part of scope until supplied |
| U11 | D79 prototype alignment (8 → always searchable for people) — fix in prototype before visual sign-off? | Visual sign-off only | production always searchable |
| U12 | Payment collection beyond cash/InstaPay evidence (online card payments stay out of scope) | none (out of scope) | out of scope |

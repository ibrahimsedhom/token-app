# TOKEN — Production Architecture (0.17.0)

> Status: engineering design **pending Product Owner approval**. Nothing here is built or deployed. Supersedes `docs/PRODUCTION_ARCHITECTURE.md` (0.13).
> Companion documents: FLUTTER_ARCHITECTURE (app), OFFLINE_SYNC_SPECIFICATION (sync), SECURITY_ARCHITECTURE, DATABASE_ERD / DATABASE_DICTIONARY, API_CONTRACTS.yaml, INFRASTRUCTURE_AND_DEPLOYMENT, COST_ESTIMATION.

## 1. System context

```mermaid
flowchart LR
  subgraph Devices
    A[Flutter app Android] --- B[Flutter app iOS]
  end
  subgraph Church hall - no internet
    H[Host phone - TOKEN Live LAN mode] -. local Wi-Fi .- P[Participant phones]
    S[Servant phone - offline attendance]
  end
  A & B & H & S -- HTTPS REST + WSS --> RP[Caddy reverse proxy TLS]
  RP --> API[NestJS modular monolith\nREST /v1 + WebSocket /live]
  API --> PG[(PostgreSQL 16\nRLS per church)]
  API --> W[Job worker - same image]
  W --> PG
  API -- presigned URLs --> R2[(Cloudflare R2 private)]
  W --> FCM[Firebase Cloud Messaging / APNs]
  W --> WA[WhatsApp Business Cloud API]
  WA -- status webhook --> API
  A & B --> MAPS[Google Maps Platform SDK]
  A & B --> CR[Firebase Crashlytics - redacted]
  A & B --> SB[Shorebird patches]
  PG --> BK[(Encrypted backups\nR2 bucket - separate key)]
```

## 2. Architectural style

- **Modular monolith** (one NestJS application, one PostgreSQL database). Each module owns its tables and exposes services; other modules call those services, never the tables. Lint rule (`eslint-plugin-boundaries`) blocks cross-module imports of repositories.
- **One container image, two processes:** `api` (HTTP + WebSocket) and `worker` (jobs, outbound messages, notifications, nightly checks). Same code, different entry point.
- **Split later only when measured:** the first candidates to extract are `live` (WebSocket fan-out) and `messaging` (provider latency). Triggers in COST_ESTIMATION §5.

### Modules

| Module | Owns tables | Notes |
|---|---|---|
| `platform` | churches, feature_flags, settings (platform), app_releases, privileged_access_grants | Super Admin |
| `identity` | users, mfa_factors, auth_sessions, devices, invites, recovery_requests, account_closures, security_events | login, MFA, sessions, device binding |
| `authz` | permissions, role_templates, custom_roles, role_assignments, permission_overrides, permission_snapshots | one `authorize(actor, permission, resource)` used everywhere (fail closed) |
| `org` | services, service_admins, families, family_admins, classes, locations, org_history, settings (tenant) | |
| `people` | members, staff, staff_assignments, addresses, registration_requests, member_exceptions, exception_reasons | |
| `attendance` | attendance_sessions, attendance, attendance_corrections, member_qr_keys, offline_review_items | |
| `ledger` | token_rules, token_rule_versions, ledger_entries, wallet_balances, evaluation_awards, withdrawals, reconciliation_items, budgets | only module allowed to write ledger rows |
| `events` | events, event_refund_steps, event_collectors, bookings, booking_history, payments | uses `ledger` for holds/spends |
| `care` | followups, followup_edits, followup_reviews, absence_alerts, pastoral_visits | |
| `content` | reading_plans, reading_plan_items, reading_progress, content_items | |
| `competitions` | bible_sources, questions, question_versions, competitions, competition_questions, attempts, attempt_answers, practice_entries | answer keys encrypted, never sent to participants before close |
| `live` | live_competitions, live_rooms, live_participants, live_answers, live_results, live_teams | WebSocket gateway |
| `messaging` | notifications, notification_prefs, consent_events, message_templates, outbound_messages | FCM/APNs, WhatsApp |
| `files` | files | R2 presign, MIME sniffing, image re-encode |
| `data` | import_runs, import_rows, export_jobs | |
| `sync` | device_operations, sync_checkpoints, change_feed, sync_conflicts | routes outbox operations to module handlers |
| `audit` | audit_log | hash chain |

## 3. Request lifecycle (REST)

1. Caddy terminates TLS 1.2+/1.3, HSTS, forwards to `api`.
2. `RequestContext` middleware: trace id, client version (426 if below minimum), device id.
3. `AuthGuard`: verifies the EdDSA JWT (10 min), session not revoked, device not revoked, church not suspended (D71).
4. `TenantGuard`: `churchId` from the path must be one of the caller's memberships; opens a transaction and runs `SET LOCAL token.church_id = …` so **RLS** applies to every query.
5. `PermissionGuard`: reads the operation's `x-permission`, calls `authz.authorize()` with the target resource scope (loaded inside the same transaction).
6. `IdempotencyInterceptor` (writes with `Idempotency-Key`): if the key exists with the same body hash → stored response; different hash → 409.
7. Validation: DTOs generated from OpenAPI (class-validator / zod), JSON-schema checks for JSONB fields.
8. Domain service executes; writes audit entry and `change_feed` rows in the **same transaction**; enqueues side effects (push, WhatsApp) through an outbox table read by the worker (no external call inside the transaction).
9. Response validated against the OpenAPI schema in non-production environments.

## 4. Tenancy

Central platform, one database. `church_id` on every tenant table, composite FKs, RLS policies, scope guard, and an automated cross-tenant test suite (TEST_MIGRATION_MATRIX §1). Super Admin endpoints live under `/platform` and never read tenant personal data except through `privileged_access_grants` (D67). Backups are per database; a per-church export is available through the audited export module. Details: SECURITY_ARCHITECTURE §3.

## 5. Authentication and authorization

- Username + password (Argon2id), then MFA for administrators (TOTP or passkey; step-up for protected actions marked `x-step-up-mfa`).
- Access JWT 10 min; opaque refresh token rotated on each use, bound to the device; reuse → revoke the whole token family.
- Offline: the app holds a **signed permission snapshot** (`GET /me/permissions`, Ed25519) valid ≤ 7 days; the device evaluates it for UI and outbox admission; the server re-authorizes every operation at sync time with the permissions **at the operation's recorded time and at sync time** (both must allow, except revocation-after-the-fact rules in OFFLINE_SYNC §6).

## 6. Data flow for the financial core

- Only `ledger` inserts `ledger_entries`; every insert updates `wallet_balances` in the same transaction with `SELECT … FOR UPDATE` on the member's balance row.
- Rewards are computed by the rule engine from `token_rule_versions` (precedence class → family → church, limits, annual/monthly caps) and stored with `rule_version_id`.
- Idempotency at three levels: HTTP `Idempotency-Key`, `device_operations.op_id`, and the business unique key (one earn per source per member per item).
- Nightly job recomputes balances from entries and compares with `wallet_balances`; any difference raises an incident (never auto-fixed).

## 7. Real-time — TOKEN Live (three modes)

### 7.1 Online multiplayer

- Join: `POST /live/join {code}` → eligibility check (account active, class/service in competition scope, not removed — D75) → single-use **ticket** (60 s, bound to user + device) → `wss://…/live/{id}/ws?ticket=…`.
- The **server** owns the state machine (waiting → countdown → question → reveal → … → finished) and the clock. Messages carry `serverTime` and `questionEndsAt`; clients compute an offset from `pong` round-trips and render the countdown locally; the server decides acceptance by **its own receive time**.
- Answers: `{clientAnswerId, questionIndex, choice}`; unique per member per question (DB unique + in-memory set); duplicates are acknowledged with the first result; answers after `questionEndsAt + 300 ms grace` are rejected.
- Correct option is sent only in the `reveal` phase; projector channel receives first names or counts only (D74).
- Reconnect: client sends `resume {lastSeq}`; the server replays missed events or sends a full `state` snapshot. A participant who misses a question gets no answer for it; no penalty beyond that.
- Host recovery: host role is an authorization, not a connection — the host can reconnect from any of his devices, or another user with `comp.host` in scope can take over; if no host is connected in `host` mode the run pauses automatically after 20 s; in `auto` mode it continues.
- Scale: one API instance handles the expected load (hundreds of participants). When more than one instance is needed, add Redis pub/sub for the gateway (E8) and sticky sessions in Caddy.

### 7.2 Local Wi-Fi multiplayer without internet

- Preparation (online, before going to church): host registers a LAN session (`POST /live/{id}/lan-sessions`) → server returns a **session key wrapped for the host device**, the eligible roster (ids + first names) and the question set **without answer keys** unless the host is authorised to grade locally (then the key is wrapped for the host device only and never leaves it). Participants pre-download their LAN credentials (member id + per-session participant key derived server-side) when they last synced.
- In the hall: host phone runs a small WebSocket server on the local network (phone hotspot or existing router, no internet). Discovery by QR containing host IP:port + room code + session public key fingerprint; mDNS as a fallback.
- Local room security: TLS is not available without internet certificates, so messages are protected at application level — every participant message is signed with the participant key and includes a counter; the host verifies against the roster; the room code alone admits nobody (D73). Unknown devices are rejected; duplicate member connections replace the older one.
- Timing: host clock is authoritative locally; each answer gets the host receive time.
- Host failure: the host persists the run log to its encrypted Drift DB after every event; a restarted host app resumes the same run; if the host phone dies, a co-host device that received the replicated log (optional second host) can continue; otherwise the run is cancelled locally and no result is published.
- After the event: host uploads the signed log (`uploadLanResults`); the server verifies signatures, roster, timing plausibility and duplicates, regrades with the authoritative answer key, and places results in **review**; **rewards are granted only after server review and publication** — never on the host device.

### 7.3 Individual offline competition (later sync)

- Pre-downloaded package: question texts and options only — **no model answers, no explanations, no keys** (0.17.0 §3). Packages are encrypted with a key derived from the device key; they expire at the competition close.
- Answers are stored in the outbox with device time + monotonic time; submitted on sync; graded by the server after close; late arrival after close is accepted only if `createdAt` ≤ close and the clock checks pass (otherwise review).
- Practice packs are different: practice is unscored and private (D35), so practice items may include answers.

## 8. Background work and integrations

| Concern | Design |
|---|---|
| Jobs | PostgreSQL-backed queue (no Redis in Phase 1): reminders, absence alerts (weekly), auto-cancel unpaid bookings, budget alerts, nightly ledger check, audit hash-chain check, retention purge, export generation |
| Push | worker → FCM HTTP v1 (Android) and APNs via FCM (iOS); data payload contains only a notification id; the app fetches the text after authentication (lock-screen privacy D20) |
| WhatsApp | worker → Cloud API with approved templates; D64 consent re-checked immediately before each send; status webhook updates `outbound_messages`; activation counts only when the person sets a password (BR-D5) |
| Files | presigned PUT (5 min) to private R2; worker verifies MIME by magic bytes, strips EXIF, re-encodes images (max 2048 px), marks file ready; reads through presigned GET (5 min) after permission check |
| Maps | Maps SDK + Places Autocomplete only in location/address pickers; API keys restricted by app signature / bundle id; no member home map |
| Code push | Shorebird for Dart-only fixes; native changes go through the stores; client honours `GET /app/config` minimum version |
| Crash reporting | Crashlytics with a redaction wrapper (no PII, no tokens, no free text); user id hashed |

## 9. Observability

Structured JSON logs (pino) without PII (allow-list of fields), request/trace ids, OpenTelemetry metrics exported to a self-hosted Prometheus + Grafana on the same VPS in Option A (or Grafana Cloud free tier), uptime check from an external free monitor, alerts by email/Telegram. Audit log is separate from technical logs.

## 10. Production monorepo (private)

The current public repository `ibrahimsedhom/token-app` and its GitHub Pages deployment stay **unchanged** as the prototype. Production lives in a new **private** repository (proposed name `token-platform`):

```
token-platform/
├── mobile/                 Flutter app (FLUTTER_ARCHITECTURE.md)
│   ├── lib/ (app/, core/, data/, features/<module>/, l10n/)
│   ├── test/ integration_test/
│   └── android/ ios/
├── backend/                NestJS modular monolith
│   ├── src/modules/<module>/ (controller, service, repository, dto, policies)
│   ├── src/common/ (auth, tenant, idempotency, audit, problem-details)
│   ├── src/worker/
│   └── test/ (unit, e2e with Testcontainers)
├── database/
│   ├── prisma/schema.prisma
│   ├── migrations/ (Prisma + hand-written SQL: RLS, partial indexes, triggers)
│   ├── seed/ (fictional data only)
│   └── import/ (source adapters, mapping specs — no real data committed)
├── contracts/
│   ├── openapi/token-v1.yaml  (from docs/production/API_CONTRACTS.yaml)
│   ├── json-schema/ (JSONB payloads, sync operations, live messages)
│   └── fixtures/sync/ (shared device↔server contract cases)
├── infrastructure/
│   ├── compose/ (dev, staging, prod-optionA)
│   ├── caddy/, backup/, monitoring/
│   └── runbooks/
├── tests/
│   ├── e2e/ (Patrol / integration_test against staging)
│   ├── load/ (k6)
│   └── tenant-isolation/
├── docs/ (this documentation set, ADRs)
└── .github/workflows/ (backend.yml, mobile.yml, contracts.yml, deploy-staging.yml, deploy-prod.yml)
```

Rules: no real personal data, credentials or production exports are ever committed (secret scanning + pre-commit hooks); seeds are fictional; branch protection on `main`; production deploy needs a manual approval in a GitHub Environment.

## 11. Environments

| Env | Purpose | Data | Where |
|---|---|---|---|
| dev | each developer, Docker Compose | fictional seed | laptop |
| staging | integration, E2E, PO review builds (TestFlight / Play internal testing) | fictional seed + anonymised import rehearsal | small VPS or the same VPS in a separate Compose project with its own DB, bucket and keys (cheapest) |
| production | real churches | real data | Option A or B (INFRASTRUCTURE_AND_DEPLOYMENT) |

Separate Firebase projects, R2 buckets, Maps keys, WhatsApp phone numbers (test number for staging) and secrets per environment.

## 12. Architecture decision records to write at Phase 1 start

ADR-001 modular monolith · ADR-002 RLS tenancy · ADR-003 UUIDv7 ids incl. device-generated · ADR-004 append-only ledger + projection · ADR-005 outbox/idempotency protocol · ADR-006 permission snapshot signing · ADR-007 no Redis until triggers · ADR-008 LAN live mode protocol · ADR-009 file pipeline · ADR-010 Shorebird release policy.

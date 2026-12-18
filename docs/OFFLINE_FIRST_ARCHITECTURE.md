# TOKEN — Offline-First Architecture (design, production)

> **0.17.0:** consolidated into `docs/production/OFFLINE_SYNC_SPECIFICATION.md` for the selected stack; this file remains valid as rationale, and the 0.17.0 document wins on details.

Status: **design for Product Owner approval. Not implemented in Flutter or a backend** (delivery rule: no Backend/Flutter before the design is approved). Source requirement (verbatim): `docs/requirements/SPEC_0161_OFFLINE_FIRST.md`. Recorded as mandatory in `docs/freeze/PRODUCT_SPECIFICATION.md` §5a.

## 1. The constraint
Inside the church there is **no internet and no mobile coverage**. A servant must scan 30–150 members in minutes, an admin must record manual attendance, assessments and follow-ups, and a member must open their QR — all with the phone in airplane-like conditions. Every one of these must work on the phone alone: no router, no local server for individual operations.

## 2. Principles
1. **Local first:** every screen reads from the on-device database; the network is only used by the sync engine.
2. **Operations, not states:** the device records *what happened* (an operation with a unique id), never overwrites server truth. The server applies operations and is the only authority for balances, rewards and permissions.
3. **Nothing is lost:** an operation is written to the encrypted outbox in the same transaction as its local effect, before the UI confirms. It is deleted only after the server confirms it (ack with the operation id).
4. **At-most-once effects:** idempotency keys + server-side uniqueness constraints (one attendance per member per session, one reward per rule application, one cash request per pending window).
5. **Scoped data:** a device holds only the data its user is allowed to see, for the period needed (e.g. a servant: their classes, members' minimal profile, sessions this week; a member: their own wallet, QR secret, pre-loaded competitions).
6. **Honest UI:** the app always shows whether it is online, how many operations wait, when it last synced, what was rejected and why. Pending is never shown as final.

## 3. Components (Flutter app)
| Layer | Responsibility |
|---|---|
| UI (Riverpod/Bloc) | reads repositories only; shows `OfflineIndicator` + Sync Center |
| Repositories | read local DB; write = local change + outbox entry in one transaction |
| Local DB (`LOCAL_DATABASE_DESIGN.md`) | SQLite via Drift, encrypted with SQLCipher; key in Keychain / Android Keystore |
| Outbox + Sync engine (`SYNC_ENGINE_SPECIFICATION.md`) | push operations, pull deltas, retry with backoff, checkpoints |
| Connectivity + scheduler | `connectivity_plus` + reachability check; foreground sync; background via `workmanager` (Android) / `BGTaskScheduler` (iOS) within OS limits |
| Security (`OFFLINE_SECURITY.md`) | device binding, offline session expiry, permission snapshot, QR signature verification |

Server side: an operations API (`POST /sync/push` with a batch of operations, `GET /sync/pull?since=checkpoint`), a transactional processor that re-authorises and applies each operation, uniqueness constraints in PostgreSQL, an operations log, and per-device checkpoints.

## 4. What works offline (summary — full list in `OFFLINE_FEATURE_MATRIX.md`)
Open app after earlier sign-in · local session check · QR attendance (verify the member's signed QR offline) · manual attendance with reason · search members/servants in scope · follow-ups · assessments · allowed edits · activity records · token rewards **as pending** · view pre-loaded data and content · individual pre-loaded competitions. **Not offline:** approving cash withdrawals/spending (server-verified), permission changes, account creation for others, live multi-device competitions without a shared network.

## 5. Money
The device shows: **confirmed balance** (last server value + time), **cached balance** (confirmed + pending local effects, labelled), **pending rewards**, **pending transactions**, **rejected transactions** with reason, and the **server-verified available balance** used for spending. Offline spending and cash requests stay *requested*; the server checks the real balance when they arrive (no double spending). See `CONFLICT_RESOLUTION_POLICY.md`.

## 6. TOKEN Live — three run modes
1. **Online multiplayer** — every phone has internet; room server as in `REALTIME_ARCHITECTURE.md`.
2. **Local-network multiplayer** — a shared Wi-Fi/router in the church without internet; the host's device (or a small local box) runs the room server; results sync to the central server later. Requires a shared network: without any connection between phones there is **no** real-time play.
3. **Offline individual** — the competition is pre-loaded on each phone (questions encrypted, answers hidden until submission or the closing time), answered alone, results queued as operations; scoring is confirmed by the server.

## 7. Prototype vs production (honest difference)
| Topic | Prototype 0.16.1 (simulation) | Production (required) |
|---|---|---|
| Storage | one browser Local Storage shared by "device" and "server" | encrypted SQLite on each phone + central PostgreSQL |
| Devices | «جهاز 1 / جهاز 2» switch in review mode, same browser | real phones of different servants |
| Network | review-mode switch «محاكاة انقطاع النت» | real connectivity detection |
| Outbox | `offlineQueue` items with operation id, device, author; written to storage immediately | transactional outbox table, encrypted |
| Server checks | `sync()` in the page: duplicate detection, suspended author rejected, balance re-check for cash requests, idempotency set | server transaction with uniqueness constraints and full re-authorisation |
| Background sync | when the connection returns or the app opens with pending operations | OS background tasks within iOS/Android limits + foreground |
| Security | none (fictional data) | SQLCipher, Keychain/Keystore, device binding, session expiry |

Nothing in the prototype should be read as proof that the production sync works; it demonstrates the user experience and the rules.

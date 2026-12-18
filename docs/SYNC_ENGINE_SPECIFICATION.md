# Sync Engine Specification (production design)

> **0.17.0:** consolidated into `docs/production/OFFLINE_SYNC_SPECIFICATION.md` for the selected stack; this file remains valid as rationale, and the 0.17.0 document wins on details.

Status: design. Prototype simulation: `store.sync()` and `screens/sync.tsx`.

## 1. Operation (outbox entry)
```
op_id        UUIDv7 (time-ordered, generated on device)  ← idempotency key
device_id    bound device id
actor_id     user who recorded it
kind         attendance.qr | attendance.manual | followup.add | assessment.add | reward.pending | withdraw.request | booking.request | profile.edit | competition.submit | …
payload      JSON (minimal fields; no data outside the user's scope)
entity_ref   e.g. session_id + member_id (for uniqueness)
base_version server version of the entity the edit was based on (for edits)
created_at   device clock (UTC) + monotonic counter
device_clock_offset   last measured offset to server time
status       pending | sending | acked | rejected | conflict | failed
attempts, last_error, next_attempt_at
```
Written in the same SQLite transaction as the local effect. Never deleted before `acked` (or user-visible `rejected`/`conflict` resolution).

## 2. Push
- Batches of ≤ 200 operations, ordered by `created_at`; one HTTPS request; the server processes each operation in its own DB transaction and returns per-operation results: `applied`, `duplicate` (same effect already exists — e.g. attendance from another device), `rejected(reason)`, `conflict(server_version)`, `retry(reason)`.
- `op_id` is unique on the server (`operations` table). A re-sent `op_id` returns the stored result without re-applying (lost-ack safety).
- On a transport error mid-batch: operations without a result stay `pending`/`failed` and are retried; acked ones are removed (partial-failure safe).

## 3. Pull (incremental / delta)
- `GET /sync/pull?checkpoint=…&scope=…` returns changed rows since the checkpoint for the user's current scope (members of their classes, sessions, rules, competitions, own wallet), plus tombstones and a new checkpoint.
- Scope changes (permissions changed, class moved) → server sends a scope reset: the device deletes data now outside scope.
- Checkpoints are stored per table group; a pull is applied in one local transaction (all or nothing).

## 4. Scheduling
- **Foreground:** on app open, on connectivity regained, every 2 min while online with pending ops, and on «زامن دلوقتي».
- **Background:** Android WorkManager (constraints: network connected), iOS BGAppRefresh/BGProcessing — best effort, OS decides; the app never promises background delivery.
- **Retry:** exponential backoff with jitter: 5 s, 15 s, 1 min, 5 min, 15 min, then every 30 min; reset on connectivity change.
- **Before entering the church:** «جاهز للشغل من غير نت» check (fresh pull < 24 h, QR secrets valid, sessions of the day present).

## 5. Ordering and dependencies
Operations from one device are applied in order. Cross-entity dependencies (e.g. a follow-up on a member created offline) carry the local temp id; the server returns id mappings in the ack.

## 6. Results in the UI
Sync Center lists pending, failed (with next attempt), rejected (reason), duplicates (which device was first), and conflicts (needs a decision). States shown: Online, Offline, Syncing, Synced, Pending, Conflict, Rejected, Sync failed. Last sync time and stale-data warning (> 24 h).

## 7. Limits
Max outbox size before warning: 5,000 operations or 50 MB; storage-full → block new non-essential writes, keep attendance writes, show the warning (prototype: «مساحة التخزين على الموبايل مليانة»).

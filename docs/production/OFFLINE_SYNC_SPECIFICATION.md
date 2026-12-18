# TOKEN — Offline-First & Synchronization Specification (production, 0.17.0)

> Mandatory (D77). Status: engineering design **pending PO approval**; the 0.16.1 prototype simulates the behaviour (outbox, duplicates, interrupted sync, revoked author, device switch, storage full — accept_v161 O1–O14).
> Consolidates and makes concrete: OFFLINE_FIRST_ARCHITECTURE, SYNC_ENGINE_SPECIFICATION, LOCAL_DATABASE_DESIGN, CONFLICT_RESOLUTION_POLICY, OFFLINE_SECURITY, OFFLINE_FEATURE_MATRIX (0.16.1). Those files remain as rationale; where details differ, this file wins.

## 1. Guarantees

1. Every function in the offline matrix (§12) works with no internet, no router and no local server, after one earlier online sign-in on that device.
2. **The server is authoritative** for confirmed balances, permissions, rewards, attendance and every financial operation. The device shows *pending* until the server confirms.
3. A pending operation is never lost: it survives app termination, OS kill, reboot, interrupted sync, normal logout and app update, and it is never visible or sendable by another account.
4. Every operation is applied **at most once** on the server, whatever the number of retries or devices.
5. Scored offline competitions never put model answers, explanations or their decryption keys on participant devices.
6. Background sync follows Android and iOS rules; the app never promises a background delivery time.

## 2. Local storage

| Item | Design |
|---|---|
| Engine | Drift (SQLite) with **SQLCipher** (`sqlcipher_flutter_libs`), page size 4096, `cipher_memory_security=ON` |
| Files | **one database file per (user, church)**: `token_<sha256(userId‖churchId)[:16]>.db`. Nothing personal in file names |
| Key | 256-bit random key generated on first sign-in; stored wrapped in **Android Keystore** (AES-GCM key, `setUserAuthenticationRequired(false)`, StrongBox when available) / **iOS Keychain** (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`, not synced to iCloud). Optional app lock (biometric/PIN) gates the UI, not the background sync key |
| Backups | excluded from Android Auto Backup / iCloud backup (`android:allowBackup=false`, `NSURLIsExcludedFromBackupKey`) |
| Schema | mirrors the server tables needed in scope (members in scope, sessions, rules, competitions packages, own wallet projection, notifications) + local-only tables below; versioned Drift migrations tested on every release |
| Images | cached thumbnails encrypted with the same key (files under app support dir); evicted LRU at 200 MB |

### Local-only tables

```
outbox(op_id TEXT PK /*UUIDv7*/, kind TEXT, payload_json TEXT, entity_key TEXT, base_version INT,
       created_at_utc TEXT, monotonic_ms INT, clock_offset_ms INT, user_id TEXT, device_id TEXT,
       perm_snapshot_version INT, signature BLOB, status TEXT /*pending|sending|acked|rejected|conflict|failed*/,
       attempts INT, next_attempt_at TEXT, last_error TEXT, server_result_json TEXT)
id_map(local_id TEXT PK, server_id TEXT, entity TEXT)          -- temp ids of rows created offline
sync_state(table_group TEXT PK, cursor TEXT, scope_hash TEXT, pulled_at TEXT)
session_state(user_id TEXT PK, offline_until TEXT, last_server_contact TEXT, snapshot_version INT, restricted INT)
```

**The local effect and the outbox row are written in the same SQLite transaction** (transactional outbox on the device). Rows are never deleted before `acked`, or before the user has seen a `rejected`/`conflict` result.

## 3. Operations

| Field | Rule |
|---|---|
| `op_id` | UUIDv7 generated on device; also the HTTP `Idempotency-Key`; unique server-side (`device_operations.op_id`) |
| `kind` | from the catalogue (§3.1); unknown kinds are rejected |
| `payload` | minimal fields; validated against `contracts/json-schema/ops/<kind>.json` on both sides |
| `user_id`, `device_id` | the account that recorded it and the bound device |
| `created_at_utc`, `monotonic_ms`, `clock_offset_ms` | device clock, elapsed-since-boot and last measured offset to server time (for tamper detection) |
| `perm_snapshot_version` | version of the signed permission snapshot used to admit the operation |
| `base_version` | `row_version` the edit was based on (edits only) |
| `signature` | Ed25519 with the device private key (Keystore/Keychain, non-exportable) over `canonical(op_id, kind, user_id, device_id, created_at_utc, sha256(payload))` |

### 3.1 Operation catalogue

| Kind | Offline effect on device | Server handler | Uniqueness / idempotency | Conflict rule |
|---|---|---|---|---|
| `attendance.record` (qr/manual) | member shown «حاضر — مستني تأكيد» | attendance + reward via ledger | partial unique (session, member) active | first to arrive wins; others `duplicate` with first device/time |
| `followup.create` | note visible locally as pending | followups | op_id | none (append) |
| `visit.create` / `visit.update` | visit visible as pending | pastoral_visits | op_id; update needs base_version | stale base_version on outcome → `conflict` |
| `award.create` | award shown as pending | evaluation_awards + ledger | one earn per (source, member, item) | caps exceeded → `rejected cap_exceeded` |
| `withdrawal.request` | request shown as pending; **nothing deducted** | withdrawals (hold) | one pending per member | insufficient balance / quarter used → `rejected` |
| `payment.cash` | receipt shown pending | payments (submitted) | op_id; reference unique per event | booking closed/cancelled → `rejected` |
| `reading.progress` | item ticked | reading_progress (+ reward) | (item, member) | duplicate → `duplicate` |
| `attempt.submit` | «اتسلمت — النتيجة بعد القفل» | attempts graded after close | (competition, member, attempt_no) | after close + clock doubt → review |
| `practice.answers` | local history | practice_entries | op_id | none |
| `registration.create` | request shown pending | registration_requests | op_id | duplicate person detection → review |
| `member.patch` (allowed non-sensitive fields) | edit shown | members | base_version | non-sensitive fields: field-level last-writer-wins by **server receive time**; sensitive fields (class, status, phones, guardian) → `conflict` |

Not offline (online only, UI explains why): money approvals, spending/booking confirmation, permission and role changes, structure changes, imports/exports, account administration, publishing results, settings.

## 4. Push protocol

- `POST /v1/c/{churchId}/sync/push` with ≤ 200 operations ordered by `created_at_utc`, then `op_id`.
- Server per operation, each in its own DB transaction: (1) look up `device_operations.op_id` → if present return the stored result; (2) verify device not revoked, signature, payload schema, `user_id` = token subject (a device cannot push another account's operations); (3) **re-authorize** (§6); (4) apply via the module handler; (5) store `device_operations` row with the result; (6) write `change_feed` + audit.
- Results: `applied` (with server ids / id map), `duplicate` (with the winning op/device/time), `rejected` (code + Arabic detail), `conflict` (server version), `retry` (transient, e.g. lock timeout).
- Lost acknowledgement: the device resends; step (1) returns the same result. Same `op_id` with a different payload hash → `rejected op_id_reuse` and a security event.
- Ordering: operations of one device are applied in order; an operation depending on a temp id waits until its parent is applied (the server resolves temp ids through the batch's id map).

## 5. Pull protocol (delta sync)

- `GET /v1/c/{churchId}/sync/pull?cursor=…&groups=…` returns changes since the cursor **for the caller's current scope only**: `change_feed` rows whose `scope_keys` intersect the caller's keys (class/family/service/member ids), with full row data (fields filtered by the caller's field permissions) or tombstones; page size 500; `hasMore` + `nextCursor`.
- A page is applied in one local transaction (all or nothing); the cursor advances only after commit.
- **Scope reset:** if the caller's scope hash changed (assignment ended, class moved, permission removed) or the cursor is older than the feed retention (180 days), the server answers `resetRequired`; the device deletes rows outside the new scope and re-downloads the scope.
- Table groups: `core` (org, people in scope), `attendance` (today ±14 days of sessions), `wallet` (own), `competitions` (packages until close), `content`, `notifications`.

## 6. Authorization revalidation

- At sync the server evaluates the permission **at the recorded time** (from permission history + assignments history) **and now**:
  - allowed then and now → apply;
  - allowed then, revoked now because the account was **suspended/closed or the device revoked** → `rejected author_inactive` (prototype O11) and flagged for review — the event may be re-entered by an authorised person;
  - allowed then, scope changed now for ordinary reasons (class transfer) → apply attendance facts recorded while the assignment was valid; other kinds → `conflict` for the family admin;
  - not allowed then → `rejected permission_denied`.
- The device refuses to admit operations that its signed snapshot does not allow; this is convenience, never trusted by the server.
- Permission snapshot: Ed25519-signed, includes version, expiry (≤ offline limit), permissions with scope and expiry; refreshed on every pull; key rotation via `kid`.

## 7. Conflict resolution summary

Money and permissions: server decides. Attendance facts: merged, first wins, duplicates reported. Append-only notes: merged. Field edits: last-writer-wins only for non-sensitive fields; sensitive → manual. Clock doubt → manual review (D42). Every non-applied operation stays visible with its reason in the Sync Center until the user acknowledges it. Manual decisions: `sync_conflicts` and `offline_review_items` queues for admins (`k-att`).

## 8. Offline session expiry (D78)

| Time since last successful server contact | Behaviour |
|---|---|
| < 24 h | normal |
| ≥ 24 h | banner «البيانات ممكن تكون قديمة — آخر مزامنة …»; everything still works |
| ≥ 7 days | **restricted mode:** sensitive operations blocked on the device — withdrawals requests, cash receipts, assessment awards, member edits, offline competition submissions for new competitions, viewing addresses/guardian phones; attendance recording, follow-ups, viewing own data and the Sync Center remain; **pending operations are kept and sent at the next sync** |
| refresh token expired / account suspended / device revoked (learned at next contact) | sign-in required; pending operations stay encrypted on the device bound to that account; after the same account signs in again on this device they are sent; if the server rejects them (inactive author) they are reported |

The 7-day value and the restricted list are settings (`offlineRestrictDays`), proposed defaults pending PO confirmation.

## 9. Logout, account switching and account isolation

- **Normal logout:** clears tokens and UI state; the account's database file stays encrypted and its key stays wrapped in Keystore/Keychain under the account's alias; pending operations remain and are sent the next time **the same account** signs in on this device. Before logout with pending operations the app shows «فيه N عمليات لسه متبعتتش» with «زامن الأول» (recommended) and «اخرج وسيبها محفوظة».
- **Another account on the same device** gets its own DB file and key; it can never open, see, count or push the first account's operations (different key, server checks `user_id` = token subject and signature).
- **«Remove my data from this device»** (explicit, with warning) deletes the DB file and key after a final sync attempt; unsent operations are listed before confirmation.
- **Shared church devices** (decision M11): same mechanism, each servant signs in; app lock recommended.

## 10. Signed QR verification (offline)

- Member QR payload: `v1.<memberId>.<keyVersion>.<window>.<mac>` where `window = floor(unixTime/30)` and `mac = HMAC-SHA256(memberQrKey, memberId‖window)` truncated to 128 bits; base64url; rotates every 30 s (prototype 30–60 s).
- Servants' devices verify offline with the member QR keys **of members in their scope**, delivered in the `attendance` pull group wrapped by the device DB key. Accepted windows: ±2 (±60 s) around the scan time; beyond → review.
- Replay of the same payload for the same session is detected locally (already recorded) and on the server (unique attendance).
- Key rotation: per member yearly or on suspicion; `member_qr_keys.revoked_at` propagates by pull; old versions accepted only for scans recorded before revocation.
- Screenshots: a screenshot works only inside the ±60 s window; manual entries above the configured threshold are flagged (BR-T1).

## 11. Failure handling

| Failure | Handling |
|---|---|
| Interrupted sync (network drop mid-batch) | per-op results; un-acked ops keep `pending`; next attempt resends; server replays stored results (prototype O7) |
| App killed during local write | SQLite transaction → either both effect and outbox row exist or neither |
| Storage full | warning; block non-essential writes (photos, practice caching); **attendance and follow-ups still accepted** while ≥ 5 MB free; cache eviction first |
| DB corruption / key unavailable (e.g. Keystore reset after OS update) | try backup key alias; if unrecoverable, report via Crashlytics (no PII), inform the user how many operations are affected, re-download scope; unsent operations are lost **only in this case** — documented risk, measured in beta |
| Clock tampering | monotonic time vs wall clock vs server offset; drift > 15 min → review queue |
| Server rejects after app update changed payload schema | op kinds are versioned (`attendance.record@1`); server accepts the previous version for 2 releases |
| Permission revoked while offline | see §6; device learns at next pull and hides screens |
| Device revoked / lost | server rejects its operations; at next contact the app wipes local data (remote wipe flag in auth response) |

## 12. Background synchronization

| Platform | Mechanism | Limits respected |
|---|---|---|
| Foreground (both) | on app open, on connectivity regained, every 2 min while online with pending ops, pull-to-refresh, «زامن دلوقتي» | — |
| Android | WorkManager periodic work (15 min minimum) with `NetworkType.CONNECTED`, expedited one-off work when connectivity returns and the outbox is non-empty | Doze, App Standby buckets, OEM battery managers — best effort; user guidance screen for aggressive OEMs |
| iOS | `BGAppRefreshTask` (short) for pull + push of small batches; `BGProcessingTask` with `requiresNetworkConnectivity` for large outboxes; silent push (content-available) as a hint | iOS decides timing; no guarantee; never rely on it for correctness |

Retry with exponential backoff + jitter: 5 s, 15 s, 1 min, 5 min, 15 min, then 30 min; reset on connectivity change; `retry-after` honoured; 5 failed attempts of one op with a non-transient error → `failed`, visible, manual retry.

## 13. Offline competitions

- Daily competition package: questions and options only, encrypted, expiry = close time. Model answers and explanations are published **after close** through normal pull (D54).
- Practice packs (private, unscored) may contain answers.
- TOKEN Live: see PRODUCTION_ARCHITECTURE §7 (LAN mode keeps the key on the host device only if the host is authorised to grade; rewards only after server review).

## 14. Offline feature matrix (production)

| Function | Member | Servant | Family admin | General admin | Offline mode |
|---|---|---|---|---|---|
| Open app after earlier sign-in, local session check | ✓ | ✓ | ✓ | ✓ | Full (D78 limits) |
| Own QR | ✓ | | | | Full |
| QR / manual attendance | | ✓ | ✓ | ✓ | Pending → applied at sync |
| Search members/servants in scope | | ✓ | ✓ | ✓ | Full (cached) |
| Follow-ups, visits | | ✓ | ✓ | ✓ | Pending |
| Assessment awards | | assessment servant | ✓ | ✓ | Pending |
| Allowed non-sensitive edits | own profile | class | family | church | Pending / conflict rules |
| Wallet view | ✓ | | | | Cached (confirmed + time) |
| Cash withdrawal request | ✓ | | | | Pending; never executed offline |
| Cash receipt for a booking | | collector | ✓ | ✓ | Pending |
| Booking / spending confirmation, approvals | | | ✓ | ✓ | Online |
| Permission / role / structure changes | | | ✓ | ✓ | Online |
| Daily competition | ✓ | | | | Full after pre-load; result after close |
| TOKEN Live | ✓ | host | host | host | Online or local Wi-Fi |
| Reading plan progress, practice | ✓ | | | | Full |
| Notifications already received | ✓ | ✓ | ✓ | ✓ | Cached |
| Sync Center | ✓ | ✓ | ✓ | ✓ | Full |

## 15. Verification plan (production)

Contract fixtures in `contracts/fixtures/sync/` run on both sides: duplicate attendance from two devices; 1,000 ops with repeats; lost ack; interrupted batch; revoked author; suspended account; member moved class; two cash requests; insufficient balance; clock drift; schema version N-1; another account on the same device; logout with pending ops; reboot (device test); storage full (device test); Keystore loss (device test). Real-device runs on at least: one low-end Android (Android 9–10, 2–3 GB RAM), one recent Samsung (One UI battery manager), one Xiaomi/Oppo (aggressive battery), iPhone with iOS 15/16 and a current iPhone — listed in PRODUCTION_READINESS_REPORT §6.

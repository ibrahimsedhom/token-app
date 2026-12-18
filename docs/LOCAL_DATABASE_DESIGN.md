# Local Database Design (Flutter, production design)

> **0.17.0:** consolidated into `docs/production/OFFLINE_SYNC_SPECIFICATION.md` for the selected stack; this file remains valid as rationale, and the 0.17.0 document wins on details.

Status: design — to be confirmed with a technical spike before implementation.

## Choice
- **SQLite via Drift** (typed queries, migrations, streams for reactive UI, isolates for heavy work).
- **Encryption: SQLCipher** (`sqlcipher_flutter_libs` with Drift's `NativeDatabase`), AES-256, key stored in **iOS Keychain** (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`) / **Android Keystore**-backed encrypted preferences.
- Alternatives considered: Isar/ObjectBox (no SQL constraints, weaker migration story), Hive (no relational constraints), plain sqflite (no typed migrations). Drift + SQLCipher matches the relational server model and supports uniqueness constraints locally.

## Durability
- WAL journal mode, `synchronous=FULL` for outbox writes; each user action = one transaction (local effect + outbox row).
- Survives app close, phone restart, battery death (committed transactions), interrupted sync (acks applied per operation), app update (Drift schema migrations, tested from every released version).

## Tables (device)
| Table | Content (scoped) |
|---|---|
| `meta` | device_id, schema_version, user_id, permission_snapshot_hash, last_pull_at, offline_session_expires_at |
| `checkpoints` | table_group, server_checkpoint |
| `members_min` | id, display name, class_id, photo_ref (if consent), qr_key_version — **no** address/phone unless the role needs it |
| `staff_min`, `classes`, `families`, `sessions`, `token_rules` | what the role needs this week |
| `attendance_local` | session_id, member_id, method, at, status(pending/confirmed), op_id — unique(session_id, member_id) |
| `followups_local`, `assessments_local` | own records + pending |
| `wallet_cache` | confirmed_balance, confirmed_at, server_available |
| `pending_tx` | op_id, kind, amount, status, reason |
| `outbox` | see `SYNC_ENGINE_SPECIFICATION.md` |
| `competitions_cache` | pre-loaded individual competitions (questions encrypted; answer keys absent or sealed until close) |
| `audit_local` | local audit lines sent with operations |

## Retention
Cached data expires: attendance lists 14 days, member minimal profiles until scope change, competitions after close. Logout = delete the database file and the key (secure logout).

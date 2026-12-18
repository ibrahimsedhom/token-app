# TOKEN — Flutter Architecture (0.17.0)

> Status: design pending PO approval. No Flutter code exists yet. The 0.16.1 web prototype is the behavioural and visual reference; screens are rebuilt natively, not ported line by line.

## 1. Stack

| Concern | Choice |
|---|---|
| SDK | Flutter stable, Dart 3; Android minSdk 26, iOS 15 |
| State / DI | **Riverpod** (riverpod_generator, `@riverpod` providers; `AsyncNotifier` for screens) |
| Navigation | go_router with typed routes; route table mirrors the 120 prototype routes (minus not-shipped tools); guards from the permission snapshot |
| Local DB | **Drift** + **SQLCipher** (`sqlcipher_flutter_libs`), one DB per (user, church), key in Keystore/Keychain via `flutter_secure_storage` (Keychain `first_unlock_this_device`, Android EncryptedSharedPreferences/Keystore) |
| Networking | dio + generated OpenAPI client (`openapi-generator` dart-dio) from `contracts/openapi`; interceptors for auth refresh, idempotency key, device id, app version, problem-details mapping |
| Realtime | `web_socket_channel` with own reconnect/resume protocol (PRODUCTION_ARCHITECTURE §7); LAN mode: `shelf` + `shelf_web_socket` server on the host device, `network_info_plus` for IP, `mobile_scanner` for the join QR |
| Background | `workmanager` (Android WorkManager / iOS BGTaskScheduler) |
| Push | `firebase_messaging` (data messages), `flutter_local_notifications` for display after authenticated fetch |
| Crash | `firebase_crashlytics` behind a `Telemetry` wrapper that redacts |
| Maps | `google_maps_flutter` + Places Autocomplete (address/location pickers only) |
| QR | `mobile_scanner` (scan), `qr_flutter` (display) |
| Crypto | `cryptography` (Ed25519, HMAC, AES-GCM); keys created in platform keystore through a small platform channel where non-exportable keys are needed |
| Images | `image_picker` + `image_cropper` (square logo, circle avatar, 16:9 cover — prototype crop rules), client-side compression |
| i18n | `flutter_localizations` + ARB (Arabic primary, Egyptian copy from the prototype; English keys for developers) |
| Code push | Shorebird |
| Tests | flutter_test, mocktail, golden_toolkit/alchemist, integration_test + Patrol |

## 2. Layers and folders

```
mobile/lib/
├── app/            bootstrap, flavors (dev/staging/prod), router, theme, l10n
├── core/
│   ├── design_system/   tokens + components (see §4)
│   ├── auth/            session, device binding, permission snapshot, app lock
│   ├── sync/            outbox, push/pull engine, scheduler, conflict UI models
│   ├── db/              Drift database, DAOs, migrations, key management
│   ├── network/         dio client, interceptors, problem-details → AppError
│   ├── telemetry/       redacting Crashlytics wrapper, logs
│   └── utils/           arabic_normalize.dart (same rules as prototype normalizeAr), clock, ids (UUIDv7)
├── data/           generated API client, repositories (online+offline), mappers
└── features/
    ├── platform/ org/ people/ accounts/ authz/
    ├── attendance/ tokens/ wallet/ events/ bookings/ exceptions/
    ├── care/ content/ competitions/ live/ practice/
    ├── notifications/ data_io/ releases/ settings/ audit/ sync_center/
    └── each: presentation/ (screens, widgets), application/ (Riverpod notifiers), domain/ (models, policies)
```

Rules: presentation never talks to dio or Drift directly; repositories expose streams from Drift (single source of truth on device) and trigger sync; every write goes through a repository method that either calls the API (online-only operations) or writes **local effect + outbox row in one Drift transaction** (offline-capable operations).

## 3. Offline-first data flow

```mermaid
sequenceDiagram
  participant UI
  participant Notifier as Riverpod notifier
  participant Repo as Repository
  participant DB as Drift (SQLCipher)
  participant Sync as SyncEngine
  participant API
  UI->>Notifier: recordAttendance(member, session)
  Notifier->>Repo: record(...)
  Repo->>DB: txn { insert attendance(pending), insert outbox(op) }
  DB-->>UI: stream update «حاضر — مستني تأكيد»
  Repo->>Sync: kick()
  Sync->>API: POST /sync/push [ops]
  API-->>Sync: results
  Sync->>DB: txn { apply results, map ids, mark acked / rejected }
  DB-->>UI: «اتأكد» or reason
```

- `SyncEngine` is a single Riverpod-managed service with a mutex (no parallel pushes), backoff, connectivity listener, and the D78 policy (`OfflinePolicy.state`: normal / stale / restricted).
- Pull applies pages in one transaction; scope reset deletes rows outside scope.
- Sync Center screen (`x-sync`) reads outbox and results from Drift.

## 4. Design system (from the prototype)

Tokens and components are ported from `app/src/ds.tsx`, `DESIGN_SYSTEM.md` and the 0.16.1 fixes:

| Prototype | Flutter component | Notes |
|---|---|---|
| GlobalAppHeader (solid, no blur, offline indicator inside) | `TokenAppBar` | respects safe area; offline/stale chip inside the bar (0.16.1 fix: no overlap with status bar) |
| InputActionGroup | `InputWithAction` | button aligned to the field baseline (0.16.1 10 px offset root cause) |
| FormField, LoadingButton/AsyncButton | `TokenField`, `AsyncButton` | sticky action above keyboard |
| SmartSelect + SearchableBottomSheet, AutoSelect | `TokenSelect`, `PersonPicker` (always searchable — D79), `SearchableSheet` (virtualised list, 60 px rows) | Arabic normalisation in search |
| ResponsiveChipGroup | `ChipGroup` (wraps, no overflow) | |
| EmptyState / ErrorState / OfflineState | `StateView` | on every data screen |
| FloatingAction | `TokenFab` with bottom-nav aware inset | |
| Balance split (confirmed / pending / reserved) | `BalanceCard` | wallet shows «آخر رصيد مؤكد» + time |
| Live lobby, projector, split view | `LiveLobby`, `ProjectorView`, `SplitView` | first names / count only (D74) |

Theme: light/dark, RTL, Arabic type (a licensed or open Arabic UI font, e.g. IBM Plex Sans Arabic / Noto Sans Arabic — final choice with the designer), text scale up to 1.3 tested by goldens, 44 pt targets, reduced motion respected, original sounds (D76).

## 5. Security in the app

SQLCipher DB, key in Keystore/Keychain; tokens in secure storage; Ed25519 device key non-exportable; optional biometric app lock; `FLAG_SECURE` for QR/sensitive screens (setting); no PII in logs/Crashlytics; deep links re-authorized; certificate transparency via platform TLS; release obfuscation; no WebView for authenticated content.

## 6. Permissions and navigation

- `PermissionSnapshot` provider (verified signature, expiry) → `can(permission, scope)` used by router guards and widgets.
- Every screen still handles 403 from the server (snapshot may be stale) by showing «الصلاحية دي اتشالت — اعمل مزامنة».
- Simple/advanced permission modes are UI variants over the same override API (D60).

## 7. Platform specifics

| Topic | Android | iOS |
|---|---|---|
| Background sync | WorkManager periodic 15 min + expedited on reconnect; battery-optimisation guidance screen | BGAppRefresh / BGProcessing; silent push hint; no guarantees |
| Push | FCM data message → fetch → local notification | APNs via FCM; Notification Service Extension not needed (no rich content) |
| Camera (QR, photos) | runtime permission with rationale | `NSCameraUsageDescription` Arabic text |
| Local network (LAN live) | Wi-Fi state / hotspot | `NSLocalNetworkUsageDescription` + Bonjour service type declared |
| Backups | `allowBackup=false` | DB excluded from iCloud backup |
| Updates | in-app update (Play Core) + Shorebird | App Store link + Shorebird |

## 8. Testing

Unit (domain, notifiers, sync engine with in-memory Drift), widget + golden (RTL, dark, 320–430 pt, text scale), integration_test/Patrol E2E per role against staging, device farm runs (Firebase Test Lab for Android), manual real-device checklist for iOS (PRODUCTION_READINESS_REPORT §6). The 994 prototype checks are ported per TEST_MIGRATION_MATRIX.

## 9. Build flavors and configuration

`dev`, `staging`, `prod` flavors: separate bundle ids/application ids (`app.token.dev` …), Firebase projects, API base URLs, Maps keys (restricted), Shorebird channels. No secrets compiled into the app beyond public identifiers.

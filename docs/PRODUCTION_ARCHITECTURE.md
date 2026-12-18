# Production Architecture (proposal) — TOKEN 0.11.0

> **Superseded (0.17.0):** replaced by `docs/production/PRODUCTION_ARCHITECTURE.md` with the stack selected by the Product Owner. Kept for history.

Status: **proposal for discussion**. No production code exists. Real Flutter / backend work starts only after the Product Owner explicitly approves the interactive design.

## 1. Shape
- **Mobile app**: Flutter (Android + iOS), Arabic RTL first, light/dark, Shorebird code push for Dart-only patches; store releases for native changes.
- **Backend**: one central API and one central database for the church (one church per deployment). **The framework and database engine are not chosen** — that is an open Product Owner / technical decision. All rules in this prototype's `engine/` folder become server-side domain services; the app only mirrors them.
- **Realtime**: WebSocket channel (or Firebase Realtime/Firestore listeners) for TOKEN Live.
- **Push**: Firebase Cloud Messaging (Android) + APNs via FCM (iOS).
- **Files**: object storage (photos, payment screenshots) with signed URLs and per-role access.
- **Maps**: Google Maps SDK + Places autocomplete; geocoding on the server; location only on explicit request.
- **Messaging**: WhatsApp Business API with approved templates for invitations; manual share stays as a fallback.

## 2. Domain services (mapping from the prototype)
| Prototype module | Production service | Key server rules |
|---|---|---|
| `engine/authz.ts`, `engine/perm.ts`, `store-pa.ts`, `store-roles.ts` | Authorization | one `authorize(actor, permission, resource)` call per request with the real resource (family / class / member / competition); role templates, custom roles with scoped assignments, responsibilities, individual overrides keyed by permission+scope with expiry; Deny > Allow; protected permissions; last-admin guard |
| `store-accounts.ts` | Accounts & recovery | hashed single-use tokens with purpose and server expiry (activation 72 h, reset 30 min proposed); rate limits; session revocation; delegated recovery; privileged-account protection; deletion review without forfeiture (see ACCOUNT_SECURITY.md) |
| `engine/fin.ts` | Financial corrections | one correction service for every source: exact original transaction, idempotent, partial reversal + reconciliation, never negative, never deletes |
| `engine/rules.ts`, `engine/tokrules.ts` | Ledger & rules | append-only ledger; versioned rules; rule id + version on every reward; annual/weekly/monthly caps in one transaction; no transfers; reversals reference the original transaction |
| `engine/org.ts`, `store-org.ts` | Organization | families, classes, assignments, structures, registration and correction workflows |
| `engine/exc.ts` | Eligibility | booking decision snapshot stored with the booking |
| `engine/comp.ts` | Daily quiz | server time windows, attempts, grading, publish, regrade with reversals |
| `engine/live.ts`, `store-live.ts` | TOKEN Live | **server-authoritative clock**: the server owns `t0`, pauses, skips and host advances; clients receive the run record + server time offset and render `project(run, now)`; answers are timestamped on arrival and rejected outside the open window; grading and rewards on the server |
| `engine/plans.ts` | Reading plans | schedules, reminders as scheduled push jobs, Bible weekly cap |
| `engine/map.ts`, addresses | Addresses | encrypted address columns, access log for sensitive reads |
| `engine/smartcomp.ts` | Competition intelligence | question-type grading contracts, quality checks, bank statistics, team scoring; any AI drafting runs server-side behind human review and never publishes |
| `engine/datafix.ts`, `store-ops.ts` | Data migration & accounts | migration from the existing church database (direct DB/API connection, not spreadsheets), validation, duplicates, idempotent re-runs; single-use activation tokens (hashed, 72 h) |
| exports | Reports | server-generated CSV/PDF/XLSX; sensitive exports audited and permission-gated |
| notifications | Notifications | device registry per user, per-category preferences, generic lock-screen text for sensitive categories, deep links re-authorized on open |
| updates | Release service | Shorebird patches per release; minimum supported version endpoint for forced store updates; release permission separate from administration |

## 3. Data & security
- Passwords hashed with a modern adaptive algorithm (choice open); never exported or shown; activation and reset by single-use expiring links.
- Row-level scoping by family/class on every query; audit log for permission changes, financial actions, sensitive exports and address changes.
- Personal data of minors: minimum collection, consent for photos, no public data, retention policy.
- Backups, migrations versioned, environments separated (dev / staging / production).

## 4. Testing
- Port the prototype's acceptance tests to API tests (domain rules) and Flutter integration tests (screens).
- Load test TOKEN Live (e.g. 300 participants on one question) before launch.

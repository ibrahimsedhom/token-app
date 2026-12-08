# TOKEN — Prototype-to-Flutter Migration Requirements (design freeze 0.14.1)

These are **requirements for the future production team**, not an implementation plan. Framework/backend/database selection is still open (R1/R070) and belongs to the Solution Architecture phase after Product Owner approval. Flutter is the expected mobile client (per the original requirements and the Shorebird-style update model); nothing in this document starts Flutter development.

## 1. What the prototype is and is not
- **Is**: the frozen functional reference — every screen, rule, state, permission, wording and edge case in 0.14.1, plus 893 executable acceptance checks describing expected behaviour.
- **Is not**: production code. Browser-local state, simulated accounts/links/WhatsApp/notifications/maps/updates/payments, client-side authorization, demo data. None of it is to be ported as-is.

## 2. Mandatory carry-over (behaviour parity)
| Area | Requirement | Reference |
|---|---|---|
| Screens | All 99 routes reproduced with the same purpose, actions and states (loading, empty, error, offline, no permission) | `docs/SCREEN_INVENTORY.md` |
| Roles and permissions | 107 permissions, role templates, responsibilities, overrides, scope; evaluated **server-side** by one authorization service with the same order (inactive → scope → deny → allow → …) | `docs/PERMISSIONS_MATRIX.md`, `docs/AUTHORIZATION_AUDIT.md`, `app/src/engine/authz.ts` |
| Business rules | Every BR- rule enforced on the server; the client only mirrors for UX | `BUSINESS_RULES.md` |
| Money and tokens | Same defaults, caps, precedence, append-only ledger, reversals, reconciliation, closure settlement | `FINANCIAL_TOKEN_RULES.md`, `app/src/engine/rules.ts`, `ledger.ts` |
| States | Same state values and allowed transitions, enforced server-side | `WORKFLOWS_STATE_TRANSITIONS.md`, `app/src/types.ts` |
| Copy | Egyptian Arabic wording, RTL, labels and error messages as in the prototype (copy changes need PO review) | prototype, `docs/ux/` |
| Settings | Same settings, defaults, validation and audit | `docs/SETTINGS_MATRIX.md` |
| Decisions | D1–D66 as recorded; any deviation needs a new PO decision | `docs/PRODUCT_DECISIONS.md` |

## 3. Replace simulations with real services (all must keep the prototype's rules)
Real authentication and sessions (hashed passwords, single-use expiring links, rate limits); server data store with transactions, migrations and backups; server-side authorization and audit; WhatsApp Business provider with consent checks (D64) before every send and delivery receipts; push notifications (FCM/APNs) with lock-screen privacy and re-authorized deep links; maps/geocoding provider with privacy rules (no tracking); file storage for payment evidence and photos with access control; real-time competition server (synchronized timers, waiting room, host control); code-push / store update service; import/export jobs on the server. Detailed list: `docs/PRODUCTION_BACKLOG.md` (dependency checklist and sections A–D).

## 4. Data migration
- Database-first import from the church's existing records using the data-centre model (mapping, validation, correction, confirmation, audit); external ids kept; shared guardian phones are not duplicates.
- Opening balances posted as `opening` ledger entries; no wallet or attendance reset; legacy `waConsent` flags are **not** consent — consent must be recorded per D64.
- Prototype localStorage data is demo data and is never migrated.
- See `docs/MIGRATION_CONSIDERATIONS.md`.

## 5. Acceptance of the production build
- Re-express the prototype's scripted suites (`test/run_all.py`, 17 suites, 893 checks) as production acceptance tests (API + Flutter integration tests); a production release is accepted only when the equivalent behaviour passes.
- Add what a prototype cannot prove: server-side authorization tests, concurrency/idempotency of ledger writes, security review, load test for TOKEN Live, real-device tests on Android and iOS, accessibility with screen readers.
- Mobile visual checklist: `docs/MOBILE_REVIEW_GUIDE.md` (steps and checklist) on physical devices — **no physical-device test has been performed in the design phase**.

## 6. Constraints that stay in force
Fictional data until production go-live with church approval; no plaintext passwords/secrets anywhere; minors' data protected (addresses, photos with consent, practice details private); no Bible text published before church approval of the source and usage rights; no real children's data in repositories or test fixtures.

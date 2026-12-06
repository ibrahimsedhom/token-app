# Production Integration Backlog — TOKEN 0.12.0

Everything below needs Product Owner approval before work starts. The framework and database engine are **not** selected (decision centre R1 / U6).

| # | Item | Prototype reference | Notes |
|---|---|---|---|
| 1 | Backend service and database (framework and engine to be chosen with the PO) | `docs/PRODUCTION_ARCHITECTURE.md` | Server-side enforcement of every rule in `engine/authz.ts`, `engine/fin.ts`, `engine/tokrules.ts` |
| 2 | Authentication: hashed passwords, sessions, device binding, rate limits | `store-accounts.ts` | Activation (72 h) and reset (30 min) links single-use, server-issued |
| 3 | Authorization middleware: resource context derived from stored records; fail closed | `docs/AUTHORIZATION_AUDIT.md` | Port AU/ES tests as API tests |
| 4 | Ledger: double entry, transactions, idempotency keys per reward source, reconciliation queue | `docs/FINANCIAL_INTEGRITY_REPORT.md` | No silent negative balance |
| 5 | Flutter mobile app (Android + iOS) | all screens; `docs/SCREEN_INVENTORY.md` | RTL, dark theme, large text, safe areas |
| 6 | Shorebird code push with critical-operation deferral and security minimum version | `x-updates`, `k-versions`, UP1–UP13 | Release fields: platform, build, patch, environment, distribution, rollback |
| 7 | Server-authoritative TOKEN Live timing and answer acceptance (WebSocket) | `engine/live.ts` | Real multi-device sync |
| 8 | Push notifications (FCM/APNs) with lock-screen privacy and permission-checked deep links | `x-devices` | |
| 9 | WhatsApp Business messaging for invitations (delivery status) | `k-invites` | wa.me is not delivery proof |
| 10 | Maps provider for addresses and pastoral visits | `x-address`, `k-visit` | No tracking |
| 11 | File storage for payment evidence and photos | booking flow | Virus scan, size limits |
| 12 | Database-first onboarding from the church's existing database (server-side import, preview, audit, retry) | `k-data`, DB1–DB11 | Excel optional, never the operational database |
| 13 | Approved Bible text source with licence, for verse questions | U3 | |
| 14 | AI assistant provider (optional) with a child-data policy; never publishes | `c-analytics` | Needs PO approval |
| 15 | Observability: audit log storage, alerting on refused privileged actions | audit screens | |

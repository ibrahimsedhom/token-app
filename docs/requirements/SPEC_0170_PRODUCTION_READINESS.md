# SPEC 0.17.0 — Final Design Freeze and Production Engineering Readiness (verbatim)

> Received 18 Dec 2026 12:21 (Africa/Cairo) as an attachment from the Product Owner. Archived verbatim below; nothing edited.

---

# TOKEN — 0.17.0
## FINAL DESIGN FREEZE AND PRODUCTION ENGINEERING READINESS

Continue from the existing TOKEN 0.16.1 repository:

https://github.com/ibrahimsedhom/token-app

The project must now transition from interactive prototyping toward real production engineering.

Do not rebuild or redesign the existing prototype unnecessarily.

### 1. Final Product Decisions

Record the following proposed decisions for Product Owner confirmation:

- D67–D72: Preserve multi-church administration, strict tenant isolation, optional organizational levels, scoped competition responsibilities, and audited temporary privileged access.
- D73: Approve unique six-digit active room codes. A room code is not authentication.
- D74: First names only on shared competition screens by default, with a count-only option.
- D75: Participant removal before competition start, with an audited reason.
- D76: Original application sounds enabled by default, respecting individual preferences.
- D77: Offline-First is mandatory.
- D78: Warn after 24 hours without synchronization. Restrict sensitive operations after seven days without losing pending operations.
- D79: All person selectors must support search. Other selectors become searchable above 20 options.

Preserve all previously approved product decisions.

### 2. Selected Production Architecture

Prepare the production architecture using:

- Flutter for Android and iOS.
- Riverpod state management.
- Drift and encrypted SQLite local storage.
- SQLCipher with securely managed device keys.
- NestJS and TypeScript backend.
- PostgreSQL central database.
- Prisma ORM with explicit SQL migrations where required.
- REST API with OpenAPI contracts.
- Server-authoritative WebSocket services.
- Redis only when justified by workload.
- Firebase FCM and APNs.
- Firebase Crashlytics with personal-data redaction.
- Cloudflare R2 private object storage.
- Google Maps Platform.
- WhatsApp Business Cloud API.
- Shorebird Code Push.
- Docker Compose.
- GitHub Actions.

Use a modular monolith initially.

Support multiple churches in a centrally managed platform with strict tenant isolation.

### 3. Offline-First Engineering

Design the complete synchronization architecture.

Include transactional outbox, operation identifiers, idempotency, delta synchronization, conflict resolution, retry policies, encrypted local databases, device binding, authorization revalidation, offline session expiry, signed QR verification, storage failure handling, interrupted synchronization, permission revocation and account isolation.

Pending operations must survive application termination, reboot, interrupted synchronization and normal logout without exposure to another account.

The server remains authoritative for confirmed balances, permissions, rewards, attendance and financial operations.

Scored offline competitions must not distribute model answers or their decryption keys to participant devices.

Background synchronization must respect Android and iOS limitations.

### 4. Complete Database Architecture

Create:

- Complete ERD.
- Entity and table inventory.
- Data dictionary.
- Column types, required fields and validation.
- Primary and foreign keys.
- Unique constraints.
- Indexing strategy.
- Tenant-isolation strategy.
- Audit and history tables.
- Financial ledger design.
- Migration strategy.
- Data retention and account closure policy.
- Database-first import strategy using the existing church database.

Do not require Excel as the primary migration source.

### 5. Complete API Architecture

Create an OpenAPI specification covering every production module and existing screen.

Include authentication, authorization, request validation, pagination, filtering, standard error responses, API versioning, idempotency and security rules.

Map each existing screen to its APIs, permissions, entities, offline behavior and tests.

### 6. Security Architecture

Prepare an OWASP-aligned security model.

Include encryption, secret management, administrative MFA, secure account recovery, scoped access, rate limiting, tenant isolation, audit logs, private file storage, backup encryption, incident response and child-data privacy.

Never place real personal data or credentials in the public prototype repository.

### 7. Infrastructure and Cost Optimization

Prepare two deployment options:

Option A:
Low-cost self-managed VPS, initially targeting an OVHcloud VPS-2 or an equivalent 4-vCPU/8-GB server.

Option B:
Managed PostgreSQL and a separate application server when operational needs justify the additional cost.

Prefer free service tiers where they meet requirements.

Target an initial infrastructure budget of USD 12–20 per month, excluding variable third-party messaging, store fees, domain costs and optional paid services.

Include a usage-based cost model and scaling thresholds.

Do not purchase any service or provision paid infrastructure.

### 8. Real-Time Architecture

Support three separate TOKEN Live modes:

- Online multiplayer.
- Local Wi-Fi multiplayer without Internet.
- Individual offline competition with later synchronization.

Specify host recovery, local room security, reconnect handling, authoritative timing, duplicate prevention and server-reviewed rewards.

### 9. Production Project Structure

Prepare a private production monorepo structure containing:

- mobile/
- backend/
- database/
- contracts/
- infrastructure/
- tests/
- docs/

Preserve the existing public prototype repository and its deployment.

Plan separate development, staging and production environments.

### 10. Consolidation and Testing

Consolidate all existing specifications, extensions, voice requirements, architecture documents and decisions.

Resolve outdated and contradictory documents.

Ensure the final design freeze references the latest 0.16.1 baseline and covers the complete organizational hierarchy and offline architecture.

Preserve all existing 994 regression checks.

Create a mapping for transferring business assertions into production unit, integration, API, Flutter widget, device and end-to-end tests.

Explicitly identify missing requirements and real-device verification gaps.

### 11. Required Deliverables

Create the following production readiness documents:

1. FINAL_PRODUCT_SPECIFICATION.md
2. PRODUCT_DECISIONS_FINAL.md
3. PRODUCTION_ARCHITECTURE.md
4. DATABASE_ERD.md
5. DATABASE_DICTIONARY.md
6. API_CONTRACTS.yaml
7. OFFLINE_SYNC_SPECIFICATION.md
8. SECURITY_ARCHITECTURE.md
9. INFRASTRUCTURE_AND_DEPLOYMENT.md
10. COST_ESTIMATION.md
11. FLUTTER_ARCHITECTURE.md
12. SCREEN_API_PERMISSION_MATRIX.md
13. PRODUCTION_IMPLEMENTATION_ROADMAP.md
14. TEST_MIGRATION_MATRIX.md
15. DATA_MIGRATION_PLAN.md
16. PRODUCTION_READINESS_REPORT.md

### 12. Final Delivery Gate

This task is the engineering preparation phase.

Do not begin feature implementation, deploy production infrastructure, change the existing Pages configuration, or purchase services.

Report all unresolved decisions and actual blockers.

Provide a concrete GO/NO-GO recommendation for starting Phase 1.

Wait for explicit Product Owner authorization before beginning production development.
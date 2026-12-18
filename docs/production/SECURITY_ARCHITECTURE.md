# TOKEN — Security Architecture (production, 0.17.0)

> Status: design pending PO approval. Targets: **OWASP ASVS 4.0.3 Level 2** for the API, **OWASP MASVS v2 (L2 controls for storage, crypto, auth, network, platform, code, resilience where practical)** for the Flutter app, **OWASP API Security Top 10 (2023)** as the review checklist.
> Rule for every repository: **never place real personal data or credentials in the public prototype repository** — and none in the private production repository either (fictional seeds only, secrets in a secret store).

## 1. Assets and threats

| Asset | Main threats | Key controls |
|---|---|---|
| Minors' personal data (names, birth year, guardian phones, addresses, photos, follow-up notes) | cross-tenant leak, over-broad staff access, lost phone, export misuse | RLS + scope checks, field permissions, encryption, audited reads/exports, minimal data |
| Token ledger and balances | double rewards, replay, insider manipulation, offline forgery | append-only ledger, idempotency, server authority, signed device operations, four-eyes for protected actions, nightly reconciliation |
| Accounts | credential stuffing, weak passwords, account takeover via recovery, admin takeover | Argon2id, rate limits, MFA for admins, single-use links, step-up for protected actions |
| Competition integrity | answer-key leak, timing manipulation, bots | keys never on participant devices, server clock, unique answers, eligibility checks |
| Availability on event days | DoS, deployment failure | rate limits, Cloudflare in front (free plan), rollback, offline-first |

## 2. OWASP API Top 10 (2023) mapping

| Risk | Control in TOKEN |
|---|---|
| API1 Broken object level authorization | every repository query runs under RLS (`church_id`) **and** a resource-scope check (`authorize(actor, perm, resource)`); ids are UUIDv7 (not enumerable, but never relied upon); tenant-isolation test suite calls every endpoint with foreign ids |
| API2 Broken authentication | Argon2id (m=64 MiB, t=3, p=1), lockout/backoff, MFA for admins, refresh rotation with reuse detection, device binding |
| API3 Broken object property level authorization | response DTOs per permission (field allow-lists: `members.address`, `export.sensitive`, sensitive exception reasons); writes accept only whitelisted fields |
| API4 Unrestricted resource consumption | rate limits (§7), page size ≤ 200, upload ≤ 10 MB, batch ≤ 200 ops, request body ≤ 1 MB (sync 2 MB), query timeouts (statement_timeout 5 s) |
| API5 Broken function level authorization | `x-permission` on every operation enforced by a guard; protected permissions + step-up MFA; Super Admin endpoints separate |
| API6 Unrestricted access to sensitive business flows | withdrawals once per quarter, booking holds, invite and forgot-password throttles, live join throttles, WhatsApp sends behind consent and daily caps |
| API7 SSRF | no user-supplied URLs fetched by the server; Maps links parsed client-side; webhooks only inbound |
| API8 Security misconfiguration | hardened Compose (non-root containers, read-only FS, no exposed DB port), security headers, CORS closed (mobile only), automated config checks in CI |
| API9 Improper inventory management | OpenAPI is the inventory; undocumented routes fail CI; versioned `/v1`; staging and prod separated |
| API10 Unsafe consumption of APIs | WhatsApp/FCM responses validated; webhook signatures (`X-Hub-Signature-256`) verified; timeouts and circuit breakers |

## 3. Tenant isolation (D68)

1. `church_id NOT NULL` on every tenant table; composite FKs `(church_id, x_id)`.
2. PostgreSQL **RLS** enabled and **forced** on tenant tables: `USING (church_id = current_setting('token.church_id')::uuid)`; the application DB role is not the owner and has no `BYPASSRLS`.
3. The API sets `token.church_id` per transaction from the validated path + membership (never from a client header alone).
4. Platform operations use a separate DB role limited to platform tables; privileged access to tenant data (D67) uses `privileged_access_grants` and is logged in both the platform and the church audit.
5. Caches, file keys (`r2://token-prod/<churchId>/…`), search indexes, exports and push topics are partitioned by church.
6. CI blocking suite: for every operation, call with (a) a valid user of church A against church B's path → 403, (b) church A path with church B ids → 404; RLS on with application bugs simulated (guard disabled in a test build) → still no rows.

## 4. Identity, MFA and recovery

| Topic | Design |
|---|---|
| Passwords | min 10 chars, checked against a breached-password list (k-anonymity offline list), no composition rules; never shown, sent, logged or exported (BR-C1) |
| Activation / reset | single-use, purpose-bound tokens (32 bytes random, only SHA-256 stored), activation 72 h, reset 30 min (D24/D25), reissue revokes previous, reset revokes all sessions (D26) |
| Forgot password | identical response, ≤ 3/hour per account and per IP; privileged accounts → notify the General Admin instead of self-service (D27) |
| Administrator MFA | mandatory for Super Admin, General Admin, Service/Family Admins, finance delegates, release managers: TOTP (RFC 6238) or passkey (WebAuthn); 10 single-use recovery codes (hashed); step-up (re-MFA within 5 min) for `x-step-up-mfa` operations |
| General Admin recovery (U5 / D45) | another General Admin or a designated backup administrator issues a recovery link; every use notifies the other General Admins; documented offline written procedure with two-person verification; never via an unverified phone number |
| Member recovery | servants request, admins issue (D28); link delivered to the guardian when present (D66) |
| Sessions | access JWT 10 min (EdDSA, `kid` rotation), refresh opaque, rotation + reuse detection, bound to device id; max devices per user (setting); suspension/church suspension revoke immediately |
| Device binding | Ed25519 key pair generated in Keystore/Keychain at registration; public key on server; signs sync operations; optional Play Integrity / App Attest from Phase 5 |

## 5. Encryption and key management

| Layer | Control |
|---|---|
| In transit | TLS 1.2+/1.3 (Caddy, automatic certificates), HSTS; certificate pinning **not** used in Phase 1 (operational risk); WebSocket over TLS |
| At rest — server | disk encryption of the VPS volume where the provider supports it; PostgreSQL column-level **envelope encryption** for ENC columns: data key per church (AES-256-GCM), wrapped by a master key held outside the DB (environment secret / file mounted from the secret store); blind index (HMAC-SHA256) for phone lookup |
| At rest — device | SQLCipher DB key wrapped in Keystore/Keychain (OFFLINE_SYNC §2) |
| Backups | `pg_dump`/WAL encrypted client-side with **age** (X25519) before upload to a separate R2 bucket with its own credentials; private key offline with two named custodians |
| Files | R2 private buckets (SSE by Cloudflare) + no public access; signed URLs ≤ 5 min |
| Keys rotation | JWT signing keys quarterly; permission-snapshot keys quarterly; church data keys on demand (re-wrap); R2/WhatsApp/FCM credentials yearly or on incident |

## 6. Secret management

- No secrets in Git (public or private): gitleaks in pre-commit and CI; GitHub secret scanning + push protection on.
- CI secrets in GitHub Environments (`staging`, `production` with required reviewer).
- Runtime secrets on the VPS: `sops`-encrypted env files (age keys held by two administrators) decrypted at deploy into tmpfs; or Docker secrets. Option B: provider secret store.
- Mobile app contains only public identifiers (Firebase config, restricted Maps keys); Maps keys restricted to package name + SHA-1 / bundle id and to required APIs.
- WhatsApp system-user token, R2 keys, FCM service account: least-privilege, per environment.

## 7. Rate limiting and abuse controls

| Endpoint | Limit (proposal) |
|---|---|
| `/auth/login` | 5/min per username, 20/min per IP; exponential backoff; lock 15 min after 10 failures |
| `/auth/forgot` | 3/hour per account and per IP |
| `/live/join` | 10/min per user; 6-digit codes rotate; wrong-code attempts 20/min per IP |
| `/sync/push` | 30/min per device, ≤ 200 ops per batch |
| writes in general | 120/min per user |
| exports | 10/hour per user; large exports queued |
| WhatsApp sends | per-church daily cap (setting) + Meta tier limits |

Implemented in-process (Phase 1, single instance); moves to Redis when more than one API instance runs (E8). Cloudflare (free plan) in front of the API for basic DDoS protection — optional, proxied DNS.

## 8. Audit logging

- `audit_log` append-only (trigger blocks UPDATE/DELETE), hash chain per church, nightly verification; actor, action, entity, before/after (PII minimised — ids and changed field names; values only for non-sensitive fields), reason, device, IP.
- Always audited: permission/role changes, protected actions, financial actions, exports, address/guardian-phone reads, privileged access, account administration, imports, settings changes, results publication/regrade, consent changes, release changes.
- `security_events`: login failures, MFA changes, refresh reuse, revoked devices, rate-limit hits, signature failures.
- Retention 7 years (proposal, PO to confirm — M8). Audit viewers need `audit.view` in scope.

## 9. Child-data privacy

- Data minimisation: birth year (not full date) unless a requirement needs more; guardian contact preferred for minors (D66); no location tracking, no background location, no map of homes (BR-P3).
- Photos only with recorded consent; removable at any time; deleted from R2 within 30 days of withdrawal.
- Practice details private to the member (D63); no permanent rankings, no classification.
- WhatsApp only with recorded opt-in per recipient and category (D64); decliners keep full access.
- Push previews hide personal details (D20).
- Crashlytics/analytics: no PII, no free text, hashed user id; no advertising SDKs; no third-party analytics in Phase 1.
- Legal: Egypt Personal Data Protection Law (Law No. 151 of 2020) and its executive regulations must be reviewed by a lawyer before real data (M4/U8); app-store child-privacy declarations (Google Play Families policy if targeting children; Apple Kids category **not** used — the app serves a church community, guardians and staff).
- Account closure: access closed, obligations settled (D58), then pseudonymisation per the retention table (DATABASE_DICTIONARY); ledger and audit kept.

## 10. Private file storage

R2 buckets per environment (`token-<env>-files`, `token-<env>-backups`), no public access, CORS limited, object keys `<churchId>/<purpose>/<uuid>`; presigned PUT with content-length and content-type conditions; server-side validation (magic bytes, size, dimensions), EXIF stripped, images re-encoded; malware scan for non-image uploads (ClamAV container) before an import file is read; signed GET only after an authorization check; lifecycle rules for temporary uploads (24 h).

## 11. Mobile application hardening

Release builds obfuscated (`--obfuscate --split-debug-info`), no debug flags, `android:allowBackup=false`, no cleartext traffic, `FLAG_SECURE` on screens with QR secrets and sensitive data (optional setting), screenshot warning on iOS for those screens, jailbreak/root detection **advisory only** (warning + audit, no lock-out), secure deep-link handling (every deep link re-authorized — BR-N1), WebView not used for authenticated content.

## 12. Secure SDLC

Threat-model review per module (STRIDE, 30 min) before implementation; PR checklist (authz, tenant, idempotency, audit, PII in logs); dependency scanning (Dependabot, `npm audit`, `flutter pub outdated`), container scan (Trivy), SAST (CodeQL for TypeScript), DAST light (OWASP ZAP baseline against staging weekly); external penetration test before the first real-data launch (budget item, not purchased).

## 13. Backup and disaster recovery

Daily encrypted full backup + continuous WAL archiving (target RPO 15 min, minimum RPO 24 h); 30 daily, 12 monthly copies; monthly restore drill into staging with an integrity check (ledger recomputation, audit chain); RTO ≤ 4 h with the runbook in `infrastructure/runbooks/restore.md`.

## 14. Incident response

| Step | Action |
|---|---|
| Detect | alerts (error rate, auth anomalies, reconciliation mismatch, audit-chain break, unusual exports) |
| Triage (≤ 1 h) | severity S1–S4; incident lead + second person; start an incident log |
| Contain | revoke sessions/devices/keys, suspend accounts or a church (D71), disable features by flag, block IPs at Cloudflare |
| Eradicate & recover | patch (Shorebird for Dart, server deploy), restore from backup if needed, verify ledger and audit chain |
| Notify | PO and church leadership immediately for S1/S2; affected guardians and the data-protection authority **as required by Egyptian law** (lawyer to define the timeline — M4) |
| Learn | blameless postmortem within 5 days; action items tracked |

## 15. Security acceptance gates

Phase 1 cannot go to real data until: tenant-isolation suite green, ASVS L2 checklist reviewed for implemented modules, MFA enforced for admins, backups restored successfully once, secrets scan clean, lawyer review done (M4), penetration test findings ≥ High fixed.

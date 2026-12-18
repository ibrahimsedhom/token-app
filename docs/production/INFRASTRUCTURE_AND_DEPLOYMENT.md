# TOKEN — Infrastructure and Deployment (0.17.0)

> Status: plan only. **No service has been purchased and no infrastructure has been provisioned.** The existing GitHub Pages deployment of the prototype is unchanged and stays independent of production.

## 1. Option A — low-cost self-managed VPS (recommended start)

One VPS in the class of **OVHcloud VPS-2** (4 vCores, 8 GB RAM, 75 GB NVMe, daily backup included in the 2027 range — see COST_ESTIMATION for prices and sources) or an equivalent 4 vCPU / 8 GB server, in an EU region close to Egypt (e.g. Frankfurt/Gravelines/Warsaw) for latency and data-protection clarity.

```mermaid
flowchart TB
  subgraph VPS["VPS — Docker Compose (prod)"]
    C[caddy :443\nTLS, HSTS, rate limit]
    A1[api #1 NestJS]
    A2[api #2 — during deploy only]
    W[worker]
    P[(postgres 16\nlocal volume)]
    B[backup agent\nwal-g / pg_dump + age]
    M[monitoring\nnode-exporter, prometheus, grafana-lite]
    V[clamav — on demand]
  end
  Internet --> CF[Cloudflare DNS (+ optional proxy, free)] --> C
  C --> A1 & A2
  A1 & A2 & W --> P
  B --> R2B[(R2 backups bucket\nencrypted)]
  A1 --> R2F[(R2 files bucket)]
```

| Service | Image | Resources (limits) | Notes |
|---|---|---|---|
| caddy | `caddy:2` | 0.25 CPU / 128 MB | automatic TLS, HTTP/2 + WebSocket, health-based upstream switching |
| api | private image from GHCR | 1.5 CPU / 2 GB | non-root, read-only FS, `NODE_OPTIONS=--max-old-space-size=1536` |
| worker | same image, `node dist/worker.js` | 0.5 CPU / 768 MB | jobs, push, WhatsApp, exports |
| postgres | `postgres:16` | 1.5 CPU / 3 GB | `shared_buffers=1GB`, `effective_cache_size=2.5GB`, `max_connections=60`, `statement_timeout=5s` for the app role, WAL archiving on; port **not** published |
| backup | wal-g (or pgBackRest) + `age` | 0.25 CPU / 256 MB | continuous WAL + nightly base backup to R2 |
| monitoring | prometheus + grafana (or Grafana Cloud free) + node/postgres exporters | 0.5 CPU / 512 MB | alerts by email / Telegram |
| clamav | `clamav/clamav` | started for import files only | |

Host hardening: Ubuntu LTS minimal, SSH keys only (no root, no password), `ufw` (22 from admin IPs, 80/443), fail2ban, unattended security upgrades, auditd, Docker rootless or userns-remap, time sync (chrony — the live mode needs a correct server clock).

## 2. Option B — managed PostgreSQL + separate application server

Use when **any** of these becomes true: the team cannot cover database operations (patching, backups, restore drills); RPO must be < 5 min with point-in-time restore guaranteed by a provider; DB > 40 GB or sustained CPU > 70 % on Option A; more than one API instance is needed; a church/diocese requires a provider-managed database.

- App server: same Compose (caddy, api, worker) on a 2–4 vCPU VPS.
- Database: managed PostgreSQL 16 (e.g. DigitalOcean Managed PostgreSQL, OVHcloud Public Cloud Databases, Neon/Supabase paid tiers) in the same region, private networking or TLS + IP allow-list, PITR enabled. RLS works the same (application role without BYPASSRLS).
- Optional Redis (managed or container) only when E8 triggers.
- Migration A → B: logical dump/restore during a maintenance window (or logical replication), verified by row counts, ledger recomputation and audit-chain check.

## 3. Environments

| | dev | staging | production |
|---|---|---|---|
| Where | developer laptop (Docker Compose) | separate Compose project on the same VPS (cheapest) **or** a second small VPS | Option A / B |
| Database | local, fictional seed | separate database + role, fictional seed and anonymised import rehearsals | real data |
| R2 | local MinIO | `token-staging-*` buckets | `token-prod-*` buckets |
| Firebase | `token-dev` project | `token-staging` | `token-prod` |
| WhatsApp | none (log only) | Meta test number | verified business number |
| Mobile builds | debug | TestFlight internal + Play internal testing, flavor `staging` | stores, flavor `prod` |
| Secrets | `.env.local` (never committed) | GitHub Environment `staging` + sops | GitHub Environment `production` (required reviewer) + sops |

If staging shares the production VPS: separate Docker network, separate Postgres **cluster** container (not only a database), separate secrets, resource limits so staging can never starve production; staging stopped on event days if needed.

## 4. CI/CD (GitHub Actions, private repo)

| Workflow | Trigger | Steps |
|---|---|---|
| `backend.yml` | push/PR touching backend/database/contracts | install → lint (boundaries) → unit → e2e with Testcontainers PostgreSQL → tenant-isolation suite → OpenAPI response validation → build image → Trivy scan → push to GHCR (main only) |
| `contracts.yml` | PR touching contracts | OpenAPI lint (Spectral) → breaking-change diff (oasdiff) vs main → regenerate Dart client and fail on drift |
| `mobile.yml` | push/PR touching mobile | `flutter analyze` → unit + widget + golden tests (Linux runner) → Android build (Linux); iOS build only on tags (macOS runner minutes are expensive — see COST_ESTIMATION §4) |
| `deploy-staging.yml` | merge to main | pull image on VPS over SSH (deploy key restricted to a `deploy` user) → `prisma migrate deploy` + SQL migrations → health check → smoke E2E |
| `deploy-prod.yml` | manual, tag `v*` | required reviewer → pre-deploy encrypted backup → migrations (expand-only) → start api #2 → health → switch Caddy → stop api #1 → post-deploy checks; automatic rollback to previous image if health fails |
| `release-mobile.yml` | manual | build → upload to TestFlight / Play internal (fastlane) → promote by hand; Shorebird patch for Dart-only fixes with staged rollout |
| `security.yml` | weekly | dependency audit, CodeQL, gitleaks full history, ZAP baseline against staging |

Database migrations follow **expand → migrate → contract**: additive change deployed first, backfill job, code switched, removal in a later release; never a destructive migration in the same release as the code that stops using a column. Every migration runs against a restored copy of production-like (anonymised) data in staging first.

## 5. Mobile release management

- Store builds for native changes, new permissions, SDK upgrades; Shorebird patches for Dart-only fixes (never to bypass store review rules on features).
- Staged rollout: Play 10 % → 50 % → 100 %; App Store phased release; Shorebird patch channels `staging` → `stable` with percentage rollout.
- Minimum supported version and security minimum from `GET /app/config`; the update never interrupts critical work (D21/D50).
- Signing keys: Play App Signing; upload key and Apple certificates in the secret store with two custodians.

## 6. Operations runbooks (to write in Phase 0/1)

deploy · rollback · restore from backup · rotate secrets · revoke a device / suspend a church · WhatsApp template rejected · FCM/APNs credential renewal · disk full · certificate issue · event-day checklist (live mode, LAN mode fallback) · incident response (SECURITY_ARCHITECTURE §14).

## 7. Monitoring and alerts

| Signal | Alert |
|---|---|
| API 5xx rate > 1 % for 5 min, p95 > 500 ms for 10 min | page |
| CPU > 80 % 15 min, RAM > 85 %, disk > 80 % | warn |
| Backup missing > 26 h, WAL archive lag > 15 min | page |
| Nightly ledger reconciliation mismatch, audit-chain break | page (S1) |
| Sync rejection rate > 5 % in an hour | warn |
| WhatsApp failure rate > 10 % | warn |
| Certificate expiry < 14 days | warn |

External uptime probe (free tier) on `/health` and the WebSocket endpoint.

## 8. What is explicitly not done in 0.17.0

No VPS ordered, no domain registered, no Cloudflare/Firebase/Google Cloud/Meta/Shorebird/Apple/Google Play account created or configured, no secrets generated, no production repository created, no change to the prototype repository's Pages configuration or workflows.

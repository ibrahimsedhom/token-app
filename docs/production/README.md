# TOKEN — Production Engineering Readiness (0.17.0)

Engineering preparation package requested by the Product Owner on 18 Dec 2026 (`../requirements/SPEC_0170_PRODUCTION_READINESS.md`, verbatim). Baseline: prototype 0.16.1 (commit `73274d3`). **Status: awaiting Product Owner approval — production development has not started.**

| # | Document | Content |
|---|---|---|
| 1 | [FINAL_PRODUCT_SPECIFICATION.md](FINAL_PRODUCT_SPECIFICATION.md) | consolidated product freeze, full org hierarchy, modules, rules, NFRs, contradictions resolved, missing requirements |
| 2 | [PRODUCT_DECISIONS_FINAL.md](PRODUCT_DECISIONS_FINAL.md) | D1–D79 register, D67–D79 pending confirmation, stack E1–E17, open items U1–U12 |
| 3 | [PRODUCTION_ARCHITECTURE.md](PRODUCTION_ARCHITECTURE.md) | modular monolith, modules, request lifecycle, TOKEN Live modes, monorepo, environments |
| 4 | [DATABASE_ERD.md](DATABASE_ERD.md) | 91 tables, ERDs per domain (generated) |
| 5 | [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md) | 1,174 columns, constraints, flags, retention (generated) |
| 6 | [API_CONTRACTS.yaml](API_CONTRACTS.yaml) | OpenAPI 3.1, 242 operations (generated, validated) |
| 7 | [OFFLINE_SYNC_SPECIFICATION.md](OFFLINE_SYNC_SPECIFICATION.md) | outbox, sync protocol, revalidation, D78, account isolation, signed QR |
| 8 | [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md) | OWASP-aligned model, tenancy, MFA, encryption, secrets, audit, child privacy, incident response |
| 9 | [INFRASTRUCTURE_AND_DEPLOYMENT.md](INFRASTRUCTURE_AND_DEPLOYMENT.md) | Option A / B, environments, CI/CD, monitoring |
| 10 | [COST_ESTIMATION.md](COST_ESTIMATION.md) | monthly costs with sources, usage model, scaling thresholds |
| 11 | [FLUTTER_ARCHITECTURE.md](FLUTTER_ARCHITECTURE.md) | app layers, Riverpod, Drift+SQLCipher, design-system mapping |
| 12 | [SCREEN_API_PERMISSION_MATRIX.md](SCREEN_API_PERMISSION_MATRIX.md) | 120 routes → APIs, permissions, tables, offline behaviour, tests (generated) |
| 13 | [PRODUCTION_IMPLEMENTATION_ROADMAP.md](PRODUCTION_IMPLEMENTATION_ROADMAP.md) | phases 0–6 and Phase 1 detail |
| 14 | [TEST_MIGRATION_MATRIX.md](TEST_MIGRATION_MATRIX.md) | 994 checks → production test layers (generated) |
| 15 | [DATA_MIGRATION_PLAN.md](DATA_MIGRATION_PLAN.md) | database-first import |
| 16 | [PRODUCTION_READINESS_REPORT.md](PRODUCTION_READINESS_REPORT.md) | status, unresolved decisions, blockers, real-device gaps, GO/NO-GO |

Regenerate the generated files (requires Python 3 + PyYAML; the test matrix also needs the local 0.16.1 logs from `python3 test/run_all.py`):

```
python3 tools/production/gen_db.py
python3 tools/production/gen_api.py
python3 tools/production/gen_matrices.py
```

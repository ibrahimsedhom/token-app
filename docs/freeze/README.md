# TOKEN — Design Freeze Package 0.14.1

**Status: functional design frozen at 0.14.1 (8 December 2026).** No new features, no redesign. Build: `index.html` SHA-256 `0c6f6c265f20cc10cd6abc7cd96451255a078b5ee4e5d9708fa9843ce9656fa1` (commit `93d0abb`), 99 routes, 107 permissions, 17 suites / 893 scripted checks, 0 failures locally. Final approval belongs to the Product Owner; this package does not declare it. Next phase: Solution Architecture, only after explicit PO approval.

## Contents
| # | Required item | Document |
|---|---|---|
| 1 | Complete product specification | [PRODUCT_SPECIFICATION.md](PRODUCT_SPECIFICATION.md) (supersedes `../TOKEN_MASTER_SPEC.md`) |
| 2 | Complete business rules | [BUSINESS_RULES.md](BUSINESS_RULES.md) |
| 3 | Complete screen inventory | [../SCREEN_INVENTORY.md](../SCREEN_INVENTORY.md) (99 routes, generated from the code) |
| 4 | Role and permission matrix | [../PERMISSIONS_MATRIX.md](../PERMISSIONS_MATRIX.md) (107 permissions, generated) · [../AUTHORIZATION_AUDIT.md](../AUTHORIZATION_AUDIT.md) · [../CRUD_MATRIX.md](../CRUD_MATRIX.md) |
| 5 | Financial and Token rules | [FINANCIAL_TOKEN_RULES.md](FINANCIAL_TOKEN_RULES.md) · [../FINANCIAL_INTEGRITY_REPORT.md](../FINANCIAL_INTEGRITY_REPORT.md) |
| 6 | Workflows and state transitions | [WORKFLOWS_STATE_TRANSITIONS.md](WORKFLOWS_STATE_TRANSITIONS.md) |
| 7 | Approved product decisions | [../PRODUCT_DECISIONS.md](../PRODUCT_DECISIONS.md) (D1–D66) |
| 8 | Acceptance tests | [../ACCEPTANCE_60_MATRIX.md](../ACCEPTANCE_60_MATRIX.md) · [../TEST_REPORT.md](../TEST_REPORT.md) · `../../test/` (run `python3 test/run_all.py`) · logs `../../test/logs-0.14.1/` |
| 9 | Production integration backlog | [../PRODUCTION_BACKLOG.md](../PRODUCTION_BACKLOG.md) · [../PRODUCTION_ARCHITECTURE.md](../PRODUCTION_ARCHITECTURE.md) |
| 10 | Mobile visual review checklist | [../MOBILE_REVIEW_GUIDE.md](../MOBILE_REVIEW_GUIDE.md) |
| 11 | Remaining conditional approvals | below |
| 12 | Prototype-to-Flutter migration requirements | [FLUTTER_MIGRATION_REQUIREMENTS.md](FLUTTER_MIGRATION_REQUIREMENTS.md) · [../MIGRATION_CONSIDERATIONS.md](../MIGRATION_CONSIDERATIONS.md) |
| — | Requirement traceability | [../requirements/MASTER_REQUIREMENTS_INDEX.md](../requirements/MASTER_REQUIREMENTS_INDEX.md) · [../DESIGN_READINESS_REPORT.md](../DESIGN_READINESS_REPORT.md) · [../SETTINGS_MATRIX.md](../SETTINGS_MATRIX.md) · [../KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md) |

## Remaining conditional approvals and open items
| Item | Owner | State | Effect on the frozen design |
|---|---|---|---|
| Bible text source (Van Dyke) and usage rights (U3, R056) | Church | **Conditional** | Verse questions stay drafts and never reach competitions or practice (D62); no Bible text is shipped |
| §245–250 text (R095) | Product Owner | **Open — document not supplied** | `TOKEN_EXTENSION_245_250.md` was referenced in the freeze request but was not attached to the session; §245–250 could not be archived or verified, so R095 is not closed |
| Backend framework and database (R1, R070) | Product Owner / Solution Architecture | Open by design | Not selected in the design phase |
| Final visual approval on physical devices | Product Owner | Pending | No physical-device test was performed; use the mobile review guide |
| Payout method for a settled closure balance | Church | Policy | Balance is retained; never automatic (D58) |

## Deployment evidence (0.14.1)
- GitHub Pages workflow run 48057022169 at `93d0abb`: success; deployment 8377799858.
- Repository `index.html` blob identical to the tested build (same SHA-256 as above). The Pages URL content itself could not be fetched from the build environment, so the hash is verified at the repository/artifact level, not by downloading the live page.
- Validation (CI) workflow: see `../TEST_REPORT.md` and the final report for the run result.

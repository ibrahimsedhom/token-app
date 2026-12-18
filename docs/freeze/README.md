# TOKEN — Design Freeze Package 0.14.1

> **Superseded for production (0.17.0, 18 Dec 2026):** the consolidated engineering freeze is `docs/production/FINAL_PRODUCT_SPECIFICATION.md` (baseline 0.16.1: 120 routes, 110 permissions, D1–D79, multi-church with tenant isolation). This file is kept as history; where it disagrees (e.g. «one church per deployment», 107 permissions, 99 routes), the 0.17.0 documents win.

> **Reopened:** the Product Owner requested 0.15.0 (Super Admin & organization management) on 9 December 2026; this package describes the 0.14.1 baseline. 0.15.0 changes are in `docs/requirements/COMPLIANCE_0150.md`.

**Status: functional design frozen at 0.14.1 (8 December 2026).** No new features, no redesign. Frozen build: `index.html` SHA-256 `d12786383997a686fc98f8c146f6cfacb9fd5eef133e03beda79d10d39e6527e` (0.14.1 with the freeze defect correction below), 99 routes, 107 permissions, 17 suites / 893 scripted checks, 0 failures locally. Final approval belongs to the Product Owner; this package does not declare it. Next phase: Solution Architecture, only after explicit PO approval.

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

## Freeze defect correction (no functional change)
GitHub CI on the docs-only freeze commit failed three overflow checks (accept_v12 UX1/UX4, accept_v13 MX1) that passed locally. Cause: 0.14.1 lengthened the decision-status label to «اعتمده صاحب المنتج لمرحلة التصميم (0.14 / 0.14.1)»; the badge does not wrap, and with the CI runner's fallback Arabic font (DejaVu Sans; the Alexandria font is installed only locally) the text overflowed the decision centre at 320 px (scroll width 358 px). Fix: the label is now «اعتمده صاحب المنتج لمرحلة التصميم» (shorter than 0.14.0's). Verified by reproducing the CI font locally (fontconfig without Alexandria/Inter): accept_v12 104/104 and accept_v13 60/60 pass. The version stays 0.14.1 because no behaviour, rule or screen changed; the previous 0.14.1 build hash was `0c6f6c265f20cc10cd6abc7cd96451255a078b5ee4e5d9708fa9843ce9656fa1`.

## Delivery as a PWA (packaging only, no functional change)
The published prototype is installable as a Progressive Web App: `manifest.webmanifest` (Arabic, RTL, standalone, burgundy theme, icons from the approved logo incl. maskable), `sw.js` (app shell cached for offline use, network-first for the page so new builds arrive), Apple home-screen tags. Registration runs only over https/localhost in a top-level window, so file:// test runs and the embedded artifact are unaffected. Verified locally: manifest parsed with no errors, service worker controls the page, the app opens offline; Chrome reports no installability error other than the test browser being incognito.

## Deployment evidence
- Final local regression on the frozen build: 17 suites, 893 checks, 0 failures (`../../test/logs-0.14.1-freeze/`).
- CI and Pages results for the freeze commit are reported in the final freeze report; the Pages URL content cannot be fetched from the build environment, so the published hash is verified at repository/artifact level (CI step «Tested build equals published build» rebuilds from source and compares with `index.html`).

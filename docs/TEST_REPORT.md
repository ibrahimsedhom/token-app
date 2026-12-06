# Test Report — TOKEN 0.12.0 (Preview 12)

Executed on 6 December 2026 against the release build `app/dist/index.html`.

- SHA-256 of the tested build: `774453ef470f8351bda8fe3f99755f36a8766b89d09df49d7476e19f67008446`
- SHA-256 of the published `index.html` (GitHub Pages and the artifact): `774453ef470f8351bda8fe3f99755f36a8766b89d09df49d7476e19f67008446` — **identical**
- The CI workflow `.github/workflows/validate.yml` rebuilds from source on GitHub and fails if the rebuilt file differs from `index.html`.

Every number below comes from a run that executed (`test/out/*.log`). Nothing is reported as passed without being run.

## Results (final regression on the release build)
| Suite | Category | Checks | Result |
|---|---|---|---|
| `smoke.py` | Smoke: every role signs in, main screens render, no page errors | all screens | **No errors** |
| `routes.py` | Route sweep: every route for every role, access refusals | all 95 routes | **No errors** |
| `flows.py` | End-to-end user flows | 30 | **30 passed, 0 failed** |
| `edge.py` | Edge cases and validation | 39 | **39 passed, 0 failed** |
| `images.py` | Images, branding, uploads | 46 | **46 passed, 0 failed** |
| `accept.py` | 0.5–0.6 acceptance incl. migration from the 0.5.0 build | 65 | **65 passed, 0 failed** |
| `accept_comp.py` | Daily competition | 55 | **55 passed, 0 failed** |
| `accept_exc.py` | Member exceptions and booking eligibility | 57 | **57 passed, 0 failed** |
| `accept_org.py` | Structures, registration, attendance correction | 57 | **57 passed, 0 failed** |
| `accept_pa.py` | Individual permissions, sessions, versioned rules, settlement, voluntary tokens | 45 | **45 passed, 0 failed** |
| `accept_live.py` | Competition centre and TOKEN Live | 46 | **46 passed, 0 failed** |
| `accept_cd.py` | Plans, care review, addresses, data centre, accounts, exports, notifications, updates | 54 | **54 passed, 0 failed** |
| `accept_v11.py` | 0.11 audit fixes and enhancements | 119 | **119 passed, 0 failed** |
| `accept_v12.py` | **New**: 0.12 — AU 12, ES 12, GR 4, CL 4, RP 6, QT 12, TM 5, AN 5, UP 13, DB 11, DC 4, PX 5, UX 10, X 1 | 104 | **104 passed, 0 failed** |
| **Total scripted checks** | | **717** + smoke + route sweep | **0 failures** |

Baseline reproduced: the 13 suites of 0.11.0 (613 checks) still run and pass on the 0.12.0 build; the previous suites now total 613 checks and `accept_v12` adds 104 (one 0.11 check, accept_v11 PR7, was made stricter; none were removed).

## Coverage of the §219 list — each area by its own test
- Authorization scenarios: AU1–AU12 (one per scenario); escalation paths: ES1–ES12.
- Update protection: UP1 daily competition, UP2 hosting live, UP3 participating live, UP4 scanning, UP5 offline queue, UP6 payment evidence, UP7 booking, UP8 unsaved profile, UP9 unsaved competition draft, UP10 safe update after completion; UP11 security minimum version; UP12 optional postponement; UP13 release fields. The old indirect mapping (accept_cd D35 standing in for the live competition) is replaced by UP1–UP3 in `ACCEPTANCE_60_MATRIX.md`.
- Database-first onboarding: DB1 matching, DB2 cross-family refusal, DB3 duplicate source ID, DB4 shared guardian phone, DB5 partial failure, DB6 retry, DB7 duplicate account creation, DB8 preview, DB9 audit, DB10 no wallet reset, DB11 out-of-scope import.
- Financial integrity with reservations and spent rewards during regrading: accept_v11 FN1, FN4, FN18, CP8 (see `FINANCIAL_INTEGRITY_REPORT.md`).
- Question types, teams, result privacy, analytics, decision centre, permission UX, mobile audit: QT, TM, RP, AN, DC, PX, UX series.

## Test levels (kept separate)
- **Domain logic / unit level, [LOGIC]**: real engine functions inside the built page (`window.__tokenAuthz`, `__tokenFin`, `__tokenOps`, `__tokenSC`, `__tokenQT`, `__tokenLive` …) or saved state.
- **UI, [UI]**: drives the interface and reads the screen and saved state.
- **Integration simulation, [MUT]**: calls the real store action as the signed-in user (including users who must be refused) and checks the saved state.
- **Mobile audit (automated)**: headless Chrome at 320/360/390/430/768 px, landscape 844×390 and 740×360, dark theme contrast, 125 % page zoom, simulated keyboard, touch-target hit areas, long text, 500-member list; screenshots in `docs/ux/` (`test/ux_shots.py`).
- **Manual / real-device review**: not executed and not counted. Required on real Android and iOS phones.
- **Production-only (not executed)**: real authentication, multi-device live timing, push and WhatsApp delivery, maps, payments, Shorebird, load tests.

## Reproduce
```bash
cd app && npm ci && npm run build
sha256sum dist/index.html ../index.html      # must be identical
cd ../test && pip install -r requirements.txt pillow && python3 -m playwright install chromium
python3 run_all.py                 # writes test/out/*.log and the one-line summary
python3 gen_acceptance.py ../docs  # regenerates ACCEPTANCE_60_MATRIX.md from the logs
python3 gen_docs.py ../docs        # regenerates PERMISSIONS_MATRIX.md and SCREEN_INVENTORY.md from the build
python3 ux_shots.py ../docs/ux     # regenerates the mobile audit contact sheets
```

## Changes to older tests in this round
- `accept_v11` PR7: a source ID repeated inside one import file is now an **error** (could be forced through as a «duplicate» before). The check expects `error` — stricter, not weaker.
- `accept_v11` CP17: the question-type screen no longer has «engine-only», «proposed» or «deferred» types, because §207 asked for an interface for every type. The check now looks for the three 0.12 statuses (implemented, simulation, publication awaiting the church decision) — a legitimate expectation change.
- `accept_v11` FN16: when the closing call was updated for the settlement note, a comment swallowed the statements that re-read the saved state, so the check read stale data. The first CI run caught it; the statements are restored and the check is unchanged.
- No other existing check was changed or removed.
- CI: the first validation run reported success although suites failed (the default GitHub shell has no `pipefail` behind `tee`). The step now runs with `shell: bash` so any failing suite fails the job.

## Defects found during this round and fixed
- Engine accepted unknown member/class/family ids, empty contexts and contradictory ids (AU1–AU7); a follow-up could be saved for a member that does not exist (AU4).
- `updateStaff` accepted any field from the caller: self-edit could set `general: true`, overrides or responsibilities; a family admin could change a servant's role (ES6, ES7).
- `setResp` rejected the 0.11 competition responsibility bundles (regression, ES5).
- Bulk provisioning silently dropped out-of-scope members instead of refusing (AU10).
- Import: a repeated source ID could be forced through; a source ID of another family's member was offered as an update (DB2, DB3).
- Found while testing 0.12 itself: the first version of the payment-delegation restriction blocked family admins from revoking/re-granting a collector (edge suite) — corrected to the established behaviour; the security-update headline replaced the store-update headline (accept_cd D40) — corrected; the decision-centre status badge overflowed at 320 px (UX1); compact buttons and chips had a 42 px hit area (UX5); landscape layout left little room for content.

## Not tested / not possible here
Real multi-device synchronization, push notifications, maps, WhatsApp delivery, store/code-push updates, payments, server security and real-device rendering. All are deferred to production or to the PO's manual review.

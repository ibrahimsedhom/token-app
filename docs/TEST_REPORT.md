# Test Report — TOKEN 0.14.0 (final design closure)

Executed on 6 December 2026 against the release build `app/dist/index.html`.

- SHA-256 of the tested build: `2bc33dc14c7b29e923c8a0c15e6f7bb9166a7a339126c2617a9f77ffabb6033e`
- SHA-256 of the published `index.html` (GitHub Pages and the artifact): `2bc33dc14c7b29e923c8a0c15e6f7bb9166a7a339126c2617a9f77ffabb6033e` — **identical**
- The CI workflow `.github/workflows/validate.yml` rebuilds from source on GitHub and fails if the rebuilt file differs from `index.html`.

Every number below comes from a run that executed (`test/out/*.log`). Nothing is reported as passed without being run.

## Results (final regression on the release build)
| Suite | Category | Checks | Result |
|---|---|---|---|
| `smoke.py` | Smoke: every role signs in, main screens render, no page errors | all screens | **No errors** |
| `routes.py` | Route sweep: every route for every role, access refusals | all 98 routes | **No errors** |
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
| `accept_v12.py` | 0.12 — AU, ES, GR, CL, RP, QT, TM, AN, UP, DB, DC, PX, UX | 104 | **104 passed, 0 failed** |
| `accept_v13.py` | 0.13 — PM, MP, CR, FD, QI, QH, PH, EX, OB, MX | 60 | **60 passed, 0 failed** |
| `accept_v14.py` | **New**: 0.14 — DC 12, ST 10, AD 7, LC 6, VS 7, IM 11, UN 4, WA 10, RL 4, UX 4, SC 1, X 1 | 77 | **77 passed, 0 failed** |
| **Total scripted checks** | | **854** + smoke + route sweep | **0 failures** |

Baseline reproduced: the 15 suites of 0.13.0 (777 checks) still run on the 0.14.0 build — the previous suites now total 777 checks — and `accept_v14` adds 77.

## Coverage of the 0.14 closure — each area by its own test
- Approved decisions: D58 DC1–DC4 (+ accept_v12 CL1–CL4, accept_v11 FN16, accept_v13 CR7–CR8); D60 DC5–DC6; D61 DC7–DC8 (+ accept_v13 EX6); D62 DC9–DC10; D63 DC11–DC12.
- Settings centre (§100): ST1–ST10. Addresses (§89): AD1–AD7. Locations and map feedback (§90): LC1–LC6. Visits (§91): VS1–VS7.
- Bulk import of all record types, correction before import, assignment (§92–§94): IM1–IM11. Provisioning and username patterns (§95): UN1–UN4.
- Invitations and distribution centre (§96–§97): WA1–WA10. Releases and update states (§87–§88): RL1–RL4. Native mobile patterns (§86): UX1–UX4. §101 scenarios: SC1.
- Earlier coverage (unchanged): see the 0.13 report sections preserved in `test/logs-0.13.0/final.txt` and `ACCEPTANCE_60_MATRIX.md`.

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
No check was removed. Four expectations changed **only because the Product Owner approved new behaviour** in 0.14.0; each change keeps the original assertion and adds the new one:
- `accept_v12` CL4 (D58): after closing with an open reconciliation the account first shows «الدخول مقفول — التسوية المالية مستنية»; the check then settles the reconciliation, runs «إغلاق نهائي» and still asserts the original «مقفول (الرصيد محفوظ)».
- `accept_pa` P3–P4 (D60): family admins now open in «بسيط»; the fixture taps «متقدم» before editing an individual permission. The permission assertions are unchanged.
- `accept_v12` QT6 (D62): an unreviewed complete-the-verse question used to be unsavable until the review box was ticked; it can now be saved only as a draft. The check keeps the approved-source warning and asserts the draft notice before review and its removal after review.
- `accept_v13` PM6 and MX1 fixtures (D60): the saved mode is per user (`prefs.permModes`), so the fixture that forces a mode sets the per-user value as well.

## Defects found during this round and fixed
- The invitation centre assumed every invitation belongs to a member; a staff account's invitation (servant / family admin) would have broken the screen for the General Admin. Staff recipients are now supported (WA9).
- The in-app requirements status table numbered the §84–101 rows from the restatement (84–86, 87–89 …); corrected to the original numbering.

## Not tested / not possible here
Real multi-device synchronization, push notifications, maps, WhatsApp delivery, store/code-push updates, payments, server security and real-device rendering. All are deferred to production or to the PO's manual review.

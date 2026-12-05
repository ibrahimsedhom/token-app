# Test Report — TOKEN 0.11.0 (Preview 11)

Executed on 5 December 2026 against the final single-file release build `app/dist/index.html` (md5 prefix `cb361f0a2da7`, the same file committed as `index.html` for GitHub Pages and published to the artifact). The build's md5 was checked before and after the run, so every result below is from this exact artifact. Headless Chromium via Playwright, phone viewport (390×844 or 400×860 depending on the suite).
Every number below comes from a run that executed. Nothing is reported as passed without being run.

## Results (final regression on the release build)
| Suite | Category | Checks | Result |
|---|---|---|---|
| `smoke.py` | Smoke: every role signs in, main screens render, no page errors | all screens | **No errors** |
| `routes.py` | Route sweep: every route for every role, access refusals | all 92 routes | **No errors** |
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
| `accept_v11.py` | **New**: 0.11 audit fixes and enhancements (AZ 15, RL 12, AC 34, FN 18, CP 20, PR 13, MG 2, UX 4, X 1) | 119 | **119 passed, 0 failed** |
| **Total scripted checks** | | **613** + smoke + route sweep | **0 failures** |

The 60 acceptance areas and the new mandatory tests (§194) are mapped to these checks in `ACCEPTANCE_60_MATRIX.md` (60/60 areas pass; account 20/20, permission 14/14, competition 25/25, financial/data 11/11). Each audit finding's tests and results are in `INDEPENDENT_AUDIT_RESOLUTION.md`.

## Test levels (kept separate)
- **Domain logic / unit level, [LOGIC]**: calls the real engine functions inside the built page (`window.__tokenAuthz`, `__tokenFin`, `__tokenTR`, `__tokenLive`, `__tokenSC`, `__tokenOps`, `__tokenPlans`, `__tokenQR`, `__tokenPA`) or reads saved state.
- **UI, [UI]**: drives the interface (clicks, typing, navigation) and reads the screen and the saved state.
- **Integration simulation, [MUT]**: calls the real store action as the signed-in user, including users who must be refused, and checks the saved state. Multi-role flows on the shared demo state.
- **Timing**: TOKEN Live checks use real wall-clock time with short durations and the labelled simulated clock offset.
- **Migration**: older saved data (0.5.0, 0.6, 0.7, 0.8, 0.9, 0.10) is loaded and migrated without reset (accept, accept_exc X0, accept_org M1, accept_pa M1, accept_v11 MG1–MG2).
- **Manual visual review**: not counted. Recommended on a real phone with the Mobile Review Center (`#x-review`).
- **Production-only (not executed)**: real authentication, multi-device live timing, push and WhatsApp delivery, maps, payments, Shorebird, load tests.

## Reproduce
```bash
cd app && npm ci && npm run build
cd ../test && pip install -r requirements.txt && python3 -m playwright install chromium
python3 run_all.py                 # writes test/out/*.log and the one-line summary
python3 gen_acceptance.py ../docs  # regenerates ACCEPTANCE_60_MATRIX.md from the logs
python3 gen_docs.py ../docs        # regenerates PERMISSIONS_MATRIX.md and SCREEN_INVENTORY.md from the build
```

## Changes to older tests in this round (legitimate expectation changes)
- All suites: portable paths through `test/conf.py`; storage key `token-demo-v10`, version check 10.
- `accept_pa` P3/P8/P10–P14: a family admin's individual overrides are now always scoped to his family (§167, D44). The hooks pass family `fe` explicitly. The expected outcomes are unchanged.
- `accept_pa` V1/V2: voluntary tokens are any whole amount, not 0/100/200 chips (§181, D6 changed). The checks look for the exact-amount input.
- `accept_cd` D15: bulk provisioning moved to the «تجهيز بالجملة» tab (`#k-accounts--bulk`).
- `accept_cd` D19/D20/D22: activation now uses the unified link screen (`#lk-p`), which is a public route. The sign-in helper leaves public routes first. The wait for the async button was raised.
- `edge` «suspended account cannot log in» and `accept_v11` AC29: the message now says «متوقف — موقوف من المسؤول». Both old and new wording are checked, so nothing was weakened.
- Demo data: the demo competition official (بيتر) got explicit hosting, results and regrading responsibilities, because publishing/regrading through `comp.results` / `comp.publish` was the defect fixed in §184. `accept_v11` CP4 uses the plain «خادم التقييم» account (tk1001) as the results-only user.

## Defects found by the tests during this round and fixed
Id collision `g1` (IA-13), repeated permission migration (IA-16), active-plan validation bypass (IA-14), import authorization on the matched member (IA-15), silent offline-scan drop (IA-17), booking form shown for another family's event (the action already refused it; the screen now says so), members export lost the separate phone/guardian fields during the export rewrite (restored).

## Not tested / not possible here
Real multi-device synchronization, push notifications, maps, WhatsApp delivery, store/code-push updates, payments and server security. All are deferred to production.

# Test Report — TOKEN 0.15.0 (Super Admin & organization management)

Executed on 9 December 2026 against the release build `app/dist/index.html`. Logs: `test/logs-0.15.0/`.

- SHA-256 of the tested build: `c9df934976b4b621f192461577eb278d893cc3bd4bc30c81ea11b616795acf18`
- SHA-256 of the published `index.html` (GitHub Pages and the artifact): `c9df934976b4b621f192461577eb278d893cc3bd4bc30c81ea11b616795acf18` — **identical**
- The CI workflow `.github/workflows/validate.yml` rebuilds from source on GitHub and fails if the rebuilt file differs from `index.html`.

Every number below comes from a run that executed (`test/out/*.log`). Nothing is reported as passed without being run.

## Results (final regression on the release build)
| Suite | Category | Checks | Result |
|---|---|---|---|
| `smoke.py` | Smoke: every role signs in, main screens render, no page errors | all screens | **No errors** |
| `routes.py` | Route sweep: every route for every role, access refusals | all 99 routes | **No errors** |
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
| `accept_v14.py` | 0.14 — DC, ST, AD, LC, VS, IM, UN, WA, RL, UX, SC | 77 | **77 passed, 0 failed** |
| `accept_v15.py` | 0.15 — Super Admin & organization management (SA1–SA25, SB1–SB10) | 36 | **36 passed, 0 failed** |
| `accept_v141.py` | **New**: 0.14.1 — CN 21, DV 11, PM 1, JS 2, VD 1, RV 2, X 1 | 39 | **39 passed, 0 failed** |
| **Total scripted checks** | | **929** + smoke + route sweep | **0 failures** |

Baseline reproduced: the 17 suites of 0.14.1 (893 checks) still run on the 0.15.0 build — the previous suites now total 893 checks — and `accept_v15` adds 36. The route table grew from 99 to 117 routes (18 Super Admin screens).

## Coverage of 0.15.0 — each scenario of §18 by its own check
SA1 sign-in · SA2 church · SA3a/SB2/SA3 wizard (draft, resume, validation, activation) · SA4 service-admin account · SA5 assign existing admin with before/after preview · SA6 family · SA7 class and class admin · SA8 servant · SA9 move between services · SA10 change service admin · SA11 out-of-scope refusal · SA12 no escalation · SA13 last Super Admin / last General Admin · SA14 Live on for one service · SA15 Live off for another (refused, hidden, restored) · SA16 competition officials · SA17 no publishing without permission · SA18 competitions kept · SA19 balances and transactions kept · SA20 audit log · SA21/SB8 migration · SA22 mobile sizes · SA23 = this full regression · SA24/SB3/SB4 no leakage between churches · SA25 sensitive data. Traceability: `docs/requirements/COMPLIANCE_0150.md`.

## Test levels (kept separate)
- **Domain logic, [LOGIC]**: real engine functions inside the built page (`window.__tokenAuthz`, `__tokenOrg15`, `__tokenSuper` …) or saved state.
- **UI, [UI]**: drives the interface and reads the screen and saved state.
- **Integration simulation, [MUT]**: calls the real store action as the signed-in user (including users who must be refused) and checks the saved state.
- **Manual / real-device review**: not executed and not counted.
- **Production-only (not executed)**: real authentication, server-side authorization, multi-device sync, push and WhatsApp delivery, maps, payments.

## Reproduce
```bash
cd app && npm ci && npm run build
sha256sum dist/index.html ../index.html      # must be identical
cd ../test && pip install -r requirements.txt pillow && python3 -m playwright install chromium
python3 run_all.py
python3 gen_docs.py ../docs
```

## Changes to older tests in this round
No existing check was changed, removed or weakened. `run_all.py` now also runs `accept_v15`; `gen_docs.py` lists the Super Admin role and the 0.15 scope rules. `accept_v15` was also run with the CI runner's fallback Arabic font (DejaVu Sans): 36/36 passed (`test/logs-0.15.0/accept_v15_ci_fonts.txt`).


## Not tested / not possible here
Physical iPhone and Android devices, real multi-device synchronization, push notifications, maps, WhatsApp delivery, store/code-push updates, payments and server-side security. All are deferred to production or to the Product Owner's device review.

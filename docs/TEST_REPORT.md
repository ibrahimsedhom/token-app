# Test Report — TOKEN 0.16.1 (Critical mobile fixes, SmartSelect, Offline-First simulation)

Executed on 11–12 December 2026 (Cairo time) against the release build `app/dist/index.html`. Logs: `test/logs-0.16.1/`.

- SHA-256 of the tested build: `3b451a0275e4e65ad4c1b40a743259ea75636d40fc0174dc1070bb109295b2b4`
- SHA-256 of the published `index.html` (GitHub Pages and the artifact): `3b451a0275e4e65ad4c1b40a743259ea75636d40fc0174dc1070bb109295b2b4` — **identical**
- The CI workflow `.github/workflows/validate.yml` rebuilds from source on GitHub and fails if the rebuilt file differs from `index.html`.

Every number below comes from a run that executed (`test/out/*.log`). Nothing is reported as passed without being run.

## Results (final regression on the release build)
| Suite | Category | Checks | Result |
|---|---|---|---|
| `smoke.py` | Smoke: every role signs in, main screens render, no page errors | all screens | **No errors** |
| `routes.py` | Route sweep: every route for every role, access refusals | all 119 routes | **No errors** |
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
| `accept_v141.py` | 0.14.1 — CN, DV, PM, JS, VD, RV, X | 39 | **39 passed, 0 failed** |
| `accept_v15.py` | 0.15 — Super Admin & organization management (SA1–SA25, SB1–SB10) | 36 | **36 passed, 0 failed** |
| `accept_v16.py` | 0.16 — mobile layout on 11 viewports (UX1–UX8), TOKEN Live rooms (LV1–LV20), X1 | 29 | **29 passed, 0 failed** |
| `accept_v161.py` | **New**: 0.16.1 — geometry from 4 iPhone reports (G1–G8), manual attendance (M1–M4), SmartSelect (S1–S5), waiting rooms (W1–W4), offline-first (O1–O14), X1 | 36 | **36 passed, 0 failed** |
| **Total scripted checks** | | **994** + smoke + route sweep | **0 failures** |

Baseline reproduced: the 19 suites of 0.16.0 (958 checks) run on the 0.16.1 build — they now total 958 checks — and `accept_v161` adds 36. Routes: 119 (new: `x-sync`).

`accept_v161` was also run with the CI runner's fallback font (Alexandria hidden, DejaVu used): **36 passed, 0 failed**. A WebKit run of `accept_v161` is configured on GitHub Actions (`webkit.yml`); its result is in the delivery message — WebKit on Linux is not Safari on an iPhone.

## What `accept_v161` measures
- **G (geometry, ±1 CSS px):** wallet pair and attendance code row on 13 viewports (320×568 … 440×956, 768×1024, landscape 844×390 and 932×430, desktop 1280×800): same top, bottom, height, width, centre; icons inside; no clipped label; focused/disabled states (G1, G3); root cause `.sec` removed (G2); header without blur, opaque, no overlap, aligned actions on 10 sizes in dark mode (G4); text at 130 % (G5); review button and sheets (G6); update banner and service-worker cache policy (G7, G8).
- **M (manual attendance):** picker and arrow inside the sheet, reasons wrap, sticky button, validation, «سبب تاني», three quick taps → one record (M1–M4).
- **S (SmartSelect):** sheet anatomy and scope, Arabic search variants, normalisation, keyboard-open layout, 10–10,000 items performance with virtualisation (S1–S5).
- **W (waiting rooms):** participant room elements, reduced motion, projector waiting room, countdown (W1–W4).
- **O (offline-first simulation):** offline outbox with operation ids, reopen keeps it, two devices same member, Sync Center, auto-sync on reconnect with one attendance / one reward, idempotency, interrupted sync, offline cash request pending and server re-check, 1,000 operations, suspended author rejected, stale-data warning, Live run modes, storage full (O1–O14).

## Test levels (kept separate)
- **Domain logic, [LOGIC]**: real engine functions inside the built page.
- **UI, [UI]**: drives the interface and measures the screen and saved state.
- **Integration simulation, [MUT]**: calls the real store action as the signed-in user and checks the saved state.
- **Before/After screenshots**: `docs/ux/UX_SCREENSHOT_REPORT_0160.md` — for human review, not counted as checks.
- **Manual / real-device review**: not executed and not counted.

## Reproduce
```bash
cd app && npm ci && npm run build
sha256sum dist/index.html ../index.html      # must be identical
cd ../test && pip install -r requirements.txt pillow && python3 -m playwright install chromium
python3 run_all.py
python3 gen_docs.py ../docs
```

## Changes to older tests in this round
No check was removed or weakened. Interaction-only updates where a native list became the searchable picker (same assertions, new helper `test/ui_helpers.py` → `choose` / `option_texts`): `smoke.py` (manual attendance now chooses a member — there is no default member any more), `accept_pa.py` (#mm, #rs-m), `accept_org.py` (#mm), `accept_v11.py` (#sm-u), `accept_v13.py` (#pp-cmp), `accept_v15.py` (#zg-staff, #zf-admin), `flows.py` and `edge.py` (event collectors). `accept_exc.py`: the `decide` helper passed a **UTC** date while the expectations use the **local** date, so X10/X13 failed between 00:00 and 02:00 Cairo time (seen in this run at 00:1x); the helper now passes local time like the app — `accept_exc` was re-run after that fix (57/57) and its log is the re-run. CI (`validate.yml`) now runs in `TZ=Africa/Cairo`. `accept_v161` S5 was corrected after the first WebKit run showed it counted list rows in the wrong container (the sheet is rendered into `<body>`), which made «≤ 40 rows» trivially true; it now counts the rows in the sheet (10 items → 10 rows, 10,000 items → 15–16 rows) and was re-run (36/36, also with the fallback font). New: `accept_v161.py`, `visual_lib.py` unchanged, `webkit_probe.py` (diagnostic, not counted).


## Not tested / not possible here
Physical iPhone and Android devices (Safari, Chrome, Samsung Internet, installed PWA, Dynamic Type, gesture navigation, real keyboard), real multi-device synchronization, push notifications, maps, WhatsApp delivery, payments and server-side security.
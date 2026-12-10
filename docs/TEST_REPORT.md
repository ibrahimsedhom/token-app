# Test Report — TOKEN 0.16.0 (Global Mobile UX & TOKEN Live rooms)

Executed on 10 December 2026 against the release build `app/dist/index.html`. Logs: `test/logs-0.16.0/`.

- SHA-256 of the tested build: `8cda2703b9e0eaed21c906a347a01566a2633c4307a2270ac6a890211898d690`
- SHA-256 of the published `index.html` (GitHub Pages and the artifact): `8cda2703b9e0eaed21c906a347a01566a2633c4307a2270ac6a890211898d690` — **identical**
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
| `accept_v16.py` | **New**: 0.16 — mobile layout on 11 viewports (UX1–UX8), TOKEN Live rooms (LV1–LV20), X1 | 29 | **29 passed, 0 failed** |
| **Total scripted checks** | | **958** + smoke + route sweep | **0 failures** |

Baseline reproduced: the 18 suites of 0.15.0 (929 checks) run on the 0.16.0 build — they now total 929 checks — and `accept_v16` adds 29. Routes: 119 (new: `m-live-join`, `c-live-screen`).

`accept_v16` was also run with the CI runner's fallback font (Alexandria hidden, DejaVu used): **29 passed, 0 failed**.

## What `accept_v16` measures
- **Layout (bounding boxes)** on 320×568, 360×640, 375×667, 375×812, 390×844, 393×852, 402×874, 414×896, 430×932, 440×956, 768×1024 with an emulated iPhone status bar (47 px) and home indicator (34 px): no horizontal overflow; title below the status bar, ≤ 2 lines, not clipped; button labels and icons inside the button; buttons on one line share height and top; last item clear of the bottom bar and the review button (UX2); safe areas read only as tokens (UX1); wallet pair (UX3); family header and banner art (UX4); messages and review button placement (UX5); keyboard (UX6); busy button size (UX7); dark theme (UX8).
- **TOKEN Live**: unique 6-digit code (LV1), QR structure of the join link (LV2), host waiting room (LV3), join states incl. locked and other family (LV4), join by code UI and «already» (LV5), participant waiting room without host tools (LV6), ready (LV7), projector refused to members (LV8), remove before start (LV9), projector lobby and question without admin tools or messages (LV10–LV11), host control during a question (LV12), participant question without correct answers (LV13), answer confirmation (LV14), reveal with own tile (LV15), distribution only after close (LV16), sound settings (LV17), per-competition sound switch (LV18), copy resets the code (LV19), wizard room settings (LV20).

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
None — no existing check was changed or removed. `run_all.py` now also runs `accept_v16`; new helper `test/visual_lib.py`.


## Not tested / not possible here
Physical iPhone and Android devices (Safari, Chrome, Samsung Internet, installed PWA, Dynamic Type, gesture navigation, real keyboard), real multi-device synchronization, push notifications, maps, WhatsApp delivery, payments and server-side security.
# Test Report — TOKEN 0.14.1 (final design verification)

Executed on 8 December 2026 (design freeze) against the release build `app/dist/index.html`, after the freeze defect correction (decision-status label shortened; see `docs/freeze/README.md`). Logs: `test/logs-0.14.1-freeze/`.

- SHA-256 of the tested build: `d12786383997a686fc98f8c146f6cfacb9fd5eef133e03beda79d10d39e6527e`
- SHA-256 of the published `index.html` (GitHub Pages and the artifact): `d12786383997a686fc98f8c146f6cfacb9fd5eef133e03beda79d10d39e6527e` — **identical**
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
| `accept_v141.py` | **New**: 0.14.1 — CN 21, DV 11, PM 1, JS 2, VD 1, RV 2, X 1 | 39 | **39 passed, 0 failed** |
| **Total scripted checks** | | **893** + smoke + route sweep | **0 failures** |

Baseline reproduced: the 16 suites of 0.14.0 (854 checks) still run on the 0.14.1 build — the previous suites now total 854 checks — and `accept_v141` adds 39.

## Coverage of 0.14.1 — each area by its own test
- D64 mandatory WhatsApp consent: CN1 no implied consent · CN2 unknown · CN3 declined · CN4 no override of refusal · CN5 withdrawn · CN6 guardian consent · CN7 category-specific · CN8 bulk · CN9 manual sharing and resend · CN10 retry · CN11 withdrawal after queueing · CN12 staff recipients · CN13 cross-family restrictions · CN14–CN15 decliners keep access and may opt in again themselves · CN16 history and audit · CN17 authorized recording UI · CN18 alternative workflow · CN19 no setting override · CN20 no simulated delivery/read · CN21 prefilled hand-off with consent.
- D58 / §253: DV1 outstanding cash · DV2 reserved tokens · DV3 unresolved booking · DV4 pending withdrawal · DV5 multiple obligations · DV6 final-closure safeguard · DV7 final closure after settlement · DV8 entitlement and ledger preserved · DV9 audit history · DV10 suspension separate, balance kept after suspension and graduation · DV11 distinct states. Open reconciliation: accept_v14 DC1–DC4.
- §254 PM1 · §255 JS1–JS2 · §256 VD1 · §260 RV1–RV2.
- 0.14 coverage (unchanged): DC, ST, AD, LC, VS, IM, UN, WA, RL, UX, SC in `accept_v14`.

## accept_org C1 — root cause and fix
The check read `localStorage` a fixed 500 ms after clicking the responsibility switch, while the store saves after a 400 ms debounce. Measured in-page from the click to the saved value (`tools/c1/c1_repro.py`, results in `tools/c1/c1_result.json`): about 440 ms on a normal CPU (60 ms margin), 568–723 ms with a 4× slower CPU and 700–909 ms at 8× — so on a slower CI runner the save landed after the read. The fix waits for the saved condition itself (bounded, 100 ms polling) and keeps the assertion unchanged; nothing is retried.

Repeated after the fix: `accept_org` ran 8 times on its own plus once in the full regression. C1 (both checks) passed 9 of 9. The whole suite passed in the last 5 runs; the first 4 standalone runs failed only on G2, an older WhatsApp-link expectation that the new D64 policy changed (updated, see below) — not on C1.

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
No check was removed or weakened. Changes required by the newly selected policies, each keeping the original assertion:
- `accept_cd` D16 (D64): first asserts that nothing is sent without consent, then records the activation consent as the authorized admin and asserts the original sent/failed result; the fixed 1.5 s sleep became a condition-based wait.
- `accept_v13` CR8 (§253): an unresolved booking or reserved balance no longer refuses closing outright; the check asserts settlement-pending, the booking preserved and the final closure refused.
- `accept_v14` WA2–WA8 and DC9 fixtures (D64, §256): consent is recorded as events instead of the removed 0.14.0 flag/setting; DC9 asserts the named draft reasons instead of their count.
- `accept` A9 (D64): same change as `flows` for the servant-created account dialog.
- `flows` «whatsapp link prefilled» (D64): a new account has no recorded consent, so the check now asserts that the wa.me link is withheld with the reason shown and the details are ready to copy; the prefilled link for consented recipients is asserted in accept_v141.
- `accept_org` G2 (third check, D64): the new-account dialog no longer offers a WhatsApp link without recorded consent; the check asserts the details are ready to copy, no wa.me link and the reason shown.
- `accept_org` C1: condition-based wait instead of a fixed 500 ms sleep (see above).

## Defects found during this round and fixed
- Staff invitations could not be sent from the distribution centre (the per-member permission check failed closed for staff ids); staff recipients now use the General Admin / own family-admin rule (CN12).
- The simulated send queue ran 140 ms per message; now 350 ms, which makes the queue observable for review and testable for withdrawal-after-queueing (CN11).

## Not tested / not possible here
Real multi-device synchronization, push notifications, maps, WhatsApp delivery, store/code-push updates, payments, server security and real-device rendering. All are deferred to production or to the PO's manual review.

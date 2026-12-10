# Compliance matrix — 0.16.0 «Global Mobile UX, UI Consistency & TOKEN Live Experience»

Source text: `SPEC_0160_MOBILE_UX_LIVE.md` (verbatim). Status: **Done** (implemented and tested here) · **Partial** (implemented with a stated limit) · **Design** (document only, by request) · **Not possible here** (needs real devices / production).

| § | Requirement | Status | Where / evidence |
|---|---|---|---|
| 1 | Use the latest build, same artifact, repo and Pages; keep data and features | Done | built on 0.15.0 (`dc6c4dd`); Local Storage key and migrations unchanged; all 18 earlier suites re-run |
| 1 | Review the three attached iPhone screenshots | Not possible here | the images were not attached; issues reproduced from the description (`MOBILE_UX_REVIEW_0160.md`) |
| 2 | Wallet button alignment, root cause, shared Button/ButtonGroup across button groups | Done | `ButtonGroup`, `.row:has(>.btn~.btn)` rule, AsyncButton stable size · UX2, UX3, UX7 |
| 3 | iOS header clipping, central safe-area tokens, no double safe area, no fixed model padding, dvh/svh | Done (emulated) | `--safe-*` tokens, toasts moved, title clamp, banner art · UX1, UX4 · device check pending |
| 4 | Bottom nav and floating elements: no overlap, home indicator, gesture nav, QR button, FABs, toasts, «وضع العرض», scroll padding, keyboard, sheets | Done (emulated) | `--bnav-h` measurement, `kb-open`, sheets `100dvh` · UX2, UX5, UX6 · gesture nav needs a device |
| 5 | Global design-system audit, light/dark, RTL | Done | `docs/DESIGN_SYSTEM.md`; sweep on 8 screens × 11 sizes + dark (UX2, UX8) |
| 6 | TOKEN Live professional experience with its own identity (not a Kahoot copy) | Done | burgundy/gold identity, own shapes/tones; no Kahoot names, assets or sounds |
| 7 | Room creation settings | Done / Partial | wizard: name, desc, cover (built-in covers only — uploading a cover is not in the prototype), scope, bank questions, schedule, capacity, time per question, individual/teams, auto/host, late join, rewards, sounds, names privacy, results display (existing winners-consent rule); 6-digit unique code, QR, join link; code ≠ eligibility · LV1, LV2, LV4, LV19, LV20 |
| 8 | Joining via list, code, QR, link, notification; all states | Done / Partial | list + code + link (`#m-live-join--<code>`) + notification (existing); QR scanning is simulated (camera not used for room QR); states invalid, not found, full, locked, closed, started (late join off), ineligible, already joined, removed, ended; disconnect/reconnect simulation kept · LV4, LV5, LV9 · multi-device is a same-device simulation (stated in the UI) |
| 9 | Host and participant waiting rooms (all listed elements; no host tools for participants; privacy) | Done | `live2.tsx` HostLobby / ParticipantLobby · LV3, LV6, LV7 |
| 10 | Lifecycle incl. pause/resume/cancel/skip/reconnect/late join/host or participant disconnected/invalid question/regrading | Done (existing engine reused) | `accept_live` (46) + LV11–LV16 |
| 11 | Live question screen (number, total, progress, timer, text, image, audio, shapes/colours, selection, confirmation, time up, reveal after close, explanation, next; all question types; no model answers before close; verse rules) | Done | LV13–LV15; question types and verse rules unchanged (`accept_v13`, `accept_v14`) |
| 12 | Host Control Center | Done | HostControl · LV12, LV16 |
| 13 | Projector mode (TV/desktop/tablet, fullscreen, code, QR, names per privacy, countdown, question, answered count, distribution after close, allowed results, celebration; no admin tools or private data) | Done | `c-live-screen` · LV10, LV11, member refused LV8 |
| 14 | Results and rewards (modes, teams, ties, review, regrade, invalid question, TOKEN rewards, celebration, no permanent ranking, no rewards for simulated participants) | Done (existing engine kept) | `accept_live`, `accept_v12`, `accept_v13`; screenshots `results_*` |
| 15 | Sounds with independent volume, settings and reduced motion; no Kahoot sounds | Done | `sound.ts` live group, per-competition switch · LV17, LV18 |
| 16 | Super Admin integration (enable per church/service, policies, officials, permissions, features, audit; no cross-service room access) | Done (0.15 engine) | feature «live» gates `m-live-join` and `c-live-screen`; join checks eligibility; room actions audited · `accept_v15` SA14–SA17, LV4 |
| 17 | Production real-time architecture document; no backend/Flutter | Design | `docs/REALTIME_ARCHITECTURE.md` |
| 18 | Full mobile compatibility matrix | Partial | `docs/MOBILE_COMPATIBILITY_0160.md` — all 11 viewports automated; real devices/browsers not available here |
| 19 | Automated visual regression tests | Done / Partial | `test/accept_v16.py` + `test/visual_lib.py` (bounding boxes, interactive flows); screenshot comparison is Before/After images for review — no pixel-diff gate (fonts differ in CI) |
| 20 | Mandatory Before/After screenshot report | Done (emulated) | `docs/ux/UX_SCREENSHOT_REPORT_0160.md` (28 screens) |
| 21 | Run all previous and new tests, no regression, update docs, iOS/Android report | Done | `docs/TEST_REPORT.md`, `docs/MOBILE_UX_REVIEW_0160.md` |
| 22 | Delivery rules (same artifact/repo/Pages, no data loss, no backend, no fake claims, CI status, SHA, honest remaining issues, design not final) | Done | final report |

New Product Owner decisions: D73–D76 (`docs/PRODUCT_DECISIONS.md`). No approved decision was changed.

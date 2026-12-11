# Mobile UX report — TOKEN 0.16.1 (four real iPhone screenshots)

**Real-device verification: NOT DONE.** Evidence = browser measurements (Chromium here; the same suite is set up to run in WebKit on GitHub Actions — WebKit on Linux is not Safari on an iPhone). The four screenshots the Product Owner sent are archived as `docs/ux/0161/original_*.jpg` and are the reference.

## 0. Which build the screenshots show
The four screenshots show the **0.15.0 interface** (pill-shaped «وضع العرض» with its label, header button «+ خادم» with text at that width, the old waiting room), although 0.16.0 had been published at 10:21 on 10 December and three screenshots are from 10:38–10:49. Root cause: an installed iPhone app keeps the old page in memory and the page request could be answered from the HTTP cache (GitHub Pages caches for 10 minutes). **Fix:** the service worker now always asks the network for the page (`cache: 'no-store'`), checks for a new build whenever the app returns to the foreground, and shows «فيه نسخة جديدة من توكن — حدّث دلوقتي» when a new version takes over (Local Storage data kept). Tests G7, G8.

## 1. Attendance — «أو الصق كود هنا» and the keyboard button not level (image 1)
- **Root cause (measured):** the CSS class for page sections was called `.sec`, the same name as the secondary-button modifier (`btn sec`). Every secondary button therefore received the section rule `margin-top: 20px`. In a row with `align-items:center` that pushes the button down by half the margin: **10 px** (reproduced on 0.15.0 at 390/430/440 px: input top 1299.34, button top 1309.34; computed `margin-top: 20px` on the button). 0.16.0 masked it with a later `.btn{margin:0}`; 0.16.1 removes the cause: sections now use `.section`.
- **Component:** new `InputActionGroup` (field + action buttons share height, top, bottom; no margins; icon centred; same geometry on focus, disabled and with a value; LTR for the code, RTL placeholder; Enter submits). Applied to the attendance code row.
- **Files:** `app/src/ui.tsx`, `app/src/ds.tsx`, `app/src/screens/servant.tsx`, `app/src/styles.css`.
- **Test:** G2, G3 (13 viewports incl. landscape and desktop; empty and focused states) — PASS.

## 2. Wallet — «اصرف في رحلة» / «سحب كاش» (image 2)
- **Root cause:** the same `.sec` collision — «سحب كاش» is a secondary button, so it got `margin-top:20px` and sat 10 px lower while both buttons had the same height (exactly what the screenshot shows: equal heights, different tops, single-line labels). Measured on 0.15.0: tops 274.38 vs 284.38, both 48 px high, `margin-top: 20px` on the second.
- **Fix:** root cause removed + `ButtonGroup` is now a grid of **equal columns**: equal width, height, top, bottom and centre; drops to one column only when a label would not fit.
- **Test:** G1 (13 viewports: ≤1 px for top, bottom, height, width, centre; icons inside; labels not clipped), G5 (text at 130 %) — PASS.

## 3. Waiting room (image 3)
- **Problem:** plain list of chips, large empty area, no code/host/status.
- **Fix:** three separate interfaces: participant (cover/title, live status, room code, participant and ready counts, animated indicator, participant cards with initials, connection dot, ready tick, «تجريبي» on simulated participants, host, «أنا جاهز», leave, encouragement, big countdown in the last 10 s, sounds, reduced motion), host (0.16.0 lobby + offline warning) and projector (code, QR, counts, simulated labels, animated waiting). No host tools for participants; names follow the room privacy setting; no real cross-device connection is claimed.
- **Test:** W1–W4 — PASS.

## 4. Header «أسرة خريجين» blurry and misaligned (image 4)
- **Root causes:** (a) the sticky header used a translucent background with `backdrop-filter: saturate(1.4) blur(10px)`; WebKit renders text inside such a blurred, composited layer softly — the "blurry" title and «+ خادم»; (b) in 0.15 the subtitle sat under a title with a tight line height and was overlapped; (c) labelled actions squeezed the title at Pro Max widths (440 px was above the 0.16.0 icon-only breakpoint of 430 px).
- **Fix:** `GlobalAppHeader` (the shared `TopBar`): solid background, no blur/transform/will-change, hairline only after scrolling; lead (back or logo) · title block (title ≤ 2 lines, subtitle under it) · actions; header actions become 44 px icon buttons up to 520 px; more than three actions move to a second row. Safe area from the single `--safe-t` token. The bottom bar also lost its blur.
- **Test:** G4 (10 sizes, dark: no blur, opaque, title below the status bar, no overlap, nothing clipped, lead/actions/bell on one centre ≤1 px) — PASS.

## 5. Manual attendance sheet (image 1, lower half)
- **Problems:** native picker clipped at the left edge with its arrow, no search, reasons cut off in a sideways-scrolling row («مشكلة في الكر…»).
- **Fix:** `SmartSelect` (searchable bottom sheet, photos/initials, class, selected mark, count, clear, empty and loading states, virtualised list), `ResponsiveChipGroup` (reasons wrap onto rows), «سبب تاني» with a required text field, `FormField` errors, sticky «سجّل الحضور» above the home indicator, one record however often it is tapped, works offline (saved for sync).
- **Test:** M1–M4, S1–S5 — PASS (search 10 / 100 / 1,000 / 10,000 items; ≤ 40 rows in the page).

## 6. Floating «وضع العرض» and bottom navigation
44 px circle above the measured bottom-bar height, hidden while a sheet or the keyboard is open, review-only (not part of production screens). Tests G6 and 0.16.0 UX2/UX5.

## 7. Offline status (new)
The offline / pending-sync status is shown **inside the header** as a full-width row (never under the status bar — in the church the phone is offline most of the time) and opens the Sync Center.

## Remaining
- No physical iPhone/Android check; please re-test on the phones after updating (pull to refresh or the new update banner).
- WebKit is run only on GitHub Actions (separate workflow `webkit.yml`); its result is reported as it is.
- Pixel-diff baselines are not used (fonts differ between machines); bounding-box assertions are.

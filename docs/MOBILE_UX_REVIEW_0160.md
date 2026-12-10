# iOS & Android Review — TOKEN 0.16.0 (automated browser emulation, **not** a physical-device review)

**Real device verification status for every item below: NOT VERIFIED on a physical iPhone or Android phone.** All evidence comes from Chromium with an emulated iPhone status bar (47 px) and home indicator (34 px) applied through the app's own safe-area tokens, plus Playwright layout assertions. Playwright/WebKit is not a substitute for Safari on a real iPhone. Please follow `docs/MOBILE_REVIEW_GUIDE.md` on real devices before approving the design.

**The three iPhone screenshots mentioned in the request were not attached** (only the text arrived; the last image received is from 9 December, about the install button). The issues were reproduced from the written description on the 0.15.0 build ("Before") and checked on 0.16.0 ("After"). Screenshots: `docs/ux/0160/` — index in `docs/ux/UX_SCREENSHOT_REPORT_0160.md`.

## Reported issues

### 1. Wallet buttons «اصرف في رحلة» / «سحب كاش» not aligned
- **Root cause:** the pair sat in a generic `.row` with `align-items:center`. On phones ≤ ~375 px (and with larger text) the label «اصرف في رحلة» wrapped to two lines, so the primary button grew taller while «سحب كاش» stayed one line and was centred → different heights and tops (measured on 0.15.0 at 360 px: heights 50/48, tops 344/355).
- **Affected components:** wallet actions, and every other row of two or more buttons using the same pattern.
- **Fix applied:** shared `ButtonGroup` component (`role=group`), and the same rule for any `.row` holding ≥ 2 `.btn`: `align-items:stretch`, equal flex basis, label never wraps inside a button; if the pair does not fit, each button takes a full-width row (equal heights). Button internals normalised (line-height 1.25, centred label, fixed icon size); `AsyncButton` keeps its size while busy.
- **Files:** `app/src/ui.tsx` (ButtonGroup), `app/src/screens/member.tsx`, `app/src/loading.tsx`, `app/src/styles.css`.
- **Test:** `accept_v16` UX3 (all 11 viewports: equal heights; same line from 360 px with the app font), UX2 (every button row on 8 screens × 11 viewports), UX7 (busy size). PASS.
- **Before/After:** `before_marina_m-wallet_360x640.jpg` → `after_marina_m-wallet_360x640.jpg`.

### 2. Header clipping on iPhone (e.g. «أسرة خريجين»)
- **Root causes found (emulation):** (a) the welcome/success message was drawn at the **top**, over the title and the status-bar area, right after sign-in and after many actions — the most visible "clipped header"; (b) crowded headers (title + labelled action buttons) squeezed the title into 3 lines; (c) on family/service screens the banner art (cross and book) sat under the title and subtitle; (d) safe-area insets were read in several places with `env()` directly, which risks double padding when combined in one element. The top bar itself was already below the status bar in emulation; without the original screenshots a device-specific cause (e.g. a particular iOS version) cannot be excluded.
- **Fix applied:** insets read once into `--safe-t/-b/-l/-r` (no component reads `env()`), messages moved above the bottom bar, title clamp 17–20 px with 2-line max and line-height 1.35, labelled header actions become 44 px icon buttons on phones (label kept as accessible name), banner art moved to the left at 44 % and faded (30 % ≤ 360 px), sheets use `100dvh`.
- **Files:** `app/src/styles.css`, `app/src/App.tsx` (`.tb-end` wrapper).
- **Test:** UX1 (no direct `env()`), UX2, UX4 (title below status bar, ≤ 2 lines, not clipped, art not under the title at 320–430 px), UX5. PASS.
- **Before/After:** `before_grads_a-home_390x844.jpg` → `after_…`, `before_grads_a-service_390x844.jpg` → `after_…`, and 320×568.

### 3. Waiting room (TOKEN Live)
- **Root cause:** the 0.15 waiting room was a short list of name chips with no host, status, readiness, code or exit; the host lobby had no code/QR/room settings.
- **Fix applied:** new host waiting room (code, QR, copy link, projector, live counters, room settings, participants with connection/ready/remove) and participant waiting room (host, status, countdown or «مستنيين المضيف», own card with «أنا جاهز», names per privacy, encouragement, sound switch, leave with confirmation, simulation note). Join by code with clear error states.
- **Files:** `app/src/screens/live2.tsx` (new), `app/src/screens/live.tsx`, `app/src/store-live.ts`, `app/src/engine/live.ts`, `app/src/engine/qr.ts` (new), `app/src/types.ts`.
- **Test:** LV1–LV9, LV18–LV20 and the existing `accept_live` (46). PASS.
- **Before/After:** `before_participant_lobby.jpg` → `after_participant_lobby.jpg`, `before_host_lobby.jpg` → `after_host_lobby.jpg`.

## Other findings fixed during the review
| Issue | Root cause | Fix | Test |
|---|---|---|---|
| «وضع العرض» pill covered list content | 40 px pill with text placed at a fixed offset; bottom bar is taller than its design height with the home indicator | 44 px circle; anchored to the **measured** bottom-bar height (`--bnav-h`); content keeps scroll padding | UX2, UX5 |
| Bottom bar and floating buttons over the keyboard | no keyboard handling | `html.kb-open` (visualViewport) hides the bar and floating buttons while typing; focused field kept visible | UX6 |
| Projector showed operator messages | toasts are global | hidden on the projector screen | LV10 |
| Projector answers in 3 + 1 columns | auto-fit grid | 2 × 2 grid | LV11 |
| After reveal the participant could not see which tile was theirs | own choice dimmed like the others | «إجابتك» tag and higher opacity | LV15 |
| Host lobby showed the participant list and the projector button twice | old list kept under the new lobby | single list (with the names-privacy rule) and single button | LV3 |
| Copied competition kept the room code | duplicate copied `room` | code, lock and removed list reset on copy | LV19 |
| QR test hook name collided with attendance QR helpers | both used `__tokenQR` | room QR hook renamed `__tokenQRImg` | LV2 |

## Remaining (honest list)
- No physical iPhone/Android verification; Dynamic Type and Android font scaling were not tested on devices (the 320 px viewport approximates a large-text phone).
- Landscape and iPad were covered only by the 768×1024 viewport and the earlier 0.14 landscape check.
- Screenshot comparison is "Before/After" images for human review plus bounding-box assertions; there is no pixel-diff baseline gate in CI (fonts differ between this environment and the CI runner).
- Real multi-device TOKEN Live (server clock, reconnection across devices) is production-only — see `docs/REALTIME_ARCHITECTURE.md`.
- The design is **not** final until the Product Owner reviews it.

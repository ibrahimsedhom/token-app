# Mobile Compatibility Matrix — TOKEN 0.16.0 / 0.16.1

Legend: **A** = automated in this environment (Chromium + Playwright, bounding-box assertions, emulated insets) · **S** = screenshot captured for human review · **—** = not tested here · **Device** = needs a physical device (not done).

## Viewports (CSS px)
| Viewport | Typical device | Layout sweep (UX2) | Wallet (UX3) | Header (UX4) | Result |
|---|---|---|---|---|---|
| 320×568 | iPhone SE (1st) / small Android | A | A (two equal rows) | A | pass |
| 360×640 | common Android | A, S | A, S | — | pass |
| 375×667 | iPhone SE 2/3, 8 | A | A | A | pass |
| 375×812 | iPhone X/XS/11 Pro/12–13 mini | A | A | — | pass |
| 390×844 | iPhone 12–14 | A, S | A, S | A, S | pass |
| 393×852 | iPhone 15/16, Pixel 8 | A | A | — | pass |
| 402×874 | iPhone 16 Pro | A | A | — | pass |
| 414×896 | iPhone XR/11, Plus models | A | A | — | pass |
| 430×932 | iPhone Pro Max | A | A | A | pass |
| 440×956 | iPhone 16 Pro Max | A | A | — | pass |
| 768×1024 | iPad / tablets (portrait) | A | A | — | pass |
| 1280×720 | projector / TV / desktop | TOKEN Live projector (LV10–LV11), S | — | — | pass |

Screens in the sweep: member home, wallet, TOKEN Live list, join by code, attendance QR, family/service dashboard, competition live list, Super Admin dashboard (8 × 11 = 88 layouts per run, plus 3 in dark mode).

## Conditions
| Condition | Status |
|---|---|
| iPhone status bar / Dynamic Island / home indicator | emulated through `--safe-t 47px / --safe-b 34px` (A) — **Device** |
| Installed PWA (standalone) | emulated by forcing the standalone media rules (S) — **Device** |
| Safari iOS 16/17/18, Chrome iOS | — **Device** |
| Chrome Android, Samsung Internet | Chromium engine only (A) — **Device** |
| Dark mode | A (UX8) and S |
| Large text / Dynamic Type / Android font scale | approximated by the 320 px viewport — **Device** |
| On-screen keyboard | simulated viewport shrink with a focused field (UX6) — **Device** |
| Gesture navigation (Android) / swipe back (iOS) | — **Device** |
| Landscape | 0.14 check `docs/ux/ux_landscape-844x390.png`; not re-run — **Device** |
| RTL | all screens are RTL; checked visually in screenshots |
| CI fallback font (no Alexandria) | `accept_v16` also run with the CI runner's fallback font: 26/26 → see TEST_REPORT |

Playwright WebKit or Chromium emulation is **not** a substitute for Safari on a real iPhone.

## 0.16.1 additions (`accept_v161`)
| Condition | Status |
|---|---|
| 13 viewports incl. landscape 844×390, 932×430 and desktop 1280×800 (wallet pair, attendance code row) | A (G1, G3) |
| Header in dark mode on 10 sizes (no blur, alignment ≤1 px) | A (G4) |
| Text enlarged to 130 % (CSS zoom on a 390 px phone) | A (G5) — approximation of Dynamic Type / Android font scale |
| Keyboard open inside the search sheet (viewport 844→480 with focus) | A (S4) |
| Reduced motion | A (W2) |
| WebKit engine | GitHub Actions `webkit.yml` (Linux WebKit) — not Safari on iOS |
| Physical iPhone / Android | **Device** — not done |

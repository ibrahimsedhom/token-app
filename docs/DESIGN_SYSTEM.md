# TOKEN Design System — 0.16.1

Single source: `app/src/styles.css` (tokens in `:root`, dark theme in `:root[data-tk=dark]`) and the shared components in `app/src/ui.tsx`, `app/src/ds.tsx` (0.16.1) and `app/src/loading.tsx`. **Not a final approval** — the visual design stays open for the Product Owner's review on real devices.

## Tokens
| Group | Tokens |
|---|---|
| Colour (light) | `--pri #722B45` burgundy, `--pri-d #42162B`, `--pri-l`, `--gold #D4A64E`, `--gold-d`, `--bg #F8F4EB` ivory, `--surf #FFF`, `--surf2`, `--ink #242124`, `--mute #716970`, `--line`; status `--ok/--warn/--err/--info` each with a light tint |
| Colour (dark) | same names, re-valued under `[data-tk=dark]` (theme follows the user setting or the system) |
| Type | `--font` Alexandria → Cairo → system; `--latin` Inter for numbers, phones, usernames; body 15/1.6; titles clamp(17–20 px), 2 lines max |
| Radius | `--r-s 10`, `--r-m 16`, `--r-l 22`; pills 999 |
| Elevation | `--shadow` (two soft layers); sheets/toasts use a stronger shadow |
| Safe areas (new) | `--safe-t/-b/-l/-r` read **once** from `env(safe-area-inset-*)`; every component uses the tokens, so no double insets |
| Bottom bar (new) | `--nav-h` (design height) and `--bnav-h` (measured at run time by `main.tsx`); floating elements sit above `max(--bnav-h, --nav-h + --safe-b)` |

## Components and rules
| Component | Rule |
|---|---|
| Button `.btn` (`pri`, `sec`, `ghost`, `danger`, `sm`, `block`) | min height 44 px (48 on primary), centred label, icon 18 px (16 on `sm`), `line-height 1.25`, focus ring |
| **ButtonGroup** (new, `ui.tsx`) | `role=group` + label; buttons stretch to the same height, share the width equally, labels never wrap inside a button; when the pair does not fit, each button takes its own full-width row. Any `.row` that holds two or more `.btn` behaves the same |
| AsyncButton | the label stays in place (invisible) while «جاري التنفيذ» shows on top → the button never changes size |
| Top bar | below `--safe-t`; title clamp 17–20 px, 2 lines max; on phones ≤ 430 px labelled header actions become 44 px icon buttons (the label stays as the accessible name) |
| Bottom navigation | 5 items + raised QR; hidden while the on-screen keyboard is open (`html.kb-open`) |
| Toasts | above the bottom bar, never over the title; hidden on the projector |
| Review button «وضع العرض» | 44 px circle above the bottom bar; content keeps scroll padding so it never hides the last item |
| Sheets | `max-height: 100dvh − safe top − 24 px`, own scroll |
| Organisation banner | art on the left (44 %, faded), text on the right with a bottom gradient; ≤ 360 px the art shrinks to 30 % |
| Cards, lists, inputs, selects, search, tabs (`Seg`), badges, avatars, empty / loading / error / skeleton states | unchanged from 0.15 and checked by the layout sweep |
| TOKEN Live | `.lv-*` (room code, QR, people grid, timer ring, answer tiles with shape + colour, reveal, distribution) and `.proj*` for the projector |

## Answer tiles (TOKEN Live)
Four fixed pairs of colour **and** shape so colour is never the only cue: ▲ `#B3261E`, ◆ `#1557B0`, ● `#8A5A00`, ■ `#2E7D32`; white text (contrast ≥ 4.5:1). After close: correct tile outlined with a check, others dimmed, the participant's own tile tagged «إجابتك».

## Motion and sound
Motion only to show a change (countdown, reveal, celebration); `prefers-reduced-motion` turns animations off. Sounds are original synthesized tones; group «أصوات المسابقة المباشرة» has its own switch and volume, and each competition can switch its sounds off.

## RTL
Logical properties (`inset-inline`, `margin-inline`, `text-align:start`); LTR only for numbers, phones, e-mails, usernames and the room code.

## 0.16.1 additions (from four real iPhone screenshots)

### Root cause fixed at design-system level
The section class `.sec` had the same name as the secondary-button modifier `btn sec`, so every secondary button inherited `margin-top:20px` and sat 10 px lower than its neighbour (wallet, attendance code, confirm dialogs, any `row` with a secondary button). Sections are now `.section`; no component may reuse a modifier name as a layout class.

### Tokens
| Group | Tokens |
|---|---|
| Control heights | `--ctl-h 48px`, `--ctl-h-sm 40px` |
| Touch target | `--touch 44px` (minimum 44×44 CSS px) |
| Icons | `--icon 18px`, `--icon-sm 16px` |
| Spacing | `--sp-1 4` · `--sp-2 8` · `--sp-3 12` · `--sp-4 16` · `--sp-5 20` · `--sp-6 24` |
| Animation | `--dur-1 .12s`, `--dur-2 .24s`; all motion off under `prefers-reduced-motion` |
| Viewport | `--vvh` visible viewport height (shrinks with the keyboard), `--bnav-h` measured bottom bar |

### Components
| Component | File | Rule |
|---|---|---|
| **GlobalAppHeader** (`TopBar`) | `App.tsx` | solid background (no backdrop blur, no transform — crisp text on iOS), lead · title (≤2 lines) + subtitle · actions on one centred row; actions are 44 px icon buttons up to 520 px; > 3 actions move to a second row; hairline after scrolling |
| **ButtonGroup** | `ui.tsx` + CSS | grid of equal columns: equal width, height, top, bottom, centre; one column when a label would not fit; same radius, gap and loading state |
| **InputActionGroup** | `ds.tsx` | field + buttons, same 48 px height, no margins, centred icons, unchanged on focus/loading/disabled |
| **SmartSelect / SearchableBottomSheet** | `ds.tsx` | bottom sheet on phones, dialog ≥ 700 px; title, sticky search with icon and clear, result count, photo/initials, sub-line, selected mark, virtualised list (60 px rows), empty and loading states, close; Arabic smart search (`normalizeAr`: tashkeel, tatweel, أ/إ/آ/ٱ→ا, ى→ي, ة→ه, digits); every word must match; scope applied by the caller **before** search |
| **AutoSelect** | `ds.tsx` | native select while short; SmartSelect above 8 people or 20 other options (D79) |
| **FormField** | `ds.tsx` | label + control + hint + error |
| **ResponsiveChipGroup** | `ds.tsx` | single choice chips that wrap onto rows (never cut) |
| **LoadingButton** | `loading.tsx` (`AsyncButton`) | fixed size while busy; blocks repeated taps |
| **EmptyState / ErrorState** | `ui.tsx` / `ds.tsx` | message + next action / retry |
| **FloatingAction** | `ds.tsx` + `.demo-fab` | 44 px, above the measured bottom bar, hidden with sheets or keyboard; review mode only |
| **Sheet actions** | `.sheet-actions` | primary action sticky at the bottom of a sheet above the home indicator |
| **OfflineIndicator / Sync Center** | `screens/sync.tsx` | states Online · Offline · Syncing · Synced · Pending · Conflict · Rejected · Sync failed; never blocks offline-capable functions |
| **Update banner** | `main.tsx` | shown when a new build takes over |

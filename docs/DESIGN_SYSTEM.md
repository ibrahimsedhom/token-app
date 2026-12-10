# TOKEN Design System — 0.16.0

Single source: `app/src/styles.css` (tokens in `:root`, dark theme in `:root[data-tk=dark]`) and the shared components in `app/src/ui.tsx` / `app/src/loading.tsx`. **Not a final approval** — the visual design stays open for the Product Owner's review on real devices.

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

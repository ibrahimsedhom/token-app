# Compliance matrix — 0.16.1 (two requests of 11 December 2026)

Sources (verbatim): `SPEC_0161_MOBILE_FIXES.md` (with four iPhone screenshots in `docs/ux/0161/`) and `SPEC_0161_OFFLINE_FIRST.md`. Status: **Done** · **Partial** (stated limit) · **Design** (document only, by request) · **Not possible here**.

## A. Critical Mobile UI Fixes & Smart Searchable Components
| § | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Attendance input alignment, `InputActionGroup`, same height/alignment, no margin/padding shifts, stable on loading/focus/disabled, paste, RTL text/LTR code, no clipping; review all Input+Button groups | Done | root cause `.sec` collision removed for every secondary button; G2, G3. Other input+button rows benefit from the root-cause fix; the attendance row and SmartSelect fields use the component |
| 2 | SmartSelect / SearchableSelect: bottom sheet on mobile, dialog on large screens, title, sticky search, icon, clear, count, photo, name, class, selected mark, scroll, empty, loading, close | Done | `ds.tsx`; S1, S4 |
| 2 | Arabic smart search (first/full/part/multi-word, tashkeel, tatweel, alef forms, ى/ي, username when permitted, stored name unchanged) | Done | S2, S3; usernames searchable only in admin pickers (`personItem(..., true)`) |
| 2 | Security & scope (scope before search, no cross-church/service leaks, minimal data) | Done | callers pass scoped lists; S1 (only this class, not yet registered) |
| 2 | Performance 10 / 100 / 1,000 / 10,000, virtualised, no freezing | Done | S5 (≤ 40 rows rendered) |
| 2 | Global reuse (members, servants, class/family/service admins, church, service, family, class, competition officials, transfers, participants, trips/activities, finance beneficiaries) | Partial | People pickers converted: manual attendance, score rules member, family admin, new admin, account compare, permission simulator user, backup admin, event collectors, eligibility exceptions, member transfer, family responsibles, class admins, coordinator, export member, Super Admin staff/officials; church/service/family/class/event pickers use `AutoSelect` (searchable above 20). Not yet converted: some class/family filter selects in exceptions/ops screens and team assignment (short lists) |
| 3 | Manual attendance sheet (SmartSelect, search, no clipped arrow, label alignment, reasons fully visible, wrapping chips, «أخرى» with text, sticky button, safe area, keyboard, no double registration, rules kept) | Done | M1–M4 |
| 4 | Wallet ButtonGroup (equal width/height/top/bottom/centre, gap, radius, icon, loading) + inspect computed styles | Done | root cause measured (`margin-top:20px`); G1, G5 |
| 5 | Premium waiting room: cover, title, live status, code, counts, animated indicator, avatars, cards, connection, ready, host, ready button, exit, encouragement, countdown, sounds, reduced motion; simulated participants labelled; no host tools; name privacy; three interfaces; no fake connection | Done | W1–W4 |
| 6 | GlobalAppHeader (safe area, status bar, height, padding, alignment, RTL, long titles, subtitle, logo, notifications, primary action, back, sticky, scroll, blur, backdrop, z-index, transforms) — all screens/roles | Done | `TopBar` used by every screen; member home header uses the same class; G4 |
| 7 | Floating elements & bottom navigation (no overlap, safe area, keyboard, review mode separate, scroll space) | Done | G6 + 0.16.0 UX2/UX5/UX6 |
| 8 | Design system components and tokens, 44×44 touch targets, identity unchanged | Done | `docs/DESIGN_SYSTEM.md` §0.16.1 |
| 9 | Visual regression tests (rects ±1 px, overflow, clipping, overlap; SE, 13/14, 15/16 Pro, Pro Max, Android S/M/L, tablet, desktop, portrait, landscape; light/dark, RTL, large text, keyboard, search in sheet; Chromium + WebKit) | Done / Partial | `accept_v161` on 13 viewports + `accept_v16` on 11; dark (G4), large text (G5), keyboard (S4). WebKit: `.github/workflows/webkit.yml` on GitHub Actions (result reported in the delivery message); not an iPhone |
| 10 | Screenshot evidence Before/After for the listed screens; no claim of matching the original environment | Done | `docs/ux/UX_SCREENSHOT_REPORT_0161.md` |
| 11 | Keep 958 checks, add new, update docs, same repo/artifact/Pages/main, SHA + CI + deployment, verify published file | Done | `docs/TEST_REPORT.md`; delivery message |
| 12 | Acceptance criteria | Done with the limits above | — |

## B. Mandatory Offline-First Architecture
| § | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Offline operation list | Design + Partial simulation | `OFFLINE_FEATURE_MATRIX.md`; simulated: open app, QR + manual attendance, member search, wallet view, cash request pending, individual daily competition (existing) |
| 2 | Local database (SQLite, Drift, SQLCipher; durability cases) | Design | `LOCAL_DATABASE_DESIGN.md` |
| 3 | Sync engine (outbox, incremental/delta, push/pull, retry, backoff, idempotency, unique ids, conflicts, versions, checkpoints, transactions, foreground/background/manual) | Design + simulation of outbox, ids, idempotency, retry, partial failure, auto/manual sync | `SYNC_ENGINE_SPECIFICATION.md`; O1–O7, O10 |
| 4 | Duplicate prevention (two devices, one attendance, one reward, audit, no doubled balance) | Done (simulated) | O3, O5, O10 |
| 5 | Financial integrity (confirmed / cached / pending / rejected / server-verified; no double spending; offline requests pending) | Design + simulation (confirmed vs pending in wallet, server re-check) | O8, O9; `CONFLICT_RESOLUTION_POLICY.md` |
| 6 | Offline security list | Design | `OFFLINE_SECURITY.md` (not implementable in a browser prototype) |
| 7 | Offline UI/UX: indicator, Sync Center, all states, last sync, pending count, details, manual sync, rejected reasons, stale warning, readiness; no blocking error | Done | `screens/sync.tsx`; O4, O12, O14 |
| 8 | TOKEN Live: online, local network, offline individual; no claim of sync without connection | Done (setting + warning + design) | O13; `REALTIME_ARCHITECTURE.md` §12a |
| 9 | Test scenarios (24 h, week, 1,000 ops, multi-device, repeats, close before sync, cut during sync, permission change, suspension, clock skew, conflicts, repeated cash requests, storage full, partial failure, recovery) | Partial (simulated) | `OFFLINE_TEST_PLAN.md` maps each to a run prototype test or a planned production test |
| 10 | Prototype integration: same artifact/repo, interactive simulation, Online/Offline switch in review mode, scenario offline → close → reopen → sync; docs; 7 documents; master spec; honest difference | Done | review-mode panel «الشغل من غير نت»; O1, O2, O5; `docs/freeze/PRODUCT_SPECIFICATION.md` §5a |

New Product Owner decisions D77–D79 (`docs/PRODUCT_DECISIONS.md`). No approved decision changed. No backend or Flutter work started.

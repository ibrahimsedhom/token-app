# Test Report — TOKEN 0.10.0 (Preview 10)

Executed on 4 December 2026 against the final single-file build (`index.html`, same file as GitHub Pages and the artifact), headless Chrome via Playwright, viewport 400×860 (phone).
All results below come from runs that actually executed. Nothing is reported as passed without being run.

## Results (final regression on the published build)
| Suite | Category | Checks | Result |
|---|---|---|---|
| `smoke.py` | Smoke — every role signs in, main screens render, no page errors | all screens | **No errors** |
| `routes.py` | Route sweep — every route for every role, access refusals | all 84 routes | **No errors** |
| `flows.py` | End-to-end user flows (booking, payment, approval, withdrawal…) | 30 | **30 passed, 0 failed** |
| `edge.py` | Edge cases & validation | 39 | **39 passed, 0 failed** |
| `images.py` | Images, branding, uploads, crops | 46 | **46 passed, 0 failed** |
| `accept.py` | Acceptance 0.5–0.6 (hierarchy, transfers, promotion, migration from 0.5.0) | 65 | **65 passed, 0 failed** |
| `accept_comp.py` | Daily competition | 55 | **55 passed, 0 failed** |
| `accept_exc.py` | Member exceptions & booking eligibility | 57 | **57 passed, 0 failed** |
| `accept_org.py` | Structures, registration approval, attendance correction | 57 | **57 passed, 0 failed** |
| `accept_pa.py` | **New** — individual permissions, sessions, versioned rules, settlement authority, voluntary tokens, migration 0.9→0.10 | 45 | **45 passed, 0 failed** |
| `accept_live.py` | **New** — Competition Centre, TOKEN Live, per-family competition settings | 46 | **46 passed, 0 failed** |
| `accept_cd.py` | **New** — reading plans, pastoral review, addresses/map, data centre, accounts, invitations, exports, notifications/devices, updates | 54 | **54 passed, 0 failed** |
| **Total scripted checks** | | **494** + smoke + route sweep | **0 failures** |

## Categories (kept separate as requested)
- **[UI]** checks drive the interface (clicks, typing, navigation) and then read the visible page and/or the saved state.
- **[LOGIC]** checks call the real engine code inside the page (`window.__tokenPA`, `__tokenLive`, `__tokenPlans`, `__tokenOps`, …) or inspect the saved state.
- **Timing** checks for TOKEN Live use real wall-clock time with short custom durations (5–15 s) and the labelled simulated clock offset.
- **Migration** checks downgrade saved data to the previous storage version and confirm it is migrated without reset (0.5.0 → 0.10, 0.6 → 0.10, 0.8 → 0.10, 0.9 → 0.10).

## Mapping to the mandatory test areas (§159)
| Area | Covered by |
|---|---|
| Permission precedence, Deny over Allow, expiry, self-escalation, cross-family, protected/financial, delegation limits, last General Admin, preview, audit, runtime enforcement | accept_pa P1–P18 |
| Registration default and routing | accept_pa G1, accept_org G1–G7 |
| Attendance sessions for eligible families/classes, open/close, duplicates | accept_pa S1–S5 |
| Correction window, approval after close, exact reversal, reconciliation | accept_org A1–A12 |
| Final waiver authority | accept_pa R1–R3, accept_org A6 |
| Voluntary tokens for exempt members, never automatic | accept_pa V1–V2, accept_exc |
| Versioned rules, rule version on transactions, prospective change, conflicts, family rules, limits, annual cap, no transfers | accept_pa T1–T13 |
| Daily Quiz preserved | accept_comp K1–K33, accept_live L1 |
| Live wizard, publish blocked without model answers, review/approve | accept_live L3–L8 |
| Waiting room, existing accounts (no PIN/QR), simulated participants labelled | accept_live L9–L10 |
| Synchronized timer, no reveal while accepting, lock at expiry, no early next question, pause/resume, skip with reason, host-paced, auto start at scheduled time, late join on/off, reconnecting | accept_live L11–L22, L34–L38 |
| Grading (correct → time → shared), points ≠ tokens, rewards via rule engine once, no duplicate publish, regrade with reversal | accept_live L23–L28, L31–L33 |
| Winner celebration (trophy, confetti, counter, sound, replay), reduced motion, non-winner encouragement | accept_live L29–L30, L39–L40 |
| Cancel and notify; per-family settings; Daily Quiz per family | accept_live L41, F1–F4 |
| Reading plans (schedules, model answers, rewards in the Bible cap, future items, reminders, progress) and pastoral review | accept_cd C1–C13 |
| Addresses: search, permission denied, offline, pasted link, private access, visit, audit | accept_cd D1–D9 |
| Data migration: mapping, validation, duplicates, existing accounts, results, retry | accept_cd D10–D14 |
| Bulk provisioning with single-use links, no plaintext passwords, simulated bulk sending, failures, copy, activation once, expiry, sign-in | accept_cd D15–D22 |
| Exports: sensitive warning, clipboard fallback, audit, no passwords, printable view, permission | accept_cd D23–D28 |
| Notifications: device registration, permission, lock-screen privacy, preferences, multiple devices, deep-link re-check | accept_cd D29–D32 |
| Updates: patch available, download, deferred during payment, applied, optional store update, failure/retry, technical permission, minimum version | accept_cd D33–D40 |
| Regression of everything before 0.10 | smoke, routes, flows, edge, images, accept, accept_comp, accept_exc, accept_org |

Note: the numbered list of 60 tests in §159 was not available in full in the working session when this report was written, so the mapping above is by area. Please point out any numbered test that is not covered and it will be added.

## Changes to older tests in this round (and why)
- Storage key `token-demo-v8` → `token-demo-v9` and version checks 8 → 9 (new storage version with migration).
- accept_org A6: family admins no longer finally waive a reconciliation difference (§142). The test now checks the settlement request and the General Admin's final waiver.
- accept_comp K27: the competition screen title is now «مركز المسابقات».

## Visual review
Screenshots of the new screens (permissions centre, rules + simulator, sessions, plan detail, member plan, pastoral review, address, data centre, accounts, export, devices, updates, live wizard, versions, member home, family competition settings, live waiting room, countdown, question cards, submitted, feedback) were reviewed on a phone viewport. No layout breakage was found. A full dark-mode screenshot sweep of every new screen was **not** completed (listed in `PRODUCT_GAPS.md`).

## Not tested / not possible here
Real multi-device synchronization, real push notifications, real maps, WhatsApp delivery, store/code-push updates, payments, and server security — all deferred to production.

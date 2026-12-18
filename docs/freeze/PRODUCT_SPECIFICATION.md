# TOKEN — Product Specification (design freeze 0.14.1)

> **Superseded for production (0.17.0, 18 Dec 2026):** the consolidated engineering freeze is `docs/production/FINAL_PRODUCT_SPECIFICATION.md` (baseline 0.16.1: 120 routes, 110 permissions, D1–D79, multi-church with tenant isolation). This file is kept as history; where it disagrees (e.g. «one church per deployment», 107 permissions, 99 routes), the 0.17.0 documents win.

Authoritative consolidated specification of the frozen functional design. It supersedes `docs/TOKEN_MASTER_SPEC.md` (0.11). Source texts are archived verbatim in `docs/requirements/`; the requirement-by-requirement index is `docs/requirements/MASTER_REQUIREMENTS_INDEX.md` (95 groups). Business rules: `BUSINESS_RULES.md`; money and tokens: `FINANCIAL_TOKEN_RULES.md`; states: `WORKFLOWS_STATE_TRANSITIONS.md`.

## 1. Product and scope
- Church service app for **كنيسة القديسة دميانة بالهرم**: one church per deployment, several families (services), classes, servants and members. Arabic, right-to-left, Egyptian Arabic copy, light and dark themes.
- Members earn **tokens** for attendance and participation and use them (1 token = 1 EGP in booking arithmetic) with cash to book trips and events. Tokens never expire and cannot be transferred. No permanent rankings, no member classification, no spiritual scores.
- The prototype is a design artefact: fictional data, browser-local state, simulated integrations. Production behaviour is specified here; production engineering has not started.

## 2. Roles
General Admin (أمين عام الخدمة) · Family Admin (أمين أسرة) · optional Class Admin (أمين فصل) · optional Servants Coordinator (أمين الخدام) · Servant (خادم) · Member (مخدوم) · delegated Competition Official (مسؤول المسابقات) · delegated Payment Collector (مسؤول التحصيل) · technical Release Manager (individual permission `releases.manage`). Matrix: `docs/PERMISSIONS_MATRIX.md` (107 permissions).

## 3. Modules (frozen)
| Module | Summary | Main screens |
|---|---|---|
| Organization | Church → families → classes (or class-less family) → servants and members; per-family structure, registration and correction policies; assignments (primary / additional / temporary) with history; transfers, promotions, graduation, archive/restore | `a-service`, `k-org`, family/class screens |
| Permissions | Role templates + responsibility bundles + custom responsibilities + individual overrides (inherit/allow/deny, expiry, scope, reason); one central authorization engine; simple mode (presets) and advanced mode on the same engine; D60 default per role, remembered per user | `k-roles`, `k-perms--id` |
| Accounts | Single-use purpose-bound activation (default 72 h) and reset (30 min) links; never plaintext passwords in messages or exports; suspension; delegated recovery; closure request → settlement pending → final closure (D58) | `k-accounts`, `x-activate` |
| Attendance | Sessions with time window, rotating QR (30–60 s) and manual entry, open/close/reopen (48 h), corrections with exact reversal, offline queue with review of suspicious scans | servant/admin attendance screens |
| Token rules | Versioned rules per activity with amount, method, conditions, scope, effective dates, frequency and amount limits, approval flag, simulator; precedence class → family → church | `a-rules`, rule editor |
| Wallet and ledger | Append-only ledger; reversals and reconciliation; withdrawals (cash-out) by quarter; budget alerts | member wallet, `a-finance` |
| Events and bookings | Trips, summer events, conferences, seasons; capacity, waitlist, deadlines, minimum token share, attendance condition, refund schedule; cash / InstaPay evidence; per-class designated collectors with backup; approvals routed to the class collector | event screens, `s-bookings`, approvals |
| Member exceptions | Attendance and/or token exemptions with reason, duration and approval; exempt members pay fully in cash; optional voluntary token use | profile switch, `k-exc` |
| Competitions | Daily quiz (bank, versions, import/export, schedule, attempts, grading, publication, regrade); TOKEN Live (wizard, waiting room, synchronized timers, host control, grading, celebration, regrade); TOKEN Teams; question types incl. complete-the-verse drafts (D62); Smart Practice without tokens | `c-*`, `m-practice` |
| Reading plans and pastoral care | Bible reading plans with model answers, reminders and progress; absence alerts (3 weeks servants, 4 weeks family admin); follow-ups with edit history; pastoral visits (schedule, outcome, next follow-up, audited navigation) | `k-plans`, member profile, `k-visit` |
| Data management | Database-first import of members, servants, families, classes and assignments with mapping, validation, correction before import and results; bulk provisioning with username patterns | `k-data`, `k-accounts--bulk` |
| Communication | Invitations and WhatsApp distribution centre (recipients, filters, preview, confirmation, simulated queue); **D64 mandatory recorded opt-in** per recipient and category; self-service consent | `k-invites`, `x-consent` |
| Addresses and locations | Structured addresses (country … postal code, configurable lists, optional coordinates), simulated map picker, church / family / event locations; no tracking, no map of members' homes | `x-address`, `k-locations` |
| Exports | 18 datasets, field selection, filters, CSV / genuine XLSX / browser print-to-PDF / technical JSON (D61), audited, formula-injection guard | `k-export` |
| Notifications and devices | Permission, devices (max per settings), category preferences with church defaults, lock-screen privacy, deep links re-authorized | `x-devices` |
| Updates and releases | Patch / store / backend-configuration releases, rollout, rollback; client states incl. offline, restart required, completed; never interrupts critical work | `x-updates`, `k-versions` |
| Settings | Rules settings and the ten-section operations settings centre (§100) with defaults, validation, preview, audit and reset | `a-rules`, `k-settings` |
| Review support | Scenario centre: 30 §101 scenarios, role review centre (§260), demo accounts | `x-demo`, `x-states` |

## 4. Approved product decisions
All decisions with their status and tests: `docs/PRODUCT_DECISIONS.md` (baseline table, D1–D66, D58/D60–D64 approved/selected). In-app decision centre mirrors them.

## 5. Non-functional design requirements
RTL, light/dark, large text, 44 px touch targets, safe areas, keyboard-aware forms, pull-to-refresh, tablet layout, loading / empty / error / offline states on every data screen, sound and vibration preferences, no horizontal overflow at 320–768 px (automated), fictional data only, privacy of minors (addresses, photos with consent, practice details private, follow-ups restricted).

## 5a. MANDATORY architectural requirement — Offline-First (added 11 Dec 2026, 0.16.1)
The church building has **no internet and no mobile coverage**. Offline-First is therefore a **mandatory architectural requirement for the whole of TOKEN**, not an optional feature (source: `docs/requirements/SPEC_0161_OFFLINE_FIRST.md`, verbatim). Admins, family admins, servants and members must be able to use the functions their permissions allow **without internet, without a router and without a local server** for individual operations: open the app after an earlier sign-in, local session check, QR and manual attendance, search members and servants, follow-ups, assessments, allowed data edits, activities, token rewards as pending operations, pre-loaded content and pre-loaded individual competitions. Core functions never depend on a live API call. Data is synchronised before entering the church according to the user's scope only; operations are kept in a persistent encrypted outbox until the server confirms them; the server re-authorises every operation, accepts one attendance and one reward per member and session, and never treats a local balance or an offline cash request as final. Design: `docs/OFFLINE_FIRST_ARCHITECTURE.md`, `SYNC_ENGINE_SPECIFICATION.md`, `LOCAL_DATABASE_DESIGN.md`, `CONFLICT_RESOLUTION_POLICY.md`, `OFFLINE_SECURITY.md`, `OFFLINE_FEATURE_MATRIX.md`, `OFFLINE_TEST_PLAN.md`. The prototype only **simulates** this in one browser (see those documents for the honest difference). Live multi-device competitions need a shared connection (internet or a local network); individual competitions run offline after pre-loading.

## 6. Out of scope of the frozen design
Online card payments, real external providers, AI provider integration, multi-church tenancy, permanent leaderboards. Any of these needs a new Product Owner decision.

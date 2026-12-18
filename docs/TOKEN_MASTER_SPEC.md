# TOKEN — Consolidated Master Specification (as implemented in Preview 11, 0.11.0)

> **Superseded** by `docs/freeze/PRODUCT_SPECIFICATION.md` (design freeze 0.14.1), which is itself superseded for production by `docs/production/FINAL_PRODUCT_SPECIFICATION.md` (0.17.0). Kept for history.
>
> **Mandatory architectural requirement (11 Dec 2026):** TOKEN is **Offline-First** — see `docs/freeze/PRODUCT_SPECIFICATION.md` §5a and `docs/OFFLINE_FIRST_ARCHITECTURE.md`.

This file consolidates what the Product Owner's specification documents ask for (original requirements and owner corrections, Master Specification §1–83, Addenda §102–115 and §116–135, Final Completion prompt §136–160, Final Master Audit §161–195; the texts are in `docs/requirements/` — §84–101 is missing and listed as such) into one reference, written in the team's words. The Product Owner's original documents remain the authority; where this file and the originals differ, the originals win.

## Phase and constraints
- **Design-first phase only.** No real Flutter, backend, database, production authentication, payments, WhatsApp API, file storage or infrastructure.
- Fictional data only; no real personal data, credentials, photos or payment evidence in the public repository.
- Existing local prototype data is migrated, not reset (current storage: `token-demo-v10`, with one-time migrations recorded in the saved data).
- Browser-local behaviour never represents multi-device production synchronization.
- No final approval is declared on the Product Owner's behalf.

## Product
Church youth-service app for كنيسة القديسة دميانة بالهرم (one church, several families). Members earn tokens for attendance and participation and use them (1 token = 1 EGP) to book trips/events with a minimum token share and cash for the rest. Tokens never expire and cannot be transferred.

## Organization (§7–10, §116–126)
Church → General Admin → families → classes (or a family without classes) → servants and members. Optional class admin and servants coordinator per family. Each family chooses its structure, registration policy (approval by default, or direct) and attendance-correction policy.

## Permissions (§11–12, §136–139)
Role templates + responsibility bundles + custom responsibilities + **individual overrides** (inherit / allow / deny, expiry, family scope, reason). Deny wins. Protected financial and administrative permissions only by the General Admin. No self-escalation, no cross-family changes, no delegation beyond own authority, the last General Admin keeps permission management. Every change previewed and audited.

## Attendance (§24–26, §131–133, §141)
Sessions for eligible families/classes with time window and optional token rule; QR and manual registration; open/close; cancel and correct with exact token reversal; 48-hour window while open (per family), afterwards through approval; reconciliation when tokens were already used; final waiver by the General Admin or delegated financial authority.

## Token rules (§27–29, §144–145)
Versioned rules per activity: amount, method, conditions, families/classes, effective dates, daily/weekly/monthly/quarterly/yearly limits, approval flag, status, history, simulator. The original rule set is version 1. Each reward stores rule id and version. Changes apply prospectively. Annual cap ≈ 4000 tokens.

## Bookings and finance (original requirements)
Eight booking states; minimum token percentage (25% default); payment approval separate from booking; quarterly withdrawals with a 1000 minimum; budget 200k expected / 300k ceiling with alerts at 70% and 90%; refunds by schedule.

## Member exceptions (§102–115, §143)
Attendance and/or token exemptions with reasons, durations and approvals; exempt members pay fully in cash; voluntary token use (any whole amount from 0 to the allowed maximum, rest in cash) only if the policy is approved; never automatic deduction.

## Competitions (§33–45, §146–151)
**Competition Centre** with the **Daily Quiz** (bank, import, schedule, attempts, grading, publish, regrade, per-family settings) and **TOKEN Live**: 6-step wizard, state machine (Draft → Pending Review → Approved → Scheduled → Waiting Room Open → Starting Countdown → Live ⇄ Paused → Grading → Finished → Results Published; Cancelled; Archived), waiting room, synchronized per-question timers, host control centre, grading by correct answers then speed then shared rank, points separate from tokens, rewards through the rule engine, winner celebration and non-winner encouragement, regrading with reversals, no permanent ranking.

## Reading plans and pastoral care (§31–32, §152)
Daily/weekly/monthly Bible reading plans for families or classes, optional questions with model answers, reminders, progress, rewards inside the original Bible limits; pastoral review of absences, follow-up logs and members behind in reading.

## Data, accounts and communication (§22–23, §87–101, §153–156)
Structured addresses with a map (search, current location on request, pin, pasted link, permission/offline states, private access, pastoral visit, no tracking). Data Management Centre for migrating records from the existing church database. Bulk account provisioning with single-use expiring activation links. Invitations & WhatsApp centre (templates, preview, copy, manual share, simulated bulk send, failures, retry). Exports (directories and reports; CSV / printable PDF / JSON; clipboard fallback; sensitive exports audited). Notifications (permission, devices, preferences, deep links re-authorized, lock-screen privacy). App updates (Shorebird-style patches, store updates, minimum version, failure/retry, no interruption of active work) and a separate technical release permission.

## Authorization (§167–170)
One central `authorize(actor, permission, resource)` engine (`app/src/engine/authz.ts`). Resource = family, class, member, competition or account. Overrides are keyed by permission + scope; a scoped Deny blocks only in its scope; family admins scope overrides to their own families. «الأدوار والصلاحيات»: custom roles, duplicate, compare, copy permissions, bulk changes, remove/restore overrides, simulator, history, impact preview, protected invariants.

## Accounts (§171–177)
«إدارة الحسابات»: account status, unique activation invitations (72 h proposed), password reset links (30 min proposed), single use, purpose-bound, reissue revokes, WhatsApp templates (opening WhatsApp is not delivery), delegated recovery (servant requests, class/family admin issues, privileged accounts only by the General Admin), suspension/reactivation, session revocation, forgot-password with a neutral answer and rate limit, change password, link result screens. Passwords are never shown or exported. See `ACCOUNT_SECURITY.md`.

## Financial integrity (§178–182)
Unified correction engine (exact transaction, idempotent, partial reversal + reconciliation, never negative, never deletes). Rule precedence class → family → church; same-level overlap rejected (including partial); explicit disabled activity and zero reward never fall back; same-day edits keep valid ranges; amount caps separate from frequency limits; source-specific idempotency. Original reward values audited. Account deletion goes to the member's family admin and never forfeits the balance automatically.

## Smart competitions (§183–192)
Separate competition permissions with family scope on every mutation; simulated participants outside real ranking and rewards; no winner with zero correct; scoring modes frozen at start; split-view demo; quality check; question bank statistics; grading contracts per question type; smart assistant as a labelled deterministic simulation that needs human review; TOKEN Teams with fair normalized scoring and 5 tokens per winning member through the rule engine; Smart Practice without tokens; per-question analytics without leaderboards; approved celebration text. See `SMART_COMPETITION_ARCHITECTURE.md`.

## Remaining modules (§193)
Staff member profile with tabs; reading-plan model answers validated on every save of an active plan; absence alerts at 3 weeks (servants) and 4 weeks (family admin), never to the member; QR rotation 30–60 s; offline queue with retry and manual review of suspicious scans; import authorization on the destination and the matched member, external ids, shared guardian numbers; 18 export datasets with permissions, date filters, row count, no silent limit, formula-injection protection; CRUD matrix; Mobile Review Center.

## Deliverables (§157–160, §194–195)
Financial and UX audit, gap analysis, executed tests, documentation in `docs/`, published prototype (GitHub Pages + artifact), and a final report. Final design approval belongs to the Product Owner.

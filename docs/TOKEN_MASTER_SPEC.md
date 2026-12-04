# TOKEN — Consolidated Master Specification (as implemented in Preview 10)

This file consolidates what the Product Owner's specification documents ask for (Master Specification §1–83, Addenda §102–115 and §116–135, Final Completion prompt §136–160) into one reference, written in the team's words. The Product Owner's original documents remain the authority; where this file and the originals differ, the originals win.

## Phase and constraints
- **Design-first phase only.** No real Flutter, backend, database, production authentication, payments, WhatsApp API, file storage or infrastructure.
- Fictional data only; no real personal data, credentials, photos or payment evidence in the public repository.
- Existing local prototype data is migrated, not reset (current storage: `token-demo-v9`).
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
Attendance and/or token exemptions with reasons, durations and approvals; exempt members pay fully in cash; voluntary token use (0/100/200 + cash) only if the policy is approved; never automatic deduction.

## Competitions (§33–45, §146–151)
**Competition Centre** with the **Daily Quiz** (bank, import, schedule, attempts, grading, publish, regrade, per-family settings) and **TOKEN Live**: 6-step wizard, state machine (Draft → Pending Review → Approved → Scheduled → Waiting Room Open → Starting Countdown → Live ⇄ Paused → Grading → Finished → Results Published; Cancelled; Archived), waiting room, synchronized per-question timers, host control centre, grading by correct answers then speed then shared rank, points separate from tokens, rewards through the rule engine, winner celebration and non-winner encouragement, regrading with reversals, no permanent ranking.

## Reading plans and pastoral care (§31–32, §152)
Daily/weekly/monthly Bible reading plans for families or classes, optional questions with model answers, reminders, progress, rewards inside the original Bible limits; pastoral review of absences, follow-up logs and members behind in reading.

## Data, accounts and communication (§22–23, §87–101, §153–156)
Structured addresses with a map (search, current location on request, pin, pasted link, permission/offline states, private access, pastoral visit, no tracking). Data Management Centre for migrating records from the existing church database. Bulk account provisioning with single-use expiring activation links. Invitations & WhatsApp centre (templates, preview, copy, manual share, simulated bulk send, failures, retry). Exports (directories and reports; CSV / printable PDF / JSON; clipboard fallback; sensitive exports audited). Notifications (permission, devices, preferences, deep links re-authorized, lock-screen privacy). App updates (Shorebird-style patches, store updates, minimum version, failure/retry, no interruption of active work) and a separate technical release permission.

## Deliverables (§157–160)
Financial and UX audit, gap analysis, executed tests, documentation in `docs/`, published prototype (GitHub Pages + artifact), and a final report. Final design approval belongs to the Product Owner.

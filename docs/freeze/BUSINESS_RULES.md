# TOKEN — Business Rules (design freeze 0.14.1)

> **0.17.0 note:** BR-O1 «one church per deployment» is replaced by multi-church with strict tenant isolation (D67–D72) — see `docs/production/FINAL_PRODUCT_SPECIFICATION.md` §8. All other rules stay valid.

Each rule is enforced by the prototype's store/engine (not only the screen) and covered by an executed test listed in `docs/TEST_REPORT.md` and `docs/ACCEPTANCE_60_MATRIX.md`. Production must enforce the same rules server-side. Money and token rules are in `FINANCIAL_TOKEN_RULES.md`.

## Organization and scope
- BR-O1 One church per deployment; families never see each other's data unless a General Admin or an explicit cross-family assignment grants it.
- BR-O2 A servant's scope is his primary class plus additional/temporary assignments (with end dates); assignments across families are refused.
- BR-O3 Transfers, promotions, graduation and archive keep the person's history, wallet and attendance; nothing is reset.
- BR-O4 Each family sets its structure (classes or not), registration policy (approval by default) and attendance-correction policy.

## Authorization
- BR-A1 One central engine decides every action from the stored records (fail closed): inactive → scope → explicit deny → explicit allow → locked/custom/responsibility/role.
- BR-A2 Deny wins; protected financial/administrative permissions only by the General Admin; no self-escalation; no delegation beyond own authority; the last General Admin keeps permission management.
- BR-A3 Simple and advanced permission modes edit the same overrides; switching mode never changes a permission (D60); presets never bypass protected permissions, scope or delegation.
- BR-A4 Every permission change is previewed with its impact and audited.

## Accounts
- BR-C1 Passwords, hashes and activation/reset secrets are never displayed after creation, sent, exported or logged.
- BR-C2 Activation and reset links are single use, purpose-bound, expiring (activation default 72 h, reset 30 min); reissuing revokes the previous link.
- BR-C3 Forgot-password answers neutrally and is rate limited.
- BR-C4 Suspension is immediate and reversible and never touches the wallet.
- BR-C5 Closure (D58): request → family-admin review → access disabled; any open financial obligation keeps the account «settlement pending»; final closure (anonymization) only after every obligation is settled; the ledger and audit history are kept.

## Attendance
- BR-T1 Attendance only inside the session's time window and eligible classes; rotating QR every 30–60 s; manual entry flagged above the configured threshold.
- BR-T2 Reopening a closed session only within 48 hours, with a reason, audited.
- BR-T3 Corrections reverse exactly the tokens of that record; when tokens were already used the remainder goes to reconciliation.
- BR-T4 Offline scans are queued and retried; suspicious scans go to manual review.

## Bookings and payments
- BR-B1 Booking needs open registration, capacity (else waitlist), the attendance condition (unless exempt) and at least the minimum token share (default 25 %).
- BR-B2 Payment approval is separate from booking approval and is routed to the event's designated collector for the member's class (with backup).
- BR-B3 InstaPay evidence is an uploaded image; a reused payment reference is flagged.
- BR-B4 Unpaid bookings past the payment deadline are cancelled automatically when the event setting says so; refunds follow the event's refund schedule.
- BR-B5 A finalized payment or booking transaction is never silently edited or deleted.

## Member exceptions
- BR-E1 Attendance and/or token exemptions need a reason, a duration and an approval; they can be revoked and restored with a reason (audited).
- BR-E2 Exempt members may book without the attendance condition and pay fully in cash; voluntary token use only when the church policy enables it, in whole amounts, never automatic.

## Competitions and practice
- BR-Q1 Competition permissions are separate and family-scoped; simulated participants never enter real rankings or rewards; nobody wins with zero correct answers.
- BR-Q2 Grading: correct answers, then speed, then shared rank; scoring mode frozen at start; results and answers shown after closing (default `after_close`).
- BR-Q3 Regrading goes through the unified correction (already-spent rewards → reconciliation).
- BR-Q4 Complete-the-verse questions are drafts until the source is approved, the reference is valid, the model answer is reviewed and usage rights are confirmed (D62/§256); drafts never reach competitions or Smart Practice. No Bible text is fabricated or stored.
- BR-Q5 Smart Practice never writes to the ledger; staff see only a summary for members in their scope; questions and answers stay private (D63).
- BR-Q6 Question edits keep versions with reasons; a version can be restored; used questions show where they were used.

## Pastoral care, addresses and visits
- BR-P1 Absence alerts go to servants after 3 weeks and to the family admin after 4 weeks, never to the member.
- BR-P2 Follow-up notes keep an edit history; sensitive notes are restricted.
- BR-P3 Home addresses and coordinates are visible only to the member and authorized staff in scope (`members.address`, and the «who sees addresses» setting); no tracking, no background location, no map of members' homes.
- BR-P4 Visits are planned (today or later), cancelled only with a reason, completed with an outcome and optional next follow-up (after the visit); opening navigation to a home is audited.

## Data, exports and communication
- BR-D1 Imports validate scope, families, classes, phones (normalized), dates, duplicates (a shared guardian phone is not a duplicate) and cross-family assignments; the store re-validates everything at confirmation; nothing is overwritten silently.
- BR-D2 Provisioning never recreates an existing active account and never resets wallets or attendance; usernames follow the configured pattern and must be unique.
- BR-D3 Exports use whitelisted fields; sensitive fields need `export.sensitive`; technical JSON needs `data.import` and `export.data` (D61); every export is audited; spreadsheet formula injection is neutralized.
- BR-D4 WhatsApp (D64): only recipients with recorded opt-in for that message category (and the guardian's, for members with a guardian) may receive TOKEN-initiated WhatsApp messages; checked before every individual, bulk, retry, resend and manual hand-off, immediately before each send; no consent from phone numbers, accounts or earlier invitations; refusal/withdrawal cannot be overridden by any administrator; decliners keep full access.
- BR-D5 Opening WhatsApp or "sent" is never treated as delivery or activation; activation counts only when the person sets a password.

## Notifications, devices, updates
- BR-N1 Deep links re-check authorization when opened; lock-screen previews hide private details.
- BR-N2 A user's own notification choices win over church defaults.
- BR-N3 Device registrations are limited per account (setting); logout revokes the device's notifications.
- BR-U1 Optional updates wait for a safe moment and never interrupt a competition attempt, attendance scanning, payment upload, booking or unsaved form; a minimum supported version forces a store update.

## Settings
- BR-S1 Church-wide operational settings are saved only by the General Admin, validated, previewed, audited and resettable; the consent requirement is not a setting.

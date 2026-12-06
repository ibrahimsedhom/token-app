# CRUD Matrix — TOKEN 0.13.0 (prototype, entity-by-entity audit §227)

Legend: ✓ implemented · ◐ partial (see notes) · — not applicable by design · ✗ gap.
"Archive" means a status change that hides the record but keeps it (deactivate, close, revoke, cancel).
Financial and historical records are **never hard-deleted**. Corrections are new records that reference the original.

| Entity | Create | List | View | Search | Filter | Edit | Archive | Restore | Delete policy | Permission(s) | Dependency validation | Audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Member | ✓ | ✓ | ✓ (tabs) | ✓ | ✓ class/status | ✓ | ✓ deactivate/suspend | ✓ reactivate | Deletion request → review → close (anonymize, keep ledger) | `members.class`, `members.all`, `accounts.*`, `accounts.delete.review` | Close refused with open bookings/withdrawals/reservations | ✓ |
| Staff (servant/admin) | ✓ | ✓ | ✓ | ✓ | ✓ role | ✓ | ✓ deactivate/suspend | ✓ | No hard delete; last General Admin protected | `users.manage`, `accounts.suspend` | Last-admin guard; scope | ✓ |
| Family | ✓ | ✓ | ✓ | — | — | ✓ | ✓ | ✓ | Archive only | `struct.manage` / `org.manage` | Families with classes/members keep history | ✓ |
| Class | ✓ | ✓ | ✓ | — | ✓ family | ✓ | ✓ | ✓ | Archive only | `struct.manage` | Members must be moved first | ✓ |
| Attendance session | ✓ | ✓ | ✓ | — | ✓ date/status | ✓ status | ✓ close/cancel | ✓ reopen inside the 48-hour window (audited; later → attendance correction) — CR1 | No delete | `sessions.manage` | Duplicate session guard | ✓ |
| Attendance record | ✓ QR/manual/offline | ✓ | ✓ | ✓ | ✓ | — | ✓ cancel via correction | ✓ re-registration | Never deleted; cancellation reverses the exact transaction | `attendance.scan`, `attendance.manual`, `attendance.correct*` | Duplicate prevention, class check | ✓ |
| Offline scan queue item | ✓ | ✓ | ✓ | — | — | — | ✓ reject | — | Removed after sync/decision | `attendance.scan`, `attendance.manual` (review) | Suspicious → manual review | ✓ |
| Attendance correction | ✓ | ✓ | ✓ | — | ✓ status | — | ✓ reject | — | Kept | `attendance.correct.request/approve` | Approver routing | ✓ |
| Ledger transaction | ✓ (by rules) | ✓ | ✓ | — | ✓ member | — | — | — | **Never deleted**; reversal = new transaction | `ledger.reverse` | Unified correction engine, no negative | ✓ |
| Reconciliation item | ✓ (automatic) | ✓ | ✓ | — | ✓ status | ✓ settle (apply = reversal linked to the original transaction) / waive — CR4 | ✓ resolve | — | Kept | `ledger.reverse`, `reconcile.waive` (protected) | Waiver only by General Admin/delegate | ✓ |
| Token rule | ✓ | ✓ | ✓ | — | ✓ activity | ✓ (versioned) | ✓ deactivate | ✓ activate | Versions kept | `rules.configure`, `rules.family` | Same-level overlap rejected; date validation | ✓ |
| Event | ✓ | ✓ | ✓ | — | ✓ status | ✓ | ✓ close | ✓ reopen with a reason while the date is ahead — CR2 | No delete with bookings | `events.manage` | Capacity, deadlines | ✓ |
| Booking | ✓ | ✓ | ✓ | ✓ | ✓ status | ✓ status workflow (approve / pay / cancel / refund) — free edit intentionally unavailable | ✓ cancel | — | Kept; refunds are records | `events.book`, `bookings.*` | Eligibility decision snapshot | ✓ |
| Payment | ✓ | ✓ | ✓ | — | ✓ | ✓ verify/reject | — | — | Rejected kept in history | `cash.record`, finance flag | Duplicate reference | ✓ |
| Withdrawal | ✓ | ✓ | ✓ | — | ✓ | ✓ approve/reject | ✓ cancel | — | Kept | `withdraw.request`, `withdraw.approve` | Minimum, quarterly limit, hold | ✓ |
| Member exception | ✓ | ✓ | ✓ | — | ✓ | ✓ (versioned) | ✓ revoke | ✓ renew (extend) and restore a revoked one as a new version, through approval — CR3 | Kept | `members.exceptions.*` | Approval routing | ✓ |
| Exception reason | ✓ | ✓ | — | — | — | ✓ | ✓ deactivate | ✓ | Kept | General Admin | In-use reasons kept | ✓ |
| Daily competition | ✓ | ✓ | ✓ | — | ✓ calendar | ✓ before start | ✓ archive | ✓ duplicate (finished results stay read-only by design) | Results kept | `comp.manage`, `comp.approve`, `comp.publish`, `comp.results.publish`, `comp.regrade` | Quality check + model answers | ✓ |
| Question (bank) | ✓ (manual / structured import of all types / assistant draft) | ✓ | ✓ | ✓ | ✓ type/category | ✓ (version + reason) | ✓ archive | ✓ unarchive; restore any recorded version as a new version — QH1–QH5 | Archive only | `comp.manage`, `comp.import` | Model answer required; duplicates flagged | ✓ (edit, restore, import audited) |
| Live competition | ✓ | ✓ | ✓ | — | ✓ status | ✓ before start | ✓ cancel/archive | ✓ duplicate | Results kept | §184 permission set | Family scope on every mutation | ✓ (log) |
| Live team | ✓ (auto split) | ✓ | ✓ | — | — | ✓ before start | ✓ remove before start | — | Frozen at start | `comp.manage`, `comp.rewards` | Frozen after start | ✓ (log) |
| Practice record | ✓ (member only) | ✓ own history | ✓ | — | — | — | — | — | Kept privately; staff see a summary only — PH1–PH4 | `comp.take` | Never written to the ledger | — |
| Reading plan | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ pause/end | ✓ | Progress kept | `plans.manage` | Model answer must be an option; active plans re-validated | ✓ |
| Plan progress | ✓ | ✓ | ✓ | — | — | — | — | — | Kept | member | Weekly Bible cap | — |
| Pastoral follow-up | ✓ | ✓ | ✓ | — | ✓ | ✓ edit by author or family admin (earlier wording kept) + review — MP6 | — | — | Kept, private | `follow.class`, `follow.review` | Sharing on transfer needs approval | ✓ |
| Address | ✓ | — | ✓ | — | — | ✓ | — | — | Member may clear | `members.address` | Location read once on request | ✓ |
| Content / announcement | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | Archive | `content.manage` | Image consent | ✓ |
| Import run | ✓ | ✓ | ✓ | — | — | — | — | ✓ retry failed rows (idempotent by source ID) — DB5, DB6; questions: row correction + safe retry — QI7, QI8 | Kept | `data.import` | Destination **and** matched member authorization; external id idempotency | ✓ |
| Invitation / reset link | ✓ | ✓ | ✓ | — | ✓ status | — | ✓ revoke | ✓ reissue (new link) | Kept as history; secret never exported | `accounts.invite.*`, `accounts.password.reset.*` | Single use, purpose, expiry | ✓ |
| Recovery request | ✓ | ✓ | ✓ | — | ✓ status | ✓ issue/reject | ✓ reject | — | Kept | `accounts.password.reset.request/issue` | Routed to class/family admin | ✓ |
| Account deletion request | ✓ | ✓ | ✓ | — | ✓ status | ✓ approve/reject | ✓ close | — | Kept | `accounts.delete.review` | Open obligations block closing | ✓ |
| Custom role | ✓ | ✓ | ✓ | — | — | ✓ (versioned history) | ✓ deactivate | ✓ activate | Kept | `perms.manage` | Protected perms only by General Admin; impact preview | ✓ |
| Role assignment | ✓ | ✓ | ✓ | — | — | — | ✓ unassign | ✓ | History kept | `perms.manage` | Scope, expiry, no self-escalation | ✓ |
| Individual override | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ remove/expire | ✓ restore | Expired kept as «انتهت» | `perms.manage` | Delegation, protected, last admin | ✓ |
| Device / session | ✓ (sign-in) | ✓ | ✓ | — | — | — | ✓ sign out | — | Kept | owner, `accounts.devices.view`, `accounts.sessions.revoke` | — | ✓ |
| Notification | ✓ (system) | ✓ | ✓ | — | ✓ | ✓ read | — | — | Kept | owner | Lock-screen privacy | — |
| Release (Shorebird simulation) | ✓ | ✓ | ✓ | — | — | ✓ | ✓ | — | Kept | `releases.manage` | Deferred during active work | ✓ |
| Audit entry | ✓ (system) | ✓ | ✓ | ✓ | ✓ | — | — | — | Append-only | `audit.view` | — | — |
| Simulated inbox message | ✓ (system) | ✓ | ✓ | — | — | — | — | — | Demo only | public demo screen | — | — |

## Intentionally unavailable operations

| Operation | Why |
|---|---|
| Delete a ledger transaction, payment, attendance record, finalized result or audit entry | Historical and financial records stay; corrections are reversals, cancellations or new versions that point to the original (CR6) |
| Free edit of a booking's amounts | Changes go through the booking workflow (approval, payment, cancellation, refund) so every money movement is recorded |
| Return a competition with attempts to draft, or edit its questions | Finished competitions keep the exact question snapshot they were graded with (QH4) |
| Hard-delete a member | Deletion request → review → close (anonymize, keep the ledger); refused while bookings, reservations or withdrawals are open; reconciliations and cash dues stay open and recorded (CR7, CR8) |
| Reopen an attendance session after 48 hours | Late fixes use attendance corrections with approval routing |
| Reopen an event whose date has passed | Bookings for past events are not reopened |
| Restore a question version saved before 0.13 | Those history entries kept only text and type, not the full question |

## Remaining partial items

None in the CRUD audit. Production-only aspects (server storage, real files) are listed in `PRODUCTION_BACKLOG.md`.

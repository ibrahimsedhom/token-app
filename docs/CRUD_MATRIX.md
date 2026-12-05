# CRUD Matrix — TOKEN 0.11.0 (prototype)

Legend: ✓ implemented · ◐ partial (see notes) · — not applicable by design · ✗ gap.
"Archive" means a status change that hides the record but keeps it (deactivate, close, revoke, cancel).
Financial and historical records are **never hard-deleted**. Corrections are new records that reference the original.

| Entity | Create | List | View | Search | Filter | Edit | Archive | Restore | Delete policy | Permission(s) | Dependency validation | Audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Member | ✓ | ✓ | ✓ (tabs) | ✓ | ✓ class/status | ✓ | ✓ deactivate/suspend | ✓ reactivate | Deletion request → review → close (anonymize, keep ledger) | `members.class`, `members.all`, `accounts.*`, `accounts.delete.review` | Close refused with open bookings/withdrawals/reservations | ✓ |
| Staff (servant/admin) | ✓ | ✓ | ✓ | ✓ | ✓ role | ✓ | ✓ deactivate/suspend | ✓ | No hard delete; last General Admin protected | `users.manage`, `accounts.suspend` | Last-admin guard; scope | ✓ |
| Family | ✓ | ✓ | ✓ | — | — | ✓ | ✓ | ✓ | Archive only | `struct.manage` / `org.manage` | Families with classes/members keep history | ✓ |
| Class | ✓ | ✓ | ✓ | — | ✓ family | ✓ | ✓ | ✓ | Archive only | `struct.manage` | Members must be moved first | ✓ |
| Attendance session | ✓ | ✓ | ✓ | — | ✓ date/status | ✓ status | ✓ close/cancel | ◐ reopen while allowed | No delete | `sessions.manage` | Duplicate session guard | ✓ |
| Attendance record | ✓ QR/manual/offline | ✓ | ✓ | ✓ | ✓ | — | ✓ cancel via correction | ✓ re-registration | Never deleted; cancellation reverses the exact transaction | `attendance.scan`, `attendance.manual`, `attendance.correct*` | Duplicate prevention, class check | ✓ |
| Offline scan queue item | ✓ | ✓ | ✓ | — | — | — | ✓ reject | — | Removed after sync/decision | `attendance.scan`, `attendance.manual` (review) | Suspicious → manual review | ✓ |
| Attendance correction | ✓ | ✓ | ✓ | — | ✓ status | — | ✓ reject | — | Kept | `attendance.correct.request/approve` | Approver routing | ✓ |
| Ledger transaction | ✓ (by rules) | ✓ | ✓ | — | ✓ member | — | — | — | **Never deleted**; reversal = new transaction | `ledger.reverse` | Unified correction engine, no negative | ✓ |
| Reconciliation item | ✓ (automatic) | ✓ | ✓ | — | ✓ status | ◐ settle | ✓ resolve | — | Kept | `ledger.reverse`, `reconcile.waive` (protected) | Waiver only by General Admin/delegate | ✓ |
| Token rule | ✓ | ✓ | ✓ | — | ✓ activity | ✓ (versioned) | ✓ deactivate | ✓ activate | Versions kept | `rules.configure`, `rules.family` | Same-level overlap rejected; date validation | ✓ |
| Event | ✓ | ✓ | ✓ | — | ✓ status | ✓ | ✓ close | ◐ reopen | No delete with bookings | `events.manage` | Capacity, deadlines | ✓ |
| Booking | ✓ | ✓ | ✓ | ✓ | ✓ status | ◐ approve/pay | ✓ cancel | — | Kept; refunds are records | `events.book`, `bookings.*` | Eligibility decision snapshot | ✓ |
| Payment | ✓ | ✓ | ✓ | — | ✓ | ✓ verify/reject | — | — | Rejected kept in history | `cash.record`, finance flag | Duplicate reference | ✓ |
| Withdrawal | ✓ | ✓ | ✓ | — | ✓ | ✓ approve/reject | ✓ cancel | — | Kept | `withdraw.request`, `withdraw.approve` | Minimum, quarterly limit, hold | ✓ |
| Member exception | ✓ | ✓ | ✓ | — | ✓ | ✓ (versioned) | ✓ revoke | ◐ new version | Kept | `members.exceptions.*` | Approval routing | ✓ |
| Exception reason | ✓ | ✓ | — | — | — | ✓ | ✓ deactivate | ✓ | Kept | General Admin | In-use reasons kept | ✓ |
| Daily competition | ✓ | ✓ | ✓ | — | ✓ calendar | ✓ before start | ✓ archive | ◐ duplicate | Results kept | `comp.manage`, `comp.approve`, `comp.publish`, `comp.results.publish`, `comp.regrade` | Quality check + model answers | ✓ |
| Question (bank) | ✓ (manual/import/assistant draft) | ✓ | ✓ | ✓ | ✓ category | ✓ (version) | ✓ archive | ◐ | Archive only | `comp.manage`, `comp.import` | Model answer required; duplicates flagged | ◐ |
| Live competition | ✓ | ✓ | ✓ | — | ✓ status | ✓ before start | ✓ cancel/archive | ✓ duplicate | Results kept | §184 permission set | Family scope on every mutation | ✓ (log) |
| Live team | ✓ (auto split) | ✓ | ✓ | — | — | ✓ before start | ✓ remove before start | — | Frozen at start | `comp.manage`, `comp.rewards` | Frozen after start | ✓ (log) |
| Practice record | — (session only) | — | — | — | — | — | — | — | Not stored by design | `comp.take` | — | — |
| Reading plan | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ pause/end | ✓ | Progress kept | `plans.manage` | Model answer must be an option; active plans re-validated | ✓ |
| Plan progress | ✓ | ✓ | ✓ | — | — | — | — | — | Kept | member | Weekly Bible cap | — |
| Pastoral follow-up | ✓ | ✓ | ✓ | — | ✓ | ◐ review | — | — | Kept, private | `follow.class`, `follow.review` | Sharing on transfer needs approval | ✓ |
| Address | ✓ | — | ✓ | — | — | ✓ | — | — | Member may clear | `members.address` | Location read once on request | ✓ |
| Content / announcement | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ | Archive | `content.manage` | Image consent | ✓ |
| Import run | ✓ | ✓ | ✓ | — | — | — | — | ◐ retry failed rows | Kept | `data.import` | Destination **and** matched member authorization; external id idempotency | ✓ |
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

## Gaps

- Question bank edit history shows the version number but not a full diff (◐).
- Event reopen and session reopen follow existing status rules only (◐).
- Practice results are intentionally not stored. Personal practice history would need a PO decision.

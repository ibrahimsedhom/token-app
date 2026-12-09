# CRUD Matrix — TOKEN 0.14.1 (prototype, entity-by-entity audit §227, extended for §101)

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

## Added in 0.14.0 (original §89–§100)

| Entity | Create | List | View | Search | Filter | Edit | Archive | Restore | Delete policy | Permission(s) | Dependency validation | Audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Member structured address (country, postal code added) | ✓ | — | ✓ | — | — | ✓ | — | — | Removal allowed (optional data) | member self; staff with `members.address` in scope; «who sees addresses» setting | required fields from settings; postal code 5 digits; coordinates inside the demo area | ✓ sensitive |
| Servant structured address | ✓ | — | ✓ | — | — | ✓ | — | — | Removal allowed | the servant himself; General Admin | same as members | ✓ sensitive |
| Organisational location (church, family meeting place, event venue / trip destination) | ✓ | ✓ (`k-locations`) | ✓ | ✓ (picker search) | — | ✓ | — | — | Removal allowed | church: General Admin; family: its admin (`org.manage`); event: `events.manage` | label required; text or coordinates; demo area | ✓ |
| Account closure (D58, §253) | request ✓ | ✓ | ✓ (snapshot) | — | status | approve / reject; close → settlement pending; final closure | — | — | Never deleted; anonymization only at final closure after every obligation is settled | accounts.delete.review | every obligation type keeps it settlement-pending | ✓ (both steps) |
| Pastoral visit plan | ✓ | ✓ (per member) | ✓ | — | status | outcome / next follow-up | cancel (reason required) | — | Never deleted; outcome also written as a follow-up | staff with address access in scope | date today or later; next follow-up after the visit | ✓ (+ navigation access audited) |
| WhatsApp consent event (D64) | ✓ (staff in scope with source evidence; the person himself in `x-consent`) | ✓ (history per person) | ✓ | — | consent filter in the invitations centre | append a newer event (grant / decline / withdraw) | — | — | Append-only, never edited or deleted; a refusal or withdrawal cannot be overridden by staff | `accounts.bulk.invite` in scope; staff consent: the servant, his family admin or the General Admin | categories required; date not in the future; source details required for staff; withdraw only what is granted | ✓ |
| Operational settings (§100) | — | ✓ | ✓ | — | section | ✓ | — | reset to default | — | view: `rules.configure`; save/reset: General Admin | per-setting validation | ✓ |
| Release of kind «backend configuration» | ✓ | ✓ | ✓ | — | — | status | rolled back | — | Never deleted | `releases.manage` | version x.y.z | ✓ |
| Organisational import run (servants, families, classes, assignments) | ✓ | last run | ✓ | — | — | rows corrected before import | — | — | Import history kept | `data.import` + `users.manage` / `org.manage`; families: General Admin | store re-validates scope, families, classes, phones, dates, cross-family | ✓ |

## Added in 0.15.0 (Super Admin)

| Entity | Create | List | View | Search | Filter | Edit | Archive | Restore | Delete policy | Permission(s) | Dependency validation | Audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Church | ✓ `z-churches` | ✓ | ✓ `z-church` | ✓ | status | ✓ | ✓ (no active services) | ✓ activate | never deleted | `org.church.manage` | unique name+area, phone/e-mail format, one active church kept | before/after/reason |
| Service | ✓ form + wizard | ✓ `z-services` | ✓ `z-service` | — | church, status, incomplete | ✓ | ✓ (no active members) | ✓ | draft can be discarded; active never deleted | `org.church.manage` | unique per church, active church, structure fixed once active | ✓ |
| Family (in a service) | ✓ `z-families` | ✓ | ✓ | — | service | ✓ | ✓ (no active members) | ✓ | never deleted | `org.church.manage` | service with families only, unique name | ✓ |
| Class | ✓ `z-classes` | ✓ | ✓ `z-class` | ✓ | service | ✓ | ✓ (no active members; assignments end) | ✓ | never deleted | `org.church.manage` | unique in family | ✓ |
| Administrator account | ✓ `z-admin-new` | ✓ `z-people` | ✓ | ✓ | — | via `k-accounts` | suspend via `k-accounts` | ✓ | never deleted | `accounts.create` | unique username, phone/e-mail, duplicate person warning | ✓ |
| Responsibility / assignment | ✓ `z-assign` | ✓ (multi, history) | ✓ preview | — | — | change admin, transfer, temporary, substitute | end | — | history kept | `transfer.manage` | same church, role fits, no self-assignment, last General Admin kept | before/after scope and permission count |
| Feature switch | ✓ `z-features`, `z-comp` | ✓ | ✓ source shown | — | level | on / off / inherit | — | — | data never deleted | `features.manage` | dependencies (QR needs attendance, wallet needs tokens, Teams needs Live) | ✓ |
| Super Admin / sensitive access | ✓ `z-security` | ✓ | ✓ | — | — | — | suspend (not the last) | ✓ | never deleted | `users.manage` | two-person rule for sensitive access | ✓ |

## Remaining partial items

None in the CRUD audit. Production-only aspects (server storage, real files) are listed in `PRODUCTION_BACKLOG.md`.

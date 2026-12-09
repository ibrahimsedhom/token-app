# Migration Report — 0.14.1 → 0.15.0

**Function:** `applyOrg15(state)` in `app/src/engine/orgmulti.ts`, run on every load after the existing `upgrade10` chain and on a fresh seed or reset. It is additive and idempotent (recorded once as `v15-org` in `state.migrations`). Local storage is never cleared; the storage key stays `token-demo-v10`.

## What it adds
| Item | Value |
|---|---|
| `churches` | one church `ch1` copied from `org.church` (name, place, logo, cover, location), status active |
| `services` | one service per existing family: id `sv-<familyId>`, name «خدمة …», structure «من غير أسر», same logo/cover, status active (archived if the family was archived) |
| families | each existing family gets `serviceId` and `implicitSvc: true` (it is the service's hidden operational family); name, admins, structure, classes unchanged |
| staff | every account gets `churchId: 'ch1'`; no role, override, responsibility, assignment or password changes |
| Super Admin | account `superadmin` («مدير النظام», fictional, password 1234) added once, only if no Super Admin and no account with that username exists |
| permissions | role template `super` added (`SUPER_PERMS`); other role templates untouched |

## What it never touches
Members, wallets and the ledger, attendance, sessions, corrections, reconciliations, bookings and payments, withdrawals, competitions, questions, attempts, live competitions and teams, reading plans and progress, follow-ups and visits, images, consents (D64), invitations, devices, notifications, audit history, decisions and settings.

## Verification (executed)
- `accept_v15` **SA21**: saved 0.14.1-shaped data (0.15 fields removed) migrates to one church, a service per family, every account in `ch1`, the Super Admin added once, `v15-org` recorded.
- `accept_v15` **SB8**: after migration the ledger length and total, competitions, attendance and consents are identical, and the effective permissions of `g1`, `a1`, `a2`, `s4a`, `s3a`, `p1` are exactly the same as before.
- All 17 previous suites (893 checks) run on the 0.15.0 build against migrated data (see `docs/TEST_REPORT.md`).

## Rollback
Nothing is deleted, so a 0.14.1 build reading 0.15.0 data ignores the new fields (`churches`, `services`, `serviceId`, `implicitSvc`, `churchId`, the `super` role). The Super Admin account would not be usable by 0.14.1 (unknown role).

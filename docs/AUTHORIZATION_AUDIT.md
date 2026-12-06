# Authorization Audit — TOKEN 0.14.0 (§201–202, §224–225, original §89–§100)

Scope: the central authorization engine (`app/src/engine/authz.ts`) and every store action that changes a resource. The prototype is browser-local, so this audit is about the **rules** the production backend must reproduce. It is not a penetration test of a server.

## Method

1. Each of the 12 scenarios in §201 was run against the **0.11.0 release build** first, to find out which ones were real problems and which were only theoretical.
2. Fixes were made in the central engine first (`checkCtx`), then in the store actions that bypassed it.
3. Every scenario has its own negative test in `test/accept_v12.py` (AU1–AU12, ES1–ES12). `[MUT]` tests call the real store action as the signed-in user and check the saved state; `[LOGIC]` tests call the engine in the page.
4. A finding is called **confirmed** only when it was reproduced on 0.11.0. Findings seen only at engine level, with no store action that could reach them, are labelled that way.

## Rules after 0.12.0

- **Fail closed.** A resource context that names a member, class or family that does not exist, an empty context object, or a context whose ids contradict each other (member in class A with class id B, class of family A with family id B) is refused with a reason. Only a call with **no** context at all asks the navigation question "allowed anywhere?".
- **Navigation checks never authorize mutations.** Store actions pass the resource's own context; the "anywhere" answer is used only to decide whether a screen is shown.
- **Scope is derived from state.** The family of a member is read from the member's class, not from the request.
- **Batch actions are all-or-nothing.** If one record in a batch is outside the actor's scope, the batch is refused and nothing is saved (bulk provisioning, presets, imports by scope).
- **Suspension and organizational isolation win.** A suspended account and a resource in another family are refused whatever allows exist. A locked base permission cannot be removed by a deny; the deny is refused with a reason.

## The 12 scenarios (§201)

| # | Scenario | 0.11.0 result | 0.12.0 result | Test |
|---|---|---|---|---|
| 1 | Member of family A sent with family id B | Not confirmed (no data change reproduced) | Refused as contradictory | AU1 |
| 2 | Member of class A sent with class id B | **Confirmed at engine level**: accepted. No store action passed both ids, so no data change was reproduced | Refused as contradictory | AU2 |
| 3 | Class of family A sent with family id B | Not confirmed (no data change reproduced) | Refused | AU3 |
| 4 | Unknown member id | **Confirmed**: a follow-up was saved for a member that does not exist | Refused, nothing saved | AU4 |
| 5 | Unknown class id | Not confirmed (action validation refused it) | Refused by engine and action | AU5 |
| 6 | Unknown family id | Not confirmed (no data change reproduced) | Refused («مش موجودة») | AU6 |
| 7 | Missing or empty context on a mutation | **Confirmed**: an empty object was treated as "anywhere" | Refused; financial actions on unknown ids refused | AU7 |
| 8 | Family without classes (خريجين) | Worked | Works: its admin allowed, others refused | AU8 |
| 9 | Admin of two families with a deny in one | Worked | Refused in the denied family, allowed in the other | AU9 |
| 10 | Class-level deny inside a bulk action | Code review: refused members were dropped from the batch without telling the user (not a privilege gain) | Whole batch refused with the count | AU10 |
| 11 | Role assignment with contradictory scope | Not confirmed as a data change | Refused even for the General Admin | AU11 |
| 12 | Moving a record into an unauthorized family | Not reproduced; a destination check was added to competitions as a precaution | Refused | AU12 |

## Escalation paths (§202)

| # | Path | 0.11.0 | 0.12.0 | Test |
|---|---|---|---|---|
| 1 | Custom role with a protected permission, created by a family admin | Refused | Refused | ES1 |
| 2 | Assigning a protected custom role | Refused | Refused | ES2 |
| 3 | Copying a privileged role's permissions | Refused | Refused | ES3 |
| 4 | Bulk change granting a protected permission | Refused | Refused | ES4 |
| 5 | Responsibilities (resp) | **Regression confirmed**: the new 0.11 competition bundles were rejected | Grantable bundles work; protected permissions and permissions the actor does not hold are refused | ES5 |
| 6 | Family admin changing a servant's role to the church-wide role | **Confirmed** through `updateStaff` | Refused (runtime field whitelist; role changes only by a General Admin). The payment-approval delegation stays a family-admin task for servants of their own family, as in earlier releases, and is refused outside it | ES6, edge |
| 7 | Self-edit adding `general: true`, overrides or responsibilities | **Confirmed**: accepted | Self-edit limited to name and phone | ES7 |
| 8 | Delegation outside the actor's families | Refused | Refused | ES8 |
| 9 | Delegating a permission the actor cannot grant | Refused | Refused | ES9 |
| 10 | Restoring an expired permission with a past expiry | Refused | Refused | ES10 |
| 11 | Migrations re-adding a revoked permission | Not reproduced | Migrations run once (`state.migrations`) | ES11 |
| 12 | Locked deny / suspension / isolation precedence | Correct | Correct; deny on a locked permission refused with a reason | ES12 |

Protected invariants (things no permission can switch off, such as "a General Admin always exists") are listed separately from locked permissions in the permissions centre («ثوابت محمية») and in `docs/PERMISSIONS_MATRIX.md`.

## Recovery and closure (§204–205)

- GR1–GR4: the single-General-Admin risk is flagged; a designated backup administrator can issue a General Admin reset link (audited, no password shown, other General Admins notified) but cannot suspend or reset sessions beyond that. No recovery from a phone number alone.
- CL1–CL4: closure states (Active, Suspended, Closure requested, Settlement pending, Closed) with a settlement summary; closing requires a note and keeps the balance recorded.

## What production must add

The backend must enforce the same rules server-side (the browser is not a trust boundary), log every refusal, and rate-limit recovery. See `docs/PRODUCTION_BACKLOG.md`.

## Smart permission administration (§203)

Defined in `app/src/engine/perm.ts` and applied in `screens/roles.tsx` / `store-pa.ts`:

- **Sensitive permissions** (marked «حساسة», warning before allowing): ledger reversal, withdrawal approval, budget, reconciliation waiver, cash recording, permission and user management, password reset issuing, privileged recovery, suspension, session revocation, deletion review, exports (normal and sensitive), member addresses, all-members access, data import, rule configuration, competition rewards and regrading, release management.
- **Presets** («قوالب جاهزة»): class cover during absence (14 days by default), competition assistant, live host, class payment reviewer, read-only follow-up. A preset applies scoped individual grants (family or class only — never church-wide), is all-or-nothing, can expire, and is audited (PX3, PX4).
- **Search, effective explanation, impact preview** (classes and members affected), role comparison and «رجّع الكل موروث» (PX1, PX2, PX5; accept_pa P1–P18).

## 0.13.0 additions (§224–226)

- **Precedence** confirmed as selected by the PO: active account → organizational scope → explicit deny → explicit allow → custom roles → responsibilities → base role. Protected invariants stay separate (decision centre O2).
- **Simple and advanced modes** both write the same individual overrides through `overrideBlock`. A simple preset is all-or-nothing, scoped to a family or class (never church-wide), and refused as a whole when any permission in it is outside the actor's scope or protected (PM3, PM5).
- **Member profile**: every section checks the permission for *this member's* context. Found and fixed while testing: the address card used the navigation-level check («allowed anywhere?»), so a class-scoped deny on `members.address` still showed the address. It now checks `members.address` for the member and fails closed (MP5).
- **New mutations** (reopen session, reopen event, restore exception, edit follow-up, restore question version, plan reminder, practice recording) each check scope and permission for the resource and are audited; the negative cases are tested (CR1–CR3, MP4, MP6, QH5, PH4).
- **Exports**: the technical JSON format is limited to the data-migration permission; sensitive fields still need `export.sensitive`; no dataset contains passwords, hashes or activation secrets (EX6, EX7).

## 0.14.0 additions

| Action | Check | Refused case tested |
|---|---|---|
| Save / reset operational settings (`saveOps`, `resetOps`) | General Admin **and** `rules.configure` | family admin (accept_v14 ST8) |
| Member address save / remove | member self, or staff in scope with `members.address`; the «who sees addresses» setting can limit it to family admins | servant when family-admin-only (AD7) |
| Servant address | the servant himself or the General Admin | — |
| Organisational location (`saveLoc`) | church: General Admin; family: `org.manage` within the family; event: `events.manage` | family admin on the church (LC5) |
| Visits (`scheduleVisit`, `completeVisit`, `cancelVisit`, `logLocationAccess`) | staff with address access to that member | servant of another family (VS7) |
| WhatsApp consent (`setWaConsent`) | `accounts.bulk.invite` for that member | — |
| Organisational import (`importOrg`) | `data.import` + `users.manage` (servants) / `org.manage` (classes, assignments) / General Admin (families); every row re-validated against scope in the store | family admin creating families or importing into another family (IM8) |
| Technical JSON export (D61) | `data.import` **and** `export.data`; no General-Admin bypass | General Admin with `data.import` denied (DC7) |
| Practice summary (D63) | rendered only for members inside the viewer's scope | servant of another family (DC12) |
| Template editing | General Admin when «قوالب الرسائل» is on (default) | family admin (WA10) |

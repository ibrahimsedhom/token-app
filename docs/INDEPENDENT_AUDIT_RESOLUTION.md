# Independent Audit Resolution — TOKEN 0.11.0

Each finding from the independent review of 0.10.0 (commit `2fff4f5`) plus the defects found while doing this round.
"Actual result" comes from the final regression run on the released build (`test/out/*.log`). Nothing
here was written before the run.

| ID | Finding (source) |
|---|---|
| IA-01 | Source code and tests were not published; documented paths returned 404 (§165) |
| IA-02 | Family-scoped overrides were stored but not applied in effective authorization; saving an override removed others with the same permission name (§167) |
| IA-03 | Live result publication accepted `comp.publish` **or** `comp.results`; publishing allowed regrading (§184) |
| IA-04 | Live regrading wrote direct negative reversals (possible negative balance, no reconciliation) (§178) |
| IA-05 | The rule conflict detector caught only identical scopes (§179) |
| IA-06 | A disabled activity or zero reward could fall back to an older or wider rule value (§179) |
| IA-07 | Several edits of a rule on one day could create invalid version ranges (§179) |
| IA-08 | Reward duplicates were detected per calendar day instead of per source (§179) |
| IA-09 | Voluntary token use for exempt members was limited to 0/100/200 (§181) |
| IA-10 | Account deletion text said the balance would be cancelled, and the request went to a hardcoded user (§182) |
| IA-11 | Simulated live participants were included in the ranking (only excluded from rewards) (§190) |
| IA-12 | Attendance export silently cut at 400 rows (§193) |
| IA-13 | *Found this round*: a demo member and the General Admin shared the id `g1`, so authorization treated the General Admin as a member |
| IA-14 | *Found this round*: editing an already-active reading plan skipped model-answer validation |
| IA-15 | *Found this round*: import could update an existing matched member outside the actor's scope when the destination class was in scope (§193) |
| IA-16 | *Found this round*: the permission migration re-added role permissions on every load, undoing an admin's removal |
| IA-17 | *Found this round*: offline sync silently dropped failed scans (no retry, no review of suspicious scans) (§193) |

## Details

### IA-01 — Source not published
- **Root cause**: earlier rounds committed only the built `index.html` and docs.
- **Reproduction**: open `https://github.com/ibrahimsedhom/token-app/blob/2fff4f5/app/src/engine/perm.ts` → 404.
- **Corrected behaviour**: the repository now holds `app/` (source, `package.json`, `package-lock.json`, build config), `test/` (all suites, fixtures, runner, requirements) and build/test instructions in `README.md`, `app/README.md`, `test/README.md`. The recovered source is the actual working source of the prototype. It is not a reconstruction.
- **Changed files**: repository layout, `README.md`, `app/README.md`, `.gitignore`.
- **Regression tests**: the full suite runs from `test/` against `app/dist/index.html` built from this source.
- **Actual result**: 13 suites run on the released build; all passed
- **Remaining limitation**: the 0.10 history before this commit has no source; §84–101 requirement text is still missing (see `docs/requirements/ADDENDUM_084_101_RESTATEMENT.md`).

### IA-02 — Resource-scoped authorization
- **Root cause**: effective permissions matched overrides by permission name only; `setOverride` filtered by name.
- **Reproduction (0.10)**: michael (ثانوي + خريجين): Allow `comp.publish` in ثانوي, Deny in خريجين → the second save removed the first; the effective result ignored the family.
- **Corrected behaviour**: `engine/authz.ts` `authorize(actor, perm, resource)`; overrides keyed by `perm|family|class`; scoped Deny wins only in its scope; family admins must scope overrides to their family; actions pass the real resource.
- **Changed files**: `engine/authz.ts` (new), `engine/eff.ts`, `engine/perm.ts`, `store-pa.ts`, `store.tsx`, `store-*.ts`, `screens/roles.tsx`.
- **Regression tests**: AZ1–AZ15, RL1–RL12, P1–P18 (accept_pa).
- **Actual result**: **27/27 passed**; accept_pa P1–P18: 18/18 passed
- **Remaining limitation**: browser-local enforcement only; the production API must enforce the same contract.

### IA-03 — Live publication permission
- **Root cause**: `publishLive` checked `comp.publish || comp.results`; `regradeLive` accepted `comp.publish`.
- **Reproduction (0.10)**: a staff member with only `comp.results` could publish results and trigger rewards.
- **Corrected behaviour**: 16 separate competition permissions; publishing results needs `comp.results.publish`; regrading needs `comp.regrade`; each live mutation checks its permission in every family of the competition.
- **Changed files**: `engine/perm.ts`, `store-live.ts`, `store-comp.ts`, `screens/live.tsx`, `screens/comp.tsx`, `store.tsx` (one-time migration).
- **Regression tests**: CP4, CP5, CP6, CP7, CP20.
- **Actual result**: **5/5 passed**
- **Remaining limitation**: none known in the prototype.

### IA-04 — Live regrade negative reversals
- **Root cause**: regrading pushed a negative transaction of the full reward amount.
- **Reproduction (0.10)**: winner spends the reward, host regrades → available balance below zero.
- **Corrected behaviour**: every correction goes through `engine/fin.ts` `reverseExact`: exact original transaction, idempotent, reverses only what is available, opens reconciliation for the rest, never deletes ledger entries.
- **Changed files**: `engine/fin.ts` (new), `store-live.ts`, `store-comp.ts`, `store-org.ts`, `store.tsx`.
- **Regression tests**: CP8, FN1, FN2, FN3, FN4, FN18.
- **Actual result**: **6/6 passed**
- **Remaining limitation**: the settlement of open reconciliation items still follows the General Admin / delegation flow (by design).

### IA-05 — Partial-overlap rule conflicts
- **Root cause**: `conflicts()` compared scopes for exact equality.
- **Reproduction (0.10)**: rule A {ثانوي, إعدادي} and rule B {ثانوي, ابتدائي} for the same activity and dates were both saved.
- **Corrected behaviour**: overlap at the same precedence level (class / family / church) is a conflict; different levels resolve by precedence class → family → church.
- **Changed files**: `engine/tokrules.ts`, `store-pa.ts`.
- **Regression tests**: FN5, FN6, FN7.
- **Actual result**: **3/3 passed**
- **Remaining limitation**: none known.

### IA-06 — Disabled activity / zero reward fallback
- **Root cause**: rule lookup fell through to the config value when no positive rule matched.
- **Corrected behaviour**: `disabled` rules return 0 and block the award with a reason; a zero-value rule blocks without a 0-token transaction; no fallback.
- **Changed files**: `engine/tokrules.ts`, `engine/rules.ts`, `types.ts`, `screens/pa.tsx`, `store-pa.ts`.
- **Regression tests**: FN8, FN9, FN17.
- **Actual result**: **3/3 passed**
- **Remaining limitation**: none known.

### IA-07 — Same-day rule edits
- **Corrected behaviour**: the first change of a rule that applied in the past closes it yesterday and starts a new version today; later edits the same day update today's version in place; inverted ranges are rejected.
- **Changed files**: `store-pa.ts`.
- **Regression tests**: FN10.
- **Actual result**: **1/1 passed**
- **Remaining limitation**: none known.

### IA-08 — Source-specific idempotency
- **Corrected behaviour**: `checkAward(…, sourceRef)` detects duplicates per occasion/competition; live rewards pass the competition id; team rewards pass `team:<id>`.
- **Changed files**: `engine/rules.ts`, `store.tsx`, `store-live.ts`.
- **Regression tests**: FN11, CP10.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: awards without a source keep the per-day rule.

### IA-09 — Voluntary token amounts
- **Corrected behaviour**: exact whole-number input from 0 to the allowed maximum (step 1); fractional amounts are refused by the action.
- **Changed files**: `screens/manage.tsx`, `store.tsx`.
- **Regression tests**: FN13, FN14.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: the policy stays off by default (proposed default).

### IA-10 — Account deletion
- **Corrected behaviour**: request with reason → admin of the member's family (from the structure) → approve/reject with note → close (anonymize, keep ledger). No automatic forfeiture; closing is blocked while obligations are open.
- **Changed files**: `store-accounts.ts`, `screens/accounts.tsx`, `screens/member.tsx`, `store.tsx`.
- **Regression tests**: FN15, FN16.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: settlement policy unresolved (U1).

### IA-11 — Simulated participants in ranking
- **Corrected behaviour**: real and simulated participants are ranked separately; zero correct is never a winner; no real participant correct → no winner; scoring mode frozen at start.
- **Changed files**: `engine/live.ts`, `store-live.ts`, `screens/live.tsx`, `types.ts`.
- **Regression tests**: CP1, CP2, CP3, CP19.
- **Actual result**: **4/4 passed**
- **Remaining limitation**: none known.

### IA-12 — Export limit
- **Corrected behaviour**: no row limit; 18 datasets with their own permissions; date and organization filters; row count; CSV formula-injection protection; secrets never exported.
- **Changed files**: `store-ops.ts`, `engine/datafix.ts`, `screens/ops.tsx`.
- **Regression tests**: PR1, PR2, PR3, PR4, PR5.
- **Actual result**: **5/5 passed**
- **Remaining limitation**: the printable PDF uses the browser print dialog.

### IA-13 — Id collision (`g1`)
- **Root cause**: seed graduate members used ids `g1…`, same as the General Admin's staff id.
- **Corrected behaviour**: seed uses `gm…`; migration renames a member `g1` to `gm1` in every reference; the authorization actor is resolved by kind.
- **Changed files**: `data/seed.ts`, `store.tsx`, `engine/authz.ts`.
- **Regression tests**: MG2, AZ1.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: none known.

### IA-14 — Active reading plan validation
- **Corrected behaviour**: an active plan is validated on every save; a model answer must be one of the options.
- **Changed files**: `store-plans.ts`, `engine/plans.ts`.
- **Regression tests**: PR12.
- **Actual result**: **1/1 passed**
- **Remaining limitation**: none known.

### IA-15 — Import authorization on the matched member
- **Corrected behaviour**: both the destination class and the existing matched member must be in the actor's scope; repeated external ids in one file are caught; shared guardian numbers are not duplicates.
- **Changed files**: `store-ops.ts`, `engine/datafix.ts`.
- **Regression tests**: PR6, PR7.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: none known.

### IA-16 — Repeated permission migration
- **Corrected behaviour**: one-time migrations are recorded in `state.migrations`.
- **Changed files**: `store.tsx`, `types.ts`, `data/seed.ts`.
- **Regression tests**: MG1, MG2.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: none known.

### IA-17 — Offline sync
- **Corrected behaviour**: transient failures stay queued for retry (max 5); suspicious scans wait for manual review and are accepted only as audited manual attendance.
- **Changed files**: `store.tsx`, `types.ts`, `screens/servant.tsx`.
- **Regression tests**: PR10, PR11.
- **Actual result**: **2/2 passed**
- **Remaining limitation**: real offline storage and background sync are production-only.

# TOKEN — Data Migration Plan (database-first, 0.17.0)

> Status: plan pending PO approval. No real data has been accessed, copied or committed. Excel is **not** the primary source; it is a fallback for churches without a database (0.17.0 §4, D51).

## 1. Principles

1. **Database-first:** read directly from the church's existing database (read-only account or a snapshot), never by asking staff to retype data into spreadsheets.
2. **No real data in any repository** (public prototype or private production). Mapping specs and adapters are code; data stays on the production server or an encrypted staging volume.
3. **All-or-nothing per run** (D51): staged → validated → corrected → applied in one transaction per church; a failed run changes nothing.
4. **Idempotent and repeatable:** every imported row keeps `legacy_code` (source id); re-running updates staged rows, never duplicates people; a source id that belongs to another family is refused, never merged (D51).
5. **Nothing financial is invented:** opening balances are imported only if the source has a trustworthy balance; they enter the ledger as one `opening` entry per member with the source reference; otherwise balances start at zero.
6. Minors' data minimisation: import only fields the product uses (FINAL_PRODUCT_SPECIFICATION §9); everything else stays in the source.

## 2. Source discovery (needs the church — U9/M2)

| Question | Why |
|---|---|
| Which system/DB (SQL Server, MySQL, Access, SQLite, Firebird, other)? version? | adapter choice |
| Who owns it, and who can grant a read-only account or a snapshot? | authorisation, data-processing record |
| Tables for people, guardians, classes/grades, services/families, servants, attendance history, payments/balances | mapping scope |
| Data quality: duplicates, shared guardian phones, missing birth years, inconsistent class names | validation rules |
| Is historical attendance needed, or only current members and structure? | volume, privacy (proposal: last 12 months only, or none) |

## 3. Pipeline

```mermaid
flowchart LR
  S[(Church DB\nread-only)] -->|adapter: SQL query or snapshot| X[Extract\nencrypted staging volume]
  X --> M[Map\nmapping spec YAML]
  M --> V[Validate\nrules §5]
  V -->|errors| C[Correction screen k-data\nby the family admin]
  C --> V
  V -->|ready| P[Preview & sign-off\ncounts, samples, diffs]
  P -->|apply - one transaction| DB[(TOKEN PostgreSQL)]
  DB --> R[Reconcile\ncounts, checksums, spot checks]
  R --> A[Provision accounts\ninvites with D64 consent]
```

| Step | Tooling |
|---|---|
| Extract | `database/import/adapters/<source>.ts` — parameterised read-only SQL; output to `import_rows` (payload JSON) with `source_table`, `source_key`; snapshot hash stored |
| Map | `mapping.yaml` per church: source columns → target fields, value maps (grade names → classes), phone normalisation (E.164 +20), Arabic name normalisation (trim, NFC, tatweel removal) |
| Validate | same rules as the prototype `k-data` (D51, BR-D1): required fields, scope, family/class existence, duplicate source ids in one run (hard error), source id owned by another family (refused), phone format, dates, cross-family assignments, shared guardian phone (allowed, not a duplicate) |
| Correct | in-app correction screen (`k-data`) or mapping change; no silent overwrite |
| Apply | single transaction per church: services → families → classes → staff → members → assignments → addresses → opening entries; `org_history` rows of kind `import` |
| Reconcile | row counts per entity = source counts minus documented exclusions; sample of 30 people checked by the family admin; ledger sum = sum of imported opening balances |
| Provision | usernames by the configured pattern; activation invitations only to recipients with recorded opt-in (D64), guardian by default (D66) |

## 4. Mapping to the new organisation model (D68)

| Prototype / current church concept | Production model | Default rule (D68) |
|---|---|---|
| Church | `churches` row (first tenant) | one |
| Existing «family» (أسرة) | `services` row **without families** (direct service) holding the same classes and admins | each existing family becomes a service; no user changes scope |
| Class / grade | `classes` (under the implicit family of that service) | names normalised; gender/stage/year mapped |
| Family admin | `service_admins` | |
| Class servant | `staff` + `staff_assignments(primary)` | |
| Member | `members` (+ `users` pending activation) | `legacy_code` = source id |
| Guardian | fields on `members` (name, phone encrypted) | |
| Balances | `ledger_entries(kind=opening)` + projection | only if trusted (§1.5) |

Alternative (if the PO prefers): merge existing families under one service with real `families`. The mapping spec supports both; the PO chooses per church.

## 5. Validation rules (summary)

Hard errors (block the run): duplicate source id in a run; source id belonging to another family; missing name; class not found and not allowed to auto-create; invalid scope. Warnings (allowed after review): missing birth year; missing guardian phone; phone shared by siblings; name too similar to an existing member (possible duplicate → manual decision).

## 6. Excel / CSV fallback

For churches without a database: a template with the same columns as the mapping target; uploaded through `createUpload` → ClamAV scan → same staging/validation pipeline. The prototype's XLSX import remains the reference for UX.

## 7. Rehearsal and cut-over

1. Rehearsal 1 on staging with an **anonymised** snapshot (names/phones replaced by a deterministic pseudonymiser run on the church side or on the production server, never on a laptop).
2. Rehearsal 2 with the real snapshot on the **production** server in a staging schema, deleted after the check.
3. Cut-over: freeze edits in the old system for the day → final extract → apply → reconcile → sign-off by the General Admin → invitations sent in waves (servants first, then guardians).
4. Rollback: before sign-off, the church's tenant can be dropped and re-imported; after sign-off, corrections go through normal audited edits.

## 8. Prototype data

Prototype data is fictional browser-local data (Local Storage / IndexedDB). It is **not** migrated to production and must never be used as production seed. Production seeds for dev/staging are generated fictional data.

## 9. Responsibilities and approvals

| Role | Responsibility |
|---|---|
| PO / church leadership | authorise access to the source DB, approve mapping (D68), approve go-live |
| Church IT / data owner | provide read-only access or snapshot, confirm completeness |
| Engineering | adapters, validation, rehearsals, reconciliation report |
| Family/service admins | correct errors, spot-check people |
| Lawyer | confirm lawful basis and guardian notices before import of minors' data (M4) |

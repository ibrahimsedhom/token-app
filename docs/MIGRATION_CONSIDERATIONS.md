# Migration Considerations — TOKEN 0.12.0

## Prototype data (browser)

- Storage key `token-demo-v10`. 0.12.0 adds optional fields only (`poDecisions`, release `platform`/`build`/`env`/`urgency`, update `urgent`/`skipped`), so 0.11 data loads unchanged.
- One-time migrations are recorded in `state.migrations` (`v11-accounts`, `v11-comp-split`, `v12-result-privacy`, `v12-qtypes`) and never run twice, so a revoked permission is not re-added (ES11).
- `v12-result-privacy` gives family admins `comp.results.aggregate` and `comp.winners.publish`, and members `comp.results.own`. `v12-qtypes` adds the new sample question types to saved banks.

## Moving to production

- Identity: production user ids must not reuse prototype ids; prototype data is fictional and must never be imported.
- Existing church database: import through the database-first onboarding rules (D51): match by source ID inside the same family, refuse cross-family matches, refuse repeated source IDs, keep a failed-rows file for correction and retry, never reset wallets, audit every run.
- Opening balances: imported as explicit, audited opening entries, never as edits.
- Permissions: role templates and individual overrides map to server-side tables; locked permissions and protected invariants are code, not data.
- Decisions: every proposed default (D45–D53 and the 0.11 list) needs a PO decision before it becomes production behaviour.

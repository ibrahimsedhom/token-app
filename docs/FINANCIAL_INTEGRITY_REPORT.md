# Financial Integrity Report — TOKEN 0.12.0 (§214)

The prototype's token ledger is browser-local and fictional. This report lists the financial rules the prototype enforces and the executed test that covers each one directly. Production must enforce the same rules on the server inside database transactions.

## Rules

| Rule | Where | Direct tests |
|---|---|---|
| A finalized ledger entry is never edited or deleted; corrections are new reversing entries that point to the original | `engine/fin.ts` | accept_v11 FN3 |
| A correction reverses only what is available; the rest opens a reconciliation item. The available balance never goes negative silently | `engine/fin.ts` | FN1, FN3 |
| Tokens reserved by a booking are not taken by a correction; the full amount goes to reconciliation | `engine/fin.ts` | FN4 |
| Several reservations at once: only the unreserved part is reversed | `engine/fin.ts` | FN18 |
| The same transaction cannot be reversed twice | store `reverseTx` | FN2 |
| Unknown transaction or withdrawal ids are refused (fail closed) | store | accept_v12 AU7 |
| Regrading a live competition goes through the same unified correction (already-spent rewards → reconciliation) | `store-live.ts` | accept_v11 CP8 |
| Rewards are idempotent per source (occasion or competition), not per day | `engine/tokrules.ts` | FN11 |
| Fractional token amounts are refused | booking flow | FN13 |
| Rule precedence class → family → church; disabled activity never falls back; overlapping same-level rules refused | rule engine | FN5–FN10 |
| Weekly frequency limit and weekly amount cap are separate | rule engine | FN17 |
| Simulated participants and zero-score participants never receive rewards | `engine/live.ts` | CP1, CP2, CP19 |
| Team reward (5 tokens per winning member) goes through the rule engine, only after publication, only to members who took part (default), never twice | `store-live.ts` | accept_v12 TM4, TM5 |
| Practice and polls never write to the ledger | practice mode, `engine/qtypes.ts` | CP18, QT9, QT10 |
| Closing an account keeps its balance and history; no automatic forfeit, donation, transfer or refund; no new withdrawal path | `store-accounts.ts` | FN16, accept_v12 CL1–CL4 |
| Database-first onboarding never resets a wallet: updating an existing member leaves ledger, attendance and account untouched | `store-ops.ts` importMembers | accept_v12 DB10 |
| A payment reference already used is flagged | booking flow | edge, flows |

## Open financial policy (needs the Product Owner)

- Settlement of a closed account's balance (U1 / D53 / decision centre P7).
- Voluntary token use by exempt members (off by default, D-series).

## Production notes

Server-side double-entry ledger, transactions with row locks on wallets, idempotency keys per reward source, and an immutable audit log. See `docs/PRODUCTION_BACKLOG.md`.

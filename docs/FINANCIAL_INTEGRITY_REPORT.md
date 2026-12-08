# Financial Integrity Report — TOKEN 0.14.1 (§214, §228, approved D58, §253)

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
| Closing an account keeps its balance and history; no automatic forfeit, donation, transfer or refund; no new withdrawal path; since 0.14.1 (§253) every open obligation — reconciliation, cash due, booking, reserved tokens, pending withdrawal — keeps the account settlement-pending with access disabled; they stay open and are recorded in the settlement summary and audit | `store-accounts.ts` | FN16, accept_v12 CL1–CL4, accept_v13 CR7, CR8 |
| Original financial values unchanged: 1 token = 1 EGP, no expiry, no transfers, annual cap 4,000, quarterly withdrawal ≥ 1,000, 25 % event contribution, budget 200,000 / 300,000 with alerts at 70 % / 90 % | `engine/rules.ts` DEFAULT_CONFIG | accept_v13 FD1, accept_pa T*, accept_v11 FN* |
| Reconciliation settlement posts a reversal that points to the original transaction | `store-org.ts` resolveReconcile | accept_v13 CR4 |
| Smart Practice never writes to the ledger | `store-plans.ts` recordPractice | accept_v13 PH1 |
| Database-first onboarding never resets a wallet: updating an existing member leaves ledger, attendance and account untouched | `store-ops.ts` importMembers | accept_v12 DB10 |
| A payment reference already used is flagged | booking flow | edge, flows |

## Conditional church policy

- Closed-account balance: the PO selected «keep it recorded until authorized settlement» (§222); *how* an authorized settlement is paid out is still a policy for the church.
- Voluntary token use by exempt members: off by default, any whole amount when enabled (selected, §229).

## Production notes

Server-side double-entry ledger, transactions with row locks on wallets, idempotency keys per reward source, and an immutable audit log. See `docs/PRODUCTION_BACKLOG.md`.

## 0.14.0 — approved D58: settlement-pending closure

| Rule | Test |
|---|---|
| Closing with an open reconciliation or cash due closes access only; the request stays «التسوية المالية مستنية»; balance, ledger and reconciliation are kept | accept_v14 DC1, DC4 |
| Final closure (anonymization) is refused while any obligation is open | accept_v14 DC3 |
| Closure never sets the suspension flag; suspension is a separate, explicit action | accept_v14 DC4 |
| Closing without obligations anonymizes immediately and keeps the ledger | accept_v11 FN16 |
| 0.14.1 (§253): unresolved bookings, reserved tokens and pending withdrawals keep the account settlement-pending (no longer an outright refusal); final closure refused until resolved | accept_v13 CR8, accept_v141 DV1–DV9 |

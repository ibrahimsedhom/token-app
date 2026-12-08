# TOKEN — Financial and Token Rules (design freeze 0.14.1)

Values are the frozen defaults in `app/src/engine/rules.ts` (`DEFAULT_CONFIG`); the church can change configurable values in «الإعدادات» (audited, prospective only). Rule-by-rule test evidence: `docs/FINANCIAL_INTEGRITY_REPORT.md`. **No reward value was changed during the design phase.**

## Token basics
| Rule | Value |
|---|---|
| Unit | 1 token = 1 EGP in booking arithmetic (cash due = price − tokens used) |
| Expiry / transfer | Never expire; cannot be transferred between members |
| Annual earning cap | 4,000 tokens per member per year |
| Monthly extra cap | 80 tokens (extras such as initiative / encouragement) |
| Fractions | Refused — whole tokens only |
| Negative balance | Never created silently; shortfalls go to reconciliation |

## Default reward values (tokens)
| Activity | Value | Frequency / limit |
|---|---|---|
| Vespers (عشية) | 15 | weekly |
| Meeting on time (by 19:00) | 15 | weekly |
| Meeting late | 8 | weekly |
| Liturgy (قداس) | 15 | weekly |
| Bible reading | 5 per occasion | weekly cap 10 |
| Special occasion | 5 | per occasion |
| Initiative | 20 | 2 per month |
| Encouragement | 20 | 1 per month |
| Monthly activity | 25 | monthly |
| Retreat | 50 | 1 per quarter |
| Conference | 30 | per conference |
| Daily competition | 5 | per competition (idempotent per source) |
| Attendance streaks | 20 / 35 / 50 | at 4 / 8 / 12 weeks |
| TOKEN Live | 50 (winner reward default; per-family settings for places and participation) | per competition |
| TOKEN Teams | 5 per winning member | after publication, participants only, once |
| Smart Practice, polls | 0 | never write to the ledger |

## Rule engine
- Versioned rules per activity; each reward stores rule id and version; changes apply prospectively.
- Precedence class → family → church; an explicitly disabled activity or zero reward never falls back; overlapping rules at the same level are refused.
- Frequency limits and amount caps are separate; idempotency is per reward source (occasion, competition), not per day.

## Ledger
- Append-only entries with kind earn / spend / hold / release / reversal / refund / opening and the source that created them.
- Corrections are new reversing entries pointing to the original; the same transaction cannot be reversed twice; unknown ids are refused.
- Reserved tokens (booking holds, pending withdrawals) are not taken by a correction; the unreserved part is reversed and the rest opens a reconciliation item; settling a reconciliation posts a reversal pointing to the original.

## Bookings
- Minimum token share 25 % of the price by default (per event); the rest is cash (cash or InstaPay, per church/event).
- Payment deadline 7 days by default; unpaid bookings auto-cancel when enabled; approval needed by default.
- Default refund schedule: ≥ 30 days 100 %, ≥ 21 days 75 %, ≥ 14 days 50 %, later 0 % (per event).
- Waitlisted bookings hold their tokens until confirmed or released.

## Withdrawals (cash-out)
- Minimum 1,000 tokens, at most one request per quarter; can be paused church-wide; pending requests reserve the amount.

## Budget
- Expected 200,000 / ceiling 300,000 EGP-equivalent; alerts at 70 % and 90 %.

## Account closure (D58, §253)
- Any open obligation — reconciliation, cash due, unresolved booking, reserved tokens, pending withdrawal — keeps the account «settlement pending» with access disabled.
- The balance is retained: never forfeited, donated, transferred, expired or paid out automatically; the ledger and audit history are kept; personal data is anonymized only at final closure after settlement.
- How an authorized settlement is finally paid out remains a church policy (see conditional approvals).

## Exceptions
- Exempt members pay fully in cash; voluntary token use is off by default and, when enabled, any whole amount up to the allowed maximum; never automatic deduction.

# Conflict Resolution Policy (production design + prototype behaviour)

> **0.17.0:** consolidated into `docs/production/OFFLINE_SYNC_SPECIFICATION.md` for the selected stack; this file remains valid as rationale, and the 0.17.0 document wins on details.

| Situation | Server rule | Audit | Prototype 0.16.1 |
|---|---|---|---|
| Two servants record attendance of the **same member, same session** offline on two devices | First operation to reach the server is applied (one attendance, one reward). The other returns `duplicate` with the first device/time. | «عملية مكررة بعد المزامنة» | yes — accept_v161 O3/O5 |
| Same operation sent twice (lost ack, retry) | `op_id` already processed → stored result returned, nothing re-applied | — | yes — O6 |
| 1,000 queued operations with repeats | each unique (session, member) applied once | duplicates logged | yes — O10 |
| Operation recorded by an account **suspended or with removed permission** before sync | rejected; device shows the reason | flagged | yes — O11 |
| Member moved to another class before sync | attendance for the old class session: applied if the session was valid at the recorded time and the author had permission then; otherwise `conflict` for the family admin | yes | partial (class check at sync) |
| Offline **cash request / spending** | never final offline; server checks real available balance and pending holds; insufficient → `rejected` + notification | yes | yes — O8/O9 |
| Two offline cash requests by one member | device refuses the second; server also enforces one pending request | — | yes — O8 |
| Edit of the same record on two devices (e.g. member note) | field-level last-writer-wins **only** for non-sensitive fields with server timestamps; sensitive fields (class, role, finance) → `conflict` for manual decision | yes | design only |
| Device clock wrong | server uses its receive time for ordering; device time kept for display; scans whose QR window doesn't match the recorded time, or recorded/saved time drift > 15 min → manual review | flagged | yes (review state, existing) |
| Token rule changed while offline | reward computed with the rule version valid at the recorded time (if within the allowed window), else current | rule id + version stored | existing rule versioning |
| Partial sync failure | per-operation results; unacked ops stay and retry | — | yes — O7 |

Principle: **money and permissions are decided by the server; attendance facts are merged; free-text edits are merged when safe, otherwise surfaced as conflicts.** No silent drops: every non-applied operation stays visible with a reason.

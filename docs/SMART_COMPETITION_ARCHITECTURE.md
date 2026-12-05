# Smart Competition Architecture — TOKEN 0.11.0 (prototype)

> Prototype behaviour is deterministic and browser-local. «TOKEN Live» timing is simulated from one run record and
> one clock on the same device. The "smart assistant" is a fixture simulation. No AI provider is connected. Nothing
> here is approved until the Product Owner says so.

Sources: `app/src/engine/live.ts` (timing and grading), `app/src/engine/smartcomp.ts` (contracts, quality, bank
statistics, teams, assistant), `app/src/store-live.ts` (actions and permissions), `app/src/screens/live.tsx`,
`app/src/screens/smart.tsx`. Tests: `test/accept_live.py` (L1–L46), `test/accept_comp.py`, `test/accept_v11.py` (CP1–CP20).

## 1. Status of each capability

| Capability | Status |
|---|---|
| Daily competition (schedule, attempt, auto-submit, grading, results, regrade) | Implemented prototype |
| TOKEN Live: waiting room, countdown, per-question timer, lock, reveal, auto/host progression, pause/resume, skip, cancel, late join, reconnect | Implemented prototype, timing is a **deterministic simulation** |
| Split view (host + participant A + B + shared clock) | Implemented as a single-device demonstration, **not** multi-device |
| Scoring modes frozen at start | Implemented |
| Simulated participants kept out of real ranking and rewards | Implemented (defect fix) |
| Granular competition permissions with family scope | Implemented |
| Quality check | Implemented |
| Question bank statistics (usage, correct rate, duplicates, versions) | Implemented |
| Question types: single, multi, true/false, image | Implemented |
| Order, matching, short text (Arabic normalization), poll | Grading contract implemented and tested. Interface deferred |
| Complete-the-verse | Proposed. Needs an approved Bible text source (U3) |
| Audio questions | Deferred to production |
| Smart assistant | **Deterministic simulation** from reviewed fixtures |
| TOKEN Teams | Implemented (automatic balanced split, frozen at start, rewards through the rule engine) |
| Smart Practice | Implemented (no tokens, no ranking, nothing in the ledger) |
| Per-question analytics | Implemented (real participants only, no leaderboard) |
| Celebration | Implemented, respects reduced motion. Approved text «ألف مبروك! أنت فائز في مسابقة النهارده.» |
| Server-authoritative timing and answer acceptance | Production-only |

## 2. Permissions (§184)

| Permission | Allows |
|---|---|
| `comp.manage` | Prepare: create and edit drafts, teams before start, archive, duplicate |
| `comp.import` | Import question files |
| `comp.review` | Review before approval |
| `comp.approve` | Approve a competition waiting for review |
| `comp.publish` | Schedule and publish the competition itself (not results) |
| `comp.host` | Open the waiting room, add simulated participants, next question, finish |
| `comp.start`, `comp.pause`, `comp.resume`, `comp.skip`, `comp.cancel` | The matching host controls |
| `comp.results` | View results |
| `comp.results.publish` | Publish results (this is when rewards are given) |
| `comp.regrade` | Regrade, invalidate a question, change the model answer |
| `comp.rewards` | Team rewards and reward management |
| `comp.export` | Export results |

Each live mutation checks the specific permission **in every family the competition belongs to**, and also checks
structural scope. Responsibilities: «مسؤول المسابقات» (prepare, import, view results), «جدولة المسابقات
واعتمادها» (publish, approve, review), «تقديم المسابقة المباشرة» (host, start, pause, resume, skip, cancel),
«نشر نتايج المسابقات وتصديرها» (publish and export results), «إعادة تصحيح المسابقات» (regrade).

Migration of saved 0.10 data keeps only what 0.10 allowed through a legitimate path:
- whoever could host (score role or the competitions / publishing responsibilities) gets «تقديم المسابقة المباشرة»;
- whoever had the publishing responsibility gets «نشر نتايج المسابقات وتصديرها»;
- custom roles with `comp.publish` get `comp.approve`;
- nobody gets results publishing from `comp.results` alone, and nobody gets regrading from publishing (§184).
The demo competition official (بيتر) has the hosting, results and regrading responsibilities in fresh demo data.

## 3. Grading (§190)

1. Join records split into real participants and simulated participants.
2. Each list is ranked on its own using the run's frozen mode:
   - `accuracy_speed` (default proposal): most correct, then the lowest total time of correct answers;
   - `accuracy`: most correct only, ties are shared;
   - `points`: speed-weighted points, then correct answers.
3. Equal keys share a rank. Several people can be first.
4. A real participant is a winner only with rank 1 **and at least one correct answer**.
5. Rewards: rank 1/2/3 with ≥1 correct get the first/second/third reward. Others who answered get participation.
   Simulated participants get nothing.
6. Rewards are given at results publication, through the `live_comp` rule, once per competition (source reference
   = competition id). Regrading reverses through the unified financial correction engine (no negative balance,
   reconciliation for spent tokens).

Game points are separate from wallet tokens.

## 4. TOKEN Teams (§189)

- Balanced automatic split (2–4 teams) of eligible members, editable before start; `run.teams` freezes at start.
- Team score = sum of correct answers of its members ÷ number of members **assigned**. Absent members count as zero,
  so a bigger team has no advantage and leaving weak members out doesn't help.
- Simulated participants never count. All-zero means no winning team. Ties are shared.
- `awardTeams` (needs `comp.rewards`, after results are published): each member of a winning team gets the
  «competition» rule amount (default 5) via `checkAward` with source `team:<competition>`, so it is idempotent.

## 5. Quality check (§188)

`qualityCheck(questions, timeSec)` returns a score out of 100 with errors and warnings: missing text, fewer than two
options, empty or repeated options, missing or invalid model answer, duplicate questions (Arabic-normalized text),
missing explanation, missing category, Bible question without a reference, long question with a short timer,
options too long for a phone, and every correct answer in the same position. Errors block publication through
the existing `questionIssues` / `liveIssues` gates.

## 6. Smart assistant (§186)

- Labelled «محاكاة» everywhere.
- Topics: أسفار الكتاب المقدس، كنيستنا والطقس، الأعياد والمناسبات. Each fixture question has a verified model answer
  and an explanation, with a chapter-level reference where it applies. No verse is quoted.
- Same input gives the same drafts. Drafts are flagged `aiDraft`.
- Nothing is added until the reviewer ticks each draft. Added questions go into the draft competition only. The
  assistant can't publish, change balances or grant permissions.

## 7. Practice (§191)

The «تدريب ومراجعة» screen uses valid bank questions, filtered by category. It gives immediate feedback and the
explanation. It writes nothing to the ledger or results and has no ranking.

## 8. Production design notes

- The server owns the clock and the run record. Clients render from server time plus the run record (already how
  the prototype is structured: everything derives from `project(run, now)`).
- Answers are accepted only by the server inside the question window. A reconnect never extends time. Future
  questions are never sent early. One answer per question per participant.
- Results publication is a single idempotent server transaction that writes reward transactions.

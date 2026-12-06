# Product Decisions Log — TOKEN 0.12.0

Nothing in this file is a final approval. Final approval belongs to the Product Owner only.

Every decision has one of four classes:

- **Confirmed (PO)**: the Product Owner's own specification states it.
- **Proposed default**: implemented in the prototype as a configurable proposal. It needs PO review.
- **Unresolved**: the prototype avoids committing to an answer. The PO has to decide.
- **Production-only**: it can only be decided or verified with the real backend, devices or providers.

## Review of D1–D23 (from 0.10.0)

| # | Decision | 0.11 review | Class |
|---|---|---|---|
| D1 | Permission precedence: Deny → Allow → responsibility → role. Locked role permissions can't be denied | Kept. Now evaluated per resource (family/class/member) by the central `authorize()` engine (§167). A scoped Deny only blocks inside its scope | Proposed default |
| D2 | Protected permissions (financial, permissions, rules, structure, releases, sensitive export) only by the General Admin | Kept. Also covers `accounts.recovery.privileged` | Proposed default |
| D3 | Overrides can expire and return to inherited | Kept. Expired overrides are shown under «تخصيصات انتهت» | Proposed default |
| D4 | Registration approval is the default for new families | Kept | Confirmed (PO §140) |
| D5 | The final waiver of a reconciliation difference needs the General Admin or explicit `reconcile.waive` | Kept. Now applies to every correction source through the unified engine (§178) | Confirmed (PO §142) |
| D6 | Voluntary token use by exempt members: off by default, choice of 0/100/200 | **Changed**: any whole number from 0 to the allowed maximum (§181). Still off by default | Proposed default |
| D7 | A value change on a rule that already applied becomes a new version from today | Kept. A second edit on the same day updates today's version in place, so no inverted or zero-length ranges | Proposed default |
| D8 | Church-wide rules belong to the General Admin, family rules to the family admin | Kept | Proposed default |
| D9 | Live rewards are given at publish, not at the end of the run | Kept. Publishing results now needs `comp.results.publish` | Proposed default |
| D10 | Live winner: most correct → lowest time → shared rank | Kept as the default mode «accuracy_speed». Other modes are available and frozen at start (§190) | Proposed default |
| D11 | Live points are for display only, never tokens | Kept | Confirmed (PO) |
| D12 | The `live_comp` rule counts in the monthly extra and annual caps | Kept | Proposed default |
| D13 | Simulated participants are labelled, get no tokens, can be disabled per family | **Strengthened**: simulated participants are ranked in a separate list. They never take a real rank, winner place or reward (§190 defect fix) | Proposed default |
| D14 | Skipping a question is allowed only while it is open | Kept. Now needs `comp.skip` | Proposed default |
| D15 | Reading plans use the original Bible rule (5) and the weekly Bible cap (10) | Kept. Completion bonus is still off | Confirmed (PO: original limits) + proposed details |
| D16 | Class servants create class plans; family plans belong to the family admin | Kept | Proposed default |
| D17 | Address visibility and audit | Kept | Proposed default |
| D18 | Imported members get accounts through single-use links (72 h) | Kept. Links are now handled in «إدارة الحساب» with activation and reset purposes | Proposed default |
| D19 | Sensitive export fields need `export.sensitive` | Kept. Each report dataset also has its own permission | Proposed default |
| D20 | No confidential details on lock-screen previews | Kept | Confirmed (PO) |
| D21 | Updates never interrupt live competitions, attendance, payments or unsaved forms | Kept | Confirmed (PO §156) |
| D22 | `releases.manage` belongs to no role | Kept | Proposed default |
| D23 | The live mode is «TOKEN Live / المسابقة المباشرة», no Kahoot branding, PIN or QR | Kept | Confirmed (PO §146) |

## New decisions in 0.11.0

| # | Decision | Class |
|---|---|---|
| D24 | Activation invitation validity is 72 hours by default. The General Admin can set it from 1 to 168 hours | Proposed default (§195) |
| D25 | Password reset link validity is 30 minutes by default. Configurable from 10 to 120 minutes | Proposed default (§195) |
| D26 | A successful reset revokes the user's other sessions by default and never signs the user in automatically | Proposed default |
| D27 | Self-service «نسيت كلمة السر» gives the same response whether or not the account exists, at most 3 requests per hour. For privileged accounts (admins, financial delegates) it only notifies the General Admin and never sends a link | Proposed default |
| D28 | Ordinary servants can only *request* a reset for a member. The class admin, the family admin or the General Admin issue it. Nobody can reset an administrator except the General Admin | Proposed default (§174) |
| D29 | Suspension revokes live links and sessions and keeps the balance and history. Reactivation is a separate, explicit action. Bulk actions never reactivate or reset passwords | Confirmed (PO §171) |
| D30 | Account deletion goes to the admin of the member's family (looked up from the structure, not a fixed ID). Approval then closing anonymizes personal data and keeps the ledger. The balance is never forfeited automatically; the settlement policy is pending | Proposed default + **Unresolved** (settlement policy) |
| D31 | Live competition permissions are split: prepare, import, review, approve, publish (schedule), host, start, pause, resume, skip, cancel, view results, publish results, regrade, rewards, export. Viewing results never allows publishing. Publishing never allows regrading | Confirmed (PO §184) |
| D32 | Live scoring modes: accuracy then speed (default), accuracy only (ties are shared), and points weighted by speed. The mode is frozen into the run at start | Proposed default (§190) |
| D33 | Zero correct answers is never a winner. If no real participant answers correctly, there is no winner | Confirmed (PO §190) |
| D34 | TOKEN Teams score = correct answers ÷ number of members *assigned* to the team. Absent members count as zero. The assignment freezes at start. Each member of the winning team gets the «competition» rule amount (default 5) once per competition | Confirmed (PO: 5 per winning member) + proposed formula |
| D35 | Smart Practice gives no tokens and no ranking. A practice reward needs a separate approved rule | Confirmed (PO §191) |
| D36 | The smart competition assistant is a deterministic simulation from reviewed fixtures. It never publishes, never quotes scripture and requires a per-question review tick | Confirmed (PO §186: no autonomous publishing, no invented quotations) |
| D37 | Question types: single, multi, true/false and image are implemented. Order, matching, short text (Arabic normalization) and polls have tested grading contracts with the interface deferred. Complete-the-verse is a proposal (needs an approved text source). Audio is deferred to production | Proposed default |
| D38 | Rule precedence is class → family → church. Overlapping active rules at the same level are rejected, even partial overlaps. An explicitly disabled activity or a zero-value rule never falls back to another value | Confirmed (PO §179) |
| D39 | Reward duplicates are detected per source (the occasion or competition), not per calendar day | Confirmed (PO §179) |
| D40 | A financial correction reverses only what is available. The rest opens a reconciliation item. The available balance never goes negative silently and ledger entries are never deleted | Confirmed (PO §178) |
| D41 | Absence alerts: the class servants at the family's servant threshold (default 3 weeks), the family admins at the admin threshold (default 4). One alert per absence streak. Never an automatic message to the member or guardian | Confirmed (PO §193) |
| D42 | Suspicious offline scans (recorded time far from save time, or a code that wasn't valid at the recorded time) wait for manual review and are never auto-accepted. Transient failures retry up to 5 times | Proposed default |
| D43 | Exports have no silent row limit; the preview may show fewer rows. CSV cells starting with = + - @ are prefixed with ' | Confirmed (PO §193) |
| D44 | A family admin's individual overrides are always scoped to a family or class they administer. The screen starts in their own family when they have only one | Proposed default |

## Added in 0.12.0 (§196–220)

All of these are **Proposed defaults** or **Unresolved** items implemented as configurable proposals. Each one also appears in the in-app decision centre (`k-decisions`, «مركز قرارات صاحب المنتج»), where the General Admin can record a demo response (approve / reject / request modification). A demo response changes no behaviour and is **not** the Product Owner's final sign-off.

| # | Decision | Status |
|---|---|---|
| D45 | General Admin recovery: another General Admin or a designated backup administrator may issue a recovery link; every use is audited and notifies the other General Admins; an offline written procedure is documented. No recovery from an unverified phone number alone | Proposed default (answers U5, needs PO) |
| D46 | Result privacy: a member sees only their own result; named results, aggregate results, publishing results, publishing winners, regrading, rewards and export are separate permissions. Winner names are shown publicly only with consent | Proposed default (answers U2, needs PO) |
| D47 | Complete-the-verse questions can be published only with an approved Bible source and a recorded human review. The demo source is deliberately unapproved, so verse questions cannot be published in the prototype | Proposed default (U3 still open: which approved text) |
| D48 | Teams: automatic balanced split plus manual editing (names, colours, members) before the start; unassigned eligible members block the start; teams freeze when the run starts | Proposed default (answers U4, needs PO) |
| D49 | Team reward: 5 tokens per member of the winning team through the rule engine, only for members who took part; rewarding absent members is an explicit option, off by default; practice sessions grant nothing | Proposed default |
| D50 | Updates wait while the user is in a critical operation (daily or live competition, hosting, scanning, pending offline scans, payment evidence, booking, unsaved profile or competition draft). Only a security minimum version cannot be postponed; optional updates can be postponed per version | Proposed default |
| D51 | Database-first onboarding: a source ID repeated inside one file is an error that cannot be forced; a source ID that belongs to a member of another family is refused, never merged; provisioning is all-or-nothing | Proposed default |
| D52 | Poll questions are unscored and never rewarded; they appear only in analytics | Proposed default |
| D53 | Closed accounts: the only settlement state in the prototype is «retain recorded» with a mandatory note and a settlement summary; no forfeit, donation, transfer, refund or new withdrawal path | Proposed default (U1 still open) |

## Proposed defaults that still need final review (§195)

All of these are implemented and configurable. **None is approved.**

| Proposed default | Where it lives |
|---|---|
| Activation invitation validity: 72 hours | Security settings (D24) |
| Password reset validity: 30 minutes | Security settings (D25) |
| Live question duration: 20 seconds | Family competition settings |
| Accuracy-first winner selection | Live wizard «طريقة الترتيب» (D32) |
| Shared winners when genuinely tied | Grading engine (D10, D32) |
| Results published automatically unless a review gate is enabled | Family competition settings |
| Rewards only through approved rules after publication | D9, D34 |
| Live rewards configurable and budget-controlled | `live_comp` rule + caps (D12) |
| Reading completion bonus off by default | Plans (D15) |
| Exempt member pays cash by default, optional tokens where approved | D6 |
| Account deletion never forfeits the balance automatically | D30 |

## Unresolved (needs a Product Owner decision)

- **U1**: Settlement policy for the balance of a closed account (keep, cash refund, donate, other). The prototype keeps it recorded.
- **U2**: Who can see competition results by name besides staff. 0.12 proposes D46 (separate permissions + consent).
- **U3**: Whether complete-the-verse questions should exist, and from which approved Bible text.
- **U4**: Team formation policy. 0.12 proposes D48 (automatic + manual).
- **U5**: Recovery for the General Admin account itself. 0.12 proposes D45 (backup administrator + offline procedure).
- **U6**: Production backend framework and database engine — not selected; needs PO approval (decision centre R1).

## Production-only

- Real authentication, password hashing, session tokens and device binding.
- WhatsApp Business delivery status (opening WhatsApp is never proof of delivery).
- Server-authoritative live timing and answer acceptance.
- Real push notifications (FCM/APNs), Google Maps, file storage and Shorebird code push.

# Product Decisions Log — TOKEN 0.13.0

> **0.17.0:** the single entry point for production is `docs/production/PRODUCT_DECISIONS_FINAL.md` (D67–D79 recorded in the PO's 0.17.0 wording, pending confirmation; selected stack E1–E17; open items U1–U12). This file keeps the full history and tests per decision.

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

## Product decision baseline selected in 0.13.0 (§222–234)

The Product Owner selected the following as the **prototype baseline** in §222. They authorize the prototype behaviour; they are **not** final visual approval and **not** approval to start production. Each is marked «اختاره صاحب المنتج للنموذج» in the in-app decision centre (`k-decisions`).

| Area | Selected baseline | In the prototype | Tests |
|---|---|---|---|
| Accounts | Activation link 72 h, reset 30 min, both configurable; purpose-bound and single-use; reset revokes sessions; passwords never shown or exported; suspension keeps balances; explicit reactivation; last General Admin protected; GA recovery by backup admin + documented emergency procedure; no recovery from an unverified phone | Implemented (D24, D25, D45) | accept_v11 AC*, accept_v12 GR1–GR4 |
| Closed accounts | Never forfeits; keeps balance, history and ledger until authorized settlement; no automatic donation/transfer/refund/withdrawal; closing is refused while bookings, reservations or withdrawals are unresolved; open reconciliations and cash dues stay open and are recorded in the settlement summary, the audit and the message — never bypassed silently; **0.14 (approved D58): access closes and the account stays «settlement pending» until final closure after settlement; closure is separate from suspension** | Implemented (D53, D58) | CL1–CL4, FN16, CR7, CR8, v14 DC1–DC4 |
| Organization | One deployment per church; Church → General Service Admin → Family/Service → optional Classes; optional class admin and coordinator; multiple scoped assignments, custom roles, temporary assignments, delegation; family admins promote/transfer inside their family; cross-family transfer needs the General Admin; graduates move on or get «graduated», never deleted | Implemented (decision centre O1) | accept_org, accept_v11 |
| Permissions | Precedence: active account → scope → explicit deny → explicit allow → custom roles → responsibilities → base role; protected invariants separate; family-admin payment-approval delegation kept | Implemented (decision centre O2) | AU, ES, PX, PM |
| Finance | Original values are requirements, not proposals: 1 token = 1 EGP, no expiry, no transfers, annual cap 4,000, quarterly withdrawal ≥ 1,000, 25 % event contribution, budget 200,000 / 300,000 with alerts at 70 % and 90 % | Verified (decision centre F1) | FD1, accept_pa T*, accept_v11 FN* |
| Member exceptions | Switch in the member profile; exempt member: no attendance requirement, zero mandatory tokens, full cash; voluntary tokens off by default, any whole amount when enabled; no auto deduction; booking rules and history untouched | Implemented | accept_exc X1–X30 |
| Daily competition | 10–11 PM Africa/Cairo by default, configurable per family; valid model answers required; results **and** model answers released after close; optional review gate | 0.13 changes the default to «score after close» (was immediate) | FD2, accept_comp |
| Live competition | 20 s default; correct answers first, response time as tie-break, shared winners; accuracy-only option; frozen at start; zero never wins; simulated players never win or earn; review before publication on by default; separate publish / winners / regrade / rewards | Implemented | accept_live, CP1–CP3, CP19 |
| Teams | Automatic + manual; names, colours, reassignment before start; frozen at start; 5 tokens per participating member of the winning team; absent members nothing by default; no duplicates; practice nothing | Implemented (D48, D49) | TM1–TM5 |
| Result privacy | Own results; named results in scope; separate aggregate / publish / winners / regrade / rewards / export permissions; public winner names need consent; no permanent ranking, no member classification, no spiritual scores | Implemented (D46) | RP1–RP6, AN1–AN5 |
| Bible reading / verse | Original reading values and weekly cap; completion bonus off by default; verse questions included; **Van Dyke suggested, not approved** — publishing stays blocked, demo content labelled, no invented quotations | Implemented; source decision still open (U3) | FD5, QT6, QT7, QT11 |

## Selected by the Product Owner in 0.14.1

| # | Selected wording | In the prototype | Tests |
|---|---|---|---|
| D64 | "Recorded recipient opt-in is mandatory for outbound WhatsApp communication." | Consent events per person, recipient (account holder / guardian) and category (activation invitations, account recovery, trips and bookings, competitions and activities, church announcements, general reminders); states granted / not recorded / declined / withdrawn; date, source, recorder, phone snapshot, history and audit. Members with a guardian on record need the guardian's opt-in as well. Checked before individual, bulk, retry, resend and TOKEN-initiated manual sharing, immediately before each send (a withdrawal after queueing stops the next send). No consent from a phone number, account or earlier invitation. A refusal or withdrawal cannot be overridden by any administrator; only the person himself can opt in again (`x-consent`). Decliners keep normal access; links can be handed over in person. The former 0.14.0 setting «لازم موافقة متسجلة» was removed (no override). Delivery/read states are never simulated | accept_v141 CN1–CN20, accept_cd D16 (updated), accept_v14 WA2–WA8 (fixtures updated) |
| D58 (verification, §253) | — | Every unresolved obligation (open reconciliation, outstanding cash, unresolved booking, reserved tokens, pending withdrawal) disables access and keeps the account settlement-pending; final closure refused until all are resolved; nothing forfeited | accept_v141 DV1–DV11, accept_v13 CR8 (updated) |

## Approved by the Product Owner for the design phase (0.14.0)

Approved in the 0.14.0 request (quoted), implemented and tested. Approval for the design phase is not final visual approval and not approval to start production.

| # | Approved wording | In the prototype | Tests |
|---|---|---|---|
| D58 | "Separate account suspension from final financial closure. Unresolved financial obligations must remain in a settlement-pending state." | Closing with an open reconciliation or cash due closes **access** (account inactive, links revoked, devices signed out) and keeps the request in «الدخول مقفول — التسوية المالية مستنية» with personal data kept. «إغلاق نهائي» is refused until the obligations are settled; only then is personal data anonymized. Closure never sets the suspension flag; suspension stays a separate action. Unresolved bookings, reservations and withdrawals still block closing. The balance and ledger are never forfeited | accept_v14 DC1–DC4; accept_v12 CL1–CL4 (CL4 updated for D58); accept_v11 FN16; accept_v13 CR7–CR8 |
| D60 | "Simple permission mode by default for Family Admins and Advanced mode for the General Admin. Remember each user's preference." | Default by role; the choice is stored per user (`prefs.permModes[userId]`) | accept_v14 DC5–DC6; accept_pa P3–P4 (fixture opens «متقدم» first, per D60); accept_v13 PM1–PM6 |
| D61 | "Restrict technical JSON exports to authorized migration administrators with appropriate export permissions." | JSON offered and accepted only with `data.import` **and** `export.data`; the General Admin is no longer an automatic exception; audited | accept_v14 DC7–DC8; accept_v13 EX6 |
| D62 | "Allow unreviewed Bible questions as drafts only. Block their use until the source and answers are approved." | A verse question without human review or with an unapproved source saves as «مسودة» (form notice and bank badge with the reasons); it fails competition validation and is excluded from automatic selection | accept_v14 DC9–DC10; accept_v13 QI-series |
| D63 | "Staff can view private practice summaries within their scope, but detailed questions and answers remain private to the member." | The summary renders only for members inside the viewer's scope; questions and answers are never shown to staff | accept_v14 DC11–DC12; accept_v13 PH1–PH4 |

Prototype-default choices made in 0.14.0 (documented, reversible — not new features):

| # | Choice | Why |
|---|---|---|
| D64 | Superseded in 0.14.1 by the selected D64 policy above (opt-in mandatory) | — |
| D65 | Approved invitation templates are managed by the General Admin (setting «قوالب الرسائل», on by default) | §96 «The General Admin must be able to manage approved communication templates» |
| D66 | Default WhatsApp recipient for a member invitation is the guardian when a guardian number exists, otherwise the member; the sender can switch per invitation | Minors' contact goes through guardians by default |

## Added in 0.13.0

| # | Decision | Status |
|---|---|---|
| D54 | Daily competition score and model answers shown after the competition closes (default `showScore: after_close`) | Selected baseline (§230) |
| D55 | Live competition results wait for review before publication by default | Selected baseline (§231) |
| D56 | Van Dyke listed as a *suggested, unapproved* verse source; no Bible text stored | Selected baseline, approval open (§234) |
| D57 | Cross-family transfers need the General Admin; graduates are never deleted | Selected baseline (§223) |
| D58 | Superseded in 0.14.0 by the approved D58 below (settlement-pending state) | — |
| D59 | Permission precedence as listed in §224 | Selected baseline |
| D60 | Superseded in 0.14.0 by the approved D60 below | — |
| D61 | Superseded in 0.14.0 by the approved D61 below | — |
| D62 | Superseded in 0.14.0 by the approved D62 below | — |
| D63 | Superseded in 0.14.0 by the approved D63 below | — |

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

## Added in 0.15.0 — need a Product Owner decision

The prototype implements each item on the default shown; none of them is a final approval.

| ID | Decision | Prototype default | Alternatives | Tests |
|---|---|---|---|---|
| D67 | Super Admin access to sensitive data | No pastoral, personal-address, attendance, booking or financial read access by role; another Super Admin can open read access until the end of the day with a reason, audited and revocable | permanent full access; no access at all | accept_v15 SA25 |
| D68 | Mapping of the existing families to the new Church → Service → (Families) → Classes model | Each existing family becomes a service without families with the same classes and admins; no user changes scope | merge the current families under one service with families | SA21, SB8 |
| D69 | Settings shared by all churches (role templates, operational settings, security policy, token values) | One shared set; edited only by the Super Admin once more than one church exists; each church can switch features off | separate settings per church | SA12 |
| D70 | Competition official per service | A new competition-official account is the «خادم التقييم والمسابقات» role for its church; for one service, the responsibility is given to a servant of that service | a dedicated service-scoped competition role | SA16 |
| D71 | Effect of suspending a church | Its accounts cannot sign in until reactivation; nothing is deleted | suspend without blocking sign-in | SB6 |
| D72 | Transfers between churches | Not allowed (data isolation) | transfer with approval of both churches | SB7 |

**Conflicts recorded:** the 0.14.1 design freeze and its «no new product modules» gate are superseded by the Product Owner's 0.15.0 request; rule BR-O1 «one church per deployment» is replaced by multi-church with isolation (single-church behaviour unchanged).

## Added in 0.16.0 — need a Product Owner decision

| ID | Decision | Prototype default | Alternatives | Tests |
|---|---|---|---|---|
| D73 | TOKEN Live room code | 6 digits, created when the waiting room opens, unique among active rooms; the code only finds the room — eligibility (account, class, service) is still checked | a new code per session; an 8-digit code | accept_v16 LV1, LV4 |
| D74 | Names on shared screens | Participants and the projector see first names only; the host sees full names; the host can switch to «count only»; member photos never appear on the projector | count only by default; full names | LV3, LV10 |
| D75 | Removing a participant | Host only, before the start, with a recorded reason; the member is notified and cannot re-enter the same competition | at any time; without blocking re-entry | LV9 |
| D76 | TOKEN Live sounds | Simple tones synthesized in the app (no Kahoot sounds or music), on by default with their own switch and volume; respect sound settings and reduced motion | off by default; licensed sounds from a sound designer | LV17 |

**Unchanged by 0.16.0:** all approved decisions (D58–D66), the 0.15 Super Admin decisions (D67–D72) and the competition rules (no model answers before a question closes, verse source rules, no rewards for simulated participants, no permanent ranking).

## Added in 0.16.1 — need a Product Owner decision

| ID | Decision | Prototype default | Alternatives | Tests |
|---|---|---|---|---|
| D77 | Offline-First | Mandatory architecture; attendance and cash requests are recorded offline and confirmed by the server at sync (one attendance and one reward; cash never executed offline) | local router/server; record after returning home | accept_v161 O1–O14 |
| D78 | Offline validity | "stale data" warning after 24 h without sync; proposed block of sensitive operations after 7 days (production) | 3 days; 14 days | O12 |
| D79 | Searchable pickers | people pickers become a searchable list above 8 people, other lists above 20 options; manual attendance always searchable | always searchable; other thresholds | S1–S5 |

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

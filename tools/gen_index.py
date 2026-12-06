"""Generates docs/requirements/MASTER_REQUIREMENTS_INDEX.md and docs/DESIGN_READINESS_REPORT.md from one table (§197, §220)."""
import pathlib, sys, collections
ROOT = pathlib.Path(sys.argv[1])
V = 'Verbatim'; RS = 'Restated (original text not available)'; SUM = 'Summary of voice notes (no transcript)'
IT, VA, PA, MI, PO, PR = 'Implemented and tested', 'Implemented, awaiting visual approval', 'Partially implemented', 'Missing', 'Policy awaiting approval', 'Production-only'
F = {'x13': 'EXTENSION_221_244.md', 'm': 'MASTER_001_083.md', 'a84': 'ADDENDUM_084_101.md', 'a102': 'ADDENDUM_102_115.md', 'a116': 'ADDENDUM_116_135.md', 'a136': 'ADDENDUM_136_160.md', 'au': 'AUDIT_161_195.md', 'x': 'EXTENSION_196_220.md', 'v': 'VOICE_TRANSCRIPTS.md'}
# id, §, file, text, requirement, screens/workflow, roles, permissions, domain logic, configuration, tests, status, limitations, PO approval
R = [
 ('R001','1–6','m',V,'Design-first prototype; product identity; smart, simple mobile design','whole app; brand settings `a-brand`','all','—','—','branding','smoke, images, UX1–UX10',VA,'Real-device visual review pending','Not approved'),
 ('R002','7–10','m',V,'Hierarchy church → General Admin → family → class; who grants permissions','`a-org`, `k-struct`','General Admin, family admin','org.manage, org.global, struct.manage','one church per deployment','structure per family','accept A1–A27, accept_org','IT','—','Not approved'),
 ('R003','11–12','m',V,'Permission engine and roles/permissions screen','`k-perms`, `k-roles`, `a-perms`','General Admin, family admin','perms.manage','engine/authz.ts (inherit/allow/deny, scope, locked, protected invariants)','role templates, custom roles','accept_pa P1–P18, accept_v11 AZ/RL, accept_v12 AU1–AU12, ES1–ES12, PX1–PX5','IT','—','Not approved'),
 ('R004','13–14','m',V,'Full CRUD and delete/archive policy','most modules; `docs/CRUD_MATRIX.md`','by module','by module','archive instead of hard delete for financial records','—','flows, edge, accept_v11 PR*',PA,'Entity-by-entity CRUD audit still open for a few minor entities','Not approved'),
 ('R005','15–17','m',V,'Dashboards: General Admin, family admin, servant','`a-home`, `s-home`','admin, servant','members.class / members.all','scoped figures','—','smoke, routes','IT','—','Not approved'),
 ('R006','18','m',V,'Servant adds a member directly (subject to family registration policy)','`s-members`, `k-reg`','servant','members.class, members.register.approve','registration routing','registration default per family','accept A9–A12, accept_org G1–G7','IT','—','Not approved'),
 ('R007','19','m',V,'Unified member profile','`s-member--id`','servant, admin','members.class','—','—','accept_v11 PR1–PR4',PA,'Reading-plan tab inside staff profile still summary-only','Not approved'),
 ('R008','20–21','m',V,'Assignments, transfers, class promotion, graduation','`a-transfer`, `a-promote`','admin','transfer.manage, promotion.manage','per-resource checks (0.12)','—','accept A15–A27, accept_exc X27, accept_v12 AU*',PO,'Promotion/graduation policy (D-series) awaiting PO','Pending'),
 ('R009','22–23','m',V,'Accounts, invitations, manual WhatsApp','`k-accounts`, `k-invites`','servant, admin','accounts.*','single-use links; no plaintext passwords','invite 72 h, reset 30 min','accept_cd D15–D22, accept_v11 AC1–AC34',PO,'72 h / 30 min proposed (P1, P2)','Pending'),
 ('R010','24–26','m',V,'Member app, attendance, QR, sessions','`m-home`, `s-attend`, `k-sessions`','member, servant','attendance.scan, sessions.manage','rotating QR window, 48 h window','QR window','flows, accept_pa S1–S5','IT','Camera scanning simulated','Not approved'),
 ('R011','27–29','m',V,'Original token rules, engine, wallet','`k-rules`, wallet','admin','rules.configure, rules.family','versioned rules; 1 token = 1 EGP; no transfers; annual cap','rules per class/family/church','accept_pa T1–T13, accept_v11 FN5–FN12',PO,'Rule values are proposals','Pending'),
 ('R012','30','m',V,'No ranking / classification of members','—','—','—','removed features preserved as removed','—','accept A28, accept_v12 AN1–AN5','IT','—','Not approved'),
 ('R013','31','m',V,'Follow-up (افتقاد) and escalation','`s-follow`, `k-care`','servant, admin','follow.class, follow.escalated','thresholds 3/4 weeks','thresholds per family','accept_cd C12–C13, accept_v11 PR8–PR9, accept_v12 AU4/AU9','IT','—','Not approved'),
 ('R014','32','m',V,'Bible reading plans','`k-plans`, `m-plans`','admin, member','plans.manage','completion bonus off by default','per plan','accept_cd C1–C11',PO,'Bonus policy proposed','Pending'),
 ('R015','33–45','m',V,'Daily competition, question bank, import, grading','`c-home` … `c-settings`','score servant, admin, member','comp.*','grading engine; caps','per family competition settings','accept_comp K1–K33, accept_live F1–F4','IT','—','Not approved'),
 ('R016','46–83','m',V,'Notifications, reports, privacy, accessibility, testing and remaining master sections','module by module (`docs/PRODUCT_GAPS.md`)','all','by module','—','—','all suites',PA,'See PRODUCT_GAPS for the remaining items','Not approved'),
 ('R017','84–86','a84',RS,'Flutter, Shorebird code push, release management','`x-updates`, `k-versions`','member, technical owner','releases.manage','critical-operation deferral; urgent security vs optional; platform/build/patch/env/status/rollback','release fields','accept_cd D33–D40, accept_v12 UP1–UP13',PR,'Real Shorebird/Flutter is production work; UX simulated','Not approved'),
 ('R018','87–89','a84',RS,'Addresses, Google Maps, pastoral visit','`x-address`, `k-visit`','member, servant','members.address','no tracking; private access','—','accept_cd D1–D9',PR,'Fictional map; Google Maps production-only','Not approved'),
 ('R019','90–95','a84',RS,'Central data management, database-first onboarding, bulk provisioning','`k-data`, `k-accounts` (bulk)','General Admin, family admin','data.import, accounts.bulk.provision','matching by source ID; no cross-family merge; duplicate source ID refused; all-or-nothing provisioning; no wallet reset','duplicate policy, update existing','accept_cd D10–D15, accept_v11 PR6–PR7, accept_v12 DB1–DB11','IT','Excel/CSV optional only (never the operational database)','Not approved'),
 ('R020','96–98','a84',RS,'Bulk WhatsApp invitations, exports','`k-invites`, `k-export`','admin','accounts.bulk.invite, export.data','wa.me is not delivery proof; CSV injection guard','templates','accept_cd D16–D28',PR,'WhatsApp Business API production-only','Not approved'),
 ('R021','99–101','a84',RS,'Firebase notifications and settings','`x-devices`, `x-notices`','all','—','lock-screen privacy; deep links checked against permissions','preferences','accept_cd D29–D32',PR,'FCM/APNs production-only','Not approved'),
 ('R022','102–112','a102',V,'Member exceptions, booking eligibility, reports','`k-exc`, booking flow','admin, servant','members.exceptions.*','eligibility snapshot; exempt pays cash by default','exception reasons','accept_exc X1–X30',PO,'Voluntary token policy off by default','Pending'),
 ('R023','113','a102',V,'Review decisions: competitions, ranking, promotion, graduation','`k-decisions`','General Admin','audit.view (read), General Admin (respond)','demo responses only','—','accept_v12 DC1–DC4',PO,'Decisions listed for PO','Pending'),
 ('R024','114–115','a102',V,'Demo scenario, acceptance tests, coverage report','`x-demo`, `x-docs`','all','—','—','—','accept_exc','IT','—','Not approved'),
 ('R025','116–117','a116',V,'One church with many families (not multi-tenant)','—','—','—','one church per deployment','—','accept_org, accept_v11 AZ*','IT','—','Not approved'),
 ('R026','118–121','a116',V,'Dynamic structure per family; safe changes','`k-struct`','General Admin, family admin','struct.manage','families without classes supported','structure per family','accept_org S1–S10, accept_v12 AU8','IT','—','Not approved'),
 ('R027','122–126','a116',V,'Base/optional roles, responsibilities, class admin, servants coordinator','`k-roles`, `k-coord`','admin','perms.manage, servants.coordinate','delegation limited to grantable responsibilities','—','accept_org C1–C2, accept_v12 ES5',PO,'Optional role set awaiting PO','Pending'),
 ('R028','127–130','a116',V,'Servant and member experience; registration approval routing','`k-reg`','servant, member','members.register.approve','dynamic routing','per family default','accept_org G1–G7, flows','IT','—','Not approved'),
 ('R029','131–133','a116',V,'Attendance cancel/correct with exact token reversal','`k-att`','admin','attendance.correct.*','exact reversal; reconciliation when spent','—','accept_org A1–A12','IT','—','Not approved'),
 ('R030','134–135','a116',V,'Verification, matrices, demo centre, publishing','`x-docs`, `x-demo`, docs/','—','—','—','—','gen_docs, gen_acceptance','IT','—','Not approved'),
 ('R031','136–139','a136',V,'Individual permissions centre (inherit/allow/deny, templates, bundles, expiry, scope, explanation, precedence, preview, audit)','`k-perms`','General Admin, family admin','perms.manage','central engine','—','accept_pa P1–P18, accept_v12 PX1–PX5','IT','—','Not approved'),
 ('R032','140–141','a136',V,'Registration defaults; attendance sessions','`k-struct`, `k-sessions`','admin','sessions.manage','48 h window while open','per family','accept_pa G1, S1–S5','IT','—','Not approved'),
 ('R033','142–145','a136',V,'Reconciliation; voluntary token use; versioned earning rules + simulator','`k-att` → تسويات, `k-rules`','admin','reconcile.waive, rules.configure','prospective changes; duplicate/conflict prevention','rules','accept_pa R1–R3, T1–T13, V1–V2',PO,'Voluntary policy off by default','Pending'),
 ('R034','146–151','a136',V,'Competition Centre, TOKEN Live wizard, state machine, timers, host centre, grading','`c-home`, `c-live*`, `m-live`','score, admin, member','comp.host … comp.rewards','accuracy-first; shared ties; zero never wins; frozen scoring','live time, rewards','accept_live L1–L46, accept_v11 CP*',IT,'Single-device simulation; server timing production-only','Not approved'),
 ('R035','152–156','a136',V,'Reading plans + follow-up review; addresses; data centre; invitations; notifications; updates','see R014, R018–R021','—','—','—','—','accept_cd',PA,'Production integrations simulated','Not approved'),
 ('R036','157–160','a136',V,'Financial & UX audit; gap analysis; mandatory tests; documentation','docs/','—','—','—','—','all suites','IT','—','Not approved'),
 ('R037','161–165','au',V,'Role, baseline, design-first boundary; restore requirements; publish source and tests','repo `app/`, `test/`, `docs/requirements/`','—','—','—','—','run_all',IT,'§84–101 original text still missing','Not approved'),
 ('R038','166','au',V,'Single-church architecture','—','—','—','no church switching','—','accept_v11 AZ*','IT','—','Not approved'),
 ('R039','167–170','au',V,'Resource-scoped authorization; smart permission administration; regression audit','engine/authz.ts, `k-perms`','admin','perms.manage','fail closed on invalid/missing/contradictory context (0.12)','—','accept_v11 AZ1–AZ15, RL1–RL12, accept_v12 AU1–AU12','IT','—','Not approved'),
 ('R040','171–177','au',V,'Central account management, activation, reset, delegated recovery, WhatsApp, bulk provisioning, account security UX','`k-accounts`','admin, servant','accounts.*','no plaintext passwords; single-use links','72 h / 30 min','accept_v11 AC1–AC34, accept_v12 GR1–GR4',PO,'Validity periods proposed','Pending'),
 ('R041','178–182','au',V,'Unified financial correction, rule engine fixes, original token audit, exceptions/bookings audit, account deletion/graduation','engine/fin.ts, `k-accounts` (deletion)','admin','ledger.reverse, accounts.delete.review','never negative available balance; reconciliation','—','accept_v11 FN1–FN18, accept_v12 CL1–CL4',PO,'Closure settlement policy U1/P7','Pending'),
 ('R042','183–192','au',V,'Smart competition platform, permissions, Live, builder, bank, quality, Teams, fair winners, practice, celebrations','competition centre','score, admin, member','comp.*','see R034','—','accept_v11 CP1–CP20, accept_v12 QT/TM/AN',IT,'—','Not approved'),
 ('R043','193–195','au',V,'Remaining modules, acceptance/regression testing, release','docs/, Pages, artifact','—','—','—','—','all suites',IT,'—','Not approved'),
 ('R044','196','x',V,'Role and scope of 0.12 (no Flutter/backend/real integrations)','—','—','—','—','—','—','IT','—','Not approved'),
 ('R045','197','x',V,'Master requirements index','this file','—','—','—','—','—','IT','—','Not approved'),
 ('R046','198','x',V,'Archive §84–101 consolidated restatement (not verbatim)','`docs/requirements/ADDENDUM_084_101.md`','—','—','—','—','—','IT','Original text not available — restatement labelled','Not approved'),
 ('R047','199','x',V,'Audio requirement summary','`docs/requirements/VOICE_TRANSCRIPTS.md`','—','—','—','—','—',PA,'No transcript exists; summary only','Not approved'),
 ('R048','200','x',V,'One-church deployment','—','—','—','—','—','accept_v11 AZ*, routes','IT','—','Not approved'),
 ('R049','201','x',V,'Authorization audit (12 scenarios, fail closed, navigation checks never authorize mutations)','engine/authz.ts `checkCtx`','—','—','unknown/empty/contradictory contexts refused','—','accept_v12 AU1–AU12','IT','—','Not approved'),
 ('R050','202','x',V,'Escalation paths; protected invariants; locked-deny exception; suspension and isolation precedence','store.tsx updateStaff, store-comp setResp','admin','perms.manage, users.manage','runtime field whitelist; delegation limits','—','accept_v12 ES1–ES12','IT','—','Not approved'),
 ('R051','203','x',V,'Smart permission UX (presets, groups, search, effective explanation, expiry, scope/impact preview, high-risk warnings, comparison, restore inherited)','`k-perms--id`, `k-roles`','General Admin, family admin','perms.manage','presets all-or-nothing, scoped only','presets (engine/perm.ts)','accept_pa P*, accept_v12 PX1–PX5',PA,'No separate simple/advanced mode — presets + an all/allowed/custom filter instead','Not approved'),
 ('R052','204','x',V,'Account recovery incl. General Admin recovery (backup admin + offline procedure)','`k-accounts--sec`','General Admin, backup admin','accounts.password.reset.issue','no recovery by phone number alone','backupAdminId','accept_v12 GR1–GR4',PO,'U5','Pending'),
 ('R053','205','x',V,'Closure settlement states and summary; no automatic forfeit/donate/transfer/refund','`k-accounts` deletion review','admin','accounts.delete.review','settlement «retain» only; note required','—','accept_v12 CL1–CL4, accept_v11 FN15–FN16',PO,'U1/P7 settlement policy','Pending'),
 ('R054','206','x',V,'Competition Hub','`c-home`','score, admin','comp.view','—','—','accept_comp, accept_v11 CP*','IT','—','Not approved'),
 ('R055','207','x',V,'All question type interfaces (single, multi, tf, image, order, match, short, poll, verse, audio) with preview, validation, editing, duplication, reordering, import, bank reuse, version history','`c-bank`, QuestionForm, participant views','score, admin, member','comp.manage','engine/qtypes.ts; polls unscored','—','accept_v12 QT1–QT12',PA,'Text import creates single/multi/true-false only (new types are made in the editor); audio is a simulated player','Not approved'),
 ('R056','208','x',V,'Complete-the-verse with approved source and human review; no fabricated verses','TypeEditor (verse)','score, admin','comp.manage','publish blocked without approved source + review','config.bibleSources','accept_v12 QT6, QT7, QT11',PO,'No approved Bible text selected (U3)','Pending'),
 ('R057','209','x',V,'Assistant: labelled simulation, human review, never publish/fabricate/judge faith','`c-analytics`','score, admin','comp.view','deterministic suggestions only','—','accept_v12 AN2–AN4',IT,'Real AI provider not connected (by requirement)','Not approved'),
 ('R058','210','x',V,'Learning analytics without spiritual scores or permanent ranking','`c-analytics`, `m-learning`','admin, member','comp.view, comp.results.own','aggregates only; member sees own','—','accept_v12 AN1–AN5','IT','—','Not approved'),
 ('R059','211','x',V,'Live rules (20 s default, accuracy-first, shared ties, accuracy-only option, zero never wins, frozen scoring, sims separate)','`c-live-edit`, engine/live.ts','score, admin','comp.host','frozen scoring and eligible questions','liveTime','accept_live, accept_v11 CP1–CP3, CP19',PO,'P3/P4/P5 proposed defaults','Pending'),
 ('R060','212','x',V,'Teams: auto + manual, names, colors, preview, size warnings, unassigned validation, freeze, 5 tokens per winning member via rules, no duplicates, practice no rewards','`c-live-host` ManualTeams','score, admin','comp.host, comp.rewards','teamPlanIssues; awardTeams','teamRewardAbsent (default off)','accept_v12 TM1–TM5, accept_v11 CP9–CP11',PO,'N1 absent-member reward, U4','Pending'),
 ('R061','213','x',V,'Result privacy and separate permissions (own, named, aggregate, publish results, publish winners, regrade, rewards, export); consent-based winner display','`c-live-host`, results screens','admin, member','comp.results.own/aggregate, comp.results, comp.winners.publish …','names hidden without permission; consent switch','—','accept_v12 RP1–RP6',PO,'U2','Pending'),
 ('R062','214','x',V,'Financial integrity incl. reserved balances and already-spent rewards during regrading','engine/fin.ts','admin','ledger.reverse','reconciliation instead of negative balance','—','accept_v11 FN1–FN4, FN18, CP8','IT','—','Not approved'),
 ('R063','215','x',V,'Update protection: 10 critical scenarios, drafts preserved, urgent security vs optional','`x-updates`, `k-versions`','all','releases.manage (management)','busyReasonOf + useCritical registry','release urgency','accept_v12 UP1–UP13',VA,'Shorebird restart simulated in one browser tab','Not approved'),
 ('R064','216','x',V,'Database-first onboarding tests','`k-data`','admin','data.import','see R019','—','accept_v12 DB1–DB11','IT','—','Not approved'),
 ('R065','217','x',V,'Mobile UX audit (widths, orientation, RTL, theme, large text, keyboard, safe area, touch targets, long text, large data, states)','whole app; `x-states`; `docs/ux/`','all','—','—','—','accept_v12 UX1–UX10, accept_v11 UX1–UX4',VA,'Automated headless checks + screenshots; real-device review still required','Not approved'),
 ('R066','218','x',V,'PRODUCT_DECISIONS update and in-app Arabic PO decision centre','`k-decisions`, `docs/PRODUCT_DECISIONS.md`','General Admin (respond), admins (read)','audit.view','demo responses ≠ final sign-off','—','accept_v12 DC1–DC4',VA,'Final sign-off happens outside the prototype','Not approved'),
 ('R067','219','x',V,'Reproduce baseline, no weakened tests, separate tests, SHA-256 of tested/published build, CI validation workflow','`test/`, `.github/workflows/validate.yml`','—','—','—','—','run_all (14 suites)','IT','—','Not approved'),
 ('R068','220','x',V,'Publish 0.12.0 with deliverables and DESIGN_READINESS_REPORT','repo, Pages, artifact','—','—','—','—','—','IT','—','Not approved'),
 ('R069','voice','v',SUM,'Requirements given in voice notes','see `VOICE_TRANSCRIPTS.md`','—','—','—','—','—',PA,'Only a summary exists; no verbatim transcript','Not approved'),
 ('R070','prod','m',V,'Production backend, database engine, real auth, providers','`docs/PRODUCTION_ARCHITECTURE.md`','—','—','—','—','—',PR,'Framework/database not selected without PO approval','Pending'),
]

# ---- 0.13 updates (§221–244): functional status changes backed by executed tests ----
UPD = {
 'R004': (IT, 'flows, edge, accept_v11 PR*, accept_v13 CR1–CR8, QH1–QH5', 'None in the CRUD audit; intentionally unavailable operations documented in CRUD_MATRIX'),
 'R007': (VA, 'accept_v11 PR1–PR4, accept_v13 MP1–MP7', 'Visual review of the long profile on a real phone'),
 'R008': (IT, 'accept A15–A27, accept_exc X27, accept_v12 AU*', '—'),
 'R009': (IT, 'accept_cd D15–D22, accept_v11 AC1–AC34', '—'),
 'R011': (IT, 'accept_pa T1–T13, accept_v11 FN5–FN12, accept_v13 FD1', '—'),
 'R014': (IT, 'accept_cd C1–C11, accept_v13 MP2–MP4', '—'),
 'R016': (PA, 'all suites', 'Remaining master sections tracked in PRODUCT_GAPS (generated PDF, real-device review)'),
 'R022': (IT, 'accept_exc X1–X30, accept_v13 CR3', '—'),
 'R023': (IT, 'accept_v12 DC1–DC4, accept_v13 FD3–FD4', '—'),
 'R027': (IT, 'accept_org C1–C2, accept_v12 ES5', '—'),
 'R033': (IT, 'accept_pa R1–R3, T1–T13, V1–V2, accept_v13 CR4', '—'),
 'R035': (PA, 'accept_cd, accept_v13 MP2–MP4', 'Production integrations simulated'),
 'R040': (IT, 'accept_v11 AC1–AC34, accept_v12 GR1–GR4', '—'),
 'R041': (IT, 'accept_v11 FN1–FN18, accept_v12 CL1–CL4, accept_v13 CR7, CR8', '—'),
 'R047': (PA, '—', 'No transcript exists; §240 adds the PO description of the two audio requirements, recorded as a description'),
 'R051': (VA, 'accept_pa P*, accept_v12 PX1–PX5, accept_v13 PM1–PM6', 'Visual review of both modes'),
 'R052': (IT, 'accept_v12 GR1–GR4', '—'),
 'R053': (IT, 'accept_v12 CL1–CL4, accept_v11 FN15–FN16, accept_v13 CR7, CR8', '—'),
 'R055': (IT, 'accept_v12 QT1–QT12, accept_v13 QI1–QI12, QH1–QH5', 'Audio playback and images are simulations (no file storage)'),
 'R056': (IT, 'accept_v12 QT6, QT7, QT11, accept_v13 FD5', 'Church approval of the Van Dyke text and usage rights'),
 'R059': (IT, 'accept_live, accept_v11 CP1–CP3, CP19', '—'),
 'R060': (IT, 'accept_v12 TM1–TM5, accept_v11 CP9–CP11', '—'),
 'R061': (IT, 'accept_v12 RP1–RP6', '—'),
 'R065': (VA, 'accept_v12 UX1–UX10, accept_v13 MX1–MX2', 'Real-device review still required'),
}
POLICY = {  # policy decision status per row
 'R008': 'Selected baseline 0.13 (O1)', 'R009': 'Selected baseline 0.13 (P1, P2)', 'R011': 'Original requirement (F1)', 'R014': 'Selected baseline 0.13 (bonus off)',
 'R022': 'Selected baseline 0.13 (§229)', 'R023': 'Decision centre in place', 'R027': 'Selected baseline 0.13 (§223)', 'R033': 'Selected baseline 0.13', 'R040': 'Selected baseline 0.13',
 'R041': 'Selected baseline 0.13', 'R051': 'D60 default mode proposed', 'R052': 'Selected baseline 0.13 (U5)', 'R053': 'Selected baseline 0.13 (P7)', 'R056': 'Open — source approval (U3)',
 'R059': 'Selected baseline 0.13 (P3–P6)', 'R060': 'Selected baseline 0.13 (U4, N1)', 'R061': 'Selected baseline 0.13 (U2)', 'R070': 'Open — needs PO (R1)', 'R003': 'Selected baseline 0.13 (O2)', 'R039': 'Selected baseline 0.13 (O2)',
}
PROD = {'R017': 'Flutter + Shorebird', 'R018': 'Google Maps', 'R019': 'Central backend + database', 'R020': 'WhatsApp Business Cloud API', 'R021': 'FCM / APNs', 'R034': 'Server clock + realtime channel', 'R035': 'Backend, push, maps',
        'R055': 'Secure file storage (audio/images)', 'R063': 'Shorebird', 'R070': 'Backend framework + database (undecided)', 'R010': 'Camera scanning on device', 'R057': 'AI provider (optional, needs PO)', 'R064': 'Central backend import service', 'R065': 'Physical devices', 'R007': '—'}
NEW = [
 ('R071','221','x13',V,'Continuity: same artifact, no new modules, no Flutter/backend/real providers','—','—','—','—','—','run_all',IT,'—','—'),
 ('R072','222','x13',V,'Product decision baseline (accounts, closed accounts) recorded','`k-decisions`, PRODUCT_DECISIONS','General Admin','audit.view','selected ≠ visual approval ≠ production','security settings','accept_v13 FD3–FD4, CR7, accept_v12 GR*',IT,'—','—'),
 ('R073','223–224','x13',V,'Organizational and permission decisions (precedence, scopes, delegation)','`k-perms`, `k-struct`','admins','perms.manage','central engine','—','accept_v12 AU/ES, accept_v13 PM5',IT,'—','—'),
 ('R074','225','x13',V,'Simple and advanced permission modes on one engine','`k-perms--id`','General Admin, family admin','perms.manage','presets = scoped individual grants','permMode','accept_v13 PM1–PM6',VA,'Visual review of both modes','—'),
 ('R075','226','x13',V,'Unified member profile as the operational workspace','`s-member--id`, `a-member--id`','servant, admin','by section (financial, pastoral, address)','per-member permission checks','—','accept_v13 MP1–MP7',VA,'Visual review on a phone','—'),
 ('R076','227','x13',V,'Entity-by-entity CRUD audit with lifecycle operations','CRUD_MATRIX','by module','by module','reopen/restore/renew/settle; no hard delete of history','—','accept_v13 CR1–CR8',IT,'—','—'),
 ('R077','228–234','x13',V,'Financial, exception, daily, live, team, privacy and verse decisions applied','competition centre, wallet, exceptions','admins, members','by module','original values preserved','defaults','accept_v13 FD1–FD5 + earlier suites',IT,'Verse source approval (U3)','—'),
 ('R078','235–237','x13',V,'Structured question import/export, version history, private practice history','`c-import`, `c-bank`, `m-practice-history`','score servant, admin, member','comp.import, comp.manage, comp.take','schema token-questions/1; restore = new version; practice never rewarded','—','accept_v13 QI1–QI12, QH1–QH5, PH1–PH4',IT,'Media files simulated','—'),
 ('R079','238–239','x13',V,'Database-first onboarding and complete reports/exports (CSV, genuine XLSX, print-to-PDF, technical JSON)','`k-data`, `k-export`','admins','data.import, export.data, export.sensitive','filters, field selection, preview, row counts, audit, injection guard, no secrets','—','accept_v12 DB1–DB11, accept_v13 EX1–EX8, OB1',IT,'Generated (server) PDF is production-only','—'),
 ('R080','240–244','x13',V,'Documentation refresh, mobile design completion, production boundary, testing and readiness gate','docs/, `x-states`','—','—','—','—','run_all (15 suites), accept_v13 MX1–MX2',PA,'§84–101 original text and voice transcripts still missing; real-device review pending','—'),
]

rows = []
for r in R + NEW:
    r = list(r)
    if r[11] == 'IT': r[11] = IT
    if r[0] in UPD: r[11], r[10], r[12] = UPD[r[0]]
    rows.append(r)
def functional(r): return {IT: 'Complete', VA: 'Complete', PA: 'Partial', MI: 'Missing', PO: 'Complete', PR: 'Production-only'}[r[11]]
def policy(r): return POLICY.get(r[0]) or ('Open — needs PO' if r[11] == PO else 'No open decision')
def visual(r): return 'Awaiting PO visual approval' if r[11] == VA or r[0] in ('R001', 'R065') else ('Awaiting PO visual approval (all screens)' if r[0] == 'R080' else 'Part of the overall visual review')
def prod(r): return PROD.get(r[0]) or ('Required' if r[11] == PR else '—')
def readiness(r):  # one class per row; an open policy decision outranks functional completion, production-only stays production-only
    if r[11] == PR: return PR
    if policy(r).startswith('Open'): return PO
    if r[11] == PO: return IT
    return r[11]
H = '| ID | § | Source | Text | Requirement | Screen | Responsible role | Permission | Domain logic | Configuration | Acceptance tests | Functional status | Remaining gap | Policy decision | Visual approval | Production dependency |'
out = ['# Master Requirements Index — TOKEN 0.13.0 (§197, §244)', '',
 'One row per requirement group, in section order: the 70 groups of 0.12 plus R071–R080 for §221–244. **Text** says whether the original wording is archived verbatim; §84–101 and the voice notes are not available verbatim and are labelled. A requirement counts as implemented only when the prototype has it **and** an executed test covers it directly — never because it is documented. **No row is approved by the Product Owner**; «selected baseline» means the PO chose the prototype behaviour in §222, not visual approval or production approval.', '',
 f'Sources live in `docs/requirements/` ({", ".join(sorted(set(F.values())))}).', '', H, '|' + '---|' * 16]
for r in rows:
    out.append('| ' + ' | '.join([r[0], r[1], f'`{F[r[2]]}`', r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], readiness(r), r[12], policy(r), visual(r), prod(r)]) + ' |')
cnt = collections.Counter(readiness(r) for r in rows)
out += ['', '## Totals', ''] + [f'- {k}: {v}' for k, v in cnt.most_common()]
(ROOT / 'docs' / 'requirements' / 'MASTER_REQUIREMENTS_INDEX.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
order = [IT, VA, PA, MI, PO, PR]
d = ['# Design Readiness Report — TOKEN 0.13.0 (§244)', '',
 'Final design-phase gate for the interactive prototype: all 70 requirement groups of 0.12 plus R071–R080. It separates functional completion, product policy decisions, visual approval, real-device review and production-only work. This is an assessment, **not** a Product Owner approval.', '',
 '## Summary', '', '| Class | Count |', '|---|---|'] + [f'| {k} | {cnt.get(k, 0)} |' for k in order] + ['',
 f'- **Functional completion**: {sum(1 for r in rows if functional(r) == "Complete")} groups complete in the prototype, {sum(1 for r in rows if functional(r) == "Partial")} partial, {sum(1 for r in rows if functional(r) == "Missing")} missing, {sum(1 for r in rows if functional(r) == "Production-only")} production-only.',
 f'- **Product policy decisions**: {sum(1 for r in rows if policy(r).startswith("Selected") or policy(r).startswith("Original"))} groups run on a PO-selected baseline or an original requirement; {sum(1 for r in rows if policy(r).startswith("Open"))} still open ({", ".join(r[0] for r in rows if policy(r).startswith("Open"))}); {sum(1 for r in rows if "proposed" in policy(r))} carry a proposed default.',
 f'- **Visual approval**: nothing is visually approved. {sum(1 for r in rows if visual(r).startswith("Awaiting"))} groups are explicitly waiting for the PO to look at them; every other screen is part of the overall review.',
 '- **Real-device review**: not done. Automated headless checks and screenshots exist (`docs/ux/`, UX1–UX10, MX1–MX2); the Android and iPhone checklist is in `MOBILE_REVIEW_GUIDE.md`.',
 f'- **Production-only work**: {sum(1 for r in rows if prod(r) not in ("—",))} groups depend on production infrastructure (see the last column and `PRODUCTION_BACKLOG.md`).', '']
for k in order:
    items = [r for r in rows if readiness(r) == k]
    d += [f'## {k} ({len(items)})', '']
    if not items: d += ['None.', '']; continue
    d += ['| ID | Source | Screen | Responsible role | Permission | Acceptance test | Remaining gap | Policy decision | Visual approval | Production dependency |', '|---|---|---|---|---|---|---|---|---|---|']
    d += [f'| {r[0]} | §{r[1]} `{F[r[2]]}` | {r[5]} | {r[6]} | {r[7]} | {r[10]} | {r[12]} | {policy(r)} | {visual(r)} | {prod(r)} |' for r in items] + ['']
d += ['## Still incomplete (reported, not forced into a completed class)', '']
d += [f'- **{r[0]}** (§{r[1]}): {r[12]}' for r in rows if readiness(r) in (PA, MI, PO)] + ['']
d += ['## Final design review package', '',
 '- Prototype: https://ibrahimsedhom.github.io/token-app/ and the existing artifact.',
 '- `MOBILE_REVIEW_GUIDE.md` — what to look at on the phone, plus the Android/iPhone real-device checklist.',
 '- `PRODUCT_DECISIONS.md` and the in-app decision centre — selected baseline, proposed defaults, open decisions.',
 '- `requirements/MASTER_REQUIREMENTS_INDEX.md`, `CRUD_MATRIX.md`, `PERMISSIONS_MATRIX.md`, `SCREEN_INVENTORY.md`, `ACCEPTANCE_60_MATRIX.md`, `TEST_REPORT.md`, `KNOWN_LIMITATIONS.md`, `PRODUCTION_BACKLOG.md`.', '',
 'Final approval belongs to the Product Owner. Flutter, backend and database work has not started.']
(ROOT / 'docs' / 'DESIGN_READINESS_REPORT.md').write_text('\n'.join(d) + '\n', encoding='utf-8')
print(cnt)

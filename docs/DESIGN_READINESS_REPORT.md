# Design Readiness Report — TOKEN 0.14.1 (final design verification)

Final design-phase gate for the interactive prototype: all 70 requirement groups of 0.12, R071–R080 (0.13), R081–R090 (0.14) and R091–R095 (0.14.1). It separates functional completion, product policy decisions, visual approval, real-device review and production-only work. This is an assessment, **not** a Product Owner approval.

## Summary

| Class | Count |
|---|---|
| Implemented and tested | 73 |
| Implemented, awaiting visual approval | 13 |
| Partially implemented | 0 |
| Missing | 1 |
| Conditional content-source approval | 1 |
| Production-only | 7 |

- **Functional completion**: 87 groups complete in the prototype, 0 partial, 1 missing, 7 production-only.
- **Product policy decisions**: 16 groups run on a PO-selected baseline or an original requirement; 2 still open (R070, R095); 0 carry a proposed default.
- **Visual approval**: nothing is visually approved. 13 groups are explicitly waiting for the PO to look at them; every other screen is part of the overall review.
- **Real-device review**: not done. Automated headless checks and screenshots exist (`docs/ux/`, UX1–UX10, MX1–MX2, v14 UX1–UX4, v141 RV1–RV2); the Android and iPhone checklist is in `MOBILE_REVIEW_GUIDE.md`.
- **Production-only work**: 14 groups depend on production infrastructure (see the last column and `PRODUCTION_BACKLOG.md`).

## Implemented and tested (73)

| ID | Source | Screen | Responsible role | Permission | Acceptance test | Remaining gap | Policy decision | Visual approval | Production dependency |
|---|---|---|---|---|---|---|---|---|---|
| R002 | §7–10 `MASTER_001_083.md` | `a-org`, `k-struct` | General Admin, family admin | org.manage, org.global, struct.manage | accept A1–A27, accept_org | — | No open decision | Part of the overall visual review | — |
| R003 | §11–12 `MASTER_001_083.md` | `k-perms`, `k-roles`, `a-perms` | General Admin, family admin | perms.manage | accept_pa P1–P18, accept_v11 AZ/RL, accept_v12 AU1–AU12, ES1–ES12, PX1–PX5 | — | Selected baseline 0.13 (O2) | Part of the overall visual review | — |
| R004 | §13–14 `MASTER_001_083.md` | most modules; `docs/CRUD_MATRIX.md` | by module | by module | flows, edge, accept_v11 PR*, accept_v13 CR1–CR8, QH1–QH5 | None in the CRUD audit; intentionally unavailable operations documented in CRUD_MATRIX | No open decision | Part of the overall visual review | — |
| R005 | §15–17 `MASTER_001_083.md` | `a-home`, `s-home` | admin, servant | members.class / members.all | smoke, routes | — | No open decision | Part of the overall visual review | — |
| R006 | §18 `MASTER_001_083.md` | `s-members`, `k-reg` | servant | members.class, members.register.approve | accept A9–A12, accept_org G1–G7 | — | No open decision | Part of the overall visual review | — |
| R008 | §20–21 `MASTER_001_083.md` | `a-transfer`, `a-promote` | admin | transfer.manage, promotion.manage | accept A15–A27, accept_exc X27, accept_v12 AU* | — | Selected baseline 0.13 (O1) | Part of the overall visual review | — |
| R009 | §22–23 `MASTER_001_083.md` | `k-accounts`, `k-invites` | servant, admin | accounts.* | accept_cd D15–D22, accept_v11 AC1–AC34 | — | Selected baseline 0.13 (P1, P2) | Part of the overall visual review | — |
| R010 | §24–26 `MASTER_001_083.md` | `m-home`, `s-attend`, `k-sessions` | member, servant | attendance.scan, sessions.manage | flows, accept_pa S1–S5 | Camera scanning simulated | No open decision | Part of the overall visual review | Camera scanning on device |
| R011 | §27–29 `MASTER_001_083.md` | `k-rules`, wallet | admin | rules.configure, rules.family | accept_pa T1–T13, accept_v11 FN5–FN12, accept_v13 FD1 | — | Original requirement (F1) | Part of the overall visual review | — |
| R012 | §30 `MASTER_001_083.md` | — | — | — | accept A28, accept_v12 AN1–AN5 | — | No open decision | Part of the overall visual review | — |
| R013 | §31 `MASTER_001_083.md` | `s-follow`, `k-care` | servant, admin | follow.class, follow.escalated | accept_cd C12–C13, accept_v11 PR8–PR9, accept_v12 AU4/AU9 | — | No open decision | Part of the overall visual review | — |
| R014 | §32 `MASTER_001_083.md` | `k-plans`, `m-plans` | admin, member | plans.manage | accept_cd C1–C11, accept_v13 MP2–MP4 | — | Selected baseline 0.13 (bonus off) | Part of the overall visual review | — |
| R015 | §33–45 `MASTER_001_083.md` | `c-home` … `c-settings` | score servant, admin, member | comp.* | accept_comp K1–K33, accept_live F1–F4 | — | No open decision | Part of the overall visual review | — |
| R022 | §102–112 `ADDENDUM_102_115.md` | `k-exc`, booking flow | admin, servant | members.exceptions.* | accept_exc X1–X30, accept_v13 CR3 | — | Selected baseline 0.13 (§229) | Part of the overall visual review | — |
| R023 | §113 `ADDENDUM_102_115.md` | `k-decisions` | General Admin | audit.view (read), General Admin (respond) | accept_v12 DC1–DC4, accept_v13 FD3–FD4 | — | Decision centre in place | Part of the overall visual review | — |
| R024 | §114–115 `ADDENDUM_102_115.md` | `x-demo`, `x-docs` | all | — | accept_exc | — | No open decision | Part of the overall visual review | — |
| R025 | §116–117 `ADDENDUM_116_135.md` | — | — | — | accept_org, accept_v11 AZ* | — | No open decision | Part of the overall visual review | — |
| R026 | §118–121 `ADDENDUM_116_135.md` | `k-struct` | General Admin, family admin | struct.manage | accept_org S1–S10, accept_v12 AU8 | — | No open decision | Part of the overall visual review | — |
| R027 | §122–126 `ADDENDUM_116_135.md` | `k-roles`, `k-coord` | admin | perms.manage, servants.coordinate | accept_org C1–C2, accept_v12 ES5 | — | Selected baseline 0.13 (§223) | Part of the overall visual review | — |
| R028 | §127–130 `ADDENDUM_116_135.md` | `k-reg` | servant, member | members.register.approve | accept_org G1–G7, flows | — | No open decision | Part of the overall visual review | — |
| R029 | §131–133 `ADDENDUM_116_135.md` | `k-att` | admin | attendance.correct.* | accept_org A1–A12 | — | No open decision | Part of the overall visual review | — |
| R030 | §134–135 `ADDENDUM_116_135.md` | `x-docs`, `x-demo`, docs/ | — | — | gen_docs, gen_acceptance | — | No open decision | Part of the overall visual review | — |
| R031 | §136–139 `ADDENDUM_136_160.md` | `k-perms` | General Admin, family admin | perms.manage | accept_pa P1–P18, accept_v12 PX1–PX5 | — | No open decision | Part of the overall visual review | — |
| R032 | §140–141 `ADDENDUM_136_160.md` | `k-struct`, `k-sessions` | admin | sessions.manage | accept_pa G1, S1–S5 | — | No open decision | Part of the overall visual review | — |
| R033 | §142–145 `ADDENDUM_136_160.md` | `k-att` → تسويات, `k-rules` | admin | reconcile.waive, rules.configure | accept_pa R1–R3, T1–T13, V1–V2, accept_v13 CR4 | — | Selected baseline 0.13 | Part of the overall visual review | — |
| R034 | §146–151 `ADDENDUM_136_160.md` | `c-home`, `c-live*`, `m-live` | score, admin, member | comp.host … comp.rewards | accept_live L1–L46, accept_v11 CP* | Single-device simulation; server timing production-only | No open decision | Part of the overall visual review | Server clock + realtime channel |
| R036 | §157–160 `ADDENDUM_136_160.md` | docs/ | — | — | all suites | — | No open decision | Part of the overall visual review | — |
| R037 | §161–165 `AUDIT_161_195.md` | repo `app/`, `test/`, `docs/requirements/` | — | — | run_all | §84–101 original text still missing | No open decision | Part of the overall visual review | — |
| R038 | §166 `AUDIT_161_195.md` | — | — | — | accept_v11 AZ* | — | No open decision | Part of the overall visual review | — |
| R039 | §167–170 `AUDIT_161_195.md` | engine/authz.ts, `k-perms` | admin | perms.manage | accept_v11 AZ1–AZ15, RL1–RL12, accept_v12 AU1–AU12 | — | Selected baseline 0.13 (O2) | Part of the overall visual review | — |
| R040 | §171–177 `AUDIT_161_195.md` | `k-accounts` | admin, servant | accounts.* | accept_v11 AC1–AC34, accept_v12 GR1–GR4 | — | Selected baseline 0.13 | Part of the overall visual review | — |
| R041 | §178–182 `AUDIT_161_195.md` | engine/fin.ts, `k-accounts` (deletion) | admin | ledger.reverse, accounts.delete.review | accept_v11 FN1–FN18, accept_v12 CL1–CL4, accept_v13 CR7, CR8, accept_v14 DC1–DC4 | — | Approved D58 (0.14) | Part of the overall visual review | — |
| R042 | §183–192 `AUDIT_161_195.md` | competition centre | score, admin, member | comp.* | accept_v11 CP1–CP20, accept_v12 QT/TM/AN | — | No open decision | Part of the overall visual review | — |
| R043 | §193–195 `AUDIT_161_195.md` | docs/, Pages, artifact | — | — | all suites | — | No open decision | Part of the overall visual review | — |
| R044 | §196 `EXTENSION_196_220.md` | — | — | — | — | — | No open decision | Part of the overall visual review | — |
| R045 | §197 `EXTENSION_196_220.md` | this file | — | — | — | — | No open decision | Part of the overall visual review | — |
| R046 | §198 `EXTENSION_196_220.md` | `docs/requirements/ADDENDUM_084_101_RESTATEMENT.md` | — | — | — | Original text not available — restatement labelled | No open decision | Part of the overall visual review | — |
| R047 | §199, 240 `VOICE_TRANSCRIPTS.md` | booking, payments, collectors, exception switch, accounts | member, servant, admin | events.book, approvals.class, members.exceptions.* | accept_exc X1–X30, accept_pa collectors, accept_cd D15–D22 | Transcriptions copied as supplied (not verified against the audio) | No open decision | Part of the overall visual review | — |
| R048 | §200 `EXTENSION_196_220.md` | — | — | — | accept_v11 AZ*, routes | — | No open decision | Part of the overall visual review | — |
| R049 | §201 `EXTENSION_196_220.md` | engine/authz.ts `checkCtx` | — | — | accept_v12 AU1–AU12 | — | No open decision | Part of the overall visual review | — |
| R050 | §202 `EXTENSION_196_220.md` | store.tsx updateStaff, store-comp setResp | admin | perms.manage, users.manage | accept_v12 ES1–ES12 | — | No open decision | Part of the overall visual review | — |
| R052 | §204 `EXTENSION_196_220.md` | `k-accounts--sec` | General Admin, backup admin | accounts.password.reset.issue | accept_v12 GR1–GR4 | — | Selected baseline 0.13 (U5) | Part of the overall visual review | — |
| R053 | §205 `EXTENSION_196_220.md` | `k-accounts` deletion review | admin | accounts.delete.review | accept_v12 CL1–CL4, accept_v11 FN15–FN16, accept_v13 CR7, CR8, accept_v14 DC1–DC4 | — | Approved D58 (0.14) | Part of the overall visual review | — |
| R054 | §206 `EXTENSION_196_220.md` | `c-home` | score, admin | comp.view | accept_comp, accept_v11 CP* | — | No open decision | Part of the overall visual review | — |
| R055 | §207 `EXTENSION_196_220.md` | `c-bank`, QuestionForm, participant views | score, admin, member | comp.manage | accept_v12 QT1–QT12, accept_v13 QI1–QI12, QH1–QH5 | Audio playback and images are simulations (no file storage) | No open decision | Part of the overall visual review | Secure file storage (audio/images) |
| R057 | §209 `EXTENSION_196_220.md` | `c-analytics` | score, admin | comp.view | accept_v12 AN2–AN4 | Real AI provider not connected (by requirement) | No open decision | Part of the overall visual review | AI provider (optional, needs PO) |
| R058 | §210 `EXTENSION_196_220.md` | `c-analytics`, `m-learning` | admin, member | comp.view, comp.results.own | accept_v12 AN1–AN5 | — | No open decision | Part of the overall visual review | — |
| R059 | §211 `EXTENSION_196_220.md` | `c-live-edit`, engine/live.ts | score, admin | comp.host | accept_live, accept_v11 CP1–CP3, CP19 | — | Selected baseline 0.13 (P3–P6) | Part of the overall visual review | — |
| R060 | §212 `EXTENSION_196_220.md` | `c-live-host` ManualTeams | score, admin | comp.host, comp.rewards | accept_v12 TM1–TM5, accept_v11 CP9–CP11 | — | Selected baseline 0.13 (U4, N1) | Part of the overall visual review | — |
| R061 | §213 `EXTENSION_196_220.md` | `c-live-host`, results screens | admin, member | comp.results.own/aggregate, comp.results, comp.winners.publish … | accept_v12 RP1–RP6 | — | Selected baseline 0.13 (U2) | Part of the overall visual review | — |
| R062 | §214 `EXTENSION_196_220.md` | engine/fin.ts | admin | ledger.reverse | accept_v11 FN1–FN4, FN18, CP8 | — | No open decision | Part of the overall visual review | — |
| R064 | §216 `EXTENSION_196_220.md` | `k-data` | admin | data.import | accept_v12 DB1–DB11 | — | No open decision | Part of the overall visual review | Central backend import service |
| R067 | §219 `EXTENSION_196_220.md` | `test/`, `.github/workflows/validate.yml` | — | — | run_all (14 suites) | — | No open decision | Part of the overall visual review | — |
| R068 | §220 `EXTENSION_196_220.md` | repo, Pages, artifact | — | — | — | — | No open decision | Part of the overall visual review | — |
| R069 | §voice `VOICE_TRANSCRIPTS.md` | see `VOICE_TRANSCRIPTS.md` and COMPLIANCE | — | — | see R047 and COMPLIANCE_084_101 (voice section) | Transcriptions not verified against the audio | No open decision | Part of the overall visual review | — |
| R071 | §221 `EXTENSION_221_244.md` | — | — | — | run_all | — | No open decision | Part of the overall visual review | — |
| R072 | §222 `EXTENSION_221_244.md` | `k-decisions`, PRODUCT_DECISIONS | General Admin | audit.view | accept_v13 FD3–FD4, CR7, accept_v12 GR* | — | No open decision | Part of the overall visual review | — |
| R073 | §223–224 `EXTENSION_221_244.md` | `k-perms`, `k-struct` | admins | perms.manage | accept_v12 AU/ES, accept_v13 PM5 | — | No open decision | Part of the overall visual review | — |
| R076 | §227 `EXTENSION_221_244.md` | CRUD_MATRIX | by module | by module | accept_v13 CR1–CR8 | — | No open decision | Part of the overall visual review | — |
| R077 | §228–234 `EXTENSION_221_244.md` | competition centre, wallet, exceptions | admins, members | by module | accept_v13 FD1–FD5 + earlier suites | Verse source approval (U3) | No open decision | Part of the overall visual review | — |
| R078 | §235–237 `EXTENSION_221_244.md` | `c-import`, `c-bank`, `m-practice-history` | score servant, admin, member | comp.import, comp.manage, comp.take | accept_v13 QI1–QI12, QH1–QH5, PH1–PH4 | Media files simulated | No open decision | Part of the overall visual review | — |
| R079 | §238–239 `EXTENSION_221_244.md` | `k-data`, `k-export` | admins | data.import, export.data, export.sensitive | accept_v12 DB1–DB11, accept_v13 EX1–EX8, OB1 | Generated (server) PDF is production-only | No open decision | Part of the overall visual review | — |
| R081 | §84–101 `COMPLIANCE_084_101.md` | `docs/requirements/COMPLIANCE_084_101.md` | — | — | see COMPLIANCE (accept_cd, accept_v12–v14) | — | No open decision | Part of the overall visual review | — |
| R082 | §0.14 `../PRODUCT_DECISIONS.md` | `k-accounts--del` | family admin, General Admin | accounts.delete.review | accept_v14 DC1–DC4, accept_v12 CL1–CL4 | — | No open decision | Part of the overall visual review | — |
| R083 | §0.14 `../PRODUCT_DECISIONS.md` | `k-perms--id`, `k-export`, `c-bank`, `s-member--id` | admins, score servant, servants | perms.manage, data.import + export.data, comp.manage | accept_v14 DC5–DC12 | — | No open decision | Part of the overall visual review | — |
| R085 | §89–91 `ADDENDUM_084_101.md` | `x-address`, `k-locations`, `k-visit` | member, servant, admins | members.address, org.manage, events.manage | accept_v14 AD1–AD7, LC1–LC6, VS1–VS7 | Map is a simulation | No open decision | Part of the overall visual review | — |
| R086 | §92–95 `ADDENDUM_084_101.md` | `k-data`, `k-accounts--bulk` | admins | data.import, org.manage, users.manage, accounts.bulk.provision | accept_v14 IM1–IM11, UN1–UN4 | — | No open decision | Part of the overall visual review | — |
| R087 | §96–97 `ADDENDUM_084_101.md` | `k-invites` | admins, servants in scope | accounts.bulk.invite | accept_v14 WA1–WA10, accept_v141 CN1–CN20 | Delivered/read only with the WhatsApp Business API | Selected D64 (0.14.1): opt-in mandatory | Part of the overall visual review | — |
| R089 | §101 `ADDENDUM_084_101.md` | `x-demo` → «مراجعة التصميم §101» | all | — | accept_v14 SC1 + the evidence per scenario in COMPLIANCE | — | No open decision | Part of the overall visual review | — |
| R090 | §251–263 `EXTENSION_251_263.md` | `docs/requirements/COMPLIANCE_251_263.md` | — | — | see COMPLIANCE_251_263 (accept_v14, accept_v141) | §259 refers to a consolidated approval up to §250 that is not in the project (R095) | Specification supplied in 0.14.1 | Part of the overall visual review | — |
| R091 | §0.14.1 `../PRODUCT_DECISIONS.md` | `k-invites`, `x-consent`, accounts centre | authorized staff in scope; the person himself | accounts.bulk.invite (in scope) | accept_v141 CN1–CN20, accept_cd D16 | — | Selected D64 (0.14.1) | Part of the overall visual review | — |
| R092 | §253 `EXTENSION_251_263.md` | `k-accounts--del` | family admin, General Admin | accounts.delete.review | accept_v141 DV1–DV11, accept_v14 DC1–DC4, accept_v13 CR8 | — | Approved D58 (0.14) | Part of the overall visual review | — |
| R093 | §254–257 `EXTENSION_251_263.md` | `k-perms`, `k-export`, `c-bank`, `m-practice` | admins, score servant | perms.manage, data.import + export.data + export.sensitive, comp.manage | accept_v141 PM1, JS1–JS2, VD1 | — | No open decision | Part of the overall visual review | — |

## Implemented, awaiting visual approval (13)

| ID | Source | Screen | Responsible role | Permission | Acceptance test | Remaining gap | Policy decision | Visual approval | Production dependency |
|---|---|---|---|---|---|---|---|---|---|
| R001 | §1–6 `MASTER_001_083.md` | whole app; brand settings `a-brand` | all | — | smoke, images, UX1–UX10 | Real-device visual review pending | No open decision | Awaiting PO visual approval | — |
| R007 | §19 `MASTER_001_083.md` | `s-member--id` | servant, admin | members.class | accept_v11 PR1–PR4, accept_v13 MP1–MP7 | Visual review of the long profile on a real phone | No open decision | Awaiting PO visual approval | — |
| R016 | §46–83 `MASTER_001_083.md` | module by module (`docs/PRODUCT_GAPS.md`) | all | by module | all suites | Functionally complete; generated server-side PDF is production-only (browser print-to-PDF is labelled); real-device visual review pending | No open decision | Awaiting PO visual approval | — |
| R051 | §203 `EXTENSION_196_220.md` | `k-perms--id`, `k-roles` | General Admin, family admin | perms.manage | accept_pa P*, accept_v12 PX1–PX5, accept_v13 PM1–PM6, accept_v14 DC5–DC6 | Visual review of both modes | Approved D60 (0.14) | Awaiting PO visual approval | — |
| R063 | §215 `EXTENSION_196_220.md` | `x-updates`, `k-versions` | all | releases.manage (management) | accept_v12 UP1–UP13 | Shorebird restart simulated in one browser tab | No open decision | Awaiting PO visual approval | Shorebird |
| R065 | §217 `EXTENSION_196_220.md` | whole app; `x-states`; `docs/ux/` | all | — | accept_v12 UX1–UX10, accept_v13 MX1–MX2, accept_v14 UX1–UX4 | Real-device review still required | No open decision | Awaiting PO visual approval | Physical devices |
| R066 | §218 `EXTENSION_196_220.md` | `k-decisions`, `docs/PRODUCT_DECISIONS.md` | General Admin (respond), admins (read) | audit.view | accept_v12 DC1–DC4 | Final sign-off happens outside the prototype | No open decision | Awaiting PO visual approval | — |
| R074 | §225 `EXTENSION_221_244.md` | `k-perms--id` | General Admin, family admin | perms.manage | accept_v13 PM1–PM6 | Visual review of both modes | No open decision | Awaiting PO visual approval | — |
| R075 | §226 `EXTENSION_221_244.md` | `s-member--id`, `a-member--id` | servant, admin | by section (financial, pastoral, address) | accept_v13 MP1–MP7 | Visual review on a phone | No open decision | Awaiting PO visual approval | — |
| R080 | §240–244 `EXTENSION_221_244.md` | docs/, `x-states` | — | — | run_all (15 suites), accept_v13 MX1–MX2 | §84–101 original and voice transcripts were supplied and closed in 0.14 (see R081) | No open decision | Awaiting PO visual approval | — |
| R084 | §100 `ADDENDUM_084_101.md` | `k-settings` | General Admin (save), admins (view) | rules.configure | accept_v14 ST1–ST10 | New screen awaiting visual review | No open decision | Awaiting PO visual approval | — |
| R088 | §86–88 `ADDENDUM_084_101.md` | every screen, `x-updates`, `k-versions` | all | releases.manage | accept_v14 UX1–UX4, RL1–RL4 | Real-device review required | No open decision | Awaiting PO visual approval | — |
| R094 | §260 `EXTENSION_251_263.md` | `x-demo` → «مراجعة الأدوار §260» | all | — | accept_v141 RV1–RV2 | Visual review by the PO | No open decision | Awaiting PO visual approval | — |

## Partially implemented (0)

None.

## Missing (1)

| ID | Source | Screen | Responsible role | Permission | Acceptance test | Remaining gap | Policy decision | Visual approval | Production dependency |
|---|---|---|---|---|---|---|---|---|---|
| R095 | §259 `EXTENSION_251_263.md` | — | — | — | — | §245–250 were never supplied to this project (only §1–244, §84–101 original, §251–263); cannot be reconciled without the document — nothing was reconstructed | Open — source document not supplied | Part of the overall visual review | — |

## Conditional content-source approval (1)

| ID | Source | Screen | Responsible role | Permission | Acceptance test | Remaining gap | Policy decision | Visual approval | Production dependency |
|---|---|---|---|---|---|---|---|---|---|
| R056 | §208 `EXTENSION_196_220.md` | TypeEditor (verse) | score, admin | comp.manage | accept_v12 QT6, QT7, QT11, accept_v13 FD5, accept_v14 DC9–DC10 | Church approval of the Van Dyke text and usage rights; unreviewed questions are drafts (D62) | Conditional — church approval and usage rights (U3) | Part of the overall visual review | — |

## Production-only (7)

| ID | Source | Screen | Responsible role | Permission | Acceptance test | Remaining gap | Policy decision | Visual approval | Production dependency |
|---|---|---|---|---|---|---|---|---|---|
| R017 | §84–88 `ADDENDUM_084_101.md` | every screen; `x-updates`, `k-versions` | member, technical owner | releases.manage | accept_cd D33–D40, accept_v12 UP1–UP13, accept_v14 RL1–RL4, UX1–UX4 | Real Flutter/Shorebird and store releases are production work; all update states simulated and tested | No open decision | Part of the overall visual review | Flutter + Shorebird |
| R018 | §89–91 `ADDENDUM_084_101.md` | `x-address`, `k-locations`, `k-visit` | member, servant, admins | members.address, org.manage, events.manage | accept_cd D1–D9, accept_v14 AD1–AD7, LC1–LC6, VS1–VS7 | Fictional simulated map; Google Maps/Places/Geocoding production-only | No open decision | Part of the overall visual review | Google Maps |
| R019 | §92–95 `ADDENDUM_084_101.md` | `k-data`, `k-accounts` (bulk) | General Admin, family admin | data.import, users.manage, org.manage, accounts.bulk.provision | accept_cd D10–D15, accept_v12 DB1–DB11, accept_v14 IM1–IM11, UN1–UN4 | Central backend import service is production work | No open decision | Part of the overall visual review | Central backend + database |
| R020 | §96–98 `ADDENDUM_084_101.md` | `k-invites`, `k-export` | admins, servants in scope | accounts.bulk.invite, export.data, export.sensitive, data.import (JSON) | accept_cd D16–D28, accept_v13 EX1–EX8, accept_v14 WA1–WA10, DC7–DC8 | WhatsApp Business API (queued/delivered/read) production-only | No open decision | Part of the overall visual review | WhatsApp Business Cloud API |
| R021 | §99–101 `ADDENDUM_084_101.md` | `x-devices`, `k-settings`, `x-demo` | all; General Admin for settings | rules.configure (+ General Admin to save) | accept_cd D29–D32, accept_v14 ST1–ST10, SC1 | FCM/APNs production-only | No open decision | Part of the overall visual review | FCM / APNs |
| R035 | §152–156 `ADDENDUM_136_160.md` | see R014, R018–R021 | — | — | accept_cd, accept_v13 MP2–MP4, accept_v14, accept_v141 | Design complete; maps, WhatsApp, push and storage are simulations — real integrations production-only | No open decision | Part of the overall visual review | Backend, push, maps |
| R070 | §prod `MASTER_001_083.md` | `docs/PRODUCTION_ARCHITECTURE.md` | — | — | — | Framework/database not selected without PO approval | Open — needs PO (R1) | Part of the overall visual review | Backend framework + database (undecided) |

## Still incomplete (reported, not forced into a completed class)

- **R056** (§208): Church approval of the Van Dyke text and usage rights; unreviewed questions are drafts (D62)
- **R095** (§259): §245–250 were never supplied to this project (only §1–244, §84–101 original, §251–263); cannot be reconciled without the document — nothing was reconstructed

## Final design review package

- Prototype: https://ibrahimsedhom.github.io/token-app/ and the existing artifact.
- `MOBILE_REVIEW_GUIDE.md` — what to look at on the phone, plus the Android/iPhone real-device checklist.
- `PRODUCT_DECISIONS.md` and the in-app decision centre — selected baseline, proposed defaults, open decisions.
- `requirements/MASTER_REQUIREMENTS_INDEX.md`, `CRUD_MATRIX.md`, `PERMISSIONS_MATRIX.md`, `SCREEN_INVENTORY.md`, `ACCEPTANCE_60_MATRIX.md`, `TEST_REPORT.md`, `KNOWN_LIMITATIONS.md`, `PRODUCTION_BACKLOG.md`.

Final approval belongs to the Product Owner. Flutter, backend and database work has not started.

# Compliance — TOKEN 0.15.0 Super Admin & Organization Management

Source: `SPEC_0150_SUPER_ADMIN.md` (verbatim). Every row points to the implementation and to the executed check in `test/accept_v15.py` (36 checks) unless stated. Status: **IT** implemented and tested · **IT+** implemented, tested through existing suites · **PO** behaviour implemented on a proposed default that needs a Product Owner decision (see `docs/PRODUCT_DECISIONS.md`, D67–D72) · **N/A** outside the prototype by the spec's own rules.

| § | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| 1 | Separate Super Admin level, not the General Admin | role `super` (`types.ts`, `engine/perm.ts` `SUPER_PERMS`), own home `z-home`, own navigation | SA1 | IT |
| 2 | Review before change; reuse; document conflicts | central `authorize`, accounts, invitations, roles centre, competitions reused; conflicts in `PRODUCT_DECISIONS.md` «0.15.0» | SA12, SA17, existing suites | IT |
| 3 | Demo account superadmin / 1234 «مدير النظام», separate from `general`; sensitive data under explicit, audited access; last Super Admin protected | `engine/orgmulti.ts` `superAdminSeed`, migration; `SENSITIVE_READ` in `authz.ts`; `grantSensitive`/`revokeSensitive`; `setSuperActive` | SA1, SA25, SA13 | IT / PO (D67) |
| 4 | Dashboard: counts, accounts, incomplete services, alerts, recent operations, system/version status, 10 quick actions | `screens/super.tsx` `Dashboard`, `OM.dashboardCounts`, `OM.serviceIssues` | SA1, SB1 | IT |
| 5 | Churches: data (name, logo/photo, address, governorate/area, map, contacts, status, admin, settings), add/edit/details/search/filter/activate/suspend/archive/history; multi-church isolation; current church kept | `Church` type, `saveChurch`, `setChurchStatus`, `z-churches`, `z-church` (logo/photo via image keys `chx:`/`church.`, map via «المواقع», features, General Admin, history); church-aware `scopeOf`, `generalOver`, `generalOverFamily` | SA2, SB6, SA11, SA24, SA21 | IT |
| 6 | Services in a church with data, flexible structure (families or none) | `Service` type (`structure: 'families' \| 'direct'`), hidden family for services without families; `saveService`, `setServiceStatus`, `z-services`, `z-service` | SA3, SA4, SA9 | IT |
| 7 | 10-step wizard with draft save/resume and validation before activation | `z-wizard`, `saveServiceDraft`, `activateServiceDraft`, `wizardIssues` | SA3a, SB2, SA3 | IT |
| 8 | Classes: data, create/edit, class admin, servants, members, transfer, archive, promotion, impact preview | `ClassRoom` fields (stage, year, place, meeting), `saveClass15`, `setClassStatus15`, `z-class` (servants, members, add member, move member), class admin through assignments; promotion stays in the existing family-admin promotion screen | SA7, SA8, SB7 | IT (promotion IT+ `accept_org`) |
| 9 | Create Administrator Account for 10 roles incl. custom; separate account and responsibility; reuse invitations, consent, no passwords in messages | `z-admin-new` (new / existing), `createAdminAccount`, `assignResponsibility`, `ADMIN_KINDS`; activation links from the existing invitations centre (D64 consent enforced there) | SA4, SA5, SA16 | IT |
| 10 | Central engine: RBAC, resource, scope, overrides, templates, explicit deny, expiry, audit; no self-escalation, no cross-church access | existing `authorize` extended with church scope and Super Admin sensitive gate; `overrideBlock`, role assignment and account gates check the church | SA11, SA12, SA24 | IT |
| 11 | Feature Management Center with inheritance church → service → family → class; disabling keeps data; re-enabling restores | `FeatureKey`, `featureSrc`/`featureOn`, `setFeature`, `z-features`, route hiding (`ROUTE_FEATURES`), action guards (`withFeatures` in `store.tsx`) | SA14, SA15, SB5 | IT |
| 12 | Competition governance; keep the existing Kahoot-like system; no permanent ranking; no claim of real device sync | `z-comp` (per-service switches, officials, publish/host permissions, reward values, audit); existing competition modules untouched | SA14–SA18, existing `accept_comp`, `accept_live`, `accept_v12` | IT |
| 13 | Assignment centre: new/changed admins, servant transfers across classes/families/services, temporary, end, substitute, multiple assignments; before/after preview; history kept | `z-assign` tabs; `applyAssign`, `previewAssign`, `transferServant`, `assignSubstitute`, `endResponsibility` | SA5, SA9, SA10 | IT |
| 14 | Super Admin menu with the five groups; hide unauthorized screens | bottom navigation + wide sidebar; `z-more` groups; `canOpen` filters navigation | SB9 | IT |
| 15 | Identity, RTL, mobile first, dark mode, loaders, skeletons, progress, toasts, sounds, empty/error states, confirmations, unsaved-changes protection; interactive organization tree | existing design system; `useWarm`/`SectionLoader`, wizard progress bar, `AsyncButton` (sounds), reason sheets, `useCritical` on forms and wizard; `OrgTree15` | SB10, SA22 | IT |
| 16 | Audit: who, when, type, entity, before/after, reason, scope; no hard delete; settlement policies kept; isolation tests | `AuditEntry` fields `entity, before, after, reason, scope`; `z-audit` filters; archive/suspend only | SA20, SB6, SB7, SA11, SA24 | IT |
| 17 | Safe migration 0.14.1 → 0.15.0 keeping everything | `applyOrg15` (idempotent, recorded as `v15-org`) | SA21, SB8 | IT |
| 18 | 25 acceptance scenarios | `test/accept_v15.py` SA1–SA25 (SA23 = `test/run_all.py`, all previous suites) | all | IT |
| 19 | Deliverables | prototype, docs listed in README «0.15.0» | — | IT |
| 20 | No backend, Flutter or production database; no feature removed; same artifact, same Pages link, main branch | nothing of the kind started; same artifact slug and Pages URL | — | IT |

## Acceptance scenarios (§18) → checks

| # | Scenario | Check(s) |
|---|---|---|
| 1 | Super Admin sign-in | SA1, SB1 |
| 2 | Create a church | SA2 |
| 3 | Create a service | SA3a, SB2, SA3 |
| 4 | Create a service-admin account | SA4 |
| 5 | Assign an existing service admin | SA5 |
| 6 | Create a family and assign its admin | SA6 |
| 7 | Create a class and assign its admin | SA7 |
| 8 | Assign a servant | SA8 |
| 9 | Move a servant between two services | SA9 |
| 10 | Change a service admin | SA10 |
| 11 | Refuse access outside the scope | SA11 |
| 12 | Refuse privilege escalation | SA12 |
| 13 | Refuse disabling the last Super Admin | SA13 |
| 14 | Enable TOKEN Live for one service | SA14 |
| 15 | Disable TOKEN Live for another service | SA15 |
| 16 | Assign a competition official | SA16 |
| 17 | Refuse publishing a competition without permission | SA17 |
| 18 | Keep old competitions | SA18 |
| 19 | Keep balances and transactions | SA19 |
| 20 | Review the audit log | SA20 |
| 21 | Migration succeeds | SA21, SB8 |
| 22 | All screens on mobile sizes | SA22 (320/390/768 px; also run with the CI fallback font) |
| 23 | Run every previous suite | `test/run_all.py` (17 previous suites, 893 checks) |
| 24 | No data leak between churches | SA24, SB3, SB4 |
| 25 | No bypass of sensitive-data access | SA25 |

## Conflicts with earlier decisions (documented, not silently changed)

- **Design freeze 0.14.1** and the 0.14.1 stop gate («no new product modules»): superseded by the Product Owner's explicit 0.15.0 request.
- **BR-O1 «one church per deployment»** (`docs/freeze/BUSINESS_RULES.md`): replaced by multi-church with isolation; with a single church every earlier rule behaves exactly as before (the migration keeps each user's effective permissions identical — SB8).
- **Families vs. services**: the earlier model had one level («الأسرة / الخدمة»). Existing families become services without families (D68), so no current user changes scope.
- **Shared settings**: role templates, operational settings, security policy and token values are still one set for the whole system (D69); when more than one church exists only the Super Admin edits them.

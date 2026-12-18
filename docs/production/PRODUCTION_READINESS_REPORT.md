# TOKEN — Production Readiness Report (0.17.0)

> Date: 18 Dec 2026 · Baseline: prototype **0.16.1** (commit `73274d3`; CI validate run 48903186221 ✓; WebKit run 48903186217 36/36 ✓; Pages deploy 48903186256 ✓; 994 checks / 0 failures).
> Scope of 0.17.0: **engineering preparation only.** No feature implementation, no infrastructure, no purchase, no change to GitHub Pages. The prototype application is unchanged (still the 0.16.1 build).

## 1. Deliverables

| # | Document | Status | How it was produced / checked |
|---|---|---|---|
| 1 | FINAL_PRODUCT_SPECIFICATION.md | done | consolidates freeze 0.14.1 + 0.15–0.17 specs; 11 contradictions resolved (§11); 12 missing requirements listed (§13) |
| 2 | PRODUCT_DECISIONS_FINAL.md | done | D67–D79 recorded in the PO's 0.17.0 wording, **pending confirmation**; approved decisions carried forward; E1–E17; U1–U12 |
| 3 | PRODUCTION_ARCHITECTURE.md | done | modular monolith, modules, request lifecycle, three TOKEN Live modes, monorepo, environments |
| 4 | DATABASE_ERD.md | done, generated | `tools/production/gen_db.py` from `schema.py`: **91 tables, 12 domains**, Mermaid ERDs; FK targets verified by the generator |
| 5 | DATABASE_DICTIONARY.md | done, generated | same source: **1,174 columns** with type, required, keys, checks, defaults, PII/ENC/MINOR flags; retention table |
| 6 | API_CONTRACTS.yaml | done, generated | `gen_api.py`: OpenAPI **3.1.0**, **242 operations** (241 REST + WebSocket), 192 paths, 305 schemas; **validated with `openapi-spec-validator`** (no errors); every permission code checked against the prototype's 110 permissions |
| 7 | OFFLINE_SYNC_SPECIFICATION.md | done | outbox, op catalogue, push/pull, revalidation, D78, logout/account isolation, signed QR, failures, background limits |
| 8 | SECURITY_ARCHITECTURE.md | done | ASVS L2 / MASVS / API Top 10 mapping, tenancy, MFA, recovery, encryption, secrets, rate limits, audit, child privacy, IR |
| 9 | INFRASTRUCTURE_AND_DEPLOYMENT.md | done | Option A (VPS-2 class) and Option B, environments, CI/CD, migrations, monitoring |
| 10 | COST_ESTIMATION.md | done | prices checked 18 Dec 2026 with sources; Option A ≈ $8.50–17.5 / month → **inside the $12–20 target** |
| 11 | FLUTTER_ARCHITECTURE.md | done | Riverpod, Drift+SQLCipher, layers, design-system mapping, platform specifics |
| 12 | SCREEN_API_PERMISSION_MATRIX.md | done, generated | **all 120 routes** → operations, permission, tables, offline behaviour, prototype test suites; 44 shell/background operations listed |
| 13 | PRODUCTION_IMPLEMENTATION_ROADMAP.md | done | Phases 0–6, Phase 1 detail, PO dependencies |
| 14 | TEST_MIGRATION_MATRIX.md | done, generated | **all 994 checks** mapped (962 port, 32 re-express, 0 dropped) + smoke/routes |
| 15 | DATA_MIGRATION_PLAN.md | done | database-first pipeline, D68 mapping, validation, rehearsals, cut-over |
| 16 | PRODUCTION_READINESS_REPORT.md | this file | |

Generators are committed in `tools/production/` so the ERD, dictionary, API contract and matrices can be regenerated and cannot drift from each other. The classification of the 994 checks into modules/layers is keyword-based and should be reviewed by the developer who ports each module (the mapping of *every* check to *a* layer is guaranteed; the exact module label is a starting point).

## 2. Consolidation performed

- Verbatim 0.17.0 request archived as `docs/requirements/SPEC_0170_PRODUCTION_READINESS.md` (R100 in the requirements index).
- Outdated documents marked as superseded at their top (not deleted): `docs/freeze/PRODUCT_SPECIFICATION.md`, `docs/freeze/README.md`, `docs/PRODUCTION_ARCHITECTURE.md`, `docs/PRODUCT_DECISIONS.md` (now points to the final register), `docs/TOKEN_MASTER_SPEC.md` (already superseded).
- Contradictions resolved: one-church vs multi-church, 107 vs 110 permissions, 99 vs 120 routes, D1–D66 vs D1–D79, U6 vs selected stack, two vs three live modes, D79 wording vs prototype threshold.

## 3. Unresolved product decisions

| ID | Decision needed | Blocks |
|---|---|---|
| D67–D79 | Confirm (or change) the thirteen decisions recorded in the 0.17.0 wording | Phase 1 (D67–D73, D77–D79), Phase 4 (D73–D76) |
| E1–E17 | Confirm the stack as recorded (PO selected it; recorded as engineering decisions) | Phase 1 |
| U5 | General Admin recovery policy | Phase 1 |
| U7 | Legal owner of the developer/provider accounts and data controller | Phase 0 |
| U8 | Guardian consent basis and texts (lawyer, Egypt PDPL) | real data (Phase 2) |
| U9 | Which church database, owner, access method | Phase 2 |
| U1, U2, U3, U4 | settlement policy, results visibility, Bible source, teams | Phases 3–4 |
| U10 | §245–250 never supplied | documentation only |
| U11 | Align prototype people-picker threshold with D79 (8 → always) | visual sign-off only |
| M11, M12 | shared church devices; expected scale | Phase 1 sizing and device policy |

## 4. Actual blockers

| Blocker | Type | Blocks | Who |
|---|---|---|---|
| **PO authorization to start production development** | governance | Phase 1 | PO |
| PO confirmation of D67–D79 and the stack | governance | Phase 1 | PO |
| Decision on who owns the Apple/Google/Firebase/Meta/Cloudflare accounts, and authorization to create them (Apple $99/year needed for TestFlight and reliable iOS device testing) | legal/commercial | iOS device testing in Phase 1, store, push | PO |
| Authorization to purchase a staging server (or accept staging on developer machines until production) | commercial | shared staging in Phase 1 | PO |
| Access to the existing church database | data | Phase 2 | PO + church IT |
| Lawyer review | legal | any real personal data | PO |

No technical blocker was found in the design: every prototype route, permission and regression check has a production destination.

## 5. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Background sync on aggressive Android OEMs and iOS | delayed sync | foreground sync on app open; Sync Center; servants sync after service; documented, measured in pilot |
| Keystore/Keychain loss after OS events | local DB unreadable → unsent ops lost | key backup alias, early pilot measurement, prompt sync after service |
| LAN live mode on varied phones/hotspots | live competition fails in the hall | online-first, LAN as fallback; individual offline mode as last resort; rehearsals |
| Single developer / single VPS | bus factor, availability | runbooks, backups + restore drills, Option B path |
| WhatsApp business verification and template approval delays | invitations | copy-link fallback (already in prototype), push |
| Scope creep from prototype parity | schedule | phase scope locked; change requests |
| Child-data legal requirements | launch delay | lawyer review in Phase 0–2 |

## 6. Real-device verification gaps (honest list)

The prototype was verified in Chromium and WebKit engines and through four iPhone screenshots supplied by the PO. **No test in this project has been run on a physical device by the engineering side.** Production must verify on real devices:

| Area | What must be verified | Devices |
|---|---|---|
| Offline attendance end-to-end | airplane mode, app kill, reboot, then sync; duplicates from two devices | low-end Android 9/10 (2–3 GB), Samsung One UI, Xiaomi/Oppo, iPhone iOS 15/16, current iPhone |
| Background sync | WorkManager under Doze/OEM battery managers; BGTaskScheduler behaviour | same |
| SQLCipher + Keystore/Keychain | performance with 5,000 members; key survival across OS update, backup/restore, device migration | same |
| QR scanning | camera focus in dim church halls; 30 s rotation; screenshots | mid/low-end cameras |
| TOKEN Live LAN mode | hotspot host + 30 participants; router without internet; host crash/resume | mixed Android/iOS |
| iOS specifics | local-network permission prompt, safe areas, keyboard, Dynamic Type, dark mode, RTL in system sheets | iPhone SE (small), iPhone with Dynamic Island, iPad |
| Push | delivery and lock-screen privacy on both platforms, notification permissions denied path | all |
| Accessibility | TalkBack/VoiceOver Arabic labels, text scale 130 % | all |
| Performance | cold start < 3 s, search < 100 ms, memory in long live sessions | low-end Android |
| Updates | Shorebird patch apply, store minimum version gate, never during critical work (D21/D50) | all |

## 7. What was not done (by design)

No feature implementation; no backend or Flutter code; no production or staging infrastructure; no purchase or account creation; no change to the prototype app, its tests, its workflows or the GitHub Pages configuration; no real data used anywhere.

## 8. GO / NO-GO recommendation for Phase 1

**Recommendation: GO for Phase 1, conditional on four Product Owner actions — until they happen, the status is NO-GO.**

1. Written authorization to start production development (0.17.0 §12).
2. Confirmation (or changes) of D67–D79 and the selected stack E1–E17.
3. Answers to U5 (General Admin recovery), M11 (shared devices) and M12 (expected scale), which shape Phase 1's identity and sizing.
4. Decision on account ownership (U7) and authorization of the minimum spend needed for Phase 1 device testing (Apple Developer Program $99/year; optionally a staging VPS ≈ $5–9/month).

Not required to start Phase 1 (needed later): church database access (Phase 2), lawyer review (before real data), U1–U4 (Phases 3–4). Phase 1 works only with fictional data.

Engineering will **wait for explicit Product Owner authorization** before beginning any production development.

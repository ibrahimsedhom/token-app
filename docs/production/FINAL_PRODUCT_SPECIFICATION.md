# TOKEN — Final Product Specification (design freeze for production, 0.17.0)

> **Baseline:** interactive prototype **0.16.1** — commit `73274d3`, 120 routes, 110 permissions, 994 regression checks (0 failures), WebKit suite 36/36, published at https://ibrahimsedhom.github.io/token-app/.
> **Status:** consolidated engineering freeze **pending Product Owner approval**. It is not a final visual approval and not an authorization to start production development.
> **Supersedes as the entry point:** `docs/freeze/PRODUCT_SPECIFICATION.md` (0.14.1), `docs/TOKEN_MASTER_SPEC.md` (0.11), `docs/PRODUCTION_ARCHITECTURE.md` (0.13). Those files stay in the repository as history; where they disagree with this file, this file wins (§11 lists every contradiction resolved).

## 1. Product

TOKEN is an Arabic, right-to-left mobile application for Coptic church services (Sunday-school style «خدمة»). Members (مخدومين, mostly children and teenagers) earn **tokens** for attendance and participation and use them, together with cash, to book trips and events. Servants (خدام) record attendance, follow up absent members and run competitions. Administrators configure the structure, rules, finance and permissions. Copy is Egyptian Arabic; light and dark themes; phones first, tablets supported.

Principles that are part of the product, not options: no permanent rankings, no member classification, no spiritual scores; tokens never expire and cannot be transferred; nothing financial is silently edited or deleted; minors' data is minimal and private; the app works **without internet inside the church** (§5).

## 2. Organisational hierarchy (complete)

```
Platform (Super Admin team)
└── Church  (tenant — strict isolation, D67–D72)
    └── Service «خدمة»  (one or more per church; has service admins «أمين الخدمة»)
        ├── Family «أسرة»  (optional level: a «direct» service has one implicit family)
        │   └── Class «فصل»  (optional level per family structure; optional class admin)
        │       ├── Members «مخدومين»
        │       └── Servants «خدام» (primary / additional / temporary assignments)
        └── (direct service) Classes …
```

- Optional levels: a service may have families or classes directly (D67–D72 «optional organizational levels»); a family may work with or without classes (`structure.useClasses`); class admins and a servants coordinator are optional per family.
- Scope inheritance: a permission granted at a level applies to everything below it inside the same church only. Nothing ever crosses churches (D72).
- History is kept for every transfer, promotion, graduation, archive and restore; nothing resets a wallet or attendance (BR-O3).

## 3. Roles

| Role | Scope | Notes |
|---|---|---|
| Super Admin (مدير النظام) | Platform | Manages churches, services, administrator accounts, feature switches, shared settings, competition governance, platform audit. **No sensitive member data by role** (D67); temporary audited access opened by another Super Admin |
| General Admin (أمين عام الخدمة) | Church | Protected financial / permission / rule / structure / release permissions |
| Service Admin (أمين الخدمة) | Service | Daily administration of a service |
| Family Admin (أمين أسرة) | Family | Simple permission mode by default (D60) |
| Class Admin (أمين فصل) — optional | Class | |
| Servants Coordinator (أمين الخدام) — optional | Family | Coordination dashboard |
| Servant (خادم) | Assigned classes | Attendance, follow-up, bookings on behalf, recovery *requests* |
| Assessment & Competitions Servant (خادم التقييم والمسابقات) | Family / service | Awards through the rule engine; competition responsibilities scoped per service (D70) |
| Payment Collector (مسؤول التحصيل) — delegated | Event × class | Primary + backup |
| Member (مخدوم) | Self | Wallet, QR, bookings, competitions, practice, reading plans |
| Release Manager — individual permission `releases.manage` | Platform | Belongs to no role (D22) |

Permission catalogue: 110 permissions (`docs/PERMISSIONS_MATRIX.md`, 21 protected). Precedence: active account → scope → explicit deny → explicit allow → custom roles → responsibilities → base role (D59). Every check is server-side; the app only hides what the server would refuse.

## 4. Modules

| Module | Production scope | Prototype screens | API tag |
|---|---|---|---|
| Platform / Super Admin | churches, services wizard, administrator accounts with MFA, features per scope, shared settings, competition governance, security overview, temporary privileged access, platform audit | `z-*` | Platform |
| Organisation | services, families, classes, structure settings, assignments, transfers, promotions, graduation, archive/restore, branding, locations | `a-org`, `a-transfer`, `a-promote`, `k-struct`, `a-brand`, `k-locations`, `s-org` | Organisation, Settings |
| People | member and staff profiles, structured addresses (audited reads), registration requests with approval, searchable pickers (D79) | `s-members`, `s-member`, `a-member`, `k-reg`, `x-address` | People |
| Accounts & identity | username/password, activation and reset links (72 h / 30 min, single use), forgot-password neutral answer, suspension, reactivation, recovery requests, closure with settlement-pending (D58), admin MFA, devices | `k-accounts`, `k-invites`, `x-activate`, `x-reset`, `x-forgot`, `x-password`, `x-devices` | Auth, Accounts, Devices |
| Authorization | role templates, custom roles and responsibilities, individual overrides with scope/expiry/reason, simple/advanced modes, effective-permission explanation, signed permission snapshot for offline use | `a-perms`, `k-perms`, `k-roles` | Authorization |
| Attendance | sessions with windows, rotating signed QR (verifiable offline), manual entry with reason, corrections with exact reversal, review of suspicious offline scans | `s-attend`, `k-sessions`, `k-att`, `m-qr` | Attendance, Sync |
| Token rules & awards | versioned rules per activity and scope, limits and caps, simulator, assessment awards | `k-rules`, `a-rules`, `p-*` | Tokens |
| Wallet, ledger & finance | append-only ledger, balance projection, reservations, quarterly withdrawals, reconciliation, budget alerts | `m-wallet`, `m-withdraw`, `a-finance` | Wallet |
| Events & bookings | trips/summer/conference/season; capacity, waitlist, deadlines, attendance condition, minimum token share, refunds, cash/InstaPay evidence, collectors per class with backup | `m-events`, `m-event`, `a-events`, `a-event`, `a-bookings`, `s-bookings`, approvals | Events, Bookings |
| Member exceptions | versioned attendance/token exemptions with reason, duration, approval, revoke | `k-exc`, `k-exc-set` | Exceptions |
| Pastoral care | follow-ups with history and review, absence alerts, pastoral visits, servant coordination | `s-follow`, `s-care`, `a-care`, `k-care`, `k-visit`, `k-coord` | Pastoral |
| Reading plans & content | plans, items, progress, reminders; announcements and readings | `k-plans`, `m-plans`, `a-content` | Content |
| Daily competitions | bank with versions and review, import, schedule, attempts, grading after close, results publication, regrade | `c-home`, `c-cal`, `c-edit`, `c-bank`, `c-import`, `c-results`, `c-settings`, `c-fam`, `c-qtypes`, `m-comp`, `m-comps` | Competitions |
| TOKEN Live | wizard, 6-digit room code, waiting room, host control, projector and split screens, teams, sounds, review before publish; three run modes (§7) | `c-live*`, `m-live`, `m-live-join` | Live |
| Smart Practice & learning | private practice (no tokens, no ranking), learning progress, staff summaries only (D63) | `m-practice`, `m-practice-history`, `m-learning`, `c-analytics` | Competitions |
| Communication | in-app + push notifications with lock-screen privacy, WhatsApp invitations through approved templates with mandatory recorded opt-in (D64), delivery status | `x-notices`, `k-invites`, `x-consent`, `x-devices` | Notifications, Webhooks |
| Data management | database-first import (DATA_MIGRATION_PLAN), bulk provisioning, audited exports | `k-data`, `k-export` | Data |
| Releases | store / Shorebird patch / configuration releases, staged rollout, minimum version, update gate (D21/D50) | `x-updates`, `k-versions` | Releases |
| Settings & audit | ten-section operations settings (§100), decision centre, audit logs | `k-settings`, `k-decisions`, `a-audit`, `z-audit` | Settings, Audit |
| Sync Center | outbox status, last sync, conflicts, rejected operations, retry | `x-sync` | Sync |

Prototype-only tools that are **not shipped**: scenario centre (`x-demo`), review hub (`x-review`), about page (`x-docs`), simulated inbox (`x-inbox`); the UI-states gallery (`x-states`) becomes a debug-only widget catalogue.

Route-by-route mapping to APIs, permissions, tables, offline behaviour and tests: `SCREEN_API_PERMISSION_MATRIX.md`.

## 5. Offline-First (mandatory — D77)

The church building has no internet and no mobile coverage. Every role must be able to do what its permissions allow **without internet, without a router and without a local server** after one earlier online sign-in: open the app, see cached data with its age, record QR/manual attendance, search members, record follow-ups, visits and assessments, answer pre-loaded competitions and practice, request (not execute) cash withdrawals and record cash receipts as pending. The server stays authoritative for balances, permissions, rewards, attendance and finance; nothing financial is final until the server confirms it. Warning after 24 h without sync; sensitive operations restricted after 7 days without discarding pending operations (D78). Full design: `OFFLINE_SYNC_SPECIFICATION.md`.

## 6. Financial and token rules (values are requirements, not proposals)

| Rule | Value |
|---|---|
| Unit | 1 token = 1 EGP in booking arithmetic (cash due = price − tokens used) |
| Expiry / transfer | never / not allowed |
| Annual earning cap | 4,000 per member per year |
| Monthly extra cap | 80 (initiative, encouragement …) |
| Withdrawal | ≥ 1,000 tokens, at most one request per quarter, can be paused |
| Minimum token share in bookings | 25 % (per event) |
| Payment deadline / refunds | 7 days; ≥ 30 days 100 %, ≥ 21 days 75 %, ≥ 14 days 50 %, later 0 % (per event) |
| Budget | expected 200,000 / ceiling 300,000; alerts 70 % / 90 % |
| Rewards | vespers 15 · meeting on time 15 / late 8 · liturgy 15 · Bible reading 5 (weekly cap 10) · special occasion 5 · initiative 20 (2/month) · encouragement 20 (1/month) · monthly activity 25 · retreat 50 (1/quarter) · conference 30 · daily competition 5 · streaks 20/35/50 at 4/8/12 weeks · TOKEN Live winner 50 · Teams 5 per winning participant · practice and polls 0 |

Ledger: append-only (earn, spend, hold, release, reversal, refund, opening, adjust); corrections are reversing entries; reserved tokens are not taken by corrections; shortfalls go to reconciliation (D40); closure never forfeits a balance (D58). Source: `docs/freeze/FINANCIAL_TOKEN_RULES.md` (still valid).

## 7. TOKEN Live — three run modes

| Mode | Where | Authority | Rewards |
|---|---|---|---|
| Online multiplayer | internet available | server clock and grading over WebSocket | at publication after review (D9, D55) |
| Local Wi-Fi multiplayer without internet | church hall, phone hotspot or local router, no internet | host device runs the session with a pre-registered roster and session key; answers signed per device; host log uploaded later | **only after the server reviews the uploaded log**; never granted on the host device |
| Individual offline competition | member's own device | device stores answers only; no model answers or keys on the device | graded by the server after sync and after close |

Details (host recovery, local room security, reconnect, timing, duplicates): `PRODUCTION_ARCHITECTURE.md` §7.

## 8. Business rules

`docs/freeze/BUSINESS_RULES.md` remains valid **except** BR-O1, which is replaced by: *«BR-O1 (0.17) Multiple churches on one platform; every church's data is isolated; families never see each other's data unless a General Admin or an explicit cross-family assignment grants it.»* Production enforces every rule server-side; UI checks are convenience only.

## 9. Non-functional requirements

| Area | Requirement |
|---|---|
| Platforms | Android 8.0+ (API 26) and iOS 15+ phones; tablets supported (adaptive layout) |
| Language | Arabic RTL, Egyptian Arabic copy, Arabic-normalised search (أ/إ/آ، ة/ه، ى/ي، diacritics) |
| Accessibility | 44 pt touch targets, text scale up to 130 % without overflow, screen-reader labels, reduced motion, contrast AA |
| Layout | safe areas, keyboard-aware forms, sticky actions above the keyboard, no horizontal overflow 320–768 pt, solid app header (0.16.1 fixes) |
| States | loading / empty / error / offline / stale-data on every data screen |
| Performance | cold start < 3 s on a mid-range Android; member search < 100 ms on 5,000 local rows; API p95 < 300 ms; live answer acknowledgement < 500 ms |
| Availability | 99.5 % monthly for the API (Option A), RPO ≤ 24 h (daily backup) + WAL archiving target RPO ≤ 15 min, RTO ≤ 4 h |
| Privacy | minimal minor data, photos only with consent, addresses audited, no tracking, no background location, lock-screen privacy |
| Security | OWASP ASVS L2 target for the API, MASVS-L2 for the app (SECURITY_ARCHITECTURE.md) |

## 10. Out of scope

Online card payments; AI provider integration; permanent leaderboards; transfers between churches; member home maps or tracking; web admin console (may be considered after Phase 5); Excel as the primary migration source (it is a fallback only).

## 11. Contradictions resolved by this freeze

| Source | Outdated text | Resolution |
|---|---|---|
| freeze/PRODUCT_SPECIFICATION §1 | «one church per deployment», single named church | Multi-church platform (D67–D72). The real church becomes the first tenant |
| freeze/PRODUCT_SPECIFICATION §2 | 107 permissions | 110 |
| freeze/PRODUCT_SPECIFICATION §6 | multi-church out of scope | in scope |
| freeze/README | 99 routes, D1–D66 | 120 routes, D1–D79 |
| freeze/BUSINESS_RULES BR-O1 | one church per deployment | replaced (§8) |
| PRODUCT_DECISIONS U6 | backend not selected | selected stack (PRODUCT_DECISIONS_FINAL §5) |
| PRODUCTION_ARCHITECTURE (0.13) | generic stack options | superseded by `docs/production/PRODUCTION_ARCHITECTURE.md` |
| TOKEN_MASTER_SPEC (0.11) | already superseded in 0.14.1 | unchanged, history only |
| OFFLINE_FIRST_ARCHITECTURE / SYNC_ENGINE_SPECIFICATION / CONFLICT_RESOLUTION_POLICY / OFFLINE_SECURITY / LOCAL_DATABASE_DESIGN (0.16.1) | design notes before stack selection | consolidated and made concrete in `OFFLINE_SYNC_SPECIFICATION.md`; the older files stay valid as rationale |
| REALTIME_ARCHITECTURE (0.16.0) | two modes + notes | three modes in §7 and PRODUCTION_ARCHITECTURE §7 |
| D79 wording vs prototype | prototype threshold 8 for people | production: always searchable; prototype gap recorded (U11) |

## 12. Source documents consolidated

Verbatim requirement texts: `docs/requirements/` (ORIGINAL_REQUIREMENTS, MASTER_001_083, ADDENDUM_*, EXTENSION_196_220/221_244/251_263, AUDIT_161_195, OWNER_CORRECTIONS_PRE_MASTER, VOICE_TRANSCRIPTS and summary, SPEC_0150, SPEC_0160, SPEC_0161 ×2, SPEC_0170). Index: `docs/requirements/MASTER_REQUIREMENTS_INDEX.md` (R001–R100). Voice requirements are covered through VOICE_TRANSCRIPTS_SUMMARY and are mapped in the index; no voice requirement is left unmapped there.

## 13. Missing or incomplete requirements (must be closed before or during the phase noted)

| # | Missing | Needed by | Owner |
|---|---|---|---|
| M1 | §245–250 text of the consolidated approval never supplied (R095) | documentation only | PO |
| M2 | Real church structure (services/families/classes, staff list) and the existing database schema for import | Phase 2 | PO + church IT |
| M3 | Legal owner of accounts (Apple, Google, Meta, Cloudflare, Google Cloud, Shorebird) and data controller | Phase 0 | PO |
| M4 | Guardian consent text and privacy notice in Arabic, reviewed by a lawyer (Egypt PDPL) | before real data | PO + lawyer |
| M5 | Approved Bible text source with usage rights (U3) | verse questions only | PO |
| M6 | Final sound assets (original, D76) and app icon / store listing assets | Phase 5 | PO + designer |
| M7 | WhatsApp template wording for Meta approval (activation, reset, booking, reminders) | Phase 2 | PO |
| M8 | Retention periods confirmation (DATABASE_DICTIONARY retention table is a proposal) | Phase 1 | PO |
| M9 | Support process: who answers members/servants, incident contacts | Phase 5 | PO |
| M10 | Settlement policy for closed accounts (U1) | Phase 3 | PO |
| M11 | Device policy: shared church devices for attendance? (affects device binding and account switching) | Phase 1 | PO |
| M12 | Expected scale per church (members, servants, concurrent live participants) to confirm sizing | Phase 0 | PO |

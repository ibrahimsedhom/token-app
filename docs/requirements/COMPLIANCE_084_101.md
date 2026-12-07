# Compliance — original §§84–101 and the voice-note transcripts (TOKEN 0.14.0)

Sources compared, both archived verbatim in this folder:

- `ADDENDUM_084_101.md` — the original addendum text supplied by the Product Owner in 0.14.0 (788 lines).
- `VOICE_TRANSCRIPTS.md` — the supplied transcription files token01, token02, token04-skip and token05-skip (47 lines, copied with their timestamps and imperfections; not re-transcribed).

Each bullet of the original was checked against the running prototype (build 0.14.0) and its tests. Status:

| Code | Meaning |
|---|---|
| **IT** | Implemented in the prototype and covered by an executed automated test (test IDs given) |
| **SIM** | Implemented as a clearly-labelled simulation in the prototype and tested; the real integration is production work |
| **PROD** | Production-only by the original's own wording (deferred to Flutter/backend development); nothing is claimed for the prototype |
| **DOC** | Design guidance; met by the design and documented, no separate executable behaviour |

Test suites: `accept_cd` (Phase D, 0.10), `accept_v11`, `accept_v12`, `accept_v13`, `accept_v14` (0.14 closure). A row is never marked IT on documentation alone.

## §84 Mandatory project continuity

| Requirement | Status | Evidence |
|---|---|---|
| Continue the existing project, same artifact, repository and Pages URL | IT | Same artifact slug and Pages URL; regression of all earlier suites (TEST_REPORT) |
| Preserve every earlier requirement and function | IT | 16 suites run on the 0.14.0 build; no earlier test removed (decision-driven expectation changes listed in TEST_REPORT) |

## §85 Confirmed future mobile technology

| Requirement | Status | Evidence |
|---|---|---|
| Flutter, Shorebird, Google Maps, Firebase, WhatsApp Business API as future technology | PROD | Recorded in PRODUCTION_ARCHITECTURE and PRODUCTION_BACKLOG; no framework selected or started (per instruction) |

## §86 Native mobile UX design

| Requirement | Status | Evidence |
|---|---|---|
| Android / iOS mobile layout, safe areas | IT | safe-area insets in CSS; accept_v12 UX1–UX10, accept_v13 MX1–MX2, accept_v14 UX4 (320/390/768 px) |
| Native-style bottom navigation, bottom sheets, dialogs | IT | smoke/routes; every sheet/dialog flow in the suites |
| Keyboard-aware forms | IT | accept_v12 UX6 |
| Back navigation | IT | routes suite (TopBar back on every inner route) |
| Pull-to-refresh | IT (0.14) | accept_v14 UX1 — indicator «اسحب للتحديث / سيب للتحديث / بنحدّث…»; refresh re-reads local state |
| Loading overlays, offline states | IT | accept (A-series loaders), accept_cd D2, accept_v14 LC3/RL3 |
| Camera permission, gallery permission | IT (0.14) | accept_v14 UX3 — simulated device prompt, denied state with guidance and retry; camera input uses `capture` |
| Location permission | IT | accept_cd D1, accept_v14 LC3 (denied, GPS off, unavailable) |
| Notification permission | IT | accept_cd D29–D31 |
| Deep linking | IT | accept_cd D32 (authorization re-checked); hash routes open any screen directly |
| Responsive tablet layouts | IT (0.14) | accept_v14 UX2 (760 px tablet column ≥ 768 px); wide admin layout ≥ 960 px (smoke) |
| Arabic RTL, light mode, dark mode | IT | smoke / accept_v12 UX-series |
| Not a desktop website; modern native experience | DOC | phone-first layout, bottom navigation, sheets |

## §87 Shorebird code push and OTA update experience

| Requirement | Status | Evidence |
|---|---|---|
| Do not claim every native change is OTA-deliverable | DOC/IT | Release form explains patch vs store vs server configuration (accept_v14 RL2) |
| Checking / none / available / downloading / progress / ready | SIM | accept_cd D33–D34, accept_v14 RL4 |
| Restart required | SIM (0.14) | accept_v14 RL4 «التحديث جاهز — محتاج إعادة تشغيل» |
| Update completed | SIM (0.14) | accept_v14 RL4 «التحديث اتطبق بنجاح» |
| Failed, retry | SIM | accept_cd D38 |
| Optional update | SIM | accept_cd D37, accept_v12 UP12 |
| Mandatory minimum supported version, store update required | SIM | accept_cd D40, accept_v12 UP11 |
| Offline update check | SIM (0.14) | accept_v14 RL3 |
| Never interrupt competition attempt, attendance scanning, payment upload, booking, unsaved forms | IT | accept_v12 UP1–UP10 |
| Optional update applied at a safe moment; sessions and drafts preserved | IT | accept_v12 UP1–UP10; settings «التحديث الاختياري» (accept_v14 ST1) |

## §88 Application version and release management («إدارة إصدارات التطبيق»)

| Requirement | Status | Evidence |
|---|---|---|
| Separate technical permission; no Family Admin access | IT | accept_cd D39, accept_v12 UP13 |
| Current Android / iOS release, application version, build, patch number | SIM (0.14 summary) | accept_v14 RL2, accept_v12 UP13 |
| Latest and minimum supported version, release date, notes | SIM (0.14) | accept_v14 RL2 |
| Update availability / type / optional-required / environment / distribution status / patch history / rollback | SIM | accept_v12 UP13, Versions screen (rolling %, rolled back) |
| Distinguish Shorebird patch, Google Play release, App Store release, backend configuration update | SIM (0.14) | accept_v14 RL1–RL2 (`config` release kind; platform per store release) |
| Real patch publishing, store signing, release automation | PROD | PRODUCTION_BACKLOG |

## §89 Complete address management

| Requirement | Status | Evidence |
|---|---|---|
| Members' and servants' profiles carry a structured address | IT (servants 0.14) | accept_cd D4; accept_v14 AD6 (servant's own address) |
| Country, governorate, city, district, street, building, floor, apartment, landmark, notes, postal code | IT (country/postal 0.14) | accept_v14 AD1–AD3 |
| Configurable governorate and district selections for Egypt; not hard-coded to one district | IT (0.14) | Settings «خرائط Google» → governorate/district lists; accept_v14 AD1 |
| Create, edit, view, remove optional address | IT (removal 0.14) | accept_cd D4, accept_v14 AD5 |
| Save a textual address without coordinates | IT | accept_v14 AD3 |
| Clear validation and required-field settings; nothing mandatory unless configured | IT (0.14) | accept_v14 AD2, AD4, ST2–ST3 |

## §90 Google Maps and location picker

| Requirement | Status | Evidence |
|---|---|---|
| Locations for church, families, members, servants, event venues, trip destinations, meeting locations | SIM (org locations 0.14) | accept_v14 LC1–LC6 (church, family meeting place, event venue / trip destination); member/servant addresses AD-series |
| Search, suggestions, current location after permission, select on map, drag/reposition pin, paste link | SIM | accept_cd D1–D4, accept_v14 LC2 (pin moves by tap or arrow keys) |
| Latitude, longitude, formatted address, Place ID, reverse geocoding | SIM (0.14 display) | accept_v14 LC2 |
| Open in Google Maps; navigation to an authorized saved destination | SIM | accept_cd D8, accept_v14 LC6, VS3 |
| Feedback: loading, permission requested/denied, unavailable, GPS disabled, address not found, invalid link, offline maps, map loading error, retry | SIM (0.14 completes the list) | accept_cd D1–D3, accept_v14 LC2–LC3 |
| Location saved with the profile or organisational entity | IT | accept_cd D4, accept_v14 LC4 |
| Simulated maps, fictional locations, no real minors' homes | DOC/IT | fictional coordinate box only; no real addresses in seed |
| Google Maps Flutter, Places and Geocoding | PROD | PRODUCTION_BACKLOG |

## §91 Smart pastoral visit support

| Requirement | Status | Evidence |
|---|---|---|
| View saved address, authorized map location | IT | accept_cd D8, accept_v14 AD7 |
| Open navigation | SIM | accept_v14 VS3 (opening is audited) |
| Contact member or guardian | IT (0.14 call buttons) | accept_v14 VS6 |
| Schedule visit, record outcome, record next follow-up | IT (0.14) | accept_v14 VS1–VS2, VS4–VS5 |
| View authorized visit history | IT (0.14) | accept_v14 VS6 |
| Family Admin manages authorized visit responsibilities | IT | `members.address` is delegable per servant in «صلاحيات الأفراد» (accept_pa / accept_v13 MP5); settings «مين يشوف عنوان المخدوم» (accept_v14 AD7) |
| No continuous tracking, no background location, no map of all minors' homes | DOC/IT | location only on explicit request; Locations screen excludes homes (accept_v14 LC1) |
| Home address and exact coordinates need specific permissions | IT | accept_cd D7, accept_v13 MP5, accept_v14 AD7, VS7 |
| Record access to sensitive location information | SIM (0.14) | accept_v14 VS3 — prototype audit entry; production audit system in backlog |

## §92 Smart central data management («مركز إدارة البيانات»)

| Requirement | Status | Evidence |
|---|---|---|
| Database is the authoritative source; spreadsheets are not the operational database | DOC | data-centre copy; MIGRATION_CONSIDERATIONS |
| Existing database migration, structured JSON or CSV import, existing directory import, manual creation | SIM (JSON 0.14) | accept_cd D10–D14, accept_v12 DB1–DB11, accept_v14 IM-series |
| Optional Excel import only if explicitly required | DOC | not required by the PO; not built |
| Real database connection, no DB credentials to users | PROD | PRODUCTION_BACKLOG |
| All imported records enter the same central simulated state | IT | accept_v14 IM4–IM7 |

## §93 Smart bulk member and servant import

| Requirement | Status | Evidence |
|---|---|---|
| Step 1 record type: members, servants, families, classes, organisational assignments | IT (0.14) | accept_v14 IM1 |
| Steps: source → mapping → validation → review and correct → confirm → results | IT (correction before import 0.14) | accept_cd D10–D14, accept_v14 IM2–IM3, IM10 |
| Preview, mapping, Arabic text normalization, phone normalization | IT (phone 0.14) | accept_v14 IM4, IM11 |
| Duplicate / existing record detection; missing required fields; unknown families/classes; invalid assignments; invalid contacts | IT | accept_cd D12, accept_v12 DB1–DB4, accept_v14 IM2, IM6 |
| Date validation, address validation, guardian contact, location where available | IT (0.14 dates in assignments, location column) | accept_v14 IM6; member import validates map links/coordinates |
| Summary: total, valid, new, existing, duplicates, needs correction, skipped | IT (0.14 complete) | accept_v14 IM2, accept_cd D13 |
| Correct invalid records before import; never overwrite silently; insert/update policy | IT | accept_v14 IM3, IM10; accept_v12 DB1, DB10 |
| Shared guardian phone is not proof of duplicates | IT | accept_v12 DB4 |

## §94 Smart bulk organisational assignment

| Requirement | Status | Evidence |
|---|---|---|
| Assign to family, class, responsible servant (family = service) | IT | class mapping; assignment import (accept_v14 IM6–IM7) |
| Service year | DOC | class carries its grade; service-year transitions handled by promotion module (earlier suites) |
| Assign all selected members to one class | IT (0.14) | accept_v14 IM9 |
| Assign by source class, map existing class names, preview, resolve unassigned | IT | accept_cd D11–D12 |
| Assign multiple servants | IT (0.14) | accept_v14 IM7 |
| Create missing classes through an authorized workflow | IT (0.14) | «اعمل فصل جديد بالاسم ده» (org.manage) in the class step; class import (accept_v14 IM5) |
| Prevent cross-family assignments | IT | accept_v12 DB2, accept_v14 IM6, IM8 |
| Organisation tree and dashboards update after import | IT | same shared state; accept_v14 IM5/IM7 read back from state |

## §95 Bulk account provisioning («إنشاء حسابات المخدومين»)

| Requirement | Status | Evidence |
|---|---|---|
| One / selected / class / family / all eligible | IT | accept_cd D15, accept_v12 DB7 |
| Unique usernames, preview, duplicate prevention, custom patterns | IT (patterns + preview 0.14) | accept_v14 UN1–UN2 |
| Existing account detection; never recreate; no wallet/attendance reset | IT | accept_v12 DB7, DB10, accept_v14 UN4 |
| Activation invitation, account/invitation status, expiry, resend, reset | IT | accept_cd D15–D22, accept_v11 accounts series, accept_v14 UN3 |
| Fictional credentials only; single-use expiring invitations; no plaintext passwords | IT | accept_cd D15, D26; accept_v13 EX7 |

## §96 WhatsApp invitation and credential management («دعوات الحسابات والواتساب»)

| Requirement | Status | Evidence |
|---|---|---|
| Recipients: member, parent/guardian, servant, family admin | IT (0.14) | accept_v14 WA3, WA9 |
| Individual, bulk, class-based, family-based invitations | IT | accept_cd D16, accept_v14 WA6 (family/class filters) |
| Recipient preview and validation | IT (0.14) | accept_v14 WA7 |
| Template, variables, invitation link, username, expiry, Android and iOS links, message preview | IT | accept_cd D18 |
| Send confirmation | IT (0.14) | accept_v14 WA7 (explicit confirm panel) |
| General Admin manages approved templates | IT (0.14) | accept_v14 WA10 |
| Family admins and servants send within scope; no other users' credentials; no plaintext export | IT | accept_cd D28, accept_v11 AZ-series, accept_v13 EX7 |
| Real delivery through WhatsApp Business API | PROD | PRODUCTION_BACKLOG |

## §97 Bulk WhatsApp distribution centre («مركز إرسال الدعوات»)

| Requirement | Status | Evidence |
|---|---|---|
| Filters: family, class, member, account status, invitation status, guardian contact, valid WhatsApp number, consent | IT (0.14) | accept_v14 WA6 |
| Select one / many / all eligible; preview; validate; confirm | IT | accept_cd D16, accept_v14 WA7 |
| Simulated send progress | SIM (0.14 queue) | accept_v14 WA8 |
| Failed recipients, retry, prevent duplicates, resend expired | IT | accept_cd D17, D21; accept_v14 WA4 |
| Account status (not created, awaiting activation, active, suspended) tracked independently from invitation status | IT (0.14 dashboard) | accept_v14 WA1 |
| Invitation status: not sent, prepared, sent, failed, expired | IT | accept_cd D16–D21 |
| Queued | SIM (0.14) | shown during the simulated send (accept_v14 WA8) |
| Delivered, read | PROD | labelled «with WhatsApp Business API in production only» (accept_v14 WA1) |
| Delivery/read never treated as activation | IT | accept_v14 WA1 |
| Respect consent and approved templates | IT (0.14; D64 mandatory opt-in in 0.14.1) | accept_v14 WA2, WA5, WA10; accept_v141 CN1–CN20 |
| Do not simulate as if real recipients received messages | IT | every send message says «محاكاة — مفيش رسائل حقيقية» |

## §98 Smart data export

| Requirement | Status | Evidence |
|---|---|---|
| Member, servant, family, class, attendance, activation, invitation, contact lists, financial, competition datasets | IT | accept_cd D23–D28, accept_v13 EX1–EX8 |
| Filtered export: selected records, one class, one family, church-wide | IT | accept_v13 EX5 |
| CSV, Excel, printable PDF, structured JSON for authorized migration | IT | accept_v13 EX1–EX4, EX8; JSON restricted per D61 (accept_v14 DC7–DC8, accept_v13 EX6) |
| No passwords, hashes, activation secrets, tokens, confidential pastoral notes, exact homes unless authorized | IT | accept_cd D26, accept_v13 EX7 |
| Field selection before personal information; audit sensitive exports | IT | accept_cd D23, D25 |
| Server-side enforcement | PROD | PRODUCTION_BACKLOG |

## §99 Firebase push notification design

| Requirement | Status | Evidence |
|---|---|---|
| Permission request/denied, settings, foreground, background, centre, badges, sounds, deep links, history, device registration, multiple devices, logout and revocation | SIM | accept_cd D29–D32; accept_v14 ST9–ST10 |
| Routing by account, family, class, role, responsibility, event/competition participants, collectors | SIM | notices are routed by the store to those audiences (earlier suites: bookings, collectors, competitions) |
| Categories (reminders, results, reading, attendance, tokens, trips, bookings, payments, approvals, follow-ups, assignments, invitations, announcements, updates) | SIM | `CATS` categories in the devices screen; each produced by its module |
| Personal mute and category preferences | IT | accept_cd D30; defaults from settings centre (accept_v14 ST9) |
| Re-validate authorization on open; no confidential lock-screen previews | IT | accept_cd D29, D32 |
| Real push infrastructure and scheduled delivery | PROD | PRODUCTION_BACKLOG |

## §100 Smart administration and settings integration

| Requirement | Status | Evidence |
|---|---|---|
| Ten sections (addresses & locations, Google Maps, data & import, bulk accounts, activation invitations, WhatsApp, message templates, push notifications, devices, app versions & updates) | IT (0.14) | `k-settings`; accept_v14 ST1 |
| Each setting: Arabic description, default, edit, save, cancel, validation, preview, loading, error, success, permission enforcement, audit history, reset to default | IT (0.14) | accept_v14 ST2–ST8; SETTINGS_MATRIX |
| Settings for required address fields, optional coordinates, guardian consent, authorized address access, username policy, activation expiry, templates, resend policy, notification preferences, update policy, allowed import sources, export permissions | IT (0.14) | accept_v14 AD4, AD7, UN1–UN3, WA4–WA5, ST6, ST9–ST10; export permissions remain individual permissions (`export.data`, `export.sensitive`, D61) |
| No real API keys or secrets in the public artifact | IT | accept_v14 ST1 (statement), no key fields exist |

## §101 Mandatory acceptance and design review

| Requirement | Status | Evidence |
|---|---|---|
| Extend screen inventory, requirements matrix, CRUD matrix, permissions matrix, settings matrix, scenario centre | IT/DOC | SCREEN_INVENTORY, MASTER_REQUIREMENTS_INDEX, CRUD_MATRIX, PERMISSIONS_MATRIX, SETTINGS_MATRIX (new), scenario centre |
| 30 interactive scenarios | IT (0.14) | accept_v14 SC1 — all 30 in «مراجعة التصميم §101»; each scenario is also exercised by the tests listed below |
| Preserve §1–83 and all modules; fictional data; same Pages URL; actual tests; separate prototype vs production | IT | full regression; KNOWN_LIMITATIONS; this file |

### The 30 scenarios and their executed evidence

| # | Scenario | Executed evidence |
|---|---|---|
| 1 | Member address creation | accept_cd D4, accept_v14 AD3 |
| 2 | Address editing | accept_v14 AD2, AD5 |
| 3 | Selecting a simulated location | accept_cd D4, accept_v14 LC2 |
| 4 | Location permission denial | accept_cd D1, accept_v14 LC3 |
| 5 | Authorized servant opens a member address | accept_cd D8, accept_v14 VS3 |
| 6 | Unauthorized servant blocked | accept_cd D7, accept_v14 AD7, VS7 |
| 7 | Church location management | accept_v14 LC1, LC5 |
| 8 | Event venue location management | accept_v14 LC5–LC6 |
| 9 | Bulk member import | accept_cd D10–D14, accept_v12 DB5–DB8 |
| 10 | Bulk servant import | accept_v14 IM2–IM4 |
| 11 | Duplicate record detection | accept_v12 DB3–DB4, accept_v14 IM2 |
| 12 | Invalid phone number correction | accept_v14 IM3, IM10 |
| 13 | Family and class assignment | accept_v14 IM6–IM9 |
| 14 | Bulk account creation | accept_cd D15 |
| 15 | Duplicate username prevention | accept_v14 UN2 |
| 16 | Existing account protection | accept_v12 DB7, accept_v14 UN4 |
| 17 | Individual WhatsApp invitation | accept_cd D18, accept_v14 WA3 |
| 18 | Bulk WhatsApp invitation simulation | accept_cd D16, accept_v14 WA7–WA8 |
| 19 | Failed invitation retry | accept_cd D17, accept_v14 WA4 |
| 20 | Activation status tracking | accept_cd D19–D22, accept_v14 WA1 |
| 21 | Authorized data export | accept_cd D24, accept_v13 EX8 |
| 22 | Sensitive data export restrictions | accept_cd D23, D26, D28; accept_v14 DC7 |
| 23 | Push notification permission flow | accept_cd D31 |
| 24 | Notification deep linking | accept_cd D32 |
| 25 | Notification sound preferences | accept_cd D30, accept_v14 ST9 |
| 26 | Shorebird update availability | accept_cd D33, accept_v14 RL3 |
| 27 | Simulated OTA update | accept_cd D34–D36, accept_v14 RL4 |
| 28 | Update download failure | accept_cd D38 |
| 29 | Store update required | accept_cd D40, accept_v12 UP11 |
| 30 | Active competition preserved during optional update | accept_v12 UP1 |

## Voice-note transcripts

| Source | What it asks (from the supplied transcript) | Status | Evidence |
|---|---|---|---|
| token01 00:00–00:10 | Where is «add trip», «add member», «add servant» | IT | admin events create (S3 scenario), servant adds member (A9–A12), admin adds servant (S2); flows / accept suites |
| token01 00:11–00:24 | Creating a member profile and sending username/password | IT (changed by later approved rules) | accounts are sent as single-use activation links, never passwords (accept_cd D15–D22) — later PO rules forbid sending plaintext passwords |
| token01 00:25–00:42 | Link to WhatsApp API? «fully functional» | SIM + PROD | manual WhatsApp sharing and simulated bulk sending (accept_cd D16–D18, accept_v14 WA-series); real WhatsApp Business API is production work |
| token02 00:00–00:32 | Members, servants and admins can book a trip; choose how much cash and how much token; cash or InstaPay | IT | booking with token/cash split and payment methods (accept S4–S5, flows) |
| token02 00:33–00:36 | Attach the InstaPay screenshot | IT | payment evidence upload (accept S5, accept_v12 UP6) |
| token02 00:37–01:13 | Booking approval goes to the class servant or class admin; a trip can name the servant who collects fees per class | IT | per-class collectors with backup and routing (accept S7, accept_pa collectors) |
| token04-skip | A switch on the member's profile exempting him from the attendance condition | IT | exception switch in the member profile (accept_exc X-series, accept_v13 MP-series) |
| token05-skip | The exempted member pays fully in cash without the attendance-based token condition (e.g. serves in another meeting) | IT | exception allows cash-only booking without the token/attendance minimum (accept_exc X-series) |

The transcripts contain no wording that contradicts the current design except the original request to send passwords, which later approved rules replaced with activation links (D-series in PRODUCT_DECISIONS).

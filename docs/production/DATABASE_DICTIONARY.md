# TOKEN — Database Data Dictionary

> Version 0.17.0 · Generated from `tools/production/schema.py`. Every table and column with type, required flag, constraints and meaning.
> Legend: **PK** primary key · **NN** required (NOT NULL) · **UQ** unique · **FK→t** foreign key · **ENC** encrypted at application level · **PII** personal data · **MINOR** child data.

## Validation conventions

- Text fields: trimmed, Unicode NFC, Arabic normalised for search (أ/إ/آ→ا، ة→ه، ى→ي، tatweel and diacritics removed — same `normalizeAr` as the prototype). Names 2–80 chars; notes ≤ 2000 chars; reasons ≥ 3 chars.
- Phone numbers: E.164 after normalisation (`+20…` for Egypt); stored encrypted; a blind index (HMAC) column is added where lookup is needed.
- `username`: 3–32 chars `[a-z0-9._]`, unique on the platform, case-insensitive.
- Dates are stored in UTC (`timestamptz`); business days are computed in the church time zone (Africa/Cairo by default). `date` columns are local calendar dates.
- JSONB columns are validated against versioned JSON Schemas in `contracts/json-schema/` before insert/update.
- Enumerations are CHECK constraints (listed) so that a new value needs a migration and review.

## Table index

| # | Table | Domain | Tenant | Append-only | Columns |
|---|---|---|---|---|---|
| 1 | [`churches`](#churches) | Platform & organisation | platform |  | 16 |
| 2 | [`services`](#services) | Platform & organisation | yes |  | 14 |
| 3 | [`service_admins`](#service_admins) | Platform & organisation | yes |  | 10 |
| 4 | [`families`](#families) | Platform & organisation | yes |  | 16 |
| 5 | [`family_admins`](#family_admins) | Platform & organisation | yes |  | 10 |
| 6 | [`classes`](#classes) | Platform & organisation | yes |  | 18 |
| 7 | [`feature_flags`](#feature_flags) | Platform & organisation | platform |  | 9 |
| 8 | [`settings`](#settings) | Platform & organisation | platform |  | 10 |
| 9 | [`locations`](#locations) | Platform & organisation | yes |  | 13 |
| 10 | [`users`](#users) | Identity & accounts | platform |  | 15 |
| 11 | [`mfa_factors`](#mfa_factors) | Identity & accounts | platform |  | 11 |
| 12 | [`auth_sessions`](#auth_sessions) | Identity & accounts | platform |  | 13 |
| 13 | [`devices`](#devices) | Identity & accounts | platform |  | 15 |
| 14 | [`invites`](#invites) | Identity & accounts | yes |  | 16 |
| 15 | [`recovery_requests`](#recovery_requests) | Identity & accounts | yes |  | 12 |
| 16 | [`privileged_access_grants`](#privileged_access_grants) | Identity & accounts | yes |  | 13 |
| 17 | [`account_closures`](#account_closures) | Identity & accounts | yes |  | 14 |
| 18 | [`members`](#members) | People | yes |  | 22 |
| 19 | [`staff`](#staff) | People | yes |  | 18 |
| 20 | [`staff_assignments`](#staff_assignments) | People | yes |  | 11 |
| 21 | [`addresses`](#addresses) | People | yes |  | 17 |
| 22 | [`org_history`](#org_history) | People | yes |  | 17 |
| 23 | [`registration_requests`](#registration_requests) | People | yes |  | 11 |
| 24 | [`member_exceptions`](#member_exceptions) | People | yes |  | 21 |
| 25 | [`exception_reasons`](#exception_reasons) | People | yes |  | 9 |
| 26 | [`permissions`](#permissions) | Authorization | platform |  | 5 |
| 27 | [`role_templates`](#role_templates) | Authorization | platform |  | 7 |
| 28 | [`role_template_permissions`](#role_template_permissions) | Authorization | platform |  | 8 |
| 29 | [`custom_roles`](#custom_roles) | Authorization | yes |  | 11 |
| 30 | [`custom_role_permissions`](#custom_role_permissions) | Authorization | yes |  | 8 |
| 31 | [`role_assignments`](#role_assignments) | Authorization | yes |  | 11 |
| 32 | [`permission_overrides`](#permission_overrides) | Authorization | yes |  | 13 |
| 33 | [`permission_snapshots`](#permission_snapshots) | Authorization | yes |  | 12 |
| 34 | [`attendance_sessions`](#attendance_sessions) | Attendance | yes |  | 17 |
| 35 | [`attendance`](#attendance) | Attendance | yes |  | 17 |
| 36 | [`attendance_corrections`](#attendance_corrections) | Attendance | yes |  | 15 |
| 37 | [`member_qr_keys`](#member_qr_keys) | Attendance | yes |  | 11 |
| 38 | [`offline_review_items`](#offline_review_items) | Attendance | yes |  | 12 |
| 39 | [`token_rules`](#token_rules) | Tokens & finance | yes |  | 12 |
| 40 | [`token_rule_versions`](#token_rule_versions) | Tokens & finance | yes |  | 16 |
| 41 | [`ledger_entries`](#ledger_entries) | Tokens & finance | yes | yes | 16 |
| 42 | [`wallet_balances`](#wallet_balances) | Tokens & finance | yes |  | 13 |
| 43 | [`evaluation_awards`](#evaluation_awards) | Tokens & finance | yes |  | 11 |
| 44 | [`withdrawals`](#withdrawals) | Tokens & finance | yes |  | 14 |
| 45 | [`reconciliation_items`](#reconciliation_items) | Tokens & finance | yes |  | 16 |
| 46 | [`budgets`](#budgets) | Tokens & finance | yes |  | 11 |
| 47 | [`events`](#events) | Events & bookings | yes |  | 28 |
| 48 | [`event_refund_steps`](#event_refund_steps) | Events & bookings | yes |  | 9 |
| 49 | [`event_collectors`](#event_collectors) | Events & bookings | yes |  | 10 |
| 50 | [`bookings`](#bookings) | Events & bookings | yes |  | 19 |
| 51 | [`booking_history`](#booking_history) | Events & bookings | yes | yes | 6 |
| 52 | [`payments`](#payments) | Events & bookings | yes |  | 15 |
| 53 | [`followups`](#followups) | Pastoral care | yes |  | 12 |
| 54 | [`followup_edits`](#followup_edits) | Pastoral care | yes | yes | 6 |
| 55 | [`followup_reviews`](#followup_reviews) | Pastoral care | yes |  | 9 |
| 56 | [`absence_alerts`](#absence_alerts) | Pastoral care | yes |  | 10 |
| 57 | [`pastoral_visits`](#pastoral_visits) | Pastoral care | yes |  | 13 |
| 58 | [`reading_plans`](#reading_plans) | Pastoral care | yes |  | 15 |
| 59 | [`reading_plan_items`](#reading_plan_items) | Pastoral care | yes |  | 11 |
| 60 | [`reading_progress`](#reading_progress) | Pastoral care | yes |  | 13 |
| 61 | [`practice_entries`](#practice_entries) | Pastoral care | yes | yes | 8 |
| 62 | [`content_items`](#content_items) | Pastoral care | yes |  | 13 |
| 63 | [`bible_sources`](#bible_sources) | Competitions | yes |  | 10 |
| 64 | [`questions`](#questions) | Competitions | yes |  | 17 |
| 65 | [`question_versions`](#question_versions) | Competitions | yes |  | 16 |
| 66 | [`competitions`](#competitions) | Competitions | yes |  | 17 |
| 67 | [`competition_questions`](#competition_questions) | Competitions | yes |  | 9 |
| 68 | [`attempts`](#attempts) | Competitions | yes |  | 18 |
| 69 | [`attempt_answers`](#attempt_answers) | Competitions | yes |  | 10 |
| 70 | [`live_competitions`](#live_competitions) | Competitions | yes |  | 24 |
| 71 | [`live_rooms`](#live_rooms) | Competitions | yes |  | 13 |
| 72 | [`live_participants`](#live_participants) | Competitions | yes |  | 13 |
| 73 | [`live_answers`](#live_answers) | Competitions | yes | yes | 10 |
| 74 | [`live_results`](#live_results) | Competitions | yes |  | 15 |
| 75 | [`live_teams`](#live_teams) | Competitions | yes |  | 9 |
| 76 | [`notifications`](#notifications) | Communication | yes |  | 13 |
| 77 | [`notification_prefs`](#notification_prefs) | Communication | platform |  | 9 |
| 78 | [`consent_events`](#consent_events) | Communication | yes | yes | 10 |
| 79 | [`message_templates`](#message_templates) | Communication | yes |  | 12 |
| 80 | [`outbound_messages`](#outbound_messages) | Communication | yes |  | 14 |
| 81 | [`files`](#files) | Data & files | yes |  | 13 |
| 82 | [`import_runs`](#import_runs) | Data & files | yes |  | 11 |
| 83 | [`import_rows`](#import_rows) | Data & files | yes |  | 13 |
| 84 | [`export_jobs`](#export_jobs) | Data & files | yes |  | 13 |
| 85 | [`app_releases`](#app_releases) | Data & files | platform |  | 12 |
| 86 | [`device_operations`](#device_operations) | Sync & audit | yes | yes | 15 |
| 87 | [`sync_checkpoints`](#sync_checkpoints) | Sync & audit | yes |  | 10 |
| 88 | [`change_feed`](#change_feed) | Sync & audit | yes | yes | 8 |
| 89 | [`sync_conflicts`](#sync_conflicts) | Sync & audit | yes |  | 14 |
| 90 | [`audit_log`](#audit_log) | Sync & audit | yes | yes | 16 |
| 91 | [`security_events`](#security_events) | Sync & audit | platform | yes | 6 |

## Platform & organisation

### churches

A church = tenant. Super Admin manages; data of different churches is isolated.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `name` | text | ✓ |  |  |  |  |
| `place` | text | ✓ |  |  |  |  |
| `governorate` | text |  |  |  |  |  |
| `area` | text |  |  |  |  |  |
| `phone` | text |  |  |  |  |  |
| `email` | citext |  |  |  |  |  |
| `logo_file_id` | uuid |  | FK→files |  |  |  |
| `cover_file_id` | uuid |  | FK→files |  |  |  |
| `location_id` | uuid |  | FK→locations |  |  |  |
| `status` | text | ✓ | CHECK status in ('active','suspended','archived') | 'active' |  | D71: suspended → its accounts cannot sign in |
| `timezone` | text | ✓ |  | 'Africa/Cairo' |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(lower(name), place)`  

### services

A service (خدمة) inside a church; may contain families or classes directly.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `name` | text | ✓ |  |  |  |  |
| `description` | text |  |  |  |  |  |
| `logo_file_id` | uuid |  | FK→files |  |  |  |
| `cover_file_id` | uuid |  | FK→files |  |  |  |
| `structure` | text | ✓ | CHECK structure in ('families','direct') |  |  |  |
| `meetings` | text |  |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('draft','active','suspended','archived') | 'draft' |  |  |
| `deputy_staff_id` | uuid |  | FK→staff |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(church_id, lower(name))`  
**Indexes:** `(church_id, status)`  

### service_admins

Service admins (أمين الخدمة), several per service.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `service_id` | uuid | ✓ | FK→services |  |  |  |
| `staff_id` | uuid | ✓ | FK→staff |  |  |  |
| `from_date` | date | ✓ |  |  |  |  |
| `to_date` | date |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(service_id, staff_id, from_date)`  

### families

Family (أسرة) inside a service; a «direct» service has one implicit family.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `service_id` | uuid | ✓ | FK→services |  |  |  |
| `name` | text | ✓ |  |  |  |  |
| `implicit` | boolean | ✓ |  | false |  |  |
| `logo_file_id` | uuid |  | FK→files |  |  |  |
| `cover_file_id` | uuid |  | FK→files |  |  |  |
| `coordinator_staff_id` | uuid |  | FK→staff |  |  | optional أمين الخدام |
| `location_id` | uuid |  | FK→locations |  |  |  |
| `archived_at` | timestamptz |  |  |  |  |  |
| `structure` | jsonb | ✓ |  | '{}' |  | useClasses, classAdmins, coordinator, multiAssign, regApproval, attCorrection, attWindowHours … (validated JSON schema) |
| `overrides` | jsonb | ✓ |  | '{}' |  | meetingCutoff, follow-up weeks, booking defaults |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(service_id, lower(name))`  

### family_admins

Family admins (أمين أسرة).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `family_id` | uuid | ✓ | FK→families |  |  |  |
| `staff_id` | uuid | ✓ | FK→staff |  |  |  |
| `from_date` | date | ✓ |  |  |  |  |
| `to_date` | date |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(family_id, staff_id, from_date)`  

### classes

Class (فصل) inside a family.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `family_id` | uuid | ✓ | FK→families |  |  |  |
| `name` | text | ✓ |  |  |  |  |
| `short_name` | text | ✓ |  |  |  |  |
| `gender` | char(1) | ✓ | CHECK gender in ('m','f','x') |  |  |  |
| `stage` | text |  |  |  |  |  |
| `academic_year` | text |  |  |  |  |  |
| `grade` | smallint |  |  |  |  |  |
| `place` | text |  |  |  |  |  |
| `meeting` | text |  |  |  |  |  |
| `admin_staff_id` | uuid |  | FK→staff |  |  | optional أمين فصل |
| `status` | text | ✓ | CHECK status in ('active','suspended','archived') | 'active' |  |  |
| `image_file_id` | uuid |  | FK→files |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(family_id, lower(name))`  
**Indexes:** `(church_id, family_id, status)`  

### feature_flags

Feature switches per church / service / family / class (attendance, qr, followup, visits, events, tokens, wallet, daily, live, practice, …).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `scope_type` | text | ✓ | CHECK scope_type in ('platform','church','service','family','class') |  |  |  |
| `scope_id` | uuid |  |  |  |  |  |
| `feature` | text | ✓ |  |  |  |  |
| `enabled` | boolean | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(scope_type, scope_id, feature)`  
**Notes:** Platform rows have church_id NULL; resolution: class → family → service → church → platform (D69).

### settings

Versioned settings (security, operations §100, token values, competition, exceptions) per scope.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `scope_type` | text | ✓ | CHECK scope_type in ('platform','church','service','family') |  |  |  |
| `scope_id` | uuid |  |  |  |  |  |
| `key` | text | ✓ |  |  |  |  |
| `value` | jsonb | ✓ |  |  |  | validated by the settings JSON schema of key |
| `effective_from` | timestamptz | ✓ |  | now() |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(scope_type, scope_id, key, effective_from)`  

### locations

Church / family / event locations (Google Maps place). No member home map.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `label` | text | ✓ |  |  |  |  |
| `line` | text |  |  |  |  |  |
| `lat` | numeric(9,6) |  |  |  |  |  |
| `lng` | numeric(9,6) |  |  |  |  |  |
| `place_id` | text |  |  |  |  |  |
| `maps_link` | text |  |  |  |  |  |
| `source` | text |  | CHECK source in ('search','pin','current','link','manual') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Identity & accounts

### users

Sign-in identity for members and staff. Passwords never stored or shown in plaintext.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `username` | citext | ✓ | UQ |  |  | unique on the platform |
| `password_hash` | text |  |  |  |  | Argon2id; NULL until activation |
| `kind` | text | ✓ | CHECK kind in ('member','staff','super') |  |  |  |
| `status` | text | ✓ | CHECK status in ('pending','active','suspended','closing','closed') | 'pending' |  |  |
| `must_change_password` | boolean | ✓ |  | true |  |  |
| `mfa_required` | boolean | ✓ |  | false |  | true for admins (SECURITY_ARCHITECTURE §4) |
| `last_login_at` | timestamptz |  |  |  |  |  |
| `failed_logins` | smallint | ✓ |  | 0 |  |  |
| `locked_until` | timestamptz |  |  |  |  |  |
| `perm_mode` | text |  | CHECK perm_mode in ('simple','advanced') |  |  | D60 |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Notes:** church_id is resolved through members/staff; super admins have none. RLS on users uses a security-definer lookup.

### mfa_factors

Administrator MFA factors (TOTP / WebAuthn passkey).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `kind` | text | ✓ | CHECK kind in ('totp','webauthn','recovery_codes') |  |  |  |
| `secret_enc` | bytea |  |  |  | ENC | envelope-encrypted |
| `label` | text |  |  |  |  |  |
| `last_used_at` | timestamptz |  |  |  |  |  |
| `revoked_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### auth_sessions

Refresh-token families per device (rotation, reuse detection).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `device_id` | uuid | ✓ | FK→devices |  |  |  |
| `refresh_hash` | bytea | ✓ | UQ |  |  |  |
| `family_id` | uuid | ✓ |  |  |  |  |
| `expires_at` | timestamptz | ✓ |  |  |  |  |
| `offline_until` | timestamptz | ✓ |  |  |  | offline session expiry (D78: 7 days) |
| `revoked_at` | timestamptz |  |  |  |  |  |
| `revoke_reason` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(user_id, revoked_at)`  

### devices

Bound devices: public key for operation signatures, push token, platform.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `platform` | text | ✓ | CHECK platform in ('android','ios') |  |  |  |
| `model` | text |  |  |  |  |  |
| `app_version` | text |  |  |  |  |  |
| `public_key` | bytea | ✓ |  |  |  | Ed25519, generated in Keystore/Keychain |
| `push_token_enc` | bytea |  |  |  | ENC |  |
| `push_permission` | text |  | CHECK push_permission in ('default','granted','denied') |  |  |  |
| `registered_at` | timestamptz | ✓ |  |  |  |  |
| `last_seen_at` | timestamptz |  |  |  |  |  |
| `revoked_at` | timestamptz |  |  |  |  | revoked device wipes on next contact |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(user_id, revoked_at)`  
**Notes:** Max devices per user from settings (security).

### invites

Single-use activation / reset links (D24–D28). Only the hash of the token is stored.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `purpose` | text | ✓ | CHECK purpose in ('activation','reset') |  |  |  |
| `token_hash` | bytea | ✓ | UQ |  |  |  |
| `expires_at` | timestamptz | ✓ |  |  |  |  |
| `used_at` | timestamptz |  |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('created','sent','failed','activated','expired','revoked') |  |  |  |
| `recipient` | text |  | CHECK recipient in ('member','guardian','staff') |  |  |  |
| `attempts` | smallint | ✓ |  | 0 |  |  |
| `last_error` | text |  |  |  |  |  |
| `template_id` | uuid |  | FK→message_templates |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(user_id, purpose, status)`  

### recovery_requests

Servant requests a reset for a member; admins issue it (D28, D45).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `account_user_id` | uuid | ✓ | FK→users |  |  |  |
| `note` | text | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('requested','issued','rejected') |  |  |  |
| `decided_by` | uuid |  | FK→users |  |  |  |
| `decided_at` | timestamptz |  |  |  |  |  |
| `invite_id` | uuid |  | FK→invites |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### privileged_access_grants

D67: temporary read access of a Super Admin to sensitive church data, opened by another Super Admin with a reason; expires end of day.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `grantee_user_id` | uuid | ✓ | FK→users |  |  |  |
| `granted_by` | uuid | ✓ | FK→users |  |  |  |
| `scope` | text | ✓ |  |  |  |  |
| `reason` | text | ✓ |  |  |  |  |
| `expires_at` | timestamptz | ✓ |  |  |  |  |
| `revoked_at` | timestamptz |  |  |  |  |  |
| `revoked_by` | uuid |  | FK→users |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Notes:** Four-eyes: grantee ≠ granted_by (CHK).

### account_closures

Account deletion / closure requests with settlement (D30, D53, D58).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `reason` | text | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('requested','approved','rejected','settling','closed') |  |  |  |
| `reviewer_staff_id` | uuid |  | FK→staff |  |  |  |
| `access_closed_at` | timestamptz |  |  |  |  |  |
| `settlement` | text |  | CHECK settlement in ('retain','keep_balance','refund_cash','pending_owner') |  |  |  |
| `settlement_note` | text |  |  |  |  |  |
| `snapshot` | jsonb |  |  |  |  | balances and obligations at decision |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## People

### members

Member (مخدوم) profile — mostly minors. Minimal data, guardian contact, consent flags.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `user_id` | uuid |  | UQ FK→users |  |  |  |
| `class_id` | uuid | ✓ | FK→classes |  |  |  |
| `full_name` | text | ✓ |  |  | PII MINOR |  |
| `gender` | char(1) | ✓ | CHECK gender in ('m','f') |  |  |  |
| `birth_year` | smallint |  |  |  | PII MINOR |  |
| `phone_enc` | bytea |  |  |  | ENC PII |  |
| `guardian_name` | text |  |  |  | PII |  |
| `guardian_phone_enc` | bytea |  |  |  | ENC PII |  |
| `photo_file_id` | uuid |  | FK→files |  |  |  |
| `photo_consent` | boolean | ✓ |  | false |  |  |
| `share_followups` | boolean | ✓ |  | false |  |  |
| `legacy_code` | text |  |  |  |  | id in the existing church database (import) |
| `graduated_at` | date |  |  |  |  |  |
| `archived_at` | timestamptz |  |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('active','suspended','archived','closed') | 'active' |  |  |
| `avatar_hue` | smallint |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(church_id, legacy_code)`  
**Indexes:** `(church_id, class_id, status)`; `(church_id, lower(full_name) gin_trgm (search))`  

### staff

Staff profile (servant, assessment servant, admins).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `user_id` | uuid | ✓ | UQ FK→users |  |  |  |
| `full_name` | text | ✓ |  |  | PII |  |
| `base_role` | text | ✓ | CHECK base_role in ('servant','score','admin','super') |  |  |  |
| `is_general` | boolean | ✓ |  | false |  | أمين عام |
| `finance_delegate` | boolean | ✓ |  | false |  |  |
| `phone_enc` | bytea |  |  |  | ENC PII |  |
| `email` | citext |  |  |  | PII |  |
| `photo_file_id` | uuid |  | FK→files |  |  |  |
| `since` | date |  |  |  |  |  |
| `until` | date |  |  |  |  |  |
| `avatar_hue` | smallint |  |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('active','suspended','archived') | 'active' |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, base_role, status)`  
**Notes:** Super admins: church_id NULL (platform staff, separate table rows allowed only with base_role=super).

### staff_assignments

Primary / additional / temporary class assignments with history.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `staff_id` | uuid | ✓ | FK→staff |  |  |  |
| `class_id` | uuid | ✓ | FK→classes |  |  |  |
| `kind` | text | ✓ | CHECK kind in ('primary','additional','temporary') |  |  |  |
| `from_date` | date | ✓ |  |  |  |  |
| `to_date` | date |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, class_id, to_date)`; `(staff_id, to_date)`  
**Notes:** Partial unique: one open primary per staff.

### addresses

Structured address of a member or staff (D17). Coordinates optional; never shown on a map of homes.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `owner_type` | text | ✓ | CHECK owner_type in ('member','staff') |  |  |  |
| `owner_id` | uuid | ✓ |  |  |  |  |
| `governorate` | text | ✓ |  |  |  |  |
| `city` | text | ✓ |  |  |  |  |
| `district` | text | ✓ |  |  |  |  |
| `street_enc` | bytea |  |  |  | ENC PII |  |
| `building_enc` | bytea |  |  |  | ENC PII |  |
| `landmark` | text |  |  |  |  |  |
| `lat_enc` | bytea |  |  |  | ENC |  |
| `lng_enc` | bytea |  |  |  | ENC |  |
| `updated_by` | uuid |  | FK→users |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(owner_type, owner_id)`  

### org_history

Transfers, promotions, graduation, archive/restore, admin changes (scheduled or done).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `person_type` | text | ✓ | CHECK person_type in ('member','staff') |  |  |  |
| `person_id` | uuid | ✓ |  |  |  |  |
| `kind` | text | ✓ |  |  |  |  |
| `from_class_id` | uuid |  | FK→classes |  |  |  |
| `to_class_id` | uuid |  | FK→classes |  |  |  |
| `from_family_id` | uuid |  | FK→families |  |  |  |
| `to_family_id` | uuid |  | FK→families |  |  |  |
| `effective_date` | date | ✓ |  |  |  |  |
| `reason` | text | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('done','scheduled','cancelled') |  |  |  |
| `payload` | jsonb |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, person_id, effective_date)`  

### registration_requests

New member registration with approval (D4).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `family_id` | uuid | ✓ | FK→families |  |  |  |
| `status` | text | ✓ | CHECK status in ('draft','pending','correction','approved','rejected','activated') |  |  |  |
| `data` | jsonb | ✓ |  |  | PII MINOR |  |
| `history` | jsonb | ✓ |  | '[]' |  |  |
| `member_id` | uuid |  | FK→members |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### member_exceptions

Attendance / token exemptions, versioned, with approval.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `version` | int | ✓ |  |  |  |  |
| `attendance_exempt` | boolean | ✓ |  |  |  |  |
| `tokens_exempt` | boolean | ✓ |  |  |  |  |
| `full_cash` | boolean | ✓ |  |  |  |  |
| `reason_id` | uuid | ✓ | FK→exception_reasons |  |  |  |
| `note` | text |  |  |  | PII |  |
| `duration` | text | ✓ | CHECK duration in ('manual','year','range','event') |  |  |  |
| `from_date` | date | ✓ |  |  |  |  |
| `to_date` | date |  |  |  |  |  |
| `event_id` | uuid |  | FK→events |  |  |  |
| `status` | text | ✓ | CHECK status in ('pending','active','revoked','rejected','expired') |  |  |  |
| `approved_by` | uuid |  | FK→users |  |  |  |
| `revoked_by` | uuid |  | FK→users |  |  |  |
| `revoked_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(member_id, version)`  

### exception_reasons

Reason catalogue (sensitive reasons hidden from servants).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `label` | text | ✓ |  |  |  |  |
| `sensitive` | boolean | ✓ |  |  |  |  |
| `active` | boolean | ✓ |  | true |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Authorization

### permissions

Catalogue of the 110 permissions (code, Arabic meaning, protected flag).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `code` | text | ✓ | UQ |  |  |  |
| `label_ar` | text | ✓ |  |  |  |  |
| `category` | text | ✓ |  |  |  |  |
| `protected` | boolean | ✓ |  | false |  |  |


### role_templates

Base roles and their permission sets (member, servant, score, admin, super).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `code` | text | ✓ | UQ |  |  |  |
| `label_ar` | text | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### role_template_permissions

Permission per base role (locked = defines the role).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `role_template_id` | uuid | ✓ | FK→role_templates |  |  |  |
| `permission_id` | uuid | ✓ | FK→permissions |  |  |  |
| `locked` | boolean | ✓ |  | false |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(role_template_id, permission_id)`  

### custom_roles

Church-defined roles and responsibility bundles (versioned).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `label` | text | ✓ |  |  |  |  |
| `description` | text |  |  |  |  |  |
| `kind` | text | ✓ | CHECK kind in ('role','responsibility') |  |  |  |
| `base_role` | text |  |  |  |  |  |
| `active` | boolean | ✓ |  | true |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### custom_role_permissions

Permissions inside a custom role / responsibility.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `custom_role_id` | uuid | ✓ | FK→custom_roles |  |  |  |
| `permission_id` | uuid | ✓ | FK→permissions |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(custom_role_id, permission_id)`  

### role_assignments

Custom role / responsibility given to a user, optionally scoped and time-limited.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `custom_role_id` | uuid | ✓ | FK→custom_roles |  |  |  |
| `scope_type` | text |  | CHECK scope_type in ('church','service','family','class') |  |  |  |
| `scope_id` | uuid |  |  |  |  |  |
| `until` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### permission_overrides

Individual allow / deny with scope, expiry and reason (D1–D3, D44).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `permission_id` | uuid | ✓ | FK→permissions |  |  |  |
| `mode` | text | ✓ | CHECK mode in ('allow','deny') |  |  |  |
| `scope_type` | text |  | CHECK scope_type in ('church','service','family','class') |  |  |  |
| `scope_id` | uuid |  |  |  |  |  |
| `until` | timestamptz |  |  |  |  |  |
| `reason` | text | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, user_id)`  

### permission_snapshots

Signed snapshot of effective permissions per user (offline authorization).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `version` | bigint | ✓ |  |  |  |  |
| `hash` | bytea | ✓ |  |  |  |  |
| `payload` | jsonb | ✓ |  |  |  |  |
| `signed_by_key` | text | ✓ |  |  |  |  |
| `expires_at` | timestamptz | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(user_id, version)`  

## Attendance

### attendance_sessions

A meeting / vespers / liturgy / event session with its time window.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `type` | text | ✓ | CHECK type in ('vespers','meeting','liturgy','event') |  |  |  |
| `class_id` | uuid | ✓ | FK→classes |  |  |  |
| `group_id` | uuid |  |  |  |  | same occasion across classes |
| `title` | text | ✓ |  |  |  |  |
| `session_date` | date | ✓ |  |  |  |  |
| `starts_at` | timestamptz | ✓ |  |  |  |  |
| `ends_at` | timestamptz | ✓ |  |  |  |  |
| `opens_at` | timestamptz |  |  |  |  |  |
| `closes_at` | timestamptz |  |  |  |  |  |
| `token_rule_id` | uuid |  | FK→token_rules |  |  |  |
| `status` | text | ✓ | CHECK status in ('scheduled','open','closed') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, class_id, session_date)`  

### attendance

One attendance per member per session (server-authoritative).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `session_id` | uuid | ✓ | FK→attendance_sessions |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `recorded_at` | timestamptz | ✓ |  |  |  | device time of the scan |
| `received_at` | timestamptz | ✓ |  | now() |  |  |
| `method` | text | ✓ | CHECK method in ('qr','manual','offline_qr','offline_manual') |  |  |  |
| `reason` | text |  |  |  |  |  |
| `recorded_by` | uuid | ✓ | FK→users |  |  |  |
| `device_id` | uuid |  | FK→devices |  |  |  |
| `op_id` | uuid |  |  |  |  | outbox operation |
| `status` | text | ✓ | CHECK status in ('active','cancelled') | 'active' |  |  |
| `reward_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(session_id, member_id WHERE status = 'active' (partial unique — duplicate prevention across devices))`  
**Indexes:** `(church_id, member_id, recorded_at)`  

### attendance_corrections

Cancel / time / activity / wrong-member corrections with exact reversal.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `attendance_id` | uuid | ✓ | FK→attendance |  |  |  |
| `type` | text | ✓ | CHECK type in ('cancel','time','activity','wrong') |  |  |  |
| `new_time` | timestamptz |  |  |  |  |  |
| `new_session_id` | uuid |  | FK→attendance_sessions |  |  |  |
| `reason` | text | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('pending','applied','rejected') |  |  |  |
| `decided_by` | uuid |  | FK→users |  |  |  |
| `decided_at` | timestamptz |  |  |  |  |  |
| `note` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### member_qr_keys

Per-member key version for rotating signed QR (verifiable offline).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `key_version` | int | ✓ |  |  |  |  |
| `secret_enc` | bytea | ✓ |  |  | ENC |  |
| `valid_from` | timestamptz | ✓ |  |  |  |  |
| `revoked_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(member_id, key_version)`  

### offline_review_items

Suspicious offline scans waiting for manual review (D42).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `op_id` | uuid | ✓ | UQ |  |  |  |
| `session_id` | uuid |  | FK→attendance_sessions |  |  |  |
| `member_id` | uuid |  | FK→members |  |  |  |
| `reason` | text | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('pending','accepted','rejected') |  |  |  |
| `decided_by` | uuid |  | FK→users |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Tokens & finance

### token_rules

Rule identity per activity and scope.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `activity_key` | text | ✓ |  |  |  |  |
| `name` | text | ✓ |  |  |  |  |
| `scope_type` | text | ✓ | CHECK scope_type in ('church','family','class') |  |  |  |
| `scope_ids` | uuid[] | ✓ |  |  |  |  |
| `requires_approval` | boolean | ✓ |  | false |  |  |
| `disabled` | boolean | ✓ |  | false |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### token_rule_versions

Versioned amount, method, limits, dates (D7, D38: no overlapping active versions at the same level).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `token_rule_id` | uuid | ✓ | FK→token_rules |  |  |  |
| `version` | int | ✓ |  |  |  |  |
| `amount` | int | ✓ | CHECK amount >= 0 |  |  |  |
| `method` | text | ✓ | CHECK method in ('fixed','time') |  |  |  |
| `conditions` | jsonb |  |  |  |  |  |
| `valid_from` | date | ✓ |  |  |  |  |
| `valid_to` | date |  |  |  |  |  |
| `limits` | jsonb | ✓ |  | '{}' |  | per day/week/month/quarter/year counts |
| `max_amount` | jsonb | ✓ |  | '{}' |  |  |
| `status` | text | ✓ | CHECK status in ('draft','active','inactive') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(token_rule_id, version)`  
**Notes:** Exclusion constraint on (scope, activity, daterange) for active versions.

### ledger_entries

Append-only token ledger. Balances are derived; entries are never updated or deleted (reversal = new entry).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `kind` | text | ✓ | CHECK kind in ('earn','spend','hold','release','reversal','refund','opening','adjust') |  |  |  |
| `item` | text | ✓ |  |  |  | activity key or booking/withdraw item |
| `amount` | int | ✓ |  |  |  | tokens (1 token = 1 EGP in booking arithmetic) |
| `source_type` | text | ✓ |  |  |  |  |
| `source_id` | uuid | ✓ |  |  |  |  |
| `rule_version_id` | uuid |  | FK→token_rule_versions |  |  |  |
| `reverses_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `label` | text |  |  |  |  |  |
| `note` | text |  |  |  |  |  |
| `idempotency_key` | text | ✓ |  |  |  |  |
| `recorded_by` | uuid | ✓ | FK→users |  |  |  |
| `op_id` | uuid |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |

**Unique:** `(church_id, idempotency_key)`; `(church_id, source_type, source_id, member_id, item WHERE kind = 'earn' (one reward per source — D39))`  
**Indexes:** `(church_id, member_id, created_at)`  

### wallet_balances

Server-maintained balance projection (confirmed). Rebuildable from ledger_entries.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | UQ FK→members |  |  |  |
| `earned` | int | ✓ |  |  |  |  |
| `spent` | int | ✓ |  |  |  |  |
| `reserved` | int | ✓ |  |  |  |  |
| `available` | int | ✓ | CHECK available >= 0 |  |  |  |
| `year_earned` | int | ✓ |  |  |  |  |
| `last_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Notes:** Updated in the same transaction as ledger inserts.

### evaluation_awards

Assessment-servant awards (initiative, encouragement, retreat …).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `activity_key` | text | ✓ |  |  |  |  |
| `amount` | int | ✓ |  |  |  |  |
| `ledger_entry_id` | uuid | ✓ | FK→ledger_entries |  |  |  |
| `note` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### withdrawals

Quarterly cash-out requests; never executed offline (D77).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `amount` | int | ✓ | CHECK amount > 0 |  |  |  |
| `status` | text | ✓ | CHECK status in ('pending','approved','rejected','cancelled') |  |  |  |
| `hold_entry_id` | uuid | ✓ | FK→ledger_entries |  |  |  |
| `decided_by` | uuid |  | FK→users |  |  |  |
| `decided_at` | timestamptz |  |  |  |  |  |
| `reason` | text |  |  |  |  |  |
| `op_id` | uuid |  | UQ |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(member_id WHERE status = 'pending')`  

### reconciliation_items

Corrections that could not be fully reversed (D40).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `attendance_id` | uuid |  | FK→attendance |  |  |  |
| `ledger_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `amount` | int | ✓ |  |  |  |  |
| `applied` | int | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('open','resolved','waived') |  |  |  |
| `why` | text | ✓ |  |  |  |  |
| `resolution` | text |  |  |  |  |  |
| `resolved_by` | uuid |  | FK→users |  |  |  |
| `resolved_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### budgets

Annual token budget per church with warning thresholds.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `year` | smallint | ✓ |  |  |  |  |
| `expected` | int | ✓ |  |  |  |  |
| `ceiling` | int | ✓ |  |  |  |  |
| `warn1_pct` | smallint | ✓ |  |  |  |  |
| `warn2_pct` | smallint | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(church_id, year)`  

## Events & bookings

### events

Trips, summer events, conferences, seasons.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `type` | text | ✓ | CHECK type in ('trip','summer','conference','season') |  |  |  |
| `family_id` | uuid |  | FK→families |  |  |  |
| `title` | text | ✓ |  |  |  |  |
| `description` | text |  |  |  |  |  |
| `place` | text |  |  |  |  |  |
| `location_id` | uuid |  | FK→locations |  |  |  |
| `starts_on` | date | ✓ |  |  |  |  |
| `ends_on` | date |  |  |  |  |  |
| `price_egp` | numeric(10,2) | ✓ |  |  |  |  |
| `capacity` | int | ✓ |  |  |  |  |
| `opens_at` | timestamptz |  |  |  |  |  |
| `deadline` | timestamptz | ✓ |  |  |  |  |
| `min_token_pct` | smallint | ✓ |  |  |  |  |
| `pay_days` | smallint | ✓ |  |  |  |  |
| `priority` | text | ✓ | CHECK priority in ('first','attendance','balance') |  |  |  |
| `attendance_condition` | jsonb | ✓ |  |  |  |  |
| `quota` | jsonb | ✓ |  |  |  |  |
| `attend_tokens` | int | ✓ |  | 0 |  |  |
| `needs_approval` | boolean | ✓ |  |  |  |  |
| `methods` | jsonb | ✓ |  |  |  | cash / instapay |
| `cover_file_id` | uuid |  | FK→files |  |  |  |
| `status` | text | ✓ | CHECK status in ('draft','soon','open','closed') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, status, starts_on)`  

### event_refund_steps

Refund schedule.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `event_id` | uuid | ✓ | FK→events |  |  |  |
| `days_before` | smallint | ✓ |  |  |  |  |
| `refund_pct` | smallint | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(event_id, days_before)`  

### event_collectors

Designated payment collectors per class with backup.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `event_id` | uuid | ✓ | FK→events |  |  |  |
| `class_id` | uuid | ✓ | FK→classes |  |  |  |
| `primary_staff_id` | uuid | ✓ | FK→staff |  |  |  |
| `backup_staff_id` | uuid |  | FK→staff |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(event_id, class_id)`  

### bookings

Booking of a member for an event.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `event_id` | uuid | ✓ | FK→events |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `tokens` | int | ✓ |  |  |  |  |
| `cash_due_egp` | numeric(10,2) | ✓ |  |  |  |  |
| `cash_paid_egp` | numeric(10,2) | ✓ |  | 0 |  |  |
| `status` | text | ✓ |  |  |  |  |
| `approval` | text | ✓ | CHECK approval in ('pending','approved','rejected') |  |  |  |
| `approved_by` | uuid |  | FK→users |  |  |  |
| `hold_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `deadline` | timestamptz |  |  |  |  |  |
| `decision` | jsonb |  |  |  |  | exception snapshot |
| `booked_by` | uuid |  | FK→users |  |  |  |
| `op_id` | uuid |  | UQ |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(event_id, member_id WHERE status NOT IN ('cancelled','refunded'))`  
**Indexes:** `(church_id, event_id, status)`  

### booking_history

Booking state transitions.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `booking_id` | uuid | ✓ | FK→bookings |  |  |  |
| `status` | text | ✓ |  |  |  |  |
| `note` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |


### payments

Cash / InstaPay evidence per booking.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `booking_id` | uuid | ✓ | FK→bookings |  |  |  |
| `amount_egp` | numeric(10,2) | ✓ |  |  |  |  |
| `method` | text | ✓ | CHECK method in ('cash','instapay') |  |  |  |
| `reference` | text |  |  |  |  |  |
| `evidence_file_id` | uuid |  | FK→files |  |  |  |
| `status` | text | ✓ | CHECK status in ('submitted','verified','rejected') |  |  |  |
| `decided_by` | uuid |  | FK→users |  |  |  |
| `decided_at` | timestamptz |  |  |  |  |  |
| `reason` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Pastoral care

### followups

Follow-up notes (افتقاد) with edit history and review.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `class_id` | uuid |  | FK→classes |  |  |  |
| `channel` | text | ✓ | CHECK channel in ('call','visit','message','church') |  |  |  |
| `note` | text | ✓ |  |  | PII MINOR |  |
| `occurred_at` | timestamptz | ✓ |  |  |  |  |
| `op_id` | uuid |  | UQ |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, member_id, occurred_at)`  

### followup_edits

Edit history of follow-up notes.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `followup_id` | uuid | ✓ | FK→followups |  |  |  |
| `old_note` | text | ✓ |  |  | PII |  |
| `why` | text | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |


### followup_reviews

Admin review of follow-ups.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `followup_id` | uuid | ✓ | FK→followups |  |  |  |
| `outcome` | text | ✓ | CHECK outcome in ('ok','visit','escalate') |  |  |  |
| `note` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### absence_alerts

One alert per absence streak (D41).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `level` | text | ✓ |  |  |  |  |
| `streak_weeks` | smallint | ✓ |  |  |  |  |
| `resolved_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(member_id, level WHERE resolved_at IS NULL)`  

### pastoral_visits

Scheduled pastoral visits with outcome.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `visit_date` | date | ✓ |  |  |  |  |
| `purpose` | text | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('scheduled','done','cancelled') |  |  |  |
| `outcome` | text |  |  |  | PII |  |
| `next_followup` | date |  |  |  |  |  |
| `cancel_reason` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### reading_plans

Bible reading plans.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `title` | text | ✓ |  |  |  |  |
| `description` | text |  |  |  |  |  |
| `period` | text | ✓ | CHECK period in ('daily','weekly','monthly') |  |  |  |
| `scope` | jsonb | ✓ |  |  |  | families/classes |
| `from_date` | date | ✓ |  |  |  |  |
| `to_date` | date | ✓ |  |  |  |  |
| `reminders` | jsonb | ✓ |  |  |  |  |
| `reward` | boolean | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('draft','active','archived') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### reading_plan_items

Plan readings with optional question.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `plan_id` | uuid | ✓ | FK→reading_plans |  |  |  |
| `item_date` | date | ✓ |  |  |  |  |
| `reference` | text | ✓ |  |  |  |  |
| `note` | text |  |  |  |  |  |
| `question` | jsonb |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### reading_progress

Member progress per item.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `plan_id` | uuid | ✓ | FK→reading_plans |  |  |  |
| `item_id` | uuid | ✓ | FK→reading_plan_items |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `answer` | jsonb |  |  |  |  |  |
| `correct` | boolean |  |  |  |  |  |
| `ledger_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `op_id` | uuid |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(item_id, member_id)`  

### practice_entries

Smart Practice history — private, never rewarded or ranked (D35, D63).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `question_id` | uuid | ✓ | FK→questions |  |  |  |
| `session_key` | text | ✓ |  |  |  |  |
| `topic` | text |  |  |  |  |  |
| `correct` | boolean | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |


### content_items

Readings, announcements and content shown to members.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `kind` | text | ✓ | CHECK kind in ('reading','competition','announcement') |  |  |  |
| `title` | text | ✓ |  |  |  |  |
| `body` | text | ✓ |  |  |  |  |
| `reference` | text |  |  |  |  |  |
| `show_on` | date |  |  |  |  |  |
| `image_file_id` | uuid |  | FK→files |  |  |  |
| `active` | boolean | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Competitions

### bible_sources

Bible text sources; approval and usage rights required before publishing verse questions (D47, D56, D62).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `name` | text | ✓ |  |  |  |  |
| `approved` | boolean | ✓ |  | false |  |  |
| `rights_confirmed` | boolean | ✓ |  | false |  |  |
| `note` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### questions

Question bank (current version pointer).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `type` | text | ✓ | CHECK type in ('single','multi','tf','order','match','short','poll','verse','audio','image') |  |  |  |
| `category` | text |  |  |  |  |  |
| `book` | text |  |  |  |  |  |
| `chapter` | text |  |  |  |  |  |
| `difficulty` | smallint |  |  |  |  |  |
| `tags` | text[] |  |  |  |  |  |
| `in_bank` | boolean | ✓ |  |  |  |  |
| `archived` | boolean | ✓ |  | false |  |  |
| `current_version` | int | ✓ |  |  |  |  |
| `ai_draft` | boolean | ✓ |  | false |  |  |
| `review_state` | text | ✓ | CHECK review_state in ('draft','reviewed','approved') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### question_versions

Immutable question versions; options and answer key stored server-side only.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `question_id` | uuid | ✓ | FK→questions |  |  |  |
| `version` | int | ✓ |  |  |  |  |
| `text` | text | ✓ |  |  |  |  |
| `options` | jsonb | ✓ |  |  |  |  |
| `answer_key_enc` | bytea | ✓ |  |  | ENC | never sent to participant devices before close |
| `explanation` | text |  |  |  |  |  |
| `score` | smallint | ✓ |  |  |  |  |
| `verse` | jsonb |  |  |  |  |  |
| `media_file_id` | uuid |  | FK→files |  |  |  |
| `reason` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(question_id, version)`  

### competitions

Daily / scheduled individual competitions.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `title` | text | ✓ |  |  |  |  |
| `description` | text |  |  |  |  |  |
| `scope` | jsonb | ✓ |  |  |  |  |
| `competition_date` | date | ✓ |  |  |  |  |
| `opens_at` | timestamptz | ✓ |  |  |  |  |
| `closes_at` | timestamptz | ✓ |  |  |  |  |
| `attempts_allowed` | smallint | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('draft','review','scheduled','cancelled','archived') |  |  |  |
| `results_published_at` | timestamptz |  |  |  |  |  |
| `owner_staff_id` | uuid |  | FK→staff |  |  |  |
| `offline_allowed` | boolean | ✓ |  | true |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### competition_questions

Frozen question versions in a competition.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `competition_id` | uuid | ✓ | FK→competitions |  |  |  |
| `question_version_id` | uuid | ✓ | FK→question_versions |  |  |  |
| `position` | smallint | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(competition_id, position)`  

### attempts

Member attempts; offline answers arrive as operations and are graded by the server.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `competition_id` | uuid | ✓ | FK→competitions |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `attempt_no` | smallint | ✓ |  |  |  |  |
| `started_at` | timestamptz | ✓ |  |  |  |  |
| `submitted_at` | timestamptz |  |  |  |  |  |
| `submit_mode` | text |  | CHECK submit_mode in ('manual','auto','offline') |  |  |  |
| `score` | numeric(6,2) |  |  |  |  |  |
| `max_score` | numeric(6,2) |  |  |  |  |  |
| `correct` | smallint |  |  |  |  |  |
| `graded_version` | int |  |  |  |  |  |
| `reward_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `op_id` | uuid |  | UQ |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(competition_id, member_id, attempt_no)`  

### attempt_answers

Answers per question.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `attempt_id` | uuid | ✓ | FK→attempts |  |  |  |
| `question_version_id` | uuid | ✓ | FK→question_versions |  |  |  |
| `answer` | jsonb | ✓ |  |  |  |  |
| `answered_at` | timestamptz | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(attempt_id, question_version_id)`  

### live_competitions

TOKEN Live definition and run state (server-authoritative).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `title` | text | ✓ |  |  |  |  |
| `description` | text |  |  |  |  |  |
| `scope` | jsonb | ✓ |  |  |  |  |
| `starts_at` | timestamptz | ✓ |  |  |  |  |
| `wait_minutes` | smallint | ✓ |  |  |  |  |
| `late_join` | boolean | ✓ |  |  |  |  |
| `time_per_question` | smallint | ✓ |  |  |  |  |
| `reveal_seconds` | smallint | ✓ |  |  |  |  |
| `mode` | text | ✓ | CHECK mode in ('auto','host') |  |  |  |
| `run_mode` | text | ✓ | CHECK run_mode in ('online','lan','offline') |  |  |  |
| `scoring` | text | ✓ | CHECK scoring in ('accuracy_speed','accuracy','points') |  |  |  |
| `reward` | jsonb | ✓ |  |  |  |  |
| `celebrate` | boolean | ✓ |  |  |  |  |
| `sound` | boolean | ✓ |  |  |  |  |
| `status` | text | ✓ |  |  |  |  |
| `run_state` | jsonb |  |  |  |  | t0, pauses, skips (server clock) |
| `published_at` | timestamptz |  |  |  |  |  |
| `owner_staff_id` | uuid |  | FK→staff |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### live_rooms

Active room with a 6-digit code (D73). The code is not authentication.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `live_competition_id` | uuid | ✓ | UQ FK→live_competitions |  |  |  |
| `code` | char(6) | ✓ |  |  |  |  |
| `locked` | boolean | ✓ |  | false |  |  |
| `capacity` | int |  |  |  |  |  |
| `show_names` | text | ✓ | CHECK show_names in ('first','count') | 'first' |  |  |
| `lan_host_device_id` | uuid |  | FK→devices |  |  |  |
| `closed_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(code WHERE closed_at IS NULL (unique among active rooms))`  

### live_participants

Joins, readiness, removal (D75).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `live_competition_id` | uuid | ✓ | FK→live_competitions |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `joined_at` | timestamptz | ✓ |  |  |  |  |
| `ready` | boolean | ✓ |  | false |  |  |
| `removed_reason` | text |  |  |  |  |  |
| `removed_by` | uuid |  | FK→users |  |  |  |
| `team_id` | uuid |  | FK→live_teams |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(live_competition_id, member_id)`  

### live_answers

Accepted answers (server receive time; one per member per question).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `live_competition_id` | uuid | ✓ | FK→live_competitions |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `question_index` | smallint | ✓ |  |  |  |  |
| `choice` | jsonb | ✓ |  |  |  |  |
| `response_ms` | int | ✓ |  |  |  |  |
| `received_at` | timestamptz | ✓ |  |  |  |  |
| `client_answer_id` | uuid | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |

**Unique:** `(live_competition_id, member_id, question_index)`; `(client_answer_id)`  

### live_results

Results after review; rewards via ledger at publish (D9).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `live_competition_id` | uuid | ✓ | FK→live_competitions |  |  |  |
| `member_id` | uuid | ✓ | FK→members |  |  |  |
| `correct` | smallint | ✓ |  |  |  |  |
| `answered` | smallint | ✓ |  |  |  |  |
| `total_ms` | int | ✓ |  |  |  |  |
| `points` | int | ✓ |  |  |  |  |
| `rank` | smallint |  |  |  |  |  |
| `winner` | boolean | ✓ |  |  |  |  |
| `reward_entry_id` | uuid |  | FK→ledger_entries |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(live_competition_id, member_id)`  

### live_teams

TOKEN Teams (frozen at start).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `live_competition_id` | uuid | ✓ | FK→live_competitions |  |  |  |
| `name` | text | ✓ |  |  |  |  |
| `color` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Communication

### notifications

In-app notifications (push via FCM/APNs). Lock-screen privacy (D20).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `recipient_user_id` | uuid | ✓ | FK→users |  |  |  |
| `category` | text | ✓ |  |  |  |  |
| `title` | text | ✓ |  |  |  |  |
| `body` | text | ✓ |  |  |  |  |
| `deep_link` | text |  |  |  |  |  |
| `read_at` | timestamptz |  |  |  |  |  |
| `push_status` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(recipient_user_id, read_at)`  

### notification_prefs

Per user category preferences.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `user_id` | uuid | ✓ | UQ FK→users |  |  |  |
| `categories` | jsonb | ✓ |  |  |  |  |
| `sound` | boolean | ✓ |  |  |  |  |
| `preview` | text | ✓ | CHECK preview in ('full','hidden') |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### consent_events

D64: append-only WhatsApp opt-in / opt-out per person, recipient and category.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `person_type` | text | ✓ |  |  |  |  |
| `person_id` | uuid | ✓ |  |  |  |  |
| `recipient` | text | ✓ | CHECK recipient in ('account','guardian') |  |  |  |
| `category` | text | ✓ |  |  |  |  |
| `action` | text | ✓ | CHECK action in ('opt_in','opt_out') |  |  |  |
| `evidence` | text | ✓ |  |  |  |  |
| `recorded_by` | uuid |  | FK→users |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |

**Indexes:** `(church_id, person_id, category, created_at)`  

### message_templates

Approved WhatsApp templates (D65).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `key` | text | ✓ |  |  |  |  |
| `label` | text | ✓ |  |  |  |  |
| `body` | text | ✓ |  |  |  |  |
| `meta_template_name` | text |  |  |  |  |  |
| `category` | text | ✓ | CHECK category in ('utility','authentication','marketing') |  |  |  |
| `active` | boolean | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(church_id, key)`  

### outbound_messages

WhatsApp Cloud API queue with delivery status (opening WhatsApp is never proof of delivery).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `recipient_phone_enc` | bytea | ✓ |  |  | ENC |  |
| `template_id` | uuid |  | FK→message_templates |  |  |  |
| `purpose` | text | ✓ |  |  |  |  |
| `variables_enc` | bytea |  |  |  | ENC |  |
| `status` | text | ✓ | CHECK status in ('queued','sent','delivered','read','failed') |  |  |  |
| `provider_message_id` | text |  |  |  |  |  |
| `error` | text |  |  |  |  |  |
| `consent_event_id` | uuid | ✓ | FK→consent_events |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Indexes:** `(church_id, status)`  

## Data & files

### files

Private objects in Cloudflare R2 (photos with consent, payment evidence, covers). Signed URLs only.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `bucket` | text | ✓ |  |  |  |  |
| `object_key` | text | ✓ | UQ |  |  |  |
| `mime` | text | ✓ |  |  |  |  |
| `bytes` | bigint | ✓ |  |  |  |  |
| `sha256` | bytea | ✓ |  |  |  |  |
| `classification` | text | ✓ | CHECK classification in ('public','internal','personal','minor') |  |  |  |
| `deleted_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### import_runs

Database-first imports (DATA_MIGRATION_PLAN).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `source` | text | ✓ |  |  |  |  |
| `source_snapshot_hash` | bytea |  |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('mapping','validating','ready','applied','failed','rolled_back') |  |  |  |
| `totals` | jsonb | ✓ |  |  |  |  |
| `applied_at` | timestamptz |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### import_rows

Staged source rows with validation messages.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `import_run_id` | uuid | ✓ | FK→import_runs |  |  |  |
| `source_table` | text | ✓ |  |  |  |  |
| `source_key` | text | ✓ |  |  |  |  |
| `payload` | jsonb | ✓ |  |  | PII |  |
| `status` | text | ✓ | CHECK status in ('ok','error','skipped','applied') |  |  |  |
| `messages` | jsonb |  |  |  |  |  |
| `target_id` | uuid |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(import_run_id, source_table, source_key)`  

### export_jobs

Audited exports (D19, D43, D61).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `dataset` | text | ✓ |  |  |  |  |
| `fields` | text[] | ✓ |  |  |  |  |
| `filters` | jsonb | ✓ |  |  |  |  |
| `format` | text | ✓ | CHECK format in ('csv','xlsx','pdf','json') |  |  |  |
| `row_count` | int |  |  |  |  |  |
| `file_id` | uuid |  | FK→files |  |  |  |
| `expires_at` | timestamptz | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### app_releases

Store / patch (Shorebird) / config releases and rollout (D21, D50).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `kind` | text | ✓ | CHECK kind in ('store','patch','config') |  |  |  |
| `version` | text | ✓ |  |  |  |  |
| `platform` | text | ✓ | CHECK platform in ('android','ios','both') |  |  |  |
| `min_supported` | text |  |  |  |  |  |
| `rollout_pct` | smallint | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('draft','rolling','released','rolled_back') |  |  |  |
| `notes` | text |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


## Sync & audit

### device_operations

Every operation pushed by a device (idempotency store). The stored result is returned on retries.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `op_id` | uuid | ✓ | UQ |  |  | device-generated UUIDv7 |
| `device_id` | uuid | ✓ | FK→devices |  |  |  |
| `user_id` | uuid | ✓ | FK→users |  |  |  |
| `kind` | text | ✓ |  |  |  |  |
| `payload_hash` | bytea | ✓ |  |  |  |  |
| `signature` | bytea | ✓ |  |  |  |  |
| `device_created_at` | timestamptz | ✓ |  |  |  |  |
| `result` | text | ✓ | CHECK result in ('applied','duplicate','rejected','conflict','retry') |  |  |  |
| `result_detail` | jsonb |  |  |  |  |  |
| `permission_snapshot_version` | bigint | ✓ |  |  |  |  |
| `entity_type` | text |  |  |  |  |  |
| `entity_id` | uuid |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |

**Indexes:** `(church_id, device_id, created_at)`  

### sync_checkpoints

Pull checkpoints per device and table group.

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `device_id` | uuid | ✓ | FK→devices |  |  |  |
| `table_group` | text | ✓ |  |  |  |  |
| `checkpoint` | bigint | ✓ |  |  |  |  |
| `scope_hash` | bytea | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |

**Unique:** `(device_id, table_group)`  

### change_feed

Monotonic change log for delta pull (insert/update/delete per scoped entity).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `seq` | bigint | ✓ | UQ |  |  | global sequence |
| `entity_type` | text | ✓ |  |  |  |  |
| `entity_id` | uuid | ✓ |  |  |  |  |
| `op` | text | ✓ | CHECK op in ('upsert','delete') |  |  |  |
| `scope_keys` | text[] | ✓ |  |  |  | class/family/member keys for scoped pull |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |

**Indexes:** `(church_id, seq)`  

### sync_conflicts

Conflicts needing a human decision (CONFLICT_RESOLUTION_POLICY).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `op_id` | uuid | ✓ | FK→device_operations |  |  |  |
| `entity_type` | text | ✓ |  |  |  |  |
| `entity_id` | uuid | ✓ |  |  |  |  |
| `server_version` | int | ✓ |  |  |  |  |
| `client_payload` | jsonb | ✓ |  |  |  |  |
| `status` | text | ✓ | CHECK status in ('open','resolved') |  |  |  |
| `resolution` | text |  |  |  |  |  |
| `resolved_by` | uuid |  | FK→users |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time |
| `created_by` | uuid |  | FK→users |  |  | actor |
| `updated_at` | timestamptz | ✓ |  | now() |  |  |
| `row_version` | int | ✓ |  | 1 |  | optimistic concurrency / sync version |


### audit_log

Append-only audit with hash chain (tamper evidence).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `church_id` | uuid | ✓ | FK→churches |  |  | tenant; every query is scoped by it (RLS) |
| `actor_user_id` | uuid |  | FK→users |  |  |  |
| `action` | text | ✓ |  |  |  |  |
| `entity_type` | text |  |  |  |  |  |
| `entity_id` | uuid |  |  |  |  |  |
| `scope` | text |  |  |  |  |  |
| `before` | jsonb |  |  |  |  |  |
| `after` | jsonb |  |  |  |  |  |
| `reason` | text |  |  |  |  |  |
| `flag` | boolean | ✓ |  | false |  |  |
| `ip` | inet |  |  |  |  |  |
| `device_id` | uuid |  | FK→devices |  |  |  |
| `prev_hash` | bytea |  |  |  |  |  |
| `hash` | bytea | ✓ |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |

**Indexes:** `(church_id, created_at)`; `(church_id, entity_type, entity_id)`  

### security_events

Sign-in failures, MFA changes, privileged access, revoked devices (SIEM-ready).

| Column | Type | Req | Key / constraint | Default | Flags | Description |
|---|---|---|---|---|---|---|
| `id` | uuid | ✓ | PK |  |  | UUIDv7 generated by the server (or by the device for offline-created rows, then verified) |
| `user_id` | uuid |  | FK→users |  |  |  |
| `kind` | text | ✓ |  |  |  |  |
| `detail` | jsonb |  |  |  |  |  |
| `ip` | inet |  |  |  |  |  |
| `created_at` | timestamptz | ✓ |  | now() |  | server time; rows are never updated or deleted |


## Retention summary (see SECURITY_ARCHITECTURE.md §9)

| Data | Retention | On account closure |
|---|---|---|
| ledger_entries, withdrawals, payments, bookings | 7 years (financial record) | kept, member pseudonymised (name → «مخدوم مغلق #id») |
| attendance, attempts, live_results | 3 years after graduation/closure | aggregated then pseudonymised |
| followups, pastoral_visits, addresses, guardian phones | while active + 1 year | deleted (addresses, phones) / pseudonymised (notes kept only if legal hold) |
| audit_log, security_events, consent_events | 7 years | kept (actor ids, no free-text PII) |
| device_operations, change_feed | 180 days (after successful sync) | deleted |
| files (photos) | until consent withdrawn or closure | deleted from R2 within 30 days |
| import_rows | 90 days after an import is applied | deleted |

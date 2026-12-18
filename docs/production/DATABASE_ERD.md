# TOKEN — Database ERD (production, PostgreSQL)

> Version 0.17.0 · Generated from `tools/production/schema.py` together with DATABASE_DICTIONARY.md, so the two never disagree.
> 91 tables in 12 domains. Status: **engineering proposal pending Product Owner approval** — no database has been created.

## 1. Conventions

- PostgreSQL 16+, one database, one schema `token`; Prisma models map 1:1 to these tables; anything Prisma cannot express (partial unique indexes, exclusion constraints, RLS policies, triggers, `pg_trgm` indexes) lives in explicit SQL migrations.
- Primary keys are UUIDv7 (time-ordered). Offline-created rows carry a device-generated UUIDv7 that the server validates; the server never trusts a client id for ownership.
- **Tenant isolation:** every tenant table has `church_id NOT NULL`. Row-Level Security policies use `current_setting('token.church_id')`, set per transaction by the API from the authenticated scope. Platform tables (`churches`, `users`, `devices`, `permissions`, `role_templates`, `app_releases`, `security_events`, `feature_flags`/`settings` at platform scope) are accessed only through dedicated services.
- Composite foreign keys include `church_id` for tenant tables (e.g. `(church_id, class_id) → classes(church_id, id)`), so a row can never reference another church's row even if application code is wrong.
- Standard columns on mutable tables: `created_at`, `created_by`, `updated_at`, `row_version` (optimistic concurrency + sync). Append-only tables (ledger, audit, consent, device operations, change feed, live answers, practice) have only `created_at` and are protected by a trigger that rejects UPDATE/DELETE.
- Personal data columns are flagged **PII**; child data **MINOR**; application-encrypted columns **ENC** (envelope encryption, key per church; see SECURITY_ARCHITECTURE.md §5).
- Money: tokens are integers; EGP amounts `numeric(10,2)`. Balances are never edited directly — only `ledger_entries` changes them.

## 2. Domain overview

```mermaid
flowchart LR
  subgraph Platformorganisation["Platform & organisation"]
    churches
    services
    service_admins
    families
    family_admins
    classes
    feature_flags
    settings
    locations
  end
  subgraph Identityaccounts["Identity & accounts"]
    users
    mfa_factors
    auth_sessions
    devices
    invites
    recovery_requests
    privileged_access_grants
    account_closures
  end
  subgraph People["People"]
    members
    staff
    staff_assignments
    addresses
    org_history
    registration_requests
    member_exceptions
    exception_reasons
  end
  subgraph Authorization["Authorization"]
    permissions
    role_templates
    role_template_permissions
    custom_roles
    custom_role_permissions
    role_assignments
    permission_overrides
    permission_snapshots
  end
  subgraph Attendance["Attendance"]
    attendance_sessions
    attendance
    attendance_corrections
    member_qr_keys
    offline_review_items
  end
  subgraph Tokensfinance["Tokens & finance"]
    token_rules
    token_rule_versions
    ledger_entries
    wallet_balances
    evaluation_awards
    withdrawals
    reconciliation_items
    budgets
  end
  subgraph Eventsbookings["Events & bookings"]
    events
    event_refund_steps
    event_collectors
    bookings
    booking_history
    payments
  end
  subgraph Pastoralcare["Pastoral care"]
    followups
    followup_edits
    followup_reviews
    absence_alerts
    pastoral_visits
    reading_plans
    reading_plan_items
    reading_progress
    practice_entries
    content_items
  end
  subgraph Competitions["Competitions"]
    bible_sources
    questions
    question_versions
    competitions
    competition_questions
    attempts
    attempt_answers
    live_competitions
    live_rooms
    live_participants
    live_answers
    live_results
    live_teams
  end
  subgraph Communication["Communication"]
    notifications
    notification_prefs
    consent_events
    message_templates
    outbound_messages
  end
  subgraph Datafiles["Data & files"]
    files
    import_runs
    import_rows
    export_jobs
    app_releases
  end
  subgraph Syncaudit["Sync & audit"]
    device_operations
    sync_checkpoints
    change_feed
    sync_conflicts
    audit_log
    security_events
  end
```

## 3. Platform & organisation

```mermaid
erDiagram
  churches ||--o{ classes : "church_id"
  churches ||--o{ families : "church_id"
  churches ||--o{ family_admins : "church_id"
  churches ||--o{ locations : "church_id"
  churches ||--o{ service_admins : "church_id"
  churches ||--o{ services : "church_id"
  families ||--o{ classes : "family_id"
  families ||--o{ family_admins : "family_id"
  files ||--o{ churches : "cover_file_id"
  files ||--o{ churches : "logo_file_id"
  files ||--o{ classes : "image_file_id"
  files ||--o{ families : "cover_file_id"
  files ||--o{ families : "logo_file_id"
  files ||--o{ services : "cover_file_id"
  files ||--o{ services : "logo_file_id"
  locations ||--o{ churches : "location_id"
  locations ||--o{ families : "location_id"
  services ||--o{ families : "service_id"
  services ||--o{ service_admins : "service_id"
  staff ||--o{ classes : "admin_staff_id"
  staff ||--o{ families : "coordinator_staff_id"
  staff ||--o{ family_admins : "staff_id"
  staff ||--o{ service_admins : "staff_id"
  staff ||--o{ services : "deputy_staff_id"
  churches {
    uuid id PK
    text name
    text place
    text governorate
    text area
    text phone
    citext email
    uuid logo_file_id FK
    uuid cover_file_id FK
    uuid location_id FK
    text status
    text timezone
    timestamptz created_at
  }
  services {
    uuid id PK
    uuid church_id FK
    text name
    text description
    uuid logo_file_id FK
    uuid cover_file_id FK
    text structure
    text meetings
    text status
    uuid deputy_staff_id FK
    timestamptz created_at
  }
  service_admins {
    uuid id PK
    uuid church_id FK
    uuid service_id FK
    uuid staff_id FK
    date from_date
    date to_date
    timestamptz created_at
  }
  families {
    uuid id PK
    uuid church_id FK
    uuid service_id FK
    text name
    boolean implicit
    uuid logo_file_id FK
    uuid cover_file_id FK
    uuid coordinator_staff_id FK
    uuid location_id FK
    timestamptz archived_at
    jsonb structure
    jsonb overrides
    timestamptz created_at
  }
  family_admins {
    uuid id PK
    uuid church_id FK
    uuid family_id FK
    uuid staff_id FK
    date from_date
    date to_date
    timestamptz created_at
  }
  classes {
    uuid id PK
    uuid church_id FK
    uuid family_id FK
    text name
    text short_name
    char_1_ gender
    text stage
    text academic_year
    smallint grade
    text place
    text meeting
    uuid admin_staff_id FK
    text status
    uuid image_file_id FK
    timestamptz created_at
  }
  feature_flags {
    uuid id PK
    text scope_type
    uuid scope_id
    text feature
    boolean enabled
    timestamptz created_at
  }
  settings {
    uuid id PK
    text scope_type
    uuid scope_id
    text key
    jsonb value
    timestamptz effective_from
    timestamptz created_at
  }
  locations {
    uuid id PK
    uuid church_id FK
    text label
    text line
    numeric_9_6_ lat
    numeric_9_6_ lng
    text place_id
    text maps_link
    text source
    timestamptz created_at
  }
```

- **churches** — A church = tenant. Super Admin manages; data of different churches is isolated.
- **services** — A service (خدمة) inside a church; may contain families or classes directly.
- **service_admins** — Service admins (أمين الخدمة), several per service.
- **families** — Family (أسرة) inside a service; a «direct» service has one implicit family.
- **family_admins** — Family admins (أمين أسرة).
- **classes** — Class (فصل) inside a family.
- **feature_flags** — Feature switches per church / service / family / class (attendance, qr, followup, visits, events, tokens, wallet, daily, live, practice, …).
- **settings** — Versioned settings (security, operations §100, token values, competition, exceptions) per scope.
- **locations** — Church / family / event locations (Google Maps place). No member home map.

## 4. Identity & accounts

```mermaid
erDiagram
  devices ||--o{ auth_sessions : "device_id"
  invites ||--o{ recovery_requests : "invite_id"
  members ||--o{ account_closures : "member_id"
  message_templates ||--o{ invites : "template_id"
  staff ||--o{ account_closures : "reviewer_staff_id"
  users ||--o{ auth_sessions : "created_by"
  users ||--o{ auth_sessions : "user_id"
  users ||--o{ devices : "created_by"
  users ||--o{ devices : "user_id"
  users ||--o{ invites : "created_by"
  users ||--o{ invites : "user_id"
  users ||--o{ mfa_factors : "created_by"
  users ||--o{ mfa_factors : "user_id"
  users {
    uuid id PK
    citext username UK
    text password_hash
    text kind
    text status
    boolean must_change_password
    boolean mfa_required
    timestamptz last_login_at
    smallint failed_logins
    timestamptz locked_until
    text perm_mode
    timestamptz created_at
  }
  mfa_factors {
    uuid id PK
    uuid user_id FK
    text kind
    bytea secret_enc
    text label
    timestamptz last_used_at
    timestamptz revoked_at
    timestamptz created_at
  }
  auth_sessions {
    uuid id PK
    uuid user_id FK
    uuid device_id FK
    bytea refresh_hash UK
    uuid family_id
    timestamptz expires_at
    timestamptz offline_until
    timestamptz revoked_at
    text revoke_reason
    timestamptz created_at
  }
  devices {
    uuid id PK
    uuid user_id FK
    text platform
    text model
    text app_version
    bytea public_key
    bytea push_token_enc
    text push_permission
    timestamptz registered_at
    timestamptz last_seen_at
    timestamptz revoked_at
    timestamptz created_at
  }
  invites {
    uuid id PK
    uuid church_id FK
    uuid user_id FK
    text purpose
    bytea token_hash UK
    timestamptz expires_at
    timestamptz used_at
    text status
    text recipient
    smallint attempts
    text last_error
    uuid template_id FK
    timestamptz created_at
  }
  recovery_requests {
    uuid id PK
    uuid church_id FK
    uuid account_user_id FK
    text note
    text status
    uuid decided_by FK
    timestamptz decided_at
    uuid invite_id FK
    timestamptz created_at
  }
  privileged_access_grants {
    uuid id PK
    uuid church_id FK
    uuid grantee_user_id FK
    uuid granted_by FK
    text scope
    text reason
    timestamptz expires_at
    timestamptz revoked_at
    uuid revoked_by FK
    timestamptz created_at
  }
  account_closures {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    text reason
    text status
    uuid reviewer_staff_id FK
    timestamptz access_closed_at
    text settlement
    text settlement_note
    jsonb snapshot
    timestamptz created_at
  }
```

- **users** — Sign-in identity for members and staff. Passwords never stored or shown in plaintext.
- **mfa_factors** — Administrator MFA factors (TOTP / WebAuthn passkey).
- **auth_sessions** — Refresh-token families per device (rotation, reuse detection).
- **devices** — Bound devices: public key for operation signatures, push token, platform.
- **invites** — Single-use activation / reset links (D24–D28). Only the hash of the token is stored.
- **recovery_requests** — Servant requests a reset for a member; admins issue it (D28, D45).
- **privileged_access_grants** — D67: temporary read access of a Super Admin to sensitive church data, opened by another Super Admin with a reason; expires end of day.
- **account_closures** — Account deletion / closure requests with settlement (D30, D53, D58).

## 5. People

```mermaid
erDiagram
  classes ||--o{ members : "class_id"
  classes ||--o{ org_history : "from_class_id"
  classes ||--o{ org_history : "to_class_id"
  classes ||--o{ staff_assignments : "class_id"
  events ||--o{ member_exceptions : "event_id"
  exception_reasons ||--o{ member_exceptions : "reason_id"
  families ||--o{ org_history : "from_family_id"
  families ||--o{ org_history : "to_family_id"
  families ||--o{ registration_requests : "family_id"
  files ||--o{ members : "photo_file_id"
  files ||--o{ staff : "photo_file_id"
  members ||--o{ member_exceptions : "member_id"
  members ||--o{ registration_requests : "member_id"
  staff ||--o{ staff_assignments : "staff_id"
  users ||--o{ members : "created_by"
  users ||--o{ staff : "created_by"
  users ||--o| members : "user_id"
  users ||--o| staff : "user_id"
  members {
    uuid id PK
    uuid church_id FK
    uuid user_id FK
    uuid class_id FK
    text full_name
    char_1_ gender
    smallint birth_year
    bytea phone_enc
    text guardian_name
    bytea guardian_phone_enc
    uuid photo_file_id FK
    boolean photo_consent
    boolean share_followups
    text legacy_code
    date graduated_at
    timestamptz archived_at
    text status
    smallint avatar_hue
    timestamptz created_at
  }
  staff {
    uuid id PK
    uuid church_id FK
    uuid user_id FK
    text full_name
    text base_role
    boolean is_general
    boolean finance_delegate
    bytea phone_enc
    citext email
    uuid photo_file_id FK
    date since
    date until
    smallint avatar_hue
    text status
    timestamptz created_at
  }
  staff_assignments {
    uuid id PK
    uuid church_id FK
    uuid staff_id FK
    uuid class_id FK
    text kind
    date from_date
    date to_date
    timestamptz created_at
  }
  addresses {
    uuid id PK
    uuid church_id FK
    text owner_type
    uuid owner_id
    text governorate
    text city
    text district
    bytea street_enc
    bytea building_enc
    text landmark
    bytea lat_enc
    bytea lng_enc
    uuid updated_by FK
    timestamptz created_at
  }
  org_history {
    uuid id PK
    uuid church_id FK
    text person_type
    uuid person_id
    text kind
    uuid from_class_id FK
    uuid to_class_id FK
    uuid from_family_id FK
    uuid to_family_id FK
    date effective_date
    text reason
    text status
    jsonb payload
    timestamptz created_at
  }
  registration_requests {
    uuid id PK
    uuid church_id FK
    uuid family_id FK
    text status
    jsonb data
    jsonb history
    uuid member_id FK
    timestamptz created_at
  }
  member_exceptions {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    int version
    boolean attendance_exempt
    boolean tokens_exempt
    boolean full_cash
    uuid reason_id FK
    text note
    text duration
    date from_date
    date to_date
    uuid event_id FK
    text status
    uuid approved_by FK
    uuid revoked_by FK
    timestamptz revoked_at
    timestamptz created_at
  }
  exception_reasons {
    uuid id PK
    uuid church_id FK
    text label
    boolean sensitive
    boolean active
    timestamptz created_at
  }
```

- **members** — Member (مخدوم) profile — mostly minors. Minimal data, guardian contact, consent flags.
- **staff** — Staff profile (servant, assessment servant, admins).
- **staff_assignments** — Primary / additional / temporary class assignments with history.
- **addresses** — Structured address of a member or staff (D17). Coordinates optional; never shown on a map of homes.
- **org_history** — Transfers, promotions, graduation, archive/restore, admin changes (scheduled or done).
- **registration_requests** — New member registration with approval (D4).
- **member_exceptions** — Attendance / token exemptions, versioned, with approval.
- **exception_reasons** — Reason catalogue (sensitive reasons hidden from servants).

## 6. Authorization

```mermaid
erDiagram
  custom_roles ||--o{ custom_role_permissions : "custom_role_id"
  custom_roles ||--o{ role_assignments : "custom_role_id"
  permissions ||--o{ custom_role_permissions : "permission_id"
  permissions ||--o{ permission_overrides : "permission_id"
  permissions ||--o{ role_template_permissions : "permission_id"
  role_templates ||--o{ role_template_permissions : "role_template_id"
  users ||--o{ permission_overrides : "created_by"
  users ||--o{ permission_overrides : "user_id"
  users ||--o{ permission_snapshots : "created_by"
  users ||--o{ permission_snapshots : "user_id"
  users ||--o{ role_assignments : "created_by"
  users ||--o{ role_assignments : "user_id"
  permissions {
    uuid id PK
    text code UK
    text label_ar
    text category
    boolean protected
  }
  role_templates {
    uuid id PK
    text code UK
    text label_ar
    timestamptz created_at
  }
  role_template_permissions {
    uuid id PK
    uuid role_template_id FK
    uuid permission_id FK
    boolean locked
    timestamptz created_at
  }
  custom_roles {
    uuid id PK
    uuid church_id FK
    text label
    text description
    text kind
    text base_role
    boolean active
    timestamptz created_at
  }
  custom_role_permissions {
    uuid id PK
    uuid church_id FK
    uuid custom_role_id FK
    uuid permission_id FK
    timestamptz created_at
  }
  role_assignments {
    uuid id PK
    uuid church_id FK
    uuid user_id FK
    uuid custom_role_id FK
    text scope_type
    uuid scope_id
    timestamptz until
    timestamptz created_at
  }
  permission_overrides {
    uuid id PK
    uuid church_id FK
    uuid user_id FK
    uuid permission_id FK
    text mode
    text scope_type
    uuid scope_id
    timestamptz until
    text reason
    timestamptz created_at
  }
  permission_snapshots {
    uuid id PK
    uuid church_id FK
    uuid user_id FK
    bigint version
    bytea hash
    jsonb payload
    text signed_by_key
    timestamptz expires_at
    timestamptz created_at
  }
```

- **permissions** — Catalogue of the 110 permissions (code, Arabic meaning, protected flag).
- **role_templates** — Base roles and their permission sets (member, servant, score, admin, super).
- **role_template_permissions** — Permission per base role (locked = defines the role).
- **custom_roles** — Church-defined roles and responsibility bundles (versioned).
- **custom_role_permissions** — Permissions inside a custom role / responsibility.
- **role_assignments** — Custom role / responsibility given to a user, optionally scoped and time-limited.
- **permission_overrides** — Individual allow / deny with scope, expiry and reason (D1–D3, D44).
- **permission_snapshots** — Signed snapshot of effective permissions per user (offline authorization).

## 7. Attendance

```mermaid
erDiagram
  attendance ||--o{ attendance_corrections : "attendance_id"
  attendance_sessions ||--o{ attendance : "session_id"
  attendance_sessions ||--o{ attendance_corrections : "new_session_id"
  attendance_sessions ||--o{ offline_review_items : "session_id"
  classes ||--o{ attendance_sessions : "class_id"
  devices ||--o{ attendance : "device_id"
  ledger_entries ||--o{ attendance : "reward_entry_id"
  members ||--o{ attendance : "member_id"
  members ||--o{ member_qr_keys : "member_id"
  members ||--o{ offline_review_items : "member_id"
  token_rules ||--o{ attendance_sessions : "token_rule_id"
  attendance_sessions {
    uuid id PK
    uuid church_id FK
    text type
    uuid class_id FK
    uuid group_id
    text title
    date session_date
    timestamptz starts_at
    timestamptz ends_at
    timestamptz opens_at
    timestamptz closes_at
    uuid token_rule_id FK
    text status
    timestamptz created_at
  }
  attendance {
    uuid id PK
    uuid church_id FK
    uuid session_id FK
    uuid member_id FK
    timestamptz recorded_at
    timestamptz received_at
    text method
    text reason
    uuid recorded_by FK
    uuid device_id FK
    uuid op_id
    text status
    uuid reward_entry_id FK
    timestamptz created_at
  }
  attendance_corrections {
    uuid id PK
    uuid church_id FK
    uuid attendance_id FK
    text type
    timestamptz new_time
    uuid new_session_id FK
    text reason
    text status
    uuid decided_by FK
    timestamptz decided_at
    text note
    timestamptz created_at
  }
  member_qr_keys {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    int key_version
    bytea secret_enc
    timestamptz valid_from
    timestamptz revoked_at
    timestamptz created_at
  }
  offline_review_items {
    uuid id PK
    uuid church_id FK
    uuid op_id UK
    uuid session_id FK
    uuid member_id FK
    text reason
    text status
    uuid decided_by FK
    timestamptz created_at
  }
```

- **attendance_sessions** — A meeting / vespers / liturgy / event session with its time window.
- **attendance** — One attendance per member per session (server-authoritative).
- **attendance_corrections** — Cancel / time / activity / wrong-member corrections with exact reversal.
- **member_qr_keys** — Per-member key version for rotating signed QR (verifiable offline).
- **offline_review_items** — Suspicious offline scans waiting for manual review (D42).

## 8. Tokens & finance

```mermaid
erDiagram
  attendance ||--o{ reconciliation_items : "attendance_id"
  ledger_entries ||--o{ evaluation_awards : "ledger_entry_id"
  ledger_entries ||--o{ ledger_entries : "reverses_entry_id"
  ledger_entries ||--o{ reconciliation_items : "ledger_entry_id"
  ledger_entries ||--o{ wallet_balances : "last_entry_id"
  ledger_entries ||--o{ withdrawals : "hold_entry_id"
  members ||--o{ evaluation_awards : "member_id"
  members ||--o{ ledger_entries : "member_id"
  members ||--o{ reconciliation_items : "member_id"
  members ||--o{ withdrawals : "member_id"
  members ||--o| wallet_balances : "member_id"
  token_rule_versions ||--o{ ledger_entries : "rule_version_id"
  token_rules ||--o{ token_rule_versions : "token_rule_id"
  token_rules {
    uuid id PK
    uuid church_id FK
    text activity_key
    text name
    text scope_type
    uuid__ scope_ids
    boolean requires_approval
    boolean disabled
    timestamptz created_at
  }
  token_rule_versions {
    uuid id PK
    uuid church_id FK
    uuid token_rule_id FK
    int version
    int amount
    text method
    jsonb conditions
    date valid_from
    date valid_to
    jsonb limits
    jsonb max_amount
    text status
    timestamptz created_at
  }
  ledger_entries {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    text kind
    text item
    int amount
    text source_type
    uuid source_id
    uuid rule_version_id FK
    uuid reverses_entry_id FK
    text label
    text note
    text idempotency_key
    uuid recorded_by FK
    uuid op_id
    timestamptz created_at
  }
  wallet_balances {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    int earned
    int spent
    int reserved
    int available
    int year_earned
    uuid last_entry_id FK
    timestamptz created_at
  }
  evaluation_awards {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    text activity_key
    int amount
    uuid ledger_entry_id FK
    text note
    timestamptz created_at
  }
  withdrawals {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    int amount
    text status
    uuid hold_entry_id FK
    uuid decided_by FK
    timestamptz decided_at
    text reason
    uuid op_id UK
    timestamptz created_at
  }
  reconciliation_items {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    uuid attendance_id FK
    uuid ledger_entry_id FK
    int amount
    int applied
    text status
    text why
    text resolution
    uuid resolved_by FK
    timestamptz resolved_at
    timestamptz created_at
  }
  budgets {
    uuid id PK
    uuid church_id FK
    smallint year
    int expected
    int ceiling
    smallint warn1_pct
    smallint warn2_pct
    timestamptz created_at
  }
```

- **token_rules** — Rule identity per activity and scope.
- **token_rule_versions** — Versioned amount, method, limits, dates (D7, D38: no overlapping active versions at the same level).
- **ledger_entries** — Append-only token ledger. Balances are derived; entries are never updated or deleted (reversal = new entry).
- **wallet_balances** — Server-maintained balance projection (confirmed). Rebuildable from ledger_entries.
- **evaluation_awards** — Assessment-servant awards (initiative, encouragement, retreat …).
- **withdrawals** — Quarterly cash-out requests; never executed offline (D77).
- **reconciliation_items** — Corrections that could not be fully reversed (D40).
- **budgets** — Annual token budget per church with warning thresholds.

## 9. Events & bookings

```mermaid
erDiagram
  bookings ||--o{ booking_history : "booking_id"
  bookings ||--o{ payments : "booking_id"
  classes ||--o{ event_collectors : "class_id"
  events ||--o{ bookings : "event_id"
  events ||--o{ event_collectors : "event_id"
  events ||--o{ event_refund_steps : "event_id"
  families ||--o{ events : "family_id"
  files ||--o{ events : "cover_file_id"
  files ||--o{ payments : "evidence_file_id"
  ledger_entries ||--o{ bookings : "hold_entry_id"
  locations ||--o{ events : "location_id"
  members ||--o{ bookings : "member_id"
  staff ||--o{ event_collectors : "backup_staff_id"
  staff ||--o{ event_collectors : "primary_staff_id"
  events {
    uuid id PK
    uuid church_id FK
    text type
    uuid family_id FK
    text title
    text description
    text place
    uuid location_id FK
    date starts_on
    date ends_on
    numeric_10_2_ price_egp
    int capacity
    timestamptz opens_at
    timestamptz deadline
    smallint min_token_pct
    smallint pay_days
    text priority
    jsonb attendance_condition
    jsonb quota
    int attend_tokens
    boolean needs_approval
    jsonb methods
    uuid cover_file_id FK
    text status
    timestamptz created_at
  }
  event_refund_steps {
    uuid id PK
    uuid church_id FK
    uuid event_id FK
    smallint days_before
    smallint refund_pct
    timestamptz created_at
  }
  event_collectors {
    uuid id PK
    uuid church_id FK
    uuid event_id FK
    uuid class_id FK
    uuid primary_staff_id FK
    uuid backup_staff_id FK
    timestamptz created_at
  }
  bookings {
    uuid id PK
    uuid church_id FK
    uuid event_id FK
    uuid member_id FK
    int tokens
    numeric_10_2_ cash_due_egp
    numeric_10_2_ cash_paid_egp
    text status
    text approval
    uuid approved_by FK
    uuid hold_entry_id FK
    timestamptz deadline
    jsonb decision
    uuid booked_by FK
    uuid op_id UK
    timestamptz created_at
  }
  booking_history {
    uuid id PK
    uuid church_id FK
    uuid booking_id FK
    text status
    text note
    timestamptz created_at
  }
  payments {
    uuid id PK
    uuid church_id FK
    uuid booking_id FK
    numeric_10_2_ amount_egp
    text method
    text reference
    uuid evidence_file_id FK
    text status
    uuid decided_by FK
    timestamptz decided_at
    text reason
    timestamptz created_at
  }
```

- **events** — Trips, summer events, conferences, seasons.
- **event_refund_steps** — Refund schedule.
- **event_collectors** — Designated payment collectors per class with backup.
- **bookings** — Booking of a member for an event.
- **booking_history** — Booking state transitions.
- **payments** — Cash / InstaPay evidence per booking.

## 10. Pastoral care

```mermaid
erDiagram
  classes ||--o{ followups : "class_id"
  files ||--o{ content_items : "image_file_id"
  followups ||--o{ followup_edits : "followup_id"
  followups ||--o{ followup_reviews : "followup_id"
  ledger_entries ||--o{ reading_progress : "ledger_entry_id"
  members ||--o{ absence_alerts : "member_id"
  members ||--o{ followups : "member_id"
  members ||--o{ pastoral_visits : "member_id"
  members ||--o{ practice_entries : "member_id"
  members ||--o{ reading_progress : "member_id"
  questions ||--o{ practice_entries : "question_id"
  reading_plan_items ||--o{ reading_progress : "item_id"
  reading_plans ||--o{ reading_plan_items : "plan_id"
  reading_plans ||--o{ reading_progress : "plan_id"
  followups {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    uuid class_id FK
    text channel
    text note
    timestamptz occurred_at
    uuid op_id UK
    timestamptz created_at
  }
  followup_edits {
    uuid id PK
    uuid church_id FK
    uuid followup_id FK
    text old_note
    text why
    timestamptz created_at
  }
  followup_reviews {
    uuid id PK
    uuid church_id FK
    uuid followup_id FK
    text outcome
    text note
    timestamptz created_at
  }
  absence_alerts {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    text level
    smallint streak_weeks
    timestamptz resolved_at
    timestamptz created_at
  }
  pastoral_visits {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    date visit_date
    text purpose
    text status
    text outcome
    date next_followup
    text cancel_reason
    timestamptz created_at
  }
  reading_plans {
    uuid id PK
    uuid church_id FK
    text title
    text description
    text period
    jsonb scope
    date from_date
    date to_date
    jsonb reminders
    boolean reward
    text status
    timestamptz created_at
  }
  reading_plan_items {
    uuid id PK
    uuid church_id FK
    uuid plan_id FK
    date item_date
    text reference
    text note
    jsonb question
    timestamptz created_at
  }
  reading_progress {
    uuid id PK
    uuid church_id FK
    uuid plan_id FK
    uuid item_id FK
    uuid member_id FK
    jsonb answer
    boolean correct
    uuid ledger_entry_id FK
    uuid op_id
    timestamptz created_at
  }
  practice_entries {
    uuid id PK
    uuid church_id FK
    uuid member_id FK
    uuid question_id FK
    text session_key
    text topic
    boolean correct
    timestamptz created_at
  }
  content_items {
    uuid id PK
    uuid church_id FK
    text kind
    text title
    text body
    text reference
    date show_on
    uuid image_file_id FK
    boolean active
    timestamptz created_at
  }
```

- **followups** — Follow-up notes (افتقاد) with edit history and review.
- **followup_edits** — Edit history of follow-up notes.
- **followup_reviews** — Admin review of follow-ups.
- **absence_alerts** — One alert per absence streak (D41).
- **pastoral_visits** — Scheduled pastoral visits with outcome.
- **reading_plans** — Bible reading plans.
- **reading_plan_items** — Plan readings with optional question.
- **reading_progress** — Member progress per item.
- **practice_entries** — Smart Practice history — private, never rewarded or ranked (D35, D63).
- **content_items** — Readings, announcements and content shown to members.

## 11. Competitions

```mermaid
erDiagram
  attempts ||--o{ attempt_answers : "attempt_id"
  competitions ||--o{ attempts : "competition_id"
  competitions ||--o{ competition_questions : "competition_id"
  devices ||--o{ live_rooms : "lan_host_device_id"
  files ||--o{ question_versions : "media_file_id"
  ledger_entries ||--o{ attempts : "reward_entry_id"
  ledger_entries ||--o{ live_results : "reward_entry_id"
  live_competitions ||--o{ live_answers : "live_competition_id"
  live_competitions ||--o{ live_participants : "live_competition_id"
  live_competitions ||--o{ live_results : "live_competition_id"
  live_competitions ||--o{ live_teams : "live_competition_id"
  live_competitions ||--o| live_rooms : "live_competition_id"
  live_teams ||--o{ live_participants : "team_id"
  members ||--o{ attempts : "member_id"
  members ||--o{ live_answers : "member_id"
  members ||--o{ live_participants : "member_id"
  members ||--o{ live_results : "member_id"
  question_versions ||--o{ attempt_answers : "question_version_id"
  question_versions ||--o{ competition_questions : "question_version_id"
  questions ||--o{ question_versions : "question_id"
  staff ||--o{ competitions : "owner_staff_id"
  staff ||--o{ live_competitions : "owner_staff_id"
  bible_sources {
    uuid id PK
    uuid church_id FK
    text name
    boolean approved
    boolean rights_confirmed
    text note
    timestamptz created_at
  }
  questions {
    uuid id PK
    uuid church_id FK
    text type
    text category
    text book
    text chapter
    smallint difficulty
    text__ tags
    boolean in_bank
    boolean archived
    int current_version
    boolean ai_draft
    text review_state
    timestamptz created_at
  }
  question_versions {
    uuid id PK
    uuid church_id FK
    uuid question_id FK
    int version
    text text
    jsonb options
    bytea answer_key_enc
    text explanation
    smallint score
    jsonb verse
    uuid media_file_id FK
    text reason
    timestamptz created_at
  }
  competitions {
    uuid id PK
    uuid church_id FK
    text title
    text description
    jsonb scope
    date competition_date
    timestamptz opens_at
    timestamptz closes_at
    smallint attempts_allowed
    text status
    timestamptz results_published_at
    uuid owner_staff_id FK
    boolean offline_allowed
    timestamptz created_at
  }
  competition_questions {
    uuid id PK
    uuid church_id FK
    uuid competition_id FK
    uuid question_version_id FK
    smallint position
    timestamptz created_at
  }
  attempts {
    uuid id PK
    uuid church_id FK
    uuid competition_id FK
    uuid member_id FK
    smallint attempt_no
    timestamptz started_at
    timestamptz submitted_at
    text submit_mode
    numeric_6_2_ score
    numeric_6_2_ max_score
    smallint correct
    int graded_version
    uuid reward_entry_id FK
    uuid op_id UK
    timestamptz created_at
  }
  attempt_answers {
    uuid id PK
    uuid church_id FK
    uuid attempt_id FK
    uuid question_version_id FK
    jsonb answer
    timestamptz answered_at
    timestamptz created_at
  }
  live_competitions {
    uuid id PK
    uuid church_id FK
    text title
    text description
    jsonb scope
    timestamptz starts_at
    smallint wait_minutes
    boolean late_join
    smallint time_per_question
    smallint reveal_seconds
    text mode
    text run_mode
    text scoring
    jsonb reward
    boolean celebrate
    boolean sound
    text status
    jsonb run_state
    timestamptz published_at
    uuid owner_staff_id FK
    timestamptz created_at
  }
  live_rooms {
    uuid id PK
    uuid church_id FK
    uuid live_competition_id FK
    char_6_ code
    boolean locked
    int capacity
    text show_names
    uuid lan_host_device_id FK
    timestamptz closed_at
    timestamptz created_at
  }
  live_participants {
    uuid id PK
    uuid church_id FK
    uuid live_competition_id FK
    uuid member_id FK
    timestamptz joined_at
    boolean ready
    text removed_reason
    uuid removed_by FK
    uuid team_id FK
    timestamptz created_at
  }
  live_answers {
    uuid id PK
    uuid church_id FK
    uuid live_competition_id FK
    uuid member_id FK
    smallint question_index
    jsonb choice
    int response_ms
    timestamptz received_at
    uuid client_answer_id
    timestamptz created_at
  }
  live_results {
    uuid id PK
    uuid church_id FK
    uuid live_competition_id FK
    uuid member_id FK
    smallint correct
    smallint answered
    int total_ms
    int points
    smallint rank
    boolean winner
    uuid reward_entry_id FK
    timestamptz created_at
  }
  live_teams {
    uuid id PK
    uuid church_id FK
    uuid live_competition_id FK
    text name
    text color
    timestamptz created_at
  }
```

- **bible_sources** — Bible text sources; approval and usage rights required before publishing verse questions (D47, D56, D62).
- **questions** — Question bank (current version pointer).
- **question_versions** — Immutable question versions; options and answer key stored server-side only.
- **competitions** — Daily / scheduled individual competitions.
- **competition_questions** — Frozen question versions in a competition.
- **attempts** — Member attempts; offline answers arrive as operations and are graded by the server.
- **attempt_answers** — Answers per question.
- **live_competitions** — TOKEN Live definition and run state (server-authoritative).
- **live_rooms** — Active room with a 6-digit code (D73). The code is not authentication.
- **live_participants** — Joins, readiness, removal (D75).
- **live_answers** — Accepted answers (server receive time; one per member per question).
- **live_results** — Results after review; rewards via ledger at publish (D9).
- **live_teams** — TOKEN Teams (frozen at start).

## 12. Communication

```mermaid
erDiagram
  consent_events ||--o{ outbound_messages : "consent_event_id"
  message_templates ||--o{ outbound_messages : "template_id"
  users ||--o{ notifications : "created_by"
  users ||--o{ notifications : "recipient_user_id"
  notifications {
    uuid id PK
    uuid church_id FK
    uuid recipient_user_id FK
    text category
    text title
    text body
    text deep_link
    timestamptz read_at
    text push_status
    timestamptz created_at
  }
  notification_prefs {
    uuid id PK
    uuid user_id FK
    jsonb categories
    boolean sound
    text preview
    timestamptz created_at
  }
  consent_events {
    uuid id PK
    uuid church_id FK
    text person_type
    uuid person_id
    text recipient
    text category
    text action
    text evidence
    uuid recorded_by FK
    timestamptz created_at
  }
  message_templates {
    uuid id PK
    uuid church_id FK
    text key
    text label
    text body
    text meta_template_name
    text category
    boolean active
    timestamptz created_at
  }
  outbound_messages {
    uuid id PK
    uuid church_id FK
    bytea recipient_phone_enc
    uuid template_id FK
    text purpose
    bytea variables_enc
    text status
    text provider_message_id
    text error
    uuid consent_event_id FK
    timestamptz created_at
  }
```

- **notifications** — In-app notifications (push via FCM/APNs). Lock-screen privacy (D20).
- **notification_prefs** — Per user category preferences.
- **consent_events** — D64: append-only WhatsApp opt-in / opt-out per person, recipient and category.
- **message_templates** — Approved WhatsApp templates (D65).
- **outbound_messages** — WhatsApp Cloud API queue with delivery status (opening WhatsApp is never proof of delivery).

## 13. Data & files

```mermaid
erDiagram
  files ||--o{ export_jobs : "file_id"
  import_runs ||--o{ import_rows : "import_run_id"
  files {
    uuid id PK
    uuid church_id FK
    text bucket
    text object_key UK
    text mime
    bigint bytes
    bytea sha256
    text classification
    timestamptz deleted_at
    timestamptz created_at
  }
  import_runs {
    uuid id PK
    uuid church_id FK
    text source
    bytea source_snapshot_hash
    text status
    jsonb totals
    timestamptz applied_at
    timestamptz created_at
  }
  import_rows {
    uuid id PK
    uuid church_id FK
    uuid import_run_id FK
    text source_table
    text source_key
    jsonb payload
    text status
    jsonb messages
    uuid target_id
    timestamptz created_at
  }
  export_jobs {
    uuid id PK
    uuid church_id FK
    text dataset
    text__ fields
    jsonb filters
    text format
    int row_count
    uuid file_id FK
    timestamptz expires_at
    timestamptz created_at
  }
  app_releases {
    uuid id PK
    text kind
    text version
    text platform
    text min_supported
    smallint rollout_pct
    text status
    text notes
    timestamptz created_at
  }
```

- **files** — Private objects in Cloudflare R2 (photos with consent, payment evidence, covers). Signed URLs only.
- **import_runs** — Database-first imports (DATA_MIGRATION_PLAN).
- **import_rows** — Staged source rows with validation messages.
- **export_jobs** — Audited exports (D19, D43, D61).
- **app_releases** — Store / patch (Shorebird) / config releases and rollout (D21, D50).

## 14. Sync & audit

```mermaid
erDiagram
  device_operations ||--o{ sync_conflicts : "op_id"
  devices ||--o{ audit_log : "device_id"
  devices ||--o{ device_operations : "device_id"
  devices ||--o{ sync_checkpoints : "device_id"
  users ||--o{ device_operations : "user_id"
  device_operations {
    uuid id PK
    uuid church_id FK
    uuid op_id UK
    uuid device_id FK
    uuid user_id FK
    text kind
    bytea payload_hash
    bytea signature
    timestamptz device_created_at
    text result
    jsonb result_detail
    bigint permission_snapshot_version
    text entity_type
    uuid entity_id
    timestamptz created_at
  }
  sync_checkpoints {
    uuid id PK
    uuid church_id FK
    uuid device_id FK
    text table_group
    bigint checkpoint
    bytea scope_hash
    timestamptz created_at
  }
  change_feed {
    uuid id PK
    uuid church_id FK
    bigint seq UK
    text entity_type
    uuid entity_id
    text op
    text__ scope_keys
    timestamptz created_at
  }
  sync_conflicts {
    uuid id PK
    uuid church_id FK
    uuid op_id FK
    text entity_type
    uuid entity_id
    int server_version
    jsonb client_payload
    text status
    text resolution
    uuid resolved_by FK
    timestamptz created_at
  }
  audit_log {
    uuid id PK
    uuid church_id FK
    uuid actor_user_id FK
    text action
    text entity_type
    uuid entity_id
    text scope
    jsonb before
    jsonb after
    text reason
    boolean flag
    inet ip
    uuid device_id FK
    bytea prev_hash
    bytea hash
    timestamptz created_at
  }
  security_events {
    uuid id PK
    uuid user_id FK
    text kind
    jsonb detail
    inet ip
    timestamptz created_at
  }
```

- **device_operations** — Every operation pushed by a device (idempotency store). The stored result is returned on retries.
- **sync_checkpoints** — Pull checkpoints per device and table group.
- **change_feed** — Monotonic change log for delta pull (insert/update/delete per scoped entity).
- **sync_conflicts** — Conflicts needing a human decision (CONFLICT_RESOLUTION_POLICY).
- **audit_log** — Append-only audit with hash chain (tamper evidence).
- **security_events** — Sign-in failures, MFA changes, privileged access, revoked devices (SIEM-ready).

## 15. Cross-domain rules

| Rule | Enforcement |
|---|---|
| One active attendance per member per session (duplicate prevention across devices, D39) | partial unique index `attendance(session_id, member_id) WHERE status='active'` |
| One reward per source (no double earn) | partial unique `ledger_entries(church_id, source_type, source_id, member_id, item) WHERE kind='earn'` |
| Idempotent writes | `ledger_entries(church_id, idempotency_key)` unique; `device_operations.op_id` unique; `op_id` unique on domain rows created from operations |
| Balance never negative | `wallet_balances.available >= 0` CHECK, updated in the same transaction as the ledger insert with `SELECT … FOR UPDATE` |
| Annual cap 4000 tokens / withdrawal ≥ 1000 once per quarter | service-layer validation + `withdrawals` partial unique (one pending per member) + serializable check on `year_earned` |
| Rule versions do not overlap at the same level (D38) | exclusion constraint on `token_rule_versions` (scope, activity, daterange) for `status='active'` |
| One open room per code (D73) | partial unique `live_rooms(code) WHERE closed_at IS NULL`; codes generated server-side, 6 digits, not reused for 24 h |
| One answer per member per question in TOKEN Live | unique `live_answers(live_competition_id, member_id, question_index)` |
| Tenant isolation (D68) | `church_id` on every tenant row + composite FKs + RLS + API scope guard + automated cross-tenant tests |
| Audit is tamper-evident | `audit_log.hash = sha256(prev_hash ‖ row)`; nightly chain verification job |

# Addendum — Sections 84–101 (Mobile architecture & integrations)

> **Status (0.14.0): the original text has been supplied by the Product Owner and is archived verbatim in
> [`ADDENDUM_084_101_ORIGINAL.md`](ADDENDUM_084_101_ORIGINAL.md).** The original is the authoritative source.
> The consolidated restatement from §198 below is kept unchanged for history, clearly labelled as a restatement.
> The requirement-by-requirement comparison of the original against the prototype is in
> [`COMPLIANCE_084_101.md`](COMPLIANCE_084_101.md).
>
> Differences found between the original and the restatement: the original has a dedicated §86 (native mobile UX:
> pull-to-refresh, camera/gallery permissions, tablet layouts), §88 «إدارة إصدارات التطبيق» with a backend-configuration
> update type, §91 visit scheduling and outcomes, §93 step 1 record types (servants, families, classes, assignments),
> §94 bulk organisational assignment, §97 consent and valid-WhatsApp filters with independent account/invitation
> statuses, §100 the ten-section settings centre, and §101 thirty named scenarios. All were closed in 0.14.0.

## Earlier evidence (unchanged)
- Addendum 102–115 (§102) names "Flutter, Shorebird, Google Maps, Central Data Management, Bulk Onboarding, WhatsApp and Push Notifications sections 84–101".

---

## 198. Restore the Missing Mobile Architecture Requirements §§84–101

The following is the recovered requirements scope from the Product Owner's previous mobile architecture discussion.

This section is a consolidated restatement, not a verbatim copy of the missing original document.

### §84 — Project continuity

Continue the design-first approach.

Preserve all existing functionality and the existing Artifact.

### §85 — Future mobile architecture

The final application will use Flutter and Dart for both Android and iOS from a shared codebase.

Future production integrations:

- Shorebird Code Push.
- Firebase Cloud Messaging.
- Apple Push Notification Service.
- Google Maps Platform.
- WhatsApp Business Cloud API.
- Central Backend API.
- Central Database.
- Private media storage.

Backend framework and database engine are not yet approved.

### §86 — Native mobile UX

Design for Android and iOS.

Include:

- Arabic RTL.
- Safe areas.
- Mobile navigation.
- Bottom sheets.
- Native-style forms.
- Keyboard-aware inputs.
- Back navigation.
- Pull-to-refresh.
- Light, dark and system themes.
- Offline states.
- Device permissions.
- Tablet support.
- Deep linking.

### §87 — Shorebird OTA updates

Design eligible Dart code updates without requiring a new store release for every compatible change.

Distinguish OTA patches from native or store-required updates.

Include checking, downloading, ready, restart, failure, retry, offline, optional update and minimum supported version states.

Never interrupt an active competition, attendance operation, payment submission or unsaved form.

### §88 — Release management

Provide a technical release management screen.

Include:

- Android release.
- iOS release.
- Build number.
- Patch number.
- Release notes.
- Minimum supported version.
- Deployment environment.
- Distribution status.
- Patch history.
- Rollback status where supported.

Do not grant production publishing permissions to ordinary service administrators.

### §89 — Structured addresses

Support member and servant addresses:

- Country.
- Governorate.
- City.
- District.
- Street.
- Building.
- Floor.
- Apartment.
- Landmark.
- Postal code.
- Additional notes.

Allow configurable required fields.

Allow text-only addresses when coordinates are unavailable.

### §90 — Google Maps

Provide a complete location picker:

- Address search.
- Search suggestions.
- Current location with explicit permission.
- Map pin.
- Drag pin.
- Paste Google Maps link.
- Latitude and longitude.
- Formatted address.
- Place ID where available.
- Reverse geocoding.
- Open in Google Maps.
- Navigation.

Provide permission-denied, unavailable GPS, offline, invalid address, invalid link, loading and retry states.

Support members, servants, churches, event venues and trip destinations.

### §91 — Pastoral visit locations

Authorized servants may use assigned members' locations for legitimate pastoral visits.

Support scheduling visits, navigation, contact, outcomes and follow-up.

No continuous tracking.

No background tracking.

No unauthorized map containing children's home locations.

Audit sensitive location access.

### §92 — Central data management

The production database is the authoritative source of all records.

Excel is not the operational database.

Support approved existing database migration and structured data onboarding.

Do not require Excel as the primary onboarding method.

### §93 — Bulk onboarding

Provide field mapping, preview, validation, duplicate detection, Arabic normalization, phone normalization, correction and import results.

Do not silently overwrite records.

Support controlled insert and update policies.

A shared guardian phone number is not sufficient evidence of duplicate children.

### §94 — Organizational assignment

Support bulk assignment to families, classes, service years and responsible servants.

Respect the established hierarchy.

Family and service are the same entity.

Prevent unauthorized cross-family assignments.

### §95 — Bulk account provisioning

Generate unique usernames and activation invitations for:

- One member.
- Selected members.
- A class.
- A family.
- All eligible members.

Do not recreate existing accounts.

Preserve balances and history.

Never expose or export existing passwords.

### §96 — WhatsApp invitations

Support personalized account activation and password reset messages.

Include username, recipient name, church name, family, class, activation or reset link, expiry and app download links.

Use secure single-use links.

Support authorized individual and bulk actions.

### §97 — WhatsApp distribution center

Support filters, recipient selection, consent checks, preview, confirmation, retry and status tracking.

Distinguish:

- Prepared.
- Opened in WhatsApp.
- Queued.
- Sent.
- Delivered.
- Read.
- Failed.
- Expired.

Opening WhatsApp does not prove sending or delivery.

Real automated bulk delivery is deferred to production.

### §98 — Data export

Support authorized filtered exports, including CSV, Excel where appropriate, printable PDF and structured migration formats.

Never export plaintext passwords, password hashes, activation secrets or unnecessary sensitive information.

Provide field selection, row counts and export auditing.

### §99 — Firebase notifications

Design Android FCM and iOS FCM/APNs notifications.

Include:

- Permission requests.
- Notification preferences.
- Notification center.
- Unread badges.
- Sounds.
- Deep links.
- Multiple devices.
- Device revocation.

Support attendance, token rewards, competitions, reading plans, trips, bookings, approvals, announcements and application updates.

Revalidate authorization when opening a notification.

Do not display sensitive information on lock-screen previews.

### §100 — Settings integration

Integrate address, location, import, export, account provisioning, WhatsApp, notification, device and application update settings into the central settings center.

Every setting must affect actual prototype behavior where applicable.

Do not create decorative settings.

### §101 — Acceptance coverage

Map all recovered requirements to screens, permissions and tests.

Demonstrate individual and bulk onboarding, location privacy, secure invitations, notification deep links, OTA simulation, update errors and preservation of active critical operations.

Do not claim that simulated external integrations are production-ready.

If the exact original §§84–101 text becomes available, archive it verbatim and compare it with this consolidated restatement.


---

## Status in 0.13.0 (§240)

§240 says the exact original §84–101 text exists in an earlier project discussion. It is still not available here: it is not in this repository, not in the uploaded files, and two searches of the past conversations this session can reach (chats outside projects) did not return it. The consolidated restatement above therefore stays labelled as **not verbatim**. When the Product Owner pastes the original, it will be archived verbatim in this file, above the restatement, and the implementation mapping will be kept next to both.

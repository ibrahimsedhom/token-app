# TOKEN MASTER SPECIFICATION — ADDENDUM
# Sections 84–101
# Flutter, Shorebird, Google Maps, Central Data Management, Bulk Onboarding, WhatsApp and Push Notifications

## 84. Mandatory Project Continuity

This is a mandatory extension to the previous complete TOKEN Master Product Specification containing sections 1–83.

Do not replace, shorten, discard or forget any previous requirement.

Continue working on the existing TOKEN Artifact and the existing GitHub repository.

The current phase remains exclusively:

- Product design.
- Interactive prototyping.
- Business rule validation.
- Screen design.
- Workflow validation.
- Role and permission validation.
- Stakeholder review.

Do not start actual Flutter production development yet.

Do not implement a real backend, database, Firebase project, Google Maps integration, WhatsApp API or Shorebird infrastructure at this stage.

Design and simulate all corresponding experiences inside the existing interactive Artifact.

The production technology decisions must be documented and incorporated into the future implementation specification.

## 85. Confirmed Future Mobile Technology

The final production mobile application will use:

- Flutter.
- Dart.
- Android.
- iOS.
- A shared mobile application codebase.
- Shorebird Code Push for eligible OTA updates.
- Firebase Cloud Messaging for push notifications.
- Google Maps Platform for location services.
- WhatsApp Business Cloud API for approved communications.
- A centralized Backend API.
- A centralized production database.
- Secure private media storage.

The exact backend technology and database engine remain subject to later technical design approval.

Do not force an unapproved backend technology decision.

The current Artifact may continue using its existing frontend technology.

Do not rewrite the prototype into Flutter now.

The approved prototype will become the reference for the future Flutter implementation.

## 86. Native Mobile UX Design

Design all screens with future Flutter implementation in mind.

Support:

- Android mobile layout.
- iOS mobile layout.
- Mobile safe areas.
- Native-style bottom navigation.
- Bottom sheets.
- Native-style dialogs.
- Keyboard-aware forms.
- Back navigation.
- Pull-to-refresh.
- Loading overlays.
- Offline states.
- Camera permission experiences.
- Gallery permission experiences.
- Location permission experiences.
- Notification permission experiences.
- Deep linking.
- Responsive tablet layouts.
- Arabic RTL.
- Light mode.
- Dark mode.

Do not design the member application as a traditional desktop website.

Maintain a modern native mobile experience.

## 87. Shorebird Code Push and OTA Update Experience

The production Flutter application must be designed to support Shorebird from the initial store release.

The objective is to deliver eligible Dart code updates without requiring a new Google Play or Apple App Store release for every supported change.

Respect actual Shorebird capabilities and current store policies.

Do not claim that every native change can be delivered through OTA.

Native platform changes, unsupported asset changes, native dependency changes and Flutter engine upgrades may require a new store release.

Design the following update experiences:

- Checking for updates.
- No update available.
- Update available.
- Update downloading.
- Download progress where supported.
- Update ready.
- Restart required.
- Update completed.
- Update failed.
- Retry update.
- Optional update.
- Mandatory minimum supported version.
- Store update required.
- Offline update check.

Do not interrupt critical operations such as:

- Active competition attempt.
- Attendance scanning.
- Payment evidence upload.
- Booking submission.
- Unsaved forms.

An optional update should be applied at a safe moment.

Preserve active sessions and locally saved drafts.

## 88. Application Version and Release Management

Create a future administration screen:

إدارة إصدارات التطبيق

Provide appropriate access to authorized technical administrators.

Include:

- Current Android release.
- Current iOS release.
- Current application version.
- Build number.
- Current patch number.
- Latest supported version.
- Minimum supported version.
- Release date.
- Release notes.
- Update availability.
- Update type.
- Optional or required update.
- Deployment environment.
- Update distribution status.
- Patch history.
- Rollback status where supported.

Design the distinction between:

1. Shorebird OTA patch.
2. Google Play store release.
3. Apple App Store release.
4. Backend configuration update.

Do not give an ordinary Family Admin access to production deployment controls.

Simulate all update actions in the Artifact.

Real patch publishing, store signing and release automation are deferred to production development.

## 89. Complete Address Management

Extend member and servant profiles with structured address information.

Support:

- Country.
- Governorate.
- City.
- District.
- Street.
- Building number.
- Floor.
- Apartment number.
- Nearby landmark.
- Additional address notes.
- Postal code, where available.

For Egypt, provide configurable governorate and district selections.

Do not hardcode the application to a single district or city.

Support create, edit, view and removal of optional address information.

Allow the user to save a textual address even when map coordinates are unavailable.

Provide clear validation and required-field settings.

Do not make every address field mandatory unless configured.

## 90. Google Maps and Location Picker

Design a complete map-based address experience.

Support location information for:

- Church.
- Families where applicable.
- Members.
- Servants.
- Event venues.
- Trip destinations.
- Meeting locations.

Support:

- Search for address.
- Search suggestions.
- Current location, after explicit permission.
- Select location on map.
- Drag and reposition map pin.
- Paste Google Maps location link.
- Latitude.
- Longitude.
- Formatted address.
- Google Place ID where applicable.
- Reverse geocoding.
- Open location in Google Maps.
- Navigation to an authorized saved destination.

Provide clear feedback for:

- Location loading.
- Permission requested.
- Permission denied.
- Location unavailable.
- GPS disabled.
- Address not found.
- Invalid location link.
- Offline maps.
- Map loading error.
- Retry.

The selected location must be saved with the appropriate profile or organizational entity.

During the Artifact phase, use simulated maps, fictional locations and safe demonstration coordinates.

Do not expose real minors' home locations.

The real Flutter implementation may use Google Maps Flutter, Places and Geocoding services, subject to approved API configuration and platform requirements.

## 91. Smart Pastoral Visit Support

Extend the existing pastoral follow-up module.

Authorized servants may access saved address information when required for legitimate pastoral visits.

Provide:

- View saved address.
- View authorized map location.
- Open navigation.
- Contact member or guardian.
- Schedule visit.
- Record visit outcome.
- Record next follow-up.
- View authorized visit history.

Allow the Family Admin to manage authorized pastoral visit responsibilities.

This module must remain human-centered.

Do not implement continuous tracking of members.

Do not implement background location monitoring.

Do not expose a map containing all minors' home locations to ordinary users.

Home address and exact coordinates must have specific access permissions.

Record access to sensitive location information in the future production audit system.

## 92. Smart Central Data Management

Create a dedicated administration module:

مركز إدارة البيانات

The final production database will be the authoritative source of member, servant, family and class data.

Do not use spreadsheets as the operational database.

Support structured data onboarding from approved existing sources.

Design support for:

- Existing database migration.
- Structured JSON or CSV import.
- Administrative bulk data entry.
- Existing member directory import.
- Optional Excel import if explicitly required.
- Manual creation.

The database migration and real database connection are deferred to production development.

Do not provide direct database credentials to ordinary application users.

In the Artifact, simulate bulk onboarding using fictional structured datasets.

All imported records must enter the same centralized simulated application state.

## 93. Smart Bulk Member and Servant Import

Create an easy-to-use bulk import wizard.

Step 1: Choose record type.

- Members.
- Servants.
- Families.
- Classes.
- Organizational assignments.

Step 2: Choose an approved source.

Step 3: Match source fields to application fields.

Step 4: Validate the records.

Step 5: Review and correct problems.

Step 6: Confirm and import.

Step 7: Display results.

Support:

- Data preview.
- Field mapping.
- Arabic text normalization.
- Phone number normalization.
- Duplicate detection.
- Existing record detection.
- Missing required fields.
- Unknown families.
- Unknown classes.
- Invalid organizational assignments.
- Invalid contact information.
- Date validation.
- Address validation.
- Guardian contact information.
- Location information where available.

Provide an import summary:

- Total source records.
- Valid records.
- New records.
- Existing records.
- Duplicate records.
- Records requiring correction.
- Records skipped.

Allow authorized administrators to correct invalid records before import.

Do not silently overwrite existing records.

Support controlled insert or update policies.

Do not treat a shared guardian phone number as automatic proof that two children are duplicates.

## 94. Smart Bulk Organizational Assignment

During onboarding, allow authorized administrators to assign imported records to:

- Family.
- Class.
- Service year.
- Responsible servant.

Remember that family and service are the same entity.

Support:

- Assign all selected members to one class.
- Assign by source class information.
- Map existing class names.
- Preview assignments.
- Resolve unassigned records.
- Assign multiple servants.
- Create missing classes through an authorized workflow.

Prevent cross-family unauthorized assignments.

Update the organizational tree and dashboards automatically after a successful import.

## 95. Bulk Account Provisioning

Create a dedicated module:

إنشاء حسابات المخدومين

Authorized administrators must be able to generate accounts for:

- One member.
- Selected members.
- An entire class.
- An entire family.
- All eligible members.

Support:

- Unique username generation.
- Username preview.
- Duplicate username prevention.
- Custom username patterns.
- Existing account detection.
- Account activation invitation.
- Account status.
- Invitation status.
- Activation expiry.
- Resend invitation.
- Reset account access.

Example configurable username patterns:

- First name and unique number.
- Member ID.
- Administrator-defined unique username.

Do not recreate accounts for users who already have accounts.

Do not reset historical wallets or attendance records during account provisioning.

Support individual and bulk account operations.

During the Artifact phase, use clearly marked fictional credentials.

In production, prefer single-use, expiring activation invitations.

If temporary passwords are used, require password change on first login.

Never store production passwords as plaintext.

## 96. WhatsApp Invitation and Credential Management

Create a dedicated communication module:

دعوات الحسابات والواتساب

Support sending personalized account invitations to:

- Member.
- Parent or guardian.
- Servant.
- Family Admin.

Support:

- Individual invitation.
- Bulk invitation.
- Class-based invitation.
- Family-based invitation.
- Recipient preview.
- Recipient validation.
- Message template.
- Message variables.
- Invitation link.
- Username.
- Activation expiry.
- Android download link.
- iOS download link.
- Message preview.
- Send confirmation.

Template variables may include:

- Church name.
- Family name.
- Class name.
- Recipient name.
- Username.
- Secure activation link.
- Android application link.
- iOS application link.
- Church support contact.

The General Admin must be able to manage approved communication templates.

Authorized Family Admins and servants may send invitations within their permitted scope.

Do not expose other users' credentials.

Do not export plaintext passwords.

For production, deliver secure activation invitations rather than reusable passwords.

The current Artifact may demonstrate temporary fictional credentials and manual WhatsApp sharing.

## 97. Bulk WhatsApp Distribution Center

Create a smart screen:

مركز إرسال الدعوات

Support filtering by:

- Family.
- Class.
- Member.
- Account status.
- Invitation status.
- Guardian contact availability.
- Valid WhatsApp number.
- Consent status.

Support:

- Select one recipient.
- Select multiple recipients.
- Select all eligible recipients.
- Preview personalized messages.
- Validate recipient list.
- Confirm sending.
- Simulate send progress.
- Review failed recipients.
- Retry authorized failed invitations.
- Prevent duplicate invitations.
- Resend expired invitations.

Track the following independently:

Account status:

- Not created.
- Awaiting activation.
- Active.
- Suspended.

Invitation status:

- Not sent.
- Prepared.
- Queued.
- Sent.
- Delivered.
- Read, where available.
- Failed.
- Expired.

Do not treat WhatsApp delivery or read status as proof that the account is activated.

Provide clear summary dashboards.

Respect recipient consent and approved WhatsApp template requirements.

Real bulk sending requires the authorized WhatsApp Business API integration.

Do not simulate sending as though real recipients received messages.

## 98. Smart Data Export

Provide authorized data export for operational use.

Support:

- Member directory.
- Servant directory.
- Family records.
- Class records.
- Attendance reports.
- Account activation reports.
- Invitation status reports.
- Authorized contact lists.
- Financial reports.
- Competition results.

Support filtered export.

Allow export for:

- Selected records.
- One class.
- One family.
- Authorized church-wide records.

Possible output formats:

- CSV.
- Excel, where appropriate.
- Printable PDF.
- Structured JSON for authorized technical migration.

Do not include:

- Passwords.
- Password hashes.
- Activation secrets.
- Private access tokens.
- Confidential pastoral notes.
- Exact home locations unless explicitly authorized and necessary.

Provide a field-selection screen before exporting personal information.

Record sensitive data exports in the audit history.

The real production system must enforce permissions server-side.

## 99. Firebase Push Notification Design

Prepare the complete future notification experience for:

- Firebase Cloud Messaging on Android.
- Firebase Cloud Messaging with APNs integration on iOS.

Design:

- Notification permission request.
- Notification permission denied.
- Notification settings.
- Foreground notifications.
- Background notification experience.
- Notification center.
- Notification badges.
- Notification sounds.
- Notification deep links.
- Notification history.
- Device registration status.
- Multiple device support.
- Device logout and notification revocation.

Support notification routing by:

- Individual account.
- Family.
- Class.
- Assigned role.
- Assigned responsibility.
- Event participants.
- Competition participants.
- Authorized financial collectors.

Notification categories:

- Daily competition reminder.
- Daily competition opening.
- Competition result.
- Bible reading.
- Attendance confirmation.
- Token award.
- Trip announcement.
- Booking confirmation.
- Booking rejection.
- Payment reminder.
- Authorized approval request.
- Pastoral follow-up task.
- Assignment change.
- Account invitation.
- Church announcement.
- Application update.

Respect user notification preferences.

Support personal mute settings and category-level preferences.

Use deep links that navigate directly to the relevant application screen.

Revalidate the user's authorization when opening a notification.

Do not expose confidential pastoral, financial or location information in lock-screen notification previews.

Real push infrastructure and scheduled backend delivery remain deferred.

Simulate all notification states inside the Artifact.

## 100. Smart Administration and Settings Integration

Extend the existing Settings Center with clear sections:

- العناوين والمواقع.
- خرائط Google.
- إعدادات البيانات والاستيراد.
- إنشاء الحسابات الجماعي.
- دعوات تفعيل الحسابات.
- إعدادات الواتساب.
- قوالب الرسائل.
- الإشعارات الفورية.
- إعدادات الأجهزة.
- إصدارات التطبيق والتحديثات.

Each applicable setting must have:

- Clear Arabic description.
- Appropriate default value.
- Edit action.
- Save.
- Cancel.
- Validation.
- Preview.
- Loading.
- Error feedback.
- Success feedback.
- Permission enforcement.
- Audit history.
- Reset to default where appropriate.

Provide relevant settings for:

- Required address fields.
- Optional location coordinates.
- Guardian consent.
- Authorized address access.
- Username generation policy.
- Account activation expiry.
- Invitation templates.
- Invitation resend policy.
- Notification preferences.
- Application update policy.
- Allowed data import sources.
- Data export permissions.

Do not expose real API keys or infrastructure secrets through the public Artifact.

## 101. Mandatory Acceptance and Design Review

Extend the existing screen inventory, requirements matrix, CRUD coverage matrix, permissions matrix, settings matrix and scenario center.

Add complete interactive scenarios for:

1. Member address creation.
2. Address editing.
3. Selecting a simulated location on a map.
4. Location permission denial.
5. Authorized servant opening a member address.
6. Unauthorized servant blocked from private location access.
7. Church location management.
8. Event venue location management.
9. Bulk member import.
10. Bulk servant import.
11. Duplicate record detection.
12. Invalid phone number correction.
13. Family and class assignment.
14. Bulk account creation.
15. Duplicate username prevention.
16. Existing account protection.
17. Individual WhatsApp invitation.
18. Bulk WhatsApp invitation simulation.
19. Failed invitation retry.
20. Activation status tracking.
21. Authorized data export.
22. Sensitive data export restrictions.
23. Push notification permission flow.
24. Notification deep linking.
25. Notification sound preferences.
26. Shorebird update availability.
27. Simulated OTA update.
28. Update download failure.
29. Store update required.
30. Preserving an active competition attempt during an optional update.

Continue preserving every previous requirement from sections 1–83.

Do not reduce the daily competition module, mandatory model answers, automatic grading, smart token engine, organizational management, attendance, financial workflows, images, sounds, loaders or existing functionality.

Use only fictional demo data.

Publish the updated interactive Artifact to the same GitHub Pages URL:

https://ibrahimsedhom.github.io/token-app/

Repository:

https://github.com/ibrahimsedhom/token-app

Branch:

main

Execute actual prototype acceptance and regression tests.

Clearly separate implemented prototype behavior from future production integration.

Document all unimplemented features and limitations.

Do not start real production development.

We will approve the complete Artifact and production requirements before implementing the actual Flutter application.

Continue on the existing TOKEN project.

# TOKEN 0.14.0 — FINAL DESIGN CLOSURE

## 251. Project Continuity

Continue the existing TOKEN 0.13.0 project.

Baseline commit:
86285ffbacbef2f64408086d59488df943782174

Repository:
https://github.com/ibrahimsedhom/token-app

Branch: main

Published prototype:
https://ibrahimsedhom.github.io/token-app/

Preserve all approved requirements, existing functionality, source code, migrations, tests, CI and deployment workflows.

The current release reports 777 successful checks, 15 test suites, 96 routes and 80 requirement groups.

Do not restart or redesign the application unnecessarily.

The objective of this release is to close the remaining design-phase gaps and prepare the application for final Product Owner visual acceptance.

Do not start Flutter or backend development.

## 252. Mandatory Attached Requirements

Two authoritative documents accompany this message:

1. TOKEN_ADDENDUM_084_101_ORIGINAL.md
2. TOKEN_VOICE_TRANSCRIPTS.md

Read both files completely before making changes.

The first document contains the original specification §§84–101, not the consolidated restatement.

Archive its exact text in:

docs/requirements/ADDENDUM_084_101.md

Preserve the previous restatement separately for historical reference.

The second document contains four available source transcription texts:

- token01.mp3.txt
- token02.mp3.txt
- token04-skip.ogg.txt
- token05-skip.ogg.txt

Archive these texts with their source filenames and timestamps in:

docs/requirements/VOICE_TRANSCRIPTS.md

Do not claim that you independently transcribed or verified the original audio.

Map the actual transcription texts to the applicable requirements, including:

- Creating members and servants.
- Creating trips.
- Account invitations.
- WhatsApp communication.
- Cash and Token booking contributions.
- InstaPay payment evidence.
- Class-specific designated payment collectors.
- Payment approvals.
- Member-level attendance and Token exemptions.
- Full cash booking.

Compare every original requirement against the existing prototype.

Do not implement duplicate functionality if it already exists.

Resolve any genuinely missing design-phase functionality.

Preserve the latest approved policies, including secure activation links rather than reusable plaintext passwords.

If either attachment is inaccessible, explicitly report the problem instead of replacing its content with a fabricated reconstruction.

## 253. Final Account Closure Policy — D58

Separate account access from financial settlement.

The account can be suspended immediately when authorized.

However, final financial closure must not bypass unresolved financial obligations.

Support:

- Active.
- Suspended.
- Closure requested.
- Settlement pending.
- Closed.

When open reconciliations, outstanding cash obligations, unresolved bookings, reserved balances or pending withdrawal requests exist, the account must remain in an appropriate settlement-pending state until those obligations are resolved.

The user may be prevented from signing in while settlement is pending.

Preserve:

- Account reference.
- Financial entitlement.
- Available balance.
- Reserved balance.
- Outstanding cash obligations.
- Reconciliation records.
- Financial history.
- Audit history.

Never automatically confiscate, expire, donate, transfer or pay out the remaining Tokens.

Do not irreversibly anonymize the information necessary for an authorized financial settlement before the relevant obligations are resolved.

Apply appropriate privacy and retention policies.

If an older test conflicts with this newly selected policy, document the legitimate requirement change and update the test accordingly.

Do not remove coverage merely to obtain a passing result.

## 254. Permission Mode — D60

Apply the following default behavior:

- Family Admin: Simple Mode.
- General Admin: Advanced Mode.
- Other authorized users: the appropriate simple default.
- Remember the last selected mode per user and device.

Both modes must operate on the same authorization engine.

Switching modes must never modify existing permissions.

Presets must not bypass protected permissions, scope or delegation rules.

## 255. Technical JSON Export — D61

Accept the existing restriction.

Structured JSON export is intended for authorized data migration and technical operations.

Restrict it to the General Admin or a designated account with the appropriate migration and export permissions.

Enforce resource scope and sensitive-field authorization.

The data.import permission alone must not bypass export permissions or sensitive-data restrictions.

Never export passwords, password hashes, activation secrets or unnecessary sensitive data.

Record technical exports in the audit history.

## 256. Complete-the-Verse Drafts — D62

Accept the proposed workflow.

An unreviewed verse question may be imported into the question bank as a draft.

Clearly display its unreviewed status.

Prevent the question from being used in a published competition or distributed practice session until:

- The Bible text source has been approved.
- The verse reference is valid.
- The model answer has been reviewed.
- Applicable usage rights have been confirmed.

Van Dyke remains the proposed source, not an approved source.

This is the only remaining content-source policy requiring church approval.

Do not fabricate biblical quotations.

## 257. Private Smart Practice — D63

Accept the current privacy model.

Members can view their own detailed practice history.

Authorized servants may view only relevant learning summaries for assigned members.

Do not expose individual practice questions and answers to ordinary staff.

No Tokens, permanent rankings or spiritual scores.

## 258. Resolve the Remaining Partial Requirement Groups

Review the five currently partial groups:

- R016.
- R035.
- R047.
- R069.
- R080.

Restore and map the original documents.

Audit every individual requirement in §§84–101, including the 30 acceptance scenarios defined in §101.

Separate actual design gaps from production-only dependencies.

Do not mark an external integration as fully implemented when it is simulated.

Do not count the same real-device review requirement repeatedly as a separate functional defect.

A generated server-side PDF may remain production-only.

Preserve genuine XLSX, CSV and authorized technical JSON exports.

Clearly label browser print-to-PDF.

## 259. Reconcile the Complete Specification

The previous repository contains EXTENSION_221_244.md.

The latest consolidated approval supplied to the project extended to §250 and included the original appendices.

Review the differences between these specification versions.

Do not silently discard newer approved requirements.

Maintain an explicit authoritative requirements index, including the original sources, approved policies and subsequent changes.

Update inaccurate section references throughout the repository.

Synchronize:

- MASTER_REQUIREMENTS_INDEX.md
- PRODUCT_DECISIONS.md
- DESIGN_READINESS_REPORT.md
- PRODUCT_GAPS.md
- KNOWN_LIMITATIONS.md
- CRUD_MATRIX.md
- MOBILE_REVIEW_GUIDE.md
- PERMISSIONS_MATRIX.md
- SCREEN_INVENTORY.md
- TEST_REPORT.md
- PRODUCTION_BACKLOG.md

Remove stale statements that previously approved policies are still unapproved.

Do not confuse policy approval with final visual approval.

## 260. Final User Experience Review

Do not introduce unnecessary new modules.

Focus on consistency and usability.

Review all roles:

- General Admin.
- Family Admin.
- Optional Class Admin.
- Optional Servants Coordinator.
- Servant.
- Member.
- Delegated competition official.
- Delegated payment collector.

Verify:

- Navigation.
- Direct actions.
- Member profiles.
- Permission modes.
- Attendance.
- Bookings.
- Payments.
- Exceptions.
- Daily competitions.
- Live competitions.
- Teams.
- Smart Practice.
- Reading plans.
- Data management.
- Account invitations.
- Notifications.
- Settings.
- Loading indicators.
- Sound feedback.
- Empty and error states.
- Offline states.
- RTL.
- Dark mode.
- Mobile responsiveness.

Provide an easy Arabic review center.

Ensure important actions are discoverable without navigating through multiple unrelated menus.

## 261. Mandatory Regression Tests

Retain the existing 777 scripted checks and all route and screen checks, or documented equivalent successors.

Add dedicated tests for:

- Settlement-pending account closure.
- Open financial obligations.
- Preserved balance after suspension and graduation.
- Final closure safeguards.
- Family Admin default Simple Mode.
- General Admin default Advanced Mode.
- Permission mode persistence.
- Technical JSON export authorization.
- Sensitive JSON field restrictions.
- Unreviewed verse draft restrictions.
- Private Smart Practice details.
- All uncovered requirements from the original §§84–101.
- Requirements recovered from the four transcription files.

Run the complete regression suite and GitHub CI.

Verify the complete SHA-256 hash of the tested and published build.

Do not weaken tests.

Do not modify existing financial reward values.

Report actual test execution and results.

## 262. Final Design Readiness Report

Provide the complete updated requirement matrix.

Separate:

1. Implemented and tested.
2. Implemented but awaiting visual review.
3. Partially implemented.
4. Missing.
5. Conditional content-source approval.
6. Production-only dependencies.

The objective is zero unnecessary functional gaps during the prototype phase.

Do not artificially mark all requirements as complete.

Provide evidence for each completed requirement.

Clearly list remaining dependencies for:

- Flutter.
- Backend and database.
- Real authentication.
- Camera scanning.
- Multi-device synchronization.
- Real-time competition server.
- WhatsApp Business API.
- Firebase FCM and APNs.
- Google Maps.
- Private file storage.
- Real payments.
- Shorebird.
- Production monitoring and backups.

## 263. Release and Stop Gate

Publish TOKEN 0.14.0 to the existing GitHub Pages URL and existing Artifact.

Provide:

- Full commit SHA.
- CI workflow link and result.
- Pages deployment link and result.
- Full tested/published SHA-256.
- Actual regression results.
- Updated readiness counts.
- Original requirements recovery confirmation.
- Remaining functional gaps.
- Final visual review checklist.
- Production-only backlog.

Use fictional demonstration data only.

Do not upload private original audio recordings to the public repository.

Do not use real children's data.

Do not claim Android or iPhone physical-device testing unless it actually occurred.

Do not claim final visual approval.

Do not begin production development.

Do not select a production backend framework or database engine yet.

STOP after publishing the completed design prototype and delivering the final review package.

The next step is the Product Owner's explicit final visual approval.

Continue working on the existing TOKEN project.

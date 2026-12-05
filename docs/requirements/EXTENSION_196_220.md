<!-- Product Owner text as received (attachment 35bec7fb), archived verbatim. -->

# TOKEN 0.12.0 — MASTER REQUIREMENTS RECOVERY, INDEPENDENT AUDIT, SMART COMPETITIONS & FINAL MOBILE DESIGN READINESS

# Extension to Master Specification §§1–195
# New Sections 196–220

## 196. Mission and Current Project Status

Continue working on the existing TOKEN project.

Repository:
https://github.com/ibrahimsedhom/token-app

Branch:
main

Current reviewed release:
0.11.0 — Preview 11

Baseline commit:
3a18bfaaa41b90492e32cfe3d189db3ac719bbf2

Published prototype:
https://ibrahimsedhom.github.io/token-app/

The 0.11.0 report identifies:

- 613 successful scripted checks.
- Zero reported failures.
- 13 test suites.
- 104 permissions.
- 92 screens.
- 17 corrected audit findings.
- Source code and test code now published.
- 60 acceptance areas.

This is accepted as a baseline for continued design review only.

It is NOT final product approval.

Do not start production Flutter development, backend development, real database implementation or external service integration.

Continue improving the same interactive Artifact.

Do not rebuild TOKEN from scratch.

## 197. Mandatory Requirements Recovery

Recover and consolidate every existing specification, including:

- Original Token requirements PDF.
- Master Specification §§1–83.
- Addendum §§84–101.
- Member Exceptions §§102–115.
- Sections 116–135.
- Sections 136–160.
- Independent Audit §§161–195.
- This new extension §§196–220.
- The two original audio requirements about member exceptions.

Maintain a central master requirements index.

Preserve original requirement texts separately from later interpretations and proposed defaults.

Do not mark a requirement as recovered verbatim unless the exact original text is available.

Do not mark a requirement as implemented merely because it appears in documentation.

Every requirement must map to:

- Requirement ID.
- Original source.
- Screen or workflow.
- Responsible role.
- Required permissions.
- Domain logic.
- Configuration.
- Acceptance tests.
- Current implementation status.
- Remaining limitations.
- Product Owner approval status.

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

## 199. Recover Both Original Audio Requirements

Archive the following source-derived requirement summary.

Audio requirement 1:

The exception switch must exist inside the member's own profile, not only inside each trip configuration.

Audio requirement 2:

Some members serve in another church meeting at the same time as their regular meeting. They cannot attend and earn sufficient attendance tokens.

These members must not be excluded from trips merely because the trip requires a 25% token contribution or attendance eligibility.

The approved member exception allows them to book with zero mandatory tokens and pay the entire event price in cash.

Required behavior:

- Profile-level exception.
- Automatic application to eligible bookings.
- Zero mandatory token contribution.
- Full cash payment.
- Normal payment approval.
- No fabricated attendance.
- No fabricated rewards.
- No automatic wallet deduction.
- Historical booking protection.
- Other booking restrictions remain active.

Keep voluntary token contribution configurable and off by default unless approved.

The above is a faithful requirement summary, not a claimed verbatim audio transcript.

## 200. One Church Deployment Architecture

The future production deployment model is one church per independent deployment.

Do not introduce unnecessary multi-tenant SaaS complexity.

Each church deployment may contain multiple families and organizational structures.

Support:

- Church identity.
- General Service Admin.
- Family Admin.
- Optional Class Admin.
- Optional Servants Coordinator.
- Servants.
- Members.
- Custom responsibilities.
- Multiple scoped role assignments.

Families may have classes or no classes.

Family equals service.

Do not introduce an additional duplicate organizational level.

Keep deployment configuration, branding and organizational structure configurable.

## 201. Independent Authorization Audit

Review the actual source code of:

app/src/engine/authz.ts

Review every mutation and data access path calling the authorization engine.

Potential issue requiring verification:

The current resolveCtx function fills missing identifiers but does not itself reject contradictory member, class and family identifiers.

Test the following scenarios:

1. Member ID belongs to family A while supplied family ID belongs to family B.
2. Member ID belongs to class A while supplied class ID belongs to class B.
3. Class ID belongs to a different family than the supplied family ID.
4. Unknown member ID.
5. Unknown class ID.
6. Unknown family ID.
7. Missing resource context on a resource-specific mutation.
8. Member belongs to a family without classes.
9. Actor administers two families but has different permission overrides.
10. A class-level denial is tested against family-level and bulk actions.
11. A role assignment includes contradictory scope identifiers.
12. User attempts to transfer a record into an unauthorized family.

Derive resource scope from authoritative application state rather than trusting caller-provided identifiers.

Fail closed on invalid, missing or contradictory resource contexts.

Navigation-only permission checks must never authorize resource mutations.

A permission check answering "allowed anywhere" must not be reused as authorization for a specific record.

Add actual negative tests through the real store actions.

Do not mark the potential issue as a confirmed exploit unless reproduced.

## 202. Permission Customization and Privilege Escalation

Retain the centralized permission system.

Support:

- Role templates.
- Custom roles.
- Responsibilities.
- Individual allow overrides.
- Individual deny overrides.
- Family scope.
- Class scope.
- Multiple assignments.
- Expiry.
- Permission comparison.
- Bulk editing.
- Permission simulation.
- Audit history.

Test every indirect privilege escalation path:

- Create custom role containing protected permission.
- Assign protected custom role.
- Copy a privileged role.
- Bulk assign permissions.
- Change organizational responsibility.
- Change family or class assignment.
- Self-edit.
- Delegate permissions outside the actor's scope.
- Delegate a permission the actor cannot grant.
- Restore expired permission.
- Migration reintroducing revoked permissions.

Define protected invariants separately from ordinary locked permissions.

The deny exception for locked permissions must be limited, documented and explicitly tested.

Account suspension and organizational isolation must always take precedence.

## 203. Smart Permission Management UX

The system has many permissions.

Do not overwhelm non-technical church administrators with 104 raw switches.

Provide:

- Simple permission presets.
- Advanced mode.
- Module-based permission groups.
- Search.
- Effective permission explanation.
- Inherited permissions.
- Explicit grants.
- Explicit denials.
- Expiry.
- Scope preview.
- High-risk warnings.
- Change impact preview.
- Role comparison.
- Restore inherited value.

All administrators must see only actions they are permitted to manage.

Every important setting must remain customizable within its authorized scope.

## 204. Secure Account Recovery

Support account activation, password reset, suspension, reactivation and session revocation.

Recommended defaults for Product Owner review:

- Activation link: 72 hours.
- Password reset link: 30 minutes.
- Single use.
- Purpose-bound.
- Invalidated after successful use.
- Old link invalidated when replaced.
- Session revocation after password reset.
- No automatic login after password reset.
- Neutral response for forgotten passwords.

Allow authorized staff to issue or request links according to their scoped permissions.

Do not expose existing passwords.

For privileged accounts:

- No ordinary servant recovery.
- No password disclosure.
- No recovery based solely on an unverified phone number.
- Design a protected recovery workflow.

Provide two possible General Admin recovery paths:

1. A designated trusted backup administrator.
2. A documented offline emergency recovery procedure.

Avoid a permanent single-person recovery dependency.

Real identity verification, recovery secrets and production session security are deferred to production.

## 205. Closed Account Financial Settlement

Recommended policy for approval:

Closing an account must not automatically cancel or expire its accumulated tokens.

Separate account access from financial entitlement.

Provide:

- Active.
- Suspended.
- Closure requested.
- Settlement pending.
- Closed.

Preserve:

- Available balance.
- Reserved balance.
- Outstanding reconciliation.
- Payment obligations.
- Booking history.
- Financial ledger.

Before final closure, display a settlement summary.

Possible approved actions may include retaining the balance, or an authorized payout according to existing financial policy.

Do not automatically donate, transfer, refund or forfeit the balance.

Do not create a new unrestricted withdrawal mechanism.

Keep the settlement decision pending until the Product Owner approves the exact policy.

Preserve financial records while applying the appropriate privacy and retention policies to personal data.

## 206. Complete TOKEN Competition Hub

Build on the existing competition center.

The objective is a church-focused competition platform with capabilities beyond a traditional Kahoot-style quiz experience.

Retain TOKEN branding.

Integrate:

- TOKEN Daily.
- TOKEN Live.
- TOKEN Teams.
- Smart Practice.
- Bible Challenge.
- Question Bank.
- Smart Competition Assistant.
- Competition Calendar.
- Competition Analytics.

Use the existing centralized permission, notification, scoring and token engines.

Do not create disconnected duplicate competition modules.

## 207. Finish All Question Type Interfaces

Complete interactive authoring and participant interfaces for:

- Single choice.
- Multiple choice.
- True or false.
- Image questions.
- Ordering.
- Matching.
- Short text answer.
- Poll.
- Complete the verse.
- Audio questions.

Audio may remain a clearly labeled simulation during the Artifact phase.

Every scored question must have a valid model answer.

Polls are a separate unscored question type.

Polls must not affect accuracy, winner selection or token rewards.

Support:

- Answer preview.
- Question preview.
- Participant preview.
- Required answer validation.
- Editing.
- Duplication.
- Reordering.
- Import.
- Question bank reuse.
- Version history.

Do not mark engine-only question types as complete until their interactive interfaces are completed and tested.

## 208. Bible Challenge and Complete-the-Verse

Design a complete-the-verse question type.

Require:

- Approved Bible text source.
- Bible book.
- Chapter.
- Verse reference.
- Approved expected answer.
- Accepted answer variations where appropriate.
- Arabic text normalization.
- Human review.

The church must approve the exact Bible translation or licensed text source before production.

Do not fabricate verses.

Do not automatically classify theological answers as correct without an approved answer model.

Do not connect a real AI provider during the Artifact phase.

Use explicitly reviewed, legally usable demonstration content or placeholders.

## 209. Smart Competition Assistant

Improve the deterministic simulated assistant.

Design future capabilities for:

- Suggesting questions from approved lesson content.
- Suggesting difficulty.
- Detecting duplicate questions.
- Identifying ambiguous questions.
- Detecting missing model answers.
- Suggesting answer alternatives.
- Generating practice drafts.
- Preparing daily schedules.
- Identifying topic coverage gaps.
- Reviewing question quality.
- Explaining why a question needs revision.

Every suggested question must require human review.

AI must never publish competitions independently.

AI must never fabricate biblical quotations.

AI must never judge a member's faith, spirituality or personal worth.

Clearly label all simulated AI functionality.

## 210. Smart Learning Analytics

Provide authorized insights such as:

- Questions most frequently answered incorrectly.
- Average accuracy per question.
- Question difficulty indicators.
- Participation trends.
- Unanswered questions.
- Frequently confused topics.
- Suggested revision sessions.
- Suggested practice questions.

Members may see their own learning progress.

Staff may see authorized aggregated or scoped results.

Do not create spiritual scores.

Do not create a permanent individual ranking system.

Smart Practice must remain without tokens or public ranking unless separately approved.

## 211. TOKEN Live and Fair Competition

Retain and improve:

- Waiting room.
- Host controls.
- Countdown.
- Per-question timer.
- Start.
- Pause.
- Resume.
- Skip.
- Cancel.
- Reconnection.
- Answer lock.
- Late answer rejection.
- Results review.
- Result publication.
- Reward distribution.
- Regrading.

Recommended default duration: 20 seconds, configurable.

Recommended winner mode:

- Most correct answers.
- Lowest valid response time as a tie-breaker.
- Shared winners for genuine ties.

Support accuracy-only mode.

No participant with zero correct answers may win.

Freeze scoring configuration and eligible questions at competition start.

Keep simulated participants separate from real participant results.

Do not claim real multi-device synchronization.

Production requires authoritative server timing and idempotent answer submission.

## 212. TOKEN Teams

Provide both automatic and manual team formation.

Support:

- Automatic balanced assignment.
- Manual host selection.
- Drag or select members between teams.
- Team name.
- Team color.
- Participant preview.
- Team size warnings.
- Unassigned participant validation.

Freeze team assignments when the competition starts.

Document the chosen scoring method.

Show a preview comparing team sizes and scoring implications.

The original approved reward is 5 tokens per winning team member through the token rule engine.

The eligibility of absent or non-participating assigned members must be explicitly documented and approved.

Prevent duplicate rewards.

Practice team sessions must not grant real rewards.

## 213. Result Privacy and No Permanent Rankings

Remove permanent individual leaderboard screens.

Do not restore token-based member ranking under another name.

Allow:

- Personal results.
- Personal progress.
- Aggregate reports.
- Private staff results within authorized scope.
- Competition-specific winner announcements according to privacy policy.
- Optional consent-based winner display.

Members must not automatically see every participant's named results.

Separate permissions for:

- View own result.
- View scoped named results.
- View aggregate results.
- Publish results.
- Publish winners.
- Regrade.
- Distribute rewards.
- Export results.

Viewing a result must never grant publishing or financial permissions.

## 214. Token Engine and Financial Integrity

Preserve original token rules and approved limits.

Do not introduce new earning values without an approved configurable rule.

Review:

- Rule versioning.
- Effective dates.
- Church, family and class precedence.
- Disabled rules.
- Zero-value rules.
- Partial scope overlaps.
- Duplicate reward prevention by source.
- Daily, weekly, monthly and annual caps.
- Reservations.
- Refunds.
- Financial corrections.
- Reconciliation.
- Budget warnings.

A finalized financial transaction must never be silently edited or deleted.

Use exact reversal and reconciliation.

Never silently create a negative available balance.

Add tests for reserved balances and already-spent rewards during competition regrading.

## 215. Shorebird and Critical Operation Protection

Complete the update management simulation.

The 0.11.0 report states that the competition-update protection requirement was tested indirectly through a payment scenario.

Indirect coverage is insufficient for final acceptance.

Add separate tests for:

1. Active daily competition.
2. Active live competition as host.
3. Active live competition as participant.
4. Active attendance scanning.
5. Offline attendance queue.
6. Payment evidence upload.
7. Booking submission.
8. Unsaved profile.
9. Unsaved competition draft.
10. Safe update after operation completion.

Do not restart the application in the middle of a critical operation.

Preserve drafts and pending transactions.

Distinguish urgent security-related minimum-version restrictions from optional UI or feature updates.

Real Shorebird behavior must later be validated using signed production-compatible Flutter builds.

## 216. Database-First Data Center

The Product Owner's preferred operational model is to populate the central database with existing youth data.

Do not make Excel a mandatory source or operational database.

Design a production migration contract for:

- Existing structured database records.
- Stable member identifiers.
- Family and class mapping.
- Guardian information.
- Existing telephone numbers.
- Addresses.
- Locations.
- Account creation.
- Bulk activation invitations.

The future backend must expose secure administrative onboarding operations rather than giving application users raw database credentials.

Test:

- Existing record matching.
- Cross-family update refusal.
- Duplicate source ID.
- Shared guardian telephone.
- Partial import failure.
- Import retry.
- Duplicate account creation.
- Import preview.
- Audit history.
- No wallet reset.

Support filtered exports and WhatsApp invitation preparation from the imported records.

## 217. Final Mobile UX Audit

The Product Owner primarily reviews the application from a mobile phone.

Do not design administrative screens as desktop tables compressed onto a phone.

Review every applicable screen for:

- 320 px.
- 360 px.
- 390 px.
- 430 px.
- 768 px.
- Portrait.
- Landscape.
- RTL.
- Light theme.
- Dark theme.
- Large text.
- Keyboard visible.
- Safe area.
- Touch targets.
- Horizontal overflow.
- Long Arabic names.
- Long error messages.
- Large datasets.

Retain consistent TOKEN visual identity.

Use burgundy, gold and the approved church-compatible color palette.

Review every screen for:

- Spinner.
- Skeleton loader.
- Button loading state.
- Disabled state.
- Empty state.
- Success state.
- Error state.
- Retry state.
- Offline state.
- Permission denied.
- Confirmation.
- Unsaved changes.
- Sound feedback where appropriate.

Generate visual review evidence.

Clearly distinguish automated viewport checks from real-device manual review.

## 218. Product Decisions D1–D44

Update PRODUCT_DECISIONS.md.

The following are recommended defaults for Product Owner review, not implicit final approval:

- 72-hour activation.
- 30-minute password reset.
- 20-second live question duration.
- Accuracy-first winner mode.
- Shared genuine ties.
- Configurable automatic or reviewed result publication.
- Full cash payment for exempted members by default.
- Voluntary tokens only when enabled.
- No automatic balance forfeiture.
- Automatic and manual team selection.
- Approved-source complete-the-verse questions.
- Private named results by default.
- No permanent member ranking.
- Protected General Admin recovery.
- Reading completion bonus disabled by default.

Retain all previously confirmed Product Owner decisions.

Do not silently convert suggested decisions into confirmed decisions.

Where any recommendation conflicts with an existing confirmed requirement, preserve the confirmed requirement and document the conflict.

Create an easy Arabic Product Owner decision center inside the prototype.

The center must provide:

- Decision title.
- Plain Arabic explanation.
- Current behavior.
- Alternatives.
- Recommended default.
- Impact.
- Approval status.
- Approve.
- Reject.
- Request modification.

Distinguish demonstration approvals from final external Product Owner sign-off.

## 219. Mandatory Regression and Independent Verification

Reproduce the 0.11.0 baseline.

Run all previous 613 checks or their documented legitimate successors.

Do not weaken previous tests.

Add separate tests for:

- Contradictory resource identifiers.
- Missing resource scope.
- Unknown resource IDs.
- Families without classes.
- Custom role privilege escalation.
- Protected permission delegation.
- Session invalidation.
- General Admin recovery states.
- All question type interfaces.
- Poll scoring exclusion.
- Manual team creation.
- Team assignment freezing.
- Result privacy.
- Closed account balance preservation.
- Direct competition update deferral.
- Database-first onboarding.
- Bulk invitation protection.
- Sensitive location access.
- Export authorization.

Do not report a coverage area as passing through an unrelated indirect test.

Separate:

- Unit and logic tests.
- UI tests.
- Mutation tests.
- Integration simulations.
- Migration tests.
- Manual visual review.
- Production-only tests.

Generate SHA-256 hashes for the tested release and published build.

Verify that the tested artifact and deployed artifact correspond to the same build.

Add a reproducible CI validation workflow without breaking the existing Pages deployment workflow.

Do not claim tests executed if they did not execute.

## 220. Release Deliverables and Final Approval Gate

Publish the next meaningful prototype milestone as TOKEN 0.12.0 or later if appropriate.

Use the same repository, main branch and GitHub Pages deployment.

Deliver:

- Source code.
- Tests.
- Build instructions.
- Complete requirements index.
- Recovered requirements scope.
- Updated product decisions.
- Screen inventory.
- Permission matrix.
- Acceptance matrix.
- Financial integrity report.
- Authorization audit.
- Competition coverage report.
- Mobile review guide.
- Known limitations.
- Production integration backlog.
- Migration considerations.
- Actual test logs.
- Actual deployment status.

Create a single design readiness report:

docs/DESIGN_READINESS_REPORT.md

For each requirement distinguish:

- Implemented and tested.
- Implemented but awaiting visual approval.
- Partially implemented.
- Missing.
- Policy awaiting approval.
- Production-only integration.

Do not declare the prototype fully approved.

Do not declare all requirements complete merely because existing automated tests pass.

Do not start Flutter production implementation.

Do not select the production backend framework or database engine without Product Owner approval.

Do not connect real external providers.

Do not use real children’s data in the public prototype.

The final design approval requires explicit Product Owner acceptance.

Continue with the existing TOKEN Artifact and produce a complete, accurate and reproducible release report.
# Final Completion Specification — Sections 136–160

> Source: `attachment.txt` (provided by the Product Owner). Copied verbatim below. Do not edit the original text; record changes in later addenda or in `PRODUCT_DECISIONS.md`.

---

TOKEN — FINAL PROTOTYPE COMPLETION MASTER PROMPT

Sections 136–160

Synchronized Live Competitions, Remaining Requirements, Full Product Audit and Production Readiness Design

---

136. YOUR ROLE AND MISSION

Act as an integrated senior product development team consisting of:

- Principal Solution Architect.
- Senior Product Manager.
- Business Analyst.
- Flutter Mobile Architect.
- UI/UX Designer.
- Interaction and Motion Designer.
- Security Architect.
- Financial Systems Architect.
- Database Architect.
- QA Automation Engineer.
- Release Engineer.

Your mission is to complete the entire TOKEN interactive prototype, close all outstanding product requirements, integrate all modules consistently, and prepare the product for final owner review.

Do not limit this iteration to competitions.

Perform a complete review of the existing application, previous requirements, stakeholder feedback, voice transcript requirements, implementation reports, and outstanding gaps.

The objective is to reach a complete, coherent, testable interactive product design before starting real production development.

---

137. MANDATORY PROJECT CONTINUITY

The last reported prototype version is TOKEN 0.9.0.

Reported commit:

e1ef8cced7f31243757dbc40bf5efe7e5e518e35

Repository:

https://github.com/ibrahimsedhom/token-app

Branch:

main

Deployment:

https://ibrahimsedhom.github.io/token-app/

Inspect the actual latest repository version before modifying anything.

Continue using the existing interactive Artifact.

Do not create a separate replacement application.

Preserve all requirements from:

- The original TOKEN requirements document.
- Master Specification sections 1–83.
- Mobile architecture and integrations sections 84–101.
- Member exceptions sections 102–115.
- Flexible hierarchy and stakeholder feedback sections 116–135.
- This final completion specification, sections 136–160.

The latest explicit Product Owner decisions override conflicting earlier assumptions.

Create and maintain a consolidated specification in:

docs/TOKEN_MASTER_SPEC.md

Also maintain:

- docs/REQUIREMENTS_TRACEABILITY.md
- docs/PRODUCT_GAPS.md
- docs/PERMISSIONS_MATRIX.md
- docs/SCREEN_INVENTORY.md
- docs/TEST_REPORT.md
- docs/PRODUCTION_ARCHITECTURE.md
- docs/PRODUCT_DECISIONS.md

Preserve original requirement references.

If an earlier requirement is unavailable in your current context, identify it explicitly instead of inventing it or claiming full coverage.

---

138. DESIGN-FIRST BOUNDARY

We are still completing the interactive design.

Do not start:

- Real Flutter application development.
- Real backend implementation.
- Production database implementation.
- Real payment integration.
- Real authentication infrastructure.
- Real Google Maps API integration.
- Real Firebase infrastructure.
- Real WhatsApp Business API integration.
- Real Shorebird release infrastructure.

Design and simulate all required user experiences in the current Artifact.

Where a browser-based simulation is possible, make it genuinely interactive.

Where production infrastructure is required, clearly label the simulated behavior.

Never claim that browser-local behavior represents actual multi-device production synchronization.

Continue through the outstanding prototype stages without requiring a new prompt for every module.

Record unresolved business decisions with configurable prototype defaults for owner review.

Final production development requires separate explicit Product Owner approval.

---

139. PRODUCT SCOPE — ONE CHURCH

TOKEN serves the entire Saint Demiana Church:

كنيسة القديسة دميانة

The product is not limited to the graduates' meeting.

Every church meeting or ministry may be represented as a Family / Service.

Examples:

- أسرة ابتدائي.
- أسرة إعدادي.
- أسرة ثانوي.
- أسرة جامعة.
- أسرة خريجين.
- أسرة شباب.

All family names must be configurable.

Family and Service are the same organizational entity.

One running application represents one church.

Do not implement:

- Multi-tenant SaaS.
- Church switching.
- Tenant switching.
- Multiple churches in the same running application.
- A platform administrator managing multiple churches.

The future shared codebase may be independently deployed for another church.

Each separate church deployment may have its own backend, database, mobile build configuration and external service configuration.

Preserve configurable church identity.

---

140. FULL ORGANIZATIONAL HIERARCHY REVIEW

Preserve and verify the flexible hierarchy implemented in version 0.9.0.

Support:

- General Service Admin — أمين عام خدمات الكنيسة.
- Family Admin — أمين الأسرة.
- Optional Class Admin — أمين الفصل.
- Optional Servants Coordinator — أمين الخدام.
- Servant — الخادم.
- Member — المخدوم.

Each family may use:

- Classes with Class Admins.
- Classes without Class Admins.
- No classes.
- A Servants Coordinator.
- Class Admins and Servants Coordinator simultaneously.
- Additional authorized custom responsibilities.

Organizational entities and user roles must remain separate concepts.

Verify that administrators can add, assign, edit, deactivate, replace and safely archive applicable roles and assignments.

Do not delete accounts, wallets or historical records when changing organizational structure.

Ensure all pending requests are rerouted to the correct authorized responsible person.

Proposed Servants Coordinator defaults

Allow:

- Viewing authorized family servants.
- Reviewing servant assignments.
- Coordinating tasks.
- Following up on servant participation.
- Organizing servant meetings.
- Requesting assignment changes.
- Viewing appropriate servant reports.

Allow direct assignment management only with explicit delegated authority.

Do not automatically grant financial authority, unrestricted member administration or permission escalation.

---

141. COMPLETE USER-LEVEL PERMISSIONS

Close the outstanding individual permission management gap.

Create a complete permissions center:

الأدوار والصلاحيات

Support:

- Role templates.
- Custom roles.
- Responsibility bundles.
- Individual user permission overrides.
- Assignment-level permission overrides.
- Scope-specific permissions.
- Temporary permissions.
- Permission expiry.
- Explicit Allow.
- Explicit Deny.
- Inherited permissions.
- Permission change history.

Provide a simple three-state control for each permission:

- موروثة من الدور.
- سماح.
- منع.

Display the effective permissions of each account and explain their sources.

Use deterministic permission precedence.

Explicit Deny must override ordinary Allow.

Protected church-wide policies and scope restrictions cannot be bypassed by lower-level permissions.

Prevent:

- Self-escalation.
- Unauthorized cross-family access.
- Unauthorized financial access.
- Delegation beyond the administrator's own authority.
- Removal of the last active General Admin.

Validate permissions at navigation, data visibility and simulated mutation levels.

Every financial operation must require appropriate financial permission.

Provide before/after permission previews and audit records.

Include role-based demo accounts for testing.

---

142. REGISTRATION AND ATTENDANCE FINALIZATION

Preserve the member registration approval workflow from the stakeholder voice requirements.

Use the following proposed configurable defaults:

- Member registration requires approval by default.
- If a Class Admin exists, route the request to the Class Admin.
- Otherwise, route it to the authorized Family Admin.
- Authorized direct registration may be enabled for individual families.
- A pending member cannot use an unapproved account.
- Duplicate approval must not create duplicate accounts.

Complete the missing attendance session creation experience.

Authorized users must be able to:

- Create attendance sessions.
- Select activity type.
- Select eligible families and classes.
- Select date and time.
- Select the applicable reward rule.
- Configure opening and closing times.
- Open a session.
- Close a session.
- View attendance.
- Register attendance manually.
- Simulate QR attendance.
- Correct attendance.
- Cancel incorrect attendance.
- Review correction history.

Preserve the stakeholder requirement:

The servant must be able to easily find and cancel incorrectly recorded attendance.

The reason is mandatory.

Use the exact original token transaction for any reversal.

Recalculate affected attendance statistics, streaks, eligibility and reward entitlements.

Suggested default direct correction window:

48 hours, provided the session remains open and the user has permission.

Corrections after session closure or expiry of the correction window require authorized approval.

Make the policy configurable.

If tokens have already been spent or reserved, preserve the existing reconciliation workflow.

The Family Admin may review and request settlement.

Final waiver of outstanding financial liability requires the General Admin or explicitly delegated financial authority.

Never silently delete financial history or create an invalid available balance.

---

143. MEMBER EXCEPTIONS — FINAL REVIEW

Preserve the implemented exception section inside the member profile.

Arabic name:

الاستثناءات وشروط الاشتراك

The original stakeholder requirement is:

Some members serve in another church meeting at the same time, so they cannot attend regularly or earn enough tokens.

They must be able to participate in eligible trips by paying the entire price in cash.

Support:

- Attendance eligibility exemption.
- Mandatory token contribution exemption.
- Permanent exceptions.
- Temporary exceptions.
- Event-specific exceptions.
- Reason.
- Confidential notes.
- Expiry.
- Approval.
- Revocation.
- Exception history.
- Bulk management.

Review the exception behavior with the new hierarchy and individual permission overrides.

Proposed policy for owner review:

An exempted member has zero mandatory token contribution.

Allow the member to voluntarily use available tokens if the authorized policy permits it.

Example:

Trip price: EGP 800.

Standard member:

Minimum token contribution: 200 tokens when the configured minimum is 25%.

Exempted member:

Required tokens: zero.

Possible payment combinations when voluntary token use is enabled:

- 0 tokens + EGP 800 cash.
- 100 tokens + EGP 700 cash.
- 200 tokens + EGP 600 cash.

Never deduct tokens automatically from an exempted member.

Allow the Family Admin to grant exceptions within delegated authority.

Ordinary servants request exceptions unless explicitly authorized.

Exceptions must not bypass capacity, registration deadlines, payment verification, suspension or organizational eligibility.

Do not create fictional attendance or unearned token rewards.

Preserve confirmed bookings and historical eligibility decisions.

---

144. COMPLETE VERSIONED TOKEN RULE ENGINE

Close the remaining dynamic reward rules gap.

Create:

قواعد اكتساب التوكن

Allow authorized administrators to create, edit, duplicate, activate, deactivate and version reward rules.

Do not restrict the application to hardcoded reward amounts.

Each rule may contain:

- Rule name.
- Activity type.
- Applicable families.
- Applicable classes.
- Eligibility conditions.
- Token amount.
- Calculation method.
- Effective start date.
- Effective end date.
- Daily limit.
- Weekly limit.
- Monthly limit.
- Annual limit.
- Frequency restriction.
- Approval requirements.
- Applicable rule version.
- Status.
- Audit history.

Preserve all approved original reward rules.

Original baseline requirements include:

- Vespers: 15 tokens.
- Weekly meeting: 15 tokens by 7 PM, 8 tokens afterward.
- Liturgy: 15 tokens.
- Bible participation: configurable 5–10 tokens, with the original weekly cap of 10.
- Special meeting: 5 tokens.
- Initiative: 20 tokens, twice monthly.
- Inviting an absent friend: 20 tokens for each eligible participant, once monthly, after confirmed return.
- Monthly consistency: 25 tokens when the weekly requirement is fulfilled.
- Retreat: 50 tokens quarterly.
- Conference: 30 tokens.
- Competition winning team: 5 tokens per eligible member.
- Streak milestones: 20, 35 and 50 tokens at 4, 8 and 12 weeks respectively, according to the original milestone policy.

Preserve the original configurable annual earning cap.

The original baseline is approximately 4,000 tokens annually.

Do not confuse annual earning limits with balance expiration.

Tokens accumulate without expiry.

One token equals one Egyptian pound under the current product requirements.

Do not permit transfers between member wallets.

All reward-producing modules must use the same rule engine.

Store the applicable rule version with each reward transaction.

Rule changes apply prospectively unless an authorized correction explicitly requires recalculation.

Provide an interactive rule simulator showing the expected token result before activation.

Prevent duplicate rewards and conflicting rules.

---

145. UNIFIED SMART COMPETITION CENTER

Create a comprehensive competition module:

مركز المسابقات

Support two primary competition modes.

Mode 1: Daily Quiz

Preserve the existing daily competition functionality.

Default schedule:

10:00 PM to 11:00 PM, Africa/Cairo.

Each family can configure its own schedule.

Preserve:

- Question bank.
- Preparation wizard.
- Mandatory model answers.
- Question import.
- Separate answer key import.
- Automatic grading.
- Autosave.
- Automatic submission.
- Scheduled publishing.
- Reward rules.
- Result correction and version history.

Mode 2: TOKEN Live

Arabic name:

المسابقة المباشرة

Create a synchronized competition experience inspired by the positive interactive aspects of Kahoot, but fully integrated into TOKEN.

Do not copy Kahoot branding or require an external Kahoot account.

Do not require an external application.

Do not require QR scanning.

Do not require a Game PIN.

All participants already have authenticated TOKEN accounts.

Use the existing family, class, account and permission information to determine participation eligibility.

Both competition modes must share the existing question bank, grading engine, permission system and token engine.

Do not create duplicate incompatible competition subsystems.

---

146. LIVE COMPETITION CREATION WIZARD

Create a modern guided wizard for live competitions.

Step 1 — Basic information

- Competition title.
- Description.
- Cover image.
- Competition category.
- Responsible servant.
- Eligible families.
- Eligible classes.
- Target participants.

Step 2 — Schedule

- Date.
- Start time.
- End conditions.
- Time zone.
- Waiting-room opening time.
- Reminder timing.
- Late joining policy.

Step 3 — Questions

- Create questions manually.
- Select questions from the shared question bank.
- Import questions.
- Import separate answer key.
- Edit and validate questions.
- Reorder questions.
- Preview questions.

Step 4 — Timing

- Default question duration.
- Individual question duration.
- Transition duration.
- Answer reveal duration.
- Countdown duration.
- Automatic or authorized host-controlled progression.

Provide suggested question times:

- 10 seconds.
- 15 seconds.
- 20 seconds.
- 30 seconds.
- 45 seconds.
- 60 seconds.
- Custom duration.

Step 5 — Results and rewards

- Question points.
- Correct answer scoring.
- Tie-breaking policy.
- Winner reward.
- Optional participation reward if authorized.
- Reward rule version.
- Reward cap preview.
- Result visibility.
- Winner celebration settings.

Step 6 — Review and publish

- Full competition preview.
- Participant eligibility preview.
- Model answer validation.
- Timing validation.
- Reward validation.
- Permission validation.
- Scheduling validation.
- Save draft.
- Submit for review.
- Approve.
- Publish.

Publishing must be blocked if any question does not have a valid model answer.

---

147. SYNCHRONIZED LIVE COMPETITION LIFECYCLE

Implement a clearly defined competition state machine.

States:

- Draft.
- Pending Review.
- Approved.
- Scheduled.
- Waiting Room Open.
- Starting Countdown.
- Live.
- Paused, when authorized.
- Grading.
- Finished.
- Results Published.
- Cancelled.
- Archived.

Provide configurable automatic transitions.

The primary Product Owner requirement is:

Everyone opens TOKEN at the scheduled time and answers the same question simultaneously.

Every question has a separate timer.

When the time expires, answers for that question are locked.

After the configured transition, the next question opens for everyone.

Participants must not control individual question progression.

A participant answering early must wait for the common question window to finish.

A participant must not see the next question ahead of others.

Do not expose model answers while the question is accepting answers.

Design the future system to use server-authoritative timing.

The production mobile clock must not determine the actual answer deadline.

Design a reliable future real-time synchronization model using an appropriate real-time transport.

Actual server synchronization is deferred to production.

The Artifact must provide a functional simulated competition clock and multiple simulated participants.

Clearly label the simulation.

---

148. LIVE COMPETITION PARTICIPANT EXPERIENCE

Create a premium mobile-first participant experience.

Screens:

1. Upcoming competitions.
2. Competition details.
3. Join competition.
4. Waiting room.
5. Starting countdown.
6. Active question.
7. Answer submitted.
8. Waiting for the next question.
9. Answer feedback.
10. Reconnecting.
11. Competition finished.
12. Personal result.
13. Winner celebration.
14. Competition history.

The waiting room should display:

- Competition name.
- Start time.
- Participant's own profile.
- Number of joined participants.
- Countdown.
- Connection status.
- Friendly encouragement.

The active question screen should display:

- Question number.
- Total number of questions.
- Question text.
- Optional question image.
- Large answer cards.
- Remaining time.
- Clear submission status.

Use attractive answer colors and distinguishable shapes.

Do not rely on color alone.

Arabic RTL must remain correct.

On selecting an answer:

- Save the answer.
- Show confirmation.
- Prevent accidental duplicate submission.
- Lock the final answer according to the configured policy.
- Wait for the synchronized transition.

If the participant does not answer before expiry:

- Record the question as unanswered.
- Continue to the next question with everyone.

Support reconnection without allowing extra time, duplicate attempts or access to future questions.

---

149. LIVE COMPETITION HOST CONTROL CENTER

Create a dedicated screen for authorized competition hosts:

إدارة المسابقة المباشرة

Include:

- Scheduled start.
- Current state.
- Waiting room participants.
- Connected participants.
- Disconnected participants.
- Current question.
- Question timer.
- Answer submission count.
- Overall progress.
- Connection health simulation.
- Competition event history.

Provide authorized controls:

- Open waiting room.
- Start competition.
- Pause where permitted.
- Resume.
- Skip an invalid question with a recorded reason.
- Cancel competition with confirmation.
- Finish competition.
- Publish results.

Manual controls must affect all simulated participants consistently.

Do not allow unauthorized hosts to manipulate individual participant scores.

Skipping a question must apply the same rule to all participants.

Do not expose individual answers publicly during the active question.

Preserve the separation between competition preparation, approval, publication and hosting permissions.

---

150. AUTOMATIC GRADING AND FAIR WINNER SELECTION

Every question must contain a valid model answer.

For the initial Live mode, support single-answer multiple-choice questions reliably.

Additional automatically gradable question types may be supported where validated.

Use the shared deterministic grading engine.

Recommended default winner selection:

1. Highest number of correct answers.
2. Lowest total accepted response time for correctly answered questions.
3. Shared winning position if still exactly tied.

Do not prioritize fast incorrect answers over accurate answers.

Display the scoring policy clearly before the competition begins.

For optional weighted questions, define and disclose the alternative scoring rules explicitly.

Use configurable points for the competition.

Competition points and wallet tokens are different concepts.

A competition score must not automatically become an equivalent number of tokens.

Use the approved token reward engine.

Prevent:

- Multiple reward transactions for the same participant and competition.
- Duplicate attempts.
- Duplicate submissions.
- Answers after question expiry.
- Unauthorized score manipulation.
- Early access to model answers.
- Extra time through reconnection.

Avoid using public failure rankings.

Personal results may be viewed privately.

Authorized competition managers may access detailed results.

---

151. WINNER CELEBRATION AND SMART ANIMATION

Create a memorable winner experience inside TOKEN.

The Product Owner explicitly requests:

- Arabic congratulations.
- Animated celebration.
- Confetti.
- Animated stickers.
- Attractive visual effects.
- A clear indication that the participant has won.

Example Arabic messages:

- ألف مبروك! أنت فائز في مسابقة النهارده.
- برافو عليك يا بطل!
- إجاباتك كانت رائعة.
- مبروك مكافأة التوكن.
- ربنا يفرح قلبك دايمًا.

Design:

- Animated trophy.
- Celebration badge.
- Confetti particles.
- Stars and sticker bursts.
- Smooth entrance transitions.
- Animated score counter.
- Animated token reward when applicable.
- Optional celebration sound.
- Optional haptic feedback.
- Reduced-motion mode.
- Replay celebration action.

Make browser-supported animations actually work in the Artifact.

For non-winning participants, provide a positive participation experience without humiliation or negative labels.

Example:

شكرًا لمشاركتك الجميلة، مستنيينك في المسابقة الجاية.

Do not announce victory to participants who have not won.

Do not grant unconfigured rewards.

Show the actual result and actual applicable token reward.

---

152. COMPETITION RESULTS AND FAMILY SETTINGS

Create separate competition settings for each family.

Support:

- Daily competition enabled.
- Live competition enabled.
- Daily competition schedule.
- Default question duration.
- Default transition duration.
- Late joining policy.
- Reconnection policy.
- Answer reveal policy.
- Automatic result publishing.
- Manual review before result publishing.
- Competition reward rules.
- Winner celebration settings.
- Notification reminders.
- Sound and motion preferences.

For daily competitions, preserve the existing default:

Model answers appear only after the competition closes for everyone.

For Live competitions:

Answers may be revealed after the corresponding question closes for everyone, according to the configured policy.

Never reveal answers while submissions are still accepted.

Distinguish between:

- Individual personal result.
- Winner announcement for a specific competition.
- Authorized competition result report.
- Permanent individual ranking.

The Product Owner previously requested removal of permanent individual leaderboards.

Do not reintroduce a global ranking based on token balance or member performance.

A specific Live competition may announce its winner or joint winners.

Do not create a permanent public ranking of children.

Support controlled regrading and token reward corrections using auditable reversal transactions.

---

153. COMPLETE BIBLE READING AND SPIRITUAL PARTICIPATION

Close the outstanding Bible reading plans requirement.

Create:

خطط قراءة الكتاب المقدس

Support:

- Daily reading plans.
- Weekly reading plans.
- Monthly reading plans.
- Family-specific plans.
- Class-specific plans.
- Configurable reading schedules.
- Bible references.
- Authorized content.
- Optional reading images.
- Reading completion.
- Personal reading progress.
- Reminders.
- Optional questions.
- Required model answers for automatically graded questions.
- Authorized participation validation.
- Applicable token reward rules.

Preserve the church's spiritual and pastoral context.

Do not rank members by spirituality.

Do not use AI to judge spiritual commitment, faith or personal worth.

Keep sensitive pastoral records private.

Preserve the original Bible participation limits.

Review the original pastoral follow-up workflow, absence alerts, servant escalation and authorized follow-up records.

Preserve human-centered pastoral care.

---

154. ADDRESS AND GOOGLE MAPS EXPERIENCE

Implement the outstanding prototype requirements from sections 84–101.

Extend member and servant profiles with:

- Governorate.
- City.
- District.
- Street.
- Building number.
- Floor.
- Apartment.
- Nearby landmark.
- Address notes.
- Latitude.
- Longitude.
- Optional Google Place ID.
- Google Maps location link.

Support:

- Select location on map.
- Search address.
- Simulate current location.
- Move map pin.
- Paste location link.
- Save coordinates.
- Edit location.
- Remove optional location.
- Open authorized saved location in Google Maps.

Design permission denied, location unavailable, loading and offline states.

Create a complete interactive map simulation using fictional locations.

Allow a textual address without map coordinates.

Integrate authorized location access with pastoral visits.

Do not implement continuous member tracking.

Do not expose minors' addresses publicly.

Do not use real personal location information in the public prototype.

Actual Google Maps SDK integration will occur during Flutter production development.

---

155. CENTRAL DATABASE ONBOARDING AND BULK ACCOUNTS

The Product Owner explicitly requested onboarding all existing children's data through the database.

Do not make Excel the operational data source.

Design a centralized data management module:

مركز إدارة البيانات

The future production database is the authoritative data source.

Support an authorized migration workflow from existing structured database records.

Design and simulate:

- Existing database source selection.
- Source field mapping.
- Record validation.
- Duplicate detection.
- Existing account detection.
- Family assignment.
- Class assignment.
- Guardian information.
- Address information.
- Missing information review.
- Bulk insertion.
- Controlled updates.
- Import preview.
- Import confirmation.
- Import results.
- Error reporting.
- Safe retry.

Use fictional structured data fixtures in the Artifact.

Do not connect to a real database now.

Do not require the Product Owner to manually enter all children again.

Do not require Excel for database onboarding.

Structured file formats may remain optional utilities, but the primary migration design must support existing database records.

Create bulk account provisioning for:

- Selected members.
- Entire class.
- Entire family.
- All eligible members.

Generate unique usernames and prepare secure account activation invitations.

Do not duplicate existing accounts.

Preserve member history and wallets.

---

156. WHATSAPP COMMUNICATION AND DATA EXPORT

Complete the account invitation and communication module.

Create:

مركز إرسال الدعوات والواتساب

Support:

- Individual invitation.
- Selected recipient invitations.
- Class invitations.
- Family invitations.
- Member or guardian recipients.
- Personalized message templates.
- Username.
- Account activation instructions.
- Secure activation link.
- Android application link.
- iOS application link.
- Message preview.
- Copy message.
- Manual WhatsApp sharing.
- Simulated bulk sending.
- Failed recipient review.
- Retry.
- Invitation status tracking.
- Account activation status tracking.

Distinguish manual sharing from actual API-based delivery.

Do not claim that opening WhatsApp proves successful delivery.

Production bulk sending will use an approved WhatsApp Business integration.

Prefer single-use, expiring activation links instead of reusable plaintext passwords.

If temporary credentials are needed, require password change at first login.

Never export plaintext production passwords.

Complete authorized data extraction and export.

Support:

- Member directories.
- Servant directories.
- Family directories.
- Class reports.
- Attendance reports.
- Account activation reports.
- Invitation status reports.
- Competition results.
- Token reports.
- Authorized financial reports.

Provide filters, field selection and export previews.

Support practical CSV, printable PDF and appropriate technical structured exports.

Provide a working clipboard fallback when downloads are unavailable inside the Artifact.

Test actual downloads on GitHub Pages where possible.

Audit sensitive exports.

---

157. FLUTTER, FIREBASE AND SHOREBIRD DESIGN

Preserve the confirmed future mobile architecture.

The production application will use:

- Flutter.
- Dart.
- Android.
- iOS.
- A shared mobile codebase.
- A centralized Backend API.
- A centralized production database.
- Firebase Cloud Messaging.
- APNs integration for iOS.
- Shorebird Code Push.
- Google Maps.
- Approved WhatsApp Business integration.

The exact backend framework and database engine remain subject to later technical approval.

Notifications

Design and simulate:

- Notification permission request.
- Permission denied.
- Device registration.
- Foreground notification.
- Background notification.
- Notification center.
- Unread badges.
- Notification sounds.
- Notification preferences.
- Deep linking.
- Multiple devices.
- Device logout.

Notification categories must include:

- Daily competition reminders.
- Live competition reminders.
- Live competition starting.
- Competition results.
- Winner notification.
- Attendance confirmation.
- Token rewards.
- Trip booking.
- Payment status.
- Registration approval.
- Attendance correction.
- Pastoral follow-up.
- Exception expiry.
- Church announcements.
- Application updates.

Do not expose confidential details on lock-screen previews.

Revalidate permissions when opening notifications.

Shorebird

Design the complete application update experience:

- Check for updates.
- No update available.
- Update available.
- Downloading.
- Update ready.
- Restart required.
- Optional update.
- Minimum supported version enforcement.
- Store update required.
- Update failure.
- Retry.
- Release history.

Shorebird should support eligible Dart updates without a new store submission for every compatible change.

Do not claim that all native, dependency, asset or platform changes can be distributed through Shorebird.

Initial application releases and incompatible changes may require Google Play and Apple App Store releases.

Do not interrupt an active competition, attendance session, payment submission or unsaved form for an optional update.

Create an application version management screen.

Technical release permissions must remain separate from ordinary church administration.

The prototype must simulate these experiences without publishing real mobile builds or OTA patches.

---

158. COMPLETE APPLICATION-WIDE FINANCIAL AND UX AUDIT

Review the original requirements and all existing modules.

Financial review must include:

- Wallet.
- Token ledger.
- Reward rules.
- Annual earning caps.
- Token reservations.
- Available balance.
- Trips.
- Activities.
- Minimum token contribution.
- Exceptions.
- Cash payments.
- Payment approval.
- Designated collectors.
- Payment deadlines.
- Waiting lists.
- Capacity.
- Class quotas.
- Booking cancellation.
- Refunds.
- No-show handling.
- Withdrawal requests.
- Financial reconciliation.
- Budget management.
- Budget alerts.

Preserve the original financial requirements unless explicitly superseded.

These include:

- Tokens do not expire.
- No member-to-member token transfers.
- Default trip minimum token contribution of 25%, configurable according to approved rules.
- Quarterly withdrawals subject to the original minimum of 1,000 tokens and approval policies.
- Original expected annual budget of EGP 200,000.
- Original budget ceiling of EGP 300,000.
- Budget alerts at 70% and 90%.

Confirm that all applicable original conditions remain implemented.

Preserve the official booking lifecycle states:

- Pending Payment.
- Partially Paid.
- Confirmed.
- Waitlisted.
- Cancelled.
- Refunded.
- Attended.
- No Show.

Keep payment approval status separate from booking lifecycle status.

Complete screen review

Review every screen and navigation menu for every role.

Verify all applicable:

- Add.
- Edit.
- View details.
- Delete where safe.
- Archive where appropriate.
- Search.
- Filters.
- Sorting.
- Pagination.
- Bulk operations.
- Export.
- Save.
- Cancel.
- Back navigation.
- Validation.
- Permission restrictions.

Do not hard-delete historical financial, attendance, approval or audit records.

Interaction design review

Preserve the existing TOKEN brand and church identity.

Use:

- Burgundy and gold.
- Arabic RTL.
- Mobile-first layouts.
- Light and dark modes.
- Profile photos.
- Church and family logos.
- Event covers.
- Appropriate animations.
- Skeleton loading.
- Button spinners.
- Page loading.
- Success feedback.
- Error feedback.
- Empty states.
- Offline states.
- Permission-denied states.
- Confirmation dialogs.

Provide user-configurable sound settings.

Support optional sounds for:

- Notifications.
- Successful attendance.
- Incorrect attendance.
- Token rewards.
- Competition countdown.
- Question submission.
- Competition victory.
- Errors.

Avoid compulsory background music.

All visible buttons and settings must perform their advertised simulated behavior.

Remove misleading placeholder controls.

---

159. COMPLETE ACCEPTANCE TESTING AND GAP CLOSURE

Before starting the remaining implementation, create a gap analysis covering sections 1–160.

For each requirement, record:

- Requirement ID.
- Source section.
- Requirement description.
- Relevant role.
- Relevant screen.
- Existing implementation.
- Missing behavior.
- Acceptance criteria.
- Test evidence.
- Current status.
- Outstanding owner decision.
- Production dependency.

Use statuses:

- Implemented and tested.
- Implemented, awaiting owner review.
- Partially implemented.
- Missing.
- Proposed policy.
- Intentionally deferred to production.

Do not classify a feature as fully implemented merely because a screen exists.

Mandatory testing

Test all previous regression suites.

Also test:

1. Individual permission Allow.
2. Individual permission Deny.
3. Cross-family isolation.
4. Optional Class Admin.
5. Optional Servants Coordinator.
6. Registration approval routing.
7. Registration fallback.
8. Attendance session creation.
9. Incorrect attendance cancellation.
10. Correct original token reversal.
11. Spent token reconciliation.
12. Member-level booking exemption.
13. Voluntary token use when permitted.
14. Versioned reward rules.
15. Rule effective dates.
16. Rule caps.
17. Bible reading completion.
18. Daily competition scheduling.
19. Family-specific competition settings.
20. Live competition creation.
21. Missing model answer blocking publication.
22. Waiting room.
23. Synchronized simulated start.
24. Per-question timer.
25. Answer submission lock.
26. Late answer rejection.
27. Unanswered question.
28. Shared question progression.
29. Reconnection.
30. Automatic grading.
31. Correct winner determination.
32. Response-time tie-breaking.
33. Shared winners.
34. Winner celebration.
35. Non-winner encouragement.
36. Duplicate reward prevention.
37. Competition cancellation.
38. Regrading and reversal.
39. Address creation.
40. Map location simulation.
41. Location permission denial.
42. Private location access.
43. Bulk data import simulation.
44. Duplicate member detection.
45. Bulk account creation.
46. WhatsApp invitation preparation.
47. Invitation status.
48. Authorized data export.
49. Sensitive export prevention.
50. Push notification deep links.
51. Notification permission states.
52. Shorebird update simulation.
53. Update deferral during competition.
54. All financial regression tests.
55. Data migration from previous versions.
56. Mobile viewport rendering.
57. Arabic RTL consistency.
58. Light and dark mode.
59. All navigation and quick actions.
60. Account switching and private data isolation.

Separate:

- Unit and logic tests.
- UI automation tests.
- Integration simulations.
- Regression tests.
- Manual visual review.
- Production-only tests not yet executable.

Do not invent test results.

If a test cannot be executed, report it as not executed.

Use multiple simulated participant views to validate the Live competition.

Do not claim genuine multi-device server synchronization.

---

160. COMPLETION ROADMAP AND FINAL DELIVERY

Complete the remaining prototype work incrementally.

Suggested release sequence:

Phase A — Core integrity

- Individual permissions.
- Permission audit.
- Attendance session completion.
- Versioned token rules.
- Exception review.
- Financial reconciliation policies.

Phase B — TOKEN Live

- Unified competition center.
- Live competition wizard.
- Waiting room.
- Synchronized question simulation.
- Question timers.
- Automatic grading.
- Winner selection.
- Celebration animations.
- Family competition settings.

Phase C — Remaining service modules

- Bible reading plans.
- Pastoral follow-up review.
- Annual promotions and graduation review.
- Original requirements gap closure.

Phase D — Mobile and data experiences

- Structured addresses.
- Google Maps simulation.
- Database migration experience.
- Bulk accounts.
- WhatsApp invitations.
- Data export.
- Firebase notification experience.
- Shorebird update experience.

Phase E — Final product audit

- Full requirements traceability.
- Full permissions audit.
- Full screen inventory.
- Full CRUD audit.
- Full financial audit.
- Full interaction audit.
- Regression testing.
- Mobile UX review.
- Production architecture documentation.

Do not stop after implementing only TOKEN Live.

Continue through all outstanding prototype requirements.

Publish meaningful tested milestones to the existing repository on main.

Preserve the existing GitHub Pages workflow.

Do not create unrelated repositories or replace the existing Artifact.

Use only fictional data in the public demonstration.

Before each release:

- Preserve existing demo data where safe.
- Validate migrations.
- Execute applicable tests.
- Review sensitive data exposure.
- Update the requirement coverage report.
- Update the version and release notes.

At completion, provide a consolidated final review report containing:

1. Actual latest version.
2. Actual Git commit SHA.
3. GitHub Actions result.
4. GitHub Pages deployment status.
5. Complete implemented feature inventory.
6. Original requirement coverage.
7. Stakeholder voice requirement coverage.
8. All remaining gaps.
9. All production-only dependencies.
10. Actual test results.
11. Visual review results.
12. All unresolved business decisions.
13. Complete role and permission matrix.
14. Complete screen inventory.
15. Demo account instructions.
16. End-to-end demonstration scenarios.
17. Future production architecture.
18. Security and privacy considerations.
19. Flutter implementation readiness assessment.
20. Product Owner final review checklist.

Only declare the prototype ready for final review when all in-scope requirements are implemented or explicitly documented as deferred.

Do not declare final Product Owner approval on our behalf.

Do not start real Flutter or Backend development until the Product Owner explicitly approves the interactive design.

Continue implementing and validating the existing TOKEN Artifact now.
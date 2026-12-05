# Addendum — Sections 102–115 (Member exceptions)

> Source: `attachment.txt` (provided by the Product Owner). Copied verbatim below. Do not edit the original text; record changes in later addenda or in `PRODUCT_DECISIONS.md`.

---

TOKEN MASTER SPECIFICATION — ADDENDUM

Sections 102–115

Smart Member Exceptions, Attendance Eligibility, Full Cash Booking and Product Continuity

102. Mandatory Project Continuity

Continue improving the existing TOKEN 0.7.0 interactive Artifact, or the latest actual version available in the existing repository.

This addendum extends:

- Master Product Specification sections 1–83.
- Flutter, Shorebird, Google Maps, Central Data Management, Bulk Onboarding, WhatsApp and Push Notifications sections 84–101.
- All previously confirmed product owner requirements.
- The original Token requirements document.

Sections 84–101 have not yet been implemented. They must remain part of the complete product specification and must not be forgotten.

Do not replace the previous specifications with this addendum.

We are still exclusively in the DESIGN-FIRST phase.

Do not start real Flutter development, backend development, database implementation or real external service integration.

Continue improving the same interactive Artifact.

103. New Critical Business Requirement: Member-Level Exceptions

Introduce a permanent or time-limited member-level eligibility exception.

Arabic feature name:

"استثناءات المخدوم"

Some members cannot attend the regular family meeting because they serve in another church meeting or ministry at the same time.

Consequently:

- They cannot attend the regular activities.
- They cannot earn sufficient attendance-based tokens.
- They may not satisfy event attendance requirements.
- They may not have enough tokens to satisfy the mandatory minimum token contribution.

These members should still be able to participate in eligible trips, conferences and activities by paying the full price in cash.

The Product Owner explicitly requires the exception switch to exist inside the member's profile.

Do not require administrators to manually recreate the same exception for every trip.

Preserve existing event-specific exception functionality, but add a reusable member-level exception policy.

104. Member Profile Exception Settings

Extend the member profile with a dedicated section:

"الاستثناءات وشروط الاشتراك"

Provide a clearly visible master switch:

"استثناء من شروط حضور الرحلات والتوكن"

When enabled, the authorized member may:

- Bypass the event attendance eligibility requirement.
- Bypass the mandatory minimum token contribution.
- Book the event with zero tokens.
- Pay 100% of the event price in cash.

Provide a simple interface for non-technical church administrators.

Add advanced settings where appropriate.

Suggested configurable fields:

- Exception enabled.
- Attendance eligibility exemption.
- Minimum token contribution exemption.
- Full cash payment eligibility.
- Exception reason.
- Exception scope.
- Effective start date.
- Expiry date.
- Applicable service year.
- Authorized administrator.
- Creation date.
- Last modification date.
- Current status.

Duration options:

- Until manually revoked.
- Current service year.
- Specific date range.
- Specific event only.

The main profile switch should enable the requested attendance and token exemptions together.

Separate advanced controls may be available for authorized administrators.

The exact advanced policy options remain subject to product owner review.

105. Smart Exception Reasons

Provide configurable predefined reasons.

Suggested examples:

- يخدم في اجتماع آخر في نفس التوقيت.
- ظروف الدراسة.
- ظروف العمل.
- ظروف صحية.
- ظروف أسرية.
- ظروف انتقال أو سفر.
- استثناء إداري معتمد.
- سبب آخر.

Require a reason when enabling or modifying an exception.

Allow optional confidential administrative notes.

Do not require unnecessary medical or sensitive personal information.

Sensitive reasons must not appear in public reports, shared event lists or general notifications.

Allow authorized administrators to create, edit, deactivate and archive predefined exception reasons.

106. Exception Permissions and Delegation

Extend the centralized permission system.

Suggested internal permission identifiers:

- members.exceptions.view
- members.exceptions.request
- members.exceptions.create
- members.exceptions.edit
- members.exceptions.revoke
- members.exceptions.approve
- members.exceptions.manage_reasons
- members.exceptions.view_audit
- members.exceptions.bulk_manage

Use simple Arabic descriptions in the user interface.

General Service Admin:

- Manage exceptions across all families.
- Configure exception policies.
- Grant and revoke exception management permissions.
- Review audit history.

Family Admin:

- Manage exceptions within the assigned family.
- Approve authorized exception requests.
- Configure permitted exception durations.
- Review family exceptions.

Class Servant:

- View permitted exception information for assigned members.
- Request an exception.
- Directly manage exceptions only if explicitly delegated.

Member:

- View their applicable booking eligibility.
- Cannot enable their own exception.
- Cannot modify eligibility rules.

Prevent unauthorized cross-family exception management.

Validate permissions at both interface and simulated action levels.

107. Smart Booking Eligibility Engine

Integrate member exceptions with the existing centralized event eligibility engine.

When a member opens an event or starts a booking, automatically evaluate:

1. Account status.
2. Organizational eligibility.
3. Event audience.
4. Registration window.
5. Capacity.
6. Class quota.
7. Waiting-list policy.
8. Existing booking status.
9. Attendance requirement.
10. Minimum token contribution.
11. Active member exceptions.
12. Event-specific exceptions.
13. Payment method availability.
14. Applicable authorized overrides.

Do not require administrators to manually apply a profile exception to each booking.

If an active exception exists:

- Bypass only the explicitly exempted requirements.
- Set the required minimum token contribution to zero.
- Allow a full cash booking.
- Explain the applied exception.
- Preserve all unrelated event rules.

An exception must not automatically bypass:

- Event capacity.
- Class quotas.
- Registration deadlines.
- Account suspension.
- Organizational access.
- Payment verification.
- Existing booking restrictions.
- Cancellation policies.
- Waiting-list policies.

Full cash payment remains subject to authorized collection and payment confirmation.

108. Booking Experience for Exempted Members

Update the existing booking screen.

For a regular member, preserve the standard token contribution rules.

Example:

Event price: EGP 800.
Minimum token contribution: 25%.
Required tokens: 200.
Remaining cash payment at the minimum contribution: EGP 600.

For an exempted member:

Event price: EGP 800.
Required tokens: 0.
Cash payment: EGP 800.

Display a clear, friendly explanation:

"يمكنك الاشتراك في هذه الرحلة بالدفع النقدي بالكامل."

Do not display confidential exception reasons in the member booking screen or payment collection screens.

Default behavior for the requested exception:

- No mandatory token contribution.
- Full cash payment is available.

If voluntary token contribution for exempted members is supported, keep it as an explicit configurable policy awaiting Product Owner approval.

Do not automatically deduct existing tokens from an exempted member.

Do not bypass payment approvals.

Do not treat a full cash booking as already paid.

Preserve the eight official booking lifecycle states and existing separate payment statuses.

109. Exception Integrity and Historical Records

Member exceptions must not:

- Create fictional attendance.
- Grant unearned attendance tokens.
- Modify previous attendance records.
- Reset attendance streaks automatically.
- Create artificial competition results.
- Modify finalized token transactions.
- Erase previous absence records.
- Automatically remove the member from pastoral follow-up.

Attendance and pastoral care remain independent of trip eligibility exceptions.

If a separate pastoral follow-up exemption is proposed, it must be independently configurable and subject to explicit Product Owner approval.

Store an eligibility decision snapshot on every booking.

Include:

- Applied exception ID.
- Applicable exception version.
- Attendance exemption status.
- Token contribution exemption status.
- Original event minimum contribution.
- Effective booking minimum contribution.
- Authorized decision timestamp.

Changing or revoking an exception must not silently invalidate previously confirmed bookings or rewrite financial history.

Future bookings must use the currently applicable policy.

Pending bookings affected by a policy change must be flagged for authorized review according to a documented policy.

110. Smart Exception Management Center

Create a dedicated administration screen:

"إدارة الاستثناءات"

Provide:

- Active exceptions.
- Temporary exceptions.
- Expiring exceptions.
- Expired exceptions.
- Revoked exceptions.
- Pending exception requests.
- Exception history.

Each record should display:

- Member photo.
- Member name.
- Family.
- Class.
- Exception status.
- Applicable exception type.
- Effective date.
- Expiry date.
- Authorized administrator.

Support:

- Search.
- Filter by family.
- Filter by class.
- Filter by status.
- Filter by exception type.
- Create exception.
- Edit exception.
- Extend exception.
- Revoke exception.
- View details.
- View audit history.
- Bulk operations for authorized administrators.

Require preview and confirmation before applying bulk exceptions.

Do not expose confidential reasons to unauthorized users.

Provide smart reminders for exceptions approaching expiry.

Do not automatically renew exceptions unless an authorized policy explicitly allows it.

111. Central Exception Settings

Extend the existing Settings Center.

Create a section:

"إعدادات الاستثناءات"

Include:

- Enable member-level exceptions.
- Allow attendance eligibility exemption.
- Allow minimum token contribution exemption.
- Allow full cash booking.
- Default exception duration.
- Required exception reason.
- Require administrative approval.
- Allow delegated servant requests.
- Allow authorized bulk exceptions.
- Allow event-specific exceptions.
- Exception expiry reminders.
- Voluntary token contribution for exempted members, if approved.

Support:

- Global church defaults.
- Authorized family-level settings.
- Event-specific settings where permitted.
- Member-level approved exceptions.

Clearly define policy precedence.

Protected church-wide financial and security policies cannot be bypassed by unauthorized lower-level settings.

The profile exception should automatically apply to eligible events without requiring repetitive manual configuration.

Provide a clear preview explaining the resulting booking behavior.

Every setting must affect actual simulated application behavior.

Do not implement decorative settings that have no effect.

112. Reports, Audit and Privacy

Update existing reports to distinguish:

- Standard bookings.
- Attendance-exempt bookings.
- Token-contribution-exempt bookings.
- Full cash bookings under approved exceptions.
- Active member exceptions.
- Expired exceptions.
- Revoked exceptions.

Ensure that financial reports calculate actual:

- Token contribution.
- Cash obligation.
- Confirmed cash collection.
- Outstanding payment.
- Refunds.

Do not misrepresent exemption-based bookings as discounts or free trips.

Record audit events for:

- Exception requested.
- Exception created.
- Exception approved.
- Exception modified.
- Exception extended.
- Exception revoked.
- Exception applied to booking.
- Exception expired.

Audit records should preserve the actor, scope, reason, timestamp and old/new values.

Apply existing privacy policies.

Do not expose sensitive personal circumstances in ordinary event reports or notification previews.

113. Product Review Decisions and Open Questions

Apply the following recommended product review decisions in the next prototype, while retaining their approval status for final review.

Daily Competitions

- Every question must have a valid model answer.
- Missing or invalid answers block publication.
- Automatic grading occurs upon submission.
- Token rewards follow the configured reward policy and original earning limits.
- Correct model answers become available after the competition closes for everyone by default.
- Manual result publication may remain an authorized configurable alternative.
- Do not expose answers during active competition attempts.

Individual Rankings

Remove individual member leaderboards and token-based competitive ranking screens.

Preserve personal results, individual progress, non-ranking achievements and authorized aggregate participation reports.

Annual Promotions

Family Admin may promote members between classes within the same family.

General Admin approves transfers or promotions between families.

For members completing the final year:

- Allow transfer to an existing youth family.
- Allow a graduated status if no appropriate destination exists.
- Preserve the member's account.
- Preserve accumulated tokens.
- Preserve financial and participation history.
- Do not automatically expire balances.
- Do not automatically issue a cash payout.

Allow the Product Owner to review the exact graduation and ongoing eligibility policy before final design approval.

114. Complete Interaction and Acceptance Tests

Apply the existing design system to all new exception workflows.

Include:

- Member profile switch.
- Create exception form.
- Edit exception form.
- Details screen.
- Reason management.
- Approval screen.
- Exception list.
- Loading skeletons.
- Button spinners.
- Validation.
- Empty states.
- Success feedback.
- Error feedback.
- Confirmation dialogs.
- Permission denied states.
- Optional sound feedback.
- Audit history.

Add a dedicated Demo Center scenario:

"مخدوم يخدم في اجتماع آخر"

Demonstrate:

1. A member has insufficient tokens.
2. A trip requires a minimum 25% token contribution.
3. The member does not satisfy the attendance condition.
4. The standard booking is blocked with a clear explanation.
5. The Family Admin opens the member profile.
6. The Family Admin enables the exception.
7. The administrator enters a reason.
8. The administrator selects an exception duration.
9. The member returns to the trip.
10. The application automatically detects the active exception.
11. The member books with zero tokens and 100% cash.
12. The authorized collector receives the payment task.
13. Payment is confirmed through the normal approval workflow.
14. The member's booking becomes confirmed.
15. No attendance records or token rewards are fabricated.
16. The administrator can review the exception history.
17. The administrator revokes or expires the exception.
18. Future bookings return to the standard eligibility rules.
19. Previously confirmed bookings remain historically intact.

Execute actual tests for:

- Member-level exception creation.
- Exception permissions.
- Attendance exemption.
- Minimum token contribution exemption.
- Full cash booking.
- Zero token balance.
- Insufficient token balance.
- Expired exception.
- Revoked exception.
- Event-specific exception.
- Multiple applicable exceptions.
- Cross-family authorization.
- Capacity restriction despite exception.
- Registration deadline despite exception.
- Payment approval despite exception.
- Duplicate booking prevention.
- Historical booking preservation.
- Audit integrity.
- Sensitive reason privacy.
- Existing token ledger integrity.
- Existing daily competition functionality.
- Existing attendance and financial regression tests.

Do not report tests as passed unless actually executed.

115. Remaining Product Scope and Release Strategy

Version 0.7.0 is an intermediate prototype release, not the final approved design.

The previous release report identified remaining gaps:

- Individual user allow/deny permissions.
- Permission change history.
- Complete dynamic token rules engine.
- Versioned reward rules.
- Eligible family configuration.
- Bible reading plans.
- Attendance session creation.
- Attendance correction with mandatory reasons.
- Family-specific competition settings.

These gaps must remain active requirements.

The following requirements from sections 84–101 are also pending:

- Future Flutter Android and iOS architecture.
- Shorebird OTA update experience.
- Application release management.
- Structured member and servant addresses.
- Google Maps location picker.
- Authorized pastoral visit location access.
- Central data management.
- Bulk member and servant onboarding.
- Bulk account provisioning.
- WhatsApp credential and activation invitations.
- Bulk invitation distribution.
- Data export.
- Firebase push notification experience.
- Related administration settings.

The current new requirement from sections 102–115 must be integrated without losing any previous functionality.

Maintain one consolidated Master Specification covering sections 1–115.

Create an implementation and validation coverage report for all requirements.

Clearly distinguish:

- Already implemented and tested.
- Implemented but awaiting review.
- Partially implemented.
- Missing.
- Proposed policy awaiting approval.
- Deferred production integration.

Continue working incrementally on the existing Artifact.

Preserve previous demo data where safe migration is possible.

Use fictional data only.

Never publish actual children’s personal details, addresses, credentials, photos or financial evidence to the public repository.

Publish each meaningful prototype milestone to:

Repository:
https://github.com/ibrahimsedhom/token-app

Branch:
main

GitHub Pages:
https://ibrahimsedhom.github.io/token-app/

Preserve the existing GitHub Pages workflow.

Report the actual version, commit SHA, deployment status, test results and remaining gaps.

Do not declare the complete specification finished after implementing only one module.

Do not start real production development.

Do not start implementing the actual Flutter application.

The objective is still to complete, review and explicitly approve the entire interactive design before building the real application.

Continue developing the existing TOKEN Artifact.
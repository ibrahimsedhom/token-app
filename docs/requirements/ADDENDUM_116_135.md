# Addendum — Sections 116–135 (Flexible hierarchy)

> Source: `attachment.txt` (provided by the Product Owner). Copied verbatim below. Do not edit the original text; record changes in later addenda or in `PRODUCT_DECISIONS.md`.

---

TOKEN MASTER SPECIFICATION — ADDENDUM

Sections 116–135

Dynamic Church Organization, Flexible Roles, Class Administration, Member Approval and Attendance Correction

116. Project Continuity and Current Phase

Continue improving the existing TOKEN interactive Artifact.

Inspect the latest actual version before starting.

This specification extends and corrects the previous Master Specification sections 1–115 and incorporates the latest Product Owner decisions and stakeholder voice feedback.

All previous requirements remain valid unless explicitly corrected by this document.

Do not discard previously implemented functionality.

We are still in the DESIGN-FIRST phase.

Our objective is to complete and approve the entire interactive product design before implementing the real production application.

Do not start:

- Production Flutter development.
- Real backend development.
- Production database implementation.
- Real authentication infrastructure.
- Real external API integrations.

Continue on the same Artifact and GitHub repository.

117. Correct Product Scope — Single Church, Multiple Families

TOKEN is currently being designed for Saint Demiana Church — كنيسة القديسة دميانة.

The application must serve the entire church and all its services, not only the graduates' meeting.

Every church meeting or ministry may be represented as a Family / Service.

Examples:

- أسرة ابتدائي.
- أسرة إعدادي.
- أسرة ثانوي.
- أسرة جامعة.
- أسرة خريجين.
- أسرة شباب.
- Other dynamically created church services.

These names are examples, not hardcoded entities.

The General Service Admin oversees all families within the church.

IMPORTANT ARCHITECTURAL CORRECTION:

This is a single-church application.

Do not implement a multi-tenant SaaS system.

Do not create:

- Multiple churches inside the same running application.
- Church selection screens.
- Church switching.
- Tenant switching.
- Platform Super Admin for managing multiple churches.

The future codebase should be reusable for another church through a separate deployment if required, but each running application represents one church.

Do not hardcode church identity or backend connection details into reusable application components.

The church name, logo, cover image and configuration should remain manageable.

118. Dynamic Organizational Hierarchy

The organizational structure must be flexible and configurable.

Default organizational structure:

Church
→ General Service Administration
→ Families / Services
→ Optional classes
→ Assigned servants
→ Members

Arabic:

الكنيسة
→ أمين عام خدمات الكنيسة
→ الأسر
→ الفصول عند الحاجة
→ الخدام
→ المخدومين

Family and Service represent the same organizational entity.

Do not create duplicate Family and Service levels.

Distinguish organizational entities from administrative roles.

A Class Admin is a person assigned to a class, not a separate organizational entity.

Each family may have different administrative requirements.

Do not force all families to follow the same hierarchy.

119. Support Different Family Structures

Support at least the following organizational configurations.

Structure A — Full Class Administration

أمين الأسرة
→ أمين الفصل
→ خدام الفصل
→ المخدومين

Structure B — Classes Without Class Admins

أمين الأسرة
→ خدام الفصول
→ المخدومين

Classes exist, but there is no designated Class Admin role.

Structure C — Family Without Classes

أمين الأسرة
→ الخدام
→ المخدومين

Members belong directly to the family.

Structure D — Optional Servants Coordinator

أمين الأسرة
→ أمين الخدام
→ الخدام

The Servants Coordinator may coexist with Class Admins according to the family's configuration.

Do not force the Servants Coordinator to be above or below the Class Admin.

Their exact responsibilities and organizational scope must be configurable.

Support combinations of these structures without requiring source-code changes.

120. Family Organizational Settings

Create a clear administrative screen:

إعدادات الهيكل الإداري للأسرة

The authorized General Admin or delegated administrator should be able to configure:

- استخدام نظام الفصول.
- تفعيل دور أمين الفصل.
- تفعيل دور أمين الخدام.
- السماح بتعدد تعيينات الخدام.
- اعتماد المخدومين الجدد.
- المسؤول عن اعتماد المخدومين الجدد.
- المسؤول عن مراجعة الحضور.
- المسؤول عن تصحيح الحضور.
- المسؤول عن متابعة الافتقاد.
- المسؤول عن الحجوزات والاشتراكات.
- المسؤول عن المسابقات.

Provide an interactive organization preview.

When a setting changes, display how it affects:

- Administrative structure.
- Navigation.
- Permissions.
- Approval routing.
- Existing assignments.
- Pending requests.

Provide:

- Save.
- Cancel.
- Restore defaults.
- Validation.
- Confirmation.
- Audit history.

Keep the interface simple and understandable for church administrators.

121. Safe Hierarchy Modification

Allow authorized administrators to modify the organizational structure after a family has already been created.

Examples:

- Enable Class Admins for an existing family.
- Disable the Class Admin responsibility.
- Introduce classes into a family without classes.
- Remove the requirement for classes.
- Add a Servants Coordinator.
- Replace a responsible administrator.
- Change approval routing.

Before applying a structural change, show an impact preview.

Review:

- Existing members.
- Existing servants.
- Existing classes.
- Active assignments.
- Pending registration requests.
- Pending attendance corrections.
- Pending financial approvals.
- Confidential records.
- Existing activities.

Do not delete users, wallets, attendance records, bookings or historical transactions because the hierarchy changes.

If disabling classes would affect existing records, require an authorized migration plan and explicit confirmation.

When an optional administrative role is disabled, end obsolete assignments and safely reroute responsibilities.

Preserve historical records.

122. Core Roles and Optional Responsibilities

The stakeholder described four operational roles:

1. Member — المخدوم.
2. Class Servant — خادم الفصل.
3. Class Admin — أمين الفصل.
4. Service Admin — أمين الخدمة.

The Product Owner additionally requires a church-wide General Service Admin.

Support the following role model:

Core Roles

- General Service Admin — أمين عام خدمات الكنيسة.
- Family / Service Admin — أمين الأسرة / أمين الخدمة.
- Servant — الخادم.
- Member — المخدوم.

Optional Administrative Roles

- Class Admin — أمين الفصل.
- Servants Coordinator — أمين الخدام.

Additional Operational Responsibilities

- مسؤول الحضور.
- مسؤول المسابقات.
- مسؤول الاشتراكات.
- مسؤول الافتقاد.
- مسؤول التقييم والتوكن.
- Other authorized configurable responsibilities.

Preserve existing Score Servant and Competition Manager functionality.

These capabilities may be represented as scoped responsibilities or permission bundles without requiring unnecessary duplicate accounts.

Allow authorized General Admins to create additional custom role definitions.

123. General Service Admin Experience

The General Service Admin is responsible for all church services.

Provide a comprehensive church administration dashboard.

Allow the General Admin to:

- Create families.
- Edit families.
- Archive families safely.
- Assign and replace Family Admins.
- Create classes.
- Configure the hierarchy of each family.
- Create roles.
- Manage role templates.
- Grant or revoke permissions.
- Create and manage servants.
- Create and manage members.
- Transfer people between families.
- Manage global church settings.
- Review attendance.
- Review competitions.
- Review pastoral follow-up.
- Review authorized financial operations.
- Review reports.
- Review audit history.

Provide complete list, details, create, edit, assignment and archive workflows.

Protect the last active General Admin account.

Do not require the General Admin to impersonate a Family Admin to manage a family.

124. Family / Service Admin Experience

Each Family Admin is responsible for their assigned family.

For example:

- أمين أسرة خريجين.
- أمين أسرة ثانوي.
- أمين أسرة شباب.

The Family Admin can manage the complete authorized family scope.

Include:

- Family identity.
- Family logo and cover.
- Family configuration.
- Classes where enabled.
- Class Admin assignments where enabled.
- Servants Coordinator assignment where enabled.
- Servants.
- Members.
- Registration requests.
- Attendance.
- Attendance corrections.
- Pastoral follow-up.
- Trips.
- Activities.
- Competitions.
- Bible participation.
- Authorized financial approvals.
- Family reports.
- Delegated permissions.

The Family Admin can assign servants to classes or directly to the family, depending on the configured hierarchy.

The Family Admin may manage operational permissions only within the authority delegated by the General Admin.

Do not grant unrestricted financial permissions automatically.

125. Class Admin — Stakeholder Requirement

Implement the optional Class Admin role:

أمين الفصل

When enabled, each class should have a designated Class Admin.

The Class Admin has the operational capabilities of a servant within the assigned class, subject to explicit permissions and protected restrictions.

Additional responsibilities include:

- Review new member registration requests.
- Approve new members.
- Reject new members with a reason.
- Return registration requests for correction.
- Review member records.
- Review attendance.
- Correct attendance when authorized.
- Coordinate class servants.
- Review class activities.
- Review pastoral follow-up.
- View class reports.
- Review authorized booking tasks.

The standard Class Admin assignment is limited to one class.

Do not expose unrelated classes or families.

Provide a dedicated dashboard containing:

- Class information.
- Class image.
- Assigned servants.
- Members.
- Pending registrations.
- Attendance summary.
- Follow-up tasks.
- Upcoming activities.
- Pending authorized approvals.

Provide visible quick actions.

Do not automatically grant financial approval permissions or unrestricted permission administration.

126. Optional Servants Coordinator

Support an optional responsibility:

أمين الخدام

This person may be responsible for coordinating the servants within an authorized family.

Design configurable permissions for:

- Viewing assigned servants.
- Reviewing servant assignments.
- Coordinating servant responsibilities.
- Reviewing operational tasks.
- Requesting assignment changes.
- Reviewing relevant reports.

The exact responsibilities must remain configurable and subject to Product Owner approval.

Do not automatically grant:

- Financial approval.
- Access to confidential pastoral notes.
- Unrestricted user administration.
- Permission escalation.
- Cross-family access.

The role must be optional and must not appear in families that do not use it.

127. Complete Servant Experience

The servant must be able to perform daily church service responsibilities directly from their own account.

Based on the stakeholder voice feedback, the servant is responsible for:

- Recording attendance.
- Managing assigned members.
- Participating in pastoral follow-up and existing استقدام workflows.
- Handling trip bookings when authorized.
- Handling trip subscription responsibilities when assigned.

Preserve all previous servant requirements.

Provide:

- Servant dashboard.
- أولادي.
- إضافة مخدوم.
- تعديل بيانات المخدوم.
- تسجيل الحضور.
- مراجعة الحضور.
- تصحيح الحضور or request correction.
- الافتقاد.
- الرحلات والحجوزات.
- الاشتراكات when authorized.
- المسابقات when authorized.
- تسجيل المشاركة.
- الإشعارات.
- التقارير المصرح بها.

Automatically determine the servant's family and class scope.

If classes are disabled, allow authorized members to be assigned directly to the family.

If multiple assignments exist, display only authorized choices.

Do not force the servant to use an administrator account.

128. Complete Member Experience

Preserve the existing member experience.

The member must be able to:

- Manage permitted personal information.
- View their profile.
- View their personal QR code.
- View their wallet.
- Review attendance.
- Review participation.
- View activities.
- Book trips.
- Review payment status.
- Participate in competitions.
- Receive notifications.
- Manage permitted personal preferences.

Do not expose administrative actions.

Do not expose other members' private information.

129. Smart Member Registration Workflow

This is a critical stakeholder requirement.

When an authorized servant adds a new member, the application must support an approval workflow.

Provide a clearly visible:

إضافة مخدوم

The servant enters:

- Full name.
- Mobile number.
- Guardian details where applicable.
- Optional profile photo.
- Address.
- Optional location information.
- Family.
- Class, if enabled.
- Other configured required information.

The system automatically determines the permitted organizational scope.

Validate:

- Required information.
- Duplicate member records.
- Duplicate usernames.
- Phone format.
- Authorized assignment.
- Family and class eligibility.

Do not treat a shared guardian phone number as proof of a duplicate child record.

Create a registration request when approval is required.

Use statuses:

- Draft.
- Pending Approval.
- Correction Required.
- Approved.
- Rejected.
- Activated.

Provide a simple registration status timeline.

130. Dynamic Registration Approval Routing

Do not hardcode registration approval to the Class Admin.

The responsible approver depends on the family's configured hierarchy and registration policy.

If Class Admin is enabled and assigned

Route the registration request to the authorized Class Admin.

If there is no Class Admin

Route the registration request to the authorized Family Admin.

If the responsible approver is unavailable

Use the configured authorized backup or Family Admin.

If direct registration is permitted

Allow the authorized servant to create and activate the member without additional approval.

The approval-required workflow should be the default for families using Class Admins, based on the latest stakeholder feedback.

Allow administrators to configure this policy.

The responsible approver can:

- Review submitted information.
- Approve.
- Reject with reason.
- Request correction.
- Review possible duplicates.

On approval:

- Activate the member record.
- Create or activate the simulated login account.
- Assign the member to the correct organizational unit.
- Update statistics.
- Notify the responsible servant.
- Prepare the account invitation.
- Allow copying or manual WhatsApp sharing.

Do not activate a pending account prematurely.

Do not create duplicate accounts when approving the same request multiple times.

If a responsible administrator changes, automatically reroute pending requests.

Preserve the approval history.

131. Attendance Correction — Reported Functional Problem

The stakeholder reported a real usability problem:

A member was accidentally registered as present, and the servant could not find a way to remove the incorrect attendance record.

This must be corrected.

On every applicable attendance session screen, provide a clearly visible action:

إلغاء تسجيل الحضور

Also provide:

تصحيح الحضور

These actions must be discoverable from:

- Attendance session details.
- Present members list.
- Member attendance history.
- Class attendance reports, where authorized.

Do not hide attendance corrections inside unrelated settings.

The correction workflow must include:

- Member name and photo.
- Session information.
- Original attendance time.
- Original recording actor.
- Original token reward.
- Correction type.
- Mandatory reason.
- Financial impact preview.
- Confirmation.
- Loading state.
- Success or error feedback.

Allow correction types such as:

- إلغاء حضور تم تسجيله بالخطأ.
- تعديل وقت الحضور.
- تصحيح نوع النشاط.
- تصحيح تسجيل غير صحيح.

Validate the corrected attendance against the applicable rules.

132. Smart Attendance Correction and Token Integrity

An attendance correction must update the entire application consistently.

When incorrect attendance is cancelled:

- Change the effective attendance status.
- Preserve the original historical record.
- Identify the exact token transaction associated with the attendance.
- Create an auditable reversal or correction.
- Prevent duplicate reversal.
- Update attendance statistics.
- Update class and family reports.
- Recalculate affected streak and consistency eligibility.
- Recalculate future event attendance eligibility where applicable.
- Review affected pending bookings when necessary.
- Notify authorized users when appropriate.
- Record the correction actor, reason and timestamp.

Do not directly delete historical financial transactions.

Do not subtract a generic reward amount without identifying the actual original transaction.

Use the applicable original rule version.

Important financial edge case:

If attendance tokens have already been spent, reserved or withdrawn, do not silently create an invalid negative available balance or cancel confirmed financial transactions.

Provide a controlled correction and reconciliation workflow for authorized administrators.

Flag unresolved financial adjustments for review.

Do not hide the inconsistency.

Allow authorized re-registration when the member actually attends after an incorrect attendance cancellation.

Prevent duplicate awards and duplicate reversals.

133. Dynamic Attendance Correction Permissions

Separate attendance permissions into:

- تسجيل الحضور.
- عرض الحضور.
- تصحيح الحضور.
- إلغاء تسجيل الحضور.
- طلب تصحيح الحضور.
- اعتماد تصحيح الحضور.
- مراجعة سجل التصحيحات.

The General Admin manages protected permission policies.

The Family Admin manages authorized family-level permissions.

When a Class Admin exists, the Class Admin may review attendance corrections according to the configured policy.

An ordinary servant should be able to correct their own mistakenly recorded attendance when explicitly permitted.

Support configurable correction policies:

- Direct correction by authorized servant.
- Correction requires Class Admin approval.
- Correction requires Family Admin approval.
- Corrections after session closure require additional authorization.
- Configurable correction time window.

If a family does not use Class Admins, route requests to the authorized Family Admin.

Preserve the current attendance and token integrity requirements.

134. Complete UI, Settings and Functional Validation

All new screens must use the existing TOKEN design system.

Preserve:

- Approved TOKEN logo.
- Burgundy and gold identity.
- Church branding.
- Family branding.
- Member photos.
- Servant photos.
- Class images.
- Arabic RTL.
- Mobile-first design.
- Light and dark modes.

Include appropriate:

- Add screens.
- Edit screens.
- Details screens.
- Safe archive and removal actions.
- Search.
- Filters.
- Confirmation dialogs.
- Spinners.
- Loaders.
- Skeletons.
- Empty states.
- Error states.
- Success states.
- Permission-denied states.
- Optional sound feedback.
- Audit history.

Create clear settings rather than hardcoded rules.

Update:

- Organization tree.
- Role matrix.
- Permission matrix.
- CRUD coverage matrix.
- Settings matrix.
- Requirements traceability matrix.
- Demo Center.
- Screen inventory.

Create fictional demonstration families with different structures.

Test at least:

1. Family with classes and Class Admins.
2. Family with classes but without Class Admins.
3. Family without classes.
4. Family with an optional Servants Coordinator.
5. General Admin creating a family.
6. Family Admin configuring its structure.
7. Assigning a Class Admin.
8. Disabling the Class Admin role.
9. Safely rerouting pending requests.
10. Servant creating a member.
11. Class Admin approving a new member.
12. Registration fallback to Family Admin.
13. Authorized direct registration.
14. Registration rejection and correction.
15. Duplicate approval prevention.
16. New member login after activation.
17. Servant registering attendance.
18. Incorrect attendance cancellation.
19. Correct token reversal.
20. Duplicate reversal prevention.
21. Attendance correction after tokens have been spent.
22. Correct recalculation of attendance-related eligibility.
23. Unauthorized attendance correction prevention.
24. Cross-family permission isolation.
25. Financial permission restrictions.
26. Preservation of existing competition functionality.
27. Preservation of existing exception functionality.
28. Preservation of existing booking functionality.
29. Preservation of images and sounds.
30. Safe migration of previous demo data.

Actually execute the tests.

Do not claim successful testing unless the tests were run.

Report logic tests, UI tests and manual visual checks separately.

135. Release Scope and Next Review Phase

The current iteration must focus on:

1. Correct single-church product scope.
2. Dynamic family and class hierarchy.
3. Optional Class Admin.
4. Optional Servants Coordinator.
5. Dynamic roles and permissions.
6. Complete servant responsibilities.
7. Member registration approval.
8. Smart approval routing.
9. Attendance correction and cancellation.
10. Token and historical integrity.

Do not introduce unrelated new modules during this iteration.

Preserve all requirements from sections 1–115, including:

- Member-level attendance and token exemptions.
- Full cash bookings.
- Existing event eligibility rules.
- Daily competitions.
- Mandatory model answers.
- Automatic grading.
- Competition scheduling.
- Question bank.
- Token reward limits.
- Flutter future architecture.
- Shorebird future updates.
- Google Maps and addresses.
- Central database onboarding.
- WhatsApp invitations.
- Push notifications.

If any previous requirements are incomplete, keep them in the requirements backlog.

After completing this iteration, provide a detailed review report.

The next product review will separately examine:

- Member exceptions and attendance eligibility.
- Full cash booking behavior.
- Smart competition experience.
- Potential Kahoot-inspired interactive competition modes.
- Remaining gaps across the complete specification.

Do not implement the new Kahoot-inspired competition mode yet.

Wait for the Product Owner to define and approve its requirements.

Publish the completed current iteration to the existing repository:

https://github.com/ibrahimsedhom/token-app

Branch:

main

GitHub Pages:

https://ibrahimsedhom.github.io/token-app/

Use the next appropriate prototype version after inspecting the current release.

Preserve the existing GitHub Pages deployment workflow.

Report:

- Version.
- Commit SHA.
- Deployment status.
- Implemented requirements.
- Actual test results.
- Remaining functional gaps.
- Known limitations.
- Pending Product Owner decisions.

Do not declare the design finally approved.

Do not start production development.

Continue improving the existing TOKEN interactive Artifact now.
# Product Owner corrections and prompts before the Master Specification

> Source: `attachments of 2–3 December 2026` (provided by the Product Owner). Copied verbatim below — three documents in the order received. Do not edit the original text; record changes in later addenda or in `PRODUCT_DECISIONS.md`.

---



## Premium design brief (before 0.4.0)

> Source: `attachment.txt`

TOKEN — Premium Coptic Orthodox Mobile Application

1. Your Role

Act as a world-class team consisting of:

- Senior Mobile Product Designer
- UI/UX Design Director
- Brand Identity Designer
- Senior React Engineer
- Mobile Application Architect
- Gamification Specialist
- Design System Engineer
- Business Analyst
- Accessibility and Security Specialist

Your mission is to design and implement a complete, premium, high-fidelity, fully interactive mobile application prototype called TOKEN | توكن using Claude Artifacts.

Do not create a landing page, a static dashboard, a collection of disconnected screens, or a generic admin template.

Create a realistic mobile application experience that feels like a professionally developed product ready for presentation, usability testing, stakeholder approval, and future production development.

2. Source of Truth

I am attaching:

1. "Token_Requirements_No_Expiry.pdf" — the official business and functional requirements.
2. The original TOKEN logo — the approved visual direction.

Read the entire requirements document carefully before implementation.

The PDF is the source of truth for business rules, roles, permissions, token calculations, attendance, booking, withdrawal, notifications, and reporting.

Do not silently change the business rules.

If a requirement is ambiguous, use a clearly documented prototype assumption.

The approved brand colors below override the original logo colors.

3. Product Vision

TOKEN is a mobile application designed for Coptic Orthodox Church youth services and Sunday School communities.

Its purpose is to:

- Encourage consistent participation in church activities.
- Strengthen community belonging.
- Encourage Bible reading and spiritual participation.
- Help servants follow up with absent members.
- Manage attendance through QR codes.
- Reward participation through a configurable token system.
- Allow members to use tokens for trips, conferences, camps, and approved withdrawals.
- Simplify service administration.

The application must feel welcoming, meaningful, youthful, encouraging, and spiritually respectful.

Tokens are participation incentives, not a measurement of spiritual worth, faith, holiness, or God's love.

Avoid guilt-based notifications, public shaming, manipulative gamification, and comparisons of spiritual value.

4. Approved Brand Identity

Brand name: TOKEN

Arabic name: توكن

Arabic tagline:

كل خطوة ليها معنى

Use the attached FIRST logo as the approved design direction.

Preserve its recognizable visual structure, including:

- The geometric letter T.
- The Christian cross integrated into the symbol.
- The upward path representing progress.
- The community figures.
- The rounded-square mobile application icon.

Recolor the logo using the approved burgundy and gold identity.

Do not replace it with a generic church building, cryptocurrency symbol, or banking logo.

Official Color Palette

Design Token| Color| Hex
Primary| Coptic Burgundy| #722B45
Primary Dark| Deep Burgundy| #42162B
Primary Light| Soft Burgundy| #F3E6EB
Secondary| Sacred Gold| #D4A64E
Secondary Dark| Deep Gold| #A67B2C
Background| Warm Ivory| #F8F4EB
Surface| White| #FFFFFF
Text Primary| Charcoal| #242124
Text Secondary| Muted Gray| #716970
Border| Soft Neutral| #E8DFDA
Success| Growth Green| #37836B
Warning| Amber| #C98A25
Error| Muted Red| #B83F4C

Use burgundy as the main identity color and gold as a meaningful accent for tokens, rewards, achievements, and selected elements.

Ensure accessible contrast. Do not use light gold as small text on white backgrounds.

Typography

Arabic:

- Alexandria
- Cairo as fallback

English:

- Inter

Support Arabic-first RTL layouts throughout the application.

Use correct Egyptian Arabic wording where appropriate, without making the interface excessively informal.

Visual Direction

- Premium mobile-first design.
- Clean and modern.
- Youthful but not childish.
- Subtle Coptic Orthodox visual inspiration.
- Generous whitespace.
- Elegant rounded cards.
- Consistent line icons.
- Subtle shadows.
- Meaningful motion and transitions.
- Excellent visual hierarchy.
- Minimal and purposeful gradients.
- Native mobile application feeling.

Avoid:

- Generic AI-generated dashboard aesthetics.
- Excessive gradients.
- Excessive gold decoration.
- Cryptocurrency aesthetics.
- Casino-style reward animations.
- Overly traditional church poster designs.
- Excessive religious ornamentation.
- Unnecessary glassmorphism.
- Emoji-based navigation icons.

5. Application Architecture

Build ONE unified mobile application with role-based access control.

The four official roles are:

1. Member — المخدوم
2. Class Servant — خادم الفصل
3. Score Servant — خادم التقييم
4. Service Admin — أمين الخدمة

Each role must have:

- A dedicated home screen.
- Different navigation.
- Different available actions.
- Appropriate data visibility.
- Role-specific notifications.
- Permission-aware components.
- Protected screens.

Users must not be able to access unauthorized screens through navigation or direct route changes.

For demonstration purposes only, provide a clearly marked demo role switcher that allows reviewers to test all four roles.

The demo switcher must not be presented as a production permission mechanism.

6. Member Application — المخدوم

Design and implement the complete member experience.

Member Home

Include:

- Personalized Arabic greeting.
- Profile avatar.
- Notification center.
- Available token balance.
- Current participation level.
- Attendance streak.
- Weekly participation summary.
- Upcoming church activities.
- Upcoming trips and conferences.
- Recent token transactions.
- Quick access to personal QR code.

Use a premium burgundy wallet card with elegant gold accents.

The home screen should encourage participation without making the experience feel like a banking application.

Personal QR Code

Create a dedicated QR screen containing:

- Member name.
- Member class.
- Personal QR code.
- Countdown timer.
- Automatic refresh simulation every 30–60 seconds.
- Clear scanning instructions.
- Connection status.

The QR code is a prototype simulation and must not be represented as production-secure.

Wallet

Include:

- Available balance.
- Spent tokens.
- Reserved tokens for pending requests.
- Transaction history.
- Transaction filters.
- Transaction details.
- Token source.
- Transaction date.
- Transaction status.

Important:

- 1 TOKEN = 1 EGP.
- Tokens accumulate.
- Tokens never expire.
- Balances are not reset at the end of the service year.
- Tokens cannot be transferred between members.

Attendance and Progress

Include:

- Weekly attendance.
- Monthly calendar.
- Vespers attendance.
- Weekly meeting attendance.
- Divine Liturgy attendance.
- Bible participation.
- Current streak.
- Participation milestones.

Use encouraging language.

Do not display public individual or class rankings to members.

Events and Trips

Include:

- Upcoming events.
- Event categories.
- Event details.
- Available seats.
- Registration deadlines.
- Token contribution.
- Remaining cash payment.
- Eligibility requirements.
- Waiting list.
- Booking confirmation.
- Booking cancellation.
- Refund rules.
- My bookings.

Simulate the complete booking lifecycle defined in the PDF.

Withdrawal

Include:

- Available withdrawal balance.
- Withdrawal eligibility.
- Minimum withdrawal amount.
- Quarterly withdrawal restrictions.
- Withdrawal request.
- Pending approval.
- Approved or rejected status.
- Reserved token balance.

Follow the official business rules from the PDF.

Profile

Include:

- Personal information.
- Class information.
- Notification preferences.
- Language.
- Appearance.
- Privacy.
- Account deletion request.
- Logout.

Member Bottom Navigation

Use five primary destinations:

- الرئيسية
- المحفظة
- QR
- الأنشطة
- حسابي

The QR action should have a distinctive but elegant central treatment.

7. Class Servant Application — خادم الفصل

Design a completely different experience optimized for daily service operations.

Servant Home

Include:

- Class name.
- Total members.
- Today's attendance.
- Attendance percentage.
- Active attendance sessions.
- Members requiring follow-up.
- Upcoming events.
- Quick actions.
- Recent activity.

Attendance Management

Include:

- Available attendance sessions.
- Session details.
- Start and end times.
- QR scanner simulation.
- Successful scan feedback.
- Duplicate scan prevention.
- Invalid scan feedback.
- Expired QR feedback.
- Manual attendance registration.
- Required reason for manual registration.
- Offline scan queue simulation.
- Synchronization status.

Respect the attendance session rules and token values defined in the PDF.

My Members

Include:

- Searchable member list.
- Profile avatars.
- Last attendance date.
- Attendance percentage.
- Current token balance.
- Follow-up status.
- Member profile.
- Attendance history.
- Token history.

A class servant must only see members assigned to their own class.

Pastoral Follow-up — الافتقاد

This is a core feature, not a secondary page.

Include:

- Members absent for three consecutive weeks.
- Escalation to the service admin after four consecutive weeks.
- Follow-up priority.
- Last attendance.
- Last follow-up.
- Contact action.
- Follow-up notes.
- Mark as followed up.
- Follow-up history.

Do not automatically send absence messages to members.

Pastoral follow-up must remain human-centered and confidential.

Event Bookings

Include:

- Event booking lists within authorized scope.
- Member booking details.
- Payment status.
- Token contribution.
- Cash contribution.
- Booking date.
- Waiting list status.

Servant Bottom Navigation

- الرئيسية
- أولادي
- تسجيل الحضور
- الافتقاد
- المزيد

8. Score Servant — خادم التقييم

Create a dedicated interface for authorized evaluation activities.

Include:

- Evaluation dashboard.
- Member search across authorized classes.
- Activity selection.
- Initiative participation.
- Special meeting participation.
- Retreat participation.
- Competitions.
- Other configured evaluation activities.
- Single-member token award.
- Group token award for authorized competitions.
- Award preview.
- Confirmation.
- Duplicate award detection.
- Monthly limit validation.
- Award history.

The Score Servant must not have access to financial approvals, system configuration, or unrestricted token adjustments.

9. Service Admin — أمين الخدمة

Create a professional mobile administration experience, with responsive tablet and desktop support.

Admin Dashboard

Include:

- Total members.
- Total servants.
- Active classes.
- Weekly attendance rate.
- Monthly active members.
- Issued tokens.
- Spent tokens.
- Outstanding token liability.
- Annual budget utilization.
- Pending withdrawal requests.
- Upcoming events.
- Follow-up escalation alerts.

Use meaningful charts and clear financial summaries.

Administration Modules

Implement:

- Member management.
- Class management.
- Servant management.
- Role and permission management.
- Attendance session management.
- Token rules and values.
- Monthly and annual limits.
- Participation levels.
- Event management.
- Booking management.
- Waiting list management.
- Class quotas.
- Attendance eligibility rules.
- Withdrawal approval.
- Budget management.
- Reports.
- Audit logs.
- System settings.

Financial Controls

Follow the official requirements for:

- Configurable annual budget.
- Expected annual budget of EGP 200,000.
- Default approved ceiling of EGP 300,000.
- Budget warnings at 70% and 90%.
- Outstanding token liabilities.
- Withdrawal restrictions.
- Approval and rejection workflows.
- Reversal transactions instead of deleting ledger entries.

Event Management

Implement the complete event configuration workflow:

- Event type.
- Name and description.
- Date.
- Price.
- Capacity.
- Registration deadline.
- Minimum token contribution.
- Attendance eligibility conditions.
- Attendance calculation period.
- Class quotas.
- Booking priority.
- Payment deadline.
- Waiting list.
- Automatic waiting-list promotion simulation.
- Refund policy.
- Booking lifecycle.

Admin Navigation

- الرئيسية
- الخدمة
- الأحداث
- المالية
- المزيد

10. Business Rules Engine

Create a shared, centralized mock business rules engine.

Do not scatter hardcoded business logic across UI components.

Implement the official token values, caps, attendance rules, and streak calculations from the PDF.

Default examples:

- Vespers: 15 tokens.
- Weekly meeting before or at 7 PM: 15 tokens.
- Weekly meeting after 7 PM: 8 tokens.
- Divine Liturgy: 15 tokens.
- Bible participation: according to the configured rules.
- Monthly consistency: 25 tokens.
- Retreat: 50 tokens.
- Spiritual conference: 30 tokens.
- Four-week streak: 20 tokens.
- Eight-week streak: additional 35 tokens.
- Twelve-week streak: additional 50 tokens.
- Default annual earning ceiling: 4,000 tokens.
- Minimum cash withdrawal: 1,000 tokens.
- Withdrawal: once per quarter, subject to approval.
- Default minimum event token contribution: 25%.

All configurable values must be editable through the authorized admin settings.

Implement realistic validation and clear feedback.

11. Shared Design System

Build reusable components for:

- Buttons.
- Cards.
- Wallet cards.
- Token balance displays.
- Bottom navigation.
- Headers.
- Avatars.
- Badges.
- Progress bars.
- Attendance calendars.
- QR display.
- Scanner simulation.
- Charts.
- Lists.
- Search fields.
- Filters.
- Bottom sheets.
- Confirmation dialogs.
- Toast notifications.
- Form controls.
- Empty states.
- Loading skeletons.
- Error states.
- Offline states.
- Permission denied states.

Use a consistent 4px/8px spacing system.

Ensure accessible touch targets, readable typography, correct RTL behavior, and consistent icon placement.

12. Gamification

Implement meaningful participation encouragement.

Include:

- Participation streaks.
- Weekly progress.
- Achievement badges.
- Personal milestones.
- Participation levels.

Official levels:

- مبتدئ
- مواظب
- نشيط
- قدوة

Avoid treating participation levels as spiritual rankings.

Individual and class rankings must only be visible to authorized servants and administrators, according to their permitted scope.

13. Privacy and Security

Many members may be minors.

Apply privacy-by-design principles:

- Minimum necessary personal data.
- No public personal information.
- No public member balances.
- No public rankings.
- Role-based data access.
- Confidential follow-up notes.
- Explicit confirmation for sensitive actions.
- Audit trail simulation.
- Account deletion request.
- Safe handling of financial information.

Use fictional demo identities only.

Client-side permissions in this prototype are for demonstration and must not be described as production security.

Production implementation will require server-side authorization and secure authentication.

14. Additional UX Enhancements

The following are proposed UX improvements, not changes to official business rules:

- Dark mode.
- Arabic onboarding screens.
- Branded splash screen.
- Friendly notification center.
- Search and filtering.
- Accessible typography.
- Offline connectivity indicator.
- Smooth page transitions.
- Respectful achievement animations.
- Contextual help.
- Responsive tablet layouts.
- Confirmation screens for important actions.
- Persistent demo state.

Do not add new financial rules, social messaging, public leaderboards, or token transfers.

15. Technical Implementation

Build the prototype inside Claude Artifacts using:

- React.
- TypeScript if supported.
- Tailwind CSS or equivalent structured CSS.
- Lucide icons or an equivalent consistent icon library.
- Recharts or an equivalent chart library if available.
- Reusable functional components.
- Centralized application state.
- Mock service layer.
- Role-based route guards.
- Centralized design tokens.
- Realistic mock data.
- Local persistence when supported.

Use a responsive mobile-first application shell.

Target screen sizes:

- 375px
- 390px
- 430px
- Tablet
- Desktop admin view

Support safe-area spacing and avoid horizontal overflow.

The prototype must run without external API credentials, external backend services, or real personal information.

If a dependency is unavailable in Artifacts, implement a reliable fallback.

16. Demo Data

Create realistic fictional Egyptian church-service data:

- Approximately 150 members.
- Multiple classes.
- Multiple servants.
- Attendance history.
- Token transactions.
- Active attendance sessions.
- Upcoming trips.
- Conferences.
- Pending withdrawal requests.
- Follow-up cases.
- Waiting-list cases.

Use coherent data across all four roles.

Actions performed by one role should update the relevant screens of other roles through shared application state.

17. Required Interactive Scenarios

The reviewer must be able to test:

1. Login as a member.
2. View the member wallet.
3. Display the personal QR code.
4. Switch to a class servant using the demo controls.
5. Scan a member and register attendance.
6. Prevent a duplicate scan.
7. Update the member token balance.
8. Register manual attendance with a reason.
9. Record a pastoral follow-up.
10. Award evaluation tokens as a Score Servant.
11. Book an event using tokens.
12. Record the remaining cash payment.
13. Join an event waiting list.
14. Submit a withdrawal request.
15. Approve or reject the request as an administrator.
16. Configure a token rule.
17. Review budget utilization.
18. Verify that unauthorized actions are blocked.
19. Switch between light and dark mode.
20. Reset the fictional demo data.

Every visible button should work or provide a meaningful explanation when the action is unavailable.

18. Quality Standards

The result must look like a real, premium mobile application, not a wireframe.

Do not:

- Stop after designing the home screen.
- Create disconnected mockups.
- Use non-functional navigation.
- Ignore Arabic RTL.
- Ignore role-specific permissions.
- Expose private information.
- Replace the approved logo with an unrelated symbol.
- Invent conflicting business rules.
- Claim simulated functionality is production-ready.

Prioritize consistency, functionality, visual polish, and usability.

19. Final Deliverables

Deliver:

1. A working interactive React Artifact.
2. The complete TOKEN design system.
3. The branded application shell.
4. All four role-based experiences.
5. Shared demo data and state.
6. Functional navigation and workflows.
7. Light and dark themes.
8. A role and permission matrix.
9. A screen inventory.
10. A concise list of prototype assumptions and limitations.

If implementation size becomes a constraint, prioritize a working shared application shell and complete core workflows, then extend the same Artifact without breaking previous functionality.

Do not respond with a design proposal only.

Start building the interactive Artifact now.

## Corrections before 0.5.0 (remove member classification, financial approval routing, …)

> Source: `attachment.txt`

Continue improving the existing TOKEN Artifact.

The current improvements are accepted for further review, but this is NOT final product approval.

We are still in the interactive prototyping phase. Do not start production backend development.

Before publishing the next version, implement and verify the following corrections.

### 1. Completely remove member classification

The original request was to completely remove:

- مبتدئ
- مواظب
- نشيط
- قدوة

Do not simply hide these classifications from members.

Remove them from member, servant and admin interfaces, settings, reports and business rules.

Remove the option to re-enable these classifications.

Keep attendance statistics, participation history, token balances and attendance streaks.

Non-ranking achievement badges may remain, provided they do not classify members or compare their spiritual value.

### 2. Correct financial approval permissions

Do not automatically allow every class servant to approve financial transactions.

Use the following approval routing:

1. Assigned event collector for the member's class.
2. Explicitly authorized backup collector, if configured.
3. Service Admin as the fallback.

Only servants with explicit financial approval permission may approve payments.

The admin can configure these assignments for each event and class.

Prevent duplicate approvals and duplicate token deductions.

### 3. Complete dynamic administration

Audit the existing admin experience and ensure that the admin can manage all supported operational rules without changing source code.

Include:

- Token values and earning limits.
- Attendance rules.
- Streak rules.
- Service year.
- Event booking rules.
- Minimum token contributions.
- Payment methods.
- InstaPay recipient information.
- Payment deadlines.
- Reminder timing.
- Collection responsibilities.
- Approval permissions.
- Cancellation and refund policies.
- Withdrawal rules.
- Budget limits.
- Notification templates.
- Optional feature visibility.

Verify that changing a setting immediately affects the relevant workflows.

Do not silently modify historical financial transactions.

### 4. Improve payment and booking edge cases

Test:

- Booking with 100% tokens.
- Insufficient token balance.
- Partial cash payments.
- Incorrect InstaPay screenshots.
- Duplicate transfer references.
- Rejected payments.
- Replacement payment evidence.
- Expired payment deadlines.
- Booking cancellation.
- Token reservation and release.
- Refunds of confirmed payments.
- Fully booked events.
- Class quotas and waiting lists.
- Collector reassignment.
- Unauthorized approval attempts.

Preserve the eight official booking lifecycle states and use separate payment and approval statuses where necessary.

### 5. Account invitation and recovery

Keep the account creation workflow interactive for the prototype.

Verify:

- Unique usernames.
- Temporary password simulation.
- First-login password change.
- Password reset simulation.
- WhatsApp invitation sharing.
- Account activation and suspension.
- Role and class assignment.

Clearly distinguish demo authentication from production authentication.

Do not publish real member information, passwords, payment screenshots or API credentials.

### 6. Improve the demonstration experience

Add a clearly organized demo scenario center.

Include end-to-end scenarios for:

- Member registration.
- Servant registration.
- Event creation.
- Cash booking.
- InstaPay booking.
- Payment correction.
- Booking approval.
- Booking rejection.
- Refund.
- Permission management.
- Dynamic configuration.

Allow the reviewer to switch between demo roles and observe the same shared simulated application state.

### 7. Regression testing

Re-run all previously successful tests and add tests for the corrections above.

Do not mark tests as passed unless they were actually executed.

Update the requirements traceability matrix.

Keep requirements marked as awaiting product owner approval until explicitly approved.

### 8. Publish the updated demo

Yes, publish the updated version to the existing GitHub repository:

https://github.com/ibrahimsedhom/token-app

Use the existing main branch and preserve the working GitHub Pages deployment configuration.

Keep the same public application URL:

https://ibrahimsedhom.github.io/token-app/

Do not create another repository or another application.

Verify the GitHub Actions deployment status and the published application URL.

Report the version number, commit SHA, deployment result, implemented changes, test results and remaining limitations.

If repository access is unavailable, state that clearly and provide the updated Artifact export instead.

### 9. Project scope

We are still developing and reviewing the interactive Artifact.

Do not implement a production backend, real database, real WhatsApp API or actual payment integration yet.

Preserve the approved TOKEN logo, burgundy and gold identity, Arabic RTL interface, light and dark modes, and all existing working functionality.

Do not declare the product design final.

Implement the corrections directly and publish the updated prototype for the next review cycle.

## TOKEN 0.6.0 prompt (hierarchy, interaction design, validation)

> Source: `attachment.txt`

# TOKEN 0.6.0 — Complete Organizational Hierarchy, Interaction Design & Prototype Validation

Continue working on the existing TOKEN 0.5.0 Artifact.

The current release is accepted for continued review, but it is NOT final product approval.

We are still in the interactive design and prototyping phase, before writing any production software.

The previous Master Product Prompt remains the source of truth. Do not forget, remove or postpone its requirements without explicitly reporting them.

## 1. Product Owner Decisions

The following decisions are confirmed for the next prototype iteration:

- Add multiple families/services to the demo.
- Completely remove individual member rankings.
- Preserve aggregated attendance statistics for authorized administration.
- Preserve the current image management implementation.
- Complete the dynamic organizational hierarchy.
- Complete all loader, spinner and interaction states.
- Complete the application sound system.
- Continue working on the same Artifact and GitHub repository.
- Do not start real production development.

## 2. Preserve the Core Product Vision

TOKEN is a Coptic Orthodox Church service management and engagement application.

It connects:

- Church.
- Families and classes.
- Servants and members.
- Attendance.
- Pastoral follow-up.
- Bible participation.
- Activities and competitions.
- Token-based encouragement.
- Trips and bookings.
- Communication.
- Service administration.

Do not turn TOKEN into a generic financial rewards application or a traditional administrative dashboard.

Preserve the spiritual, community-oriented and pastoral purpose of the product.

## 3. Complete Organizational Hierarchy

The correct organizational structure is:

الكنيسة
→ أمين عام الخدمة
→ الأسرة / الخدمة
→ الفصول
→ الخدام والمخدومين

Family and Service represent the same organizational entity.

Do not create an additional hierarchy level.

Each family must have its own designated Family Admin.

Create at least three fictional demo families:

- أسرة ابتدائي
- أسرة إعدادي
- أسرة ثانوي

Create multiple classes under each family.

Populate approximately 150 fictional members across the families.

Assign multiple servants to classes.

Create separate demo accounts for each Family Admin.

Include a General Service Admin account.

Include a servant with multiple class assignments.

Include a servant with assignments in more than one family.

All families, classes, names, images, administrators and assignments must be dynamically manageable.

Do not hardcode the hierarchy into the frontend.

## 4. General Service Admin Experience

The General Service Admin must be able to manage the entire church structure.

Provide a comprehensive administration screen:

"إدارة الأسر والفصول"

The General Service Admin must be able to:

- Create a family.
- Edit a family.
- Upload family logo and cover image.
- Assign its Family Admin.
- Replace its Family Admin.
- Create classes.
- Create servants.
- Assign servants to classes.
- Add members.
- Transfer servants between classes.
- Transfer servants between families.
- Transfer members between classes.
- Transfer members between families.
- Add additional assignments.
- Activate or suspend accounts.
- Archive organizational units safely.
- Manage global settings.
- Review reports across families.

Provide a visual organization tree with expandable nodes.

Provide contextual quick actions on every family and class.

General administration may be represented internally through a permission rather than a separate role, provided its scope is explicit, protected and independently testable.

## 5. Family Admin Experience

Each Family Admin must have access only to their authorized family.

For example:

أمين أسرة ثانوي

Can manage:

- All Secondary School classes.
- Assigned servants.
- Members.
- Attendance.
- Pastoral follow-up.
- Trips and activities.
- Family reports.
- Authorized financial workflows.
- Family-level settings.

The Family Admin must be able to create new classes and assign existing or new servants.

The Family Admin must be able to transfer members and servants between classes within the same family.

Cross-family transfers require General Service Admin authorization.

A Family Admin must not automatically inherit unrestricted financial approval permissions.

## 6. Critical: Servants Can Create Members

This was explicitly requested by the Product Owner.

Verify that every authorized Class Servant can create a member directly from the servant interface.

Do not require switching to an administrator account.

Provide visible buttons:

"إضافة مخدوم"

On:

- Servant home.
- أولادي.
- Class details.
- Contextual quick actions.

When creating a member:

- Enter member information.
- Upload an optional profile photo.
- Select an authorized class.
- Generate or enter a unique username.
- Create the simulated account.
- Generate temporary credentials or an activation invitation.
- Copy the invitation.
- Share the invitation through WhatsApp manually.

Automatically determine the family and class from the servant's authorized assignments.

Do not allow selection of unauthorized classes.

If the servant has only one class, preselect and lock the organizational fields.

The newly created member must immediately appear in all relevant lists, statistics and dashboards.

The new member must be able to log in using the simulated account.

Test this complete journey without switching to an admin account.

## 7. Assignment and Transfer Center

Create a complete management module:

"التعيينات والنقل"

Support:

- Servant transfer within a family.
- Servant transfer between families.
- Member transfer within a family.
- Member transfer between families.
- Additional servant assignment.
- Temporary servant assignment.
- Ending an assignment.
- Changing Family Admin.
- Assigning multiple classes.

Each transfer must include:

- Person.
- Current assignment.
- New assignment.
- Effective date.
- Reason.
- Authorized actor.
- Confirmation preview.

Preserve:

- Account identity.
- Username.
- Profile photo.
- Token balance.
- Attendance history.
- Booking history.
- Financial transactions.
- Historical organizational records.
- Audit history.

Review pending approvals when a responsible servant is transferred.

Reassign pending responsibilities to an authorized replacement when required.

Do not automatically transfer access to confidential pastoral records without evaluating permissions.

Display organizational history in the person's profile.

## 8. Annual Promotion

Complete an interactive annual promotion design.

Arabic title:

"ترحيل الفصول"

Support:

- Individual promotion.
- Bulk class promotion.
- Cross-family promotion.
- Promotion preview.
- Exceptions.
- Effective date.
- Confirmation.
- Audit history.

Example:

تالتة إعدادي → أولى ثانوي

Preserve the same member account and accumulated token wallet.

Tokens must never expire or reset because of promotion.

Treat this module as a proposed operational improvement awaiting final Product Owner approval.

## 9. Remove Individual Rankings Completely

Remove the individual member ranking screen permanently.

Remove related:

- Navigation.
- Settings.
- Feature flags.
- Ranking components.
- Individual competitive reports.
- Token-based member ordering presented as a leaderboard.

Do not reintroduce:

مبتدئ، مواظب، نشيط، قدوة.

Preserve:

- Personal token balance.
- Attendance history.
- Personal attendance streak.
- Participation summaries.
- Non-ranking achievement badges.

Replace the ranking module with:

"متابعة الخدمة"

Provide operational attendance and pastoral follow-up information.

Aggregated family and class statistics may remain available to authorized administrators.

Do not measure spiritual value through tokens or participation statistics.

## 10. Preserve and Extend Image Management

Retain every working image-management feature from version 0.5.0.

Integrate images throughout the new multi-family hierarchy.

Support:

- Church logo and cover.
- Family logo and cover.
- Class image.
- Family Admin profile photo.
- Servant photo.
- Member photo.
- Activity image.
- Event gallery.
- Competition image.
- Bible assignment image.
- Announcement image.

Every image-enabled entity must support appropriate:

- Upload.
- Preview.
- Crop.
- Reposition.
- Replace.
- Remove.
- Fallback.
- Validation.
- Loading.
- Success.
- Error handling.

Use fictional or illustrated demo identities only.

Keep the main TOKEN brand identity unchanged.

Church and family branding must complement TOKEN rather than replace it.

Never publish real member photos or sensitive information to GitHub.

## 11. Complete Global Loading and Spinner System

This is a mandatory design requirement.

Create a unified loading design system instead of implementing inconsistent spinners in separate screens.

Include:

- Branded application splash screen.
- Initial application boot loader.
- Page transition loader.
- Full-page loading state.
- Section loader.
- Skeleton cards.
- Skeleton member lists.
- Skeleton event cards.
- Table loading state.
- Image loading placeholder.
- Button spinner.
- Form submission state.
- Progress indicator.
- Upload progress.
- Refresh state.
- Offline synchronization state.

Use the approved TOKEN icon and burgundy/gold identity.

The loading experience must feel consistent and premium.

Every relevant simulated operation must demonstrate an appropriate state.

Examples:

- Login.
- Loading organizational context.
- Switching authorized assignments.
- Creating members.
- Creating servants.
- Creating families.
- Saving settings.
- Uploading images.
- Publishing trips.
- Submitting bookings.
- Uploading InstaPay evidence.
- Approving payments.
- Rejecting bookings.
- Generating reports.
- Transferring users.
- Recording attendance.
- Refreshing QR codes.
- Synchronizing offline records.

Prevent duplicate submissions while an action is processing.

Do not use unnecessarily long artificial delays.

Use determinate progress where actual progress is available and indeterminate loading where it is not.

Do not display a loader on every simple synchronous interaction.

## 12. Complete Application States

Every screen must be reviewed for:

- Default state.
- Loading state.
- Empty state.
- Error state.
- Success state.
- Disabled state.
- Permission denied state.
- Offline state.
- Confirmation state.
- Retry state.

Provide appropriate feedback using:

- Toast notifications.
- Inline validation.
- Confirmation dialogs.
- Bottom sheets.
- Status indicators.
- Retry actions.
- Helpful empty-state illustrations.

Add a section in the Demo Center:

"حالات واجهة المستخدم"

Allow reviewers to preview the main loading, empty, error, offline and success states without causing real failures.

Support reduced-motion preferences and accessible feedback.

## 13. Complete Sound Design System

Implement a centralized lightweight sound service inside the interactive prototype.

Sounds must actually play when the supported interaction occurs.

Do not implement decorative sound settings that have no functionality.

Required sound events:

- Successful login.
- Successful QR attendance scan.
- Invalid or duplicate QR scan.
- New notification.
- Token award.
- Successful booking submission.
- Booking approval.
- Warning.
- Error.
- Successful form submission.
- Achievement completion.

Use subtle, short, professional sound effects.

Sound effects should communicate meaningful feedback.

Do not use loud celebration sounds, casino-style effects or distracting background music.

Do not automatically play sounds before the browser permits audio through user interaction.

Provide a clear sound settings screen:

"الأصوات والتنبيهات"

Include:

- Enable or disable all sounds.
- Notification sounds.
- QR scanner sounds.
- Success sounds.
- Warning and error sounds.
- Volume control.
- Sound preview.
- Restore default settings.

Support optional vibration feedback where the device and browser support it.

Respect accessibility preferences.

Every audio notification must have an equivalent visual notification.

Individual users must be able to mute sounds.

Administrators may configure defaults, but should not force audible sounds on users.

Persist personal sound preferences in the local prototype state.

## 14. Dynamic Business Configuration Audit

Review all configuration throughout the current application.

Specifically fix the previously reported hardcoded streak labels.

When the admin changes milestone periods, all relevant:

- Labels.
- Progress indicators.
- Reward descriptions.
- Calculations.
- Notifications.

Must reflect the current configuration.

Audit all other configurable values for similar inconsistencies.

Include:

- Token reward amounts.
- Attendance cutoff times.
- Weekly and annual limits.
- Booking minimum contributions.
- Withdrawal restrictions.
- Payment deadlines.
- Reminder timing.
- Absence thresholds.
- Budget thresholds.
- Service year dates.

Allow global defaults and authorized family-specific overrides.

Do not rewrite historical financial transactions after configuration changes.

## 15. Review the Complete Original Product Scope

Do not limit this release to images and hierarchy.

Review every module specified in the original requirements and all subsequent Master Prompts.

Verify the existence and functionality of:

- Authentication.
- Member management.
- Servant management.
- Family administration.
- Attendance.
- QR scanning.
- Offline attendance simulation.
- Token rules.
- Token wallet.
- Withdrawal requests.
- Trips.
- Bookings.
- Cash payments.
- InstaPay evidence.
- Approval routing.
- Waiting lists.
- Refunds.
- Pastoral follow-up.
- Bible participation.
- Competitions.
- Notifications.
- Reports.
- Budget management.
- Settings.
- Audit history.
- Image management.
- Sound management.
- UX loading and feedback states.

Create a gap analysis against the original requirements.

Do not mark a module complete merely because a screen exists.

## 16. Shared State and Organizational Isolation

All roles must operate on the same coherent simulated application state.

Demonstrate that:

- A newly created family appears immediately.
- A new servant assignment updates navigation and permissions.
- A new member appears under the correct family and class.
- A transferred member retains their wallet.
- Attendance updates the correct organizational reports.
- Booking approval updates the wallet and financial dashboard.
- A user cannot access unauthorized sibling families.
- Images and branding update all relevant screens.

Clearly distinguish local browser simulation from real multi-user backend synchronization.

## 17. Mandatory Demo Accounts

Provide easy access to demo accounts for:

- General Service Admin.
- Primary Family Admin.
- Preparatory Family Admin.
- Secondary Family Admin.
- Class Servant.
- Multi-class Servant.
- Multi-family Servant.
- Score Servant.
- Servant without financial approval permission.
- Member.

Provide visible quick-login options.

Use fictional demo credentials only.

Clearly mark the public application as a prototype.

## 18. Mandatory End-to-End Acceptance Tests

Re-run all previously successful regression tests, including the reported 115 numbered checks from versions 0.4.0 and 0.5.0.

Add new tests for:

1. Creating a new family.
2. Assigning a Family Admin.
3. Creating a class.
4. Assigning multiple servants.
5. Servant creating a member directly.
6. New member account login.
7. Family-level access isolation.
8. Class-level access isolation.
9. Unauthorized financial approval.
10. Servant transfer within a family.
11. Servant transfer between families.
12. Member transfer between families.
13. Preserving token balance.
14. Preserving historical records.
15. Reassigning pending responsibilities.
16. Changing Family Admin.
17. Multi-assignment context switching.
18. Annual promotion.
19. Complete removal of individual rankings.
20. Dynamic streak labels.
21. Branded application loading.
22. Button loading.
23. Duplicate submission prevention.
24. Upload progress and validation.
25. Empty states.
26. Error and retry states.
27. Permission denied states.
28. Offline states.
29. Sound preview.
30. QR success sound.
31. QR failure sound.
32. Notification sound.
33. Global sound mute.
34. Sound preference persistence.
35. Image and branding updates across multiple families.
36. Existing attendance workflows.
37. Existing booking workflows.
38. Existing payment workflows.
39. Existing withdrawal workflows.
40. Existing financial and token integrity.

Execute the tests rather than simply listing them.

Report the actual results and any remaining failures.

Separate automated logic tests from actual UI interaction tests.

Do not claim successful browser testing if the browser was unavailable.

## 19. Requirements Traceability

Update the visible requirements matrix.

For each requirement include:

- Requirement ID.
- Description.
- Original source or change request.
- Affected roles.
- Affected screens.
- Implementation status.
- Test references.
- Known limitations.
- Approval status.

Use the following statuses:

- Pending.
- Implemented.
- Tested.
- Awaiting Product Owner Approval.
- Approved.
- Deferred to Production.

Do not mark any new requirement as approved without explicit Product Owner confirmation.

Document the proposed annual promotion and extended spiritual engagement features separately from previously confirmed requirements.

## 20. GitHub Pages Deployment

Continue using the same repository:

https://github.com/ibrahimsedhom/token-app

Branch:

main

Public prototype:

https://ibrahimsedhom.github.io/token-app/

Publish version 0.6.0 — Preview 6.

Preserve the current working GitHub Pages deployment workflow.

Publish the updated Artifact and static GitHub Pages prototype.

Verify:

- Commit SHA.
- Workflow status.
- Deployment result.
- Version shown in the application.
- Published application URL, when accessible.

Do not silently reset existing local prototype data.

Attempt a safe migration where possible.

Document any unavoidable reset.

Do not publish real personal data, credentials, member photos or payment screenshots.

## 21. Strict Design-First Rule

We are still designing the product.

Do not implement:

- Real backend.
- Real database.
- Production authentication.
- Real payment integration.
- Real WhatsApp API integration.
- Production file storage.
- Production infrastructure.

Only create the interactive frontend code necessary to demonstrate and validate the Artifact.

The prototype is not the final production implementation.

The approved Artifact will later be used to prepare the complete production development specification.

## 22. Final Deliverables

Deliver:

- Updated TOKEN 0.6.0 Artifact.
- Working multi-family hierarchy.
- Complete General Admin experience.
- Complete Family Admin experience.
- Direct member creation by servants.
- Transfer and assignment workflows.
- Updated image management.
- Complete loading and spinner design system.
- Functional sound system.
- Removal of individual rankings.
- Dynamic configuration corrections.
- Complete requirements gap analysis.
- Updated demonstration scenarios.
- Updated requirements matrix.
- Actual test report.
- GitHub Pages deployment.
- Remaining open product decisions.
- Remaining prototype limitations.

Do not declare the final design approved.

Do not start the production implementation.

Continue developing the same TOKEN Artifact now.
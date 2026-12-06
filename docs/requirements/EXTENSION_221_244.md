# TOKEN 0.13.0 — PRODUCT DECISIONS, FUNCTIONAL COMPLETION & FINAL DESIGN CLOSURE

## 221. Project Continuity

Continue working on the existing TOKEN interactive Artifact.

Current baseline: TOKEN 0.12.0.

Repository:
https://github.com/ibrahimsedhom/token-app

Branch:
main

GitHub Pages:
https://ibrahimsedhom.github.io/token-app/

Existing Artifact:
https://claude.ai/artifact/B1wMrQJs39r5sNkkxCy6G8

Preserve all previous specifications, functionality, design decisions, financial rules, source code, test suites and deployment workflows.

The current release contains 70 requirement groups:

- 37 implemented and tested.
- 16 awaiting policy decisions.
- 8 partially implemented.
- 4 awaiting visual approval.
- 5 production-only.
- 0 completely missing.

The objective of this release is to close all remaining design-phase functional gaps, apply the product decisions below and prepare TOKEN for final design review.

Do not introduce unnecessary new modules.

Do not begin Flutter production development.

Do not implement the real backend or database.

Do not connect real external providers.

## 222. Product Decision Baseline

Apply the following selected product decisions as the next prototype baseline.

Record them in PRODUCT_DECISIONS.md and the Product Owner Decision Center.

These decisions authorize the proposed prototype behavior. They do not constitute final visual approval or approval to begin production.

### Account and Security Decisions

- Activation invitation validity: 72 hours by default.
- Password reset validity: 30 minutes by default.
- Both values are configurable by authorized administrators.
- Activation and reset links are purpose-bound and single-use.
- Successful password reset revokes existing sessions.
- Existing passwords must never be displayed or exported.
- Account suspension preserves balances and history.
- Account reactivation must be explicit.
- General Admin recovery supports an authorized backup administrator and a documented secure emergency recovery procedure.
- Protect the last General Admin account.
- Never allow ordinary users to recover privileged accounts through unverified phone numbers.

### Closed Account Decisions

- Closing an account never forfeits its balance.
- Preserve the available balance, financial history and ledger.
- Keep the financial entitlement recorded until authorized settlement.
- No automatic donation, transfer, refund or withdrawal.
- Existing withdrawal rules remain applicable.
- Account closure must not silently bypass unresolved bookings, reserved balances or financial obligations.
- Preserve the minimum necessary financial records while respecting applicable privacy requirements.

## 223. Organizational Decisions

Maintain one independent deployment per church.

The hierarchy remains:

Church → General Service Admin → Family/Service → Optional Classes → Servants and Members.

Family and service represent the same organizational entity.

Support:

- Families with classes.
- Families without classes.
- Optional Class Admin.
- Optional Servants Coordinator.
- Multiple responsibilities.
- Multiple scoped role assignments.
- Custom roles.
- Temporary assignments.
- Delegated responsibilities.

Family Admins may manage promotions and transfers within their own authorized family.

Cross-family transfers require General Admin authorization.

Graduating members may transfer to the next eligible family or receive a graduated status.

Do not automatically delete graduated members.

Preserve accounts, balances, attendance, competitions, financial history and historical organizational assignments.

## 224. Permission Decisions

Retain the centralized resource-aware authorization engine.

Permission precedence:

1. Active account and identity validation.
2. Organizational scope validation.
3. Explicit Deny.
4. Explicit Allow.
5. Scoped custom roles.
6. Responsibilities.
7. Base role permissions.

Protected system invariants must be handled separately.

Locked permissions must be narrowly defined and documented.

Prevent:

- Self-escalation.
- Unauthorized delegation.
- Cross-family access.
- Cross-class access.
- Invalid resource contexts.
- Contradictory resource identifiers.
- Indirect privilege escalation.
- Migration restoring revoked permissions.

Support temporary permissions with expiration dates.

All sensitive actions must have audit history.

Preserve the approved Family Admin delegation workflow for payment approval within the permitted scope.

## 225. Complete Simple and Advanced Permission Modes

Close requirement R051.

Implement two actual modes inside the permissions center.

### Simple Mode

Designed for non-technical church administrators.

Provide clear Arabic responsibility presets:

- إدارة المخدومين
- تسجيل الحضور
- الافتقاد والمتابعة
- إعداد المسابقات
- نشر المسابقات
- إدارة الرحلات
- تحصيل المدفوعات
- اعتماد المدفوعات
- التقارير والتصدير
- تغطية فصل أثناء غياب الخادم

Each preset must show:

- Granted capabilities.
- Organizational scope.
- Duration.
- Affected users.
- Sensitive operations.
- Effective permission preview.

### Advanced Mode

Expose all applicable individual permissions.

Support:

- Inherit.
- Allow.
- Deny.
- Family scope.
- Class scope.
- Expiration.
- Effective permission source.
- Permission explanation.
- Search.
- Groups.
- Comparison.
- Audit history.

Both modes must operate on the same permission engine and shared state.

Switching modes must not remove or silently modify existing overrides.

Do not allow a simple preset to bypass protected permission rules.

## 226. Complete the Unified Member Profile

Close requirement R007.

The member profile must become the primary authorized operational workspace for a member.

Provide complete sections for:

- Personal information.
- Profile photo.
- Guardian information.
- Contact information.
- Structured address.
- Google Maps location simulation.
- Family and class.
- Organizational assignments.
- Attendance.
- Attendance corrections.
- Token wallet.
- Transactions.
- Bookings.
- Payments.
- Withdrawals.
- Exceptions.
- Bible reading plans.
- Reading progress.
- Competition participation.
- Personal competition results.
- Smart Practice history.
- Pastoral follow-up.
- Account status.
- Activation invitations.
- Session management.
- Transfers.
- Audit history.

Complete the reading-plan tab.

Authorized staff must be able to view the assigned plans, individual progress, completed activities and relevant follow-up actions.

Do not expose financial, pastoral or location details to unauthorized roles.

Provide direct actions instead of requiring unnecessary navigation across multiple screens.

## 227. Complete Entity-by-Entity CRUD Audit

Close requirement R004.

Review every entity in CRUD_MATRIX.md.

For each entity, evaluate:

- Create.
- List.
- Details.
- Search.
- Filter.
- Edit.
- Archive.
- Restore.
- Delete policy.
- Dependency validation.
- Permissions.
- Audit history.

Complete genuinely missing operations.

Do not blindly add hard-delete buttons.

Financial records, attendance history, audit entries, finalized results and other historical records must remain protected.

Use corrections, reversals, cancellation or archive workflows where appropriate.

Specifically review:

- Question bank history and restoration.
- Event reopening.
- Attendance session reopening.
- Exception renewal and restoration.
- Reconciliation settlement.
- Pastoral follow-up editing.
- Failed import retry.
- Reading plan lifecycle.
- Organizational entity management.

Document operations that are intentionally unavailable and explain why.

## 228. Financial Rules and Token Integrity

Preserve the original financial requirements.

Do not modify original reward amounts or earning restrictions without an explicitly authorized rule change.

Core financial baseline:

- 1 Token = 1 EGP.
- Tokens never expire.
- No transfers between members.
- Annual earning cap: 4,000 Tokens by default.
- Quarterly withdrawals.
- Minimum withdrawal: 1,000 Tokens.
- Default event minimum token contribution: 25%.
- Event-specific contribution settings remain configurable.
- Expected annual budget: EGP 200,000.
- Budget ceiling: EGP 300,000.
- Budget alerts at 70% and 90%.

Preserve all original earning activities, amounts, frequency restrictions and streak rules from the original requirements document.

Do not reinterpret original values as new unapproved proposals.

Maintain:

- Rule versioning.
- Effective dates.
- Historical rule snapshots.
- Reward caps.
- Duplicate prevention by source.
- Reservations.
- Refunds.
- Reversals.
- Reconciliation.
- Budget monitoring.

Never delete finalized financial transactions.

Never silently create a negative available balance.

Every financial correction must be traceable to its original transaction.

New rewards introduced by additional modules must remain configurable and must not bypass the original approved financial limits.

## 229. Member Exception Decisions

Preserve the original member-level exception requirement.

The exception switch must remain inside the member profile.

An authorized active exception allows:

- Bypass of the configured attendance eligibility requirement.
- Zero mandatory token contribution.
- Full cash booking.

Default behavior:

- Full cash payment.
- Voluntary token contribution disabled by default.
- Authorized settings may enable voluntary use.
- When enabled, any permitted whole-token amount may be selected.

Do not automatically deduct tokens.

Do not fabricate attendance or grant unearned rewards.

Preserve capacity, class quotas, registration deadlines, payment confirmation and other booking rules.

Exception changes must not rewrite historical confirmed bookings.

## 230. Daily Competition Decisions

Keep the default daily competition schedule:

10:00 PM to 11:00 PM, Africa/Cairo timezone.

Allow authorized family-specific configuration.

Every scored question requires a valid model answer.

Missing or invalid model answers block publication.

Support:

- Automatic grading.
- Autosave.
- Automatic submission at closing time.
- Configurable reward rules.
- Question bank reuse.
- Weekly and monthly preparation.
- Calendar scheduling.
- Preparation and publication permissions.
- Optional review gate.

Default result policy:

Daily competition results and model answers are released after the competition closes for all participants.

An authorized review gate may delay publication.

Never reveal model answers while eligible attempts remain open.

## 231. Live Competition Decisions

Default question duration: 20 seconds.

Allow configurable durations.

Winner selection defaults to:

1. Highest number of correct answers.
2. Lowest valid response time as tie-breaker.
3. Shared winners if genuinely tied.

Provide accuracy-only and other explicitly configured scoring modes.

Freeze the scoring policy when the competition starts.

Participants with zero correct answers cannot win.

Simulated participants cannot take real winner positions or receive real rewards.

For live competitions, result review before publication is enabled by default.

Keep result publication, winner publication, regrading and reward distribution as separate authorized actions.

Do not implement a permanent individual leaderboard.

## 232. Team Competition Decisions

Support both:

- Automatic balanced team formation.
- Manual team formation.

Allow team names, colors and authorized reassignment before competition start.

Freeze assignments at the start.

Use the documented team scoring formula and display it clearly before starting.

Preserve the current assigned-member denominator and the treatment of unanswered questions unless a separately approved configuration changes the scoring method.

Reward:

5 Tokens per eligible member of the winning team who actually participated.

Absent members receive no reward by default.

Prevent duplicate rewards.

Practice competitions grant no Tokens.

## 233. Result Privacy Decisions

Members can view their own competition results.

Authorized staff can view named results only within their permitted scope.

Separate permissions for:

- Own results.
- Named results.
- Aggregate results.
- Publish results.
- Publish winners.
- Regrade.
- Distribute rewards.
- Export.

Public winner names require appropriate consent, including guardian consent where necessary.

Remove permanent individual ranking screens.

Do not classify members as beginner, regular, advanced or exemplary.

Do not create spiritual performance scores.

Learning analytics must measure learning activities and question performance only.

## 234. Bible Reading and Complete-the-Verse Decisions

Retain the original Bible reading reward values and weekly cap.

Additional reading completion bonus:

Disabled by default.

It may be enabled through an authorized reward rule.

Complete-the-verse questions are included in the product design.

Suggested Arabic Bible source: Van Dyke translation, subject to church approval and applicable usage rights.

Do not treat this suggested source as formally approved.

Until the church approves the source:

- Keep the verse-question publishing restriction.
- Use clearly labeled demonstration content.
- Do not invent biblical quotations.

Support verse references, approved answers, Arabic normalization and human review.

## 235. Complete Advanced Question Import

Close requirement R055.

Support structured import and export of all applicable question types:

- Single choice.
- Multiple choice.
- True/false.
- Image.
- Ordering.
- Matching.
- Short answer.
- Poll.
- Complete the verse.
- Audio metadata.

Provide a documented JSON or structured CSV schema.

Support:

- Import templates.
- Question type detection.
- Model answer validation.
- Duplicate detection.
- Field mapping.
- Error reporting.
- Import preview.
- Row-level correction.
- Safe retry.

Polls are unscored and must never affect rewards or winner selection.

Image and audio content may remain clearly labeled simulations where real file infrastructure is not available.

Do not pretend unsupported binary file formats were successfully parsed.

## 236. Question Bank Version History

Provide a complete question history experience.

Include:

- Original question.
- Current question.
- Previous versions.
- Author.
- Modification date.
- Change reason.
- Question text changes.
- Answer changes.
- Model answer changes.
- Difficulty changes.
- Usage history.

Provide a side-by-side change comparison.

Restoring an older question creates a new version.

Do not modify the question snapshot used in a completed competition.

## 237. Smart Practice History

Preserve Smart Practice without Tokens or rankings.

Add private personal practice history.

Include:

- Practice date.
- Topics.
- Questions attempted.
- Correct and incorrect answers.
- Questions requiring revision.
- Personal learning progress.
- Suggested practice.

Do not expose individual practice history publicly.

Do not create competitive or spiritual rankings from practice data.

Use the existing question bank and learning analytics engine.

## 238. Database-First Onboarding

The central production database will be the authoritative source of member and servant data.

Excel is not required for the primary onboarding workflow.

Support structured existing database migration.

Preserve stable external member identifiers.

Provide:

- Mapping.
- Validation.
- Preview.
- Duplicate detection.
- Existing record matching.
- Family and class mapping.
- Controlled insert and update.
- Error correction.
- Retry.
- Import audit.

Reject cross-family unauthorized updates.

Reject duplicate source identifiers.

Shared guardian phone numbers must not automatically merge children.

Updating existing member information must never reset the wallet or recreate an existing account.

Provide bulk account creation and WhatsApp activation invitation preparation.

## 239. Complete Reports and Exports

Review all existing report types.

Provide appropriate formats:

- CSV.
- Excel XLSX where practical.
- Printable PDF.
- Structured JSON for authorized technical migration.

Clearly distinguish a genuine XLSX export from CSV opened in Excel.

Clearly distinguish generated PDF files from browser print-to-PDF.

Do not silently truncate exported datasets.

Provide:

- Date filters.
- Family filters.
- Class filters.
- Member filters.
- Status filters.
- Field selection.
- Row counts.
- Export preview.
- Sensitive field authorization.
- Audit history.

Prevent CSV formula injection.

Never export existing passwords, password hashes or activation secrets.

## 240. Restore Original Requirements and Documentation

Resolve the missing original requirements evidence.

The exact original §§84–101 text exists in an earlier project discussion and must be provided separately if it is unavailable in your current context.

Do not claim the consolidated restatement is verbatim.

Keep both the original and the interpreted implementation mapping when the original is supplied.

The two audio requirements specify:

- A member-profile exception switch.
- Attendance and minimum-token exemptions.
- Full cash booking for members who serve elsewhere during the same meeting time.

Preserve the actual audio transcripts when supplied.

Do not fabricate transcript wording.

Update all outdated documentation.

In particular:

- PRODUCT_GAPS.md
- CRUD_MATRIX.md
- PRODUCT_DECISIONS.md
- KNOWN_LIMITATIONS.md
- MASTER_REQUIREMENTS_INDEX.md
- DESIGN_READINESS_REPORT.md
- MOBILE_REVIEW_GUIDE.md
- PERMISSIONS_MATRIX.md
- SCREEN_INVENTORY.md
- TEST_REPORT.md
- AUTHORIZATION_AUDIT.md

Remove stale gap classifications only when the corresponding functionality is actually complete.

All documents must reference the actual current release.

## 241. Mobile Design Completion

Preserve the approved TOKEN branding and church-compatible colors.

Review all applicable screens for:

- Arabic RTL.
- Responsive phone layouts.
- Native-style navigation.
- Bottom sheets.
- Forms.
- Keyboard handling.
- Dark mode.
- Touch targets.
- Long Arabic names.
- Large text.
- Large member lists.
- Empty states.
- Loading states.
- Spinners.
- Skeleton loaders.
- Success states.
- Error states.
- Retry states.
- Offline states.
- Permission-denied states.
- Unsaved changes.
- Sound feedback.

Provide a structured real-device review checklist for Android and iPhone.

Automated browser viewport testing is not equivalent to real-device approval.

Do not claim that a physical device was tested unless it was actually tested.

## 242. Production Architecture Boundary

Retain the future production technology direction:

- Flutter.
- Dart.
- Android.
- iOS.
- Shorebird OTA updates.
- Firebase Cloud Messaging.
- Apple Push Notification Service.
- Google Maps.
- WhatsApp Business Cloud API.
- Central Backend API.
- Central Database.
- Secure private file storage.

The backend framework and database engine remain undecided.

Do not select or implement them during this prototype release.

Keep the design suitable for migration into Flutter and a secure backend.

Use one independent deployment per church.

Do not introduce unnecessary multi-tenant SaaS complexity.

## 243. Mandatory Testing and Release

Preserve the existing 717 scripted checks and all route and screen checks.

Do not remove or weaken existing tests.

Add dedicated tests for every newly completed functional gap.

Verify:

- Simple and advanced permission modes share the same state.
- Permission presets cannot bypass scope restrictions.
- Complete member profile actions.
- Reading plan detail access.
- Question import for all structured types.
- Question version comparison and restoration.
- Personal practice history.
- Closed account balance preservation.
- Team participation reward eligibility.
- Result privacy.
- Financial integrity.
- Bulk onboarding.
- Export integrity.
- Sensitive information protection.
- All applicable CRUD operations.

Run the complete regression suite.

Run GitHub CI validation.

Preserve the existing static deployment workflow.

Verify the SHA-256 hash of the tested and published build.

Report actual executed tests and failures.

Never mark a requirement as complete based only on documentation.

Publish the updated prototype on the same GitHub Pages URL and existing Artifact.

## 244. Final Design Readiness Gate

Produce a new DESIGN_READINESS_REPORT.md containing all 70 requirement groups and any legitimately added requirement IDs.

For every group include:

- Requirement ID.
- Source.
- Implementation status.
- Screen.
- Responsible role.
- Permission.
- Acceptance test.
- Remaining gap.
- Policy decision status.
- Visual approval status.
- Production dependency.

The target of 0.13.0 is to close every functional gap that can reasonably be completed during the interactive prototype phase.

Do not artificially force all groups into a completed category.

Clearly report any remaining incomplete requirements.

Separate:

- Functional completion.
- Product policy decisions.
- Visual approval.
- Real-device review.
- Production-only work.

Deliver a final design review package.

Do not declare final Product Owner approval.

Do not start actual Flutter development.

Do not start actual backend development.

Do not implement a real database or external provider.

Continue working on the existing TOKEN project.

Complete the design before moving to production engineering.
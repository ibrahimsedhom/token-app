# Permissions Matrix — TOKEN 0.10.0

Default role templates as shipped in the prototype (`app/src/engine/perm.ts`). ✓ = granted by the role template, 🔒 = locked (defines the role, cannot be removed or denied), R = granted by a responsibility bundle, — = not granted.

**Precedence (deterministic):** active individual **Deny** → active individual **Allow** → responsibility bundle → role template. Expired overrides are ignored. Locked role permissions cannot be denied.

**Protected permissions** (only the General Admin may grant/deny; never part of a custom responsibility): names matching `/withdraw|budget|ledger|finance|payment|refund|cash|waive|releases|sensitive|perms\.|rules\.|org\.|struct\./`.

| Permission | Meaning | المخدوم | خادم | خادم تقييم | أمين | Responsibility bundles | Protected |
|---|---|---|---|---|---|---|---|
| `own.wallet` | محفظته الشخصية | 🔒 | — | — | — | — |  |
| `own.qr` | الكود الشخصي | ✓ | — | — | — | — |  |
| `own.progress` | حضوره وتقدمه | ✓ | — | — | — | — |  |
| `events.view` | عرض الأحداث | ✓ | ✓ | ✓ | ✓ | — |  |
| `events.book` | الحجز في الأحداث | ✓ | — | — | — | — |  |
| `withdraw.request` | طلب سحب كاش | ✓ | — | — | — | — | yes |
| `attendance.scan` | تسجيل الحضور بالـ QR | — | ✓ | — | ✓ | — |  |
| `attendance.manual` | تسجيل حضور يدوي بسبب | — | ✓ | — | ✓ | — |  |
| `sessions.manage` | إدارة جلسات الحضور | — | ✓ | — | ✓ | — |  |
| `members.class` | مخدومين فصله | — | 🔒 | — | ✓ | — |  |
| `members.all` | كل المخدومين | — | — | — | 🔒 | — |  |
| `members.search` | البحث في كل الفصول | — | — | ✓ | ✓ | — |  |
| `follow.class` | افتقاد فصله | — | ✓ | — | ✓ | — |  |
| `follow.escalated` | حالات الغياب الطويل المصعّدة | — | — | — | ✓ | — |  |
| `care.class` | متابعة خدمة فصوله | — | ✓ | — | ✓ | — |  |
| `care.all` | متابعة الخدمة على مستوى الأسرة والكنيسة | — | — | — | ✓ | — |  |
| `bookings.class` | حجوزات فصله | — | ✓ | — | ✓ | — |  |
| `bookings.all` | كل الحجوزات | — | — | — | ✓ | — |  |
| `cash.record` | تسجيل استلام الكاش | — | ✓ | — | ✓ | — | yes |
| `award.evaluation` | منح البنود التقييمية | — | — | 🔒 | — | — |  |
| `award.history` | سجل المنح | — | — | ✓ | ✓ | — |  |
| `accounts.class` | إنشاء حسابات مخدومين لفصله | — | ✓ | — | ✓ | — |  |
| `approvals.class` | اعتماد الحجوزات والدفعات | — | ✓ | — | ✓ | — |  |
| `bookings.onbehalf` | الحجز نيابة عن مخدوم | — | ✓ | — | ✓ | — |  |
| `perms.manage` | تعديل الصلاحيات | — | — | — | 🔒 | — | yes |
| `org.manage` | إدارة فصول وخدام الأسرة | — | — | — | 🔒 | — | yes |
| `org.global` | إدارة الأسر كلها (أمين عام الخدمة) | — | — | — | 🔒 | — | yes |
| `transfer.manage` | التعيينات والنقل | — | — | — | ✓ | — |  |
| `promotion.manage` | ترحيل الفصول | — | — | — | ✓ | — |  |
| `branding.manage` | هوية الكنيسة والخدمة وصور الفصول | — | — | — | ✓ | — |  |
| `content.manage` | القراءات والمسابقات والإعلانات | — | — | — | ✓ | — |  |
| `photos.members` | صور المخدومين (حسب سياسة الخصوصية) | — | ✓ | — | ✓ | — |  |
| `members.exceptions.view` | عرض استثناءات المخدومين | — | ✓ | — | ✓ | — |  |
| `members.exceptions.request` | طلب استثناء لمخدوم | — | ✓ | — | ✓ | — |  |
| `members.exceptions.create` | تفعيل استثناء | — | — | — | ✓ | exceptions |  |
| `members.exceptions.edit` | تعديل وتمديد استثناء | — | — | — | ✓ | exceptions |  |
| `members.exceptions.revoke` | إلغاء استثناء | — | — | — | ✓ | exceptions |  |
| `members.exceptions.approve` | اعتماد طلبات الاستثناء | — | — | — | ✓ | — |  |
| `attendance.view` | عرض الحضور | — | ✓ | — | ✓ | — |  |
| `attendance.correct` | تصحيح الحضور | — | ✓ | — | ✓ | class_admin |  |
| `attendance.cancel` | إلغاء تسجيل الحضور | — | ✓ | — | ✓ | class_admin |  |
| `attendance.correct.request` | طلب تصحيح الحضور | — | ✓ | — | ✓ | — |  |
| `attendance.correct.approve` | اعتماد تصحيح الحضور | — | — | — | ✓ | class_admin |  |
| `attendance.correct.audit` | مراجعة سجل التصحيحات | — | — | — | ✓ | class_admin |  |
| `members.register.approve` | اعتماد المخدومين الجدد | — | — | — | ✓ | class_admin |  |
| `struct.manage` | إعدادات الهيكل الإداري للأسرة | — | — | — | ✓ | — | yes |
| `servants.coordinate` | تنسيق الخدام (أمين الخدام) | — | — | — | ✓ | coordinator |  |
| `reconcile.waive` | التنازل النهائي عن فرق مالي (صلاحية مالية محمية) | — | — | — | — | — | yes |
| `rules.family` | قواعد توكن خاصة بالأسرة | — | — | — | ✓ | — | yes |
| `plans.manage` | خطط قراءة الكتاب المقدس | — | ✓ | — | ✓ | — |  |
| `follow.review` | مراجعة الافتقاد الرعوي | — | — | — | ✓ | class_admin |  |
| `members.address` | عناوين المخدومين والخريطة | — | ✓ | — | ✓ | — |  |
| `data.import` | نقل البيانات من قاعدة البيانات الحالية | — | — | — | ✓ | — |  |
| `accounts.provision` | تجهيز الحسابات بالجملة | — | — | — | ✓ | — |  |
| `invites.send` | إرسال الدعوات والواتساب | — | ✓ | — | ✓ | — |  |
| `export.data` | تصدير التقارير والأدلة | — | — | — | ✓ | — |  |
| `export.sensitive` | تصدير بيانات حساسة (موبايلات وعناوين) | — | — | — | ✓ | — | yes |
| `releases.manage` | إدارة إصدارات التطبيق (تقنية) | — | — | — | — | — | yes |
| `comp.take` | المشاركة في المسابقة اليومية | ✓ | — | — | — | — |  |
| `comp.view` | عرض المسابقات ونتايج فصله | — | ✓ | ✓ | ✓ | competitions |  |
| `comp.manage` | تحضير المسابقات والأسئلة | — | — | ✓ | ✓ | competitions |  |
| `comp.import` | رفع ملف أسئلة | — | — | ✓ | ✓ | competitions |  |
| `comp.publish` | جدولة ونشر المسابقات | — | — | — | ✓ | comp_publish |  |
| `comp.results` | عرض كل النتايج والتحليل | — | — | ✓ | ✓ | competitions |  |
| `comp.regrade` | تعديل الإجابة النموذجية وإعادة التصحيح | — | — | — | ✓ | — |  |
| `comp.settings` | إعدادات المسابقات | — | — | — | ✓ | — |  |
| `withdraw.approve` | اعتماد أو رفض السحب | — | — | — | ✓ | — | yes |
| `rules.configure` | ضبط قيم التوكن والسقوف | — | — | — | 🔒 | — | yes |
| `events.manage` | إنشاء وتعديل الأحداث | — | — | — | 🔒 | — |  |
| `budget.manage` | الميزانية | — | — | — | 🔒 | — | yes |
| `reports.view` | التقارير | — | — | — | ✓ | — |  |
| `audit.view` | سجل التدقيق | — | — | — | ✓ | — |  |
| `ledger.reverse` | الحركات العكسية | — | — | — | ✓ | — | yes |
| `users.manage` | الخدام والأدوار | — | — | — | 🔒 | — |  |

## Scope rules (enforced in actions, not only in the UI)
- **General Admin**: whole church. Family admins and servants act only inside their families/classes (`R.scopeOf`).
- A family admin cannot manage another family admin, grant protected permissions, delegate a permission he does not hold, or change his own permissions.
- The last General Admin keeps permission management (locked + explicit guard).
- Final waiver of an outstanding financial difference: General Admin or an explicitly delegated `reconcile.waive` (individual, may expire).
- `releases.manage` belongs to no role; it is granted individually to a technical owner (seed: the General Admin, labelled as a demo assignment).

## Individual overrides
- States: **موروثة من الدور** (inherit) / **سماح** (allow) / **منع** (deny); optional expiry date and family scope; reason required; before/after preview; audited; the person is notified.
- In this prototype the family scope is recorded and displayed; enforcing a scoped override per action is listed as a production server rule in `PRODUCTION_ARCHITECTURE.md`.

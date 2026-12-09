# Permissions Matrix — TOKEN 0.15.0

Generated from the shipped build (`test/gen_docs.py` reads `window.__tokenPerm`), so it matches `app/src/engine/perm.ts` exactly.

✓ granted by the role template · 🔒 locked (defines the role) · — not granted · R: responsibility bundles that grant it.

**Evaluation** (central `authorize(actor, permission, resource)` in `app/src/engine/authz.ts`): active identity and account status → organizational scope of the resource (family / class / member) → scoped or global individual **Deny** (wins, except locked role permissions) → individual **Allow** → custom role assignments (with scope and expiry) → responsibilities (class admin only for administered classes, coordinator only for coordinated families) → role template. Navigation checks use "anywhere in my scope"; every mutation passes the actual resource.

**Protected** (only the General Admin grants or denies them; never in a family admin's delegation): 21 permissions marked «yes».

Total permissions: **110**.

## المخدوم

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `own.wallet` | محفظته الشخصية | 🔒 | — | — | — | — | — |  |
| `own.qr` | الكود الشخصي | ✓ | — | — | — | — | — |  |
| `own.progress` | حضوره وتقدمه | ✓ | — | — | — | — | — |  |
| `events.view` | عرض الأحداث | ✓ | ✓ | ✓ | ✓ | — | — |  |
| `events.book` | الحجز في الأحداث | ✓ | — | — | — | — | — |  |
| `withdraw.request` | طلب سحب كاش | ✓ | — | — | — | — | — | yes |

## الحضور والفصل

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `attendance.scan` | تسجيل الحضور بالـ QR | — | ✓ | — | ✓ | — | — |  |
| `attendance.manual` | تسجيل حضور يدوي بسبب | — | ✓ | — | ✓ | — | — |  |
| `sessions.manage` | إدارة جلسات الحضور | — | ✓ | — | ✓ | — | — |  |
| `members.class` | مخدومين فصله | — | 🔒 | — | ✓ | — | — |  |
| `members.all` | كل المخدومين | — | — | — | 🔒 | — | — | yes |
| `members.search` | البحث في كل الفصول | — | — | ✓ | ✓ | ✓ | — |  |
| `follow.class` | افتقاد فصله | — | ✓ | — | ✓ | — | — |  |
| `follow.escalated` | حالات الغياب الطويل المصعّدة | — | — | — | ✓ | — | — |  |
| `accounts.class` | إنشاء حسابات مخدومين لفصله | — | ✓ | — | ✓ | — | — |  |

## الحجوزات والدفع

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `bookings.class` | حجوزات فصله | — | ✓ | — | ✓ | — | — |  |
| `bookings.all` | كل الحجوزات | — | — | — | ✓ | — | — |  |
| `cash.record` | تسجيل استلام الكاش | — | ✓ | — | ✓ | — | — | yes |
| `approvals.class` | اعتماد الحجوزات والدفعات | — | ✓ | — | ✓ | — | — |  |
| `bookings.onbehalf` | الحجز نيابة عن مخدوم | — | ✓ | — | ✓ | — | — |  |

## التقييم ومتابعة الخدمة

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `award.evaluation` | منح البنود التقييمية | — | — | 🔒 | — | — | — |  |
| `award.history` | سجل المنح | — | — | ✓ | ✓ | — | — |  |
| `care.class` | متابعة خدمة فصوله | — | ✓ | — | ✓ | — | — |  |
| `care.all` | متابعة الخدمة على مستوى الأسرة والكنيسة | — | — | — | ✓ | — | — |  |
| `plans.manage` | خطط قراءة الكتاب المقدس | — | ✓ | — | ✓ | — | — |  |
| `follow.review` | مراجعة الافتقاد الرعوي | — | — | — | ✓ | — | أمين فصل (من الهيكل) |  |

## الإدارة

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `withdraw.approve` | اعتماد أو رفض السحب | — | — | — | ✓ | — | — | yes |
| `rules.configure` | ضبط قيم التوكن والسقوف | — | — | — | 🔒 | ✓ | — | yes |
| `events.manage` | إنشاء وتعديل الأحداث | — | — | — | 🔒 | — | — | yes |
| `budget.manage` | الميزانية | — | — | — | 🔒 | — | — | yes |
| `reports.view` | التقارير | — | — | — | ✓ | — | — |  |
| `audit.view` | سجل التدقيق | — | — | — | ✓ | ✓ | — |  |
| `ledger.reverse` | الحركات العكسية | — | — | — | ✓ | — | — | yes |
| `users.manage` | الخدام والأدوار | — | — | — | 🔒 | 🔒 | — | yes |
| `perms.manage` | تعديل الصلاحيات | — | — | — | 🔒 | 🔒 | — | yes |
| `branding.manage` | هوية الكنيسة والخدمة وصور الفصول | — | — | — | ✓ | ✓ | — |  |
| `content.manage` | القراءات والمسابقات والإعلانات | — | — | — | ✓ | — | — |  |

## الهيكل

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `org.manage` | إدارة فصول وخدام الأسرة | — | — | — | 🔒 | ✓ | — | yes |
| `org.global` | إدارة الأسر كلها (أمين عام الخدمة) | — | — | — | 🔒 | 🔒 | — | yes |
| `transfer.manage` | التعيينات والنقل | — | — | — | ✓ | ✓ | — |  |
| `promotion.manage` | ترحيل الفصول | — | — | — | ✓ | ✓ | — |  |

## مدير النظام

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `org.church.manage` | إنشاء وإدارة الكنائس والخدمات (مدير النظام) | — | — | — | — | 🔒 | — | yes |
| `features.manage` | إدارة مميزات الكنائس والخدمات | — | — | — | — | 🔒 | — | yes |
| `super.sensitive` | وصول مؤقت لبيانات رعوية وشخصية ومالية (بتسجيل) | — | — | — | — | — | — | yes |

## الصور

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `photos.members` | صور المخدومين (حسب سياسة الخصوصية) | — | ✓ | — | ✓ | — | — |  |

## المالية المحمية

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `reconcile.waive` | التنازل النهائي عن فرق مالي (صلاحية مالية محمية) | — | — | — | — | — | — | yes |
| `rules.family` | قواعد توكن خاصة بالأسرة | — | — | — | ✓ | — | — | yes |

## الحسابات والاسترجاع

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `accounts.view` | عرض الحسابات وحالتها | — | ✓ | — | ✓ | ✓ | أمين فصل (من الهيكل)، أمين خدام (من الهيكل) |  |
| `accounts.create` | إنشاء حساب | — | — | — | ✓ | ✓ | — |  |
| `accounts.invite.create` | إنشاء دعوة تفعيل | — | — | — | ✓ | ✓ | أمين فصل (من الهيكل) |  |
| `accounts.invite.resend` | إعادة إرسال الدعوة | — | — | — | ✓ | ✓ | أمين فصل (من الهيكل) |  |
| `accounts.invite.revoke` | إلغاء الدعوة | — | — | — | ✓ | ✓ | — |  |
| `accounts.invite.share` | نسخ ومشاركة رابط الدعوة | — | ✓ | — | ✓ | ✓ | أمين فصل (من الهيكل) |  |
| `accounts.password.reset.request` | طلب رابط إعادة تعيين كلمة السر | — | ✓ | — | ✓ | — | أمين خدام (من الهيكل) |  |
| `accounts.password.reset.issue` | إصدار رابط إعادة تعيين كلمة السر | — | — | — | ✓ | ✓ | أمين فصل (من الهيكل) |  |
| `accounts.password.reset.revoke` | إلغاء رابط إعادة التعيين | — | — | — | ✓ | ✓ | — |  |
| `accounts.suspend` | إيقاف حساب | — | — | — | ✓ | ✓ | — |  |
| `accounts.reactivate` | إعادة تفعيل حساب موقوف | — | — | — | ✓ | ✓ | — |  |
| `accounts.devices.view` | عرض أجهزة الحساب | — | — | — | ✓ | ✓ | أمين فصل (من الهيكل) |  |
| `accounts.sessions.revoke` | إنهاء جلسات الحساب | — | — | — | ✓ | ✓ | — |  |
| `accounts.audit.view` | سجل الحساب والاسترجاع | — | — | — | ✓ | ✓ | — |  |
| `accounts.bulk.provision` | تجهيز الحسابات بالجملة | — | — | — | ✓ | ✓ | — |  |
| `accounts.bulk.invite` | إرسال الدعوات بالجملة | — | ✓ | — | ✓ | ✓ | — |  |
| `accounts.recovery.privileged` | استرجاع حسابات الأمناء والحسابات المالية (محمية) | — | — | — | — | ✓ | — | yes |
| `accounts.delete.review` | مراجعة طلبات حذف الحساب | — | — | — | ✓ | — | — |  |

## البيانات والتصدير

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `members.address` | عناوين المخدومين والخريطة | — | ✓ | — | ✓ | — | — |  |
| `data.import` | نقل البيانات من قاعدة البيانات الحالية | — | — | — | ✓ | ✓ | — |  |
| `export.data` | تصدير التقارير والأدلة | — | — | — | ✓ | ✓ | — |  |
| `export.sensitive` | تصدير بيانات حساسة (موبايلات وعناوين) | — | — | — | ✓ | — | — | yes |

## تقني

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `releases.manage` | إدارة إصدارات التطبيق (تقنية) | — | — | — | — | ✓ | — | yes |

## الحضور والتصحيح

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `attendance.scan` | تسجيل الحضور بالـ QR | — | ✓ | — | ✓ | — | — |  |
| `attendance.view` | عرض الحضور | — | ✓ | — | ✓ | — | — |  |
| `attendance.correct` | تصحيح الحضور | — | ✓ | — | ✓ | — | أمين فصل (من الهيكل) |  |
| `attendance.cancel` | إلغاء تسجيل الحضور | — | ✓ | — | ✓ | — | أمين فصل (من الهيكل) |  |
| `attendance.correct.request` | طلب تصحيح الحضور | — | ✓ | — | ✓ | — | — |  |
| `attendance.correct.approve` | اعتماد تصحيح الحضور | — | — | — | ✓ | — | أمين فصل (من الهيكل) |  |
| `attendance.correct.audit` | مراجعة سجل التصحيحات | — | — | — | ✓ | — | أمين فصل (من الهيكل) |  |

## الهيكل والتسجيل

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `struct.manage` | إعدادات الهيكل الإداري للأسرة | — | — | — | ✓ | ✓ | — | yes |
| `members.register.approve` | اعتماد المخدومين الجدد | — | — | — | ✓ | — | أمين فصل (من الهيكل) |  |
| `servants.coordinate` | تنسيق الخدام (أمين الخدام) | — | — | — | ✓ | — | أمين خدام (من الهيكل) |  |

## استثناءات المخدومين

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `members.exceptions.view` | عرض استثناءات المخدومين | — | ✓ | — | ✓ | — | — |  |
| `members.exceptions.request` | طلب استثناء لمخدوم | — | ✓ | — | ✓ | — | — |  |
| `members.exceptions.create` | تفعيل استثناء | — | — | — | ✓ | — | إدارة استثناءات أولاده مباشرة |  |
| `members.exceptions.edit` | تعديل وتمديد استثناء | — | — | — | ✓ | — | إدارة استثناءات أولاده مباشرة |  |
| `members.exceptions.revoke` | إلغاء استثناء | — | — | — | ✓ | — | إدارة استثناءات أولاده مباشرة |  |
| `members.exceptions.approve` | اعتماد طلبات الاستثناء | — | — | — | ✓ | — | — |  |
| `members.exceptions.manage_reasons` | إدارة أسباب الاستثناء | — | — | — | ✓ | — | — |  |
| `members.exceptions.view_audit` | سجل الاستثناءات والسبب الخاص | — | — | — | ✓ | — | — |  |
| `members.exceptions.bulk_manage` | استثناءات بالجملة | — | — | — | ✓ | — | — |  |

## المسابقات

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `comp.take` | المشاركة في المسابقة اليومية | ✓ | — | — | — | — | — |  |
| `comp.view` | عرض المسابقات ونتايج فصله | — | ✓ | ✓ | ✓ | — | مسؤول المسابقات (تحضير واستيراد ونتايج)، تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء)، نشر نتايج المسابقات وتصديرها، إعادة تصحيح المسابقات |  |
| `comp.manage` | تحضير المسابقات والأسئلة | — | — | ✓ | ✓ | — | مسؤول المسابقات (تحضير واستيراد ونتايج) |  |
| `comp.import` | رفع ملف أسئلة | — | — | ✓ | ✓ | — | مسؤول المسابقات (تحضير واستيراد ونتايج) |  |
| `comp.publish` | جدولة ونشر المسابقات | — | — | — | ✓ | — | جدولة المسابقات واعتمادها |  |
| `comp.results` | عرض كل النتايج والتحليل | — | — | ✓ | ✓ | — | مسؤول المسابقات (تحضير واستيراد ونتايج)، نشر نتايج المسابقات وتصديرها، إعادة تصحيح المسابقات |  |
| `comp.regrade` | تعديل الإجابة النموذجية وإعادة التصحيح | — | — | — | ✓ | — | إعادة تصحيح المسابقات |  |
| `comp.settings` | إعدادات المسابقات | — | — | — | ✓ | ✓ | — |  |
| `comp.review` | مراجعة المسابقات قبل الاعتماد | — | — | — | ✓ | — | جدولة المسابقات واعتمادها |  |
| `comp.approve` | اعتماد المسابقات | — | — | — | ✓ | — | جدولة المسابقات واعتمادها |  |
| `comp.host` | إدارة غرفة المسابقة المباشرة (فتح الانتظار والتالي والإنهاء) | — | — | — | ✓ | — | تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) |  |
| `comp.start` | بدء المسابقة المباشرة | — | — | — | ✓ | — | تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) |  |
| `comp.pause` | إيقاف المسابقة مؤقتًا | — | — | — | ✓ | — | تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) |  |
| `comp.resume` | استكمال المسابقة بعد الإيقاف | — | — | — | ✓ | — | تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) |  |
| `comp.skip` | تخطي سؤال | — | — | — | ✓ | — | تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) |  |
| `comp.cancel` | إلغاء مسابقة | — | — | — | ✓ | — | تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) |  |
| `comp.results.publish` | نشر نتايج المسابقات | — | — | — | ✓ | — | نشر نتايج المسابقات وتصديرها |  |
| `comp.rewards` | إدارة جوايز المسابقات | — | — | — | ✓ | — | — |  |
| `comp.export` | تصدير نتايج المسابقات | — | — | — | ✓ | — | نشر نتايج المسابقات وتصديرها |  |
| `comp.results.aggregate` | عرض نتايج المسابقات مجمّعة (من غير أسماء) | — | — | — | ✓ | — | نشر نتايج المسابقات وتصديرها |  |
| `comp.winners.publish` | إعلان أسماء الفايزين | — | — | — | ✓ | — | نشر نتايج المسابقات وتصديرها |  |

## Other

| Permission | المعنى | المخدوم | خادم الفصل | خادم التقييم | أمين الخدمة | مدير النظام | R | Protected |
|---|---|---|---|---|---|---|---|---|
| `comp.results.own` | عرض نتيجتي في المسابقات | ✓ | — | — | — | — | — |  |

## Responsibility bundles

| Bundle | Permissions |
|---|---|
| أمين فصل (من الهيكل) | `accounts.view`, `accounts.invite.create`, `accounts.invite.resend`, `accounts.invite.share`, `accounts.password.reset.issue`, `accounts.devices.view`, `follow.review`, `members.register.approve`, `attendance.correct.approve`, `attendance.correct.audit`, `attendance.correct`, `attendance.cancel` |
| أمين خدام (من الهيكل) | `servants.coordinate`, `accounts.view`, `accounts.password.reset.request` |
| إدارة استثناءات أولاده مباشرة | `members.exceptions.create`, `members.exceptions.edit`, `members.exceptions.revoke` |
| مسؤول المسابقات (تحضير واستيراد ونتايج) | `comp.view`, `comp.manage`, `comp.import`, `comp.results` |
| جدولة المسابقات واعتمادها | `comp.publish`, `comp.approve`, `comp.review` |
| تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء) | `comp.view`, `comp.host`, `comp.start`, `comp.pause`, `comp.resume`, `comp.skip`, `comp.cancel` |
| نشر نتايج المسابقات وتصديرها | `comp.view`, `comp.results`, `comp.results.aggregate`, `comp.results.publish`, `comp.winners.publish`, `comp.export` |
| إعادة تصحيح المسابقات | `comp.view`, `comp.results`, `comp.regrade` |

## Scope rules

- A family admin acts only inside the families he administers; his individual overrides are always scoped to one of them.
- A class admin (from the structure) gets the class-admin bundle only for the classes he administers.
- Competition mutations check the permission in every family of the competition.
- Account actions check the target account as the resource; privileged accounts need `accounts.recovery.privileged`.
- Each export dataset has its own permission; financial datasets are never available to ordinary servants.
- 0.15 churches: a General Admin and a competition official are church-wide inside their own church only; nothing of another church is in their scope.
- 0.15 service admin: manages every family of the services he leads (services with families) or the service's hidden family (services without families).
- 0.15 Super Admin: structure, accounts, assignments, permissions and features everywhere; the read permissions on pastoral, personal and financial data (`members.address`, `members.all`, `follow.review`, `follow.escalated`, `care.all`, `reports.view`, `members.exceptions.view`, `attendance.view`, `export.sensitive`, `budget.manage`) are refused unless another Super Admin granted temporary access for the day (audited).
- 0.15 shared settings (role templates, operational and security settings): Super Admin, or a General Admin only while a single church exists.
- 0.15 feature switches: an action of a switched-off feature is refused for that scope and its screens are hidden; data is kept.

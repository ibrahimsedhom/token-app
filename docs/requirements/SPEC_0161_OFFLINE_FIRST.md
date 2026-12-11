# TOKEN — Mandatory Offline-First Architecture (verbatim)

Received from the Product Owner on 11 December 2026 (21:48 Cairo). Archived word for word below. Recorded as a mandatory architectural requirement in `docs/TOKEN_MASTER_SPEC.md`.

---

TOKEN — Mandatory Offline-First Architecture

Critical Business Requirement

الكنيسة لا يوجد بداخلها اتصال بالإنترنت ولا تغطية لشبكات المحمول.

لذلك يجب اعتبار Offline First متطلبًا معماريًا أساسيًا وإلزاميًا في TOKEN بالكامل، وليس ميزة اختيارية.

يجب أن يستطيع الأدمن والأمين والخادم والمخدوم استخدام الوظائف المناسبة لصلاحياتهم دون إنترنت، دون الحاجة إلى راوتر أو سيرفر محلي للعمليات الفردية.

1. Offline Operation

قبل دخول الكنيسة، يقوم التطبيق بمزامنة البيانات المطلوبة وفق صلاحيات المستخدم.

داخل الكنيسة، يجب أن يعمل التطبيق دون أي اتصال بالإنترنت.

يدعم:

- فتح التطبيق بعد تسجيل الدخول المسبق.
- التحقق المحلي من صلاحية الجلسة.
- تسجيل الحضور بالـ QR.
- تسجيل الحضور اليدوي.
- البحث عن المخدومين والخدام.
- تسجيل الافتقاد.
- تسجيل التقييمات.
- إضافة وتعديل البيانات المسموح بها.
- تسجيل الأنشطة.
- تسجيل مكافآت التوكن كعمليات معلقة.
- عرض البيانات والمحتوى المحمل مسبقًا.
- المسابقات الفردية المحملة مسبقًا.

لا تعتمد الوظائف الأساسية على API مباشر أثناء تنفيذها.

2. Local Database

صمم معمارية Flutter باستخدام SQLite مع طبقة تشفير مناسبة.

ادرس Drift وSQLCipher أو البدائل المتوافقة.

يجب حفظ العمليات بشكل دائم حتى عند:

- إغلاق التطبيق.
- إعادة تشغيل الموبايل.
- انتهاء شحن البطارية.
- فقدان الاتصال أثناء المزامنة.
- تحديث التطبيق.

3. Synchronization Engine

صمم محرك مزامنة مركزي يدعم:

- Persistent Outbox.
- Incremental Sync.
- Delta Sync.
- Push and Pull.
- Automatic Retry.
- Exponential Backoff.
- Idempotency Keys.
- Unique Operation IDs.
- Conflict Resolution.
- Version Tracking.
- Sync Checkpoints.
- Transactional Processing.
- Foreground Sync.
- Background Sync وفق قيود iOS وAndroid.
- Manual Sync.

عند عودة الإنترنت يبدأ التطبيق المزامنة تلقائيًا عندما تسمح بيئة التشغيل، مع استكمالها عند فتح التطبيق.

لا يتم حذف أي عملية محلية قبل تأكيد استلامها واعتمادها من السيرفر.

4. Duplicate Prevention

اختبر السيناريو التالي:

خادمان يسجلان حضور نفس المخدوم من جهازين مختلفين دون إنترنت.

عند المزامنة:

- يتم اعتماد حضور واحد فقط.
- يتم احتساب مكافأة توكن واحدة فقط.
- يتم تسجيل العمليات المكررة في سجل المراجعة.
- لا يحدث تضاعف للأرصدة.

طبق نفس المبدأ على جميع العمليات الحساسة.

5. Financial Integrity

لا تعتبر الرصيد المحلي هو الرصيد المالي النهائي.

افصل بين:

- Confirmed Balance.
- Cached Balance.
- Pending Rewards.
- Pending Transactions.
- Rejected Transactions.
- Available Server-Verified Balance.

يجب منع Double Spending.

طلبات السحب والصرف التي تتم Offline تظل معلقة ولا يتم اعتبارها منفذة ماليًا قبل التحقق المركزي.

6. Offline Security

- Encrypted Local Database.
- Secure Key Storage.
- Device Binding.
- Offline Session Expiration.
- Scoped Data Caching.
- Permission Snapshot.
- Server-Side Reauthorization.
- Data Isolation.
- Audit Logging.
- QR Signature Verification.
- Replay Protection.
- Secure Logout.
- Cache Expiration.

لا تخزن بيانات الكنيسة بالكامل على كل جهاز.

يتم تحميل البيانات اللازمة فقط وفق صلاحيات المستخدم.

عند المزامنة يعيد السيرفر التحقق من الصلاحيات والعمليات.

7. Offline UI/UX

أضف Offline Status Indicator وSync Center إلى التصميم الحالي.

اعرض الحالات التالية:

- Online.
- Offline.
- Syncing.
- Synced.
- Pending.
- Conflict.
- Rejected.
- Sync Failed.

أضف:

- آخر وقت مزامنة.
- عدد العمليات المعلقة.
- تفاصيل العمليات.
- زر المزامنة اليدوية.
- أسباب العمليات المرفوضة.
- تنبيهات البيانات القديمة.
- مؤشر جاهزية التطبيق للعمل Offline.

لا تعرض رسالة خطأ عامة تمنع المستخدم من استخدام الوظائف التي تدعم Offline.

8. TOKEN Live

صمم ثلاثة أوضاع تشغيل:

1. Online Multiplayer.
2. Local Network Multiplayer.
3. Offline Individual Competition.

المسابقة الفردية يمكن تشغيلها دون اتصال بعد تحميلها مسبقًا.

المسابقة المباشرة بين عدة أجهزة تحتاج وسيلة اتصال مشتركة، سواء الإنترنت أو شبكة محلية بدون إنترنت.

لا تدّع إمكانية المزامنة اللحظية بين أجهزة لا توجد بينها أي وسيلة اتصال.

9. Testing Scenarios

اختبر:

- انقطاع الإنترنت لمدة 24 ساعة.
- انقطاع الإنترنت لمدة أسبوع.
- تسجيل 1,000 عملية Offline.
- تسجيل الحضور من عدة أجهزة.
- تكرار العمليات.
- إغلاق التطبيق قبل المزامنة.
- انقطاع الاتصال أثناء المزامنة.
- تغير صلاحيات المستخدم.
- إيقاف الحساب.
- اختلاف توقيت الأجهزة.
- تعارض تعديلات البيانات.
- تكرار طلبات الصرف.
- امتلاء مساحة التخزين.
- فشل المزامنة الجزئي.
- استعادة العمليات المعلقة.

10. Prototype Integration

في المرحلة الحالية، استكمل نفس Artifact ونفس Repository.

أضف محاكاة تفاعلية كاملة للأوفلاين والمزامنة.

أضف إمكانية التبديل بين Online وOffline من وضع العرض التجريبي.

نفذ سيناريو تسجيل حضور دون إنترنت، ثم إغلاق التطبيق وإعادة فتحه، ثم عودة الاتصال والمزامنة.

حدث جميع وثائق المشروع ومصفوفات المتطلبات والصلاحيات.

أنشئ وثائق:

- OFFLINE_FIRST_ARCHITECTURE.md
- SYNC_ENGINE_SPECIFICATION.md
- LOCAL_DATABASE_DESIGN.md
- CONFLICT_RESOLUTION_POLICY.md
- OFFLINE_SECURITY.md
- OFFLINE_FEATURE_MATRIX.md
- OFFLINE_TEST_PLAN.md

سجل Offline First كمتطلب معماري إلزامي في Master Specification.

لا تبدأ تنفيذ Backend أو Flutter الفعلي قبل اعتماد التصميم والمعمارية.

وضح بصدق الفرق بين محاكاة الأوفلاين في النموذج الحالي والتنفيذ الحقيقي المطلوب في تطبيق الإنتاج.
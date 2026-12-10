# TOKEN 0.16.0 — Global Mobile UX, UI Consistency & TOKEN Live Experience (verbatim)

Received from the Product Owner on 10 December 2026 (pasted text). Archived word for word below; nothing was edited. The request refers to three attached iPhone screenshots — **no image was attached to this request** (only the text arrived), so the reported issues were reproduced from the description.

---

TOKEN — Global Mobile UX, UI Consistency & TOKEN Live Experience

1. Project Context

Repository:
https://github.com/ibrahimsedhom/token-app

راجع أحدث نسخة موجودة على main وأحدث Artifact قبل التنفيذ.

المطلوب مراجعة شاملة وإصلاح جميع مشاكل التصميم وتجربة المستخدم على iOS وAndroid، وتطوير تجربة TOKEN Live لتصبح تجربة مسابقات مباشرة احترافية شبيهة بـ Kahoot، ولكن بهوية TOKEN المستقلة.

الصور الثلاث المرفقة مأخوذة من تجربة فعلية على iPhone، ويجب التعامل معها باعتبارها ملاحظات مباشرة من صاحب المنتج.

لا تبدأ المشروع من الصفر، ولا تحذف أي ميزة موجودة، ولا تتراجع عن متطلبات Super Admin والهيكل الإداري الجديدة.

2. Critical Bug: Button Alignment

في شاشة المحفظة، زر «اصرف في رحلة» وزر «سحب كاش» غير متساويين في المحاذاة الرأسية.

راجع السبب الجذري في CSS والمكونات المشتركة.

المطلوب:

- توحيد ارتفاع الأزرار المتجاورة.
- توحيد العرض عند وجود زرين متساويين في الصف.
- توحيد المحاذاة الرأسية والأفقية.
- توحيد Padding وMargin وBorder Radius.
- توحيد حجم الأيقونات والمسافة بينها وبين النص.
- توحيد Line Height.
- منع تأثير اختلاف النص أو الأيقونة على ارتفاع الزر.
- استخدام Flexbox أو CSS Grid بطريقة صحيحة.
- مراجعة align-items وalign-self وbox-sizing.
- دعم النصوص العربية الطويلة.
- السماح بالانتقال إلى صفوف منفصلة عند ضيق الشاشة بدلًا من قص المحتوى.
- توحيد حالات Normal وPressed وDisabled وLoading.
- منع تغير حجم الزر عند ظهور Spinner.

لا تعالج شاشة المحفظة فقط.

راجع جميع Button Groups وAction Rows وCards وForms وTabs في البرنامج.

أنشئ Shared Button Component وButton Group Component أو طوّر المكونات الموجودة بالفعل.

3. Critical Bug: iOS Header Clipping

الصور المرفقة توضح أن الجزء العلوي من بعض الشاشات، ومنها شاشة أسرة خريجين، لا يظهر بشكل سليم.

حدد السبب الحقيقي قبل تنفيذ الإصلاح.

راجع:

- Global App Shell.
- Global Header.
- Safe Area Insets.
- Status Bar.
- Dynamic Island.
- Notch.
- Sticky Header.
- Fixed Header.
- Scroll Containers.
- Overflow.
- Z-index.
- Backdrop Filter.
- Blur Effects.
- CSS Masks.
- Gradient Overlays.
- Line Height.
- Font Rendering.
- Viewport Configuration.

لا تفترض أن المشكلة Safe Area فقط، فقد تكون ناتجة عن طبقة Blur أو Overlay أو قص المحتوى.

طبق حلًا مركزيًا على مستوى التطبيق بالكامل.

استخدم عند الحاجة:

- viewport-fit=cover
- env(safe-area-inset-top)
- env(safe-area-inset-bottom)
- env(safe-area-inset-left)
- env(safe-area-inset-right)
- 100dvh
- 100svh

لا تستخدم قيم Padding ثابتة خاصة بموديل iPhone معين.

لا تطبق Safe Area مرتين.

يجب أن تكون العناوين والنصوص والأيقونات واضحة بالكامل في جميع الشاشات.

4. Bottom Navigation & Floating Elements

راجع الجزء السفلي من جميع الشاشات.

- منع تداخل Bottom Navigation مع المحتوى.
- منع تغطية آخر عنصر في القوائم.
- احترام iOS Home Indicator.
- دعم Android Gesture Navigation.
- دعم Android Three-Button Navigation.
- ضبط زر QR المركزي.
- ضبط Floating Action Buttons.
- ضبط Toast Notifications.
- ضبط زر «وضع العرض».
- منع زر «وضع العرض» من تغطية أي محتوى أو إجراء.
- توفير Scroll Padding مناسب.
- التعامل مع ظهور لوحة المفاتيح.
- مراجعة Bottom Sheets وModals.

يجب أن يتمكن المستخدم من الوصول إلى آخر عنصر في أي شاشة دون تداخل.

5. Global Design System Audit

راجع جميع مكونات TOKEN، لجميع الأدوار، وليس المخدوم فقط.

أنشئ أو طوّر Design System موحدًا يحتوي على:

- Typography.
- Spacing Tokens.
- Color Tokens.
- Border Radius.
- Elevation.
- Buttons.
- Cards.
- Inputs.
- Selects.
- Search Fields.
- Tabs.
- Badges.
- Dialogs.
- Lists.
- Tables.
- Avatars.
- Headers.
- Navigation.
- Empty States.
- Loading States.
- Error States.
- Skeleton Loaders.
- Progress Indicators.

حافظ على Burgundy and Gold والهوية البصرية الحالية.

راجع Light Mode وDark Mode.

تأكد من عدم وجود اختلافات غير مقصودة في الألوان أو الأحجام أو المحاذاة بين الشاشات.

حافظ على دعم RTL الكامل.

6. TOKEN Live — Professional Competition Experience

نظام TOKEN Live موجود بالفعل.

راجع المحركات الحالية live.ts وsmartcomp.ts ومحركات الأسئلة والصلاحيات قبل التعديل.

لا تعِد بناء المحركات الموجودة دون ضرورة مثبتة.

المطلوب تطوير تجربة المسابقات المباشرة إلى تجربة احترافية شبيهة بـ Kahoot، مخصصة لخدمة مدارس الأحد.

يجب دعم المشاركة الفردية والجماعية داخل غرفة مسابقة واحدة.

7. Competition Room Creation

يستطيع الخادم أو مسؤول المسابقات المصرح له إنشاء Room.

الإعدادات:

- اسم المسابقة.
- صورة الغلاف.
- الوصف.
- اختيار الخدمة والأسرة والفصل.
- اختيار الأسئلة من بنك الأسئلة.
- تاريخ ووقت البداية.
- عدد المشاركين المسموح به.
- مدة كل سؤال.
- نوع المسابقة: فردية أو فرق.
- نوع التحكم: تلقائي أو بواسطة المضيف.
- السماح بالدخول المتأخر.
- إعدادات المكافآت.
- إعدادات الأصوات.
- إعدادات الخصوصية.
- إعدادات عرض النتائج.
- إعدادات الدخول للغرفة.

توليد Room Code فريد، مثل PIN من 6 أرقام، مع مراعاة عدم تكراره بين الغرف النشطة.

توفير QR Code للانضمام.

توفير Join Link قابل للمشاركة.

يجب ألا يكون Room Code بديلًا عن التحقق من الحساب والصلاحيات والأهلية.

8. Joining a Room

يستطيع المخدوم الانضمام من خلال:

- قائمة المسابقات المتاحة.
- إدخال Room Code.
- مسح QR Code.
- فتح Join Link.
- إشعار المسابقة.

تحقق من أهلية المستخدم ونطاق الخدمة قبل السماح له بالدخول.

ادعم الحالات التالية:

- كود غير صحيح.
- غرفة غير موجودة.
- غرفة ممتلئة.
- غرفة مغلقة.
- المسابقة بدأت بالفعل.
- المستخدم غير مؤهل.
- المستخدم موجود بالفعل.
- انقطاع الاتصال.
- إعادة الاتصال.
- انتهاء المسابقة.

في مرحلة Prototype، يجب توضيح أن المشاركة متعددة الأجهزة محاكاة محلية وليست اتصالًا حقيقيًا.

9. Waiting Room — Complete Redesign

أعد تصميم غرفة الانتظار الموجودة في الصورة المرفقة.

الشاشة الحالية بسيطة جدًا وتحتوي على مساحة فارغة كبيرة.

أنشئ تجربتين منفصلتين:

Host Waiting Room

- اسم المسابقة.
- صورة الغلاف.
- Room Code كبير وواضح.
- QR Code.
- نسخ رابط المشاركة.
- عدد المشاركين.
- أسماء وصور المشاركين.
- حالة جاهزية المشاركين.
- حالة الاتصال.
- عرض الفرق.
- اختيار السماح بالدخول المتأخر.
- قفل وفتح الغرفة.
- استبعاد مشارك عند الضرورة مع تسجيل السبب.
- بدء المسابقة.
- إلغاء المسابقة.
- الانتقال إلى وضع العرض على شاشة كبيرة.

Participant Waiting Room

- اسم المسابقة وصورتها.
- اسم المضيف.
- اسم وصورة المخدوم.
- عدد المشاركين.
- عرض المشاركين وفق سياسة الخصوصية.
- حالة الجاهزية.
- رسالة تشجيعية.
- عد تنازلي عند بدء المسابقة.
- حركة انتظار بسيطة.
- مؤثرات صوتية اختيارية.
- زر مغادرة الغرفة بتأكيد.
- حالة إعادة الاتصال.

لا تعرض أدوات المضيف للمخدوم.

لا تعرض أسماء أو صور المشاركين دون الصلاحيات والموافقات المطلوبة.

10. Competition Lifecycle

أنشئ تجربة متكاملة للحالات التالية:

Draft → Review → Approved → Scheduled → Waiting Room → Countdown → Live → Answer Reveal → Next Question → Grading → Finished → Results → Archived.

مع دعم:

- Pause.
- Resume.
- Cancel.
- Skip Question.
- Reconnect.
- Late Join.
- Host Disconnected.
- Participant Disconnected.
- Invalid Question.
- Regrading.

يجب الحفاظ على دورة الحياة الحالية وإعادة استخدامها بدلًا من إنشاء دورة متعارضة.

11. Live Question Screen

صمم شاشة السؤال بطريقة احترافية وتفاعلية.

- رقم السؤال.
- إجمالي الأسئلة.
- Progress Bar.
- Countdown Timer.
- نص السؤال.
- صورة السؤال.
- صوت السؤال عند توفره.
- خيارات الإجابة.
- الأشكال والألوان المميزة للإجابات.
- حالة اختيار الإجابة.
- حالة تأكيد الإجابة.
- حالة انتظار باقي المشاركين.
- انتهاء الوقت.
- إظهار الإجابة الصحيحة بعد إغلاق السؤال.
- شرح الإجابة إذا كان متاحًا.
- الانتقال للسؤال التالي.

حافظ على جميع أنواع الأسئلة الموجودة حاليًا، بما فيها الاختيار من متعدد والترتيب والتوصيل والإجابة القصيرة والاستطلاع وأكمل الآية والأسئلة الصوتية.

لا تعرض الإجابات النموذجية قبل إغلاق السؤال.

حافظ على قواعد اعتماد مصادر الآيات وحقوق الاستخدام والمراجعة البشرية.

12. Host Control Center

أنشئ شاشة تحكم للمضيف أثناء المسابقة.

- السؤال الحالي.
- الوقت المتبقي.
- عدد المشاركين.
- عدد من أجابوا.
- عدد من لم يجيبوا.
- حالة الاتصال.
- إيقاف مؤقت.
- استكمال.
- تخطي سؤال.
- الانتقال للسؤال التالي.
- إنهاء المسابقة.
- عرض توزيع الإجابات بعد إغلاق السؤال.
- مراجعة النتائج.
- إدارة المشاركين.

لا تكشف الإجابات الصحيحة أو بيانات حساسة للمشاركين قبل انتهاء وقت السؤال.

13. Large Screen / Projector Mode

أضف أو طوّر وضع العرض على شاشة كبيرة لاستخدامه أثناء اجتماع الخدمة.

يدعم:

- TV.
- Projector.
- Desktop Browser.
- Tablet.
- Fullscreen Mode.

يعرض:

- Room Code.
- QR Code.
- أسماء المشاركين وفق الخصوصية.
- العد التنازلي.
- السؤال الحالي.
- الإجابات.
- عدد من أجابوا.
- توزيع الإجابات بعد إغلاق السؤال.
- النتائج المسموح بعرضها.
- شاشة الاحتفال.

افصل شاشة العرض عن شاشة المضيف وعن شاشة المخدوم.

يجب ألا تظهر أدوات الإدارة أو البيانات الخاصة على شاشة العرض العامة.

14. Results & Rewards

حافظ على محرك التصحيح والمكافآت الحالي.

ادعم:

- الأكثر إجابات صحيحة ثم الأسرع.
- عدد الإجابات الصحيحة فقط.
- النقاط الموزونة بالسرعة.
- مسابقات الفرق.
- التعادل.
- مراجعة الإجابات.
- إعادة التصحيح.
- إلغاء سؤال غير صالح.
- مكافآت TOKEN.
- الاحتفال بالفائزين.
- تشجيع جميع المشاركين.

لا تعِد الترتيب العام الدائم للمخدومين.

نتائج المسابقة تخص المسابقة نفسها، وتخضع لسياسات الخصوصية الحالية.

لا تمنح المشاركين التجريبيين مكافآت مالية أو TOKEN حقيقية.

15. Sound & Animation Experience

راجع المؤثرات الصوتية الحالية وطوّرها عند الحاجة.

- دخول مشارك.
- بداية المسابقة.
- العد التنازلي.
- اختيار إجابة.
- انتهاء الوقت.
- الإجابة الصحيحة.
- الإجابة الخاطئة.
- الانتقال للسؤال التالي.
- نهاية المسابقة.
- الاحتفال.

أضف تحكمًا مستقلًا في الصوت.

احترم إعدادات المستخدم وReduced Motion.

لا تستخدم موسيقى أو أصوات Kahoot الأصلية المحمية بحقوق الملكية.

تجنب الحركات التي تسبب اهتزازًا أو بطئًا أو تداخلًا في عناصر الواجهة.

16. Super Admin Integration

اربط TOKEN Live بالهيكل الإداري والصلاحيات الجديدة.

يستطيع Super Admin:

- تفعيل المسابقات لكل كنيسة وخدمة.
- تحديد السياسات العامة.
- تعيين مسؤول المسابقات.
- تحديد صلاحيات الإنشاء والمراجعة والنشر والاستضافة.
- إدارة إعدادات المميزات.
- مراجعة سجلات العمليات وفق الصلاحيات.

يستطيع أمين الخدمة وأمين الأسرة وأمين الفصل والخادم إدارة المسابقات فقط داخل النطاق المصرح به.

استخدم محرك الصلاحيات المركزي الموجود.

لا تسمح بالدخول إلى Room تابعة لخدمة أخرى دون أهلية أو تفويض.

17. Real-Time Architecture — Production Readiness

النسخة الحالية Prototype تعمل داخل المتصفح.

لا تدّع وجود مزامنة حقيقية بين الأجهزة.

جهّز وثيقة معمارية لمرحلة الإنتاج تشمل:

- Real-Time Room Server.
- WebSocket / Socket.IO.
- Server-Authoritative Clock.
- Server-Authoritative Scoring.
- Room State Machine.
- Presence Management.
- Heartbeat.
- Reconnection.
- State Recovery.
- Duplicate Answer Prevention.
- Idempotency.
- Anti-Cheating.
- Authentication.
- Authorization.
- Database Persistence.
- Event Logging.
- Redis عند الحاجة للتوسع.
- Flutter iOS and Android Integration.

في الإنتاج، كل المشاركين داخل نفس Room يستقبلون نفس الحالة من السيرفر، ولا يعتمدون على ساعة الموبايل في تحديد نتيجة المسابقة.

لا تبدأ تنفيذ Backend أو Flutter دون موافقة صريحة من صاحب المنتج.

18. Full Mobile Compatibility Matrix

راجع جميع الشاشات لجميع الأدوار.

اختبر المقاسات التالية بوحدة CSS Pixels:

- 320 × 568
- 360 × 640
- 375 × 667
- 375 × 812
- 390 × 844
- 393 × 852
- 402 × 874
- 414 × 896
- 430 × 932
- 440 × 956
- 768 × 1024

راجع:

- iPhone SE.
- iPhone with Notch.
- iPhone with Dynamic Island.
- iPhone Pro Max.
- Samsung Galaxy.
- Android Small Screens.
- Android Large Screens.
- Tablets.
- Portrait.
- Landscape.
- Safari.
- Chrome.
- iOS PWA.
- Android PWA.
- Light Mode.
- Dark Mode.
- Large Font Sizes.
- Keyboard Open.
- Gesture Navigation.

لا تعتبر اختبار Playwright WebKit بديلًا كاملًا عن اختبار Safari على iPhone حقيقي.

19. Automated Visual Regression Tests

أضف اختبارات تتحقق فعليًا من:

- عدم وجود Horizontal Overflow.
- عدم قص العناوين.
- عدم تداخل Header مع Safe Area.
- عدم تداخل Bottom Navigation مع المحتوى.
- تساوي ارتفاع الأزرار المتجاورة.
- تساوي المحاذاة الرأسية.
- عدم قص النصوص العربية.
- عدم خروج الأيقونات عن حدودها.
- عدم تغطية Floating Elements للمحتوى.
- عدم اختفاء الأزرار عند ظهور Keyboard.
- عدم تغير ارتفاع الأزرار أثناء Loading.
- صحة عرض Room Code.
- صحة عرض غرفة الانتظار.
- صحة عرض شاشة السؤال.
- صحة عرض شاشة المضيف.
- صحة عرض شاشة Projector.
- صحة عرض النتائج.
- صحة الصلاحيات لكل دور.

استخدم Bounding Box Assertions وScreenshot Comparisons واختبارات تفاعلية، وليس مجرد التأكد من وجود العناصر.

20. Mandatory Screenshot Report

أنشئ تقرير Before/After للصور الثلاث المرفقة.

بالإضافة إلى صور لجميع الشاشات الأساسية:

- Login.
- Dashboard.
- Wallet.
- Service Management.
- Super Admin.
- Attendance.
- QR.
- Daily Competition.
- TOKEN Live Lobby.
- Host Control Center.
- Live Question.
- Answer Reveal.
- Results.
- Teams.
- Projector Mode.
- Settings.
- Notifications.

وضح لكل مشكلة:

- Root Cause.
- Affected Components.
- Fix Applied.
- Files Changed.
- Test Result.
- Before Screenshot.
- After Screenshot.
- Real Device Verification Status.

21. Acceptance Criteria

لا تعتبر المهمة مكتملة إلا بعد:

- إصلاح مشاكل الصور الثلاث.
- مراجعة جميع الشاشات.
- توحيد الأزرار والمكونات.
- إصلاح Header وBottom Navigation.
- تطوير غرفة انتظار TOKEN Live.
- دعم Room Code وQR وJoin Link داخل المحاكاة.
- تطوير شاشة المضيف والمشارك والعرض.
- الحفاظ على نظام المسابقات الحالي.
- الحفاظ على جميع البيانات والصلاحيات.
- تشغيل جميع الاختبارات السابقة والجديدة.
- عدم وجود Regression.
- تحديث الوثائق.
- تقديم تقرير مراجعة iOS وAndroid.

22. Final Delivery Rules

- حافظ على نفس Artifact.
- حافظ على نفس Repository.
- حافظ على رابط GitHub Pages.
- استخدم أحدث نسخة كأساس.
- لا تحذف بيانات Local Storage.
- لا تفقد أي ميزة موجودة.
- لا تبدأ Backend أو Flutter.
- لا تغير القرارات المعتمدة دون توضيح.
- لا تدّع نجاح اختبار لم يتم تشغيله.
- لا تدّع الاختبار على جهاز حقيقي إذا كان الاختبار محاكاة.
- لا تتجاهل حالة CI الحالية.
- لا تعِد تشغيل أو تلغِ Workflows القديمة دون إذن.
- قدم Commit SHA وبصمة SHA-256 ونتائج CI والنشر عند التسليم.
- اذكر جميع المشاكل المتبقية بصراحة.
- لا تعتبر التصميم معتمدًا نهائيًا قبل مراجعة صاحب المنتج.

ابدأ الآن بمراجعة الكود والتصميم الحاليين، ثم نفذ الإصلاحات المركزية، ثم تطوير TOKEN Live، ثم المراجعة الشاملة على جميع مقاسات iOS وAndroid.

المطلوب منتج متناسق بصريًا، احترافي، تفاعلي، وجاهز للانتقال إلى مرحلة الإنتاج بعد الاعتماد النهائي.
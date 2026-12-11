# TOKEN 0.16.1 — Critical Mobile UI Fixes & Smart Searchable Components (verbatim)

Received from the Product Owner on 11 December 2026 (21:43 Cairo) with four real iPhone screenshots, archived in `docs/ux/0161/original_*.jpg`. Archived word for word below.

---

TOKEN 0.16.1 — Critical Mobile UI Fixes & Smart Searchable Components

Baseline: TOKEN 0.16.0

Repository:
https://github.com/ibrahimsedhom/token-app

GitHub Pages:
https://ibrahimsedhom.github.io/token-app/

تم إرفاق أربع صور حقيقية من واجهة التطبيق على iPhone توضح مشاكل التصميم.

هذه الصور هي المرجع البصري الأساسي للمراجعة، وليست مجرد أمثلة عامة.

المطلوب إصلاح المشاكل من جذورها على مستوى Design System بالكامل، وليس تطبيق CSS patches على الشاشات المذكورة فقط.

حافظ على هوية TOKEN وألوانه الحالية ودعم اللغة العربية وRTL.

1. Attendance Screen — Input Alignment

الصورة الأولى توضح أن حقل «أو الصق كود هنا» وزر لوحة المفاتيح المجاور له ليسا على نفس المستوى.

المطلوب:

- إنشاء مكون موحد InputActionGroup.
- نفس الارتفاع لجميع العناصر المتجاورة.
- نفس المحاذاة الرأسية.
- محاذاة النص والأيقونة في المنتصف.
- عدم وجود اختلاف في margin أو padding يسبب تحرك أحد العناصر.
- عدم تغير حجم العناصر أثناء Loading أو Focus أو Disabled.
- دعم إدخال الكود ولصقه.
- دعم RTL للنصوص وLTR للأكواد عند الحاجة.
- عدم قص الأيقونات أو النصوص.

راجع جميع مجموعات Input + Button داخل التطبيق.

2. Smart Searchable Select Component

استبدل القوائم التقليدية الطويلة بمكون موحد SmartSelect / SearchableSelect.

المشكلة الحالية:

في شاشة تسجيل الحضور اليدوي، اختيار المخدوم يتم من Dropdown عادي، وهو غير عملي عند وجود عشرات أو مئات المخدومين.

التصميم المطلوب:

عند الضغط على اختيار المخدوم، افتح Searchable Bottom Sheet على الموبايل وSearchable Dropdown أو Dialog على الشاشات الكبيرة.

يحتوي على:

- عنوان واضح.
- مربع بحث ثابت أعلى القائمة.
- أيقونة بحث.
- زر مسح البحث.
- عدد النتائج.
- صورة المخدوم.
- الاسم الكامل.
- الفصل عند الحاجة.
- علامة توضح العنصر المختار.
- قائمة قابلة للتمرير.
- حالة عدم وجود نتائج.
- حالة Loading.
- زر إغلاق واضح.

Arabic Smart Search

البحث يجب أن يدعم:

- الاسم الأول.
- الاسم الكامل.
- جزء من الاسم.
- البحث بأكثر من كلمة.
- تجاهل التشكيل.
- تجاهل التطويل.
- توحيد أشكال الألف.
- دعم اختلاف الياء والألف المقصورة في البحث.
- البحث باسم المستخدم عندما تكون الصلاحيات تسمح بذلك.

يجب ألا يغير البحث الاسم الأصلي المخزن.

Security & Scope

- الخادم يرى المخدومين المصرح له بهم فقط.
- أمين الخدمة يرى النطاق الخاص بخدمته.
- عدم تسريب أسماء من كنائس أو خدمات أخرى.
- تطبيق الصلاحيات قبل البحث، وليس بعد عرض النتائج.
- عدم عرض البيانات الشخصية غير الضرورية.

Performance

اختبر المكون مع:

- 10 عناصر.
- 100 عنصر.
- 1,000 عنصر.
- 10,000 عنصر.

استخدم Virtualized List عند الحاجة.

لا تجعل فتح القائمة أو البحث يؤدي إلى تجميد الواجهة.

Global Reusability

استخدم نفس المكون في جميع الأماكن المناسبة:

- اختيار المخدوم.
- اختيار الخادم.
- اختيار أمين الفصل.
- اختيار أمين الأسرة.
- اختيار أمين الخدمة.
- اختيار الكنيسة.
- اختيار الخدمة.
- اختيار الأسرة.
- اختيار الفصل.
- اختيار مسؤول المسابقات.
- نقل الخدام والمخدومين.
- اختيار المشاركين.
- اختيار الرحلات والأنشطة.
- اختيار المستفيدين من العمليات المالية.

لا تحول القوائم الصغيرة ذات الخيارات المحدودة إلى واجهات معقدة دون داعٍ.

3. Manual Attendance Bottom Sheet

أعد مراجعة شاشة تسجيل الحضور اليدوي بالكامل.

- اختيار المخدوم باستخدام SmartSelect.
- دعم البحث داخل قائمة المخدومين.
- منع قص سهم الاختيار.
- محاذاة Label مع Input.
- عرض أسباب التسجيل بالكامل دون قص.
- استخدام Responsive Chips أو Grid.
- السماح بالتفاف الأسباب على أكثر من صف.
- دعم سبب «أخرى» مع إدخال نص عند الحاجة.
- تثبيت زر تسجيل الحضور في مكان آمن.
- مراعاة iOS Safe Area.
- عدم اختفاء المحتوى خلف لوحة المفاتيح.
- منع تسجيل الحضور مرتين عند الضغط المتكرر.
- الحفاظ على جميع قواعد الحضور والتوكن الحالية.

4. Wallet Button Alignment

الصورة الثانية توضح أن زر «اصرف في رحلة» وزر «سحب كاش» ليسا على نفس المستوى الرأسي.

لاحظ أن النصين في الصورة يظهران على سطر واحد، لذلك لا تفترض أن التفاف النص هو السبب الوحيد.

افحص فعليًا:

- Computed Styles.
- Parent Layout.
- Margin.
- Padding.
- Line Height.
- Border Width.
- Transform.
- Align Items.
- Flex/Grid Alignment.
- Button Wrapper.
- Loading State.

أنشئ أو أصلح مكون ButtonGroup موحدًا.

المطلوب:

- Equal Width.
- Equal Height.
- Equal Top Position.
- Equal Bottom Position.
- Equal Vertical Alignment.
- Consistent Gap.
- Consistent Border Radius.
- Consistent Icon Alignment.
- Consistent Loading State.

طبق القاعدة على جميع مجموعات الأزرار في TOKEN.

لا يكفي أن يكون الزران بنفس الارتفاع إذا كان أحدهما أعلى أو أسفل الآخر.

5. TOKEN Live — Premium Waiting Room

الصورة الثالثة توضح أن غرفة انتظار المسابقة الحالية بسيطة جدًا، وتحتوي على مساحة فارغة كبيرة.

المطلوب إعادة تصميم غرفة الانتظار لتكون تجربة شبابية احترافية وتفاعلية مناسبة لمرحلة ثانوي بنين وبنات.

استلهم جودة تجربة Kahoot دون نسخ هويته أو تصميمه حرفيًا.

أضف:

- Competition Cover.
- Competition Title.
- Live Status.
- Room Code.
- Participant Count.
- Ready Count.
- Animated Waiting Indicator.
- Participant Avatars.
- Participant Cards.
- Connection Status.
- Ready Status.
- Host Information.
- زر «أنا جاهز».
- زر الخروج.
- رسائل تشجيعية أثناء الانتظار.
- Countdown عند بدء المسابقة.
- Sound Effects.
- Reduced Motion Support.

اعرض المشاركين التجريبيين بوضوح على أنهم بيانات محاكاة.

لا تعرض أدوات المضيف للمشارك العادي.

حافظ على خصوصية أسماء المخدومين.

صمم ثلاث واجهات مستقلة:

1. Host Waiting Room.
2. Participant Waiting Room.
3. Projector Waiting Room.

لا تدّع وجود اتصال حقيقي بين الأجهزة قبل تنفيذ Backend.

6. Global Header Redesign

الصورة الرابعة توضح مشكلة الهيدر في شاشة «أسرة خريجين».

العنوان والأيقونات وزر إضافة خادم ليست على نفس المستوى، وبعض النصوص تظهر ضبابية.

أنشئ GlobalAppHeader موحدًا.

راجع:

- iOS Safe Area.
- Status Bar.
- Header Height.
- Header Padding.
- Vertical Alignment.
- Arabic RTL.
- Long Titles.
- Subtitle Position.
- Logo Position.
- Notification Button.
- Primary Action.
- Back Button.
- Sticky Header.
- Scroll Behavior.
- Blur Effects.
- Backdrop Filters.
- Z-index.
- CSS Transforms.

المطلوب:

- عدم تداخل الهيدر مع Status Bar.
- عدم قص العنوان أو العنوان الفرعي.
- عدم ظهور النصوص بشكل ضبابي.
- محاذاة الأيقونات والأزرار رأسيًا.
- عدم ضغط العنوان بسبب كثرة الأزرار.
- نقل الإجراءات الإضافية إلى صف ثانٍ أو قائمة عند الحاجة.
- دعم العناوين العربية الطويلة.
- الحفاظ على وضوح الهيدر أثناء التمرير.
- استخدام Safe Area من مصدر واحد دون تكرار المسافات.

طبق المكون على جميع الشاشات والأدوار.

7. Floating Elements & Bottom Navigation

راجع زر «وضع العرض» الموجود في الصور.

المطلوب:

- عدم تغطية المحتوى.
- عدم التداخل مع Bottom Navigation.
- عدم التداخل مع QR Button.
- عدم التداخل مع Bottom Sheets.
- مراعاة Safe Area.
- إخفاء العناصر غير الضرورية عند فتح لوحة المفاتيح.
- فصل وضع العرض التجريبي عن واجهات الإنتاج المستقبلية.
- إضافة مساحة تمرير كافية أسفل المحتوى.

8. Global Design System

راجع وأنشئ مكونات موحدة قابلة لإعادة الاستخدام:

- GlobalAppHeader.
- ButtonGroup.
- InputActionGroup.
- SmartSelect.
- SearchableBottomSheet.
- FormField.
- ResponsiveChipGroup.
- BottomNavigation.
- FloatingAction.
- Modal.
- LoadingButton.
- Avatar.
- EmptyState.
- ErrorState.

وحد Design Tokens الخاصة بـ:

- Spacing.
- Typography.
- Control Heights.
- Border Radius.
- Icon Sizes.
- Touch Targets.
- Safe Areas.
- Colors.
- Shadows.
- Animation.

الحد الأدنى المستهدف لمساحات اللمس على الموبايل 44×44 CSS pixels، مع مراعاة متطلبات المنصات عند التنفيذ الفعلي.

لا تغير الهوية البصرية الحالية دون موافقة.

9. Mandatory Visual Regression Tests

أضف اختبارات فعلية للمشاكل الموجودة في الصور.

بالنسبة للأزرار المتجاورة، افحص Bounding Client Rect لكل عنصر.

تحقق من:

- Top Position.
- Bottom Position.
- Height.
- Width عند اشتراط التساوي.
- Vertical Center.
- Horizontal Overflow.
- Text Clipping.
- Icon Clipping.
- Element Overlap.

يجب ألا يتجاوز اختلاف المحاذاة بكسل CSS واحدًا في المجموعات التي تتطلب المحاذاة المتساوية.

اختبر:

- iPhone SE.
- iPhone 13/14.
- iPhone 15/16 Pro.
- iPhone Pro Max.
- Android Small.
- Android Medium.
- Android Large.
- Tablet.
- Desktop.
- Portrait.
- Landscape.

اختبر Light Mode وDark Mode وRTL وتكبير الخط.

اختبر فتح لوحة المفاتيح والبحث داخل Bottom Sheet.

استخدم Chromium وWebKit حسب الإمكانيات المتاحة.

لا تعتبر WebKit Simulation اختبارًا فعليًا على جهاز iPhone.

10. Screenshot Evidence

استخدم الصور الأربع المرفقة كمرجع للمشاكل الأصلية.

قدم صور Before / After لكل مشكلة، بنفس الدور والشاشة ومقاس العرض قدر الإمكان.

قدم صورًا واضحة لـ:

- Attendance Code Input.
- Manual Attendance.
- Searchable Youth Selection.
- Wallet Buttons.
- Live Waiting Room.
- Service Header.
- Bottom Navigation.

لا تدّع مطابقة الصور الأصلية إذا تعذر إعادة إنتاج نفس البيئة.

11. Regression & Deployment

حافظ على جميع الاختبارات الحالية البالغ عددها 958 فحصًا.

أضف اختبارات جديدة للمكونات والإصلاحات.

لا تحذف أو تضعف الاختبارات القديمة.

حدث:

- Master Specification.
- Design System.
- Compliance Matrix.
- Traceability Matrix.
- Mobile UX Report.
- Screen Inventory.
- Test Report.
- README.

استخدم نفس Repository ونفس Artifact ونفس GitHub Pages وفرع main.

قدم Commit SHA وCI Run URL وDeployment URL وSHA-256.

تحقق من الملف المنشور فعليًا إن أمكن.

لا تعِد تشغيل Workflows قديمة دون إذن.

12. Acceptance Criteria

لا تعتبر المهمة مكتملة إلا بعد:

- توحيد محاذاة الأزرار والحقول المتجاورة.
- إضافة البحث بالاسم داخل قوائم الاختيار الطويلة.
- إصلاح التسجيل اليدوي.
- منع قص النصوص والأيقونات.
- تحسين غرفة انتظار المسابقات.
- إصلاح الهيدر في جميع الشاشات.
- نجاح الاختبارات القديمة والجديدة.
- تقديم أدلة بصرية قبل وبعد.
- توثيق أي قيود متبقية.

لا تبدأ Backend أو Flutter.

لا تعتبر التصميم معتمدًا نهائيًا قبل مراجعة صاحب المنتج على iPhone وAndroid حقيقيين.

هذه المهمة جزء من Final Design Closure للإصدار 0.16.1، وليست مشروعًا منفصلًا.
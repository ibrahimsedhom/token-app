import { useState } from 'react'
import { PlayCircle, RotateCcw, LogOut, CircleCheck } from 'lucide-react'
import { useStore } from '../store'
import { useMedia } from '../media'
import { useNav, TopBar } from '../App'
import { useUI, Avatar, Section, Badge } from '../ui'
import { ROLE_LABEL, HOME } from '../engine/perm'
import type { Role } from '../types'

export const APP_VERSION = '0.14.0'
export const APP_BUILD = 'معاينة 11 — 5 ديسمبر 2026'
/** fictional demo accounts (password 1234) */
export const DEMO_ACCOUNTS: { u: string; id: string; t: string; role: Role }[] = [
  { u: 'general', id: 'g1', t: 'أمين عام الخدمة', role: 'admin' },
  { u: 'primary', id: 'a2', t: 'أمينة أسرة ابتدائي', role: 'admin' },
  { u: 'admin', id: 'a1', t: 'أمين أسرة إعدادي', role: 'admin' },
  { u: 'secondary', id: 'a3', t: 'أمين أسرة ثانوي — من غير تصريح مالي', role: 'admin' },
  { u: 'mariam', id: 's4a', t: 'خادمة فصل ومسؤولة اشتراكات', role: 'servant' },
  { u: 'bola', id: 's3a', t: 'خادم في فصلين ومحضّر مسابقات', role: 'servant' },
  { u: 'michael', id: 's7a', t: 'خادم في أسرتين وأمين خدام ثانوي', role: 'servant' },
  { u: 'peter', id: 'p1', t: 'خادم التقييم ومسؤول المسابقات', role: 'score' },
  { u: 'marian', id: 's4b', t: 'أمين فصل تانية إعدادي بنات (من غير تصريح مالي)', role: 'servant' },
  { u: 'grads', id: 'a4', t: 'أمين أسرة خريجين — أسرة من غير فصول', role: 'admin' },
  { u: 'raymond', id: 's13a', t: 'خادم في أسرة من غير فصول', role: 'servant' },
  { u: 'kyrillos', id: 'kyr', t: 'مخدوم بيخدم في اجتماع تاني (سيناريو الاستثناء)', role: 'member' },
  { u: 'marina', id: 'mar', t: 'مخدومة', role: 'member' },
]

interface Step { role: Role; user?: string; route?: string; param?: string; logout?: boolean; t: string }
interface Scenario { id: string; group: string; t: string; goal: string; steps: Step[]; expect: string }

/* end-to-end walkthroughs; every step runs on the same shared simulated state */
const SCEN: Scenario[] = [
  { id: 'S1', group: 'الحسابات', t: 'تسجيل مخدوم جديد', goal: 'خادم الفصل يعمل حساب ويبعته، والمخدوم يدخل ويغيّر كلمة السر', steps: [
    { role: 'servant', route: 's-members', t: 'اضغط «إضافة»، اكتب اسم ثنائي وموبايل واعمل الحساب' },
    { role: 'servant', route: 's-members', t: 'في «بيانات الدخول» جرّب «نسخ الرسالة» و«ابعت على واتساب»، واحفظ اسم المستخدم وكلمة السر' },
    { role: 'member', logout: true, t: 'اخرج وادخل بالبيانات الجديدة، واختار كلمة سر جديدة' },
  ], expect: 'اسم المستخدم مش متكرر، أول دخول بيطلب كلمة سر جديدة، والحساب بيظهر عند الأمين وفي سجل التدقيق.' },
  { id: 'S2', group: 'الحسابات', t: 'تسجيل خادم وتصريحه المالي', goal: 'الأمين يضيف خادم، يحدد دوره وفصله، ويقرر هل يعتمد فلوس', steps: [
    { role: 'admin', route: 'a-service', param: 'staff', t: 'اضغط «خادم»، اختار الدور والفصل، وفعّل «مصرّح له باعتماد المدفوعات» لو عايز' },
    { role: 'admin', route: 'a-service', param: 'staff', t: 'افتح الخادم: جرّب إيقاف الحساب وتفعيله وإعادة تعيين كلمة السر' },
  ], expect: 'الخادم الموقوف ما يقدرش يدخل. اللي من غير تصريح مالي مش بيظهر في اختيار مسؤولي الاشتراكات.' },
  { id: 'S3', group: 'الأحداث', t: 'إنشاء رحلة ونشرها', goal: 'رحلة جديدة بإعدادات الدفع والمسؤولين لكل فصل', steps: [
    { role: 'admin', route: 'a-event', param: 'new', t: 'اكتب الاسم والمكان والسعر، اختار «مفتوح»، وحدد المسؤول والاحتياطي لكل فصل' },
    { role: 'member', route: 'm-events', t: 'كمخدومة: الرحلة بتظهر في الأحداث ووصل إشعار' },
  ], expect: 'المسودة مش بتظهر للمخدومين. لو المسؤول والاحتياطي نفس الشخص الحفظ بيترفض.' },
  { id: 'S4', group: 'الحجز والدفع', t: 'حجز كاش', goal: 'المخدوم يحجز كاش، والمسؤول يستلم الفلوس', steps: [
    { role: 'member', route: 'm-event', param: 'e1', t: 'اختار عدد التوكن، طريقة «كاش»، واحجز' },
    { role: 'servant', route: 's-approvals', t: 'كمريم (المسؤولة): اعتمد الحجز' },
    { role: 'servant', route: 's-bookings', t: 'سجّل استلام الكاش من «حجوزات الفصل»' },
  ], expect: 'التوكن بتتحجز لحد الاعتماد وبعدها بتتصرف مرة واحدة بس. الحالة بتبقى «مدفوع جزئي» أو «مؤكد».' },
  { id: 'S5', group: 'الحجز والدفع', t: 'حجز InstaPay', goal: 'صورة تحويل ورقم مرجعي ومراجعة', steps: [
    { role: 'member', route: 'm-event', param: 'e1', t: 'اختار InstaPay، اكتب رقم مرجعي جديد وارفع صورة (أو صورة تجريبية)' },
    { role: 'servant', route: 's-approvals', t: 'كبّر الصورة، وأكّد الاستلام' },
    { role: 'member', route: 'x-notices', t: 'شوف إشعار «التحويل اتأكد»' },
  ], expect: 'من غير صورة أو رقم الحجز ما بيتبعتش. الرقم المرجعي المكرر بيتمنع.' },
  { id: 'S6', group: 'الحجز والدفع', t: 'تصحيح دفعة مرفوضة', goal: 'رفض صورة غلط وإرسال إثبات بديل', steps: [
    { role: 'servant', route: 's-approvals', t: 'ارفض أي تحويل بسبب «الصورة مش واضحة»' },
    { role: 'member', route: 'm-events', t: 'افتح الحجز: هتلاقي الدفعة المرفوضة والسبب، واضغط «ادفع الباقي بـ InstaPay» وابعت إثبات جديد' },
    { role: 'servant', route: 's-approvals', t: 'أكّد الإثبات الجديد' },
  ], expect: 'الدفعة المرفوضة بتفضل في السجل، والجديدة بتتراجع لوحدها.' },
  { id: 'S7', group: 'الاعتمادات', t: 'اعتماد حجز', goal: 'التوجيه: المسؤول ← الاحتياطي ← الأمين', steps: [
    { role: 'servant', route: 's-approvals', t: 'كمريم: اعتمد حجز من «الاعتمادات»' },
    { role: 'admin', route: 'a-approvals', t: 'كأمين: تقدر تشوف وتعتمد أي حاجة' },
  ], expect: 'مارين (خادمة تانية في نفس الفصل من غير تصريح) ما بيظهرلهاش أي اعتمادات. ادخل باسم marian لو عايز تتأكد.' },
  { id: 'S8', group: 'الاعتمادات', t: 'رفض حجز', goal: 'رفض بسبب ورجوع التوكن', steps: [
    { role: 'servant', route: 's-approvals', t: 'اضغط «ارفض» على حجز واكتب السبب' },
    { role: 'admin', route: 'a-bookings', param: 'e1', t: 'الحجز بقى «ملغي» والتوكن اتفك حجزها' },
  ], expect: 'السبب بيوصل للمخدوم، والتوكن المحجوزة بترجع كاملة، والمكان بيروح لأول واحد في الانتظار.' },
  { id: 'S9', group: 'الحجز والدفع', t: 'استرداد حجز مؤكد', goal: 'إلغاء حجز اتدفع وتطبيق جدول الاسترداد', steps: [
    { role: 'member', route: 'm-events', t: 'افتح حجز مؤكد أو مدفوع جزئي واضغط «إلغاء الحجز»' },
    { role: 'member', route: 'm-wallet', t: 'شوف حركة الاسترداد في المحفظة' },
  ], expect: 'التوكن والكاش بيرجعوا بنفس نسبة الجدول. الكاش بيتسجل مبلغ مستحق للمخدوم.' },
  { id: 'S10', group: 'الإدارة', t: 'إدارة الصلاحيات', goal: 'قفل صلاحية وملاحظة أثرها فورًا', steps: [
    { role: 'admin', user: 'g1', route: 'a-perms', t: 'اقفل «الحجز نيابة عن مخدوم» لخادم الفصل' },
    { role: 'servant', route: 's-members', t: 'افتح أي مخدوم: زرار «احجز له» اختفى' },
    { role: 'admin', user: 'g1', route: 'a-perms', t: 'رجّع الصلاحية' },
  ], expect: 'الصلاحيات الأساسية عليها قفل. كل تغيير بيتسجل في سجل التدقيق.' },
  { id: 'S11', group: 'الإدارة', t: 'إعدادات بتتطبق فورًا', goal: 'تغيير قاعدة وملاحظة أثرها في شاشة تانية', steps: [
    { role: 'admin', user: 'g1', route: 'a-rules', t: 'من «الخصائص» اقفل «سحب كاش»، ومن «الدفع والسحب» اقفل InstaPay، واحفظ' },
    { role: 'member', route: 'm-wallet', t: 'زرار السحب اختفى، وفي حجز رحلة InstaPay مش ظاهر' },
    { role: 'admin', user: 'g1', route: 'a-rules', t: 'غيّر «الأسبوع بيتحسب لو حضر» أو قالب إشعار، وشوف المعاينة، ورجّع الإعدادات' },
  ], expect: 'التغيير بيظهر على طول، والحركات المالية القديمة ما بتتغيرش.' },
  { id: 'R1', group: 'القراءة والافتقاد', t: 'خطة قراءة وافتقاد رعوي', goal: 'خطة يومية بأسئلة اختيارية، ومراجعة الافتقاد من أمين الفصل', steps: [
    { role: 'member', user: 'mar', route: 'm-plans', param: 'pl1', t: 'كمارينا: اقري قراءة النهارده وجاوب السؤال لو موجود' },
    { role: 'admin', user: 'a1', route: 'k-plans', param: 'new', t: 'كأمين إعدادي: اعمل خطة أسبوعية للأسرة، شاهد في كل سطر، وفعّلها' },
    { role: 'servant', user: 's4b', route: 'k-care', t: 'كماريان (أمين فصل): راجع الغياب وتسجيلات الافتقاد والمتأخرين في القراءة' },
  ], expect: 'التوكن من قاعدة الكتاب المقدس وبتحترم السقف الأسبوعي الأصلي، والملاحظات الرعوية سرية.' },
  { id: 'D1', group: 'البيانات والحسابات', t: 'من قاعدة البيانات الحالية لحد أول دخول', goal: 'نقل → حسابات بالجملة → دعوة → تفعيل', steps: [
    { role: 'admin', user: 'g1', route: 'k-data', t: 'كأمين عام: انقل السجلات التجريبية، اربط الفصل الناقص، راجع المكررات والأخطاء وأكّد' },
    { role: 'admin', user: 'g1', route: 'k-accounts', param: 'bulk', t: 'جهّز حسابات للمنقولين (لينك تفعيل لمرة واحدة، من غير كلمات سر)' },
    { role: 'admin', user: 'g1', route: 'k-invites', t: 'عاين الرسالة، انسخها أو شاركها واتساب يدوي، أو جرّب الإرسال بالجملة (محاكاة)، وبعدين «افتح لينك التفعيل»' },
    { role: 'admin', user: 'g1', route: 'k-export', t: 'صدّر دليل المخدومين CSV أو اطبعه، وجرّب «انسخ»' },
  ], expect: 'مفيش كلمة سر بتتصدّر أو بتتبعت، واللينك بيشتغل مرة واحدة ويخلص بعد 72 ساعة، والتصدير الحساس بيتسجل.' },
  { id: 'D2', group: 'البيانات والحسابات', t: 'العنوان والخريطة والزيارة', goal: 'عنوان منظم بخريطة تجريبية وزيارة رعوية من غير تتبع', steps: [
    { role: 'member', user: 'mar', route: 'x-address', t: 'كمارينا: ابحث «الزهور» أو حرّك الدبوس أو الصق لينك، وجرّب رفض إذن الموقع' },
    { role: 'servant', user: 's4a', route: 'k-visit', param: 'mar', t: 'كمريم: افتح الزيارة الرعوية وسجّل الزيارة' },
    { role: 'member', user: 'mar', route: 'x-devices', t: 'كمارينا: سجّل الجهاز واسمح بالإشعارات، وجرّب إشعار والتطبيق مقفول' },
    { role: 'member', user: 'mar', route: 'x-updates', t: 'تحقق من التحديثات، نزّل التحديث السريع، وجرّب «إنت في نص عملية دفع» قبل إعادة التشغيل' },
  ], expect: 'العنوان خاص، والموقع بيتاخد بطلبك بس، والتحديث ما بيقاطعش دفع أو حضور أو مسابقة.' },
  { id: 'L1', group: 'المسابقة المباشرة', t: 'TOKEN Live من الأول للآخر', goal: 'غرفة انتظار، عد تنازلي، نفس السؤال عند الكل، قفل عند انتهاء الوقت، ونشر النتايج', steps: [
    { role: 'member', user: 'mar', route: 'm-live', param: 'lv1', t: 'كمارينا: ادخل غرفة الانتظار «تحدي سفر أعمال الرسل»' },
    { role: 'score', user: 'p1', route: 'c-live-host', param: 'lv1', t: 'كبيتر: ضيف مشاركين تجريبيين (عليهم علامة) واضغط «ابدأ دلوقتي»' },
    { role: 'member', user: 'mar', route: 'm-live', param: 'lv1', t: 'كمارينا بسرعة: جاوب على كارت من الكروت الملونة قبل ما الوقت يخلص، وشوف الإجابة بتظهر بعد القفل بس' },
    { role: 'score', user: 'p1', route: 'c-live-host', param: 'lv1', t: 'كبيتر: «السؤال التالي» بعد كل سؤال، جرّب «إيقاف مؤقت» و«تخطي السؤال» بسبب، ولما تخلص «انشر النتايج»' },
    { role: 'member', user: 'mar', route: 'm-live', param: 'lv1', t: 'كمارينا: لو كسبتي هتشوفي الاحتفال، ولو لأ هتشوفي رسالة التشجيع' },
  ], expect: 'الوقت واحد عند الكل، ومفيش سؤال بيتفتح بدري، والفايز الأكتر صح ثم الأسرع، والتوكن بتتضاف مرة واحدة من قاعدة التوكن.' },
  { id: 'L2', group: 'المسابقة المباشرة', t: 'معالج المسابقة المباشرة والمراجعة', goal: '6 خطوات، والنشر ممنوع لو فيه سؤال من غير إجابة نموذجية', steps: [
    { role: 'servant', user: 's3a', route: 'c-live-edit', param: 'new', t: 'كبولا: اعمل مسابقة من بنك الأسئلة، اختار الوقت (10–60 أو مخصص) وابعتها للمراجعة' },
    { role: 'score', user: 'p1', route: 'c-live', t: 'كبيتر: من «مراجعة» افتحها واعتمدها، وافتح المسودة «مسابقة المزامير» وشوف ليه النشر مقفول' },
    { role: 'admin', user: 'a1', route: 'c-fam', param: 'fe', t: 'كأمين إعدادي: إعدادات المسابقات للأسرة (اليومية والمباشرة)' },
  ], expect: 'المسودة الناقصة ما بتتنشرش، والإعدادات بتتطبق على الأسرة دي بس.' },
  { id: 'P1', group: 'الصلاحيات والقواعد', t: 'صلاحية فردية مؤقتة', goal: 'أمين الأسرة يسمح أو يمنع صلاحية لخادم واحد بمدة وسبب، ويشوف قبل/بعد', steps: [
    { role: 'admin', user: 'a1', route: 'k-perms', param: 's4a', t: 'كأمين إعدادي: افتح مريم، اختار صلاحية، «سماح» لحد تاريخ، وشوف المعاينة قبل/بعد واكتب السبب' },
    { role: 'admin', user: 'a1', route: 'k-perms', param: 's4a', t: 'جرّب صلاحية مالية محمية — هتلاقيها مقفولة لأمين عام الخدمة' },
    { role: 'servant', user: 's4a', route: 's-home', t: 'كمريم: الإشعار وصل والصلاحية اتطبقت على الشاشات' },
  ], expect: 'المنع أقوى من السماح، الصلاحية الأساسية للدور ما بتتمنعش، ومينفعش حد يدّي نفسه أو يدّي أكتر من صلاحياته.' },
  { id: 'P2', group: 'الصلاحيات والقواعد', t: 'إصدار جديد لقاعدة توكن', goal: 'تغيير قيمة بند من غير ما يتغير أي حاجة قديمة', steps: [
    { role: 'admin', user: 'g1', route: 'k-rules', t: 'كأمين عام: افتح «حضور القداس»، جرّب المحاكي على مخدوم، وبعدين «تعديل (إصدار جديد)»' },
    { role: 'servant', user: 's4a', route: 's-attend', t: 'كمريم: سجّل حضور يدوي — المعاملة بتتسجل عليها القاعدة ورقم الإصدار' },
    { role: 'admin', user: 'a1', route: 'k-rules', t: 'كأمين إعدادي: تقدر تعمل قاعدة لأسرتك بس، مش للكنيسة كلها' },
  ], expect: 'الإصدار القديم بيتقفل امبارح والجديد بيبدأ النهارده؛ التعارض بيترفض؛ السقف السنوي محترم.' },
  { id: 'P3', group: 'الصلاحيات والقواعد', t: 'جلسات حضور لأسرة كاملة وتسوية بتفويض', goal: 'جلسة واحدة لكل فصل في مجموعة، وتنازل مالي محصور في الأمين العام', steps: [
    { role: 'admin', user: 'a1', route: 'k-sessions', t: 'اعمل جلسة لكل فصول الأسرة بيوم بعدين، وافتحها واقفلها مع بعض' },
    { role: 'admin', user: 'a1', route: 'k-att', t: 'في «تسويات التوكن»: أمين الأسرة بيطلب تنازل بس' },
    { role: 'admin', user: 'g1', route: 'k-att', t: 'كأمين عام: التنازل النهائي، أو فوّض أمين الأسرة مؤقتًا من «صلاحيات الأفراد»' },
  ], expect: 'التنازل النهائي عن فرق مالي لأمين عام الخدمة أو لحد معاه تفويض صريح مسجّل.' },
  { id: 'O1', group: 'الهيكل والتسجيل والحضور', t: 'تسجيل مخدوم باعتماد أمين الفصل', goal: 'أسرة إعدادي بتعتمد المخدومين الجدد، والطلب بيروح لأمين الفصل', steps: [
    { role: 'servant', user: 's4a', route: 's-members', t: 'كمريم: «إضافة مخدوم» — هتلاقي إن الطلب هيروح لماريان (أمين الفصل)' },
    { role: 'servant', user: 's4b', route: 'k-reg', t: 'كماريان: افتح «مستني قراري»، شوف الخط الزمني والتكرار المحتمل، واعتمد. بيانات الدخول بتظهر تنسخها أو تبعتها واتساب' },
    { role: 'servant', user: 's4a', route: 'k-reg', t: 'كمريم: الطلب بقى «اتعتمد»، وتقدر تفتح بيانات الدخول من «طلباتي»' },
    { role: 'admin', user: 'a1', route: 'k-struct', param: 'fe', t: 'كأمين الأسرة: شيل أمين فصل وشوف الطلبات المستنية بتروح لأمين الأسرة تلقائي' },
  ], expect: 'مفيش حساب بيتعمل قبل الاعتماد، والاعتماد التاني لنفس الطلب ما بيعملش حساب تاني.' },
  { id: 'O2', group: 'الهيكل والتسجيل والحضور', t: 'إلغاء حضور اتسجل بالغلط', goal: 'الخادم يلغي تسجيل حضور غلط، والتوكن تتعكس من الحركة الأصلية', steps: [
    { role: 'servant', user: 's1a', route: 's-attend', t: 'في «الحضور» جنب أي اسم في «اتسجلوا» اضغط «إلغاء تسجيل الحضور»، واكتب السبب. شوف الأثر على التوكن قبل التأكيد' },
    { role: 'servant', user: 's4a', route: 's-attend', t: 'كمريم في إعدادي: التصحيح بيبقى طلب لأمين الفصل حسب إعدادات الأسرة' },
    { role: 'servant', user: 's4b', route: 'k-att', t: 'كماريان: اعتمد طلب التصحيح، وشوف «سجل التصحيحات» و«تسويات التوكن»' },
  ], expect: 'الحضور الأصلي محفوظ ومتعلّم عليه «اتلغى»، والتوكن اتعكست مرة واحدة بس، ولو اتصرفت الفرق بيروح تسوية بدل الرصيد السالب.' },
  { id: 'O3', group: 'الهيكل والتسجيل والحضور', t: 'أسرة من غير فصول وأمين خدام', goal: 'أسر بهياكل مختلفة في نفس الكنيسة', steps: [
    { role: 'admin', user: 'a4', route: 'k-struct', param: 'fg', t: 'كأمين أسرة خريجين: الأسرة شغالة من غير فصول — الخدام والمخدومين على الأسرة مباشرة' },
    { role: 'servant', user: 's13a', route: 's-members', t: 'كريمون: «إضافة مخدوم» من غير اختيار فصل، والإضافة مباشرة حسب إعدادات الأسرة' },
    { role: 'servant', user: 's7a', route: 'k-coord', t: 'كمايكل (أمين خدام ثانوي): شوف خدام الأسرة واطلب تغيير تعيين' },
    { role: 'admin', user: 'g1', route: 'a-org', t: 'كأمين عام: شجرة الأسر بتبيّن هيكل كل أسرة' },
  ], expect: 'كل أسرة بهيكلها، من غير ما يتغيّر الكود ولا البيانات القديمة.' },
  { id: 'X1', group: 'استثناءات المخدوم', t: 'مخدوم يخدم في اجتماع آخر', goal: 'كيرلس رصيده قليل ومش مكمّل شرط الحضور، ومع ذلك يحجز رحلة بالدفع كاش بالكامل', steps: [
    { role: 'member', user: 'kyr', route: 'm-event', param: 'e1', t: 'ككيرلس: افتح «رحلة دير الأنبا بيشوي». الحجز مقفول، والسبب ظاهر: الحضور أقل من 60% والرصيد أقل من 25%' },
    { role: 'admin', user: 'a1', route: 'a-member', param: 'kyr', t: 'كأمين أسرة إعدادي: افتح ملف كيرلس، وشغّل «استثناء من شروط حضور الرحلات والتوكن»، واختار السبب والمدة' },
    { role: 'member', user: 'kyr', route: 'm-event', param: 'e1', t: 'ككيرلس تاني: الاستثناء اتطبق لوحده — احجز بصفر توكن والسعر كله كاش' },
    { role: 'servant', user: 's3a', route: 's-approvals', t: 'كبولا (المسؤول عن اشتراكات فصل كيرلس): اعتمد الحجز، وبعدين من «حجوزات الفصل» سجّل الدفع الكاش' },
    { role: 'admin', user: 'a1', route: 'k-exc', t: 'من «إدارة الاستثناءات» افتح سجل الاستثناء، وبعدين ألغيه' },
    { role: 'member', user: 'kyr', route: 'm-event', param: 'e3', t: 'أي حجز جديد بيرجع للشروط العادية، والحجز اللي اتأكد بيفضل زي ما هو' },
  ], expect: 'مفيش حضور ولا توكن اتعملوا. الحجز اتسجل عليه قرار الأهلية، والدفع مشي في الاعتماد العادي، والسبب ما ظهرش للمخدوم ولا في شاشة الدفع.' },
  { id: 'C1', group: 'المسابقة اليومية', t: 'مسابقة كاملة من التحضير للمكافأة', goal: 'التحضير والجدولة والحل والتصحيح التلقائي والمكافأة', steps: [
    { role: 'score', user: 'p1', route: 'c-import', t: 'نزّل القالب، الصقه، واضغط «حلّل». جرّب تشيل سطر «Correct Answer» من سؤال وشوف الرفض' },
    { role: 'score', user: 'p1', route: 'c-home', t: 'من «مسابقة جديدة»: ضيف أسئلة من البنك، وراجع الإجابات النموذجية، وجدولها' },
    { role: 'score', user: 'p1', route: 'c-home', t: 'من «الساعة التجريبية» اختار «أثناء المسابقة»' },
    { role: 'member', user: 'mar', route: 'm-home', t: 'كمارينا: افتح «مسابقة النهارده»، ابدأ، جاوب واطلع وارجع، وسلّم' },
    { role: 'servant', user: 's4a', route: 's-home', t: 'كمريم: شوف مشاركة فصلك في كارت المسابقة' },
    { role: 'score', user: 'p1', route: 'c-home', t: 'اختار «بعد القفل» وافتح النتايج: الإجابات النموذجية بتظهر للمخدومين دلوقتي' },
    { role: 'admin', user: 'g1', route: 'c-home', t: 'كأمين عام: افتح النتايج وجرّب «إعادة التصحيح» لسؤال وشوف التوكن بتتعدل بحركة عكسية' },
  ], expect: 'المسابقة بتفتح وتقفل لوحدها، والتصحيح والمكافأة تلقائي بحركة واحدة، والسقوف بتتطبق، ومفيش ترتيب للمشاركين.' },
  { id: 'H1', group: 'الهيكل والأسر', t: 'أسرة جديدة بأمين وفصل', goal: 'أمين عام الخدمة ينشئ أسرة ويعيّن أمينها ويضيف فصل', steps: [
    { role: 'admin', user: 'g1', route: 'a-org', t: 'اضغط «أسرة»، اكتب «أسرة جامعيين» واختار أمين (مثلًا أ. فادي)' },
    { role: 'admin', user: 'g1', route: 'a-org', t: 'افتح الأسرة: «فصل جديد»، ثم «خادم جديد» و«مخدوم جديد» من الإجراءات السريعة' },
    { role: 'admin', user: 'a3', route: 'a-service', t: 'كالأمين الجديد: الأسرة بقت ظاهرة له والأسر التانية لأ' },
  ], expect: 'الأسرة بتظهر فورًا في الشجرة والتقارير. الأمين بيشوف أسرته بس، وصلاحية الاعتماد المالي ما بتتنقلش له تلقائي.' },
  { id: 'H2', group: 'الهيكل والأسر', t: 'خادم بيضيف مخدوم بنفسه', goal: 'من غير ما يتحول لحساب أمين', steps: [
    { role: 'servant', user: 's4a', route: 's-home', t: 'اضغط «إضافة مخدوم»: الفصل والأسرة متحددين ومقفولين لأنها في فصل واحد. ضيف صورة واسم' },
    { role: 'servant', user: 's3a', route: 's-members', t: 'كخادم في فصلين: الفصل بيتختار من فصوله بس' },
    { role: 'member', logout: true, t: 'اخرج وادخل بالحساب الجديد' },
  ], expect: 'المخدوم بيظهر في القوايم والإحصائيات والتقارير فورًا، وتقدر تبعت الدعوة على واتساب.' },
  { id: 'H3', group: 'الهيكل والأسر', t: 'نقل خادم ومسؤولياته', goal: 'نقل بين الأسر مع البديل للاعتمادات', steps: [
    { role: 'admin', user: 'g1', route: 'a-transfer', t: '«نقل خادم»: اختار مريم فايز، فصل جديد في أسرة ثانوي، واختار بديل لمسؤولية الاشتراكات' },
    { role: 'admin', user: 'a1', route: 'a-transfer', t: 'كأمين إعدادي: النقل بين الأسر مش متاح، والفصول المعروضة من أسرتك بس' },
  ], expect: 'المعاينة بتوضح المحفوظ (الحساب والتاريخ والرصيد) والمسؤوليات اللي بتتنقل، والتغيير بيظهر في السجل التنظيمي.' },
  { id: 'H4', group: 'الهيكل والأسر', t: 'نقل مخدوم بين أسرتين', goal: 'الرصيد والتاريخ محفوظين', steps: [
    { role: 'admin', user: 'g1', route: 'a-transfer', param: 'class:c6', t: '«نقل مخدوم» من تالتة إعدادي بنات لأولى ثانوي بنات، ومن غير مشاركة ملاحظات الافتقاد' },
    { role: 'admin', user: 'a3', route: 'a-care', t: 'كأمين ثانوي: المخدوم ظاهر في أسرتك وإحصائياتها' },
  ], expect: 'نفس الحساب والرصيد والحجوزات. ملاحظات الافتقاد القديمة مش بتبان لخدام الفصل الجديد إلا لو اخترت المشاركة.' },
  { id: 'H5', group: 'الهيكل والأسر', t: 'تعيين إضافي ومؤقت وتبديل الفصل', goal: 'خادم في أكتر من فصل', steps: [
    { role: 'admin', user: 'a1', route: 'a-transfer', t: '«تعيين مؤقت» لخادم في فصل تاني لمدة شهر' },
    { role: 'servant', user: 's3a', route: 's-home', t: 'كبولا: بدّل بين فصليه من الشريط اللي فوق، والحضور والافتقاد بيتغيروا' },
  ], expect: 'الخادم بيشوف فصول تعييناته بس، والتعيين المؤقت بينتهي لوحده في تاريخه.' },
  { id: 'H6', group: 'الهيكل والأسر', t: 'ترحيل الفصول (مقترح)', goal: 'تالتة إعدادي ← أولى ثانوي', steps: [
    { role: 'admin', user: 'g1', route: 'a-promote', param: 'c5', t: 'اختار الفصل الجديد، شيل علامة مخدوم كاستثناء، وشوف المعاينة واضغط «رحّل»' },
    { role: 'admin', user: 'g1', route: 'a-promote', t: 'جرّب «خطة السنة» بتاريخ جاي علشان يتجدول' },
  ], expect: 'الحسابات والأرصدة زي ما هي، والتوكن ما بتتصفّرش. الترحيل المجدول بيظهر في آخر التغييرات.' },
  { id: 'U1', group: 'التجربة والأصوات', t: 'التحميل والحالات والأصوات', goal: 'مراجعة نظام التحميل والأصوات', steps: [
    { role: 'member', route: 'x-states', t: 'افتح «حالات واجهة المستخدم» وجرّب كل حالة' },
    { role: 'member', route: 'x-sound', t: 'من «الأصوات والتنبيهات» سمّع كل صوت، اكتم الكل، وغيّر مستوى الصوت' },
    { role: 'servant', user: 's4a', route: 's-attend', t: 'امسح مخدوم (صوت نجاح) وامسحه تاني (صوت خطأ)' },
  ], expect: 'كل صوت ليه تنبيه مكتوب، والإعدادات بتتحفظ لكل مستخدم لوحده.' },
  { id: 'S12', group: 'الصور والهوية', t: 'هوية الكنيسة والخدمة', goal: 'الأمين العام يغيّر شعار الكنيسة، وأمين الخدمة يغيّر غلاف الخدمة', steps: [
    { role: 'admin', route: 'a-brand', t: 'كأمين خدمة: زرار الكاميرا مش ظاهر على شعار الكنيسة. غيّر غلاف الخدمة: ارفع صورة، اسحبها وكبّرها، واحفظ' },
    { role: 'admin', user: 'g1', route: 'a-brand', t: 'كأمين عام الخدمة: غيّر شعار الكنيسة' },
    { role: 'member', route: 'm-home', t: 'الهوية الجديدة بتظهر في الدخول ورأس الشاشات' },
  ], expect: 'علامة توكن ثابتة. صلاحيات الصور بتتطبق حسب الدور والنطاق، وكل تغيير في سجل التدقيق.' },
  { id: 'S13', group: 'الصور والهوية', t: 'الصورة الشخصية وصور المخدومين', goal: 'رفع وقص واستبدال وإزالة ورجوع للافتراضي', steps: [
    { role: 'member', route: 'm-profile', t: 'كمخدومة: اضغط الكاميرا على صورتك، ارفع صورة، قصّها دائري واحفظ. جرّب «إزالة»' },
    { role: 'servant', route: 's-members', t: 'كخادمة: افتح مخدوم، غيّر صورته بعد تأكيد موافقة ولي الأمر' },
    { role: 'admin', user: 'g1', route: 'a-rules', t: 'من «الخصائص» اقفل «المخدوم يغيّر صورته بنفسه» وارجع كمخدومة' },
  ], expect: 'الصورة بتظهر في الحضور والافتقاد والحجوزات والاعتمادات. الملف الكبير أو الصغير أو غير الصورة بيترفض برسالة واضحة.' },
  { id: 'S14', group: 'الصور والهوية', t: 'غلاف رحلة ومعرض صور', goal: 'صور الأحداث في الكروت والحجز والإشعارات', steps: [
    { role: 'admin', route: 'a-event', param: 'e1', t: 'غيّر الغلاف، وضيف صورتين للمعرض، وشيل واحدة' },
    { role: 'member', route: 'm-event', param: 'e1', t: 'الغلاف الجديد في رأس الصفحة والمعرض تحت الوصف' },
    { role: 'admin', route: 'a-content', t: 'أضف إعلان بصورة، واتأكد إنه وصل في إشعارات المخدوم' },
  ], expect: 'الغلاف بيتقص 16:9، والمعرض لحد 12 صورة، ورجوع الغلاف الافتراضي متاح.' },
  // 0.14 — the 30 interactive design-review scenarios required by §101 (original addendum)
  { id: 'A1', group: 'مراجعة التصميم §101', t: 'إنشاء عنوان مخدوم', goal: 'إنشاء عنوان مخدوم', steps: [{ role: 'member', user: 'mar', route: 'x-address', t: 'اضغط «ضيف عنوان»، اختار الدولة والمحافظة والحي من القوائم، واكتب الشارع والرمز البريدي' }], expect: 'العنوان بيتحفظ نص حتى من غير خريطة، والحقول المطلوبة جاية من الإعدادات' },
  { id: 'A2', group: 'مراجعة التصميم §101', t: 'تعديل العنوان', goal: 'تعديل العنوان', steps: [{ role: 'member', user: 'mar', route: 'x-address', t: 'افتح «تعديل العنوان»، غيّر العمارة والدور، أو شيل العنوان المنظم' }], expect: 'التعديل والحذف بيتسجلوا في سجل التدقيق كبيانات حساسة' },
  { id: 'A3', group: 'مراجعة التصميم §101', t: 'اختيار موقع على الخريطة التجريبية', goal: 'اختيار موقع على الخريطة التجريبية', steps: [{ role: 'member', user: 'mar', route: 'x-address', t: 'ابحث «الزهور» أو اضغط على الخريطة أو الصق لينك خريطة' }], expect: 'الإحداثيات وأقرب مكان بيظهروا، واللينك الغلط بيترفض' },
  { id: 'A4', group: 'مراجعة التصميم §101', t: 'رفض إذن الموقع', goal: 'رفض إذن الموقع', steps: [{ role: 'member', user: 'mar', route: 'x-address', t: 'اضغط «موقعي الحالي» ثم «ارفض»، وجرّب «من غير إنترنت»' }], expect: 'رسالة واضحة وبدائل يدوية، ومفيش تتبع' },
  { id: 'A5', group: 'مراجعة التصميم §101', t: 'خادم مسموح له يفتح عنوان مخدوم', goal: 'خادم مسموح له يفتح عنوان مخدوم', steps: [{ role: 'servant', user: 's4a', route: 'k-visit', param: 'mar', t: 'افتح الزيارة الرعوية لمارينا، اضغط «افتح في تطبيق الخرايط»، وحدد زيارة وسجّل نتيجتها' }], expect: 'فتح الملاحة بيتسجل في سجل التدقيق، والنتيجة بتروح للافتقاد' },
  { id: 'A6', group: 'مراجعة التصميم §101', t: 'خادم مش مسموح له بالموقع الخاص', goal: 'خادم مش مسموح له بالموقع الخاص', steps: [{ role: 'servant', user: 's7a', route: 'k-visit', param: 'mar', t: 'كخادم من أسرة تانية جرّب تفتح زيارة مارينا' }], expect: '«المخدوم مش في نطاقك» — مفيش عنوان ولا خريطة' },
  { id: 'A7', group: 'مراجعة التصميم §101', t: 'إدارة موقع الكنيسة', goal: 'إدارة موقع الكنيسة', steps: [{ role: 'admin', user: 'g1', route: 'k-locations', t: 'عدّل موقع الكنيسة بالبحث أو الدبوس أو اللينك، وجرّب «الخريطة فشلت» و«من غير نت»' }], expect: 'الموقع بيتحفظ ومعاه «افتح في الخرائط»' },
  { id: 'A8', group: 'مراجعة التصميم §101', t: 'مكان حدث أو وجهة رحلة', goal: 'مكان حدث أو وجهة رحلة', steps: [{ role: 'admin', user: 'g1', route: 'k-locations', t: 'حدد مكان لرحلة جاية، وبعدين افتحها كمخدوم' }], expect: 'المخدوم بيشوف «افتح المكان في الخرائط» في صفحة الحدث' },
  { id: 'A9', group: 'مراجعة التصميم §101', t: 'استيراد مخدومين بالجملة', goal: 'استيراد مخدومين بالجملة', steps: [{ role: 'admin', user: 'g1', route: 'k-data', t: 'نوع السجلات «المخدومين»: اربط الحقول والفصول، صحّح سطر غلط، وأكّد' }], expect: 'ملخص: الإجمالي والصالح والجديد والموجود والمكرر والمحتاج تصحيح' },
  { id: 'A10', group: 'مراجعة التصميم §101', t: 'استيراد خدام بالجملة', goal: 'استيراد خدام بالجملة', steps: [{ role: 'admin', user: 'g1', route: 'k-data', t: 'غيّر نوع السجلات لـ «الخدام» وكمّل خطوات الاستيراد' }], expect: 'الخدام بيتضافوا من غير حسابات، والأسرة الغلط بتترفض' },
  { id: 'A11', group: 'مراجعة التصميم §101', t: 'كشف السجلات المكررة', goal: 'كشف السجلات المكررة', steps: [{ role: 'admin', user: 'g1', route: 'k-data', t: 'راجع المكرر جوه الملف والمكرر مع الموجود' }], expect: 'رقم ولي الأمر المشترك (إخوات) مش بيتحسب مكرر' },
  { id: 'A12', group: 'مراجعة التصميم §101', t: 'تصحيح رقم موبايل غلط', goal: 'تصحيح رقم موبايل غلط', steps: [{ role: 'admin', user: 'g1', route: 'k-data', t: 'في المراجعة اضغط «صحّح السطر» على الرقم الغلط واكتبه صح' }], expect: 'السطر بيتحول من «خطأ» لـ «جديد» قبل الاستيراد' },
  { id: 'A13', group: 'مراجعة التصميم §101', t: 'التسكين في أسرة وفصل', goal: 'التسكين في أسرة وفصل', steps: [{ role: 'admin', user: 'g1', route: 'k-data', t: 'جرّب «كل السجلات لفصل واحد» أو «اعمل فصل جديد بالاسم ده»، أو استورد «تكليفات الخدام»' }], expect: 'التكليف عبر الأسر بيترفض' },
  { id: 'A14', group: 'مراجعة التصميم §101', t: 'إنشاء حسابات بالجملة', goal: 'إنشاء حسابات بالجملة', steps: [{ role: 'admin', user: 'g1', route: 'k-accounts', param: 'bulk', t: 'اختار فصل، شوف معاينة أسماء المستخدمين حسب النمط، وجهّز الحسابات' }], expect: 'لينكات تفعيل لمرة واحدة، من غير كلمات سر' },
  { id: 'A15', group: 'مراجعة التصميم §101', t: 'منع تكرار اسم المستخدم', goal: 'منع تكرار اسم المستخدم', steps: [{ role: 'admin', user: 'g1', route: 'k-settings', t: 'غيّر النمط لـ «اسم يحدده المسؤول»، وارجع لتجهيز الحسابات واكتب اسم مستخدم موجود' }], expect: 'الدفعة كلها بتترفض برسالة واضحة' },
  { id: 'A16', group: 'مراجعة التصميم §101', t: 'حماية الحسابات الموجودة', goal: 'حماية الحسابات الموجودة', steps: [{ role: 'admin', user: 'g1', route: 'k-accounts', param: 'bulk', t: 'جرّب تجهز حساب لمخدوم عنده حساب مفعّل' }], expect: 'مش بيتعاد إنشاؤه، والمحفظة والحضور مش بيتأثروا' },
  { id: 'A17', group: 'مراجعة التصميم §101', t: 'دعوة واتساب فردية', goal: 'دعوة واتساب فردية', steps: [{ role: 'admin', user: 'g1', route: 'k-invites', t: 'اختار المستلم (المخدوم أو ولي الأمر)، عاين الرسالة، و«مشاركة واتساب»' }], expect: 'الرسالة فيها اللينك واسم المستخدم ولينكات التطبيق' },
  { id: 'A18', group: 'مراجعة التصميم §101', t: 'محاكاة دعوات بالجملة', goal: 'محاكاة دعوات بالجملة', steps: [{ role: 'admin', user: 'g1', route: 'k-invites', t: 'فلتر بالفصل والموافقة والرقم الصالح، حدد الكل، راجع المعاينة واضغط «ابعت تجريبي»' }], expect: 'شريط تقدم وطابور، ومفيش رسائل حقيقية' },
  { id: 'A19', group: 'مراجعة التصميم §101', t: 'إعادة محاولة الدعوات الفاشلة', goal: 'إعادة محاولة الدعوات الفاشلة', steps: [{ role: 'admin', user: 'g1', route: 'k-invites', t: 'افتح «فشلت»، صحّح الرقم أو اختار ولي الأمر، وأعد المحاولة' }], expect: 'سياسة إعادة الإرسال بتمنع التكرار السريع' },
  { id: 'A20', group: 'مراجعة التصميم §101', t: 'متابعة حالة التفعيل', goal: 'متابعة حالة التفعيل', steps: [{ role: 'admin', user: 'g1', route: 'k-invites', t: 'شوف ملخص حالة الحسابات منفصل عن حالة الدعوات' }], expect: '«اتبعتت» مش معناها «اتفعّل»' },
  { id: 'A21', group: 'مراجعة التصميم §101', t: 'تصدير مسموح', goal: 'تصدير مسموح', steps: [{ role: 'admin', user: 'g1', route: 'k-export', t: 'اختار البيانات والحقول وصدّر CSV أو Excel أو اطبع' }], expect: 'التصدير بيتسجل في سجل التدقيق' },
  { id: 'A22', group: 'مراجعة التصميم §101', t: 'قيود تصدير البيانات الحساسة', goal: 'قيود تصدير البيانات الحساسة', steps: [{ role: 'admin', user: 'a1', route: 'k-export', t: 'كأمين أسرة: JSON التقني مش ظاهر، والحقول الحساسة محتاجة صلاحية' }], expect: 'مفيش كلمات سر ولا ملاحظات رعوية سرية في أي ملف' },
  { id: 'A23', group: 'مراجعة التصميم §101', t: 'طلب إذن الإشعارات', goal: 'طلب إذن الإشعارات', steps: [{ role: 'member', user: 'mar', route: 'x-devices', t: 'سجّل الجهاز واسمح أو ارفض الإشعارات' }], expect: 'الرفض بيخلي الإشعارات في مركز الإشعارات بس' },
  { id: 'A24', group: 'مراجعة التصميم §101', t: 'فتح الإشعار على الصفحة الصح', goal: 'فتح الإشعار على الصفحة الصح', steps: [{ role: 'member', user: 'mar', route: 'x-devices', t: 'جرّب إشعار تجريبي وافتحه' }], expect: 'الصلاحية بتتراجع تاني لما يتفتح' },
  { id: 'A25', group: 'مراجعة التصميم §101', t: 'تفضيلات صوت الإشعارات', goal: 'تفضيلات صوت الإشعارات', steps: [{ role: 'member', user: 'mar', route: 'x-devices', t: 'اقفل الصوت أو أنواع معينة' }], expect: 'الإعداد الافتراضي جاي من إعدادات الكنيسة وكل واحد يغيّره لنفسه' },
  { id: 'A26', group: 'مراجعة التصميم §101', t: 'تحديث سريع متاح', goal: 'تحديث سريع متاح', steps: [{ role: 'member', user: 'mar', route: 'x-updates', t: 'اضغط «تحقق من التحديثات»، وجرّب «من غير نت»' }], expect: 'حالات: بيتحقق، مفيش، متاح، من غير نت' },
  { id: 'A27', group: 'مراجعة التصميم §101', t: 'محاكاة تحديث سريع (OTA)', goal: 'محاكاة تحديث سريع (OTA)', steps: [{ role: 'member', user: 'mar', route: 'x-updates', t: 'نزّل التحديث وأعد التشغيل' }], expect: '«محتاج إعادة تشغيل» ثم «التحديث اتطبق بنجاح»' },
  { id: 'A28', group: 'مراجعة التصميم §101', t: 'فشل تحميل التحديث', goal: 'فشل تحميل التحديث', steps: [{ role: 'member', user: 'mar', route: 'x-updates', t: 'جرّب «التحميل يفشل» وأعد المحاولة' }], expect: 'الحاجات المحفوظة مش بتضيع' },
  { id: 'A29', group: 'مراجعة التصميم §101', t: 'تحديث مطلوب من المتجر', goal: 'تحديث مطلوب من المتجر', steps: [{ role: 'admin', user: 'g1', route: 'k-versions', t: 'كمسؤول تقني (لو عندك الصلاحية) اعمل إصدار متجر إجباري وجرّب كمخدوم' }], expect: 'شاشة «لازم تحدّث من المتجر»' },
  { id: 'A30', group: 'مراجعة التصميم §101', t: 'الحفاظ على محاولة مسابقة أثناء تحديث اختياري', goal: 'الحفاظ على محاولة مسابقة أثناء تحديث اختياري', steps: [{ role: 'member', user: 'mar', route: 'x-updates', t: 'ابدأ المسابقة اليومية وبعدين جرّب تطبّق التحديث' }], expect: 'التحديث بيستنى لحد ما تخلص، والإجابات محفوظة' },
]

export function ScenarioCenter() {
  const st = useStore(); const ui = useUI(); const nav = useNav(); const media = useMedia()
  const [open, setOpen] = useState<string | null>(null)
  const groups = [...new Set(SCEN.map((x) => x.group))]
  const run = (x: Step) => {
    if (x.logout) { ui.confirm({ title: 'تخرج علشان تدخل بالحساب الجديد؟', body: 'البيانات المشتركة بتفضل زي ما هي.', ok: 'خروج', onOk: () => st.setPrefs({ loggedIn: false }) }); return }
    if (x.user) st.switchUser(x.user); else st.setRole(x.role)
    nav.go(x.route ?? HOME[x.role], x.param); ui.toast('بقيت ' + (DEMO_ACCOUNTS.find((a) => a.id === x.user)?.t ?? ROLE_LABEL[x.role]), 'info', { sound: false })
  }
  const who: Record<Role, string> = { member: 'مارينا عادل', servant: 'مريم فايز', score: 'بيتر صموئيل', admin: 'أ. مجدي حنا' }
  return (
    <>
      <TopBar title="مركز السيناريوهات" back sub={`نسخة ${APP_VERSION} — ${APP_BUILD}`} />
      <div className="scroll-area">
        <div className="demo-note">كل الأدوار شغالة على نفس البيانات التجريبية المشتركة. اللي تعمله كأمين بيبان على طول عند الخادم والمخدوم. الدخول هنا محاكاة ومش نظام الدخول الحقيقي.</div>
        <Section title="بدّل الدور">
          <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
            {(['member', 'servant', 'score', 'admin'] as Role[]).map((r) => <button key={r} className="rolecard" aria-pressed={st.s.role === r} onClick={() => run({ role: r, t: '' })}><Avatar name={who[r]} hue={r === 'member' ? 330 : r === 'servant' ? 200 : r === 'score' ? 30 : 345} size={34} /><div className="grow" style={{ textAlign: 'start' }}><b className="small">{ROLE_LABEL[r]}</b><div className="tiny mute">{who[r]}</div></div></button>)}
          </div>
        </Section>
        {groups.map((g) => <Section key={g} title={g}>
          <div className="stack" style={{ gap: 8 }}>{SCEN.filter((x) => x.group === g).map((x) => (
            <div key={x.id} className="card" style={{ padding: 12 }}>
              <button className="row between" style={{ width: '100%', border: 0, background: 'none', padding: 0, textAlign: 'start' }} aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)}>
                <span><b className="small">{x.t}</b><div className="tiny mute">{x.goal}</div></span><Badge tone="mute">{x.steps.length} خطوات</Badge>
              </button>
              {open === x.id && <div className="stack" style={{ marginTop: 10, gap: 8 }}>
                {x.steps.map((sp, i) => <div key={i} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                  <span className="num" style={{ width: 22, height: 22, borderRadius: 11, background: 'var(--pri-l)', color: 'var(--pri-ink)', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, flex: 'none' }}>{i + 1}</span>
                  <div className="grow small">{sp.t}<div className="tiny mute">{ROLE_LABEL[sp.role]}</div></div>
                  <button className="btn sm sec" onClick={() => run(sp)}>{sp.logout ? <LogOut size={15} /> : <PlayCircle size={15} />} {sp.logout ? 'خروج' : 'افتح'}</button>
                </div>)}
                <div className="scan-result ok" style={{ alignItems: 'flex-start' }}><CircleCheck size={18} style={{ flex: 'none' }} /><div className="small"><b>المتوقع: </b>{x.expect}</div></div>
              </div>}
            </div>))}</div>
        </Section>)}
        <Section title="حسابات تجريبية (خيالية — كلمة السر 1234)">
          <div className="list">{DEMO_ACCOUNTS.map((a) => <button key={a.id} className="li" onClick={() => run({ role: a.role, user: a.id, t: '' })}><b className="num ltr small" style={{ width: 80 }}>{a.u}</b><span className="grow small">{a.t}</span></button>)}</div>
        </Section>
        <div className="row" style={{ gap: 8, marginTop: 10 }}><button className="btn sec grow" onClick={() => nav.go('x-states')}>حالات واجهة المستخدم</button><button className="btn sec grow" onClick={() => nav.go('x-sound')}>الأصوات والتنبيهات</button></div>
        <p className="tiny mute" style={{ marginTop: 8 }}>المحاكاة محلية على المتصفح ده: تبديل الحسابات بيورّي نفس البيانات من غير مزامنة حقيقية بين أجهزة.</p>
        <button className="btn danger block" style={{ marginTop: 14 }} onClick={() => ui.confirm({ title: 'ترجّع البيانات التجريبية؟', body: 'كل اللي اتعمل في العرض هيتمسح.', ok: 'رجّع البيانات', danger: true, onOk: () => { st.reset(); media.clear(); nav.go(HOME[st.s.role]); ui.toast('البيانات رجعت زي الأول') } })}><RotateCcw size={18} /> رجّع البيانات التجريبية</button>
      </div>
    </>
  )
}
/* ===== Mobile Review Center — for the Product Owner reviewing on a phone ===== */
const QUICK: { t: string; user: string; route: string; param?: string }[] = [
  { t: 'الأدوار والصلاحيات (محاكي الصلاحيات)', user: 'g1', route: 'k-perms' },
  { t: 'إدارة الحسابات وروابط التفعيل', user: 'a1', route: 'k-accounts' },
  { t: 'طلبات حذف الحساب', user: 'a1', route: 'k-accounts', param: 'del' },
  { t: 'نسيت كلمة السر (شاشة عامة)', user: '', route: 'x-forgot' },
  { t: 'المسابقة المباشرة', user: 'g1', route: 'c-live' },
  { t: 'أنواع الأسئلة وإحصائيات البنك', user: 'g1', route: 'c-qtypes' },
  { t: 'قواعد التوكن (الأولوية والتعارض)', user: 'g1', route: 'a-rules' },
  { t: 'التصدير (كل البيانات + فلتر تاريخ)', user: 'g1', route: 'k-export' },
  { t: 'ملف مخدوم بالتبويبات', user: 's4a', route: 's-member', param: 'mar' },
  { t: 'تدريب ومراجعة (مخدوم)', user: 'mar', route: 'm-practice' },
  { t: 'مركز السيناريوهات', user: '', route: 'x-demo' },
]
const CHECK = ['النص العربي من اليمين للشمال ومفيش كلام مقطوع', 'الأزرار كبيرة كفاية للمس (44 بكسل تقريبًا)', 'مفيش سكرول أفقي في 320 و360 و390 و430', 'الوضع الليلي مقروء', 'الأسماء الطويلة بتلتف صح', 'القوائم الطويلة بتسكرول من غير ما الشاشة تتهز', 'رسايل الخطأ بتقول المشكلة والحل', 'كل محاكاة مكتوب عليها إنها محاكاة', 'مفيش ترتيب دائم للمخدومين ولا تصنيف مستويات', 'مفيش كلمة سر ظاهرة في أي شاشة']
function ReviewCenter() {
  const st = useStore(); const ui = useUI(); const nav = useNav()
  const KEY = 'token-review-checklist'
  const [done, setDone] = useState<Record<number, boolean>>(() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } })
  const toggle = (i: number) => { const n = { ...done, [i]: !done[i] }; setDone(n); try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* storage may be unavailable */ } }
  const w = typeof window !== 'undefined' ? window.innerWidth : 0
  const open = (q: typeof QUICK[number]) => { if (q.user) st.switchUser(q.user); nav.go(q.route, q.param); ui.toast(q.user ? 'بقيت ' + (DEMO_ACCOUNTS.find((a) => a.id === q.user)?.t ?? '') : 'اتفتحت', 'info', { sound: false }) }
  return <>
    <TopBar title="مركز المراجعة على الموبايل" back sub={`نسخة ${APP_VERSION} — للمراجعة، مش اعتماد نهائي`} />
    <div className="scroll-area">
      <div className="demo-note">ده نموذج تجريبي ببيانات خيالية. الاعتماد النهائي للتصميم والقواعد لصاحب المنتج بس.</div>
      <Section title="الشاشة الحالية"><div className="card stack" style={{ gap: 4 }} aria-label="معلومات الشاشة">
        <span className="small">العرض: <b className="num">{w}</b> بكسل {w <= 340 ? '(موبايل صغير)' : w <= 400 ? '(موبايل)' : w <= 460 ? '(موبايل كبير)' : '(تابلت أو أكبر)'}</span>
        <div className="row" style={{ gap: 6 }}>{(['light', 'dark', 'system'] as const).map((th) => <button key={th} className="chip" aria-pressed={st.s.prefs.theme === th} onClick={() => st.setPrefs({ theme: th })}>{{ light: 'فاتح', dark: 'ليلي', system: 'زي الجهاز' }[th]}</button>)}</div>
      </div></Section>
      <Section title="روابط سريعة للمراجعة"><div className="list">{QUICK.map((q) => <button key={q.t} className="li row between" style={{ width: '100%', minHeight: 48, textAlign: 'start' }} onClick={() => open(q)}><span className="small">{q.t}</span><PlayCircle size={18} /></button>)}</div></Section>
      <Section title={`قايمة قبول الموبايل (${Object.values(done).filter(Boolean).length}/${CHECK.length})`}><div className="list">{CHECK.map((c, i) => <label key={i} className="li row" style={{ gap: 10, minHeight: 44 }}><input type="checkbox" aria-label={c} checked={!!done[i]} onChange={() => toggle(i)} /><span className="small">{c}</span></label>)}</div>
        <p className="tiny mute">القايمة دي محفوظة على المتصفح ده بس.</p></Section>
    </div>
  </>
}
export const DemoScreens = { 'x-demo': () => <ScenarioCenter />, 'x-review': () => <ReviewCenter /> }

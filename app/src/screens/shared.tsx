import type React from 'react'
import { useState } from 'react'
import { Bell, Sparkles, CalendarDays, HandCoins, Flame, HeartHandshake, Landmark, Info, Ticket, CircleCheck, CircleMinus } from 'lucide-react'
import { useStore } from '../store'
import { useNav, TopBar } from '../App'
import { Section, Empty, Row, IconTile, Seg, Badge, Img } from '../ui'
import { PERM_LABEL, ROLE_LABEL, ROUTES, currentPerms, type Perm } from '../engine/perm'
import * as R from '../engine/rules'
import { APP_VERSION, APP_BUILD } from './demo'
import type { Role } from '../types'

const KIND_ICON: Record<string, React.ReactElement> = { token: <Sparkles size={19} />, event: <CalendarDays size={19} />, withdraw: <HandCoins size={19} />, streak: <Flame size={19} />, follow: <HeartHandshake size={19} />, budget: <Landmark size={19} />, system: <Info size={19} />, booking: <Ticket size={19} /> }
const KIND_TONE: Record<string, string> = { token: 'ok', event: 'pri', withdraw: 'gold', streak: 'gold', follow: 'warn', budget: 'err', system: 'info', booking: 'pri' }

function Notices() {
  const st = useStore(); const { s } = st; const nav = useNav()
  const mine = s.notices.filter((x) => x.to === s.userId).sort((a, b) => b.at.localeCompare(a.at))
  const today = mine.filter((x) => x.at.slice(0, 10) === st.today.slice(0, 10)); const older = mine.filter((x) => x.at.slice(0, 10) !== st.today.slice(0, 10))
  const item = (x: typeof mine[number]) => <Row key={x.id} icon={<Img src={x.image} className="notice-img" fallback={<IconTile tone={KIND_TONE[x.kind]}>{KIND_ICON[x.kind]}</IconTile>} />} title={<span style={{ fontWeight: x.read ? 500 : 700 }}>{x.title} {!x.read && <Badge tone="gold">جديد</Badge>}</span>} sub={<>{x.body}<div className="tiny">{R.fmtDateTime(x.at)}</div></>} onClick={() => { st.markRead(x.id); if (x.route) nav.go(x.route) }} />
  return (
    <>
      <TopBar title="الإشعارات" back end={mine.some((x) => !x.read) ? <button className="link" onClick={() => st.markRead()}>اقرأ الكل</button> : undefined} />
      <div className="scroll-area">
        {mine.length === 0 ? <Empty icon={<Bell size={26} />} title="مفيش إشعارات" text="أول ما يحصل جديد هتلاقيه هنا" /> : <>
          {today.length > 0 && <Section title="النهارده"><div className="list">{today.map(item)}</div></Section>}
          {older.length > 0 && <Section title="قبل كده"><div className="list">{older.map(item)}</div></Section>}
        </>}
      </div>
    </>
  )
}

const IMAGE_STORAGE = [
  'تخزين خاص (Private bucket) مش عام، والصور بتتعرض بروابط موقّعة قصيرة العمر بعد التحقق من صلاحية المستخدم ونطاقه.',
  'التحقق من الصلاحيات على السيرفر لكل رفع وعرض وحذف: الكنيسة للأمين العام، الخدمة وفصولها لأمين الخدمة، الخادم لصورته وصور فصله، المخدوم لصورته حسب السياسة.',
  'صور القُصّر: موافقة ولي الأمر مسجلة بتاريخ ومين أخدها، وإمكانية سحبها ومسح الصورة فورًا.',
  'إزالة بيانات EXIF والموقع الجغرافي، وفحص النوع الحقيقي للملف (مش الامتداد بس)، وفحص فيروسات.',
  'حدود مقاس ووزن على السيرفر، ونسخ مصغرة جاهزة (صورة شخصية 96 و320، غلاف 640 و1280) بصيغة WebP أو AVIF.',
  'تشفير وقت التخزين وأثناء النقل، ونسخ احتياطي، وسياسة احتفاظ ومسح لما الحساب يتقفل أو يتطلب حذفه.',
  'سجل تدقيق لكل رفع واستبدال وحذف وعرض لصور القُصّر، ومراجعة محتوى قبل نشر صور الإعلانات والمعارض.',
  'الصور الحقيقية لا تُرفع أبدًا على مستودع الكود ولا على صفحات عامة.',
]
const ASSUMPTIONS = [
  'الصور في النموذج: الافتراضية رسومات متولدة وخيالية بالكامل. اللي بترفعه بيتقص ويتضغط في المتصفح وبيتحفظ في IndexedDB على جهازك بس، ومش بيترفع على GitHub ولا أي سيرفر.',
  'الأسرة هي نفسها الخدمة (مستوى واحد بين الكنيسة والفصول). أمين عام الخدمة صلاحية على دور الأمين (general) مش دور منفصل، ونطاقه بيتحقق في كل عملية.',
  'أمين الأسرة ما بياخدش اعتماد مالي تلقائي؛ لازم تصريح صريح. لو مفيش مسؤول مصرّح، الاعتماد بيروح لأمين الأسرة المصرّح ثم لأمين عام الخدمة.',
  'النقل بيحافظ على الحساب والرصيد والتاريخ؛ ملاحظات الافتقاد القديمة بتفضل مع الفصل القديم إلا لو اتختارت المشاركة.',
  'التاريخ المستقبلي في النقل أو الترحيل بيتجدول وبيتنفذ تلقائي لما ييجي يومه وقت فتح التطبيق.',
  'الترحيل السنوي مقترح تشغيلي مستني قرار المالك (P1).',
  'الأصوات متولدة على الجهاز (Web Audio) ومش بتشتغل غير بعد أول لمسة؛ إعدادات كل مستخدم محفوظة على الجهاز ده.',
  'تحديث 0.9.0 بيرحّل بيانات 0.8.0 والنسخ اللي قبلها من غير مسح، ويضيف هياكل الأسر وأمين الفصل والتسجيل باعتماد وتصحيح الحضور. أسرة الخريجين التجريبية بتظهر بعد «رجّع البيانات التجريبية».',
  'الصلاحيات في النموذج بتتحقق في الواجهة بس. التطبيق الحقيقي لازم يتحقق منها على السيرفر مع دخول آمن.',
  'الكود الشخصي محاكاة: بيتجدد كل 30–60 ثانية (افتراضي 45) ومش مشفّر بشكل يصلح للإنتاج.',
  'مفيش كاميرا: الماسح بيحاكي المسح بإنك تختار مخدوم أو تلصق كود.',
  'الأسبوع بيبدأ من عشية السبت. الاجتماع الأسبوعي في النموذج متحط في نفس يوم النهارده علشان تقدر تجرّبه.',
  'سقف البنود الإضافية الشهري (80 توكن) قيمة مبدئية لنفس السبب.',
  'الكتاب المقدس: سؤال يومي بـ 5 توكن، لحد 10 في الأسبوع، بدل المارثون اللي هيتحدد بعدين.',
  'حجز الحدث بيخصم التوكن وقت الحجز. الفلوس بتتدفع كاش للخادم المسؤول (وهو بيأكد الاستلام) أو InstaPay بصورة التحويل والرقم المرجعي (والخادم المسؤول بيراجع). المنتظر ما بيتخصمش منه توكن غير لما يتأكد.',
  'حالات الحجز الـ8 الرسمية زي ما هي. حالة الاعتماد وحالة كل دفعة (مستنية المراجعة / اتأكدت / اترفضت) بتتسجل جوه الحجز من غير ما تضيف حالات جديدة.',
  'الحجز اللي محتاج اعتماد بيفضل «مستني الدفع» لحد ما الخادم المسؤول يعتمده، حتى لو التحويل وصل. رفض الحجز بيرجّع التوكن كاملة.',
  'تحويل InstaPay محاكاة: الصورة بتتحفظ على المتصفح بس، ومفيش ربط حقيقي بالبنك. الرقم المرجعي المكرر بيتمنع.',
  'الدخول باسم مستخدم وكلمة سر محاكاة. كلمات السر محفوظة بشكل مقروء في النموذج بس؛ في الإنتاج لازم تتشفّر ويتعمل استرجاع آمن.',
  'زرار «ابعت على واتساب» بيفتح واتساب برسالة جاهزة (wa.me) والخادم هو اللي بيدوس إرسال، وبيظهر بس لو المستلم موافق ومتسجلة موافقته (D64). الإرسال الأوتوماتيك محتاج WhatsApp Business API وسيرفر وموافقة Meta على قوالب الرسايل، وده في مرحلة التطوير.',
  'تصنيفات المخدومين (المستويات) اتشالت نهائيًا من كل الواجهات والإعدادات والتقارير والقواعد. الباقي: إحصائيات الحضور والتاريخ والرصيد والسلسلة وشارات إنجاز ما بتقارنش حد بحد.',
  'تذكير مهلة الدفع بيوصل للمخدوم مرة واحدة لما يفضل يومين أو أقل على المهلة.',
  'تعديل الصلاحيات بيتطبق فورًا في النموذج. بعض الصلاحيات مقفولة علشان محدش يقفل الدور على نفسه.',
  'الاسترداد بيتطبق بنفس النسبة على التوكن والكاش. الاسترداد الكاش بيتسجل كمبلغ مستحق للمخدوم.',
  'توقع الميزانية = الصادر من أول السنة الخدمية (أول سبتمبر) مقسوم على الأسابيع اللي فاتت × 48 أسبوع.',
  'الرصيد المنقول من السنة اللي فاتت ظاهر كحركة واحدة لأن التوكن ما بتنتهيش.',
  'التقارير بتتنسخ CSV بدل التحميل، لأن التحميل مقفول في وضع العرض.',
  'الإنجليزي جاي في نسخة لاحقة حسب المستند (عربي أولًا).',
  'كل الأسماء والأرقام والتليفونات بيانات تجريبية متألفة.',
  'البيانات بتتحفظ على المتصفح ده بس، وزرار «رجّع البيانات» بيرجعها زي الأول.',
]

type ReqStatus = 'pending' | 'implemented' | 'tested' | 'awaiting' | 'approved' | 'deferred'
const REQ_LABEL: Record<ReqStatus, string> = { pending: 'لسه', implemented: 'اتنفذ', tested: 'اتختبر', awaiting: 'مستني اعتماد المالك', approved: 'معتمد', deferred: 'مؤجل للإنتاج' }
const REQ_TONE: Record<ReqStatus, 'mute' | 'info' | 'pri' | 'warn' | 'ok'> = { pending: 'mute', implemented: 'info', tested: 'pri', awaiting: 'warn', approved: 'ok', deferred: 'mute' }
/** requirements traceability matrix. Test refs: S = smoke, F = flows, E = edge, I = images, A = 0.6.0 acceptance suite (numbered checks) */
type Req = { id: string; t: string; roles: string; screens: string; st: ReqStatus; src: string; test: string; lim?: string }
const REQS: Req[] = [
  { id: 'R01', t: 'الدخول، المحفظة، الكود الشخصي، الحضور بالمسح', roles: 'مخدوم، خادم', screens: 'm-home, m-wallet, m-qr, s-attend', st: 'awaiting', src: 'المستند الأساسي', test: 'S, A36', lim: 'مفيش كاميرا: المسح محاكاة' },
  { id: 'R02', t: 'منع المسح المكرر والكود القديم وفصل تاني، والوضع بدون نت', roles: 'خادم', screens: 's-attend', st: 'awaiting', src: 'المستند الأساسي', test: 'S, A28, A31' },
  { id: 'R03', t: 'الحضور اليدوي بسبب وتنبيه التكرار', roles: 'خادم، أمين', screens: 's-attend, a-audit', st: 'awaiting', src: 'المستند الأساسي', test: 'S' },
  { id: 'R04', t: 'الافتقاد والتصعيد، وسرية الملاحظات حسب النطاق', roles: 'خادم، أمين', screens: 's-follow, s-member, a-care', st: 'awaiting', src: 'المستند الأساسي + 0.6.0', test: 'S, A12' },
  { id: 'R05', t: 'التوكن التقييمي بسقوف', roles: 'خادم التقييم', screens: 'p-award', st: 'awaiting', src: 'المستند الأساسي', test: 'S' },
  { id: 'R06', t: 'سحب الكاش واعتماده وإيقافه مؤقتًا', roles: 'مخدوم، أمين', screens: 'm-withdraw, a-finance', st: 'awaiting', src: 'المستند الأساسي', test: 'S, A39' },
  { id: 'R07', t: 'الميزانية والتقارير المجمّعة وسجل التدقيق', roles: 'أمين', screens: 'a-finance, a-reports, a-audit', st: 'awaiting', src: 'المستند الأساسي', test: 'S, F, A19' },
  { id: 'R08', t: 'حالات الحجز الـ8، الانتظار، الحصص، الإلغاء والاسترداد', roles: 'كل الأدوار', screens: 'm-event, a-bookings', st: 'awaiting', src: 'المستند الأساسي', test: 'S, E, A37' },
  { id: 'R10', t: 'شيل تصنيف المخدومين (المستويات) نهائيًا', roles: 'كل الأدوار', screens: 'كل الشاشات', st: 'awaiting', src: 'ملاحظة 1 + تصحيح 1', test: 'E, A19' },
  { id: 'R11', t: 'إضافة وتعديل وإيقاف المخدومين حسب النطاق', roles: 'أمين، خادم', screens: 'a-service, s-members, s-member', st: 'awaiting', src: 'تسجيل صوتي 1', test: 'F, A5' },
  { id: 'R12', t: 'إضافة وتعديل وإيقاف الخدام', roles: 'أمين عام، أمين أسرة', screens: 'a-service, a-org', st: 'awaiting', src: 'تسجيل صوتي 1', test: 'F, E, A4' },
  { id: 'R14', t: 'رحلة جديدة ونشرها (على مستوى الكنيسة أو أسرة)', roles: 'أمين', screens: 'a-events, a-event', st: 'awaiting', src: 'تسجيل صوتي 1 + 0.6.0', test: 'F' },
  { id: 'R15', t: 'حساب باسم مستخدم مش متكرر وكلمة سر مؤقتة ودعوة واتساب يدوي', roles: 'أمين، خادم', screens: 'بيانات الدخول', st: 'awaiting', src: 'تسجيل صوتي 2 + تصحيح 5', test: 'F, E, A5' },
  { id: 'R16', t: 'تغيير كلمة السر أول دخول، إعادة التعيين، تفعيل وإيقاف', roles: 'كل الأدوار', screens: 'الدخول، الملفات', st: 'awaiting', src: 'تسجيل صوتي 2 + تصحيح 5', test: 'F, E, A6', lim: 'دخول محاكاة، كلمات السر مقروءة في النموذج' },
  { id: 'R17', t: 'حجز بتقسيم توكن وفلوس واقتراح أقصى رصيد', roles: 'مخدوم، خادم', screens: 'm-event', st: 'awaiting', src: 'تسجيل صوتي 2', test: 'F, E' },
  { id: 'R18', t: 'كاش أو InstaPay بإثبات، منع المكرر، إثبات بديل', roles: 'مخدوم', screens: 'm-event', st: 'awaiting', src: 'تسجيل صوتي 2 + تصحيح 4', test: 'F, E, A38', lim: 'مفيش ربط بنكي' },
  { id: 'R19', t: 'الحجز نيابة عن مخدوم', roles: 'خادم، أمين', screens: 's-member', st: 'awaiting', src: 'تسجيل صوتي 2', test: 'F' },
  { id: 'R20', t: 'توجيه الاعتماد: المسؤول ← الاحتياطي ← أمين الأسرة المصرّح ← أمين عام الخدمة', roles: 'خادم، أمين', screens: 's-approvals, a-approvals, a-event', st: 'awaiting', src: 'تصحيح 2 + 0.6.0', test: 'E, A9' },
  { id: 'R21', t: 'حجز التوكن لحد الاعتماد وصرفها مرة واحدة', roles: 'كل الأدوار', screens: 'm-wallet', st: 'awaiting', src: 'تصحيح 2', test: 'E, A40' },
  { id: 'R23', t: 'إلغاء تلقائي بعد المهلة وتذكير (عام أو مخصص للأسرة)', roles: 'كل الأدوار', screens: 'x-notices', st: 'awaiting', src: 'تصحيح 3 + 4', test: 'E' },
  { id: 'R24', t: 'الإعدادات العامة لأمين عام الخدمة + تخصيص الأسرة', roles: 'أمين عام، أمين أسرة', screens: 'a-rules', st: 'awaiting', src: 'تصحيح 3 + 0.6.0 §14', test: 'E, A20' },
  { id: 'R25', t: 'صلاحيات الأدوار من الواجهة (أمين عام الخدمة بس)', roles: 'أمين عام', screens: 'a-perms', st: 'awaiting', src: 'تعليمات المرحلة', test: 'F' },
  { id: 'R30', t: 'الصور والهوية: رفع وقص وتحقق وضغط واستبدال وإزالة ورجوع للافتراضي', roles: 'حسب الصلاحية', screens: 'كل الصور', st: 'awaiting', src: 'طلب الهوية البصرية', test: 'I, A24, A35', lim: 'الصور على المتصفح بس' },
  { id: 'R31', t: 'صلاحيات الصور بالنطاق وسياسة الخصوصية وموافقة ولي الأمر', roles: 'كل الأدوار', screens: 'كل الصور', st: 'awaiting', src: 'طلب الهوية البصرية', test: 'I' },
  { id: 'R40', t: 'هيكل الكنيسة ← أمين عام الخدمة ← الأسرة/الخدمة ← الفصول ← الخدام والمخدومين، 3 أسر تجريبية و~150 مخدوم', roles: 'كل الأدوار', screens: 'a-org, s-org', st: 'awaiting', src: '0.6.0 §3', test: 'A1, A6, A7' },
  { id: 'R41', t: 'إدارة الأسر والفصول: إنشاء وتعديل وأرشفة آمنة وأمين لكل أسرة', roles: 'أمين عام', screens: 'a-org', st: 'awaiting', src: '0.6.0 §4', test: 'A2, A3, A4, A5, A22' },
  { id: 'R42', t: 'عزل الأسر: أمين الأسرة بيشوف أسرته بس، ومفيش صلاحية مالية تلقائية', roles: 'أمين أسرة', screens: 'كل شاشات الأمين', st: 'awaiting', src: '0.6.0 §5', test: 'A6, A7, A8, A13, A14' },
  { id: 'R43', t: 'الخادم بيضيف مخدوم من الرئيسية وأولادي وتفاصيل الفصل، والفصل مقفول لو فصل واحد', roles: 'خادم', screens: 's-home, s-members, s-class', st: 'awaiting', src: '0.6.0 §6 (حرج)', test: 'A9, A10, A11, A12, A33' },
  { id: 'R44', t: 'التعيينات والنقل: داخل الأسرة وبين الأسر وإضافي ومؤقت وإنهاء، بمعاينة وتاريخ سريان وسبب', roles: 'أمين عام، أمين أسرة', screens: 'a-transfer', st: 'awaiting', src: '0.6.0 §7', test: 'A15, A16, A17, A19, A20, A21, A24' },
  { id: 'R45', t: 'نقل مسؤوليات الاعتماد المستنية لبديل مصرّح عند نقل الخادم', roles: 'أمين', screens: 'a-transfer', st: 'awaiting', src: '0.6.0 §7', test: 'A18' },
  { id: 'R46', t: 'السجل التنظيمي في ملف الشخص', roles: 'أمين، خادم', screens: 's-member, a-service', st: 'awaiting', src: '0.6.0 §7', test: 'A15, A23' },
  { id: 'R47', t: 'تبديل الفصل لخادم متعدد التعيينات', roles: 'خادم', screens: 's-home, s-members', st: 'awaiting', src: '0.6.0 §3', test: 'A25' },
  { id: 'R48', t: 'شيل ترتيب الأفراد نهائيًا وبديله «متابعة الخدمة»', roles: 'خادم، أمين', screens: 's-care, a-care', st: 'awaiting', src: '0.6.0 §9', test: 'A28' },
  { id: 'R49', t: 'نظام تحميل موحّد: بداية، صفحة، قسم، هياكل، صور، أزرار، تقدّم، رفع، تحديث، مزامنة', roles: 'كل الأدوار', screens: 'كل الشاشات، x-states', st: 'awaiting', src: '0.6.0 §11', test: 'A31, A32, A33, A34' },
  { id: 'R50', t: 'حالات الواجهة: فاضي، خطأ وإعادة محاولة، مش مسموح، بدون نت، نجاح، تأكيد', roles: 'كل الأدوار', screens: 'x-states وكل الشاشات', st: 'awaiting', src: '0.6.0 §12', test: 'A35, A36, A37' },
  { id: 'R51', t: 'نظام الأصوات: أحداث حقيقية، كتم، أنواع، مستوى، تجربة، اهتزاز، حفظ لكل مستخدم', roles: 'كل الأدوار', screens: 'x-sound', st: 'awaiting', src: '0.6.0 §13', test: 'A38, A39', lim: 'أصوات متولدة على الجهاز، والاهتزاز حسب دعم المتصفح' },
  { id: 'R52', t: 'مراجعة الإعدادات: تسميات السلسلة والميعاد والغياب ديناميكية، وتخصيص الأسرة', roles: 'أمين', screens: 'a-rules وكل الشاشات', st: 'awaiting', src: '0.6.0 §14', test: 'A29, A30' },
  { id: 'R53', t: 'ترحيل البيانات المحلية من 0.5.0 من غير مسح', roles: '—', screens: '—', st: 'awaiting', src: '0.6.0 §20', test: 'A0' },
  { id: 'R60', t: 'المسابقة اليومية: فتح وقفل تلقائي حسب الإعدادات (افتراضي 10–11م بتوقيت القاهرة) وساعة تجريبية للاختبار', roles: 'مخدوم، مسؤول المسابقات', screens: 'm-comp, c-home', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K7, K8, K25' },
  { id: 'R61', t: 'معالج المسابقة بست خطوات: البيانات والجمهور والأسئلة والإجابات النموذجية والميعاد والمراجعة', roles: 'مسؤول المسابقات، أمين', screens: 'c-edit', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K1, K28' },
  { id: 'R62', t: 'إجابة نموذجية إجبارية لكل سؤال، والنشر مقفول لحد ما الأسئلة تكمل', roles: 'مسؤول المسابقات', screens: 'c-edit, c-bank, c-import', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K4, K5, K6, K32' },
  { id: 'R63', t: 'بنك أسئلة بإصدارات، نسخ، أرشفة، بحث وفلاتر', roles: 'مسؤول المسابقات', screens: 'c-bank', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K32' },
  { id: 'R64', t: 'استيراد الأسئلة (نص منظم وCSV فعلي، Word/PDF/Excel محاكاة) وملف إجابات منفصل بالمطابقة بالرقم', roles: 'مسؤول المسابقات', screens: 'c-import', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K2, K3' },
  { id: 'R65', t: 'تصحيح تلقائي محدد: صح وغلط ومن غير إجابة وأوزان ونسبة', roles: 'مخدوم', screens: 'm-comp', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K13, K14, K11' },
  { id: 'R66', t: 'مكافأة بالقواعد: نسبية أو ثابتة أو للمشاركة، بسقف يوم وأسبوع وشهر وسنة، وحركة واحدة بس', roles: 'مخدوم', screens: 'm-comp, m-wallet', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K15, K16, K17, K19, K24' },
  { id: 'R67', t: 'حفظ الإجابات أول بأول، حد المحاولات، منع التسليم المتأخر والمكرر، وتسليم تلقائي مع القفل', roles: 'مخدوم', screens: 'm-comp', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K10, K12, K18, K25' },
  { id: 'R68', t: 'إخفاء الإجابات النموذجية أثناء المسابقة وإظهارها حسب الإعدادات', roles: 'مخدوم', screens: 'm-comp', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K20, K21' },
  { id: 'R69', t: 'النتايج والتحليل لكل سؤال، نشر النتايج، وإعادة التصحيح بحركات عكسية مسجلة', roles: 'مسؤول المسابقات، أمين', screens: 'c-results', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K22, K23, K31' },
  { id: 'R70', t: 'جدول المسابقات يومي وأسبوعي وشهري، أيام ناقصة، تعارض، نسخ، وتجهيز مسودات بالجملة', roles: 'مسؤول المسابقات', screens: 'c-home, c-cal', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K29, K30' },
  { id: 'R71', t: 'إعدادات المسابقات المجمعة مع قيم موروثة ومعاينة وتحقق', roles: 'أمين عام', screens: 'c-settings', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K8, K33' },
  { id: 'R72', t: 'مسؤولية «مسؤول المسابقات» وصلاحية النشر منفصلة، تتدي لخادم من ملفه', roles: 'أمين', screens: 'a-service, c-*', st: 'awaiting', src: 'المواصفات الشاملة §33–45', test: 'K27' },
  { id: 'R80', t: 'مفتاح «استثناء من شروط حضور الرحلات والتوكن» جوه ملف المخدوم، بسبب ومدة', roles: 'أمين أسرة، أمين عام', screens: 's-member, a-member', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X1, X2, X3' },
  { id: 'R81', t: 'محرك أهلية الحجز: الاستثناء بيتطبق تلقائي على أي حدث من غير ما يتعمل لكل رحلة', roles: 'مخدوم، خادم', screens: 'm-event, BookFlow', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X5, X6, X7, X8' },
  { id: 'R82', t: 'حجز بصفر توكن وكاش كامل، من غير خصم توكن تلقائي', roles: 'مخدوم', screens: 'm-event', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X7, X8, X9' },
  { id: 'R83', t: 'الاستثناء مش بيعدّي الأماكن وآخر موعد والإيقاف واعتماد الدفع والحجز المكرر', roles: 'مخدوم', screens: 'm-event, s-approvals', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X12, X13, X14, X15, X16' },
  { id: 'R84', t: 'صلاحيات الاستثناءات: طلب الخادم واعتماد أمين الأسرة ومنع التعامل بين الأسر', roles: 'خادم، أمين', screens: 'k-exc', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X17, X18, X19, X20' },
  { id: 'R85', t: 'لقطة قرار الأهلية على كل حجز، والإلغاء مش بيغيّر الحجوزات المؤكدة', roles: 'أمين', screens: 'booking', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X21, X22, X23' },
  { id: 'R86', t: 'شاشة إدارة الاستثناءات: الحالات والفلاتر والتمديد والإلغاء والجملة بمعاينة', roles: 'أمين', screens: 'k-exc', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X24, X25, X26' },
  { id: 'R87', t: 'إعدادات الاستثناءات وأولوية الكنيسة على الأسرة وأسباب الاستثناء', roles: 'أمين عام', screens: 'k-exc-set', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X27, X28' },
  { id: 'R88', t: 'تقارير الحجوزات بالاستثناء وخصوصية الأسباب الحساسة', roles: 'أمين', screens: 'a-reports', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X29, X30' },
  { id: 'R89', t: 'التخرّج لآخر سنة مع الحفاظ على الحساب والتوكن (مقترح)', roles: 'أمين', screens: 'a-promote', st: 'awaiting', src: 'ملحق المواصفات §102–113', test: 'X31' },
  { id: 'R90', t: 'كنيسة واحدة بأسر متعددة: مفيش اختيار كنائس ولا تبديل، وهوية الكنيسة قابلة للتعديل', roles: 'أمين عام', screens: 'a-brand, a-org', st: 'awaiting', src: 'ملحق §116–135', test: 'O-ALL' },
  { id: 'R91', t: 'هيكل لكل أسرة: بفصول بأمناء، بفصول من غير أمناء، من غير فصول، وأمين خدام اختياري', roles: 'أمين عام، أمين أسرة', screens: 'k-struct, a-org', st: 'awaiting', src: 'ملحق §116–135', test: 'S1–S4' },
  { id: 'R92', t: 'إعدادات الهيكل الإداري بمعاينة للهيكل وأثر التغيير قبل الحفظ وسجل', roles: 'أمين عام، أمين أسرة', screens: 'k-struct', st: 'awaiting', src: 'ملحق §116–135', test: 'S5, S6, S8' },
  { id: 'R93', t: 'تعديل الهيكل بأمان: إلغاء الفصول بخطة نقل، وإنهاء التعيينات وإعادة توجيه الطلبات من غير مسح', roles: 'أمين أسرة', screens: 'k-struct', st: 'awaiting', src: 'ملحق §116–135', test: 'S8, S9, S10' },
  { id: 'R94', t: 'أمين الفصل: لوحة واعتماد التسجيل وتصحيحات الحضور، من غير صلاحيات مالية', roles: 'أمين فصل', screens: 's-home, k-reg, k-att', st: 'awaiting', src: 'ملحق §116–135', test: 'S7, G1, G11' },
  { id: 'R95', t: 'أمين الخدام: عرض الخدام وطلب تغيير التعيين من غير صلاحيات مالية أو سرية', roles: 'أمين خدام', screens: 'k-coord', st: 'awaiting', src: 'ملحق §116–135', test: 'S4' },
  { id: 'R96', t: 'اعتماد المخدومين الجدد بحالات وخط زمني وتوجيه ديناميكي ومنع الاعتماد المكرر', roles: 'خادم، أمين فصل، أمين أسرة', screens: 'MemberForm, k-reg', st: 'awaiting', src: 'ملحق §116–135', test: 'G1–G7' },
  { id: 'R97', t: 'إلغاء وتصحيح الحضور من الجلسة وملف المخدوم، بسبب إجباري ومعاينة مالية', roles: 'خادم، أمين فصل، أمين أسرة', screens: 's-attend, s-member, k-att', st: 'awaiting', src: 'ملحق §116–135', test: 'A1–A6' },
  { id: 'R98', t: 'عكس الحركة الأصلية بالظبط ومنع العكس المكرر وتسوية لما التوكن تكون اتصرفت، وإعادة حساب السلسلة والأهلية', roles: 'أمين أسرة', screens: 'k-att', st: 'awaiting', src: 'ملحق §116–135', test: 'A3–A9' },
  { id: 'R99', t: 'صلاحيات الحضور المنفصلة وسياسات التصحيح ومسؤوليات مخصصة محمية', roles: 'أمين عام', screens: 'k-struct, k-roles, a-perms', st: 'awaiting', src: 'ملحق §116–135', test: 'A10–A12, C1, C2' },
  { id: 'R90', t: 'إرسال واتساب أوتوماتيك (WhatsApp Business API)', roles: '—', screens: '—', st: 'deferred', src: 'مرحلة التطوير', test: '—' },
  { id: 'R91', t: 'سيرفر وقاعدة بيانات ودخول آمن وتحقق صلاحيات على السيرفر ومزامنة بين المستخدمين', roles: '—', screens: '—', st: 'deferred', src: 'مرحلة التطوير', test: '—' },
  { id: 'R92', t: 'تخزين صور خاص وآمن', roles: '—', screens: '—', st: 'deferred', src: 'مرحلة التطوير', test: '—' },
  { id: 'R93', t: 'ربط دفع حقيقي', roles: '—', screens: '—', st: 'deferred', src: 'مرحلة التطوير', test: '—' },
]
/** proposals awaiting a product decision — kept apart from confirmed requirements */
const PROPOSALS: { id: string; t: string; st: string; note: string }[] = [
  { id: 'P1', t: 'ترحيل الفصول السنوي (فردي، فصل كامل، خطة السنة، مجدول)', st: 'اتنفذ في النموذج — مستني قرار', note: 'مقترح تشغيلي، اتختبر في A26 وA27. محتاج قرار: مين يعتمد الترحيل بين الأسر، وإيه اللي يحصل لآخر سنة (تخرّج).' },
  { id: 'P2', t: 'خطة قراءة الكتاب المقدس الأسبوعية بأسئلة متعددة بدل سؤال يومي', st: 'فكرة', note: 'المستند بيقول «مارثون» هيتحدد بعدين.' },
  { id: 'P3', t: 'لوحة مشاركة روحية للأسرة (خلوات، خدمة اجتماعية، صلوات جماعية) من غير ترتيب', st: 'فكرة', note: 'تطوير للتفاعل الروحي، محتاج تحديد البنود والتوكن لكل بند.' },
]
/** gap analysis against the original product scope */
const COVERAGE: { sec: string; t: string; st: 'tested' | 'awaiting' | 'partial' | 'missing' | 'proposal' | 'deferred'; note: string }[] = [
  { sec: '01–06', t: 'الدور والمرحلة والمنتج والهوية والتصميم الذكي', st: 'tested', note: 'التصميم الأولاني مستمر، والهوية المعتمدة محفوظة' },
  { sec: '07–10', t: 'الهيكل: كنيسة ← أمين عام ← أسرة ← فصل، والأدوار ومين يمنح الصلاحيات', st: 'tested', note: 'A1–A27' },
  { sec: '11–12', t: 'محرك الصلاحيات وشاشة الأدوار والصلاحيات', st: 'awaiting', note: 'الأدوار والمسؤوليات + صلاحيات فردية (موروثة/سماح/منع) بانتهاء ونطاق. P1–P18' },
  { sec: '13–14', t: 'CRUD كامل وسياسة المسح والأرشفة', st: 'partial', note: 'معظم الوحدات فيها إضافة وتعديل وأرشفة. مراجعة شاملة لكل كيان لسه' },
  { sec: '15–17', t: 'لوحة الأمين العام وأمين الأسرة والخادم', st: 'tested', note: 'فيه لوحات بإجراءات سريعة' },
  { sec: '18', t: 'الخادم بيضيف مخدوم مباشرة', st: 'tested', note: 'A9–A12' },
  { sec: '19', t: 'ملف المخدوم الموحّد', st: 'partial', note: 'اتضاف العنوان والخريطة والافتقاد. تبويب خطط القراءة والمسابقات جوه ملف الخادم ناقص' },
  { sec: '20–21', t: 'التعيينات والنقل وترحيل الفصول والتخرّج', st: 'awaiting', note: 'A15–A27 وX27' },
  { sec: '22–23', t: 'الحسابات والدعوات وواتساب يدوي', st: 'tested', note: 'الإرسال الحقيقي مؤجل للإنتاج' },
  { sec: '24–26', t: 'تطبيق المخدوم والحضور والـ QR', st: 'tested', note: 'جلسات لأسر وفصول مؤهلة وفتح وقفل جماعي. S1–S5' },
  { sec: '27–29', t: 'قواعد التوكن الأصلية والمحرك والمحفظة', st: 'awaiting', note: 'قواعد بإصدارات وتواريخ وحدود ومحاكي، ورقم الإصدار على كل معاملة. T1–T13' },
  { sec: '30', t: 'شيل التصنيف والترتيب', st: 'tested', note: 'A28' },
  { sec: '31', t: 'الافتقاد', st: 'tested', note: 'الحدود قابلة للتعديل' },
  { sec: '32', t: 'خطط قراءة الكتاب المقدس', st: 'awaiting', note: 'يومية/أسبوعية/شهرية، أسئلة اختيارية بإجابة نموذجية، تذكير، تقدم، سقف الكتاب المقدس. C1–C11' },
  { sec: '33–45', t: 'المسابقة اليومية وبنك الأسئلة والاستيراد والتصحيح', st: 'tested', note: 'K1–K33 + إعدادات لكل أسرة (F1–F4)' },
  { sec: '46–83', t: 'باقي المواصفات الشاملة (إشعارات، تقارير، خصوصية، إمكانية وصول، اختبارات)', st: 'partial', note: 'مغطاة جزئيًا. محتاجة مراجعة بند ببند' },
  { sec: '84–86', t: 'استمرارية المشروع وFlutter المستقبلي وتجربة الموبايل الأصلية', st: 'awaiting', note: 'RTL وفاتح/داكن وشيتات وسحب للتحديث وتخطيط تابلت وأذونات الكاميرا والمعرض والموقع والإشعارات (0.14 UX1–UX4). Flutter نفسه للإنتاج' },
  { sec: '87–88', t: 'تحديثات Shorebird وإدارة إصدارات التطبيق', st: 'awaiting', note: 'كل حالات التحديث كمحاكاة (منها من غير نت، محتاج إعادة تشغيل، اتطبق) و4 أنواع إصدار منها إعدادات السيرفر (RL1–RL4). النشر الحقيقي للإنتاج' },
  { sec: '89–91', t: 'العناوين والخرائط والزيارات الرعوية', st: 'awaiting', note: 'دولة ورمز بريدي وقوائم محافظات وأحياء قابلة للتعديل، مواقع الكنيسة والأسر والأحداث، تحديد زيارة ونتيجتها وسجل فتح الموقع (AD/LC/VS). خرايط جوجل الحقيقية للإنتاج' },
  { sec: '92–95', t: 'مركز البيانات والاستيراد بالجملة والتسكين وتجهيز الحسابات', st: 'awaiting', note: 'مخدومين وخدام وأسر وفصول وتكليفات، تصحيح قبل الاستيراد، أنماط أسماء المستخدمين بمعاينة (IM/UN). قاعدة البيانات الحقيقية للإنتاج' },
  { sec: '96–98', t: 'دعوات الواتساب ومركز الإرسال والتصدير', st: 'awaiting', note: 'مستلم مخدوم/ولي أمر/خادم/أمين، فلاتر الموافقة والرقم الصالح، معاينة وتأكيد وتقدم إرسال (WA). WhatsApp Business API للإنتاج' },
  { sec: '99', t: 'إشعارات Firebase', st: 'awaiting', note: 'إذن وأجهزة وتفضيلات وشاشة القفل وروابط بتتأكد من الصلاحية. Firebase/APNs للإنتاج' },
  { sec: '100', t: 'مركز إعدادات التشغيل والبيانات', st: 'awaiting', note: '10 أقسام بوصف وقيمة افتراضية وحفظ وإلغاء وتحقق ومعاينة ورجوع للافتراضي وسجل (ST1–ST10)' },
  { sec: '101', t: 'سيناريوهات مراجعة التصميم الـ30', st: 'awaiting', note: 'كلها في مركز السيناريوهات تحت «مراجعة التصميم §101» (SC1)' },
  { sec: '102–112', t: 'استثناءات المخدوم وأهلية الحجز والتقارير', st: 'tested', note: 'X1–X30' },
  { sec: '113', t: 'قرارات المراجعة: المسابقات والترتيب والترحيل والتخرّج', st: 'awaiting', note: 'مطبّقة ومستنية اعتماد' },
  { sec: '114–115', t: 'سيناريو العرض واختبارات القبول وتقرير التغطية', st: 'tested', note: 'سيناريو X1 في مركز العرض' },
  { sec: '116–117', t: 'كنيسة واحدة بأسر متعددة (مش منصة لأكتر من كنيسة)', st: 'tested', note: 'مفيش اختيار ولا تبديل كنائس. الهوية قابلة للتعديل من «هوية الكنيسة»' },
  { sec: '118–121', t: 'هيكل ديناميكي لكل أسرة وإعداداته وتعديله بأمان', st: 'tested', note: 'S1–S10. الأسرة من غير فصول بتستخدم وحدة على مستوى الأسرة جوه النموذج' },
  { sec: '122', t: 'الأدوار الأساسية والاختيارية والمسؤوليات المخصصة', st: 'awaiting', note: 'الأدوار المخصصة اتعملت كحزم صلاحيات مش كأدوار حساب جديدة' },
  { sec: '123–124', t: 'تجربة أمين عام الخدمة وأمين الأسرة', st: 'tested', note: 'إدارة كاملة من غير ما تدخل بحساب أمين أسرة' },
  { sec: '125–126', t: 'أمين الفصل وأمين الخدام', st: 'awaiting', note: 'صلاحيات أمين الخدام مستنية مراجعة صاحب المنتج' },
  { sec: '127–128', t: 'تجربة الخادم والمخدوم', st: 'tested', note: 'محفوظة مع الإضافات الجديدة' },
  { sec: '129–130', t: 'تسجيل المخدومين باعتماد وتوجيه ديناميكي', st: 'tested', note: 'G1–G7. الموقع على الخريطة مؤجل (§87–89)' },
  { sec: '131–133', t: 'إلغاء وتصحيح الحضور وسلامة التوكن والصلاحيات', st: 'tested', note: 'A1–A12' },
  { sec: '134–135', t: 'التحقق والمصفوفات ومركز العرض والنشر', st: 'tested', note: 'سيناريوهات O1–O3 ومصفوفة المتطلبات' },
  { sec: '136–139', t: 'مركز الصلاحيات الفردية والأدوار والقوالب والحزم', st: 'awaiting', note: 'موروثة/سماح/منع، انتهاء، نطاق، شرح المصدر، أولوية المنع، حماية التصعيد وآخر أمين عام. P1–P18' },
  { sec: '140–141', t: 'إعدادات التسجيل والحضور الافتراضية وجلسات الحضور', st: 'awaiting', note: 'الاعتماد افتراضي، 48 ساعة والجلسة مفتوحة، جلسات بأسر وفصول. G1, S1–S5' },
  { sec: '142–143', t: 'التسوية والتنازل النهائي والتوكن الاختياري للمستثنى', st: 'awaiting', note: 'التنازل لأمين عام أو تفويض مالي صريح (R1–R3)؛ 0/100/200 + كاش من غير خصم تلقائي (V1–V2)' },
  { sec: '144–145', t: 'محرك قواعد اكتساب التوكن بإصدارات', st: 'awaiting', note: 'T1–T13. سقف سنوي 4000، من غير انتهاء، 1 توكن = 1 جنيه، من غير تحويل' },
  { sec: '146–151', t: 'مركز المسابقات وTOKEN Live', st: 'awaiting', note: 'معالج 6 خطوات، حالات، غرفة انتظار، وقت متزامن، تحكم المضيف، تصحيح بالأسرع، احتفال وتشجيع، إعادة تصحيح. L1–L41' },
  { sec: '152', t: 'خطط القراءة والمتابعة الرعوية', st: 'awaiting', note: 'C1–C13' },
  { sec: '153–156', t: 'العناوين والبيانات والدعوات والتصدير والإشعارات والتحديثات', st: 'awaiting', note: 'D1–D40 — كلها محاكاة محلية ببيانات خيالية' },
  { sec: '157–160', t: 'المراجعة المالية والشاشات والفجوات والاختبارات والتقرير', st: 'partial', note: 'docs/ في المستودع. مفيش اعتماد نهائي من غير صاحب المنتج' },
]
const COV_AR = { tested: 'اتنفذ واتختبر', awaiting: 'اتنفذ ومستني مراجعة', partial: 'جزئي', missing: 'ناقص', proposal: 'سياسة مقترحة', deferred: 'مؤجل للإنتاج' } as const
const COV_TONE = { tested: 'ok', awaiting: 'info', partial: 'warn', missing: 'err', proposal: 'gold', deferred: 'mute' } as const
const GAPS: { m: string; st: 'كامل في النموذج' | 'جزئي' | 'للإنتاج'; note: string }[] = [
  { m: 'المسابقة اليومية وبنك الأسئلة', st: 'كامل في النموذج', note: 'الجدولة الحقيقية على السيرفر وتحليل Word وPDF وExcel للإنتاج. النص وCSV بيتحللوا فعلًا.' },
  { m: 'الأدوار والصلاحيات لكل مستخدم', st: 'جزئي', note: 'صلاحيات الأدوار ومسؤوليات المسابقات موجودين. السماح والمنع لكل فرد وسجل تغييرات الصلاحيات لسه.' },
  { m: 'قواعد اكتساب التوكن كشاشة قواعد', st: 'جزئي', note: 'القيم والسقوف قابلة للتعديل. إنشاء قاعدة جديدة بإصدارات وأسر مؤهلة لسه.' },
  { m: 'خطط قراءة الكتاب المقدس', st: 'جزئي', note: 'فيه قراءات ومحتوى. خطط يومية وأسبوعية بإكمال لسه.' },
  { m: 'إنشاء جلسات الحضور وتصحيحها', st: 'جزئي', note: 'المسح والحضور اليدوي والعكس موجودين. شاشة إنشاء جلسة بأسر مؤهلة وتصحيح بسبب لسه.' },
  { m: 'الدخول', st: 'جزئي', note: 'محاكاة باسم مستخدم وكلمة سر وتغيير إجباري. مفيش OTP ولا تشفير ولا استرجاع حقيقي.' },
  { m: 'إدارة المخدومين والخدام والأسر', st: 'كامل في النموذج', note: 'إنشاء وتعديل وإيقاف وأرشفة ونقل وتعيين بنطاق.' },
  { m: 'الحضور والمسح والوضع بدون نت', st: 'جزئي', note: 'مفيش كاميرا؛ المسح والمزامنة محاكاة.' },
  { m: 'قواعد التوكن والمحفظة', st: 'كامل في النموذج', note: 'دفتر ما بيتعدّلش، حركات عكسية، حجز وفك.' },
  { m: 'طلبات السحب', st: 'كامل في النموذج', note: 'الصرف الفعلي برا التطبيق.' },
  { m: 'الرحلات والحجز والانتظار والاسترداد', st: 'كامل في النموذج', note: 'الاسترداد الكاش بيتسجل مستحق بس.' },
  { m: 'الكاش وInstaPay والاعتماد', st: 'جزئي', note: 'الإثبات صورة محلية؛ مفيش تحقق بنكي.' },
  { m: 'الافتقاد', st: 'كامل في النموذج', note: 'سرية حسب الفصل ومشاركة اختيارية عند النقل.' },
  { m: 'المشاركة في الكتاب المقدس', st: 'جزئي', note: 'سؤال يومي وقراءة أسبوعية؛ «المارثون» لسه مش متحدد (P2).' },
  { m: 'المسابقات', st: 'جزئي', note: 'إعلان بصورة + بند تقييمي؛ مفيش نظام مسابقات بنتايج.' },
  { m: 'الإشعارات', st: 'جزئي', note: 'داخل التطبيق بصوت؛ مفيش Push حقيقي.' },
  { m: 'التقارير', st: 'جزئي', note: 'مجمّعة ونسخ CSV؛ مفيش تصدير ملفات أو جدولة.' },
  { m: 'الميزانية', st: 'كامل في النموذج', note: 'توقع خطي بسيط.' },
  { m: 'الإعدادات', st: 'كامل في النموذج', note: 'عامة + تخصيص أسرة لبنود محددة.' },
  { m: 'سجل التدقيق', st: 'كامل في النموذج', note: 'محلي، مش محمي من التعديل.' },
  { m: 'إدارة الصور', st: 'جزئي', note: 'على المتصفح بس؛ التخزين الآمن للإنتاج.' },
  { m: 'الأصوات', st: 'كامل في النموذج', note: 'متولدة؛ الاهتزاز حسب الجهاز.' },
  { m: 'حالات التحميل والتغذية الراجعة', st: 'كامل في النموذج', note: 'تأخيرات قصيرة بتحاكي السيرفر.' },
  { m: 'الإنجليزي', st: 'للإنتاج', note: 'المستند: عربي أولًا.' },
  { m: 'المزامنة بين المستخدمين والأجهزة', st: 'للإنتاج', note: 'النموذج على متصفح واحد.' },
]

function Docs() {
  const { s } = useStore()
  const [tab, setTab] = useState<'reqs' | 'cov' | 'gaps' | 'matrix' | 'screens' | 'notes'>('reqs')
  const roles: Role[] = ['member', 'servant', 'score', 'admin']
  const PERMS = currentPerms()
  const all = Array.from(new Set(Object.values(PERMS).flat())) as Perm[]
  void s
  return (
    <>
      <TopBar title="عن النموذج" back />
      <div className="scroll-area">
        <div className="demo-note">نموذج تفاعلي للعرض واختبار الاستخدام — نسخة {APP_VERSION} ({APP_BUILD}). الوظايف هنا محاكاة ومش جاهزة للإنتاج، والدخول تجريبي.</div>
        <div style={{ marginTop: 12 }}><Seg label="القسم" value={tab} onChange={setTab} items={[{ id: 'reqs', label: 'المتطلبات' }, { id: 'cov', label: 'التغطية 1–115' }, { id: 'gaps', label: 'الفجوات' }, { id: 'matrix', label: 'الصلاحيات' }, { id: 'screens', label: 'الشاشات' }, { id: 'notes', label: 'الافتراضات' }]} /></div>
        {tab === 'cov' && <Section title="تغطية المواصفات الشاملة 1–160"><div className="chips" style={{ flexWrap: 'wrap', marginBottom: 8 }}>{(Object.keys(COV_AR) as (keyof typeof COV_AR)[]).map((k) => <Badge key={k} tone={COV_TONE[k]}>{COV_AR[k]}: {COVERAGE.filter((c) => c.st === k).length}</Badge>)}</div><div className="list">{COVERAGE.map((c) => <div key={c.sec} className="li" style={{ alignItems: 'flex-start' }}><span className="num tiny mute" style={{ minWidth: 52 }}>§{c.sec}</span><div className="grow"><div className="t small">{c.t}</div><div className="s">{c.note}</div></div><Badge tone={COV_TONE[c.st]}>{COV_AR[c.st]}</Badge></div>)}</div><p className="tiny mute" style={{ marginTop: 6 }}>محدش من المتطلبات دي اتعتمد. كلها مستنية اعتماد صاحب المنتج.</p></Section>}
        {tab === 'gaps' && <Section title="تحليل الفجوات مقابل المتطلبات الأصلية"><div className="list">{GAPS.map((g) => <div key={g.m} className="li" style={{ alignItems: 'flex-start' }}><div className="grow"><div className="t small">{g.m}</div><div className="s">{g.note}</div></div><Badge tone={g.st === 'كامل في النموذج' ? 'ok' : g.st === 'جزئي' ? 'warn' : 'mute'}>{g.st}</Badge></div>)}</div><p className="tiny mute" style={{ marginTop: 6 }}>«كامل في النموذج» يعني الشاشات والمنطق شغالين ومتختبرين في المحاكاة، مش جاهزين للإنتاج.</p></Section>}
        {tab === 'reqs' && <Section title="مصفوفة تتبّع المتطلبات" action={<span className="tiny mute">{REQS.filter((r) => r.st === 'awaiting').length} مستنية اعتمادك</span>}>
          <div className="row wrap" style={{ gap: 6, marginBottom: 10 }}>{(Object.keys(REQ_LABEL) as ReqStatus[]).map((k) => <Badge key={k} tone={REQ_TONE[k]}>{REQ_LABEL[k]} ({REQS.filter((r) => r.st === k).length})</Badge>)}</div>
          <div className="list">{REQS.map((r) => <div key={r.id} className="li" style={{ alignItems: 'flex-start' }}><span className="num tiny mute" style={{ width: 32, paddingTop: 2 }}>{r.id}</span><div className="grow"><div className="t small">{r.t}</div><div className="s">{r.roles} — <span className="ltr" style={{ unicodeBidi: 'isolate' }}>{r.screens}</span></div><div className="tiny mute">المصدر: {r.src} — الاختبار: {r.test}{r.lim ? ` — حدود: ${r.lim}` : ''}</div></div><Badge tone={REQ_TONE[r.st]}>{REQ_LABEL[r.st]}</Badge></div>)}</div>
          <p className="tiny mute" style={{ marginTop: 8 }}>«مستني اعتماد المالك» يعني اتنفذ واتختبر فعلًا. مفيش حاجة معتمدة غير بتأكيد صريح من المالك. التصميم مش نهائي.</p>
        </Section>}
        {tab === 'reqs' && <Section title="مقترحات منفصلة (مش متطلبات مؤكدة)"><div className="list">{PROPOSALS.map((p) => <div key={p.id} className="li" style={{ alignItems: 'flex-start' }}><span className="num tiny mute" style={{ width: 28, paddingTop: 2 }}>{p.id}</span><div className="grow"><div className="t small">{p.t}</div><div className="s">{p.note}</div></div><Badge tone="info">{p.st}</Badge></div>)}</div></Section>}
        {tab === 'matrix' && <div className="card xscroll" style={{ marginTop: 12, padding: 8 }}>
          <table className="tbl"><thead><tr><th>الصلاحية</th>{roles.map((r) => <th key={r} className="c">{ROLE_LABEL[r]}</th>)}</tr></thead>
            <tbody>{all.map((p) => <tr key={p}><td className="small">{PERM_LABEL[p]}</td>{roles.map((r) => <td key={r} className="c">{PERMS[r].includes(p) ? <CircleCheck size={17} className="okc" aria-label="مسموح" /> : <CircleMinus size={17} style={{ color: 'var(--line)' }} aria-label="مش مسموح" />}</td>)}</tr>)}</tbody></table>
          <p className="tiny mute" style={{ padding: 6 }}>خادم الفصل بيشوف فصله بس. خادم التقييم بيبحث في كل الفصول بالاسم والفصل بس، من غير أرصدة. الترتيب ما بيظهرش للمخدومين.</p>
        </div>}
        {tab === 'screens' && roles.map((r) => <Section key={r} title={ROLE_LABEL[r]}><div className="list">{ROUTES.filter((x) => x.role === r && !x.id.startsWith('x-')).map((x) => <Row key={x.id} title={x.title} sub={x.desc} end={<span className="tiny mute ltr">#{x.id}</span>} />)}</div></Section>)}
        {tab === 'screens' && <Section title="مشتركة"><div className="list">{ROUTES.filter((x) => x.id.startsWith('x-')).map((x) => <Row key={x.id} title={x.title} sub={x.desc} />)}<Row title="بيانات الدخول" sub="بعد إنشاء أي حساب أو إعادة تعيين كلمة السر: نسخ وإرسال على واتساب" /><Row title="تغيير كلمة السر" sub="إجباري أول دخول بكلمة سر مؤقتة" /><Row title="البداية والتعريف والدخول" sub="شاشة البداية، 3 شاشات تعريف، الدخول باسم المستخدم وكلمة السر" /></div></Section>}
        {tab === 'notes' && <Section title="متطلبات تخزين الصور في الإنتاج"><ol className="small" style={{ margin: 0, paddingInlineStart: 20, lineHeight: 1.9 }}>{IMAGE_STORAGE.map((a) => <li key={a}>{a}</li>)}</ol></Section>}
        {tab === 'notes' && <Section title="افتراضات وحدود النموذج"><ol className="small" style={{ margin: 0, paddingInlineStart: 20, lineHeight: 1.9 }}>{ASSUMPTIONS.map((a) => <li key={a}>{a}</li>)}</ol></Section>}
      </div>
    </>
  )
}

export const SharedScreens = { 'x-notices': () => <Notices />, 'x-docs': () => <Docs /> }

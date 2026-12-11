import type { Role } from '../types'

export type Perm =
  | 'own.wallet' | 'own.qr' | 'own.progress' | 'events.view' | 'events.book' | 'withdraw.request'
  | 'attendance.scan' | 'attendance.manual' | 'sessions.manage' | 'members.class' | 'members.all' | 'members.search'
  | 'follow.class' | 'follow.escalated' | 'care.class' | 'care.all' | 'bookings.class' | 'bookings.all' | 'cash.record'
  | 'award.evaluation' | 'award.history'
  | 'withdraw.approve' | 'rules.configure' | 'events.manage' | 'budget.manage' | 'reports.view' | 'audit.view' | 'ledger.reverse' | 'users.manage'
  | 'accounts.class' | 'approvals.class' | 'bookings.onbehalf' | 'perms.manage'
  | 'branding.manage' | 'content.manage' | 'photos.members' | 'org.manage' | 'org.global' | 'transfer.manage' | 'promotion.manage'
  | 'members.exceptions.view' | 'members.exceptions.request' | 'members.exceptions.create' | 'members.exceptions.edit' | 'members.exceptions.revoke' | 'members.exceptions.approve' | 'members.exceptions.manage_reasons' | 'members.exceptions.view_audit' | 'members.exceptions.bulk_manage'
  | 'attendance.view' | 'attendance.correct' | 'attendance.cancel' | 'attendance.correct.request' | 'attendance.correct.approve' | 'attendance.correct.audit' | 'members.register.approve' | 'struct.manage' | 'servants.coordinate'
  | 'reconcile.waive' | 'rules.family' | 'plans.manage' | 'follow.review' | 'members.address' | 'data.import' | 'accounts.bulk.provision' | 'accounts.bulk.invite'
  | 'accounts.view' | 'accounts.create' | 'accounts.invite.create' | 'accounts.invite.resend' | 'accounts.invite.revoke' | 'accounts.invite.share' | 'accounts.password.reset.request' | 'accounts.password.reset.issue' | 'accounts.password.reset.revoke' | 'accounts.suspend' | 'accounts.reactivate' | 'accounts.devices.view' | 'accounts.sessions.revoke' | 'accounts.audit.view' | 'accounts.recovery.privileged' | 'accounts.delete.review' | 'export.data' | 'export.sensitive' | 'releases.manage'
  | 'org.church.manage' | 'features.manage' | 'super.sensitive'
  | 'comp.take' | 'comp.view' | 'comp.manage' | 'comp.import' | 'comp.publish' | 'comp.results' | 'comp.regrade' | 'comp.settings'
  | 'comp.review' | 'comp.approve' | 'comp.host' | 'comp.start' | 'comp.pause' | 'comp.resume' | 'comp.skip' | 'comp.cancel' | 'comp.results.publish' | 'comp.rewards' | 'comp.export' | 'comp.results.own' | 'comp.results.aggregate' | 'comp.winners.publish'

export const ROLE_LABEL: Record<Role, string> = { member: 'المخدوم', servant: 'خادم الفصل', score: 'خادم التقييم', admin: 'أمين الخدمة', super: 'مدير النظام' }

/** 0.15 Super Admin template: structure, accounts, assignments, permissions, features and technical administration.
 *  Pastoral, personal-address, attendance, booking and financial permissions are deliberately NOT included (D67). */
export const SUPER_PERMS: Perm[] = ['org.church.manage', 'features.manage', 'org.manage', 'org.global', 'transfer.manage', 'promotion.manage', 'struct.manage', 'users.manage', 'perms.manage',
  'accounts.view', 'accounts.create', 'accounts.invite.create', 'accounts.invite.resend', 'accounts.invite.revoke', 'accounts.invite.share', 'accounts.password.reset.issue', 'accounts.password.reset.revoke',
  'accounts.suspend', 'accounts.reactivate', 'accounts.devices.view', 'accounts.sessions.revoke', 'accounts.audit.view', 'accounts.bulk.provision', 'accounts.bulk.invite', 'accounts.recovery.privileged',
  'audit.view', 'rules.configure', 'branding.manage', 'releases.manage', 'data.import', 'export.data', 'comp.settings', 'members.search']
export const PERMS: Record<Role, Perm[]> = {
  super: SUPER_PERMS,
  member: ['own.wallet', 'own.qr', 'own.progress', 'events.view', 'events.book', 'withdraw.request', 'comp.take', 'comp.results.own'],
  servant: ['attendance.view', 'attendance.correct', 'attendance.cancel', 'attendance.correct.request', 'members.exceptions.view', 'members.exceptions.request', 'comp.view', 'attendance.scan', 'attendance.manual', 'sessions.manage', 'members.class', 'follow.class', 'care.class', 'bookings.class', 'cash.record', 'events.view', 'accounts.class', 'approvals.class', 'bookings.onbehalf', 'photos.members', 'plans.manage', 'members.address', 'accounts.bulk.invite', 'accounts.view', 'accounts.invite.share', 'accounts.password.reset.request'],
  score: ['award.evaluation', 'award.history', 'members.search', 'events.view', 'comp.view', 'comp.manage', 'comp.import', 'comp.results'],
  admin: ['members.all', 'members.class', 'members.search', 'follow.class', 'follow.escalated', 'care.all', 'care.class', 'bookings.all', 'bookings.class', 'cash.record', 'attendance.scan', 'attendance.manual', 'sessions.manage',
    'withdraw.approve', 'rules.configure', 'events.manage', 'events.view', 'budget.manage', 'reports.view', 'audit.view', 'ledger.reverse', 'users.manage', 'award.history', 'accounts.class', 'approvals.class', 'bookings.onbehalf', 'perms.manage', 'branding.manage', 'content.manage', 'photos.members', 'org.manage', 'org.global', 'transfer.manage', 'promotion.manage', 'comp.view', 'comp.manage', 'comp.import', 'comp.publish', 'comp.results', 'comp.regrade', 'comp.settings', 'comp.review', 'comp.approve', 'comp.host', 'comp.start', 'comp.pause', 'comp.resume', 'comp.skip', 'comp.cancel', 'comp.results.publish', 'comp.rewards', 'comp.export', 'comp.results.aggregate', 'comp.winners.publish', 'members.exceptions.view', 'members.exceptions.request', 'members.exceptions.create', 'members.exceptions.edit', 'members.exceptions.revoke', 'members.exceptions.approve', 'members.exceptions.manage_reasons', 'members.exceptions.view_audit', 'members.exceptions.bulk_manage', 'attendance.view', 'attendance.correct', 'attendance.cancel', 'attendance.correct.request', 'attendance.correct.approve', 'attendance.correct.audit', 'members.register.approve', 'struct.manage', 'servants.coordinate', 'rules.family', 'plans.manage', 'follow.review', 'members.address', 'data.import', 'accounts.bulk.provision', 'accounts.bulk.invite', 'export.data', 'export.sensitive', 'accounts.view', 'accounts.create', 'accounts.invite.create', 'accounts.invite.resend', 'accounts.invite.revoke', 'accounts.invite.share', 'accounts.password.reset.request', 'accounts.password.reset.issue', 'accounts.password.reset.revoke', 'accounts.suspend', 'accounts.reactivate', 'accounts.devices.view', 'accounts.sessions.revoke', 'accounts.audit.view', 'accounts.delete.review'],
}
/** permissions that can't be removed, so no role locks itself out */
export const LOCKED: Record<Role, Perm[]> = { super: ['org.church.manage', 'features.manage', 'org.global', 'users.manage', 'perms.manage'], member: ['own.wallet'], servant: ['members.class'], score: ['award.evaluation'], admin: ['users.manage', 'perms.manage', 'rules.configure', 'budget.manage', 'members.all', 'events.manage', 'org.global', 'org.manage'] }
let CURRENT: Record<Role, Perm[]> = PERMS
export function setPerms(map: Record<Role, string[]> | undefined) { CURRENT = map ? (map as Record<Role, Perm[]>) : PERMS }
/** extra permissions of the signed-in user from assigned responsibilities (e.g. مسؤول المسابقات) */
let EXTRA: Perm[] = []
export const RESP_PERMS: Record<string, Perm[]> = { class_admin: ['accounts.view', 'accounts.invite.create', 'accounts.invite.resend', 'accounts.invite.share', 'accounts.password.reset.issue', 'accounts.devices.view', 'follow.review', 'members.register.approve', 'attendance.correct.approve', 'attendance.correct.audit', 'attendance.correct', 'attendance.cancel'], coordinator: ['servants.coordinate', 'accounts.view', 'accounts.password.reset.request'], exceptions: ['members.exceptions.create', 'members.exceptions.edit', 'members.exceptions.revoke'], competitions: ['comp.view', 'comp.manage', 'comp.import', 'comp.results'], comp_publish: ['comp.publish', 'comp.approve', 'comp.review'], comp_host: ['comp.view', 'comp.host', 'comp.start', 'comp.pause', 'comp.resume', 'comp.skip', 'comp.cancel'], comp_results: ['comp.view', 'comp.results', 'comp.results.aggregate', 'comp.results.publish', 'comp.winners.publish', 'comp.export'], comp_regrade: ['comp.view', 'comp.results', 'comp.regrade'] }
export const RESP_LABEL: Record<string, string> = { class_admin: 'أمين فصل (من الهيكل)', coordinator: 'أمين خدام (من الهيكل)', exceptions: 'إدارة استثناءات أولاده مباشرة', competitions: 'مسؤول المسابقات (تحضير واستيراد ونتايج)', comp_publish: 'جدولة المسابقات واعتمادها', comp_host: 'تقديم المسابقة المباشرة (بدء وإيقاف وتخطي وإلغاء)', comp_results: 'نشر نتايج المسابقات وتصديرها', comp_regrade: 'إعادة تصحيح المسابقات' }
/** custom responsibilities (permission bundles) created by the General Admin */
let CUSTOM: Record<string, Perm[]> = {}
/** never grantable through a custom bundle: church-wide administration and money */
export const isProtected = (p: string) => (LOCKED.admin as string[]).includes(p) || /withdraw|budget|ledger|finance|payment|refund|cash|waive|releases|sensitive|privileged|perms\.|rules\.|org\.|struct\.|features\.|super\./.test(p)
export function setCustom(defs: { id: string; perms: string[]; active: boolean }[] | undefined) { CUSTOM = Object.fromEntries((defs ?? []).filter((d) => d.active).map((d) => [d.id, d.perms.filter((p) => !isProtected(p)) as Perm[]])) }
export const respPerms = (r: string): Perm[] => RESP_PERMS[r] ?? CUSTOM[r] ?? []
export function setExtra(resp: string[] | undefined) { EXTRA = (resp ?? []).flatMap(respPerms) }
/** individual overrides of the signed-in staff member: explicit deny wins over every allow */
let ALLOW: Perm[] = []; let DENY: Perm[] = []
export function activeOverrides(list: { perm: string; mode: 'allow' | 'deny'; until?: string }[] | undefined, today: string) { return (list ?? []).filter((o) => !o.until || o.until >= today.slice(0, 10)) }
export function setOverrides(list: { perm: string; mode: 'allow' | 'deny'; until?: string }[] | undefined, today: string) { const a = activeOverrides(list, today); ALLOW = a.filter((o) => o.mode === 'allow').map((o) => o.perm as Perm); DENY = a.filter((o) => o.mode === 'deny').map((o) => o.perm as Perm) }
/** the signed-in user's checks go through the central resolver (engine/authz.ts), installed by the store on every render */
let IMPL: ((role: Role, p: Perm) => boolean) | null = null
export function setCanImpl(f: typeof IMPL) { IMPL = f }
export const can = (role: Role, p: Perm) => IMPL ? IMPL(role, p) : !(role !== 'member' && DENY.includes(p)) && (CURRENT[role].includes(p) || (role !== 'member' && (EXTRA.includes(p) || ALLOW.includes(p))))
export const currentPerms = () => CURRENT

export const PERM_LABEL: Record<Perm, string> = {
  'org.church.manage': 'إنشاء وإدارة الكنائس والخدمات (مدير النظام)', 'features.manage': 'إدارة مميزات الكنائس والخدمات', 'super.sensitive': 'وصول مؤقت لبيانات رعوية وشخصية ومالية (بتسجيل)',
  'own.wallet': 'محفظته الشخصية', 'own.qr': 'الكود الشخصي', 'own.progress': 'حضوره وتقدمه', 'events.view': 'عرض الأحداث', 'events.book': 'الحجز في الأحداث', 'withdraw.request': 'طلب سحب كاش',
  'attendance.scan': 'تسجيل الحضور بالـ QR', 'attendance.manual': 'تسجيل حضور يدوي بسبب', 'sessions.manage': 'إدارة جلسات الحضور', 'members.class': 'مخدومين فصله', 'members.all': 'كل المخدومين', 'members.search': 'البحث في كل الفصول',
  'follow.class': 'افتقاد فصله', 'follow.escalated': 'حالات الغياب الطويل المصعّدة', 'care.class': 'متابعة خدمة فصوله', 'care.all': 'متابعة الخدمة على مستوى الأسرة والكنيسة', 'bookings.class': 'حجوزات فصله', 'bookings.all': 'كل الحجوزات', 'cash.record': 'تسجيل استلام الكاش',
  'award.evaluation': 'منح البنود التقييمية', 'award.history': 'سجل المنح',
  'accounts.class': 'إنشاء حسابات مخدومين لفصله', 'approvals.class': 'اعتماد الحجوزات والدفعات', 'bookings.onbehalf': 'الحجز نيابة عن مخدوم', 'perms.manage': 'تعديل الصلاحيات', 'org.manage': 'إدارة فصول وخدام الأسرة', 'org.global': 'إدارة الأسر كلها (أمين عام الخدمة)', 'transfer.manage': 'التعيينات والنقل', 'promotion.manage': 'ترحيل الفصول', 'branding.manage': 'هوية الكنيسة والخدمة وصور الفصول', 'content.manage': 'القراءات والمسابقات والإعلانات', 'photos.members': 'صور المخدومين (حسب سياسة الخصوصية)',
  'members.exceptions.view': 'عرض استثناءات المخدومين', 'members.exceptions.request': 'طلب استثناء لمخدوم', 'members.exceptions.create': 'تفعيل استثناء', 'members.exceptions.edit': 'تعديل وتمديد استثناء', 'members.exceptions.revoke': 'إلغاء استثناء', 'members.exceptions.approve': 'اعتماد طلبات الاستثناء', 'members.exceptions.manage_reasons': 'إدارة أسباب الاستثناء', 'members.exceptions.view_audit': 'سجل الاستثناءات والسبب الخاص', 'members.exceptions.bulk_manage': 'استثناءات بالجملة',
  'attendance.view': 'عرض الحضور', 'attendance.correct': 'تصحيح الحضور', 'attendance.cancel': 'إلغاء تسجيل الحضور', 'attendance.correct.request': 'طلب تصحيح الحضور', 'attendance.correct.approve': 'اعتماد تصحيح الحضور', 'attendance.correct.audit': 'مراجعة سجل التصحيحات', 'members.register.approve': 'اعتماد المخدومين الجدد', 'struct.manage': 'إعدادات الهيكل الإداري للأسرة', 'servants.coordinate': 'تنسيق الخدام (أمين الخدام)',
  'reconcile.waive': 'التنازل النهائي عن فرق مالي (صلاحية مالية محمية)', 'rules.family': 'قواعد توكن خاصة بالأسرة', 'plans.manage': 'خطط قراءة الكتاب المقدس', 'follow.review': 'مراجعة الافتقاد الرعوي', 'members.address': 'عناوين المخدومين والخريطة', 'data.import': 'نقل البيانات من قاعدة البيانات الحالية', 'accounts.bulk.provision': 'تجهيز الحسابات بالجملة', 'accounts.bulk.invite': 'إرسال الدعوات بالجملة', 'accounts.view': 'عرض الحسابات وحالتها', 'accounts.create': 'إنشاء حساب', 'accounts.invite.create': 'إنشاء دعوة تفعيل', 'accounts.invite.resend': 'إعادة إرسال الدعوة', 'accounts.invite.revoke': 'إلغاء الدعوة', 'accounts.invite.share': 'نسخ ومشاركة رابط الدعوة', 'accounts.password.reset.request': 'طلب رابط إعادة تعيين كلمة السر', 'accounts.password.reset.issue': 'إصدار رابط إعادة تعيين كلمة السر', 'accounts.password.reset.revoke': 'إلغاء رابط إعادة التعيين', 'accounts.suspend': 'إيقاف حساب', 'accounts.reactivate': 'إعادة تفعيل حساب موقوف', 'accounts.devices.view': 'عرض أجهزة الحساب', 'accounts.sessions.revoke': 'إنهاء جلسات الحساب', 'accounts.audit.view': 'سجل الحساب والاسترجاع', 'accounts.recovery.privileged': 'استرجاع حسابات الأمناء والحسابات المالية (محمية)', 'accounts.delete.review': 'مراجعة طلبات حذف الحساب', 'export.data': 'تصدير التقارير والأدلة', 'export.sensitive': 'تصدير بيانات حساسة (موبايلات وعناوين)', 'releases.manage': 'إدارة إصدارات التطبيق (تقنية)',
  'comp.take': 'المشاركة في المسابقة اليومية', 'comp.review': 'مراجعة المسابقات قبل الاعتماد', 'comp.approve': 'اعتماد المسابقات', 'comp.host': 'إدارة غرفة المسابقة المباشرة (فتح الانتظار والتالي والإنهاء)', 'comp.start': 'بدء المسابقة المباشرة', 'comp.pause': 'إيقاف المسابقة مؤقتًا', 'comp.resume': 'استكمال المسابقة بعد الإيقاف', 'comp.skip': 'تخطي سؤال', 'comp.cancel': 'إلغاء مسابقة', 'comp.results.publish': 'نشر نتايج المسابقات', 'comp.rewards': 'إدارة جوايز المسابقات', 'comp.export': 'تصدير نتايج المسابقات', 'comp.results.own': 'عرض نتيجتي في المسابقات', 'comp.results.aggregate': 'عرض نتايج المسابقات مجمّعة (من غير أسماء)', 'comp.winners.publish': 'إعلان أسماء الفايزين', 'comp.view': 'عرض المسابقات ونتايج فصله', 'comp.manage': 'تحضير المسابقات والأسئلة', 'comp.import': 'رفع ملف أسئلة', 'comp.publish': 'جدولة ونشر المسابقات', 'comp.results': 'عرض كل النتايج والتحليل', 'comp.regrade': 'تعديل الإجابة النموذجية وإعادة التصحيح', 'comp.settings': 'إعدادات المسابقات',
  'withdraw.approve': 'اعتماد أو رفض السحب', 'rules.configure': 'ضبط قيم التوكن والسقوف', 'events.manage': 'إنشاء وتعديل الأحداث', 'budget.manage': 'الميزانية', 'reports.view': 'التقارير', 'audit.view': 'سجل التدقيق', 'ledger.reverse': 'الحركات العكسية', 'users.manage': 'الخدام والأدوار',
}

export interface RouteDef { id: string; title: string; role: Role; perm: Perm | null; tab?: string; desc: string }
export const ROUTES: RouteDef[] = [
  { id: 'z-home', title: 'لوحة تحكم مدير النظام', role: 'super', perm: 'org.church.manage', tab: 'z-home', desc: 'الكنائس والخدمات والمسؤولين والحسابات والتنبيهات وآخر العمليات وحالة النظام' },
  { id: 'z-org', title: 'الهيكل الإداري', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'شجرة الكنائس والخدمات والأسر والفصول والمسؤولين' },
  { id: 'z-churches', title: 'الكنائس', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'إضافة وتعديل وتفعيل وإيقاف وأرشفة الكنائس وسجلها' },
  { id: 'z-church', title: 'تفاصيل كنيسة', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'بيانات الكنيسة وخدماتها وأمينها العام وإعداداتها وسجلها' },
  { id: 'z-services', title: 'الخدمات', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'خدمات كل كنيسة وحالتها واكتمالها الإداري' },
  { id: 'z-service', title: 'تفاصيل خدمة', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'بيانات الخدمة وأمينها ونائبه والأسر والفصول والمميزات' },
  { id: 'z-wizard', title: 'معالج إنشاء خدمة', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: '10 خطوات بحفظ مسودة وتحقق قبل التفعيل' },
  { id: 'z-families', title: 'الأسر', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'أسر الخدمات وأمنائها' },
  { id: 'z-classes', title: 'الفصول', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'فصول الخدمات والأسر وأمنائها وخدامها ومخدوميها' },
  { id: 'z-class', title: 'تفاصيل فصل', role: 'super', perm: 'org.church.manage', tab: 'z-org', desc: 'بيانات الفصل وأمينه والخدام والمخدومين والنقل' },
  { id: 'z-people', title: 'المستخدمون والصلاحيات', role: 'super', perm: 'users.manage', tab: 'z-people', desc: 'المسؤولين والحسابات والأدوار والدعوات' },
  { id: 'z-admin-new', title: 'إنشاء حساب مسؤول', role: 'super', perm: 'accounts.create', tab: 'z-people', desc: 'حساب جديد أو تعيين مستخدم موجود بنطاق وتاريخ' },
  { id: 'z-assign', title: 'التكليفات والنقل', role: 'super', perm: 'transfer.manage', tab: 'z-people', desc: 'تعيين وتغيير الأمناء ونقل الخدام والتكليف المؤقت والإنهاء والبديل' },
  { id: 'z-features', title: 'إدارة المميزات', role: 'super', perm: 'features.manage', tab: 'z-features', desc: 'المميزات لكل كنيسة وخدمة وأسرة وفصل بالوراثة' },
  { id: 'z-comp', title: 'حوكمة المسابقات', role: 'super', perm: 'features.manage', tab: 'z-features', desc: 'تفعيل المسابقات لكل خدمة ومسؤوليها وصلاحيات النشر والاستضافة والمكافآت' },
  { id: 'z-audit', title: 'سجل العمليات', role: 'super', perm: 'audit.view', tab: 'z-more', desc: 'مين عمل إيه وإمتى وقبل وبعد والسبب والنطاق' },
  { id: 'z-security', title: 'الأمان', role: 'super', perm: 'users.manage', tab: 'z-more', desc: 'حسابات مدير النظام والوصول المؤقت للبيانات الحساسة' },
  { id: 'z-more', title: 'إدارة النظام', role: 'super', perm: 'org.church.manage', tab: 'z-more', desc: 'البيانات والتقارير والسجل والإعدادات والإصدارات والأمان' },
  { id: 'm-home', title: 'الرئيسية', role: 'member', perm: 'own.wallet', tab: 'm-home', desc: 'الرصيد والسلسلة والأنشطة الجاية' },
  { id: 'm-wallet', title: 'المحفظة', role: 'member', perm: 'own.wallet', tab: 'm-wallet', desc: 'المتاح والمصروف والمحجوز وسجل الحركات بفلاتر' },
  { id: 'm-withdraw', title: 'طلب سحب كاش', role: 'member', perm: 'withdraw.request', tab: 'm-wallet', desc: 'الشروط والطلب وحالته' },
  { id: 'm-qr', title: 'الكود الشخصي', role: 'member', perm: 'own.qr', tab: 'm-qr', desc: 'QR بيتجدد مع عداد وحالة الاتصال' },
  { id: 'm-events', title: 'الأنشطة', role: 'member', perm: 'events.view', tab: 'm-events', desc: 'الأحداث وحجوزاتي وحضوري' },
  { id: 'm-event', title: 'تفاصيل حدث', role: 'member', perm: 'events.book', tab: 'm-events', desc: 'الشروط والأماكن والحجز والإلغاء' },
  { id: 'm-progress', title: 'حضوري وتقدمي', role: 'member', perm: 'own.progress', tab: 'm-events', desc: 'التقويم والسلسلة وإحصائيات الحضور والشارات' },
  { id: 'm-profile', title: 'حسابي', role: 'member', perm: 'own.wallet', tab: 'm-profile', desc: 'البيانات والإشعارات والمظهر والخصوصية' },
  { id: 's-home', title: 'الرئيسية', role: 'servant', perm: 'members.class', tab: 's-home', desc: 'فصلي النهارده والجلسات والافتقاد' },
  { id: 's-members', title: 'أولادي', role: 'servant', perm: 'members.class', tab: 's-members', desc: 'قايمة الفصل بالبحث' },
  { id: 's-member', title: 'ملف مخدوم', role: 'servant', perm: 'members.class', tab: 's-members', desc: 'الحضور والتوكن والافتقاد' },
  { id: 's-attend', title: 'تسجيل الحضور', role: 'servant', perm: 'attendance.scan', tab: 's-attend', desc: 'الجلسات والماسح واليدوي والمزامنة' },
  { id: 's-follow', title: 'الافتقاد', role: 'servant', perm: 'follow.class', tab: 's-follow', desc: 'غياب 3 أسابيع، التصعيد، الملاحظات' },
  { id: 's-more', title: 'المزيد', role: 'servant', perm: 'members.class', tab: 's-more', desc: 'الحجوزات والترتيب والإعدادات' },
  { id: 's-bookings', title: 'حجوزات الفصل', role: 'servant', perm: 'bookings.class', tab: 's-more', desc: 'مين حجز وبكام واستلام الكاش' },
  { id: 's-approvals', title: 'الاعتمادات', role: 'servant', perm: 'approvals.class', tab: 's-more', desc: 'حجوزات ودفعات InstaPay مستنية اعتمادك' },
  { id: 's-care', title: 'متابعة الخدمة', role: 'servant', perm: 'care.class', tab: 's-more', desc: 'حضور الفصل والغياب والافتقاد — من غير ترتيب أفراد' },
  { id: 's-class', title: 'تفاصيل الفصل', role: 'servant', perm: 'members.class', tab: 's-members', desc: 'مخدومين وخدام الفصل وإجراءات سريعة' },
  { id: 'p-home', title: 'الرئيسية', role: 'score', perm: 'award.evaluation', tab: 'p-home', desc: 'المنح الشهر ده حسب النشاط' },
  { id: 'p-award', title: 'تسجيل نشاط', role: 'score', perm: 'award.evaluation', tab: 'p-award', desc: 'نشاط ثم مخدومين ثم معاينة وتأكيد' },
  { id: 'p-history', title: 'السجل', role: 'score', perm: 'award.history', tab: 'p-history', desc: 'كل اللي منحته' },
  { id: 'p-more', title: 'المزيد', role: 'score', perm: 'award.evaluation', tab: 'p-more', desc: 'الإعدادات والوثائق' },
  { id: 'a-home', title: 'الرئيسية', role: 'admin', perm: 'budget.manage', tab: 'a-home', desc: 'مؤشرات الخدمة والميزانية والتنبيهات' },
  { id: 'a-service', title: 'الخدمة', role: 'admin', perm: 'members.all', tab: 'a-service', desc: 'المخدومين والفصول والخدام والجلسات والتصعيد' },
  { id: 'a-member', title: 'ملف مخدوم', role: 'admin', perm: 'members.all', tab: 'a-service', desc: 'الدفتر والحركات العكسية والاستثناءات' },
  { id: 'a-events', title: 'الأحداث', role: 'admin', perm: 'events.manage', tab: 'a-events', desc: 'الأحداث والحجوزات والانتظار والحصص' },
  { id: 'a-event', title: 'إعداد حدث', role: 'admin', perm: 'events.manage', tab: 'a-events', desc: 'كل إعدادات الحدث وشروط الحضور والحصص' },
  { id: 'a-bookings', title: 'حجوزات حدث', role: 'admin', perm: 'bookings.all', tab: 'a-events', desc: 'دورة حياة الحجز والانتظار والترقية' },
  { id: 'a-finance', title: 'المالية', role: 'admin', perm: 'budget.manage', tab: 'a-finance', desc: 'الميزانية والسحب والالتزام' },
  { id: 'a-more', title: 'المزيد', role: 'admin', perm: 'budget.manage', tab: 'a-more', desc: 'الإعدادات والتقارير والسجل' },
  { id: 'a-approvals', title: 'الاعتمادات', role: 'admin', perm: 'approvals.class', tab: 'a-events', desc: 'كل الحجوزات والدفعات المستنية' },
  { id: 'a-perms', title: 'الأدوار والصلاحيات', role: 'admin', perm: 'perms.manage', tab: 'a-more', desc: 'تفعيل وقفل الصلاحيات لكل دور' },
  { id: 'a-rules', title: 'الإعدادات', role: 'admin', perm: 'rules.configure', tab: 'a-more', desc: 'كل إعدادات التشغيل' },
  { id: 'a-reports', title: 'التقارير', role: 'admin', perm: 'reports.view', tab: 'a-more', desc: 'تقارير قابلة للنسخ' },
  { id: 'a-audit', title: 'سجل التدقيق', role: 'admin', perm: 'audit.view', tab: 'a-more', desc: 'كل تعديل في التوكن والإعدادات' },
  { id: 'a-care', title: 'متابعة الخدمة', role: 'admin', perm: 'care.all', tab: 'a-more', desc: 'إحصائيات الحضور والافتقاد المجمّعة للأسر والفصول' },
  { id: 'a-org', title: 'إدارة الأسر والفصول', role: 'admin', perm: 'org.manage', tab: 'a-service', desc: 'شجرة الكنيسة والأسر والفصول بإجراءات سريعة' },
  { id: 'a-transfer', title: 'التعيينات والنقل', role: 'admin', perm: 'transfer.manage', tab: 'a-service', desc: 'نقل وتعيين الخدام والمخدومين وتغيير أمين الأسرة' },
  { id: 'a-promote', title: 'ترحيل الفصول', role: 'admin', perm: 'promotion.manage', tab: 'a-service', desc: 'ترحيل سنوي فردي أو جماعي (مقترح)' },
  { id: 'x-notices', title: 'الإشعارات', role: 'member', perm: null, desc: 'إشعارات كل دور' },
  { id: 'a-brand', title: 'الهوية والهيكل', role: 'admin', perm: 'branding.manage', tab: 'a-more', desc: 'شعار وغلاف الكنيسة والخدمة، صور الفصول، شجرة الهيكل' },
  { id: 'a-content', title: 'القراءات والمسابقات والإعلانات', role: 'admin', perm: 'content.manage', tab: 'a-more', desc: 'محتوى بصور بيظهر للمخدومين' },
  { id: 's-org', title: 'هيكل الخدمة', role: 'servant', perm: 'members.class', tab: 's-more', desc: 'الكنيسة والخدمة والفصول والخدام' },
  { id: 'x-sound', title: 'الأصوات والتنبيهات', role: 'member', perm: null, desc: 'تشغيل وكتم الأصوات والاهتزاز ومستوى الصوت' },
  { id: 'x-states', title: 'حالات واجهة المستخدم', role: 'member', perm: null, desc: 'معاينة التحميل والفراغ والخطأ وانقطاع النت والنجاح' },
  { id: 'x-consent', title: 'موافقات الواتساب', role: 'member', perm: null, desc: 'موافقتك أو رفضك أو سحب موافقتك على رسائل واتساب لكل نوع، والسجل' },
  { id: 'k-settings', title: 'إعدادات التشغيل والبيانات', role: 'admin', perm: 'rules.configure', desc: 'العناوين والخرائط والاستيراد والحسابات والدعوات والواتساب والقوالب والإشعارات والأجهزة والإصدارات' },
  { id: 'k-locations', title: 'المواقع', role: 'admin', perm: null, desc: 'موقع الكنيسة وأماكن اجتماع الأسر وأماكن الأحداث ووجهات الرحلات' },
  { id: 'k-data', title: 'مركز إدارة البيانات', role: 'admin', perm: 'data.import', desc: 'نقل المخدومين من قاعدة البيانات الحالية بمراجعة قبل الحفظ' },
  { id: 'k-accounts', title: 'إدارة الحسابات', role: 'admin', perm: 'accounts.view', desc: 'الحسابات والدعوات وروابط كلمة السر والإيقاف والتجهيز بالجملة' },
  { id: 'k-invites', title: 'مركز الدعوات والواتساب', role: 'admin', perm: 'accounts.bulk.invite', desc: 'قوالب ومعاينة ونسخ ومشاركة يدوية وإرسال تجريبي' },
  { id: 'k-export', title: 'التصدير', role: 'admin', perm: 'export.data', desc: 'أدلة وتقارير CSV / طباعة PDF / JSON مع نسخ' },
  { id: 'k-visit', title: 'زيارة رعوية', role: 'admin', perm: 'members.address', desc: 'العنوان والخريطة وتسجيل الزيارة' },
  { id: 'k-decisions', title: 'مركز قرارات صاحب المنتج', role: 'admin', perm: 'audit.view', desc: 'القرارات المفتوحة والاقتراحات بشرح بسيط — ردود تجريبية مش اعتماد نهائي' },
  { id: 'k-versions', title: 'إدارة الإصدارات', role: 'admin', perm: 'releases.manage', desc: 'تحديثات سريعة ونسخ متجر وحد أدنى للنسخة' },
  { id: 'x-devices', perm: null, title: 'الإشعارات والأجهزة', role: 'member', desc: 'السماح بالإشعارات والتفضيلات والأجهزة المتسجلة' },
  { id: 'x-updates', perm: null, title: 'تحديث التطبيق', role: 'member', desc: 'التحقق والتحميل وإعادة التشغيل' },
  { id: 'x-activate', perm: null, title: 'تفعيل الحساب', role: 'member', desc: 'رابط التفعيل لمرة واحدة' },
  { id: 'x-reset', perm: null, title: 'تغيير كلمة السر برابط', role: 'member', desc: 'رابط إعادة التعيين لمرة واحدة' },
  { id: 'x-forgot', perm: null, title: 'نسيت كلمة السر', role: 'member', desc: 'طلب رابط على الرقم المسجل' },
  { id: 'x-inbox', perm: null, title: 'الرسائل التجريبية', role: 'member', desc: 'الرسائل اللي كانت هتوصل على الرقم المسجل (محاكاة)' },
  { id: 'x-password', perm: null, title: 'تغيير كلمة السر', role: 'member', desc: 'بكلمة السر الحالية' },
  { id: 'x-address', perm: null, title: 'عنواني', role: 'member', desc: 'العنوان المنظم والخريطة' },
  { id: 'k-plans', title: 'خطط القراءة', role: 'admin', perm: 'plans.manage', desc: 'خطط يومية وأسبوعية وشهرية للأسرة أو الفصل، بالتقدم والتذكير' },
  { id: 'k-care', title: 'مراجعة الافتقاد', role: 'admin', perm: 'follow.review', desc: 'الغياب والمتأخرين في القراءة وتسجيلات الافتقاد ومراجعتها' },
  { id: 'm-plans', title: 'خطط القراءة', role: 'member', perm: 'own.progress', tab: 'm-home', desc: 'قراءة النهارده والتقدم والأسئلة' },
  { id: 'k-perms', title: 'صلاحيات الأفراد', role: 'admin', perm: 'users.manage', desc: 'موروثة / سماح / منع لكل خادم، بانتهاء ونطاق وسجل' },
  { id: 'k-sessions', title: 'جلسات الحضور', role: 'admin', perm: 'sessions.manage', desc: 'إنشاء جلسات لأسر وفصول، فتح وقفل، والحضور والتصحيح' },
  { id: 'k-rules', title: 'قواعد اكتساب التوكن', role: 'admin', perm: 'rules.family', desc: 'قواعد بإصدارات وتواريخ وحدود، ومحاكي قبل التفعيل' },
  { id: 'k-reg', title: 'طلبات تسجيل المخدومين', role: 'admin', perm: 'attendance.view', desc: 'المستنية والمحتاجة تصحيح والمعتمدة، بخط زمني' },
  { id: 'k-att', title: 'تصحيحات الحضور', role: 'admin', perm: 'attendance.view', desc: 'طلبات التصحيح والسجل والتسويات المالية' },
  { id: 'k-struct', title: 'إعدادات الهيكل الإداري للأسرة', role: 'admin', perm: 'struct.manage', desc: 'الفصول وأمين الفصل وأمين الخدام والاعتمادات والمسؤولين' },
  { id: 'k-roles', title: 'المسؤوليات المخصصة', role: 'admin', perm: 'users.manage', desc: 'حزم صلاحيات بيعملها أمين عام الخدمة وتتدّى للخدام' },
  { id: 'k-coord', title: 'أمين الخدام', role: 'admin', perm: 'servants.coordinate', desc: 'خدام الأسرة وتعييناتهم وطلبات تغيير التعيين' },
  { id: 'k-exc', title: 'إدارة الاستثناءات', role: 'admin', perm: 'members.exceptions.view', desc: 'الشغالة والمؤقتة واللي بتخلص والطلبات والسجل' },
  { id: 'k-exc-set', title: 'إعدادات الاستثناءات', role: 'admin', perm: 'members.exceptions.view', desc: 'السماح والمدة والاعتماد والأسباب والتذكير' },
  { id: 'c-home', title: 'مركز المسابقات', role: 'admin', perm: 'comp.manage', desc: 'مسابقة النهارده والجاية والأيام الناقصة والمسودات' },
  { id: 'c-cal', title: 'جدول المسابقات', role: 'admin', perm: 'comp.manage', desc: 'عرض يومي وأسبوعي وشهري وجدولة بالجملة' },
  { id: 'c-edit', title: 'معالج المسابقة', role: 'admin', perm: 'comp.manage', desc: 'البيانات والجمهور والأسئلة والإجابات النموذجية والميعاد والمعاينة' },
  { id: 'c-bank', title: 'بنك الأسئلة', role: 'admin', perm: 'comp.manage', desc: 'أسئلة قابلة لإعادة الاستخدام بإجابة نموذجية إجبارية' },
  { id: 'c-import', title: 'رفع ملف أسئلة', role: 'admin', perm: 'comp.import', desc: 'نص منظم أو CSV، وملف إجابات منفصل، بمراجعة قبل الحفظ' },
  { id: 'c-results', title: 'نتايج المسابقة', role: 'admin', perm: 'comp.view', desc: 'المشاركة والدرجات وتحليل الأسئلة وإعادة التصحيح' },
  { id: 'c-settings', title: 'إعدادات المسابقات', role: 'admin', perm: 'comp.settings', desc: 'الميعاد والمشاركة والتصحيح والمكافأة والظهور والموافقات' },
  { id: 'c-live', title: 'المسابقة المباشرة', role: 'admin', perm: 'comp.view', desc: 'TOKEN Live: المسابقات المباشرة الجاية والشغالة واللي خلصت' },
  { id: 'c-live-edit', title: 'معالج المسابقة المباشرة', role: 'admin', perm: 'comp.manage', desc: '6 خطوات: البيانات والميعاد والأسئلة والتوقيت والجوايز والنشر' },
  { id: 'c-live-host', title: 'إدارة المسابقة المباشرة', role: 'admin', perm: 'comp.view', desc: 'غرفة الانتظار والبداية والإيقاف والتخطي والنشر' },
  { id: 'c-live-screen', title: 'شاشة العرض للمسابقة المباشرة', role: 'admin', perm: 'comp.view', desc: 'وضع الشاشة الكبيرة والبروجكتور: الكود والـ QR والسؤال والتوزيع والنتايج المسموحة — من غير أدوات إدارة' },
  { id: 'c-live-split', title: 'عرض مقسوم للمسابقة المباشرة', role: 'admin', perm: 'comp.view', desc: 'المضيف ومشاركين اتنين وساعة مشتركة — محاكاة على جهاز واحد' },
  { id: 'c-qtypes', title: 'أنواع الأسئلة وإحصائيات البنك', role: 'admin', perm: 'comp.view', desc: 'عقود التصحيح (منفذ/مقترح/مؤجل) والاستخدام ونسبة الصح والتكرار' },
  { id: 'c-analytics', title: 'تحليلات التعلّم', role: 'admin', perm: 'comp.view', desc: 'أصعب الأسئلة والمواضيع والمشاركة ومراجعة المساعد — مجمّعة من غير أسماء' },
  { id: 'm-learning', title: 'تقدّمي في التعلّم', role: 'member', perm: 'comp.results.own', tab: 'm-events', desc: 'تقدّمك إنت بس — من غير ترتيب' },
  { id: 'm-practice', title: 'تدريب ومراجعة', role: 'member', perm: 'comp.take', tab: 'm-events', desc: 'أسئلة للتدريب من غير توكن ومن غير ترتيب' },
  { id: 'm-practice-history', title: 'سجل تدريبي', role: 'member', perm: 'comp.take', tab: 'm-events', desc: 'جلساتك وأسئلة المراجعة — ليك إنت بس' },
  { id: 'c-fam', title: 'إعدادات المسابقات للأسر', role: 'admin', perm: 'comp.view', desc: 'اليومية والمباشرة لكل أسرة' },
  { id: 'm-live-join', title: 'الدخول بكود الغرفة', role: 'member', perm: 'comp.take', tab: 'm-events', desc: 'كود من 6 أرقام أو رابط أو QR — بعد التحقق من الأهلية' },
  { id: 'm-live', title: 'المسابقات المباشرة', role: 'member', perm: 'comp.take', tab: 'm-events', desc: 'غرفة الانتظار والأسئلة المتزامنة والنتيجة' },
  { id: 'm-comp', title: 'مسابقة النهارده', role: 'member', perm: 'comp.take', tab: 'm-events', desc: 'العداد والحل والتسليم والنتيجة' },
  { id: 'm-comps', title: 'مسابقاتي', role: 'member', perm: 'comp.take', tab: 'm-events', desc: 'المسابقات اللي فاتت ونتايجي' },
  { id: 'x-review', title: 'مركز المراجعة على الموبايل', role: 'member', perm: null, desc: 'روابط سريعة وقايمة قبول للموبايل والوضع الليلي' },
  { id: 'x-sync', title: 'مركز المزامنة', role: 'member', perm: null, desc: 'الشغل من غير نت: العمليات المعلّقة والمرفوضة والمكررة وآخر مزامنة' },
  { id: 'x-demo', title: 'مركز السيناريوهات', role: 'member', perm: null, desc: 'سيناريوهات كاملة خطوة بخطوة وتبديل الأدوار على نفس البيانات' },
  { id: 'x-docs', title: 'عن النموذج', role: 'member', perm: null, desc: 'مصفوفة الصلاحيات وقايمة الشاشات والافتراضات' },
]
export const routeById = (id: string) => ROUTES.find((r) => r.id === id)
export const HOME: Record<Role, string> = { member: 'm-home', servant: 's-home', score: 'p-home', admin: 'a-home', super: 'z-home' }
let FEAT: Record<string, boolean> = { bible: true, withdraw: true, badges: true }
export function setFeatures(f: Record<string, boolean> | undefined) { if (f) FEAT = f }
export const feature = (k: string) => FEAT[k] !== false
const ROUTE_FEATURE: Record<string, string> = { 'm-withdraw': 'withdraw' }
/** 0.15 feature management: the store installs a resolver for the signed-in user (route → feature on in their scope) */
let ROUTE_FEAT_IMPL: ((id: string) => boolean) | null = null
export function setRouteFeatureImpl(f: typeof ROUTE_FEAT_IMPL) { ROUTE_FEAT_IMPL = f }
/** admin screens a Super Admin may also open (same screen, same store checks) */
export const SUPER_REUSE = new Set(['a-rules', 'a-audit'])
export function canOpen(role: Role, id: string) {
  const r = routeById(id)
  if (!r) return false
  if (ROUTE_FEATURE[id] && !feature(ROUTE_FEATURE[id])) return false
  if (ROUTE_FEAT_IMPL && !ROUTE_FEAT_IMPL(id)) return false
  if (role === 'super' && SUPER_REUSE.has(id)) return r.perm ? can(role, r.perm) : true
  if (id.startsWith('x-')) return true
  if (id.startsWith('k-')) return role !== 'member' && (r.perm ? can(role, r.perm) : true)
  if (id.startsWith('c-')) return role !== 'member' && (r.perm ? can(role, r.perm) : true)
  if (r.role !== role) return false
  return r.perm ? can(role, r.perm) : true
}
export const PERM_GROUPS: { title: string; perms: Perm[] }[] = [
  { title: 'المخدوم', perms: ['own.wallet', 'own.qr', 'own.progress', 'events.view', 'events.book', 'withdraw.request'] },
  { title: 'الحضور والفصل', perms: ['attendance.scan', 'attendance.manual', 'sessions.manage', 'members.class', 'members.all', 'members.search', 'follow.class', 'follow.escalated', 'accounts.class'] },
  { title: 'الحجوزات والدفع', perms: ['bookings.class', 'bookings.all', 'cash.record', 'approvals.class', 'bookings.onbehalf'] },
  { title: 'التقييم ومتابعة الخدمة', perms: ['award.evaluation', 'award.history', 'care.class', 'care.all', 'plans.manage', 'follow.review'] },
  { title: 'الإدارة', perms: ['withdraw.approve', 'rules.configure', 'events.manage', 'budget.manage', 'reports.view', 'audit.view', 'ledger.reverse', 'users.manage', 'perms.manage', 'branding.manage', 'content.manage'] },
  { title: 'الهيكل', perms: ['org.manage', 'org.global', 'transfer.manage', 'promotion.manage'] },
  { title: 'مدير النظام', perms: ['org.church.manage', 'features.manage', 'super.sensitive'] },
  { title: 'الصور', perms: ['photos.members'] },
  { title: 'المالية المحمية', perms: ['reconcile.waive', 'rules.family'] },
  { title: 'الحسابات والاسترجاع', perms: ['accounts.view', 'accounts.create', 'accounts.invite.create', 'accounts.invite.resend', 'accounts.invite.revoke', 'accounts.invite.share', 'accounts.password.reset.request', 'accounts.password.reset.issue', 'accounts.password.reset.revoke', 'accounts.suspend', 'accounts.reactivate', 'accounts.devices.view', 'accounts.sessions.revoke', 'accounts.audit.view', 'accounts.bulk.provision', 'accounts.bulk.invite', 'accounts.recovery.privileged', 'accounts.delete.review'] },
  { title: 'البيانات والتصدير', perms: ['members.address', 'data.import', 'export.data', 'export.sensitive'] },
  { title: 'تقني', perms: ['releases.manage'] },
  { title: 'الحضور والتصحيح', perms: ['attendance.scan', 'attendance.view', 'attendance.correct', 'attendance.cancel', 'attendance.correct.request', 'attendance.correct.approve', 'attendance.correct.audit'] },
  { title: 'الهيكل والتسجيل', perms: ['struct.manage', 'members.register.approve', 'servants.coordinate'] },
  { title: 'استثناءات المخدومين', perms: ['members.exceptions.view', 'members.exceptions.request', 'members.exceptions.create', 'members.exceptions.edit', 'members.exceptions.revoke', 'members.exceptions.approve', 'members.exceptions.manage_reasons', 'members.exceptions.view_audit', 'members.exceptions.bulk_manage'] },
  { title: 'المسابقات', perms: ['comp.take', 'comp.view', 'comp.manage', 'comp.import', 'comp.publish', 'comp.results', 'comp.regrade', 'comp.settings', 'comp.review', 'comp.approve', 'comp.host', 'comp.start', 'comp.pause', 'comp.resume', 'comp.skip', 'comp.cancel', 'comp.results.publish', 'comp.rewards', 'comp.export', 'comp.results.aggregate', 'comp.winners.publish'] },
]
;(globalThis as unknown as { __tokenPerm: unknown }).__tokenPerm = { PERMS, LOCKED, RESP_PERMS, RESP_LABEL, PERM_LABEL, ROUTES, PERM_GROUPS, ROLE_LABEL, isProtected }

/* ---------- smart permission UX (§203) ---------- */
/** money, accounts, personal data and permission management: shown with a warning before they are allowed */
export const HIGH_RISK: Perm[] = ['ledger.reverse', 'withdraw.approve', 'budget.manage', 'reconcile.waive', 'cash.record', 'perms.manage', 'users.manage',
  'accounts.password.reset.issue', 'accounts.recovery.privileged', 'accounts.suspend', 'accounts.sessions.revoke', 'accounts.delete.review',
  'export.data', 'export.sensitive', 'members.address', 'members.all', 'data.import', 'rules.configure', 'comp.rewards', 'comp.regrade', 'releases.manage']
export const isHighRisk = (p: Perm) => HIGH_RISK.includes(p)
/** ready-made responsibility presets for the simple mode (§225); applied as scoped, optionally temporary, individual allows.
    They go through overrideBlock like any other grant, so protected/locked rules and scope limits still apply. */
export const PRESETS: { id: string; label: string; desc: string; perms: Perm[]; days?: number }[] = [
  { id: 'members', label: 'إدارة المخدومين', desc: 'إضافة وتعديل بيانات المخدومين والبحث فيهم', perms: ['members.class', 'members.search', 'photos.members'] },
  { id: 'attend', label: 'تسجيل الحضور', desc: 'مسح الكود والتسجيل اليدوي وفتح الجلسات', perms: ['attendance.scan', 'attendance.manual', 'attendance.view', 'sessions.manage'] },
  { id: 'follow', label: 'الافتقاد والمتابعة', desc: 'متابعة الغياب وتسجيل الافتقاد والرعاية', perms: ['follow.class', 'care.class', 'attendance.view'] },
  { id: 'comp', label: 'إعداد المسابقات', desc: 'تجهيز الأسئلة والمسابقات من غير نشر ولا مكافآت', perms: ['comp.view', 'comp.manage', 'comp.import', 'comp.review'] },
  { id: 'publish', label: 'نشر المسابقات', desc: 'اعتماد ونشر المسابقات وإدارة المسابقة المباشرة', perms: ['comp.view', 'comp.approve', 'comp.publish', 'comp.host', 'comp.start', 'comp.pause', 'comp.resume', 'comp.skip'] },
  { id: 'events', label: 'إدارة الرحلات', desc: 'متابعة حجوزات الرحلات والحجز بالنيابة', perms: ['events.view', 'bookings.class', 'bookings.onbehalf'] },
  { id: 'pay', label: 'تحصيل المدفوعات', desc: 'تسجيل الكاش ومتابعة الحجوزات', perms: ['bookings.class', 'cash.record'] },
  { id: 'approve', label: 'اعتماد المدفوعات', desc: 'مراجعة واعتماد مدفوعات الفصل', perms: ['approvals.class', 'bookings.class'] },
  { id: 'reports', label: 'التقارير والتصدير', desc: 'مشاهدة التقارير وتصدير البيانات العادية', perms: ['reports.view', 'attendance.view', 'export.data'] },
  { id: 'cover', label: 'تغطية فصل أثناء غياب الخادم', desc: 'حضور وافتقاد ومتابعة الفصل لمدة محددة', perms: ['attendance.scan', 'attendance.manual', 'attendance.view', 'follow.class', 'care.class'], days: 14 },
]
;Object.assign((globalThis as unknown as { __tokenPerm: Record<string, unknown> }).__tokenPerm, { PRESETS, HIGH_RISK })

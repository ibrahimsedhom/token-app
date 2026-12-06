/* §100 settings centre (0.14): church-wide operational settings for addresses, maps, data import, bulk accounts,
   activation invitations, WhatsApp, message templates, push notifications, devices and app updates.
   Every value has an Arabic description and a default; the prototype keeps them in state and audits each change.
   No API key or infrastructure secret is stored or shown. */
import type { Address } from '../types'

export type AddrField = 'country' | 'governorate' | 'city' | 'district' | 'street' | 'building' | 'floor' | 'apartment' | 'landmark' | 'postal'
export const ADDR_LABEL: Record<AddrField, string> = { country: 'الدولة', governorate: 'المحافظة', city: 'المدينة', district: 'الحي', street: 'الشارع', building: 'العمارة', floor: 'الدور', apartment: 'الشقة', landmark: 'علامة مميزة', postal: 'الرمز البريدي' }
export type UserPattern = 'tk_number' | 'first_number' | 'member_id' | 'custom'
export const PATTERN_AR: Record<UserPattern, string> = { tk_number: 'tk + رقم متسلسل (زي tk1042)', first_number: 'الاسم الأول بالإنجليزي + رقم (زي mina1042)', member_id: 'كود المخدوم (زي m-c4-3)', custom: 'اسم يحدده المسؤول لكل مخدوم' }

export interface OpsSettings {
  /** العناوين والمواقع */
  addrRequired: AddrField[]; coordsOptional: boolean; addrAccess: 'class_servants' | 'family_admin_only'
  /** خرائط Google — the prototype never calls a map service */
  mapsLinks: boolean; mapsCurrentLocation: boolean; geo: Record<string, string[]>
  /** إعدادات البيانات والاستيراد */
  importSources: ('db' | 'csv' | 'json')[]; importDupPolicy: 'skip' | 'create'; importUpdateExisting: boolean
  /** إنشاء الحسابات الجماعي */
  userPattern: UserPattern; userPrefix: string
  /** دعوات تفعيل الحسابات */
  activationHours: number; resendMax: number; resendCooldownHours: number
  /** إعدادات الواتساب */
  waCountryCode: string; waConsentRequired: boolean; waDefaultRecipient: 'member' | 'guardian'
  /** قوالب الرسائل — templates live in config.inviteTemplates; here only the approval rule */
  templatesGeneralOnly: boolean
  /** الإشعارات الفورية */
  pushDefaultCats: string[]; pushLockPreview: 'hidden' | 'full'; pushSound: boolean
  /** إعدادات الأجهزة */
  maxDevices: number; logoutRevokesPush: boolean
  /** إصدارات التطبيق والتحديثات */
  updateOptionalApply: 'safe_moment' | 'ask'; updateCheckHours: number; minSupportedVersion: string
}
export const DEFAULT_GEO: Record<string, string[]> = {
  'الجيزة': ['الهرم', 'فيصل', 'الطالبية', 'العريش', 'المريوطية', 'المنشية', 'العمرانية', 'الدقي'],
  'القاهرة': ['مصر الجديدة', 'شبرا', 'المعادي', 'مدينة نصر', 'الزيتون'],
  'القليوبية': ['بنها', 'شبرا الخيمة', 'قليوب'],
}
export const DEFAULT_OPS: OpsSettings = {
  addrRequired: ['governorate', 'city', 'district', 'street'], coordsOptional: true, addrAccess: 'class_servants',
  mapsLinks: true, mapsCurrentLocation: true, geo: DEFAULT_GEO,
  importSources: ['db', 'csv', 'json'], importDupPolicy: 'skip', importUpdateExisting: true,
  userPattern: 'tk_number', userPrefix: 'tk',
  activationHours: 72, resendMax: 3, resendCooldownHours: 1,
  waCountryCode: '+20', waConsentRequired: false, waDefaultRecipient: 'guardian',
  templatesGeneralOnly: true,
  pushDefaultCats: ['tokens', 'bookings', 'payments', 'competitions', 'live', 'plans', 'followups', 'approvals', 'system', 'updates'], pushLockPreview: 'hidden', pushSound: true,
  maxDevices: 3, logoutRevokesPush: true,
  updateOptionalApply: 'safe_moment', updateCheckHours: 12, minSupportedVersion: '0.12.0',
}
/** activation expiry is one value shared with the accounts security settings (config.security.activationHours) */
export const opsOf = (cfg: { ops?: Partial<OpsSettings>; security?: { activationHours?: number } }): OpsSettings => ({ ...DEFAULT_OPS, ...(cfg.ops ?? {}), ...(cfg.security?.activationHours ? { activationHours: cfg.security.activationHours } : {}) })

export type SettingsSection = 'addr' | 'maps' | 'import' | 'accounts' | 'invites' | 'whatsapp' | 'templates' | 'push' | 'devices' | 'updates'
export const SECTIONS: { id: SettingsSection; title: string; desc: string; keys: (keyof OpsSettings)[] }[] = [
  { id: 'addr', title: 'العناوين والمواقع', desc: 'الحقول المطلوبة في العنوان، وهل الإحداثيات اختيارية، ومين يشوف عنوان المخدوم.', keys: ['addrRequired', 'coordsOptional', 'addrAccess'] },
  { id: 'maps', title: 'خرائط Google', desc: 'المعاينة بتستخدم خريطة تجريبية. هنا بتحدد المسموح: لصق لينك خريطة، وطلب الموقع الحالي بإذن، وقوائم المحافظات والأحياء.', keys: ['mapsLinks', 'mapsCurrentLocation', 'geo'] },
  { id: 'import', title: 'إعدادات البيانات والاستيراد', desc: 'المصادر المسموحة لنقل البيانات، والتعامل مع المكرر، وتحديث الموجودين.', keys: ['importSources', 'importDupPolicy', 'importUpdateExisting'] },
  { id: 'accounts', title: 'إنشاء الحسابات الجماعي', desc: 'طريقة توليد أسماء المستخدمين. مفيش حساب بيتعمل مرتين، والمحفظة والحضور مش بيتأثروا.', keys: ['userPattern', 'userPrefix'] },
  { id: 'invites', title: 'دعوات تفعيل الحسابات', desc: 'صلاحية لينك التفعيل وسياسة إعادة الإرسال.', keys: ['activationHours', 'resendMax', 'resendCooldownHours'] },
  { id: 'whatsapp', title: 'إعدادات الواتساب', desc: 'كود الدولة، وموافقة ولي الأمر قبل الإرسال، والمستلم الافتراضي. الإرسال الحقيقي محتاج WhatsApp Business API.', keys: ['waCountryCode', 'waConsentRequired', 'waDefaultRecipient'] },
  { id: 'templates', title: 'قوالب الرسائل', desc: 'مين يعتمد قوالب الدعوات. القوالب نفسها بتتعدل من مركز الدعوات.', keys: ['templatesGeneralOnly'] },
  { id: 'push', title: 'الإشعارات الفورية', desc: 'الأنواع اللي بتكون شغالة افتراضيًا لأي حساب جديد، وشكل الإشعار على شاشة القفل، والصوت.', keys: ['pushDefaultCats', 'pushLockPreview', 'pushSound'] },
  { id: 'devices', title: 'إعدادات الأجهزة', desc: 'أقصى عدد أجهزة للحساب، وإن تسجيل الخروج بيوقف الإشعارات للجهاز.', keys: ['maxDevices', 'logoutRevokesPush'] },
  { id: 'updates', title: 'إصدارات التطبيق والتحديثات', desc: 'إمتى يتطبق التحديث الاختياري، وكل قد إيه التطبيق يتحقق، وأقل نسخة مدعومة.', keys: ['updateOptionalApply', 'updateCheckHours', 'minSupportedVersion'] },
]

/** validation for a section patch; returns Arabic messages */
export function validateOps(o: OpsSettings): string[] {
  const out: string[] = []
  if (!o.addrRequired.length) out.push('لازم حقل واحد على الأقل مطلوب في العنوان (أو اعتبره نص حر)')
  if (!o.importSources.length) out.push('لازم مصدر نقل بيانات واحد على الأقل')
  if (!/^[a-z]{0,6}$/.test(o.userPrefix)) out.push('بادئة اسم المستخدم حروف إنجليزي صغيرة لحد 6')
  if (!(o.activationHours >= 1 && o.activationHours <= 168)) out.push('صلاحية لينك التفعيل من ساعة لـ 168 ساعة')
  if (!(o.resendMax >= 0 && o.resendMax <= 10)) out.push('عدد مرات إعادة الإرسال من 0 لـ 10')
  if (!(o.resendCooldownHours >= 0 && o.resendCooldownHours <= 72)) out.push('مهلة إعادة الإرسال من 0 لـ 72 ساعة')
  if (!/^\+\d{1,4}$/.test(o.waCountryCode)) out.push('كود الدولة لازم يبدأ بـ + وبعده أرقام')
  if (!(o.maxDevices >= 1 && o.maxDevices <= 10)) out.push('عدد الأجهزة من 1 لـ 10')
  if (!(o.updateCheckHours >= 1 && o.updateCheckHours <= 168)) out.push('فترة التحقق من التحديث من ساعة لـ 168')
  if (!/^\d+\.\d+\.\d+$/.test(o.minSupportedVersion)) out.push('أقل نسخة مدعومة لازم تكون زي 0.12.0')
  for (const [g, ds] of Object.entries(o.geo)) { if (!g.trim()) out.push('اسم محافظة فاضي'); if (!ds.length) out.push(`المحافظة «${g}» محتاجة حي واحد على الأقل`) }
  return out
}
/** human-readable value for previews and audit details */
export function showVal(k: keyof OpsSettings, v: unknown): string {
  if (k === 'addrRequired') return (v as AddrField[]).map((f) => ADDR_LABEL[f]).join('، ') || '—'
  if (k === 'userPattern') return PATTERN_AR[v as UserPattern]
  if (k === 'geo') return Object.entries(v as Record<string, string[]>).map(([g, ds]) => `${g} (${ds.length})`).join('، ')
  if (typeof v === 'boolean') return v ? 'شغال' : 'مقفول'
  if (Array.isArray(v)) return v.join('، ') || '—'
  const M: Record<string, string> = { class_servants: 'خدام الفصل المسموح لهم', family_admin_only: 'أمين الأسرة بس', skip: 'تجاهل المكرر', create: 'اعمله برضه', member: 'المخدوم', guardian: 'ولي الأمر', hidden: 'من غير تفاصيل', full: 'بالتفاصيل', safe_moment: 'في وقت آمن من غير مقاطعة', ask: 'يسأل المستخدم' }
  return M[String(v)] ?? String(v)
}

/** required-field check driven by settings (§89: nothing is mandatory unless configured) */
export function addressIssuesFor(a: Partial<Address>, o: OpsSettings): string[] {
  const out: string[] = []
  for (const f of o.addrRequired) if (!String((a as Record<string, unknown>)[f] ?? '').trim()) out.push(ADDR_LABEL[f])
  if ((a.lat === undefined) !== (a.lng === undefined)) out.push('الإحداثيات ناقصة')
  if (!o.coordsOptional && a.lat === undefined) out.push('الموقع على الخريطة')
  if (a.postal && !/^\d{5}$/.test(a.postal)) out.push('الرمز البريدي 5 أرقام')
  return out
}

/** username for a new account according to the configured pattern; uniqueness is checked against every account */
const LAT: Record<string, string> = { 'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 's', 'ج': 'g', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 'a', 'و': 'w', 'ي': 'y', 'ى': 'a', 'ئ': 'e', 'ؤ': 'o' }
export const latin = (ar: string) => [...ar].map((c) => LAT[c] ?? (/[a-z0-9]/i.test(c) ? c.toLowerCase() : '')).join('')
export function usernameFor(p: { pattern: UserPattern; prefix: string; first: string; memberId: string; custom?: string }, taken: (u: string) => boolean, seq: number): string | null {
  const ok = (u: string) => /^[a-z][a-z0-9._-]{2,23}$/.test(u) && !taken(u)
  if (p.pattern === 'custom') { const u = (p.custom ?? '').trim().toLowerCase(); return ok(u) ? u : null }
  if (p.pattern === 'member_id') { const base = p.memberId.toLowerCase().replace(/[^a-z0-9._-]/g, ''); const b = /^[a-z]/.test(base) ? base : 'm' + base; if (ok(b)) return b; for (let i = 2; i < 99; i++) if (ok(b + '-' + i)) return b + '-' + i; return null }
  const head = p.pattern === 'first_number' ? (latin(p.first.split(' ')[0]).slice(0, 10) || p.prefix || 'tk') : (p.prefix || 'tk')
  for (let n = seq; n < seq + 5000; n++) { const u = head + n; if (ok(u)) return u }
  return null
}

/** WhatsApp number check (fictional numbers only in the prototype) */
export const waValid = (ph?: string) => !!ph && /^01[0125][0-9]{8}$/.test(ph)
;(globalThis as unknown as { __tokenOS: unknown }).__tokenOS = { DEFAULT_OPS, SECTIONS, opsOf, validateOps, addressIssuesFor, usernameFor, latin, waValid, showVal }

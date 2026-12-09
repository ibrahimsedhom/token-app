// Central business rules engine. Every screen asks this module; no rule lives in a component.
import type { ActivityKey, Config, EventItem, Member, State, Tx, Booking, BookingStatus, Period, TemplateKey } from '../types'
import { can } from './perm'

export const DEFAULT_CONFIG: Config = {
  values: {
    vespers: 15, meeting: 15, meeting_late: 8, liturgy: 15, bible: 5, special: 5,
    initiative: 20, encourage: 20, monthly: 25, retreat: 50, conference: 30,
    competition: 5, streak4: 20, streak8: 35, streak12: 50, live_comp: 50,
  },
  bibleWeeklyCap: 10,
  annualCap: 4000,
  monthlyExtraCap: 80,
  initiativePerMonth: 2,
  encouragePerMonth: 1,
  retreatPerQuarter: 1,
  meetingCutoff: '19:00',
  withdrawMin: 1000,
  withdrawPerQuarter: 1,
  cashoutPaused: false,
  defaultMinPct: 25,
  budget: { expected: 200000, ceiling: 300000, warn1: 70, warn2: 90 },
  followServantWeeks: 3,
  followAdminWeeks: 4,
  qrSeconds: 45,
  manualFlagThreshold: 3,
  instapayHandle: 'demo.service@instapay',
  instapayName: 'خدمة مدارس الأحد (حساب تجريبي)',
  instapayPhone: '',
  appUrl: 'https://ibrahimsedhom.github.io/token-app/',
  weekRequired: 2,
  streakWeeks: { streak4: 4, streak8: 8, streak12: 12 },
  serviceYearMonth: 9,
  reminderDays: 2,
  payMethods: { cash: true, instapay: true },
  booking: { defaultPayDays: 7, defaultNeedsApproval: true, autoCancelExpired: true, defaultRefund: [{ daysBefore: 30, refundPct: 100 }, { daysBefore: 21, refundPct: 75 }, { daysBefore: 14, refundPct: 50 }, { daysBefore: 0, refundPct: 0 }] },
  defaultCollectors: {},
  templates: {
    invite: 'أهلًا {الاسم} 👋\nحسابك على تطبيق توكن — خدمة كنيسة القديسة دميانة بالهرم جاهز.\n\nرابط التطبيق: {الرابط}\nاسم المستخدم: {المستخدم}\nكلمة السر المؤقتة: {كلمة_السر}\n\nأول ما تدخل هيطلب منك تغيّر كلمة السر. ربنا يباركك.',
    bookingPending: '{الحدث}: {المسؤول} هيراجع الحجز.',
    bookingApproved: '{الحدث}: حجزك اتعتمد. {الباقي}',
    bookingRejected: '{الحدث}: الحجز اترفض — {السبب}. التوكن رجعت لرصيدك.',
    paymentVerified: '{الحدث}: تحويل {المبلغ} جنيه اتأكد. {الباقي}',
    paymentRejected: '{الحدث}: التحويل اترفض — {السبب}. ابعت إثبات صحيح قبل {المهلة}.',
    reminder: '{الحدث}: باقي {المبلغ} جنيه لحد {المهلة}.',
    expired: '{الحدث}: مهلة الدفع خلصت والحجز اتلغى حسب جدول الإلغاء.',
  },
  features: { bible: true, withdraw: true, badges: true },
  soundDefaults: { enabled: true, notification: true, scanner: true, success: true, alerts: true, volume: 0.6, vibrate: true },
  privacy: { memberSelfPhoto: true, servantMemberPhoto: true, guardianConsent: true },
}

/* ---------- runtime settings applied from the admin config ---------- */
const RT = { weekRequired: 2, ms: [4, 8, 12] as number[], yearMonth: 9 }
/** «7م» style time for labels */
export const hm = (t: string) => { const [h, m] = t.split(':').map(Number); const h12 = h % 12 || 12; return `${h12}${m ? ':' + String(m).padStart(2, '0') : ''}${h >= 12 ? 'م' : 'ص'}` }
export const weeksWord = (n: number) => (n >= 3 && n <= 10 ? `${n} أسابيع` : `${n} أسبوع`)
export function applyConfig(c: Config) {
  RT.weekRequired = Math.min(3, Math.max(1, c.weekRequired ?? 2))
  const w = c.streakWeeks ?? { streak4: 4, streak8: 8, streak12: 12 }
  RT.ms = [w.streak4, w.streak8, w.streak12]
  RT.yearMonth = c.serviceYearMonth ?? 9
  // labels follow the configuration everywhere they are shown (rules, wallet, notifications, reports)
  ACTIVITY.streak4.label = 'سلسلة ' + weeksWord(w.streak4); ACTIVITY.streak8.label = 'سلسلة ' + weeksWord(w.streak8); ACTIVITY.streak12.label = 'سلسلة ' + weeksWord(w.streak12)
  ACTIVITY.meeting.label = 'حضور الاجتماع حتى ' + hm(c.meetingCutoff); ACTIVITY.meeting_late.label = 'حضور الاجتماع بعد ' + hm(c.meetingCutoff)
}
export const weekRequired = () => RT.weekRequired
export const milestones = () => RT.ms
export const cycleLen = () => RT.ms[2]
export function milestoneKey(cyc: number): ActivityKey | null { return cyc === RT.ms[0] ? 'streak4' : cyc === RT.ms[1] ? 'streak8' : cyc === RT.ms[2] ? 'streak12' : null }
export function fillTemplate(tpl: string, vars: Record<string, string | number>) { return tpl.replace(/\{([^}]+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m)) }
export const TEMPLATE_VARS: Record<TemplateKey, string[]> = {
  invite: ['الاسم', 'الرابط', 'المستخدم', 'كلمة_السر'], bookingPending: ['الحدث', 'المسؤول'], bookingApproved: ['الحدث', 'الباقي'], bookingRejected: ['الحدث', 'السبب'],
  paymentVerified: ['الحدث', 'المبلغ', 'الباقي'], paymentRejected: ['الحدث', 'السبب', 'المهلة'], reminder: ['الحدث', 'المبلغ', 'المهلة'], expired: ['الحدث'],
}
export const TEMPLATE_LABEL: Record<TemplateKey, string> = { invite: 'رسالة بيانات الدخول (واتساب)', bookingPending: 'الحجز مستني اعتماد', bookingApproved: 'الحجز اتعتمد', bookingRejected: 'الحجز اترفض', paymentVerified: 'التحويل اتأكد', paymentRejected: 'التحويل اترفض', reminder: 'تذكير مهلة الدفع', expired: 'إلغاء لانتهاء المهلة' }

export const ACTIVITY: Record<ActivityKey, { label: string; by: 'qr' | 'servant' | 'score' | 'auto'; extra?: boolean }> = {
  vespers: { label: 'حضور العشية', by: 'qr' },
  meeting: { label: 'حضور الاجتماع حتى 7م', by: 'qr' },
  meeting_late: { label: 'حضور الاجتماع بعد 7م', by: 'qr' },
  liturgy: { label: 'حضور القداس', by: 'qr' },
  bible: { label: 'الكتاب المقدس', by: 'auto' },
  special: { label: 'المشاركة في الاجتماع الخاص', by: 'score' },
  initiative: { label: 'المبادرة في الاجتماع', by: 'score', extra: true },
  encourage: { label: 'شجّع صاحبك الغايب', by: 'servant', extra: true },
  monthly: { label: 'الالتزام لمدة شهر كامل', by: 'auto' },
  retreat: { label: 'الخلوة', by: 'score' },
  conference: { label: 'حضور المؤتمر الروحي', by: 'qr' },
  competition: { label: 'مسابقة عامة (فريق كسبان)', by: 'score', extra: true },
  streak4: { label: 'سلسلة 4 أسابيع', by: 'auto' },
  streak8: { label: 'سلسلة 8 أسابيع', by: 'auto' },
  streak12: { label: 'سلسلة 12 أسبوع', by: 'auto' },
  live_comp: { label: 'جايزة المسابقة المباشرة', by: 'auto', extra: true },
}

export const SCORE_ACTIVITIES: ActivityKey[] = ['initiative', 'special', 'retreat', 'competition']

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending_payment: 'في انتظار الدفع', partially_paid: 'مدفوع جزئي', confirmed: 'مؤكد',
  waitlisted: 'في قايمة الانتظار', cancelled: 'ملغي', refunded: 'اترد', attended: 'حضر', no_show: 'ما حضرش',
}
export const STATUS_TONE: Record<BookingStatus, 'warn' | 'info' | 'ok' | 'mute' | 'err'> = {
  pending_payment: 'warn', partially_paid: 'info', confirmed: 'ok', waitlisted: 'mute',
  cancelled: 'err', refunded: 'err', attended: 'ok', no_show: 'err',
}
export const EVENT_TYPE: Record<string, string> = { trip: 'رحلة', summer: 'مصيف', conference: 'مؤتمر', season: 'موسم' }
export const PERIOD_WEEKS: Record<Period, number> = { '1m': 4, '3m': 13, '6m': 26, custom: 8 }
export const PERIOD_LABEL: Record<Period, string> = { '1m': 'شهر', '3m': '3 شهور', '6m': '6 شهور', custom: 'فترة مخصصة' }
export const PRIORITY_LABEL = { first: 'أسبقية الحجز', attendance: 'نسبة الحضور', balance: 'رصيد التوكن' }

/* ---------- dates ---------- */
export const DAY = 86400000
export function localISO(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
export function parseLocal(s: string) {
  const [d, t = '00:00'] = s.split('T'); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number)
  return new Date(y, m - 1, dd, h, mi)
}
export function addDays(s: string, n: number) { return localISO(new Date(parseLocal(s).getTime() + n * DAY)) }
export function daysBetween(a: string, b: string) { return Math.round((parseLocal(b).getTime() - parseLocal(a).getTime()) / DAY) }
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export function fmtDate(s: string, withDay = false) { const d = parseLocal(s); return (withDay ? WEEKDAYS[d.getDay()] + ' ' : '') + d.getDate() + ' ' + MONTHS[d.getMonth()] }
export function fmtTime(s: string) { const d = parseLocal(s); let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0'); const pm = h >= 12; h = h % 12 || 12; return `${h}:${m}${pm ? 'م' : 'ص'}` }
export function fmtDateTime(s: string) { return fmtDate(s) + '، ' + fmtTime(s) }
export function monthName(i: number) { return MONTHS[i] }
export function weekdayName(i: number) { return WEEKDAYS[i] }
export const n = (x: number) => Math.round(x).toLocaleString('en-US')
export function quarterOf(s: string) { const d = parseLocal(s); return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}` }
export function monthOf(s: string) { return s.slice(0, 7) }

/* ---------- attendance ---------- */
const bitsCount = (b: number) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1)
export const weekCounted = (b: number) => bitsCount(b) >= RT.weekRequired

/** consecutive counted weeks; the current week only adds if it already counts (it can still be completed). */
export function streak(weeks: number[]) {
  let i = weeks.length - 1; let s = 0
  if (weekCounted(weeks[i])) s++
  i--
  for (; i >= 0; i--) { if (weekCounted(weeks[i])) s++; else break }
  return s
}
export function streakInCycle(s: number) { return s === 0 ? 0 : ((s - 1) % RT.ms[2]) + 1 }
/** consecutive fully-absent completed weeks */
export function absentWeeks(weeks: number[]) {
  let c = 0
  for (let i = weeks.length - 2; i >= 0; i--) { if (weeks[i] === 0) c++; else break }
  return c
}
export function attendancePct(weeks: number[], criteria: { vespers: boolean; meeting: boolean; liturgy: boolean }, periodWeeks: number) {
  const mask = (criteria.vespers ? 1 : 0) | (criteria.meeting ? 2 : 0) | (criteria.liturgy ? 4 : 0)
  if (!mask) return 0
  const done = weeks.slice(0, -1).slice(-periodWeeks)
  const per = bitsCount(mask)
  const possible = done.length * per
  const got = done.reduce((a, b) => a + bitsCount(b & mask), 0)
  return possible ? Math.round((got / possible) * 100) : 0
}
export function lastAttendanceWeek(weeks: number[]) { for (let i = weeks.length - 1; i >= 0; i--) if (weeks[i]) return weeks.length - 1 - i; return -1 }
export function meetingKey(time: string, cfg: Config): ActivityKey { return time <= cfg.meetingCutoff ? 'meeting' : 'meeting_late' }
export const SESSION_BIT: Record<string, number> = { vespers: 1, meeting: 2, liturgy: 4 }

/* ---------- wallet ---------- */
export function wallet(ledger: Tx[], withdrawals: { memberId: string; status: string; amount: number }[], memberId: string) {
  let available = 0, spent = 0, earned = 0
  for (const t of ledger) {
    if (t.memberId !== memberId) continue
    available += t.amount
    if (t.kind === 'spend') spent += -t.amount
    if (t.kind === 'refund') spent -= t.amount
    if (t.kind === 'earn' || t.kind === 'opening') earned += t.amount
    if (t.kind === 'reversal') earned += t.amount
  }
  const held = -ledger.filter((t) => t.memberId === memberId && (t.item === 'booking_hold' || t.item === 'booking_release')).reduce((a, t) => a + t.amount, 0)
  const reserved = withdrawals.filter((w) => w.memberId === memberId && w.status === 'pending').reduce((a, w) => a + w.amount, 0) + Math.max(0, held)
  const withdrawn = withdrawals.filter((w) => w.memberId === memberId && w.status === 'approved').reduce((a, w) => a + w.amount, 0)
  return { available, spent: spent + withdrawn, reserved, earned }
}
export function yearEarned(ledger: Tx[], memberId: string, yearStart: string) {
  return ledger.reduce((a, t) => (t.memberId === memberId && t.at >= yearStart && (t.kind === 'earn' || t.kind === 'reversal') ? a + t.amount : a), 0)
}
/* ---------- awards & caps ---------- */
/** set by the token rules engine: versioned amount + rule limits (kept as a hook to avoid an import cycle) */
let RULE_HOOK: ((st: State, memberId: string, activity: ActivityKey, today: string) => { amount: number; block?: string } | null) | null = null
export function setRuleHook(f: typeof RULE_HOOK) { RULE_HOOK = f }
/** sourceRef = the specific occasion (conference id, competition id…): duplicates are detected per source, so two
 *  legitimate activities on the same date are both allowed; without a source the same-day rule applies. */
export function checkAward(st: State, memberId: string, activity: ActivityKey, today: string, sourceRef?: string) {
  const cfg = st.config
  const hk = RULE_HOOK?.(st, memberId, activity, today)
  if (hk?.block) return { ok: false, amount: 0, reason: hk.block }
  const amount = hk ? hk.amount : cfg.values[activity]
  if (hk && amount === 0) return { ok: false, amount: 0, reason: 'قيمة المكافأة في القاعدة صفر (من غير رجوع لقيمة تانية)' }
  const mine = st.ledger.filter((t) => t.memberId === memberId)
  const month = monthOf(today), q = quarterOf(today)
  const yStart = serviceYearStart(today)
  const earnedYear = yearEarned(st.ledger, memberId, yStart)
  if (sourceRef ? mine.some((t) => t.item === activity && t.ref === sourceRef && !t.reversedBy && t.kind === 'earn') : mine.some((t) => t.item === activity && t.at.slice(0, 10) === today.slice(0, 10) && !t.reversedBy && t.kind === 'earn' && !t.ref))
    return { ok: false, amount: 0, reason: sourceRef ? 'خد المكافأة دي عن نفس المناسبة قبل كده' : 'اتسجل له نفس النشاط النهارده قبل كده' }
  if (activity === 'initiative') {
    const c = mine.filter((t) => t.item === 'initiative' && monthOf(t.at) === month && !t.reversedBy).length
    if (c >= cfg.initiativePerMonth) return { ok: false, amount: 0, reason: `وصل لسقف المبادرة (${cfg.initiativePerMonth} في الشهر)` }
  }
  if (activity === 'encourage') {
    const c = mine.filter((t) => t.item === 'encourage' && monthOf(t.at) === month && !t.reversedBy).length
    if (c >= cfg.encouragePerMonth) return { ok: false, amount: 0, reason: 'خد «شجّع صاحبك» الشهر ده' }
  }
  if (activity === 'retreat') {
    const c = mine.filter((t) => t.item === 'retreat' && quarterOf(t.at) === q && !t.reversedBy).length
    if (c >= cfg.retreatPerQuarter) return { ok: false, amount: 0, reason: 'خد الخلوة الربع ده' }
  }
  if (ACTIVITY[activity].extra) {
    const used = mine.filter((t) => ACTIVITY[t.item as ActivityKey]?.extra && monthOf(t.at) === month && t.kind === 'earn' && !t.reversedBy).reduce((a, t) => a + t.amount, 0)
    if (used + amount > cfg.monthlyExtraCap) return { ok: false, amount: 0, reason: `البنود الإضافية الشهر ده وصلت ${used} من ${cfg.monthlyExtraCap}` }
  }
  if (earnedYear >= cfg.annualCap) return { ok: false, amount: 0, reason: 'وصل للسقف السنوي' }
  const allowed = Math.min(amount, cfg.annualCap - earnedYear)
  return { ok: true, amount: allowed, reason: allowed < amount ? `هياخد ${allowed} بس علشان السقف السنوي` : '' }
}

export function serviceYearStart(today: string) {
  const mo = RT.yearMonth - 1
  const d = parseLocal(today); const y = d.getMonth() >= mo ? d.getFullYear() : d.getFullYear() - 1
  return `${y}-${String(mo + 1).padStart(2, '0')}-01T00:00`
}

/* ---------- withdrawals ---------- */
export function withdrawCheck(st: State, memberId: string, amount: number, today: string) {
  const cfg = st.config
  const w = wallet(st.ledger, st.withdrawals, memberId)
  const q = quarterOf(today)
  const thisQ = st.withdrawals.filter((x) => x.memberId === memberId && quarterOf(x.at) === q && (x.status === 'pending' || x.status === 'approved'))
  const base = { available: w.available, min: cfg.withdrawMin, usedThisQuarter: thisQ.length >= cfg.withdrawPerQuarter }
  if (cfg.cashoutPaused) return { ...base, ok: false, reason: 'السحب الكاش واقف مؤقتًا من أمين الخدمة. الصرف في الرحلات شغال عادي.' }
  if (thisQ.length >= cfg.withdrawPerQuarter) return { ...base, ok: false, reason: 'طلبتِ سحب الربع ده. تقدري تطلبي تاني من أول الربع الجاي.' }
  if (w.available < cfg.withdrawMin) return { ...base, ok: false, reason: `محتاجة ${n(cfg.withdrawMin)} توكن على الأقل. رصيدك ${n(w.available)}.` }
  if (amount < cfg.withdrawMin) return { ...base, ok: false, reason: `أقل مبلغ ${n(cfg.withdrawMin)} توكن` }
  if (amount > w.available) return { ...base, ok: false, reason: 'المبلغ أكبر من رصيدك المتاح' }
  return { ...base, ok: true, reason: '' }
}

/* ---------- events & bookings ---------- */
export const ACTIVE: BookingStatus[] = ['pending_payment', 'partially_paid', 'confirmed', 'attended']
export function eligibility(m: Member, e: EventItem) {
  if (!e.cond.on) return { ok: true, pct: 100, need: 0, exception: false, text: 'مفيش شرط حضور للحدث ده' }
  const ex = e.cond.exceptions.find((x) => x.memberId === m.id)
  const weeks = e.cond.period === 'custom' ? e.cond.customWeeks : PERIOD_WEEKS[e.cond.period]
  const pct = attendancePct(m.weeks, e.cond.criteria, weeks)
  if (ex) return { ok: true, pct, need: e.cond.pct, exception: true, text: 'مستثنى من شرط الحضور: ' + ex.reason }
  const ok = pct >= e.cond.pct
  return { ok, pct, need: e.cond.pct, exception: false, text: ok ? `حضورك ${pct}% والمطلوب ${e.cond.pct}%` : `حضورك ${pct}% والمطلوب ${e.cond.pct}%. كمّل حضور وهتوصل.` }
}
export function criteriaText(e: EventItem) {
  const c = e.cond.criteria; const parts = [c.vespers && 'العشية', c.meeting && 'الاجتماع', c.liturgy && 'القداس'].filter(Boolean)
  return parts.join(' و')
}
export function seatsInfo(st: State, e: EventItem, classId?: string) {
  const act = st.bookings.filter((b) => b.eventId === e.id && ACTIVE.includes(b.status))
  const used = act.length
  const waiting = st.bookings.filter((b) => b.eventId === e.id && b.status === 'waitlisted')
  if (e.quota.on && classId) {
    const seats = e.quota.seats[classId] ?? 0
    const usedC = act.filter((b) => st.members.find((m) => m.id === b.memberId)?.classId === classId).length
    const waitC = waiting.filter((b) => st.members.find((m) => m.id === b.memberId)?.classId === classId).length
    return { total: e.capacity, used, left: Math.max(0, Math.min(seats - usedC, e.capacity - used)), classSeats: seats, classUsed: usedC, waiting: waitC }
  }
  return { total: e.capacity, used, left: Math.max(0, e.capacity - used), classSeats: 0, classUsed: 0, waiting: waiting.length }
}
export function quotaSum(e: EventItem) { return Object.values(e.quota.seats).reduce((a, b) => a + b, 0) }
export function minTokens(e: EventItem) { return Math.ceil((e.price * e.minPct) / 100) }
export function refundPctFor(e: EventItem, today: string) {
  const days = daysBetween(today, e.date)
  const steps = [...e.refund].sort((a, b) => b.daysBefore - a.daysBefore)
  for (const s of steps) if (days >= s.daysBefore) return { pct: s.refundPct, days }
  return { pct: 0, days }
}
export function statusFromPayment(b: Pick<Booking, 'cashDue' | 'cashPaid'> & { approval?: Booking['approval'] }): BookingStatus {
  if (b.approval === 'pending') return b.cashPaid > 0 ? 'partially_paid' : 'pending_payment'
  if (b.cashPaid >= b.cashDue) return 'confirmed'
  return b.cashPaid > 0 ? 'partially_paid' : 'pending_payment'
}
export const verifiedPaid = (b: Booking) => b.payments.filter((p) => p.status === 'verified').reduce((a, p) => a + p.amount, 0)
export const submittedPaid = (b: Booking) => b.payments.filter((p) => p.status === 'submitted').reduce((a, p) => a + p.amount, 0)
/** approval routing: 1) assigned collector, 2) authorized backup, 3) Service Admin.
 *  A servant counts only when active, holds the role permission and is explicitly authorized for money. */
export function isFinanceServant(st: State, id: string) {
  const u = st.staff.find((x) => x.id === id)
  return !!u && u.active && u.role === 'servant' && !!u.finance && can('servant', 'approvals.class')
}
export function routeFor(st: State, eventId: string, classId: string): { ids: string[]; level: 'primary' | 'backup' | 'admin' } {
  const e = st.events.find((x) => x.id === eventId)
  const c = e?.collectors?.[classId]
  const ok = (id?: string) => !!id && isFinanceServant(st, id)
  if (c && ok(c.primary)) return { ids: ok(c.backup) && c.backup !== c.primary ? [c.primary, c.backup] : [c.primary], level: 'primary' }
  if (c && ok(c.backup)) return { ids: [c.backup], level: 'backup' }
  const fam = familyOfClass(st, classId)
  const famAdmins = st.staff.filter((x) => x.role === 'admin' && x.active && !x.general && x.finance && x.familyId === fam).map((x) => x.id)
  return { ids: famAdmins.length ? famAdmins : st.staff.filter((x) => x.role === 'admin' && x.active && x.general).map((x) => x.id), level: 'admin' }
}
export function canApprove(st: State, b: Pick<Booking, 'memberId' | 'eventId'>, userId: string) {
  const u = st.staff.find((x) => x.id === userId)
  if (!u || !u.active) return false
  if (u.role === 'admin') {
    if (!can('admin', 'approvals.class')) return false
    if (u.general) return true
    // Family Admins approve money only when explicitly authorized, and only inside their family
    const m = st.members.find((x) => x.id === b.memberId)
    return !!u.finance && !!m && familyOfClass(st, m.classId) === u.familyId
  }
  if (u.role !== 'servant') return false
  const m = st.members.find((x) => x.id === b.memberId); if (!m) return false
  return routeFor(st, b.eventId, m.classId).ids.includes(userId)
}
export function approvalItems(st: State, userId: string) {
  const out: { kind: 'booking' | 'payment'; booking: Booking; paymentId?: string }[] = []
  for (const b of st.bookings) {
    if (!canApprove(st, b, userId)) continue
    if (b.approval === 'pending' && b.status !== 'cancelled' && b.status !== 'refunded') out.push({ kind: 'booking', booking: b })
    for (const p of b.payments) if (p.status === 'submitted' && !['cancelled', 'refunded'].includes(b.status)) out.push({ kind: 'payment', booking: b, paymentId: p.id })
  }
  return out
}
export function duplicateRef(st: State, ref: string, exceptBooking?: string) {
  const r = ref.trim(); if (!r) return null
  for (const b of st.bookings) for (const p of b.payments) if (p.ref && p.ref.trim() === r && b.id !== exceptBooking && p.status !== 'rejected') return b
  return null
}
export function collectorName(st: State, e: EventItem, classId: string) {
  const r = routeFor(st, e.id, classId)
  if (r.level === 'admin') return 'أمين الخدمة'
  return r.ids.map((id) => st.staff.find((x) => x.id === id)!.name).join(' أو ')
}
/** order waitlist by event priority */
export function waitOrder(st: State, e: EventItem, list: Booking[]) {
  const m = (id: string) => st.members.find((x) => x.id === id)!
  return [...list].sort((a, b) => {
    if (e.priority === 'attendance') return attendancePct(m(b.memberId).weeks, { vespers: true, meeting: true, liturgy: true }, 13) - attendancePct(m(a.memberId).weeks, { vespers: true, meeting: true, liturgy: true }, 13) || a.at.localeCompare(b.at)
    if (e.priority === 'balance') return wallet(st.ledger, st.withdrawals, b.memberId).available - wallet(st.ledger, st.withdrawals, a.memberId).available || a.at.localeCompare(b.at)
    return a.at.localeCompare(b.at)
  })
}

/* ---------- budget ---------- */
export function budgetMetrics(st: State, today: string) {
  const ys = serviceYearStart(today)
  let issued = 0, spent = 0, liability = 0
  for (const t of st.ledger) {
    liability += t.amount
    if (t.at >= ys && (t.kind === 'earn' || t.kind === 'reversal')) issued += t.amount
    if (t.at >= ys && t.kind === 'spend') spent += -t.amount
    if (t.at >= ys && t.kind === 'refund') spent -= t.amount
  }
  const approved = st.withdrawals.filter((w) => w.status === 'approved' && w.at >= ys).reduce((a, w) => a + w.amount, 0)
  spent += approved
  const weeksDone = Math.max(1, Math.round(daysBetween(ys, today) / 7))
  const forecast = Math.round((issued / weeksDone) * 48)
  const pct = (issued / st.config.budget.ceiling) * 100
  const fpct = (forecast / st.config.budget.ceiling) * 100
  const level = fpct >= st.config.budget.warn2 || pct >= st.config.budget.warn2 ? 2 : fpct >= st.config.budget.warn1 || pct >= st.config.budget.warn1 ? 1 : 0
  return { issued, spent, liability, forecast, pct, fpct, weeksDone, level }
}

/* ---------- QR ---------- */
export function qrWindow(ms: number, cfg: Config) { return Math.floor(ms / 1000 / cfg.qrSeconds) }
export function qrCode(memberId: string, win: number) {
  let h = 2166136261
  const s = memberId + ':' + win
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return `TKN-${memberId}-${win.toString(36)}-${(h >>> 0).toString(36).slice(0, 5)}`
}
export function parseQr(code: string, ms: number, cfg: Config): { ok: true; memberId: string } | { ok: false; reason: 'invalid' | 'expired' } {
  const m = /^TKN-([a-z0-9]+)-([a-z0-9]+)-([a-z0-9]+)$/.exec(code.trim())
  if (!m) return { ok: false, reason: 'invalid' }
  const win = parseInt(m[2], 36)
  if (qrCode(m[1], win) !== code.trim()) return { ok: false, reason: 'invalid' }
  const cur = qrWindow(ms, cfg)
  if (cur - win > 1) return { ok: false, reason: 'expired' }
  return { ok: true, memberId: m[1] }
}

/* ---------- images: scope + explicit permission for every target ----------
   keys: church.logo | church.cover | family:<id>:logo|cover | class:<id> | event:<id>:cover | event:<id>:gallery
         content:<id> | staff:<id> | member:<id> */
export function canEditImage(st: State, userId: string, key: string): { ok: boolean; why: string } {
  const u = st.staff.find((x) => x.id === userId && x.active); const me = st.members.find((x) => x.id === userId && x.active)
  const no = (why: string) => ({ ok: false, why }); const yes = { ok: true, why: '' }
  const [kind, id] = key.split(/[.:]/)
  if (kind === 'chx' || kind === 'svc') return u?.role === 'super' && u.active && !u.suspended ? yes : no('صور الكنائس والخدمات الجديدة بيديرها مدير النظام')
  if (kind === 'church') return (u?.role === 'super' && u.active) || (u?.role === 'admin' && u.general && churchOfStaff(st, u.id) === DEFAULT_CHURCH && can('admin', 'branding.manage')) ? yes : no('هوية الكنيسة بيديرها الأمين العام بس')
  if (kind === 'family') return u?.role === 'admin' && can('admin', 'branding.manage') && (u.general || !u.familyId || u.familyId === id) ? yes : no('هوية الخدمة بيديرها أمين الخدمة أو الأمين العام')
  if (kind === 'class') return u?.role === 'admin' && can('admin', 'branding.manage') ? yes : no('صور الفصول بيديرها أمين الخدمة')
  if (kind === 'event') return u && can(u.role, 'events.manage') ? yes : no('صور الأحداث بيديرها أمين الخدمة')
  if (kind === 'content') return u && can(u.role, 'content.manage') ? yes : no('المحتوى بيديره أمين الخدمة')
  if (kind === 'staff') {
    const t = st.staff.find((x) => x.id === id); if (!t) return no('مش موجود')
    if (u?.id === id) return yes
    if (u?.role === 'admin' && t.role !== 'admin' && can('admin', 'users.manage')) return yes
    if (u?.role === 'admin' && u.general) return yes
    return no('صورة الخادم بيغيّرها هو أو أمين الخدمة')
  }
  if (kind === 'member') {
    const t = st.members.find((x) => x.id === id); if (!t) return no('مش موجود')
    if (me?.id === id) return st.config.privacy.memberSelfPhoto ? yes : no('سياسة الخصوصية مش سامحة للمخدوم يغيّر صورته')
    if (u?.role === 'admin' && can('admin', 'users.manage')) return yes
    if (u?.role === 'servant' && u.classId === t.classId && can('servant', 'photos.members')) return st.config.privacy.servantMemberPhoto ? yes : no('سياسة الخصوصية مش سامحة للخدام برفع صور المخدومين')
    return no('صور المخدومين لخدام فصلهم والأمين بس')
  }
  return no('هدف غير معروف')
}
export function defaultImage(st: State, key: string): string | undefined {
  const p = key.split(/[.:]/)
  if (p[0] === 'chx') return `gen:church-${p[2]}:${p[1]}`
  if (p[0] === 'svc') return `gen:family-${p[2]}:${p[1]}`
  if (key === 'church.logo') return 'gen:church-logo:1'
  if (key === 'church.cover') return 'gen:church-cover:1'
  if (p[0] === 'family') return `gen:family-${p[2]}:${p[1]}`
  if (p[0] === 'class') return `gen:class:${p[1]}`
  if (p[0] === 'event') { const e = st.events.find((x) => x.id === p[1]); return e ? `gen:event:${e.type}:${e.id}` : undefined }
  if (p[0] === 'content') { const c = st.content.find((x) => x.id === p[1]); return c ? `gen:${c.kind}:${c.id}` : undefined }
  return undefined
}
export function currentImage(st: State, key: string): string | undefined {
  const p = key.split(/[.:]/)
  if (p[0] === 'chx') return (st.churches ?? []).find((c) => c.id === p[1])?.[p[2] as 'logo' | 'cover']
  if (p[0] === 'svc') return (st.services ?? []).find((c) => c.id === p[1])?.[p[2] as 'logo' | 'cover']
  if (p[0] === 'church') return st.org.church[p[1] as 'logo' | 'cover']
  if (p[0] === 'family') return st.org.families.find((f) => f.id === p[1])?.[p[2] as 'logo' | 'cover']
  if (p[0] === 'class') return st.classes.find((c) => c.id === p[1])?.image
  if (p[0] === 'event') return st.events.find((e) => e.id === p[1])?.cover
  if (p[0] === 'content') return st.content.find((c) => c.id === p[1])?.image
  if (p[0] === 'staff') return st.staff.find((x) => x.id === p[1])?.photo
  if (p[0] === 'member') return st.members.find((x) => x.id === p[1])?.photo
  return undefined
}
export const IMG_SHAPE = (key: string): 'avatar' | 'logo' | 'cover' => key.startsWith('member') || key.startsWith('staff') ? 'avatar' : key.endsWith('logo') || key.startsWith('class') ? 'logo' : 'cover'

/* ---------- organizational scope ---------- */
export const familyOfClass = (st: State, classId?: string) => st.classes.find((c) => c.id === classId)?.familyId
export const familyName = (st: State, id?: string) => st.org.families.find((f) => f.id === id)?.name ?? ''
const todayStr = () => localISO(new Date()).slice(0, 10)
export function activeAssignments(st: State, staffId: string) {
  const f = st.staff.find((x) => x.id === staffId)
  const t = todayStr()
  return (f?.assignments ?? []).filter((a) => a.from.slice(0, 10) <= t && (!a.to || a.to.slice(0, 10) >= t) && !st.classes.find((c) => c.id === a.classId)?.archived)
}
export const staffClasses = (st: State, staffId: string) => [...new Set(activeAssignments(st, staffId).map((a) => a.classId))]
export interface Scope { all: boolean; families: string[]; classes: string[]; general: boolean; /** 0.15 Super Admin (system-wide structure) */ super?: boolean; /** 0.15 churches inside the scope */ churches?: string[] }
/* ---------- 0.15 multi-church helpers (isolation) ---------- */
export const DEFAULT_CHURCH = 'ch1'
export const serviceOfFamily = (st: State, familyId?: string) => { const f = st.org.families.find((x) => x.id === familyId); return f?.serviceId ? (st.services ?? []).find((s) => s.id === f.serviceId) : undefined }
export const churchOfFamily = (st: State, familyId?: string) => serviceOfFamily(st, familyId)?.churchId ?? DEFAULT_CHURCH
export const churchOfClass = (st: State, classId?: string) => churchOfFamily(st, familyOfClass(st, classId))
export function churchOfStaff(st: State, staffId: string): string | undefined {
  const u = st.staff.find((x) => x.id === staffId); if (!u) return undefined
  if (u.role === 'super') return undefined
  if (u.churchId) return u.churchId
  const fam = st.org.families.find((f) => f.adminIds.includes(u.id))?.id ?? u.familyId ?? familyOfClass(st, (u.assignments ?? [])[0]?.classId ?? u.classId)
  return churchOfFamily(st, fam)
}
export const churchOfMember = (st: State, memberId: string) => { const m = st.members.find((x) => x.id === memberId); return m ? churchOfClass(st, m.classId) : undefined }
/** families a service admin (or deputy) runs: every family of the services they lead */
export function serviceAdminFamilies(st: State, staffId: string) {
  const svcs = (st.services ?? []).filter((s) => s.status !== 'archived' && s.structure === 'families' && (s.adminIds.includes(staffId) || s.deputyId === staffId)).map((s) => s.id)
  return st.org.families.filter((f) => !f.archived && f.serviceId && svcs.includes(f.serviceId)).map((f) => f.id)
}
export function scopeOf(st: State, userId: string): Scope {
  const u = st.staff.find((x) => x.id === userId)
  const live = st.classes.filter((c) => !c.archived)
  const liveFams = st.org.families.filter((f) => !f.archived)
  if (u?.role === 'super') return { all: true, general: true, super: true, families: liveFams.map((f) => f.id), classes: live.map((c) => c.id), churches: (st.churches ?? []).map((c) => c.id) }
  // a General Admin or a competition official is church-wide inside their own church only (0.15 isolation)
  const church = u ? churchOfStaff(st, u.id) : undefined
  const ownFams = liveFams.filter((f) => churchOfFamily(st, f.id) === church).map((f) => f.id)
  if (u?.role === 'admin' && u.general) return { all: ownFams.length === liveFams.length, general: true, families: ownFams, classes: live.filter((c) => ownFams.includes(c.familyId)).map((c) => c.id), churches: church ? [church] : [] }
  if (u?.role === 'admin') { const fams = [...new Set([...liveFams.filter((f) => f.adminIds.includes(u.id)).map((f) => f.id), ...serviceAdminFamilies(st, u.id)])]; return { all: false, general: false, families: fams, classes: live.filter((c) => fams.includes(c.familyId)).map((c) => c.id), churches: church ? [church] : [] } }
  if (u?.role === 'score') { const fams = st.org.families.filter((f) => churchOfFamily(st, f.id) === church).map((f) => f.id); return { all: fams.length === st.org.families.length, general: false, families: fams, classes: live.filter((c) => fams.includes(c.familyId)).map((c) => c.id), churches: church ? [church] : [] } }
  if (u?.role === 'servant') { const cls = staffClasses(st, u.id); return { all: false, general: false, families: [...new Set(cls.map((c) => familyOfClass(st, c)!))], classes: cls } }
  const m = st.members.find((x) => x.id === userId)
  return { all: false, general: false, families: m ? [familyOfClass(st, m.classId)!] : [], classes: m ? [m.classId] : [] }
}
/** may this General-Admin-level actor act on that person? A General Admin only inside their own church; a Super Admin everywhere */
export function generalOver(st: State, actorId: string, targetId: string) {
  const sc = scopeOf(st, actorId); if (!sc.general) return false
  if (sc.super || sc.all) return true
  const c = st.staff.some((x) => x.id === targetId) ? churchOfStaff(st, targetId) : churchOfMember(st, targetId)
  return !!c && (sc.churches ?? []).includes(c)
}
/** church-independent settings (role templates, operational settings, security policy): Super Admin, or a General Admin while only one church exists */
export function globalAdmin(st: State, actorId: string) { const sc = scopeOf(st, actorId); return !!sc.super || (sc.general && sc.all) }
/** may the actor administer this family as General Admin / Super Admin? */
export function generalOverFamily(st: State, actorId: string, familyId: string) { const sc = scopeOf(st, actorId); return sc.general && (sc.super || sc.families.includes(familyId) || (sc.churches ?? []).includes(churchOfFamily(st, familyId))) }
export const memberInScope = (st: State, userId: string, memberId: string) => { const m = st.members.find((x) => x.id === memberId); const sc = scopeOf(st, userId); return !!m && (sc.all || sc.classes.includes(m.classId)) }
export const staffInScope = (st: State, userId: string, staffId: string) => { const sc = scopeOf(st, userId); if (sc.all) return true; if (sc.general) return generalOver(st, userId, staffId); const f = st.staff.find((x) => x.id === staffId); if (!f) return false; if (f.role === 'admin') return f.id === userId || (!!f.familyId && sc.families.includes(f.familyId)); return staffClasses(st, f.id).some((c) => sc.classes.includes(c)) || (f.assignments ?? []).length === 0 }
export const eventInScope = (st: State, userId: string, e: EventItem) => { const sc = scopeOf(st, userId); return sc.all || !e.familyId || sc.families.includes(e.familyId) }
export const canManageEvent = (st: State, userId: string, e: Pick<EventItem, 'familyId'>) => { const u = st.staff.find((x) => x.id === userId); if (!u || u.role !== 'admin') return false; if (u.general) return true; return !!e.familyId && e.familyId === u.familyId }
/** effective setting for a class: global default unless the family overrides it */
export function cfgFor<K extends keyof NonNullable<import('../types').FamilyOverrides>>(st: State, classId: string | undefined, key: K): NonNullable<NonNullable<import('../types').FamilyOverrides>[K]> {
  const f = st.org.families.find((x) => x.id === familyOfClass(st, classId))
  const o = f?.overrides?.[key]
  if (o !== undefined && o !== null) return o as never
  return (key === 'defaultPayDays' ? st.config.booking.defaultPayDays : (st.config as unknown as Record<string, unknown>)[key]) as never
}
;(globalThis as unknown as { __tokenQR: unknown }).__tokenQR = { qrCode, qrWindow, parseQr }
;(globalThis as unknown as { __tokenCfg: unknown }).__tokenCfg = { DEFAULT_CONFIG }

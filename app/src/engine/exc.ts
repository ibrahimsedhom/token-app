/* Member-level exceptions and the booking eligibility decision. Pure functions: the store and the screens share them. */
import type { State, Member, EventItem, MemberException, ExcConfig, ExcReason } from '../types'
import * as R from './rules'

export const DEFAULT_EXC: ExcConfig = {
  enabled: true, allowAttendance: true, allowTokens: true, allowFullCash: true,
  defaultDuration: 'year', requireReason: true, requireApproval: false, servantRequests: true, bulk: true, eventSpecific: true,
  reminderDays: 14, voluntaryTokens: false, familyApproval: {},
}
export const DEFAULT_REASONS: ExcReason[] = [
  { id: 'r-serve', label: 'يخدم في اجتماع آخر في نفس التوقيت', sensitive: false, active: true },
  { id: 'r-study', label: 'ظروف الدراسة', sensitive: false, active: true },
  { id: 'r-work', label: 'ظروف العمل', sensitive: false, active: true },
  { id: 'r-health', label: 'ظروف صحية', sensitive: true, active: true },
  { id: 'r-family', label: 'ظروف أسرية', sensitive: true, active: true },
  { id: 'r-move', label: 'ظروف انتقال أو سفر', sensitive: false, active: true },
  { id: 'r-admin', label: 'استثناء إداري معتمد', sensitive: false, active: true },
  { id: 'r-other', label: 'سبب آخر', sensitive: true, active: true },
]
export function excCfg(st: State): ExcConfig { return { ...DEFAULT_EXC, ...(st.config.exc ?? {}) } }
/** family setting may require approval even when the church default doesn't; it can never relax a church-wide requirement */
export function needsApproval(st: State, familyId?: string) { const c = excCfg(st); return c.requireApproval || (!!familyId && !!c.familyApproval[familyId]) }

export type ExcLive = 'pending' | 'scheduled' | 'active' | 'expiring' | 'expired' | 'revoked' | 'rejected'
export function excEnd(st: State, x: MemberException): string | undefined {
  if (x.duration === 'year') { const s = R.serviceYearStart(x.from.length > 10 ? x.from : x.from + 'T00:00').slice(0, 10); const y = Number(s.slice(0, 4)) + 1; return `${y}${s.slice(4, 10)}` /* exclusive */ }
  if (x.duration === 'range') return x.to
  if (x.duration === 'event') { const e = st.events.find((v) => v.id === x.eventId); return e?.endDate ?? e?.date }
  return undefined
}
export function excLive(st: State, x: MemberException, today: string): ExcLive {
  if (x.status === 'revoked' || x.status === 'rejected' || x.status === 'pending') return x.status
  const d = today.slice(0, 10)
  if (d < x.from.slice(0, 10)) return 'scheduled'
  const end = excEnd(st, x)
  if (end) {
    const last = x.duration === 'year' ? R.addDays(end + 'T00:00', -1).slice(0, 10) : end.slice(0, 10)
    if (d > last) return 'expired'
    if (R.daysBetween(d + 'T00:00', last + 'T00:00') <= excCfg(st).reminderDays) return 'expiring'
  }
  return 'active'
}
export const EXC_LABEL: Record<ExcLive, string> = { pending: 'مستني اعتماد', scheduled: 'هيبدأ قريب', active: 'شغال', expiring: 'بيخلص قريب', expired: 'خلص', revoked: 'اتلغى', rejected: 'اترفض' }
export const EXC_TONE: Record<ExcLive, 'warn' | 'info' | 'ok' | 'gold' | 'mute' | 'err'> = { pending: 'warn', scheduled: 'info', active: 'ok', expiring: 'gold', expired: 'mute', revoked: 'err', rejected: 'err' }
export const DURATION_LABEL: Record<MemberException['duration'], string> = { manual: 'لحد ما يتلغي', year: 'السنة الخدمية الحالية', range: 'من تاريخ لتاريخ', event: 'حدث معيّن بس' }
export function lastDay(st: State, x: MemberException) { const e = excEnd(st, x); if (!e) return undefined; return x.duration === 'year' ? R.addDays(e + 'T00:00', -1).slice(0, 10) : e.slice(0, 10) }

/** member exceptions that apply right now to this event (event-only exceptions match their event) */
export function applicable(st: State, memberId: string, eventId: string | undefined, today: string) {
  const c = excCfg(st)
  if (!c.enabled) return []
  return st.exceptions.filter((x) => x.memberId === memberId && ['active', 'expiring'].includes(excLive(st, x, today)) && (x.duration !== 'event' || x.eventId === eventId))
}

export interface Check { key: string; label: string; ok: boolean; note: string; exempt?: boolean }
export interface Decision {
  checks: Check[]; ok: boolean; blocker?: Check
  attendance: { ok: boolean; pct: number; need: number; exempt: boolean; byEvent: boolean; text: string }
  tokenExempt: boolean; fullCash: boolean; eventMin: number; effectiveMin: number; voluntary: boolean
  exceptionId?: string; exceptionVersion?: number; waitlist: boolean
}
/** the single eligibility decision used by the event screen, the booking form and the store action */
export function decide(st: State, m: Member, e: EventItem, today: string, opts: { onBehalfBy?: string } = {}): Decision {
  const cfg = excCfg(st)
  const exs = applicable(st, m.id, e.id, today)
  // several exceptions may apply: each exemption counts if any active exception grants it (and the church setting allows it)
  const attEx = cfg.allowAttendance && exs.some((x) => x.attendance)
  const tokEx = cfg.allowTokens && exs.some((x) => x.tokens)
  const cashOk = cfg.allowFullCash && exs.some((x) => x.fullCash)
  const main = exs.find((x) => (x.attendance && attEx) || (x.tokens && tokEx)) ?? undefined
  const evEx = cfg.eventSpecific && e.cond.exceptions.some((x) => x.memberId === m.id)
  const base = R.eligibility(m, e)
  const attOk = !e.cond.on || base.ok || attEx || evEx
  const att = { ok: attOk, pct: base.pct, need: base.need, exempt: e.cond.on && !base.ok && (attEx || evEx), byEvent: evEx && !attEx, text: !e.cond.on ? 'مفيش شرط حضور للحدث ده' : base.ok && !base.exception ? base.text : attEx ? 'شرط الحضور مش مطلوب منك في الحجز ده' : evEx ? 'مستثنى من شرط الحضور للحدث ده' : base.text }
  const eventMin = R.minTokens(e)
  const tokenExempt = tokEx && eventMin > 0
  const effectiveMin = tokenExempt ? 0 : eventMin
  const w = R.wallet(st.ledger, st.withdrawals, m.id)
  const seats = R.seatsInfo(st, e, m.classId)
  const fam = R.familyOfClass(st, m.classId)
  const dupe = st.bookings.some((b) => b.eventId === e.id && b.memberId === m.id && [...R.ACTIVE, 'waitlisted'].includes(b.status))
  const methods = (['cash', 'instapay'] as const).filter((k) => e.methods?.[k] !== false && st.config.payMethods[k] !== false)
  const checks: Check[] = [
    { key: 'account', label: 'الحساب', ok: m.active, note: m.active ? 'شغال' : 'الحساب ده متوقف' },
    { key: 'org', label: 'الأسرة', ok: !e.familyId || fam === e.familyId, note: !e.familyId ? 'مفتوح لكل الكنيسة' : fam === e.familyId ? 'من أسرة الحدث' : 'الحدث ده لأسرة تانية' },
    { key: 'window', label: 'ميعاد الحجز', ok: e.status === 'open' && today.slice(0, 10) <= e.deadline.slice(0, 10), note: e.status === 'soon' ? `بيفتح ${R.fmtDate(e.opensAt!)}` : e.status !== 'open' ? 'الحجز مقفول' : today.slice(0, 10) > e.deadline.slice(0, 10) ? 'آخر موعد للحجز عدّى' : `لحد ${R.fmtDate(e.deadline)}` },
    { key: 'existing', label: 'حجز سابق', ok: !dupe, note: dupe ? (opts.onBehalfBy ? `${m.name} عنده حجز في الحدث ده` : 'عندك حجز في الحدث ده') : 'مفيش' },
    { key: 'attendance', label: 'شرط الحضور', ok: attOk, exempt: att.exempt, note: att.text },
    { key: 'tokens', label: 'أقل توكن', ok: tokenExempt || w.available >= eventMin, exempt: tokenExempt, note: tokenExempt ? 'مش مطلوب توكن في الحجز ده' : w.available >= eventMin ? `${R.n(eventMin)} توكن (${e.minPct}%)` : `محتاج ${R.n(eventMin)} توكن والرصيد ${R.n(w.available)}` },
    { key: 'payment', label: 'طريقة الدفع', ok: methods.length > 0 || (!tokenExempt && e.price - Math.min(w.available, e.price) <= 0), note: methods.length ? methods.map((k) => (k === 'cash' ? 'كاش' : 'InstaPay')).join(' أو ') : 'مفيش طريقة دفع متاحة' },
    { key: 'capacity', label: 'الأماكن', ok: true, note: seats.left > 0 ? `فاضل ${seats.left}${e.quota.on ? ' لفصلك' : ''}` : 'العدد كمل — قايمة انتظار' },
  ]
  if (tokenExempt && !cashOk) { const c = checks.find((x) => x.key === 'tokens')!; c.ok = w.available >= eventMin; c.exempt = false; c.note = 'الدفع كاش بالكامل مش متاح في الإعدادات' }
  const blocker = checks.find((c) => !c.ok)
  return { checks, ok: !blocker, blocker, attendance: att, tokenExempt: tokenExempt && cashOk, fullCash: tokenExempt && cashOk, eventMin, effectiveMin: tokenExempt && cashOk ? 0 : eventMin, voluntary: cfg.voluntaryTokens, exceptionId: main?.id, exceptionVersion: main?.version, waitlist: seats.left <= 0 }
}
export function reasonLabel(st: State, x: MemberException, canSeeSensitive: boolean) {
  const r = st.excReasons.find((v) => v.id === x.reasonId)
  if (!r) return '—'
  return r.sensitive && !canSeeSensitive ? 'سبب خاص (مخفي)' : r.label
}

// test hook: lets automated checks run the real eligibility decision in the browser
;(globalThis as unknown as { __tokenExc: unknown }).__tokenExc = { decide, excLive, applicable, DEFAULT_EXC }

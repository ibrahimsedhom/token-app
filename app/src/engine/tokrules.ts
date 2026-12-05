/* Versioned token reward rules. Every reward-producing module asks this engine for the amount and stores the rule version on the transaction. */
import type { State, TokenRule, ActivityKey, Tx } from '../types'
import * as R from './rules'

export const BASELINE: Partial<Record<ActivityKey, { limits?: TokenRule['limits']; method?: TokenRule['method']; note?: string }>> = {
  vespers: { note: 'مرة في الأسبوع (بتتطبق بعلامة حضور الأسبوع)' }, meeting: { method: 'time', note: 'لحد ميعاد الفصل (7م افتراضي) — مرة في الأسبوع' }, meeting_late: { method: 'time', note: 'بعد ميعاد الفصل — مرة في الأسبوع' },
  liturgy: { note: 'مرة في الأسبوع (بتتطبق بعلامة حضور الأسبوع)' }, bible: { note: '5–10 توكن بسقف 10 في الأسبوع' }, special: {}, initiative: { limits: { month: 2 } }, encourage: { limits: { month: 1 }, note: 'بعد رجوع الصاحب فعلًا' },
  monthly: { limits: { month: 1 } }, retreat: { limits: { quarter: 1 } }, conference: {}, competition: {}, streak4: {}, streak8: {}, streak12: {}, live_comp: { note: 'أقصى جايزة لمسابقة مباشرة واحدة — بتتحسب من البنود الإضافية الشهرية والسقف السنوي' },
}
export function seedRules(values: Record<ActivityKey, number>, from: string): TokenRule[] {
  return (Object.keys(R.ACTIVITY) as ActivityKey[]).map((k) => ({
    id: 'tr-' + k, key: k, name: R.ACTIVITY[k].label, families: [], classes: [], amount: values[k], method: BASELINE[k]?.method ?? 'fixed',
    conditions: BASELINE[k]?.note, from, limits: BASELINE[k]?.limits ?? {}, approval: false, version: 1, status: 'active',
    history: [{ at: from + 'T09:00', by: 'system', what: 'القاعدة الأصلية من متطلبات توكن', version: 1, amount: values[k] }],
  }))
}
const inDate = (r: TokenRule, d: string) => r.from.slice(0, 10) <= d && (!r.to || r.to.slice(0, 10) >= d)
/** the rule that applies to an activity for a class at a date: class-specific beats family-specific beats church-wide */
const level = (r: TokenRule) => (r.classes.length ? 0 : r.families.length ? 1 : 2) // 0 class, 1 family, 2 church-wide
/** deterministic precedence: class-specific → family-specific → church-wide. An explicitly disabled rule wins at its level (no silent fallback). */
export function ruleFor(st: State, key: ActivityKey, classId: string | undefined, at: string): TokenRule | undefined {
  const d = at.slice(0, 10); const fam = classId ? R.familyOfClass(st, classId) : undefined
  const cands = (st.tokenRules ?? []).filter((r) => r.key === key && r.status === 'active' && inDate(r, d))
  const pick = (xs: TokenRule[]) => xs.sort((a, b) => b.from.localeCompare(a.from) || b.version - a.version)[0]
  return pick(cands.filter((r) => classId && r.classes.includes(classId))) ?? pick(cands.filter((r) => fam && r.families.includes(fam) && !r.classes.length)) ?? pick(cands.filter((r) => !r.families.length && !r.classes.length))
}
export function amountFor(st: State, key: ActivityKey, classId: string | undefined, at: string) {
  const r = ruleFor(st, key, classId, at)
  if (r?.disabled) return { amount: 0, rule: r, disabled: true }
  return { amount: r ? r.amount : st.config.values[key], rule: r, disabled: false }
}
const weekStart = (iso: string) => { const x = new Date(iso.slice(0, 10) + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 1) % 7)); return x.toISOString().slice(0, 10) }
/** frequency limits of a rule (counted on non-reversed earn transactions of the same activity) */
export function limitCheck(st: State, memberId: string, rule: TokenRule | undefined, at: string): { ok: boolean; reason: string; used: Record<string, number> } {
  const used: Record<string, number> = {}
  if (!rule) return { ok: true, reason: '', used }
  const mine = st.ledger.filter((t: Tx) => t.memberId === memberId && t.item === rule.key && t.kind === 'earn' && !t.reversedBy)
  const per: [keyof TokenRule['limits'], (t: Tx) => boolean, string][] = [
    ['day', (t) => t.at.slice(0, 10) === at.slice(0, 10), 'اليوم'], ['week', (t) => weekStart(t.at) === weekStart(at), 'الأسبوع'],
    ['month', (t) => t.at.slice(0, 7) === at.slice(0, 7), 'الشهر'], ['quarter', (t) => R.quarterOf(t.at) === R.quarterOf(at), 'الربع'],
    ['year', (t) => t.at >= R.serviceYearStart(at.slice(0, 16)), 'السنة'],
  ]
  for (const [k, f, l] of per) { used[k] = mine.filter(f).length; const lim = rule.limits[k]; if (lim !== undefined && used[k] >= lim) return { ok: false, reason: `وصل لحد القاعدة (${lim} في ${l})`, used } }
  // amount limits (tokens per period) are separate from frequency limits (times per period)
  for (const [k, f, l] of per) { const cap = rule.maxAmount?.[k as 'week']; if (cap === undefined) continue; const sum = mine.filter(f).reduce((s, x) => s + x.amount, 0); used['amount_' + k] = sum; if (sum >= cap) return { ok: false, reason: `وصل لسقف التوكن في القاعدة (${cap} في ${l})`, used } }
  return { ok: true, reason: '', used }
}
/** two active rules for the same activity, same scope and overlapping dates conflict */
/** two active rules for the same activity at the same precedence level conflict when their scopes overlap
 *  (even partially — e.g. {ثانوي, إعدادي} and {ثانوي, شباب}) and their date ranges overlap. Different levels never conflict: precedence decides. */
export function conflicts(st: State, r: TokenRule) {
  const overlap = (a: string[], b: string[]) => a.some((x) => b.includes(x))
  return (st.tokenRules ?? []).filter((x) => {
    if (x.id === r.id || x.status !== 'active' || x.key !== r.key || level(x) !== level(r)) return false
    if (!(x.from <= (r.to ?? '9999') && r.from <= (x.to ?? '9999'))) return false
    return level(r) === 2 || (level(r) === 1 ? overlap(x.families, r.families) : overlap(x.classes, r.classes))
  })
}
/** what a member would get now (simulator) */
export function simulate(st: State, r: TokenRule, memberId: string, at: string) {
  const m = st.members.find((x) => x.id === memberId)
  const scoped = !r.families.length && !r.classes.length ? true : !!m && (r.classes.includes(m.classId) || r.families.includes(R.familyOfClass(st, m.classId)!))
  const lim = limitCheck(st, memberId, r, at)
  const year = R.yearEarned(st.ledger, memberId, R.serviceYearStart(at.slice(0, 16)))
  const room = Math.max(0, st.config.annualCap - year)
  const amount = !scoped || !inDate(r, at.slice(0, 10)) || !lim.ok ? 0 : Math.min(r.amount, room)
  return { amount, scoped, inDate: inDate(r, at.slice(0, 10)), limit: lim, yearEarned: year, room, capped: r.amount > room }
}

R.setRuleHook((st, memberId, activity, today) => {
  if (!st.tokenRules?.length) return null
  const m = st.members.find((x) => x.id === memberId)
  const r = ruleFor(st, activity, m?.classId, today)
  if (!r) return { amount: st.config.values[activity] }
  if (r.disabled) return { amount: 0, block: 'النشاط ده موقوف في قواعد التوكن' }
  const lim = limitCheck(st, memberId, r, today)
  if (!lim.ok) return { amount: 0, block: lim.reason }
  const capLeft = (() => { const cap = r.maxAmount; if (!cap) return Infinity; let left = Infinity; for (const k of Object.keys(cap) as ('week' | 'month' | 'year')[]) { const v = lim.used['amount_' + k] ?? 0; left = Math.min(left, (cap[k] ?? Infinity) - v) } return left })()
  return { amount: Math.max(0, Math.min(r.amount, capLeft)) }
})
;(globalThis as unknown as { __tokenTR: unknown }).__tokenTR = { ruleFor, amountFor, conflicts, limitCheck }

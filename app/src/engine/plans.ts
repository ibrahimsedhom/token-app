/* Bible reading plans: schedule generation, eligibility, progress, and the shared weekly Bible cap */
import type { State, ReadingPlan, PlanItem, Member } from '../types'
import * as R from './rules'

export const PERIOD_AR: Record<ReadingPlan['period'], string> = { daily: 'يومية', weekly: 'أسبوعية', monthly: 'شهرية' }
const addDay = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const addMonth = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10) }
/** item dates: one per day / week / month starting at `from` */
export function itemDates(period: ReadingPlan['period'], from: string, n: number) { return Array.from({ length: n }, (_, i) => period === 'daily' ? addDay(from, i) : period === 'weekly' ? addDay(from, i * 7) : addMonth(from, i)) }
export function itemEnd(p: ReadingPlan, it: PlanItem) { return p.period === 'daily' ? it.date : p.period === 'weekly' ? addDay(it.date, 6) : addDay(addMonth(it.date, 1), -1) }
/** the item to read today (or the latest one that started) */
export function currentItem(p: ReadingPlan, today: string) { return [...p.items].reverse().find((it) => it.date <= today && itemEnd(p, it) >= today) ?? null }
export function planEligible(st: State, p: ReadingPlan, m: Member | undefined) {
  if (!m || !m.active || p.status !== 'active') return false
  if (p.classIds.length) return p.classIds.includes(m.classId)
  const f = R.familyOfClass(st, m.classId); return !!f && p.familyIds.includes(f)
}
export function progressOf(st: State, p: ReadingPlan, memberId: string, today: string) {
  const done = st.planProgress.filter((x) => x.planId === p.id && x.memberId === memberId)
  const due = p.items.filter((it) => it.date <= today)
  const behind = due.filter((it) => !done.some((d) => d.itemId === it.id))
  return { done: done.length, total: p.items.length, due: due.length, behind: behind.length, pct: p.items.length ? Math.round((done.length / p.items.length) * 100) : 0, tokens: done.reduce((a, d) => a + d.tokens, 0) }
}
/** Bible tokens already earned this week (daily Bible question + reading plans share the original weekly cap) */
export function bibleWeek(st: State, memberId: string, nowIso: string) {
  const d0 = nowIso.slice(0, 10); const ws = R.addDays(d0 + 'T00:00', -((new Date(d0 + 'T12:00').getDay() + 1) % 7))
  return st.ledger.filter((t) => t.memberId === memberId && t.item === 'bible' && t.kind === 'earn' && !t.reversedBy && t.at >= ws).reduce((a, t) => a + t.amount, 0)
}
export function planIssues(p: ReadingPlan) {
  const out: string[] = []
  if (!p.title.trim()) out.push('اكتب اسم الخطة')
  if (!p.familyIds.length && !p.classIds.length) out.push('اختار الأسرة أو الفصول')
  if (!p.items.length) out.push('ضيف قراءة واحدة على الأقل')
  p.items.forEach((it, i) => { if (!it.ref.trim()) out.push(`القراءة ${i + 1} من غير شاهد`); if (it.question && (!it.question.text.trim() || it.question.options.filter((o) => o.text.trim()).length < 2 || !it.question.correct.length || it.question.correct.some((c) => !it.question!.options.some((o) => o.id === c && o.text.trim())))) out.push(`سؤال القراءة ${i + 1} ناقص (لازم إجابة نموذجية من الاختيارات)`) })
  return out
}
;(globalThis as unknown as { __tokenPlans: unknown }).__tokenPlans = { itemDates, currentItem, progressOf, bibleWeek, planIssues }

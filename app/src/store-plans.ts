/* Phase C actions: Bible reading plans and pastoral follow-up review */
import type { State, Notice, Tx, ReadingPlan, FollowUp } from './types'
import * as R from './engine/rules'
import * as P from './engine/plans'
import * as O from './engine/org'
import * as TR from './engine/tokrules'
import { hasPerm } from './store-comp'
import * as QT from './engine/qtypes'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface H {
  cur: () => State; mut: (fn: (d: State) => Result) => Result; today: () => string
  addTx: (d: State, t: Omit<Tx, 'id'>) => Tx
  notify: (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => void
  audit: (d: State, action: string, detail: string, flag?: boolean) => void
}
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())

/** who may review follow-ups for a member: family admin in scope, the class admin, or the family's follow-up responsible */
export function canReviewFollow(st: State, memberId: string) {
  const m = st.members.find((x) => x.id === memberId); if (!m || st.role === 'member') return false
  if (st.role === 'admin' && R.memberInScope(st, st.userId, memberId)) return true
  const fam = R.familyOfClass(st, m.classId)!
  return (O.classAdminOf(st, m.classId) === st.userId) || O.structOf(st, fam).responsible?.followups === st.userId || hasPerm(st, 'follow.review', { memberId })
}

/** reminders: once a day after the plan's reminder time, for members who haven't read today's item */
/** pastoral absence alerts (§186): at the family's servant threshold (default 3 weeks) the class servants are notified,
 *  at the admin threshold (default 4) the family admins get an escalation. Never an automatic message to the member or
 *  the guardian. One alert per absence streak and level (tag includes the streak length bucket), so no repeats. */
export function pastoralHousekeeping(d: State): number {
  const now = nowISO(); let k = 0
  for (const m of d.members) {
    if (!m.active || m.graduated) continue
    const w = R.absentWeeks(m.weeks); if (!w) continue
    const sw = R.cfgFor(d, m.classId, 'followServantWeeks'), aw = R.cfgFor(d, m.classId, 'followAdminWeeks')
    const streakTag = `${m.id}:${(m.weeks?.length ?? 0) - w}`
    const send = (to: string, title: string, level: string) => { const tag = `care:${level}:${streakTag}`; if (d.notices.some((x) => x.to === to && x.ref === tag)) return; d.notices.unshift({ id: nid('n'), to, at: now, title, body: `${m.name} — ${w} أسابيع غياب متتالية`, kind: 'system', route: 's-member--' + m.id, read: false, ref: tag } as State['notices'][number]); k++ }
    if (w >= sw) for (const s of d.staff.filter((x) => x.active && !x.suspended && R.staffClasses(d, x.id).includes(m.classId) && x.role !== 'admin')) send(s.id, 'محتاج افتقاد', 'servant')
    if (w >= aw) { const fam = R.familyOfClass(d, m.classId); for (const a of d.org.families.find((f) => f.id === fam)?.adminIds ?? []) send(a, 'تصعيد افتقاد', 'admin') }
  }
  return k
}
export function planHousekeeping(d: State): number {
  const now = nowISO(); const today = now.slice(0, 10); let k = 0
  for (const p of d.plans ?? []) {
    if (p.status !== 'active' || !p.reminders.on || now.slice(11, 16) < p.reminders.time) continue
    const it = P.currentItem(p, today); if (!it) continue
    for (const m of d.members.filter((x) => P.planEligible(d, p, x))) {
      if (d.planProgress.some((x) => x.planId === p.id && x.itemId === it.id && x.memberId === m.id)) continue
      const tag = `plan:${p.id}:${it.id}:${today}`
      if (d.notices.some((x) => x.to === m.id && x.ref === tag)) continue
      d.notices.unshift({ id: nid('n'), to: m.id, at: now, title: 'قراءة النهارده', body: `${p.title}: ${it.ref}`, kind: 'system', route: 'm-plans--' + p.id, read: false, ref: tag } as State['notices'][number]); k++
    }
  }
  return k
}

export function planActions({ cur, mut, addTx, notify, audit }: H) {
  return {
    savePlan: (p: ReadingPlan, activate: boolean): Result => {
      const st = cur(); if (!hasPerm(st, 'plans.manage') || p.familyIds.some((f) => !hasPerm(st, 'plans.manage', { familyId: f })) || p.classIds.some((c) => !hasPerm(st, 'plans.manage', { classId: c }))) return { ok: false, msg: 'مش من صلاحياتك في النطاق ده' }
      const sc = R.scopeOf(st, st.userId)
      if (!sc.all) {
        if (p.familyIds.some((f) => !sc.families.includes(f))) return { ok: false, msg: 'فيه أسرة برا نطاقك' }
        if (p.classIds.some((c) => !sc.classes.includes(c))) return { ok: false, msg: 'فيه فصل برا نطاقك' }
        if (st.role !== 'admin' && p.familyIds.length) return { ok: false, msg: 'خادم الفصل بيعمل خطط لفصوله — خطة الأسرة كلها لأمين الأسرة' }
      }
      // an active plan is validated on every save (editing an already-active plan cannot bypass the model-answer checks)
      if (activate || p.status === 'active') { const iss = P.planIssues(p); if (iss.length) return { ok: false, msg: iss[0], data: iss } }
      const old = p.id ? st.plans.find((x) => x.id === p.id) : undefined
      return mut((d) => {
        const x: ReadingPlan = { ...structuredClone(p), id: p.id || nid('pl'), status: activate ? 'active' : p.status === 'active' ? 'active' : 'draft', by: old?.by ?? d.userId, at: nowISO(), log: [{ at: nowISO(), by: d.userId, what: old ? 'اتعدّلت' : 'اتعملت' }, ...(old?.log ?? [])], to: p.items.length ? P.itemEnd(p, p.items[p.items.length - 1]) : p.to }
        if (old) Object.assign(d.plans.find((y) => y.id === old.id)!, x); else d.plans.unshift(x)
        if (activate && old?.status !== 'active') for (const m of d.members.filter((y) => P.planEligible(d, x, y))) notify(d, m.id, { title: 'خطة قراءة جديدة', body: x.title, kind: 'system', route: 'm-plans--' + x.id })
        audit(d, 'خطة قراءة', `${x.title} — ${x.items.length} قراءة ${P.PERIOD_AR[x.period]}${activate ? ' (مفعّلة)' : ''}`)
        return { ok: true, msg: activate ? 'الخطة اتفعّلت ووصلت للمخدومين' : 'اتحفظت', data: x.id }
      })
    },
    setPlanStatus: (id: string, status: 'active' | 'archived'): Result => {
      const st = cur(); const p = st.plans.find((x) => x.id === id); if (!p) return { ok: false, msg: 'مش موجودة' }
      if (!hasPerm(st, 'plans.manage')) return { ok: false, msg: 'مش من صلاحياتك' }
      if (status === 'active') { const iss = P.planIssues(p); if (iss.length) return { ok: false, msg: iss[0] } }
      return mut((d) => { const x = d.plans.find((y) => y.id === id)!; x.status = status; x.log.unshift({ at: nowISO(), by: d.userId, what: status === 'active' ? 'اتفعّلت' : 'اتأرشفت' }); return { ok: true, msg: status === 'active' ? 'اتفعّلت' : 'اتأرشفت — التقدم والتوكن محفوظين' } })
    },
    /** a reminder from the member profile (§226): staff in scope nudge a member about a plan — a notification only, no tokens */
    remindPlan: (memberId: string, planId: string): Result => {
      const st = cur(); const p = st.plans.find((x) => x.id === planId); const m = st.members.find((x) => x.id === memberId)
      if (!p || !m) return { ok: false, msg: 'مش موجود' }
      if (!(hasPerm(st, 'follow.class', { memberId }) || hasPerm(st, 'plans.manage', { memberId }))) return { ok: false, msg: 'التذكير لخدام الفصل أو مسؤول الخطط بس' }
      if (p.status !== 'active' || !P.planEligible(st, p, m)) return { ok: false, msg: 'الخطة دي مش شغالة للمخدوم ده' }
      return mut((d) => { notify(d, memberId, { title: 'تذكير بخطة القراءة', body: `${p.title} — كمّل قراءاتك`, kind: 'system', route: 'm-plans' }); audit(d, 'تذكير بخطة قراءة', `${m.name} — ${p.title}`); return { ok: true, msg: 'اتبعت تذكير للمخدوم' } })
    },
    /** Smart Practice (§237): records the member's own answer privately; never touches the ledger */
    recordPractice: (qid: string, answer: string[], session: string): Result => {
      const st = cur(); if (st.role !== 'member') return { ok: false, msg: 'التدريب للمخدومين' }
      const q = st.questions.find((x) => x.id === qid); if (!q || q.type === 'poll' || q.archived) return { ok: false, msg: 'السؤال مش متاح للتدريب' }
      return mut((d) => { (d.practice ??= []).push({ id: nid('pr'), memberId: d.userId, qid, at: nowISO(), session, topic: q.category ?? 'عام', correct: QT.isRight(q, answer) === true }); return { ok: true, msg: '' } })
    },
    completePlanItem: (planId: string, itemId: string, answer?: string[]): Result => {
      const st = cur(); const p = st.plans.find((x) => x.id === planId); if (!p) return { ok: false, msg: 'مش موجودة' }
      const m = st.members.find((x) => x.id === st.userId)
      if (st.role !== 'member' || !P.planEligible(st, p, m)) return { ok: false, msg: 'الخطة دي مش ليك' }
      const it = p.items.find((x) => x.id === itemId); if (!it) return { ok: false, msg: 'القراءة مش موجودة' }
      const today = nowISO().slice(0, 10)
      if (it.date > today) return { ok: false, msg: 'القراءة دي لسه ما جاش ميعادها' }
      if (st.planProgress.some((x) => x.planId === planId && x.itemId === itemId && x.memberId === st.userId)) return { ok: false, msg: 'خلّصت القراءة دي قبل كده' }
      if (it.question && !answer?.length) return { ok: false, msg: 'جاوب السؤال الأول' }
      return mut((d) => {
        const correct = it.question ? answer!.length === it.question.correct.length && answer!.every((a) => it.question!.correct.includes(a)) : undefined
        let tokens = 0; let txId: string | undefined; let note = ''
        const late = P.itemEnd(p, it) < today
        if (p.reward && d.config.features.bible !== false && correct !== false && !late) {
          const room = d.config.bibleWeeklyCap - P.bibleWeek(d, d.userId, nowISO())
          const rule = TR.amountFor(d, 'bible', m!.classId, nowISO())
          const yr = d.config.annualCap - R.yearEarned(d.ledger, d.userId, R.serviceYearStart(nowISO()))
          tokens = Math.max(0, Math.min(rule.amount, room, yr))
          if (tokens > 0) txId = addTx(d, { memberId: d.userId, at: nowISO(), item: 'bible', amount: tokens, kind: 'earn', by: 'system', source: `خطة القراءة — ${p.title}: ${it.ref}`, ref: p.id }).id
          else note = room <= 0 ? ` (وصلت لسقف الكتاب المقدس الأسبوعي ${d.config.bibleWeeklyCap})` : ''
        } else if (late) note = ' (اتسجلت متأخرة — من غير توكن)'
        d.planProgress.push({ planId, itemId, memberId: d.userId, at: nowISO(), answer, correct, txId, tokens })
        return { ok: true, msg: correct === false ? `اتسجلت القراءة. الإجابة مش مظبوطة${it.question?.explanation ? ' — ' + it.question.explanation : ''}` : tokens ? `برافو! +${tokens} توكن` : 'اتسجلت القراءة' + note, data: { tokens, correct } }
      })
    },
    reviewFollowUp: (id: string, outcome: 'ok' | 'visit' | 'escalate', note: string): Result => {
      const st = cur(); const f = st.followups.find((x) => x.id === id); if (!f) return { ok: false, msg: 'مش موجود' }
      if (!canReviewFollow(st, f.memberId)) return { ok: false, msg: 'المراجعة لأمين الفصل أو أمين الأسرة أو مسؤول الافتقاد' }
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب ملاحظة المراجعة' }
      return mut((d) => {
        const x = d.followups.find((y) => y.id === id)! as FollowUp; x.review = { by: d.userId, at: nowISO(), outcome, note: note.trim() }
        if (x.by !== d.userId) notify(d, x.by, { title: 'تسجيل افتقاد اتراجع', body: `${d.members.find((m) => m.id === x.memberId)?.name}: ${outcome === 'ok' ? 'تمام' : outcome === 'visit' ? 'محتاج زيارة' : 'اتصعّد'} — ${note.trim()}`, kind: 'follow', route: 's-follow' })
        audit(d, 'مراجعة افتقاد', `${d.members.find((m) => m.id === x.memberId)?.name}: ${outcome}`)
        return { ok: true, msg: 'المراجعة اتسجلت' }
      })
    },
  }
}
export type PlanActions = ReturnType<typeof planActions>

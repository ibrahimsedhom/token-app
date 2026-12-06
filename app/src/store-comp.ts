/* Competition actions for the shared simulated store. Every action re-checks permissions and scope (not only the UI). */
import { respPerms, isProtected } from './engine/perm'
import type { State, Question, Competition, Attempt, Tx, CompConfig, Resp, Notice } from './types'
import * as R from './engine/rules'
import * as C from './engine/comp'
import * as QT from './engine/qtypes'
import { type Perm } from './engine/perm'
import { may, type Ctx } from './engine/authz'
import * as F from './engine/fin'
import { derivedResp } from './engine/org'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())

/** central resolver; pass the resource (family/class/member) for anything that changes data */
export function hasPerm(st: State, p: Perm, ctx?: Ctx) { return may(st, st.userId, p, ctx) }
/** families a staff member may target with competitions */
export function compFamilies(st: State): string[] | 'all' {
  const sc = R.scopeOf(st, st.userId)
  if (sc.general || st.role === 'score') return 'all'
  return sc.families.length ? sc.families : [...new Set(sc.classes.map((c) => R.familyOfClass(st, c)).filter(Boolean) as string[])]
}
export function canTouchComp(st: State, c: Competition) {
  const fams = compFamilies(st)
  if (fams === 'all') return true
  if (!c.familyIds?.length && !c.classIds?.length) return false // church-wide competitions belong to the General Admin / competition team
  const cf = c.familyIds?.length ? c.familyIds : (c.classIds ?? []).map((x) => R.familyOfClass(st, x)!)
  return cf.every((f) => fams.includes(f))
}

/** grade one attempt and write exactly one reward transaction */
export function submitCore(d: State, att: Attempt, at: string, auto: boolean): Result {
  const c = d.competitions.find((x) => x.id === att.compId)
  if (!c) return { ok: false, msg: 'المسابقة مش موجودة' }
  if (att.submittedAt) return { ok: false, msg: 'الإجابات اتسلمت قبل كده' }
  const cfg = C.cfgOf(d)
  const g = C.grade(c.questions, att.answers, cfg)
  att.submittedAt = at; att.auto = auto; att.score = g.score; att.max = g.max; att.pct = g.pct; att.correct = g.correct; att.gradedVersion = c.version
  const already = d.ledger.some((t) => t.memberId === att.memberId && t.item === 'daily_comp' && t.ref === c.id && t.kind === 'earn' && !t.reversedBy)
  const r = already ? { amount: 0, why: 'المكافأة اتسجلت قبل كده' } : C.rewardFor(d, att.memberId, g.pct, cfg, at, R.serviceYearStart(at.slice(0, 16)), d.config.annualCap)
  att.reward = r.amount; att.rewardNote = r.why || undefined
  if (r.amount > 0) {
    const t: Tx = { id: nid('t'), memberId: att.memberId, at, item: 'daily_comp', label: 'المسابقة اليومية: ' + c.title, amount: r.amount, kind: 'earn', by: 'system', source: 'تصحيح تلقائي', ref: c.id }
    d.ledger.push(t); att.txId = t.id
  }
  const showNow = cfg.showScore === 'immediate'
  d.notices.unshift({ id: nid('n'), to: att.memberId, at, kind: 'token', title: auto ? 'إجاباتك اتسلمت تلقائي مع القفل' : 'إجاباتك اتسلمت', body: showNow ? `${g.score} من ${g.max} (${g.pct}%)${r.amount ? ` — كسبت ${r.amount} توكن` : ''}` : 'النتيجة هتظهر بعد قفل المسابقة.', route: 'm-comp', read: false } as Notice)
  return { ok: true, msg: 'اتسلمت', data: { ...g, reward: r.amount, why: r.why } }
}
/** auto-submit unfinished attempts once a competition closes (only when the setting is on) */
export function autoSubmitClosed(d: State): number {
  const cfg = C.cfgOf(d); if (!cfg.autoSubmit) return 0
  const now = C.simNow(d); let k = 0
  d.attempts.filter((a) => !a.submittedAt).forEach((a) => {
    const c = d.competitions.find((x) => x.id === a.compId)
    if (c && ['closed', 'published'].includes(C.liveStatus(c, now))) { submitCore(d, a, `${c.date}T${c.close}:00`, true); k++ }
  })
  return k
}

export function compActions(cur: () => State, mut: (fn: (d: State) => Result) => Result) {
  const audit = (d: State, action: string, detail: string) => d.audit.unshift({ id: nid('l'), at: nowISO(), by: d.userId, action, detail })
  const need = (p: Perm): Result | null => (hasPerm(cur(), p) ? null : { ok: false, msg: 'العملية دي مش ضمن صلاحياتك' })
  /** record-level check (§201): the permission in every family of the competition; a church-wide competition needs a church-wide actor */
  const needC = (p: Perm, c: Competition): Result | null => {
    const st = cur(); const fs = [...new Set([...(c.familyIds ?? []), ...(c.classIds ?? []).map((x) => R.familyOfClass(st, x)).filter(Boolean) as string[]])]
    const ok = fs.length ? fs.every((f) => hasPerm(st, p, { familyId: f })) : hasPerm(st, p) && R.scopeOf(st, st.userId).all
    return ok ? null : { ok: false, msg: 'العملية دي مش ضمن صلاحياتك في نطاق المسابقة دي' }
  }
  const log = (c: Competition, by: string, what: string) => c.log.unshift({ at: nowISO(), by, what })
  return {
    /* ----- question bank ----- */
    saveQuestion: (q: Question, reason = ''): Result => {
      const den = need('comp.manage'); if (den) return den
      // D62 (approved): an unreviewed complete-the-verse question may be saved as a draft; it stays unusable until reviewed and its source approved
      const issues = C.questionIssues(q).filter((m) => m !== QT.REVIEW_MSG); if (issues.length) return { ok: false, msg: issues[0] }
      return mut((d) => {
        const i = d.questions.findIndex((x) => x.id === q.id)
        if (i >= 0) {
          const old = d.questions[i]; const changed = JSON.stringify({ ...old, version: 0, at: '', history: 0 }) !== JSON.stringify({ ...q, version: 0, at: '', history: 0 })
          const { history: _h, ...snap } = old; void _h
          const history = changed ? [{ version: old.version, at: old.at ?? '', by: old.by, text: old.text, type: old.type, reason: reason.trim() || undefined, snap: structuredClone(snap) }, ...(old.history ?? [])].slice(0, 30) : old.history
          d.questions[i] = { ...q, history, version: changed ? old.version + 1 : old.version, at: nowISO(), by: d.userId }
          audit(d, 'تعديل سؤال', `${q.text.slice(0, 40)} — نسخة ${d.questions[i].version}${reason.trim() ? ' — ' + reason.trim() : ''}`)
          return { ok: true, msg: changed ? `اتحفظ (نسخة ${d.questions[i].version}). النتايج القديمة مش هتتغير` : 'مفيش تغيير' }
        }
        const id = nid('q'); d.questions.unshift({ ...q, id, version: 1, bank: true, by: d.userId, at: nowISO() })
        audit(d, 'سؤال جديد', q.text.slice(0, 40))
        return { ok: true, msg: 'السؤال اتضاف لبنك الأسئلة', data: id }
      })
    },
    /** restore an earlier version (§236): the old content becomes a NEW version; history keeps everything, and questions
        already copied into competitions (their snapshots) are never touched */
    restoreQuestion: (id: string, version: number, reason: string): Result => {
      const den = need('comp.manage'); if (den) return den
      const st = cur(); const q = st.questions.find((x) => x.id === id); if (!q) return { ok: false, msg: 'مش موجود' }
      const h = q.history?.find((x) => x.version === version); if (!h) return { ok: false, msg: 'النسخة دي مش موجودة' }
      if (!h.snap) return { ok: false, msg: 'النسخة دي اتحفظت قبل 0.13 من غير تفاصيلها — مينفعش ترجع' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب الاسترجاع' }
      const issues = C.questionIssues({ ...h.snap, id } as Question); if (issues.length) return { ok: false, msg: 'النسخة القديمة فيها مشكلة: ' + issues[0] }
      return mut((d) => { const i = d.questions.findIndex((x) => x.id === id); const old = d.questions[i]; const { history: _h, ...snap } = old; void _h
        const history = [{ version: old.version, at: old.at ?? '', by: old.by, text: old.text, type: old.type, reason: 'قبل استرجاع نسخة ' + version, snap: structuredClone(snap) }, ...(old.history ?? [])].slice(0, 30)
        d.questions[i] = { ...structuredClone(h.snap!), id, history, version: old.version + 1, at: nowISO(), by: d.userId, archived: old.archived }
        audit(d, 'استرجاع نسخة سؤال', `${old.text.slice(0, 40)} — نسخة ${version} رجعت كنسخة ${old.version + 1} — ${reason.trim()}`)
        return { ok: true, msg: `نسخة ${version} رجعت كنسخة جديدة رقم ${old.version + 1}` } })
    },
    archiveQuestion: (id: string, archived: boolean): Result => {
      const den = need('comp.manage'); if (den) return den
      return mut((d) => { const q = d.questions.find((x) => x.id === id); if (!q) return { ok: false, msg: 'مش موجود' }; q.archived = archived; audit(d, archived ? 'أرشفة سؤال' : 'استرجاع سؤال', q.text.slice(0, 40)); return { ok: true, msg: archived ? 'اتأرشف' : 'رجع' } })
    },
    duplicateQuestion: (id: string): Result => {
      const den = need('comp.manage'); if (den) return den
      return mut((d) => { const q = d.questions.find((x) => x.id === id); if (!q) return { ok: false, msg: 'مش موجود' }; const nq = { ...structuredClone(q), id: nid('q'), version: 1, text: q.text + ' (نسخة)', at: nowISO(), by: d.userId }; d.questions.unshift(nq); return { ok: true, msg: 'اتعمل نسخة', data: nq.id } })
    },
    importQuestions: (qs: Question[]): Result => {
      const den = need('comp.import'); if (den) return den
      const iss = (q: Question) => C.questionIssues(q).filter((m) => m !== QT.REVIEW_MSG) // an unreviewed verse enters the bank flagged, never usable until reviewed
      const bad = qs.map(iss).findIndex((x) => x.length)
      if (bad >= 0) return { ok: false, msg: `السؤال ${bad + 1}: ${iss(qs[bad])[0]}` }
      if (!qs.length) return { ok: false, msg: 'مفيش أسئلة' }
      return mut((d) => { const ids = qs.map((q) => { const id = nid('q'); d.questions.unshift({ ...q, id, version: 1, bank: true, by: d.userId, at: nowISO() }); return id }); audit(d, 'استيراد أسئلة', `${qs.length} سؤال`); return { ok: true, msg: `${qs.length} سؤال اتضافوا لبنك الأسئلة`, data: ids } })
    },
    /* ----- competitions ----- */
    saveCompetition: (c: Competition, intent: 'draft' | 'schedule'): Result => {
      const st = cur(); const den = need('comp.manage'); if (den) return den
      // destination families and, when editing, the stored record's families must both be authorized (no moving a competition out of or into another family)
      { const old = st.competitions.find((x) => x.id === c.id); const d2 = needC('comp.manage', c) ?? (old ? needC('comp.manage', old) : null); if (d2) return d2 }
      if (!c.title.trim()) return { ok: false, msg: 'اكتب عنوان المسابقة' }
      if (!canTouchComp(st, c)) return { ok: false, msg: 'الجمهور برّه نطاقك. اختار أسرتك أو فصولك' }
      const existing = st.competitions.find((x) => x.id === c.id)
      if (existing && st.attempts.some((a) => a.compId === c.id)) return { ok: false, msg: 'فيه مشاركات في المسابقة دي. التعديل بيبقى بإعادة التصحيح بس' }
      const cfg = C.cfgOf(st)
      let status: Competition['status'] = 'draft'
      if (intent === 'schedule') {
        const issues = C.compIssues(c, cfg); if (issues.length) return { ok: false, msg: 'مينفعش تتجدول: ' + issues[0] }
        { const pv = c.questions.flatMap((q) => QT.publishIssues(q, QT.sourcesOf(st.config))); if (pv.length) return { ok: false, msg: 'مينفعش تتجدول: ' + pv[0] } }
        if (c.date < C.dateOf(C.simNow(st))) return { ok: false, msg: 'اليوم ده عدّى' }
        const clash = st.competitions.find((x) => x.id !== c.id && x.date === c.date && ['scheduled', 'review'].includes(x.status) && x.open < c.close && c.open < x.close && overlap(st, x, c))
        if (clash) return { ok: false, msg: `فيه تعارض مع «${clash.title}» في نفس اليوم والميعاد لنفس الجمهور` }
        status = hasPerm(st, 'comp.publish') && !cfg.approval ? 'scheduled' : 'review'
      }
      return mut((d) => {
        const at = nowISO()
        const next: Competition = { ...structuredClone(c), status, by: d.userId, at, version: existing ? existing.version : 1, log: existing ? existing.log : [] }
        log(next, d.userId, status === 'scheduled' ? 'اتجدولت' : status === 'review' ? 'اتبعتت للمراجعة' : existing ? 'اتعدلت المسودة' : 'اتعملت مسودة')
        if (existing) d.competitions[d.competitions.findIndex((x) => x.id === c.id)] = next
        else { next.id = nid('cp'); next.owner = d.userId; d.competitions.unshift(next) }
        audit(d, 'مسابقة', `${next.title} — ${C.STATUS_AR[status]} (${next.date})`)
        if (status === 'review') d.staff.filter((x) => x.active && (x.role === 'admin' || (x.resp ?? []).includes('comp_publish'))).slice(0, 4).forEach((x) => d.notices.unshift({ id: nid('n'), to: x.id, at, kind: 'system', title: 'مسابقة مستنية مراجعة', body: `${next.title} — ${R.fmtDate(next.date)}`, route: 'c-home', read: false } as Notice))
        return { ok: true, msg: status === 'scheduled' ? `اتجدولت ليوم ${R.fmtDate(next.date)} وهتفتح لوحدها ${R.hm(next.open)}` : status === 'review' ? 'اتبعتت للمراجعة قبل النشر' : 'المسودة اتحفظت', data: next.id }
      })
    },
    approveCompetition: (id: string): Result => {
      const den = need('comp.approve'); if (den) return den
      const st = cur(); const c = st.competitions.find((x) => x.id === id); if (!c || c.status !== 'review') return { ok: false, msg: 'مش مستنية مراجعة' }
      { const d2 = needC('comp.approve', c); if (d2) return d2 }
      const issues = C.compIssues(c, C.cfgOf(st)); if (issues.length) return { ok: false, msg: issues[0] }
      return mut((d) => { const x = d.competitions.find((y) => y.id === id)!; x.status = 'scheduled'; log(x, d.userId, 'اتراجعت واتجدولت'); audit(d, 'اعتماد مسابقة', x.title); return { ok: true, msg: 'اتجدولت' } })
    },
    setCompStatus: (id: string, status: 'cancelled' | 'archived' | 'draft', reason = ''): Result => {
      const st = cur(); const c = st.competitions.find((x) => x.id === id); if (!c) return { ok: false, msg: 'مش موجودة' }
      const den = need(status === 'draft' ? 'comp.manage' : 'comp.publish'); if (den) return den
      if (!canTouchComp(st, c)) return { ok: false, msg: 'برّه نطاقك' }
      const live = C.liveStatus(c, C.simNow(st))
      if (status === 'cancelled' && ['closed', 'published'].includes(live)) return { ok: false, msg: 'المسابقة اتقفلت. تقدر تأرشفها بس' }
      if (status === 'draft' && st.attempts.some((a) => a.compId === id)) return { ok: false, msg: 'فيه مشاركات. مينفعش ترجع مسودة' }
      return mut((d) => { const x = d.competitions.find((y) => y.id === id)!; x.status = status; log(x, d.userId, { cancelled: 'اتلغت', archived: 'اتأرشفت', draft: 'رجعت مسودة' }[status] + (reason ? ': ' + reason : '')); audit(d, 'مسابقة', `${x.title} — ${{ cancelled: 'إلغاء', archived: 'أرشفة', draft: 'رجوع لمسودة' }[status]}`); return { ok: true, msg: { cancelled: 'اتلغت', archived: 'اتأرشفت', draft: 'رجعت مسودة' }[status] } })
    },
    deleteCompetition: (id: string): Result => {
      const st = cur(); const den = need('comp.manage'); if (den) return den
      const c = st.competitions.find((x) => x.id === id); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const d2 = needC('comp.manage', c); if (d2) return d2 }
      if (c.status !== 'draft') return { ok: false, msg: 'المسح للمسودات بس. المجدولة بتتلغي أو تتأرشف' }
      if (st.attempts.some((a) => a.compId === id)) return { ok: false, msg: 'فيه مشاركات' }
      if (!canTouchComp(st, c)) return { ok: false, msg: 'برّه نطاقك' }
      return mut((d) => { d.competitions = d.competitions.filter((x) => x.id !== id); audit(d, 'مسح مسودة مسابقة', c.title); return { ok: true, msg: 'المسودة اتمسحت' } })
    },
    duplicateCompetition: (id: string, date: string): Result => {
      const st = cur(); const den = need('comp.manage'); if (den) return den
      const c = st.competitions.find((x) => x.id === id); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const d2 = needC('comp.manage', c); if (d2) return d2 }
      return mut((d) => { const x: Competition = { ...structuredClone(c), id: nid('cp'), date, status: 'draft', resultsPublished: false, version: 1, owner: d.userId, by: d.userId, at: nowISO(), log: [{ at: nowISO(), by: d.userId, what: 'نسخة من ' + c.title }] }; d.competitions.unshift(x); audit(d, 'نسخ مسابقة', `${c.title} ← ${date}`); return { ok: true, msg: 'اتعملت مسودة جديدة ليوم ' + R.fmtDate(date), data: x.id } })
    },
    /** bulk: fill missing days with drafts from the bank (never auto-schedules; a human reviews first) */
    fillDays: (dates: string[], perComp: number, familyIds?: string[]): Result => {
      const st = cur(); const den = need('comp.manage'); if (den) return den
      const bank = st.questions.filter((q) => q.bank && !q.archived && !C.questionIssues(q).length)
      if (bank.length < perComp) return { ok: false, msg: `بنك الأسئلة فيه ${bank.length} سؤال صالح بس` }
      if (!dates.length) return { ok: false, msg: 'اختار الأيام' }
      const cfg = C.cfgOf(st)
      const fam1 = familyIds?.length === 1 ? st.config.famComp?.[familyIds[0]] : undefined
      return mut((d) => {
        dates.forEach((date, i) => {
          const qs = C.shuffled(bank, date + i).slice(0, perComp).map((q) => structuredClone(q))
          d.competitions.unshift({ id: nid('cp'), title: 'مسابقة ' + R.fmtDate(date), desc: 'أسئلة من بنك الأسئلة. راجعها قبل الجدولة.', subject: 'الكتاب المقدس', questions: qs, date, open: fam1?.dailyOpen ?? cfg.open, close: fam1?.dailyClose ?? cfg.close, attempts: cfg.attempts, status: 'draft', familyIds, owner: d.userId, by: d.userId, at: nowISO(), version: 1, log: [{ at: nowISO(), by: d.userId, what: 'مسودة من جدولة بالجملة' }], cover: `gen:event:conference:${date}` })
        })
        audit(d, 'جدولة بالجملة', `${dates.length} مسودة`)
        return { ok: true, msg: `${dates.length} مسودة اتعملت. راجعها وجدولها` }
      })
    },
    /* ----- member attempt ----- */
    startAttempt: (compId: string): Result => {
      const st = cur(); if (st.role !== 'member' || !hasPerm(st, 'comp.take')) return { ok: false, msg: 'المشاركة للمخدومين بس' }
      const c = st.competitions.find((x) => x.id === compId); if (!c) return { ok: false, msg: 'مش موجودة' }
      const now = C.simNow(st); const live = C.liveStatus(c, now)
      if (live !== 'active') return { ok: false, msg: live === 'scheduled' ? `المسابقة بتفتح ${R.hm(c.open)}` : 'المسابقة مش متاحة دلوقتي' }
      if (!C.eligible(st, c, st.userId)) return { ok: false, msg: 'المسابقة دي مش لفصلك' }
      const mine = st.attempts.filter((a) => a.compId === compId && a.memberId === st.userId)
      const open = mine.find((a) => !a.submittedAt)
      if (open) return C.cfgOf(st).resume ? { ok: true, msg: 'كمّل من مكانك', data: open.id } : { ok: false, msg: 'المحاولة اتقفلت' }
      if (mine.length >= c.attempts) return { ok: false, msg: `خلصت المحاولات (${c.attempts})` }
      const cfg = C.cfgOf(st)
      return mut((d) => {
        const ids = c.questions.map((q) => q.id)
        const a: Attempt = { id: nid('ca'), compId, memberId: d.userId, answers: {}, order: cfg.shuffleQ ? C.shuffled(ids, d.userId + compId + mine.length) : ids, startedAt: now }
        d.attempts.push(a); return { ok: true, msg: 'بالتوفيق', data: a.id }
      })
    },
    saveAnswer: (attemptId: string, qid: string, ans: string[]): Result => {
      const st = cur(); const a = st.attempts.find((x) => x.id === attemptId)
      if (!a || a.memberId !== st.userId) return { ok: false, msg: 'مش متاح' }
      if (a.submittedAt) return { ok: false, msg: 'الإجابات اتسلمت' }
      const c = st.competitions.find((x) => x.id === a.compId)!
      if (C.liveStatus(c, C.simNow(st)) !== 'active') return { ok: false, msg: 'المسابقة اتقفلت' }
      if (!c.questions.some((q) => q.id === qid)) return { ok: false, msg: 'سؤال مش موجود' }
      if (ans.length > 12 || ans.some((x) => typeof x !== 'string' || x.length > 200)) return { ok: false, msg: 'إجابة مش صالحة' }
      if (!C.cfgOf(st).change && a.answers[qid]?.length) return { ok: false, msg: 'تغيير الإجابة مقفول' }
      return mut((d) => { const x = d.attempts.find((y) => y.id === attemptId)!; x.answers[qid] = ans; x.savedAt = C.simNow(d); return { ok: true, msg: 'اتحفظ' } })
    },
    submitAttempt: (attemptId: string): Result => {
      const st = cur(); const a = st.attempts.find((x) => x.id === attemptId)
      if (!a || a.memberId !== st.userId) return { ok: false, msg: 'مش متاح' }
      if (a.submittedAt) return { ok: false, msg: 'الإجابات اتسلمت قبل كده' }
      const c = st.competitions.find((x) => x.id === a.compId)!
      const now = C.simNow(st)
      if (C.liveStatus(c, now) !== 'active') return { ok: false, msg: 'الوقت خلص. التسليم المتأخر مش مسموح' }
      if (!C.eligible(st, c, st.userId)) return { ok: false, msg: 'مش مسموح' }
      return mut((d) => { const x = d.attempts.find((y) => y.id === attemptId)!; const r = submitCore(d, x, now, false); if (r.ok) d.audit.unshift({ id: nid('l'), at: nowISO(), by: d.userId, action: 'تسليم مسابقة', detail: `${c.title} — ${x.score}/${x.max}${x.reward ? ` — ${x.reward} توكن` : ''}` }); return r })
    },
    publishResults: (compId: string): Result => {
      const den = need('comp.results.publish'); if (den) return den
      const st = cur(); const c = st.competitions.find((x) => x.id === compId); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const d2 = needC('comp.results.publish', c); if (d2) return d2 }
      if (C.liveStatus(c, C.simNow(st)) !== 'closed') return { ok: false, msg: 'النتايج بتتنشر بعد القفل' }
      return mut((d) => {
        autoSubmitClosed(d)
        const x = d.competitions.find((y) => y.id === compId)!; x.resultsPublished = true; log(x, d.userId, 'النتايج اتنشرت')
        d.attempts.filter((a) => a.compId === compId && a.submittedAt).forEach((a) => d.notices.unshift({ id: nid('n'), to: a.memberId, at: nowISO(), kind: 'token', title: 'نتيجة ' + x.title, body: `${a.score} من ${a.max}${a.reward ? ` — ${a.reward} توكن` : ''}`, route: 'm-comps', read: false } as Notice))
        audit(d, 'نشر نتايج مسابقة', x.title); return { ok: true, msg: 'النتايج اتنشرت واتبعت إشعار للمشاركين' }
      })
    },
    /** change a model answer after submissions: bump version, regrade everyone, adjust rewards with reversal + new earn (append-only) */
    regrade: (compId: string, qid: string, correct: string[], reason: string): Result => {
      const den = need('comp.regrade'); if (den) return den
      const st = cur(); const c = st.competitions.find((x) => x.id === compId); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const d2 = needC('comp.regrade', c); if (d2) return d2 }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب إعادة التصحيح' }
      const q = c.questions.find((x) => x.id === qid); if (!q) return { ok: false, msg: 'سؤال مش موجود' }
      const issues = C.questionIssues({ ...q, correct }); if (issues.length) return { ok: false, msg: issues[0] }
      return mut((d) => {
        const x = d.competitions.find((y) => y.id === compId)!; const qq = x.questions.find((y) => y.id === qid)!
        qq.correct = correct; qq.version += 1; x.version += 1
        const cfg = C.cfgOf(d); let changed = 0, delta = 0
        d.attempts.filter((a) => a.compId === compId && a.submittedAt).forEach((a) => {
          const g = C.grade(x.questions, a.answers, cfg)
          const old = a.reward ?? 0
          const at = nowISO()
          // reverse the old reward, then compute the new one against the caps without it
          const oldTx = a.txId ? d.ledger.find((t) => t.id === a.txId) : undefined
          if (oldTx && !oldTx.reversedBy) F.reverseExact(d, oldTx.id, 'إعادة تصحيح المسابقة اليومية: ' + reason, d.userId, { source: 'المسابقة اليومية' })
          const r = C.rewardFor(d, a.memberId, g.pct, cfg, a.submittedAt!, R.serviceYearStart(a.submittedAt!.slice(0, 16)), d.config.annualCap)
          a.score = g.score; a.max = g.max; a.pct = g.pct; a.correct = g.correct; a.gradedVersion = x.version; a.reward = r.amount; a.txId = undefined
          if (r.amount > 0) { const t: Tx = { id: nid('t'), memberId: a.memberId, at, item: 'daily_comp', label: 'المسابقة اليومية: ' + x.title + ' (بعد إعادة التصحيح)', amount: r.amount, kind: 'earn', by: 'system', source: 'إعادة تصحيح', ref: x.id }; d.ledger.push(t); a.txId = t.id }
          if (r.amount !== old) { changed++; delta += r.amount - old; d.notices.unshift({ id: nid('n'), to: a.memberId, at, kind: 'token', title: 'نتيجة ' + x.title + ' اتعدلت', body: `بعد مراجعة إجابة سؤال: ${a.score} من ${a.max}`, route: 'm-comps', read: false } as Notice) }
        })
        log(x, d.userId, `إعادة تصحيح سؤال (نسخة ${qq.version}): ${reason}`)
        audit(d, 'إعادة تصحيح', `${x.title} — ${changed} نتيجة اتغيرت (${delta >= 0 ? '+' : ''}${delta} توكن) — ${reason}`)
        return { ok: true, msg: `اتصححت تاني. ${changed} نتيجة اتغيرت`, data: { changed, delta } }
      })
    },
    updateCompConfig: (p: Partial<CompConfig>): Result => {
      const den = need('comp.settings'); if (den) return den
      const st = cur(); if (!R.scopeOf(st, st.userId).general) return { ok: false, msg: 'الإعدادات العامة للمسابقات من أمين عام الخدمة' }
      const next = { ...C.cfgOf(st), ...p }
      if (next.open >= next.close) return { ok: false, msg: 'ميعاد القفل لازم يكون بعد ميعاد الفتح' }
      if (next.maxReward < 0 || next.weeklyCap < next.dailyCap || next.monthlyCap < next.weeklyCap) return { ok: false, msg: 'السقوف لازم تكون: اليوم ≤ الأسبوع ≤ الشهر' }
      if (!next.days.length) return { ok: false, msg: 'اختار يوم واحد على الأقل' }
      return mut((d) => { const before = C.cfgOf(d); d.config.comp = next; const diff = (Object.keys(p) as (keyof CompConfig)[]).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(next[k])); audit(d, 'إعدادات المسابقات', diff.join('، ') || 'مفيش تغيير'); return { ok: true, msg: 'الإعدادات اتحفظت. المسابقات الجاية هتمشي عليها' } })
    },
    setClock: (offsetMin: number): Result => mut((d) => { d.clockOffsetMin = offsetMin; const k = autoSubmitClosed(d); return { ok: true, msg: offsetMin ? 'الساعة التجريبية اتغيرت' + (k ? ` — ${k} محاولة اتسلمت تلقائي` : '') : 'رجعت للساعة الحقيقية' } }),
    setResp: (staffId: string, resp: Resp[]): Result => {
      const st = cur()
      if (!hasPerm(st, 'users.manage')) return { ok: false, msg: 'العملية دي مش ضمن صلاحياتك' }
      if (staffId === st.userId) return { ok: false, msg: 'مش هتقدر تدّي نفسك صلاحيات' }
      if (!R.staffInScope(st, st.userId, staffId)) return { ok: false, msg: 'الخادم ده برّه أسرتك' }
      const f = st.staff.find((x) => x.id === staffId); if (!f || f.role === 'admin') return { ok: false, msg: 'المسؤوليات للخدام' }
      const GRANTABLE = ['competitions', 'comp_publish', 'comp_host', 'comp_results', 'comp_regrade', 'exceptions']
      if (resp.some((r) => !GRANTABLE.includes(r) && !(st.config.customResp ?? []).some((c) => c.id === r && c.active))) return { ok: false, msg: 'مسؤولية مش معروفة' }
      // delegation (§202): a family admin may only add a bundle whose permissions he holds himself in that servant's families, never protected ones
      if (!R.scopeOf(st, st.userId).general) {
        const added = resp.filter((r) => !(f.resp ?? []).includes(r)); const fams = R.scopeOf(st, staffId).families
        for (const r of added) { const ps = respPerms(r); if (ps.some(isProtected)) return { ok: false, msg: 'المسؤولية دي فيها صلاحيات محمية — يمنحها أمين عام الخدمة بس' }
          const miss = ps.filter((p) => !fams.every((fm) => hasPerm(st, p as Perm, { familyId: fm }))); if (miss.length) return { ok: false, msg: 'مينفعش تدّي مسؤولية فيها صلاحيات مش عندك في نفس النطاق' } }
      }
      return mut((d) => { const x = d.staff.find((y) => y.id === staffId)!; const before = x.resp ?? []; x.resp = resp; audit(d, 'تغيير مسؤوليات', `${x.name}: ${before.join('، ') || 'من غير'} ← ${resp.join('، ') || 'من غير'}`); return { ok: true, msg: 'المسؤوليات اتحدثت' } })
    },
  }
}
function overlap(st: State, a: Competition, b: Competition) {
  const famsOf = (c: Competition) => c.classIds?.length ? c.classIds.map((x) => R.familyOfClass(st, x)) : c.familyIds?.length ? c.familyIds : null
  const fa = famsOf(a), fb = famsOf(b)
  if (!fa || !fb) return true
  return fa.some((f) => fb.includes(f))
}
export type CompActions = ReturnType<typeof compActions>

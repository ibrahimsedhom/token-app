/* TOKEN Live actions. The run is a single record; every answer is validated against the projected phase at the moment it arrives.
   Rewards go through the token rules engine at publish time, once per participant per competition. */
import type { State, Notice, Tx, LiveComp, FamComp } from './types'
import * as R from './engine/rules'
import * as L from './engine/live'
import * as SC from './engine/smartcomp'
import { hasPerm } from './store-comp'
import * as F from './engine/fin'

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
const log = (d: State, c: LiveComp, what: string) => c.log.unshift({ at: nowISO(), by: d.userId, what })

export const DEFAULT_FAM: FamComp = { daily: true, live: true, liveTime: 20, liveReward: 30, liveParticipation: 5, celebrate: true, sims: true }
export const famCompOf = (st: State, fid: string): FamComp => ({ ...DEFAULT_FAM, ...(st.config.famComp?.[fid] ?? {}) })

/** finish a run whose last question passed: grade and freeze results (no tokens yet) */
function settle(d: State, c: LiveComp, now: number) {
  c.results = L.grade(d, c); c.status = 'finished'; if (c.run) c.run.endedAt = now
  log(d, c, `خلصت — ${c.results.filter((r) => !r.sim).length} مشارك حقيقي و${c.results.filter((r) => r.sim).length} تجريبي`)
}
/** status sync shared by the housekeeping tick and the screens */
export function liveHousekeeping(d: State): number {
  const now = L.clockNow(d); let k = 0
  for (const c of d.live ?? []) {
    if (!c.room?.code && ['scheduled', 'approved', 'waiting', 'countdown', 'live', 'paused'].includes(c.status)) { c.room = { ...(c.room ?? {}), code: L.newRoomCode(d, c) } as LiveComp['room']; k++ }
    if (c.status === 'scheduled' && now >= L.epochOf(c.startAt) - c.waitMin * 60000) { c.status = 'waiting'; log(d, c, 'غرفة الانتظار اتفتحت تلقائي'); k++ }
    if (c.status === 'waiting' && !c.run && c.mode === 'auto' && now >= L.epochOf(c.startAt) && d.liveJoins.some((j) => j.compId === c.id)) {
      c.run = { t0: L.epochOf(c.startAt), pausedMs: 0, skips: {}, next: {}, sims: 0 }; c.status = 'live'; log(d, c, 'بدأت تلقائي في ميعادها'); k++
    }
    if (c.run && (c.status === 'live' || c.status === 'countdown') && L.project(c, now).phase === 'done') { settle(d, c, now); k++ }
  }
  return k
}

export function liveActions({ cur, mut, addTx, notify, audit }: H) {
  const need = (p: Parameters<typeof hasPerm>[1]) => (hasPerm(cur(), p) ? null : { ok: false, msg: 'مش من صلاحياتك' })
  const inScope = (st: State, c: Pick<LiveComp, 'familyIds' | 'classIds'>) => {
    const sc = R.scopeOf(st, st.userId); if (sc.all) return true
    return c.familyIds.every((f) => sc.families.includes(f)) && c.classIds.every((x) => sc.classes.includes(x) || sc.families.includes(R.familyOfClass(st, x)!))
  }
  const get = (st: State, id: string) => st.live.find((x) => x.id === id)
  /** every competition mutation: the specific permission, checked in each family the competition belongs to, plus structural scope */
  const famsOf = (st: State, c: Pick<LiveComp, 'familyIds' | 'classIds'>) => [...new Set([...c.familyIds, ...c.classIds.map((x) => R.familyOfClass(st, x)!)])]
  const needIn = (st: State, c: Pick<LiveComp, 'familyIds' | 'classIds'>, p: Parameters<typeof hasPerm>[1]) => { const fs = famsOf(st, c); return (fs.length ? fs.every((f) => hasPerm(st, p, { familyId: f })) : hasPerm(st, p) && R.scopeOf(st, st.userId).all) ? null : { ok: false, msg: 'مش من صلاحياتك' } }
  const host = (id: string, perm: Parameters<typeof hasPerm>[1] = 'comp.host') => { const st = cur(); const c = get(st, id); if (!c) return { st, c, err: { ok: false, msg: 'المسابقة مش موجودة' } }; const den = needIn(st, c, perm); if (den) return { st, c, err: den }; if (!inScope(st, c)) return { st, c, err: { ok: false, msg: 'المسابقة برا نطاقك' } }; return { st, c, err: null } }
  return {
    saveLive: (c: LiveComp, mode: 'draft' | 'review' | 'schedule'): Result => {
      const st = cur(); const den = need('comp.manage'); if (den) return den
      if (!inScope(st, c)) return { ok: false, msg: 'فيه أسرة أو فصل برا نطاقك' }
      const old = c.id ? get(st, c.id) : undefined
      if (old && !['draft', 'review', 'approved', 'scheduled'].includes(old.status)) return { ok: false, msg: 'مينفعش تعدّل مسابقة بدأت أو خلصت' }
      if (mode !== 'draft') { const iss = L.liveIssues(st, c, L.clockNow(st)); if (iss.length) return { ok: false, msg: iss[0], data: iss } }
      const canPublish = hasPerm(st, 'comp.publish')
      const status = mode === 'draft' ? 'draft' : mode === 'schedule' && canPublish ? 'scheduled' : 'review'
      return mut((d) => {
        const x: LiveComp = { ...structuredClone(c), id: c.id || nid('lv'), status, by: d.userId, at: nowISO(), version: old ? old.version + 1 : 1, owner: old?.owner ?? d.userId, log: old?.log ?? [] }
        log(d, x, mode === 'draft' ? 'اتحفظت مسودة' : status === 'scheduled' ? 'اتجدولت' : 'اتبعتت للمراجعة')
        if (old) Object.assign(d.live.find((y) => y.id === old.id)!, x); else d.live.unshift(x)
        audit(d, 'مسابقة مباشرة', `${x.title} — ${L.STATUS_AR[status]}`)
        return { ok: true, msg: status === 'scheduled' ? 'المسابقة اتجدولت' : status === 'review' ? 'اتبعتت للمراجعة والاعتماد' : 'اتحفظت مسودة', data: x.id }
      })
    },
    approveLive: (id: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      const den = needIn(st, c, 'comp.approve') ?? (inScope(st, c) ? null : { ok: false, msg: 'المسابقة برا نطاقك' }); if (den) return den
      if (c.status !== 'review') return { ok: false, msg: 'مش مستنية مراجعة' }
      const iss = L.liveIssues(st, c, L.clockNow(st)); if (iss.length) return { ok: false, msg: iss[0] }
      return mut((d) => { const x = get(d, id)!; x.status = 'scheduled'; log(d, x, 'اتعتمدت واتجدولت'); notify(d, x.owner, { title: 'المسابقة المباشرة اتعتمدت', body: x.title, kind: 'system', route: 'c-live-host--' + x.id }); return { ok: true, msg: 'اتعتمدت واتجدولت' } })
    },
    openWaiting: (id: string): Result => {
      const { c, err } = host(id); if (err) return err
      if (!['scheduled', 'approved'].includes(c!.status)) return { ok: false, msg: 'غرفة الانتظار بتتفتح لمسابقة مجدولة' }
      return mut((d) => {
        const x = get(d, id)!; x.status = 'waiting'; if (!x.room?.code) x.room = { ...(x.room ?? {}), code: L.newRoomCode(d, x) }; log(d, x, 'غرفة الانتظار اتفتحت — كود الغرفة ' + x.room.code)
        for (const m of d.members.filter((y) => L.liveEligible(d, x, y))) notify(d, m.id, { title: 'غرفة انتظار المسابقة المباشرة اتفتحت', body: x.title, kind: 'event', route: 'm-live--' + x.id })
        return { ok: true, msg: 'غرفة الانتظار مفتوحة' }
      })
    },
    addSims: (id: string, k: number): Result => {
      const { st, c, err } = host(id); if (err) return err
      if (!['waiting', 'scheduled'].includes(c!.status) || c!.run) return { ok: false, msg: 'المشاركين التجريبيين بيتضافوا قبل البداية' }
      const fams = c!.familyIds.length ? c!.familyIds : c!.classIds.map((x) => R.familyOfClass(st, x)!)
      if (fams.some((f) => !famCompOf(st, f).sims)) return { ok: false, msg: 'إعدادات الأسرة مانعة المشاركين التجريبيين' }
      return mut((d) => {
        const have = d.liveJoins.filter((j) => j.compId === id && j.sim).length
        for (let i = 0; i < k && have + i < L.SIM_NAMES.length; i++) d.liveJoins.push({ compId: id, memberId: `sim-${id}-${have + i}`, at: L.clockNow(d), sim: true, name: L.SIM_NAMES[have + i] })
        log(d, get(d, id)!, `اتضاف ${k} مشارك تجريبي`)
        return { ok: true, msg: `اتضاف ${Math.min(k, L.SIM_NAMES.length - have)} مشارك تجريبي (عليهم علامة «تجريبي» ومش بياخدوا توكن)` }
      })
    },
    startLive: (id: string): Result => {
      const { st, c, err } = host(id, 'comp.start'); if (err) return err
      if (!['waiting', 'scheduled'].includes(c!.status) || c!.run) return { ok: false, msg: 'المسابقة مش في غرفة الانتظار' }
      if (!st.liveJoins.some((j) => j.compId === id)) return { ok: false, msg: 'مفيش مشاركين لسه' }
      return mut((d) => { const x = get(d, id)!; x.run = { scoring: x.scoring ?? 'accuracy_speed', teams: x.teams?.length ? structuredClone(x.teams) : undefined, t0: L.clockNow(d), pausedMs: 0, skips: {}, next: {}, sims: 0 }; x.status = 'live'; log(d, x, 'بدأت — العد التنازلي'); audit(d, 'مسابقة مباشرة', 'بداية ' + x.title); return { ok: true, msg: 'بدأت — العد التنازلي شغال عند الكل' } })
    },
    joinLive: (id: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      const m = st.members.find((x) => x.id === st.userId)
      if (m && L.kickedFrom(c, m.id)) return { ok: false, msg: 'المضيف شالك من الغرفة دي — كلّم الخادم لو فيه لبس' }
      if (st.role !== 'member' || !L.liveEligible(st, c, m)) return { ok: false, msg: 'المسابقة دي مش لفصلك' }
      if (st.liveJoins.some((j) => j.compId === id && j.memberId === st.userId)) return { ok: true, msg: 'إنت في غرفة الانتظار' }
      if (c.room?.locked) return { ok: false, msg: 'الغرفة مقفولة دلوقتي — استنى المضيف يفتحها' }
      if (L.roomFull(st, c)) return { ok: false, msg: 'الغرفة مليانة' }
      const now = L.clockNow(st); const p = L.project(c, now)
      if (['cancelled', 'finished', 'published', 'archived', 'draft', 'review'].includes(c.status)) return { ok: false, msg: 'المسابقة مش متاحة' }
      if (p.phase === 'before') return { ok: false, msg: 'غرفة الانتظار لسه ما اتفتحتش' }
      if (c.run && !c.lateJoin) return { ok: false, msg: 'المسابقة بدأت والانضمام المتأخر مقفول' }
      if (p.phase === 'done') return { ok: false, msg: 'المسابقة خلصت' }
      return mut((d) => { d.liveJoins.push({ compId: id, memberId: d.userId, at: now }); return { ok: true, msg: c.run ? 'دخلت — هتبدأ من السؤال الحالي' : 'دخلت غرفة الانتظار' } })
    },
    /** 0.16 join with the room code (typed, scanned or from the join link): the code finds the room, never replaces eligibility */
    joinByCode: (code: string): Result => {
      const st = cur(); const k = code.replace(/\D/g, '')
      if (st.role !== 'member') return { ok: false, msg: 'الانضمام بالكود للمخدومين' }
      if (k.length !== 6) return { ok: false, msg: 'الكود لازم يكون 6 أرقام', data: { reason: 'invalid' } }
      const c = st.live.find((x) => x.room?.code === k && x.status !== 'archived')
      if (!c) return { ok: false, msg: 'مفيش غرفة بالكود ده — اتأكد من الأرقام', data: { reason: 'notfound' } }
      const m = st.members.find((x) => x.id === st.userId)
      if (['finished', 'published'].includes(c.status)) return { ok: false, msg: 'المسابقة دي خلصت', data: { reason: 'ended', id: c.id } }
      if (c.status === 'cancelled') return { ok: false, msg: 'الغرفة دي اتقفلت — المسابقة اتلغت', data: { reason: 'closed' } }
      if (m && L.kickedFrom(c, m.id)) return { ok: false, msg: 'المضيف شالك من الغرفة دي', data: { reason: 'kicked' } }
      if (!L.liveEligible(st, c, m)) return { ok: false, msg: 'الغرفة دي مش لفصلك أو خدمتك', data: { reason: 'ineligible' } }
      if (st.liveJoins.some((j) => j.compId === c.id && j.memberId === st.userId)) return { ok: true, msg: 'إنت في الغرفة فعلًا', data: { id: c.id, reason: 'already' } }
      const now = L.clockNow(st); const p = L.project(c, now)
      if (c.room?.locked) return { ok: false, msg: 'الغرفة مقفولة دلوقتي — استنى المضيف يفتحها', data: { reason: 'locked' } }
      if (L.roomFull(st, c)) return { ok: false, msg: 'الغرفة مليانة', data: { reason: 'full' } }
      if (p.phase === 'before') return { ok: false, msg: 'غرفة الانتظار لسه ما اتفتحتش', data: { reason: 'notopen', id: c.id } }
      if (c.run && !c.lateJoin) return { ok: false, msg: 'المسابقة بدأت والانضمام المتأخر مقفول', data: { reason: 'started' } }
      if (p.phase === 'done') return { ok: false, msg: 'المسابقة خلصت', data: { reason: 'ended' } }
      return mut((d) => { d.liveJoins.push({ compId: c.id, memberId: d.userId, at: now }); return { ok: true, msg: c.run ? 'دخلت — هتبدأ من السؤال الحالي' : 'دخلت غرفة الانتظار', data: { id: c.id } } })
    },
    /** host: lock / unlock the room, late join, capacity, what participants see */
    setRoom: (id: string, p: { locked?: boolean; lateJoin?: boolean; capacity?: number; showNames?: 'first' | 'count' }): Result => {
      const { c, err } = host(id); if (err) return err
      if (!L.ACTIVE_ROOM(c!)) return { ok: false, msg: 'الغرفة مقفولة نهائي' }
      if (p.capacity !== undefined && (p.capacity < 0 || p.capacity > 500 || !Number.isInteger(p.capacity))) return { ok: false, msg: 'عدد المشاركين من 0 (من غير حد) لـ 500' }
      if (p.capacity && p.capacity < cur().liveJoins.filter((j) => j.compId === id && !j.sim).length) return { ok: false, msg: 'العدد أقل من اللي في الغرفة دلوقتي' }
      return mut((d) => {
        const x = get(d, id)!; x.room = { ...(x.room ?? { code: L.newRoomCode(d, x) }) }
        const what: string[] = []
        if (p.locked !== undefined) { x.room.locked = p.locked; what.push(p.locked ? 'الغرفة اتقفلت' : 'الغرفة اتفتحت') }
        if (p.lateJoin !== undefined) { x.lateJoin = p.lateJoin; what.push(p.lateJoin ? 'الانضمام المتأخر متاح' : 'الانضمام المتأخر مقفول') }
        if (p.capacity !== undefined) { x.room.capacity = p.capacity || undefined; what.push(p.capacity ? `أقصى عدد ${p.capacity}` : 'من غير حد للعدد') }
        if (p.showNames) { x.room.showNames = p.showNames; what.push(p.showNames === 'count' ? 'المشاركين بيشوفوا العدد بس' : 'المشاركين بيشوفوا الأسماء الأولى') }
        log(d, x, what.join('، ')); return { ok: true, msg: what.join('، ') }
      })
    },
    /** host: remove a participant from the room, with a recorded reason (they cannot rejoin this competition) */
    kickLive: (id: string, memberId: string, reason: string): Result => {
      const { c, err } = host(id); if (err) return err
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب الاستبعاد' }
      const j = cur().liveJoins.find((x) => x.compId === id && x.memberId === memberId); if (!j) return { ok: false, msg: 'المشارك مش في الغرفة' }
      if (c!.run && !j.sim) return { ok: false, msg: 'الاستبعاد قبل البداية بس — بعد البداية استخدم «إعادة التصحيح» لو فيه مشكلة' }
      return mut((d) => {
        const x = get(d, id)!; d.liveJoins = d.liveJoins.filter((y) => !(y.compId === id && y.memberId === memberId))
        if (!j.sim) { x.room = { ...(x.room ?? { code: L.newRoomCode(d, x) }), kicked: [...(x.room?.kicked ?? []), { memberId, reason: reason.trim(), by: d.userId, at: nowISO() }] }; notify(d, memberId, { title: 'اتشلت من غرفة المسابقة', body: `${x.title} — كلّم الخادم لو فيه لبس`, kind: 'event' }) }
        log(d, x, `استبعاد ${j.sim ? j.name ?? 'مشارك تجريبي' : d.members.find((m) => m.id === memberId)?.name ?? memberId} — ${reason.trim()}`)
        audit(d, 'استبعاد من غرفة مسابقة', `${x.title}: ${reason.trim()}`)
        return { ok: true, msg: 'المشارك اتشال من الغرفة' }
      })
    },
    /** participant: ready / not ready, leave, connection state (simulated on one device) */
    setLiveReady: (id: string, ready: boolean): Result => mut((d) => { const j = d.liveJoins.find((x) => x.compId === id && x.memberId === d.userId); if (!j) return { ok: false, msg: 'إنت مش في الغرفة' }; j.ready = ready; return { ok: true, msg: ready ? 'إنت جاهز' : 'مش جاهز' } }),
    leaveLive: (id: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      if (!st.liveJoins.some((x) => x.compId === id && x.memberId === st.userId)) return { ok: false, msg: 'إنت مش في الغرفة' }
      if (c.run && !['finished', 'published', 'cancelled'].includes(c.status)) return { ok: false, msg: 'المسابقة بدأت — مينفعش تخرج دلوقتي، تقدر تقفل الشاشة بس' }
      return mut((d) => { d.liveJoins = d.liveJoins.filter((x) => !(x.compId === id && x.memberId === d.userId)); return { ok: true, msg: 'خرجت من الغرفة' } })
    },
    setLiveConn: (id: string, offline: boolean): Result => mut((d) => { const j = d.liveJoins.find((x) => x.compId === id && x.memberId === d.userId); if (!j) return { ok: false, msg: '' }; j.offline = offline; return { ok: true, msg: '' } }),
    answerLive: (id: string, idx: number, choice: string[]): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      if (!st.liveJoins.some((j) => j.compId === id && j.memberId === st.userId)) return { ok: false, msg: 'انضم للمسابقة الأول' }
      if (c.status === 'paused') return { ok: false, msg: 'المسابقة متوقفة مؤقتًا' }
      const now = L.clockNow(st); const p = L.project(c, now)
      if (p.phase !== 'question' || p.idx !== idx) return { ok: false, msg: 'الوقت خلص — الإجابة اتقفلت' }
      if (!choice.length) return { ok: false, msg: 'اختار إجابة' }
      if (choice.length > 12 || choice.some((x) => typeof x !== 'string' || x.length > 200)) return { ok: false, msg: 'إجابة مش صالحة' }
      if (st.liveAnswers.some((a) => a.compId === id && a.memberId === st.userId && a.idx === idx)) return { ok: false, msg: 'إجابتك اتسجلت قبل كده' }
      return mut((d) => { d.liveAnswers.push({ compId: id, memberId: d.userId, idx, choice, ms: Math.round(p.qElapsed), at: now }); return { ok: true, msg: 'اتسجلت إجابتك' } })
    },
    pauseLive: (id: string): Result => {
      const { c, err } = host(id, 'comp.pause'); if (err) return err
      if (!c!.run || c!.status !== 'live') return { ok: false, msg: 'المسابقة مش شغالة' }
      return mut((d) => { const x = get(d, id)!; x.run!.pausedAt = L.clockNow(d); x.status = 'paused'; log(d, x, 'وقفت مؤقتًا'); return { ok: true, msg: 'اتوقفت مؤقتًا — الوقت متجمد عند الكل' } })
    },
    resumeLive: (id: string): Result => {
      const { c, err } = host(id, 'comp.resume'); if (err) return err
      if (c!.status !== 'paused' || !c!.run?.pausedAt) return { ok: false, msg: 'مش متوقفة' }
      return mut((d) => { const x = get(d, id)!; const r = x.run!; r.pausedMs += L.clockNow(d) - r.pausedAt!; r.pausedAt = undefined; x.status = 'live'; log(d, x, 'كمّلت'); return { ok: true, msg: 'كمّلت من نفس النقطة' } })
    },
    skipLive: (id: string, reason: string): Result => {
      const { c, err } = host(id, 'comp.skip'); if (err) return err
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب التخطي' }
      const now = L.clockNow(cur()); const p = c!.run ? L.project(c!, now) : null
      if (!p || p.phase !== 'question' || c!.status !== 'live') return { ok: false, msg: p && ['reveal', 'host', 'transition'].includes(p.phase) ? 'السؤال اتقفل — لو فيه غلط استخدم «إلغاء سؤال» من إعادة التصحيح بعد النهاية' : 'مفيش سؤال شغال دلوقتي' }
      return mut((d) => { const x = get(d, id)!; x.run!.skips[p.idx] = { e: Math.round(p.elapsed), reason: reason.trim(), by: d.userId }; log(d, x, `تخطي سؤال ${p.idx + 1}: ${reason.trim()}`); return { ok: true, msg: `السؤال ${p.idx + 1} اتلغى من الحساب` } })
    },
    nextLive: (id: string): Result => {
      const { c, err } = host(id); if (err) return err
      const now = L.clockNow(cur()); const p = c!.run ? L.project(c!, now) : null
      if (!p || p.phase !== 'host') return { ok: false, msg: c!.mode === 'host' ? 'السؤال التالي بيتفتح بعد قفل وعرض الإجابة' : 'التقدم تلقائي في المسابقة دي' }
      return mut((d) => { const x = get(d, id)!; x.run!.next[p.idx] = Math.round(p.elapsed); return { ok: true, msg: p.idx + 1 < x.questions.length ? `السؤال ${p.idx + 2} جاي` : 'آخر سؤال — النتيجة جاية' } })
    },
    cancelLive: (id: string, reason: string): Result => {
      const { c, err } = host(id, 'comp.cancel'); if (err) return err
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب الإلغاء' }
      if (['finished', 'published', 'cancelled'].includes(c!.status)) return { ok: false, msg: 'مينفعش تتلغي دلوقتي' }
      return mut((d) => {
        const x = get(d, id)!; x.status = 'cancelled'; log(d, x, 'اتلغت: ' + reason.trim())
        for (const j of d.liveJoins.filter((y) => y.compId === id && !y.sim)) notify(d, j.memberId, { title: 'المسابقة المباشرة اتلغت', body: `${x.title} — ${reason.trim()}`, kind: 'event', route: 'm-live' })
        audit(d, 'مسابقة مباشرة', `إلغاء ${x.title}: ${reason.trim()}`); return { ok: true, msg: 'اتلغت والمشاركين اتبلغوا' }
      })
    },
    finishLive: (id: string, reason?: string): Result => {
      const { c, err } = host(id); if (err) return err
      if (!c!.run || !['live', 'paused'].includes(c!.status)) return { ok: false, msg: 'المسابقة مش شغالة' }
      const now = L.clockNow(cur()); const p = L.project(c!, now)
      if (p.phase !== 'done' && (!reason || reason.trim().length < 3)) return { ok: false, msg: 'لسه فيه أسئلة — اكتب سبب الإنهاء بدري' }
      return mut((d) => {
        const x = get(d, id)!; const r = x.run!
        if (r.pausedAt) { r.pausedMs += now - r.pausedAt; r.pausedAt = undefined }
        if (p.phase !== 'done') { const e = L.elapsedOf(x, now); for (let i = Math.max(0, p.phase === 'question' ? p.idx : p.idx + 1); i < x.questions.length; i++) if (!r.skips[i]) r.skips[i] = { e, reason: 'إنهاء بدري: ' + reason!.trim(), by: d.userId } }
        settle(d, x, now); return { ok: true, msg: 'خلصت — راجع النتايج وانشرها' }
      })
    },
    liveTick: (): Result => { let k = 0; const r = mut((d) => { k = liveHousekeeping(d); return { ok: true, msg: '' } }); void r; return { ok: k > 0, msg: '' } },
    publishLive: (id: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      // viewing results (comp.results) never allows publishing them; publishing (comp.publish) is scheduling, not results
      { const den = needIn(st, c, 'comp.results.publish') ?? (inScope(st, c) ? null : { ok: false, msg: 'المسابقة برا نطاقك' }); if (den) return den }
      if (c.status !== 'finished' || !c.results) return { ok: false, msg: 'النتايج بتتنشر بعد ما المسابقة تخلص' }
      return mut((d) => {
        const x = get(d, id)!; x.rewardTx = x.rewardTx ?? {}; const notes: string[] = []
        for (const r of x.results!) {
          if (r.sim || r.reward <= 0 || x.rewardTx[r.memberId]) continue
          const chk = R.checkAward(d, r.memberId, 'live_comp', nowISO(), x.id)
          if (!chk.ok) { notes.push(`${r.name}: ${chk.reason}`); r.reward = 0; continue }
          const amount = Math.min(r.reward, chk.amount); r.reward = amount
          const t = addTx(d, { memberId: r.memberId, at: nowISO(), item: 'live_comp', amount, kind: 'earn', by: d.userId, source: `المسابقة المباشرة — ${x.title} (المركز ${r.rank})`, ref: x.id })
          x.rewardTx[r.memberId] = t.id
        }
        for (const r of x.results!.filter((y) => !y.sim)) notify(d, r.memberId, r.rank === 1 && r.correct > 0 ? { title: 'مبروك! إنت الفايز', body: `${x.title}${r.reward ? ` — ${r.reward} توكن` : ''}`, kind: 'token', route: 'm-live--' + x.id } : { title: 'نتيجة المسابقة المباشرة', body: L.ENCOURAGE, kind: 'event', route: 'm-live--' + x.id })
        x.status = 'published'; x.publishedAt = nowISO(); log(d, x, 'النتايج اتنشرت' + (notes.length ? ` (${notes.length} جايزة اتحدّت بالسقف)` : ''))
        audit(d, 'نشر نتايج مسابقة مباشرة', `${x.title} — ${Object.keys(x.rewardTx).length} جايزة`)
        return { ok: true, msg: 'النتايج اتنشرت والتوكن اتضافت للفايزين' + (notes.length ? ` — ${notes.length} اتحدّت بالسقف` : '') }
      })
    },
    regradeLive: (id: string, qid: string, p: { invalid?: boolean; correct?: string[] }, reason: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const den = needIn(st, c, 'comp.regrade') ?? (inScope(st, c) ? null : { ok: false, msg: 'المسابقة برا نطاقك' }); if (den) return den }
      if (!['finished', 'published'].includes(c.status)) return { ok: false, msg: 'إعادة التصحيح بعد ما المسابقة تخلص' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب إعادة التصحيح' }
      return mut((d) => {
        const x = get(d, id)!; const q = x.questions.find((y) => y.id === qid)!
        if (p.invalid !== undefined) x.invalid = p.invalid ? [...new Set([...(x.invalid ?? []), qid])] : (x.invalid ?? []).filter((y) => y !== qid)
        if (p.correct?.length) { q.correct = p.correct; q.version += 1 }
        const before = new Map((x.results ?? []).map((r) => [r.memberId, r.reward]))
        x.results = L.grade(d, x); let changed = 0
        if (x.status === 'published') {
          x.rewardTx = x.rewardTx ?? {}
          for (const r of x.results) {
            if (r.sim) continue
            const oldTx = x.rewardTx[r.memberId] ? d.ledger.find((t) => t.id === x.rewardTx![r.memberId]) : undefined
            const oldAmt = oldTx && !oldTx.reversedBy ? oldTx.amount : 0
            if (oldAmt === r.reward && (oldAmt > 0 || !before.get(r.memberId))) continue
            if (oldTx && !oldTx.reversedBy) { F.reverseExact(d, oldTx.id, 'إعادة تصحيح مسابقة مباشرة: ' + reason.trim(), d.userId, { source: 'المسابقة المباشرة' }); delete x.rewardTx[r.memberId] }
            if (r.reward > 0) { const chk = R.checkAward(d, r.memberId, 'live_comp', nowISO(), x.id); const amt = chk.ok ? Math.min(r.reward, chk.amount) : 0; r.reward = amt; if (amt) x.rewardTx[r.memberId] = addTx(d, { memberId: r.memberId, at: nowISO(), item: 'live_comp', amount: amt, kind: 'earn', by: d.userId, source: `إعادة تصحيح — ${x.title} (المركز ${r.rank})`, ref: x.id }).id }
            changed++; notify(d, r.memberId, { title: 'نتيجة المسابقة المباشرة اتعدّلت', body: `${x.title} — ${reason.trim()}`, kind: 'event', route: 'm-live--' + x.id })
          }
        }
        log(d, x, `إعادة تصحيح سؤال: ${reason.trim()}${changed ? ` — ${changed} جايزة اتعدّلت بعكس الحركة الأصلية` : ''}`)
        audit(d, 'إعادة تصحيح مسابقة مباشرة', `${x.title}: ${reason.trim()}`, x.status === 'published')
        return { ok: true, msg: x.status === 'published' ? `اتصححت — ${changed} جايزة اتعدّلت` : 'اتصححت — النتايج اتحسبت من جديد' }
      })
    },
    /** announce winners (§213): separate from publishing results; names appear only for winners who consented */
    publishWinners: (id: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const den = needIn(st, c, 'comp.winners.publish') ?? (inScope(st, c) ? null : { ok: false, msg: 'المسابقة برا نطاقك' }); if (den) return den }
      if (c.status !== 'published' || !c.results) return { ok: false, msg: 'إعلان الفايزين بعد نشر النتايج' }
      if (!c.results.some((r) => r.winner)) return { ok: false, msg: 'مفيش فايز يتعلن' }
      return mut((d) => { const x = get(d, id)!; x.winnersPublic = true; log(d, x, 'إعلان الفايزين'); audit(d, 'إعلان الفايزين', x.title); return { ok: true, msg: 'الفايزين اتعلنوا (الأسماء للي وافقوا بس)' } })
    },
    /** a winner chooses whether his name may appear in the announcement */
    setWinnerConsent: (id: string, show: boolean): Result => {
      const st = cur(); const c = get(st, id); if (!c?.results) return { ok: false, msg: 'مش موجودة' }
      if (st.role !== 'member' || !c.results.some((r) => r.memberId === st.userId && r.winner)) return { ok: false, msg: 'ده اختيار الفايز نفسه' }
      return mut((d) => { const x = get(d, id)!; x.winnerConsent = { ...(x.winnerConsent ?? {}), [d.userId]: show }; return { ok: true, msg: show ? 'اسمك هيظهر في إعلان الفايزين' : 'اسمك مش هيظهر' } })
    },
    /** TOKEN Teams reward: after results are published, each member of a winning team gets the «competition» rule amount
     *  (default 5 tokens) through the token rule engine — idempotent per competition (source reference). */
    awardTeams: (id: string): Result => {
      const st = cur(); const c = get(st, id); if (!c) return { ok: false, msg: 'مش موجودة' }
      { const den = needIn(st, c, 'comp.rewards') ?? (inScope(st, c) ? null : { ok: false, msg: 'المسابقة برا نطاقك' }); if (den) return den }
      if (c.status !== 'published' || !c.results) return { ok: false, msg: 'جوايز الفرق بعد نشر النتايج' }
      const teams = c.run?.teams; if (!teams?.length) return { ok: false, msg: 'المسابقة دي من غير فرق' }
      const sc = SC.teamScores(teams, c.results); const win = sc.filter((x) => x.winner)
      if (!win.length) return { ok: false, msg: 'مفيش فريق فايز (كل الفرق صفر)' }
      return mut((d) => {
        const x = get(d, id)!; x.teamTx = x.teamTx ?? {}; let n = 0; const ref = 'team:' + id
        // proposed default (pending approval): only assigned members who actually took part are rewarded
        const played = new Set(d.liveJoins.filter((j) => j.compId === id && !j.sim).map((j) => j.memberId))
        for (const mid of win.flatMap((w) => w.memberIds).filter((m) => x.teamRewardAbsent || played.has(m))) {
          if (x.teamTx[mid]) continue
          const ck = R.checkAward(d, mid, 'competition', nowISO(), ref); if (!ck.ok || ck.amount <= 0) continue
          const t = addTx(d, { memberId: mid, at: nowISO(), item: 'competition', amount: ck.amount, kind: 'earn', by: d.userId, source: 'فوز الفريق — ' + x.title, ref })
          x.teamTx[mid] = t.id; n++
          notify(d, mid, { title: `فريقك كسب! ${ck.amount} توكن`, body: x.title, kind: 'token', route: 'm-wallet' })
        }
        log(d, x, `جوايز الفرق: ${n} عضو في ${win.map((w) => w.name).join(' و ')}`); audit(d, 'جوايز فرق المسابقة', `${x.title} — ${n} عضو`)
        return { ok: true, msg: n ? `اتضافت جايزة الفريق لـ ${n} عضو` : 'الجوايز اتسجلت قبل كده' }
      })
    },
    /** manual team plan (§212): names, colours and members chosen by the host before the start */
    saveTeams: (id: string, teams: SC.Team[], rewardAbsent = false): Result => {
      const { st, c, err } = host(id, 'comp.manage'); if (err) return err
      if (c!.run) return { ok: false, msg: 'توزيع الفرق بيتقفل لما المسابقة تبدأ' }
      const elig = st.members.filter((m) => L.liveEligible(st, c!, m)).map((m) => m.id)
      const v = SC.teamPlanIssues(teams, elig); if (v.errors.length) return { ok: false, msg: v.errors[0], data: v }
      return mut((d) => { const x = get(d, id)!; x.teams = teams.map((t) => ({ ...t, name: t.name.trim() })); x.teamRewardAbsent = rewardAbsent; log(d, x, `توزيع يدوي: ${teams.map((t) => `${t.name} (${t.memberIds.length})`).join('، ')}`); return { ok: true, msg: 'اتحفظ توزيع الفرق' + (v.warn ? ' — ' + v.warn : '') } })
    },
    setTeams: (id: string, k: number): Result => {
      const { st, c, err } = host(id, 'comp.manage'); if (err) return err
      if (c!.run) return { ok: false, msg: 'توزيع الفرق بيتقفل لما المسابقة تبدأ' }
      const elig = st.members.filter((m) => L.liveEligible(st, c!, m)).map((m) => ({ id: m.id, name: m.name }))
      if (k && elig.length < k) return { ok: false, msg: 'عدد المخدومين أقل من عدد الفرق' }
      return mut((d) => { const x = get(d, id)!; x.teams = k ? SC.autoTeams(elig, k) : undefined; log(d, x, k ? `توزيع ${k} فرق` : 'إلغاء الفرق'); return { ok: true, msg: k ? `اتوزعوا على ${k} فرق` : 'من غير فرق' } })
    },
    archiveLive: (id: string): Result => { const { c, err } = host(id, 'comp.manage'); if (err) return err; if (!['published', 'cancelled', 'finished', 'draft'].includes(c!.status)) return { ok: false, msg: 'مينفعش تتأرشف دلوقتي' }; return mut((d) => { const x = get(d, id)!; x.status = 'archived'; log(d, x, 'اتأرشفت'); return { ok: true, msg: 'اتأرشفت' } }) },
    duplicateLive: (id: string): Result => { const { c, err } = host(id, 'comp.manage'); if (err) return err; return mut((d) => { const x: LiveComp = { ...structuredClone(c!), id: nid('lv'), title: c!.title + ' (نسخة)', status: 'draft', room: c!.room ? { code: '', capacity: c!.room.capacity, showNames: c!.room.showNames } : undefined, run: undefined, results: undefined, rewardTx: undefined, publishedAt: undefined, invalid: undefined, version: 1, log: [], by: d.userId, owner: d.userId, at: nowISO() }; log(d, x, 'نسخة من ' + c!.title); d.live.unshift(x); return { ok: true, msg: 'اتعملت نسخة كمسودة', data: x.id } }) },
    saveFamComp: (fid: string, p: Partial<FamComp>): Result => {
      const st = cur(); const sc = R.scopeOf(st, st.userId)
      if (st.role !== 'admin' || (!sc.general && !sc.families.includes(fid))) return { ok: false, msg: 'إعدادات المسابقات للأسرة بيغيرها أمينها أو أمين عام الخدمة' }
      if (p.liveTime !== undefined && (p.liveTime < 5 || p.liveTime > 300)) return { ok: false, msg: 'وقت السؤال بين 5 و 300 ثانية' }
      if (p.dailyOpen && p.dailyClose && p.dailyOpen >= p.dailyClose) return { ok: false, msg: 'ميعاد القفل لازم يكون بعد الفتح' }
      return mut((d) => { d.config.famComp = { ...(d.config.famComp ?? {}), [fid]: { ...(d.config.famComp?.[fid] ?? {}), ...p } }; audit(d, 'إعدادات مسابقات الأسرة', `${d.org.families.find((f) => f.id === fid)?.name}: ${Object.keys(p).join('، ')}`); return { ok: true, msg: 'اتحفظت إعدادات الأسرة' } })
    },
  }
}
export type LiveActions = ReturnType<typeof liveActions>

/* TOKEN Live — synchronized live competition engine (pure functions).
   Everything participants see is derived from one run record and the clock, so every device computes the same question,
   phase and remaining time. In production the server owns the clock and the run record (server-authoritative timing). */
import * as QT from './qtypes'
import type { ScoringMode, State, LiveComp, LiveStatus, LiveResult, Question, Member } from '../types'
import * as R from './rules'
import { questionIssues } from './comp'

export const STATUS_AR: Record<LiveStatus, string> = {
  draft: 'مسودة', review: 'مستنية مراجعة', approved: 'اتعتمدت', scheduled: 'مجدولة', waiting: 'غرفة الانتظار مفتوحة', countdown: 'العد التنازلي',
  live: 'شغالة دلوقتي', paused: 'متوقفة مؤقتًا', grading: 'بتتصحح', finished: 'خلصت', published: 'النتايج اتنشرت', cancelled: 'اتلغت', archived: 'مؤرشفة',
}
export const STATUS_TONE: Record<LiveStatus, 'ok' | 'warn' | 'err' | 'info' | 'mute' | 'gold' | 'pri'> = {
  draft: 'mute', review: 'warn', approved: 'info', scheduled: 'info', waiting: 'gold', countdown: 'gold', live: 'ok', paused: 'warn', grading: 'info', finished: 'pri', published: 'ok', cancelled: 'err', archived: 'mute',
}
export const TIME_CHOICES = [10, 15, 20, 30, 45, 60]
export const SHAPES = ['triangle', 'diamond', 'circle', 'square'] as const
export const SHAPE_AR = ['مثلث', 'معيّن', 'دايرة', 'مربع']
export const ENCOURAGE = 'شكرًا لمشاركتك الجميلة، مستنيينك في المسابقة الجاية.'
export const WIN_MSGS = ['ألف مبروك! أنت فائز في مسابقة النهارده.', 'برافو عليك — أعلى إجابات صح', 'ربنا يفرّح قلبك زي ما فرّحتنا']
export const SIM_NAMES = ['مشارك تجريبي ١', 'مشارك تجريبي ٢', 'مشارك تجريبي ٣', 'مشارك تجريبي ٤', 'مشارك تجريبي ٥', 'مشارك تجريبي ٦', 'مشارك تجريبي ٧', 'مشارك تجريبي ٨']

/** the shared clock: real time plus the labelled simulated offset used across competitions */
export const clockNow = (st: State) => Date.now() + (st.clockOffsetMin ?? 0) * 60000
export const epochOf = (iso: string) => R.parseLocal(iso).getTime()
export const qTime = (c: LiveComp, i: number) => (c.perQ?.[c.questions[i]?.id] ?? c.timeSec) * 1000

export type Phase = 'before' | 'waiting' | 'countdown' | 'question' | 'reveal' | 'host' | 'transition' | 'done'
export interface Proj { phase: Phase; idx: number; left: number; elapsed: number; qElapsed: number; skipped: boolean }

/** elapsed run time (ms) excluding pauses */
export function elapsedOf(c: LiveComp, now: number) {
  const r = c.run; if (!r) return -1
  return now - r.t0 - r.pausedMs - (r.pausedAt ? now - r.pausedAt : 0)
}
/** where the competition is now — pure and deterministic */
export function project(c: LiveComp, now: number): Proj {
  const r = c.run
  if (!r) {
    const start = epochOf(c.startAt)
    if (['scheduled', 'approved', 'waiting'].includes(c.status) && (c.status === 'waiting' || now >= start - c.waitMin * 60000)) return { phase: 'waiting', idx: -1, left: Math.max(0, start - now), elapsed: -1, qElapsed: 0, skipped: false }
    return { phase: 'before', idx: -1, left: Math.max(0, start - now), elapsed: -1, qElapsed: 0, skipped: false }
  }
  const e = elapsedOf(c, now); let t = c.countdownSec * 1000
  if (e < t) return { phase: 'countdown', idx: -1, left: t - e, elapsed: e, qElapsed: 0, skipped: false }
  for (let i = 0; i < c.questions.length; i++) {
    const qs = t; const sk = r.skips[i]
    const qe = sk ? Math.min(qs + qTime(c, i), Math.max(qs, sk.e)) : qs + qTime(c, i)
    if (e < qe) return { phase: 'question', idx: i, left: qe - e, elapsed: e, qElapsed: e - qs, skipped: false }
    let after = qe
    if (!sk) {
      const re = qe + c.revealSec * 1000
      if (e < re) return { phase: 'reveal', idx: i, left: re - e, elapsed: e, qElapsed: qe - qs, skipped: false }
      after = re
      if (c.mode === 'host') {
        const nx = r.next[i]
        if (nx === undefined || e < nx) return { phase: 'host', idx: i, left: 0, elapsed: e, qElapsed: qe - qs, skipped: false }
        after = Math.max(re, nx)
      }
    }
    const te = after + c.transitionSec * 1000
    if (e < te) return { phase: 'transition', idx: i, left: te - e, elapsed: e, qElapsed: qe - qs, skipped: !!sk }
    t = te
  }
  return { phase: 'done', idx: c.questions.length - 1, left: 0, elapsed: e, qElapsed: 0, skipped: false }
}
/** shown status for lists (derived waiting/live without writing) */
export function shownStatus(c: LiveComp, now: number): LiveStatus {
  if (['draft', 'review', 'cancelled', 'archived', 'finished', 'published', 'grading', 'paused'].includes(c.status)) return c.status
  const p = project(c, now)
  if (p.phase === 'waiting') return 'waiting'
  if (p.phase === 'countdown') return 'countdown'
  if (p.phase === 'done') return 'grading'
  if (c.run) return 'live'
  return c.status
}

/* ---------- simulated participants (labelled, deterministic, never receive tokens) ---------- */
function rng(seed: string) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) } return () => { h += 0x6D2B79F5; let x = h; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296 } }
export function simAnswer(c: LiveComp, simId: string, idx: number): { choice: string[]; ms: number } | null {
  const q = c.questions[idx]; if (!q) return null
  const r = rng(c.id + simId + idx); if (r() > 0.92) return null
  const ms = Math.round(1200 + r() * (qTime(c, idx) * 0.85 - 1200))
  const right = r() < 0.62
  const wrong = q.options.filter((o) => !q.correct.includes(o.id))
  return { choice: right || !wrong.length ? [...q.correct] : [wrong[Math.floor(r() * wrong.length)].id], ms }
}
export const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
export const pointsFor = (c: LiveComp, idx: number, ms: number) => Math.round(500 + 500 * Math.max(0, 1 - ms / qTime(c, idx)))

/** answers of one participant (real ones from the state, simulated ones computed) */
export function answersOf(st: State, c: LiveComp, memberId: string, sim: boolean) {
  const out: Record<number, { choice: string[]; ms: number }> = {}
  for (let i = 0; i < c.questions.length; i++) {
    if (sim) { const a = simAnswer(c, memberId, i); if (a) out[i] = a }
    else { const a = st.liveAnswers.find((x) => x.compId === c.id && x.memberId === memberId && x.idx === i); if (a) out[i] = { choice: a.choice, ms: a.ms } }
  }
  return out
}
/** how many answered the current question so far (for the host) */
export function answeredNow(st: State, c: LiveComp, idx: number, qElapsed: number) {
  const js = st.liveJoins.filter((j) => j.compId === c.id)
  return js.filter((j) => j.sim ? (simAnswer(c, j.memberId, idx)?.ms ?? Infinity) <= qElapsed : st.liveAnswers.some((a) => a.compId === c.id && a.memberId === j.memberId && a.idx === idx)).length
}

export const SCORING_AR: Record<ScoringMode, string> = { accuracy_speed: 'الأكثر صح ثم الأسرع (مقترح افتراضي)', accuracy: 'عدد الإجابات الصح بس — التعادل فوز مشترك', points: 'نقاط موزونة بالسرعة' }
/** grading with the scoring mode frozen at start. Simulated participants are ranked in their own list only:
 *  they never take a real rank, never displace a real winner and never get rewards.
 *  Zero correct answers is never a winner; equal keys share the rank (shared winners). */
export function grade(st: State, c: LiveComp): LiveResult[] {
  const invalid = new Set([...(c.invalid ?? []), ...Object.keys(c.run?.skips ?? {}).map((i) => c.questions[+i]?.id)])
  const mode: ScoringMode = c.run?.scoring ?? c.scoring ?? 'accuracy_speed'
  const rows: LiveResult[] = st.liveJoins.filter((j) => j.compId === c.id).map((j) => {
    const ans = answersOf(st, c, j.memberId, !!j.sim)
    let correct = 0, answered = 0, totalMs = 0, points = 0
    c.questions.forEach((q, i) => { if (invalid.has(q.id) || !QT.isScored(q)) return; const a = ans[i]; if (!a) return; answered++; if (QT.isRight(q, a.choice)) { correct++; totalMs += a.ms; points += pointsFor(c, i, a.ms) } })
    const name = j.sim ? j.name ?? 'مشارك تجريبي' : st.members.find((m) => m.id === j.memberId)?.name ?? j.memberId
    return { memberId: j.memberId, name, sim: !!j.sim, correct, answered, totalMs, points, rank: 0, reward: 0, winner: false }
  })
  const key = (r: LiveResult) => mode === 'accuracy' ? [r.correct] : mode === 'points' ? [r.points, r.correct] : [r.correct, -r.totalMs]
  const cmp = (a: LiveResult, b: LiveResult) => { const ka = key(a), kb = key(b); for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return kb[i] - ka[i]; return 0 }
  const rankList = (xs: LiveResult[]) => { xs.sort(cmp); let rank = 0; xs.forEach((r, i) => { rank = i > 0 && cmp(xs[i - 1], r) === 0 ? rank : i + 1; r.rank = rank }); return xs }
  const real = rankList(rows.filter((r) => !r.sim)), sims = rankList(rows.filter((r) => r.sim))
  for (const r of real) {
    if (r.answered === 0) continue
    r.winner = r.correct > 0 && r.rank === 1
    r.reward = r.correct > 0 && r.rank === 1 ? c.reward.first : r.correct > 0 && r.rank === 2 ? c.reward.second : r.correct > 0 && r.rank === 3 ? c.reward.third : c.reward.participation
  }
  return [...real, ...sims]
}

export function liveIssues(st: State, c: LiveComp, now: number) {
  const out: string[] = []
  if (!c.title.trim()) out.push('اكتب اسم المسابقة')
  if (!c.familyIds.length && !c.classIds.length) out.push('اختار الأسر أو الفصول المشاركة')
  for (const q of c.questions) for (const x of QT.publishIssues(q, QT.sourcesOf(st.config))) if (!out.includes(x)) out.push(x)
  if (!c.questions.length) out.push('ضيف سؤال واحد على الأقل')
  c.questions.forEach((q, i) => { const iss = questionIssues(q); if (iss.length) out.push(`سؤال ${i + 1}: ${iss[0]}`) })
  if (c.timeSec < 5 || c.timeSec > 300) out.push('وقت السؤال لازم يكون بين 5 و 300 ثانية')
  if (epochOf(c.startAt) < now - 60000 && !c.run) out.push('ميعاد البداية فات — غيّره')
  if ([c.reward.first, c.reward.second, c.reward.third, c.reward.participation].some((x) => x < 0)) out.push('الجوايز مينفعش تكون بالسالب')
  void st
  return out
}
export function liveEligible(st: State, c: LiveComp, m: Member | undefined) {
  if (!m || !m.active) return false
  if (kickedFrom(c, m.id)) return false
  const fam = R.familyOfClass(st, m.classId)
  if (st.config.famComp?.[fam ?? '']?.live === false) return false
  if (c.classIds.length) return c.classIds.includes(m.classId)
  return !!fam && c.familyIds.includes(fam)
}
export function newLive(by: string, startAt: string, fam: string[]): LiveComp {
  return { id: '', title: '', familyIds: fam, classIds: [], startAt, waitMin: 10, lateJoin: true, questions: [], timeSec: 20, revealSec: 5, transitionSec: 3, countdownSec: 5, mode: 'auto', reward: { first: 30, second: 20, third: 10, participation: 5 }, celebrate: true, status: 'draft', owner: by, by, at: '', version: 1, log: [] }
}
/* ---------- 0.16 competition rooms ---------- */
export const ACTIVE_ROOM = (c: LiveComp) => !['finished', 'published', 'cancelled', 'archived'].includes(c.status)
/** 6-digit code from the competition id, moved on until it is unique among the active rooms */
export function newRoomCode(st: State, c: LiveComp) {
  let h = 2166136261; for (let i = 0; i < c.id.length; i++) { h ^= c.id.charCodeAt(i); h = Math.imul(h, 16777619) }
  let code = 100000 + ((h >>> 0) % 900000)
  const taken = new Set(st.live.filter((x) => x.id !== c.id && ACTIVE_ROOM(x) && x.room?.code).map((x) => x.room!.code))
  while (taken.has(String(code))) code = code >= 999999 ? 100000 : code + 1
  return String(code)
}
export const joinLink = (code: string) => { try { return `${location.origin}${location.pathname}#m-live-join--${code}` } catch { return `#m-live-join--${code}` } }
export const roomFull = (st: State, c: LiveComp) => !!c.room?.capacity && st.liveJoins.filter((j) => j.compId === c.id && !j.sim).length >= c.room.capacity
export const kickedFrom = (c: LiveComp, memberId: string) => (c.room?.kicked ?? []).some((k) => k.memberId === memberId)
/** answer distribution of a closed question (real + labelled simulated participants); never computed for an open question */
export function distribution(st: State, c: LiveComp, idx: number) {
  const q = c.questions[idx]; if (!q) return []
  const joins = st.liveJoins.filter((j) => j.compId === c.id)
  const counts = q.options.map((o) => ({ id: o.id, text: o.text, n: 0, correct: q.correct.includes(o.id) }))
  for (const j of joins) { const a = j.sim ? simAnswer(c, j.memberId, idx) : st.liveAnswers.find((x) => x.compId === c.id && x.memberId === j.memberId && x.idx === idx); a?.choice.forEach((ch) => { const k = counts.find((x) => x.id === ch); if (k) k.n++ }) }
  return counts
}
/** first name only (privacy of minors on shared screens) */
export const firstName = (name: string) => name.split(/\s+/)[0]
export type { Question }
;(globalThis as unknown as { __tokenLive: unknown }).__tokenLive = { project, grade, simAnswer, pointsFor, liveIssues, shownStatus, elapsedOf, liveEligible, newRoomCode, distribution }

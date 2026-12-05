/* fictional TOKEN Live fixtures: one waiting room open now (host-paced), one published with results, one draft with a missing model answer, one waiting for review */
import type { LiveComp, LiveJoin, LiveAnswer, Question, State, Member, Tx } from '../types'
import * as L from '../engine/live'

export function liveSeed(T: string, bank: Question[], members: Member[], tx: (memberId: string, at: string, amount: number, source: string, ref: string) => Tx) {
  const at = (minFromNow: number) => { const d = new Date(T); d.setMinutes(d.getMinutes() + minFromNow); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }
  const qs = (from: number, n: number) => bank.slice(from, from + n).map((q) => structuredClone(q))
  const base = (id: string, extra: Partial<LiveComp>): LiveComp => ({ ...L.newLive('p1', at(5), ['fe']), id, at: T, log: [{ at: T, by: 'p1', what: 'اتعملت' }], ...extra })
  const lv1 = base('lv1', { title: 'تحدي سفر أعمال الرسل', desc: 'مسابقة مباشرة: كل الناس على نفس السؤال في نفس اللحظة. الأسرع والأصح يكسب.', familyIds: ['fe', 'fs'], questions: qs(0, 4), timeSec: 20, mode: 'host', status: 'waiting', startAt: at(5) })
  const c4 = members.filter((m) => m.classId === 'c4' && m.id !== 'mar').slice(0, 3)
  const lv2: LiveComp = base('lv2', { title: 'مسابقة الأمثال المباشرة', familyIds: ['fe'], questions: qs(4, 3), timeSec: 15, status: 'published', startAt: at(-24 * 60), publishedAt: at(-24 * 60 + 20) })
  lv2.run = { t0: new Date(at(-24 * 60)).getTime(), pausedMs: 0, skips: {}, next: {}, sims: 2, endedAt: new Date(at(-24 * 60 + 2)).getTime() }
  const joins: LiveJoin[] = [{ compId: 'lv1', memberId: 'sim-lv1-0', at: 0, sim: true, name: L.SIM_NAMES[0] }, { compId: 'lv1', memberId: 'sim-lv1-1', at: 0, sim: true, name: L.SIM_NAMES[1] }]
  const answers: LiveAnswer[] = []
  ;[...c4, members.find((m) => m.id === 'mar')!].forEach((m, k) => {
    joins.push({ compId: 'lv2', memberId: m.id, at: lv2.run!.t0 - 60000 })
    lv2.questions.forEach((q, i) => { const right = (k + i) % 3 !== 1 || m.id === 'mar'; const wrong = q.options.find((o) => !q.correct.includes(o.id))!; answers.push({ compId: 'lv2', memberId: m.id, idx: i, choice: right ? [...q.correct] : [wrong.id], ms: 2400 + k * 900 + i * 300, at: 0 }) })
  })
  joins.push({ compId: 'lv2', memberId: 'sim-lv2-0', at: 0, sim: true, name: L.SIM_NAMES[0] }, { compId: 'lv2', memberId: 'sim-lv2-1', at: 0, sim: true, name: L.SIM_NAMES[1] })
  lv2.results = L.grade({ liveJoins: joins, liveAnswers: answers, members, config: {} } as unknown as State, lv2)
  lv2.rewardTx = {}
  for (const r of lv2.results) if (!r.sim && r.reward > 0) lv2.rewardTx[r.memberId] = tx(r.memberId, at(-24 * 60 + 20), r.reward, `المسابقة المباشرة — ${lv2.title} (المركز ${r.rank})`, 'lv2').id
  lv2.log.unshift({ at: at(-24 * 60 + 20), by: 'p1', what: 'النتايج اتنشرت' })
  const q3 = qs(8, 3); q3[2].correct = []
  const lv3 = base('lv3', { title: 'مسابقة المزامير (مسودة)', questions: q3, status: 'draft', startAt: at(26 * 60) })
  const lv4 = base('lv4', { title: 'أبطال الإيمان — مباشر', familyIds: ['fe'], questions: qs(11, 3), status: 'review', by: 's3a', owner: 's3a', startAt: at(48 * 60) })
  return { live: [lv1, lv4, lv3, lv2], liveJoins: joins, liveAnswers: answers }
}

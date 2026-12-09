import { compSeed } from './compseed'
import { seedRules } from '../engine/tokrules'
import { liveSeed } from './liveseed'
import { planSeed } from './planseed'
import { releaseSeed } from './releaseseed'
import { DEFAULT_REASONS } from '../engine/exc'
import type { MemberException, FamilyStructure, RegRequest, AttCorrection } from '../types'
// Fictional demo data. Every name is invented. Deterministic so a reset gives the same world.
import type { State, Member, Staff, ClassRoom, Tx, Session, Attendance, EventItem, Booking, Withdrawal, FollowUp, Notice, AuditEntry, ActivityKey, Payment } from '../types'
import { DEFAULT_CONFIG, localISO, addDays, streak, weekCounted, statusFromPayment, parseLocal } from '../engine/rules'
import { PERMS } from '../engine/perm'

let seed = 20261202
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
let idc = 0
const uid = (p: string) => p + (++idc).toString(36)

const BOYS = ['مينا', 'كيرلس', 'بيشوي', 'أبانوب', 'بولا', 'مارك', 'يوسف', 'جرجس', 'مايكل', 'بيتر', 'أندرو', 'فادي', 'شنودة', 'ديفيد', 'كاراس', 'يوأنس', 'مكاريوس', 'جورج', 'ماركو', 'أنطونيوس', 'فيلوباتير', 'رافائيل']
const GIRLS = ['ساندي', 'إيريني', 'دميانة', 'يوستينا', 'مريم', 'كاترين', 'فبرونيا', 'ماريا', 'جوليا', 'ميرنا', 'كارين', 'مارتينا', 'إيفون', 'سارة', 'ريتا', 'ماريان', 'أنجيل', 'كيرستين', 'ليديا', 'فيرينا', 'تريزا', 'مونيكا']
const FATHERS = ['عادل', 'فادي', 'شريف', 'سامح', 'رامي', 'مجدي', 'ناجي', 'عماد', 'حنا', 'وجيه', 'عاطف', 'سمير', 'نبيل', 'رأفت', 'صموئيل', 'جرجس', 'منير', 'فايز', 'إسحق', 'لطفي', 'ميلاد', 'صبحي']

export const DEMO = { member: 'mar', servant: 's4a', score: 'p1', admin: 'a1', super: 'z1' }

export function createSeed(): State {
  seed = 20261202; idc = 0
  const now = new Date()
  const today = localISO(now).slice(0, 10)
  const T = today + 'T' + localISO(now).slice(11)
  const dow = now.getDay() // 0 Sun..6 Sat
  const weekStart = addDays(today + 'T00:00', -((dow + 1) % 7)) // last Saturday
  const W = 13 // 12 completed weeks + current
  const ws = (i: number) => addDays(weekStart, -(W - 1 - i) * 7) // Saturday of week i
  const at = (i: number, dayOffset: number, time: string) => addDays(ws(i), dayOffset).slice(0, 10) + 'T' + time
  const meetOffset = (dow + 1) % 7 // meeting held on the demo weekday

  const classes: ClassRoom[] = [
    { id: 'c1', name: 'أولى إعدادي بنين', short: '1 إعدادي ب', gender: 'm', familyId: 'fe', grade: 7 },
    { id: 'c2', name: 'أولى إعدادي بنات', short: '1 إعدادي ت', gender: 'f', familyId: 'fe', grade: 7 },
    { id: 'c3', name: 'تانية إعدادي بنين', short: '2 إعدادي ب', gender: 'm', familyId: 'fe', grade: 8 },
    { id: 'c4', name: 'تانية إعدادي بنات', short: '2 إعدادي ت', gender: 'f', familyId: 'fe', grade: 8 },
    { id: 'c5', name: 'تالتة إعدادي بنين', short: '3 إعدادي ب', gender: 'm', familyId: 'fe', grade: 9 },
    { id: 'c6', name: 'تالتة إعدادي بنات', short: '3 إعدادي ت', gender: 'f', familyId: 'fe', grade: 9 },
    { id: 'c7', name: 'أولى ثانوي بنين', short: '1 ثانوي ب', gender: 'm', familyId: 'fs', grade: 10 },
    { id: 'c8', name: 'أولى ثانوي بنات', short: '1 ثانوي ت', gender: 'f', familyId: 'fs', grade: 10 },
    { id: 'c9', name: 'خامسة ابتدائي بنين', short: '5 ابتدائي ب', gender: 'm', familyId: 'fp', grade: 5 },
    { id: 'c10', name: 'خامسة ابتدائي بنات', short: '5 ابتدائي ت', gender: 'f', familyId: 'fp', grade: 5 },
    { id: 'c11', name: 'سادسة ابتدائي بنين', short: '6 ابتدائي ب', gender: 'm', familyId: 'fp', grade: 6 },
    { id: 'c12', name: 'تانية ثانوي بنات', short: '2 ثانوي ت', gender: 'f', familyId: 'fs', grade: 11 },
  ]
  const sizes = [15, 15, 16, 16, 15, 15, 12, 12, 9, 9, 8, 10]

  let acc = 1000
  const cred = (u?: string, pw?: string) => ({ username: u ?? 'tk' + (++acc), password: pw ?? String(100000 + Math.floor(rnd() * 899999)), mustChange: !u, active: true })
  const staff: Staff[] = [
    { id: 'a1', name: 'أ. مجدي حنا', role: 'admin', hue: 345, ...cred('admin', '1234'), mustChange: false, familyId: 'fe', finance: true },
    { id: 'a2', name: 'أ. نادية رزق', role: 'admin', hue: 300, ...cred('primary', '1234'), mustChange: false, familyId: 'fp', finance: true },
    { id: 'a3', name: 'أ. فادي جرجس', role: 'admin', hue: 210, ...cred('secondary', '1234'), mustChange: false, familyId: 'fs', finance: false },
    { id: 'p1', name: 'بيتر صموئيل', role: 'score', hue: 30, ...cred('peter', '1234'), mustChange: false },
    { id: 'p2', name: 'مارتينا فؤاد', role: 'score', hue: 200, ...cred() },
  ]
  const servantNames: [string, string][] = [['كيرلس نبيل', 'مينا رأفت'], ['تريزا منير', 'فيرينا لطفي'], ['بولا رأفت', 'جرجس ميلاد'], ['مريم فايز', 'ماريان صبحي'], ['أندرو سمير', 'فادي إسحق'], ['نرمين عاطف', 'سارة وجيه'], ['مايكل جورج', 'شنودة عادل'], ['إيريني حنا', 'مونيكا يوسف'], ['رامي عادل', 'شادي سمير'], ['ناردين وجيه', 'كاترين عاطف'], ['يوسف حليم', 'أندرو ناجي'], ['دميانة نصحي', 'سارة مكرم']]
  classes.forEach((c, i) => servantNames[i].forEach((nm, k) => { const id = `s${i + 1}${k ? 'b' : 'a'}`; staff.push({ id, name: nm, role: 'servant', classId: c.id, hue: Math.floor(rnd() * 360), ...(id === 's4a' ? { ...cred('mariam', '1234'), mustChange: false } : id === 's4b' ? { ...cred('marian', '1234'), mustChange: false } : cred()), finance: k === 0 || id === 's3b' }) }))

  const members: Member[] = []
  const prop: Record<string, number> = {}
  classes.forEach((c, ci) => {
    const used = new Set<string>()
    for (let k = 0; k < sizes[ci]; k++) {
      let name = ''
      do { name = pick(c.gender === 'm' ? BOYS : GIRLS) + ' ' + pick(FATHERS) } while (used.has(name) || name === 'مارينا عادل')
      used.add(name)
      const id = ci === 3 && k === 0 ? 'mar' : 'u' + ci + k.toString(36)
      if (id === 'mar') name = 'مارينا عادل'
      members.push({ id, name, gender: c.gender, classId: c.id, hue: Math.floor(rnd() * 360), weeks: [], bibleWeek: 0, ...(id === 'mar' ? { ...cred('marina', '1234'), mustChange: false } : cred()), guardianPhone: '010' + String(10000000 + Math.floor(rnd() * 89999999)) })
      prop[id] = 0.2 + rnd() * 0.62
    }
  })

  // attendance history
  members.forEach((m, idx) => {
    const p = prop[m.id]
    const absentFrom = idx % 23 === 5 ? 3 : idx % 31 === 7 ? 4 : idx % 29 === 11 ? 5 : 0
    for (let i = 0; i < W; i++) {
      let b = 0
      if (rnd() < p) b |= 1
      if (rnd() < p * 0.95 && i < W - 1) b |= 2
      if (rnd() < p + 0.1) b |= 4
      if (absentFrom && i >= W - 1 - absentFrom) b = 0
      m.weeks.push(b)
    }
  })
  const mar = members.find((m) => m.id === 'mar')!
  mar.weeks = [5, 7, 3, 5, 1, 7, 5, 7, 6, 5, 7, 5, 1]
  // two more absent cases in Marina's class with history
  const c4 = members.filter((m) => m.classId === 'c4' && m.id !== 'mar')
  c4[2].weeks = [5, 5, 7, 1, 5, 4, 5, 5, 4, 0, 0, 0, 0]
  c4[5].weeks = [7, 5, 5, 5, 7, 5, 1, 4, 0, 0, 0, 0, 0]
  c4[8].weeks = [5, 1, 4, 5, 5, 4, 1, 5, 5, 0, 0, 0, 0]
  c4[11].weeks = [7, 7, 5, 7, 5, 7, 7, 5, 7, 4, 1, 4, 0]

  // ledger
  const ledger: Tx[] = []
  const tx = (memberId: string, atS: string, item: Tx['item'], amount: number, kind: Tx['kind'], by: string, source: string, extra: Partial<Tx> = {}) => {
    const t: Tx = { id: uid('t'), memberId, at: atS, item, amount, kind, by, source, ...extra }
    ledger.push(t); return t
  }
  const yearStart = addDays(ws(0), -3)
  members.forEach((m) => {
    const p = prop[m.id]
    const opening = m.id === 'mar' ? 1520 : Math.round((rnd() * 1300 * p) / 5) * 5
    if (opening > 0) tx(m.id, yearStart.slice(0, 10) + 'T09:00', 'opening', opening, 'opening', 'system', 'رصيد السنة الخدمية اللي فاتت (التوكن ما بتنتهيش)')
    const cls = staff.find((s) => s.classId === m.classId)!.id
    let run = 0
    for (let i = 0; i < W; i++) {
      const b = m.weeks[i]
      if (b & 1) tx(m.id, at(i, 0, '19:40'), 'vespers', 15, 'earn', cls, 'QR — جلسة العشية')
      if (b & 4) tx(m.id, at(i, 1, '10:15'), 'liturgy', 15, 'earn', cls, 'QR — جلسة القداس')
      if (b & 2) { const late = rnd() < 0.18; tx(m.id, at(i, meetOffset, late ? '19:12' : '18:20'), late ? 'meeting_late' : 'meeting', late ? 8 : 15, 'earn', cls, 'QR — جلسة الاجتماع') }
      if (i < W - 1) {
        const bible = rnd() < p ? (rnd() < 0.6 ? 10 : 5) : 0
        if (bible) tx(m.id, at(i, 6, '21:00'), 'bible', bible, 'earn', 'system', 'تلقائي من مسابقة الكتاب المقدس')
        run = weekCounted(b) ? run + 1 : 0
        const cyc = run === 0 ? 0 : ((run - 1) % 12) + 1
        if (cyc === 4) tx(m.id, at(i, 6, '22:00'), 'streak4', 20, 'earn', 'system', 'تلقائي — سلسلة الحضور')
        if (cyc === 8) tx(m.id, at(i, 6, '22:00'), 'streak8', 35, 'earn', 'system', 'تلقائي — سلسلة الحضور')
        if (cyc === 12) tx(m.id, at(i, 6, '22:00'), 'streak12', 50, 'earn', 'system', 'تلقائي — سلسلة الحضور')
        if ((i === 3 || i === 7 || i === 11) && [0, 1, 2, 3].every((k) => weekCounted(m.weeks[i - k]))) tx(m.id, at(i, 6, '23:00'), 'monthly', 25, 'earn', 'system', 'تلقائي — الالتزام لمدة شهر')
        if (rnd() < p * 0.12) tx(m.id, at(i, meetOffset, '18:50'), 'initiative', 20, 'earn', pick(['p1', 'p2']), 'خادم التقييم — المبادرة')
        if (rnd() < 0.05) tx(m.id, at(i, 5, '17:30'), 'special', 5, 'earn', pick(['p1', 'p2']), 'خادم التقييم — الاجتماع الخاص')
        if (rnd() < 0.04) tx(m.id, at(i, meetOffset, '19:30'), 'competition', 5, 'earn', 'p1', 'خادم التقييم — مسابقة عامة')
      }
    }
    if (rnd() < p * 0.55) tx(m.id, at(5, 6, '16:00'), 'retreat', 50, 'earn', 'p2', 'خادم التقييم — خلوة أكتوبر')
  })
  // Marina's 4-week bonus is earned naturally above; make one manual correction example (reversal)
  const marDup = tx('mar', at(9, meetOffset, '18:22'), 'meeting', 15, 'earn', 's4a', 'QR — جلسة الاجتماع')
  const rev = tx('mar', at(9, meetOffset, '21:05'), 'reversal', -15, 'reversal', 'a1', 'تصحيح: تسجيل مكرر في نفس الجلسة', { ref: marDup.id })
  marDup.reversedBy = rev.id

  // sessions
  const sessions: Session[] = []
  const attendance: Attendance[] = []
  classes.forEach((c, ci) => {
    const sv = `s${ci + 1}a`
    for (let i = W - 3; i < W; i++) {
      sessions.push({ id: uid('ss'), type: 'vespers', classId: c.id, title: 'عشية السبت', date: at(i, 0, '18:00').slice(0, 10), start: '18:00', end: '20:00', status: 'closed', createdBy: sv })
      sessions.push({ id: uid('ss'), type: 'liturgy', classId: c.id, title: 'قداس الأحد', date: at(i, 1, '07:30').slice(0, 10), start: '07:30', end: '10:30', status: 'closed', createdBy: sv })
      if (i < W - 1) sessions.push({ id: uid('ss'), type: 'meeting', classId: c.id, title: 'الاجتماع الأسبوعي', date: at(i, meetOffset, '18:00').slice(0, 10), start: '18:00', end: '20:30', status: 'closed', createdBy: sv })
    }
    // closed sessions of the last weeks get attendance records pointing at the exact ledger transaction
    sessions.filter((x) => x.classId === c.id && x.status === 'closed').forEach((x) => {
      const items = x.type === 'meeting' ? ['meeting', 'meeting_late'] : [x.type]
      ledger.filter((tr) => tr.at.slice(0, 10) === x.date && items.includes(tr.item) && tr.kind === 'earn' && members.find((mm) => mm.id === tr.memberId)?.classId === c.id).forEach((tr) => attendance.push({ id: uid('at'), sessionId: x.id, memberId: tr.memberId, at: tr.at, by: sv, tokens: tr.amount, txId: tr.id }))
    })
    const open: Session = { id: 'open-' + c.id, type: 'meeting', classId: c.id, title: 'الاجتماع الأسبوعي', date: today, start: '17:00', end: '21:00', status: 'open', createdBy: sv }
    sessions.push(open)
    sessions.push({ id: uid('ss'), type: 'vespers', classId: c.id, title: 'عشية السبت', date: addDays(weekStart, 7).slice(0, 10), start: '18:00', end: '20:00', status: 'scheduled', createdBy: sv })
    sessions.push({ id: uid('ss'), type: 'liturgy', classId: c.id, title: 'قداس الأحد', date: addDays(weekStart, 8).slice(0, 10), start: '07:30', end: '10:30', status: 'scheduled', createdBy: sv })
    // some members already scanned into today's meeting
    members.filter((m) => m.classId === c.id && m.id !== 'mar' && m.weeks[W - 1] !== 0).slice(0, ci === 3 ? 9 : 6 + (ci % 4)).forEach((m, k) => {
      const tm = `17:${String(20 + k * 3).padStart(2, '0')}`
      const t = tx(m.id, today + 'T' + tm, 'meeting', 15, 'earn', sv, 'QR — جلسة الاجتماع')
      attendance.push({ id: uid('at'), sessionId: open.id, memberId: m.id, at: today + 'T' + tm, by: sv, tokens: 15, txId: t.id })
      m.weeks[W - 1] |= 2
    })
  })

  // events
  const D = (k: number, time = '07:00') => addDays(today + 'T' + time, k)
  const allSeats = (vals: number[]) => Object.fromEntries(classes.map((c, i) => [c.id, vals[i]]))
  const baseRefund = [{ daysBefore: 30, refundPct: 100 }, { daysBefore: 21, refundPct: 75 }, { daysBefore: 14, refundPct: 50 }, { daysBefore: 0, refundPct: 0 }]
  const events: EventItem[] = [
    { id: 'e1', type: 'trip', title: 'رحلة دير الأنبا بيشوي', desc: 'يوم كامل في وادي النطرون: قداس في الدير، زيارة مزار القديس، وغدا جماعي. التجمع قدام الكنيسة.', place: 'وادي النطرون', date: D(52), price: 450, capacity: 60, deadline: D(39, '23:59'), minPct: 25, refund: baseRefund, payDays: 7, priority: 'attendance', status: 'open', attendTokens: 0, collectors: Object.fromEntries(classes.map((c, i) => [c.id, { primary: `s${i + 1}a`, backup: c.id === 'c3' ? 's3b' : '' }])), needsApproval: true, methods: { cash: true, instapay: true },
      cond: { on: true, pct: 60, period: '3m', customWeeks: 8, criteria: { vespers: true, meeting: false, liturgy: true }, exceptions: [] },
      quota: { on: true, seats: allSeats([8, 7, 8, 13, 7, 8, 0, 0, 0, 0, 0, 0]) } },
    { id: 'e2', type: 'conference', title: 'مؤتمر الشباب الروحي', desc: 'تلات أيام في بيت المؤتمرات: كلمات روحية، ورش، تسبحة، وأنشطة. حضور المؤتمر بالـ QR بياخد 30 توكن.', place: 'بيت المؤتمرات — الكينج مريوط', date: D(65), endDate: D(67), price: 900, capacity: 80, deadline: D(50, '23:59'), minPct: 25, refund: baseRefund, payDays: 10, priority: 'first', status: 'open', attendTokens: 30, collectors: Object.fromEntries(classes.map((c, i) => [c.id, { primary: `s${i + 1}a`, backup: '' }])), needsApproval: true, methods: { cash: true, instapay: true },
      cond: { on: false, pct: 50, period: '3m', customWeeks: 8, criteria: { vespers: true, meeting: true, liturgy: true }, exceptions: [] },
      quota: { on: false, seats: allSeats([10, 10, 10, 10, 10, 10, 10, 10, 0, 0, 0, 10]) } },
    { id: 'e3', type: 'trip', title: 'رحلة وادي الريان', desc: 'رحلة يوم للفيوم: الشلالات ووادي الحيتان وصلاة في دير الملاك غبريال.', place: 'الفيوم', date: D(74), price: 380, capacity: 40, deadline: D(60, '23:59'), minPct: 25, refund: baseRefund, payDays: 7, priority: 'first', status: 'open', attendTokens: 0, collectors: Object.fromEntries(classes.map((c, i) => [c.id, { primary: `s${i + 1}a`, backup: '' }])), needsApproval: true, methods: { cash: true, instapay: true },
      cond: { on: false, pct: 50, period: '1m', customWeeks: 8, criteria: { vespers: true, meeting: true, liturgy: true }, exceptions: [] },
      quota: { on: false, seats: allSeats([5, 5, 5, 5, 5, 5, 3, 3, 0, 0, 0, 4]) } },
    { id: 'e4', type: 'summer', title: 'مصيف مرسى مطروح', desc: 'خمس أيام مصيف للخدمة كلها. الحجز بيفتح أول مايو.', place: 'مرسى مطروح', date: D(222), endDate: D(226), price: 2400, capacity: 120, deadline: D(190, '23:59'), opensAt: D(150, '09:00'), minPct: 25, refund: baseRefund, payDays: 14, priority: 'balance', status: 'soon', attendTokens: 0, collectors: Object.fromEntries(classes.map((c, i) => [c.id, { primary: `s${i + 1}a`, backup: '' }])), needsApproval: true, methods: { cash: true, instapay: true },
      cond: { on: true, pct: 50, period: '6m', customWeeks: 8, criteria: { vespers: true, meeting: true, liturgy: true }, exceptions: [] },
      quota: { on: true, seats: allSeats([15, 15, 15, 15, 15, 15, 15, 15, 8, 8, 8, 12]) } },
    { id: 'e5', type: 'trip', title: 'رحلة دير مارجرجس بالرزيقات', desc: 'رحلة اتعملت الشهر اللي فات.', place: 'الأقصر', date: D(-10), price: 520, capacity: 32, deadline: D(-24, '23:59'), minPct: 25, refund: baseRefund, payDays: 7, priority: 'first', status: 'closed', attendTokens: 0, collectors: Object.fromEntries(classes.map((c, i) => [c.id, { primary: `s${i + 1}a`, backup: '' }])), needsApproval: false, methods: { cash: true, instapay: false },
      cond: { on: false, pct: 50, period: '3m', customWeeks: 8, criteria: { vespers: true, meeting: true, liturgy: true }, exceptions: [] },
      quota: { on: false, seats: allSeats([4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0]) } },
  ]

  const bookings: Booking[] = []
  const book = (e: EventItem, m: Member, atS: string, tokens: number, cashPaid: number, status?: Booking['status']) => {
    const cashDue = e.price - tokens
    const st = status ?? statusFromPayment({ cashDue, cashPaid })
    const payments: Payment[] = []
    if (cashPaid > 0 && st !== 'waitlisted') { const insta = rnd() < 0.35; payments.push({ id: uid('pay'), amount: cashPaid, method: insta ? 'instapay' : 'cash', ref: insta ? String(400000000 + Math.floor(rnd() * 99999999)) : undefined, at: addDays(atS, 2), by: insta ? m.id : staff.find((x) => x.classId === m.classId)!.id, status: 'verified', decidedBy: staff.find((x) => x.classId === m.classId)!.id, decidedAt: addDays(atS, 2) }) }
    const b: Booking = { id: uid('b'), eventId: e.id, memberId: m.id, at: atS, tokens, cashDue, cashPaid, status: st, deadline: (() => { const dl = addDays(atS, e.payDays); return dl > T ? dl : addDays(T, 3 + (bookings.length % 6)) })(), approval: 'approved', approvedBy: staff.find((x) => x.classId === m.classId)!.id, payments, planMethod: 'cash', history: [{ at: atS, status: st === 'waitlisted' ? 'waitlisted' : statusFromPayment({ cashDue, cashPaid: 0 }), note: st === 'waitlisted' ? 'انضم لقايمة الانتظار' : 'حجز من التطبيق' }] }
    if (st !== 'waitlisted' && tokens > 0) tx(m.id, atS, 'booking', -tokens, 'spend', m.id, 'حجز: ' + e.title, { ref: b.id })
    if (cashPaid > 0 && st !== 'waitlisted') b.history.push({ at: addDays(atS, 2), status: statusFromPayment({ cashDue, cashPaid }), note: `استلام ${cashPaid} جنيه كاش` })
    if (st === 'waitlisted') { b.waitTokens = tokens; b.tokens = 0; b.cashDue = 0; b.deadline = undefined }
    bookings.push(b); return b
  }
  const bal = (id: string) => ledger.filter((t) => t.memberId === id).reduce((a, t) => a + t.amount, 0)
  const tokensFor = (e: EventItem, m: Member) => { const min = Math.ceil(e.price * e.minPct / 100); const b = bal(m.id); return Math.max(min, Math.min(Math.round(e.price * 0.8 / 5) * 5, Math.round((b * (0.2 + rnd() * 0.4)) / 5) * 5)) }
  // e1 by class quota; c2 full with waitlist; Marina's class has room
  const fill: Record<string, number> = { c1: 6, c2: 7, c3: 5, c4: 7, c5: 4, c6: 6 }
  classes.forEach((c) => {
    const pool = members.filter((m) => m.classId === c.id && m.id !== 'mar' && bal(m.id) >= 113).sort((a, b) => prop[b.id] - prop[a.id])
    pool.slice(0, fill[c.id] ?? 0).forEach((m, k) => {
      const tk = tokensFor(events[0], m); const due = 450 - tk
      const paid = k % 3 === 0 ? due : k % 3 === 1 ? Math.min(due, 100) : 0
      book(events[0], m, D(-12 + k, '20:' + String(10 + k).padStart(2, '0')), tk, paid)
    })
    if (c.id === 'c2') pool.slice(fill.c2, fill.c2 + 3).forEach((m, k) => book(events[0], m, D(-3 + k, '21:00'), 113, 0, 'waitlisted'))
  })
  // pending approvals routed to Marina's class collector (s4a)
  const shot = (amt: number, ref: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="#f4f1f6"/><rect x="20" y="20" width="260" height="380" rx="18" fill="#fff" stroke="#ddd"/><circle cx="150" cy="90" r="30" fill="#37836B"/><path d="M136 90l10 10 18-20" stroke="#fff" stroke-width="6" fill="none"/><text x="150" y="160" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#333">تحويل ناجح (صورة تجريبية)</text><text x="150" y="210" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="#111">${amt} EGP</text><text x="150" y="250" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#666">Ref ${ref}</text><text x="150" y="380" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#999">نموذج للعرض فقط</text></svg>`)
  const c4pool = members.filter((m) => m.classId === 'c4' && m.id !== 'mar' && !bookings.some((b) => b.memberId === m.id && b.eventId === 'e1') && bal(m.id) >= 113)
  c4pool.slice(0, 2).forEach((m, k) => {
    const b = book(events[0], m, D(-k, '13:' + String(10 + k * 9)), 150, 0)
    b.approval = 'pending'; b.approvedBy = undefined; b.history = [{ at: b.at, status: 'pending_payment', note: 'حجز من التطبيق — مستني اعتماد الخادم المسؤول' }]
    const sp = ledger.find((x) => x.ref === b.id && x.kind === 'spend'); if (sp) { sp.kind = 'hold'; sp.item = 'booking_hold' as Tx['item']; sp.source = 'توكن محجوزة لحد اعتماد: ' + events[0].title; b.holdTokens = b.tokens }
    if (k === 0) { const ref = '5873' + String(10000 + k); b.planMethod = 'instapay'; b.payments.push({ id: uid('pay'), amount: 300, method: 'instapay', ref, shot: shot(300, ref), at: b.at, by: m.id, status: 'submitted' }) }
  })
  const c4booked = bookings.filter((b) => b.eventId === 'e1' && b.approval === 'approved' && members.find((m) => m.id === b.memberId)?.classId === 'c4' && b.cashDue - b.cashPaid > 0)
  if (c4booked[0]) { const b = c4booked[0]; const left = b.cashDue - b.cashPaid; const ref = '9142' + String(20000 + left); b.planMethod = 'instapay'; b.payments.push({ id: uid('pay'), amount: left, method: 'instapay', ref, shot: shot(left, ref), at: D(0, '09:40'), by: b.memberId, status: 'submitted' }) }

  // e2 conference: Marina partial
  const e2pool = members.filter((m) => m.id !== 'mar' && bal(m.id) >= 225).sort(() => rnd() - 0.5).slice(0, 40)
  e2pool.forEach((m, k) => { const tk = tokensFor(events[1], m); const due = 900 - tk; book(events[1], m, D(-20 + (k % 18), '19:30'), tk, k % 2 ? due : Math.min(due, 200)) })
  const marB = book(events[1], mar, D(-6, '15:12'), 360, 300)
  void marB
  // e3 full + general waitlist
  const e3pool = members.filter((m) => m.id !== 'mar' && bal(m.id) >= 95).sort(() => rnd() - 0.5)
  e3pool.slice(0, 40).forEach((m, k) => { const tk = tokensFor(events[2], m); book(events[2], m, D(-15 + (k % 12), '18:45'), tk, k % 4 === 0 ? 0 : k % 4 === 1 ? Math.min(100, 380 - tk) : 380 - tk) })
  e3pool.slice(40, 44).forEach((m, k) => book(events[2], m, D(-2 + k * 0.3, '22:10'), 95, 0, 'waitlisted'))
  // e5 past
  members.filter((m) => bal(m.id) >= 130 && classes.find((c) => c.id === m.classId)!.familyId === 'fe').sort(() => rnd() - 0.5).slice(0, 30).forEach((m, k) => {
    const tk = 130 + Math.round(rnd() * 39) * 5; const b = book(events[4], m, D(-45 + (k % 10), '20:00'), tk, 520 - tk)
    b.status = k < 26 ? 'attended' : k < 28 ? 'no_show' : 'refunded'
    if (b.status === 'refunded') { b.refundTokens = tk; b.refundCash = 520 - tk; tx(m.id, D(-40, '11:00'), 'refund', tk, 'refund', 'a1', 'استرداد: ' + events[4].title, { ref: b.id }); b.history.push({ at: D(-40, '11:00'), status: 'cancelled', note: 'إلغاء قبل الرحلة بشهر' }, { at: D(-40, '11:05'), status: 'refunded', note: 'استرداد كامل حسب الجدول' }) }
    else b.history.push({ at: D(-10, '07:30'), status: b.status, note: b.status === 'attended' ? 'QR في الرحلة' : 'ما حضرش يوم الرحلة' })
  })

  // withdrawals
  const withdrawals: Withdrawal[] = []
  const rich = members.filter((m) => m.id !== 'mar' && bal(m.id) >= 1000).sort((a, b) => bal(b.id) - bal(a.id))
  rich.slice(0, 4).forEach((m, k) => {
    const amount = [1000, 1200, 1000, 1500][k]
    if (bal(m.id) < amount) return
    const atS = D(-k - 1, '16:' + String(10 + k * 7).padStart(2, '0'))
    const h = tx(m.id, atS, 'withdraw_hold', -amount, 'hold', m.id, 'حجز طلب سحب كاش')
    withdrawals.push({ id: uid('w'), memberId: m.id, amount, at: atS, status: 'pending', holdTx: h.id })
  })
  rich.slice(4, 9).forEach((m, k) => {
    const atS = addDays(yearStart, -20 + k).slice(0, 10) + 'T12:00'
    const h = tx(m.id, atS, 'withdraw_hold', -1000, 'hold', m.id, 'حجز طلب سحب كاش')
    withdrawals.push({ id: uid('w'), memberId: m.id, amount: 1000, at: atS, status: 'approved', holdTx: h.id, decidedBy: 'a1', decidedAt: addDays(atS, 2) })
  })

  // follow-ups
  const followups: FollowUp[] = [
    { id: uid('f'), memberId: c4[5].id, at: D(-9, '20:30'), by: 's4a', note: 'كلمت مامتها، عندها دروس الشهر ده. اتفقنا تحضر القداس على الأقل.', channel: 'call' },
    { id: uid('f'), memberId: c4[5].id, at: D(-16, '19:00'), by: 's4b', note: 'بعتلها رسالة، ردت إنها بخير.', channel: 'message' },
    { id: uid('f'), memberId: c4[2].id, at: D(-20, '18:00'), by: 's4a', note: 'زيارة في البيت مع تاسوني ماريان. كانت عيانة وخفّت.', channel: 'visit' },
  ]

  const notices: Notice[] = [
    { id: uid('n'), to: 'mar', at: D(0, '09:10'), title: 'السلسلة قربت تكمل 8 أسابيع', body: 'حضرتِ العشية الأسبوع ده. لو حضرتِ الاجتماع النهارده الأسبوع يتحسب وتاخدي 35 توكن.', kind: 'streak', route: 'm-progress' },
    { id: uid('n'), to: 'mar', at: D(-1, '20:02'), title: '20 توكن اتضافت', body: 'المبادرة في الاجتماع: قراءة الآيات.', kind: 'token', route: 'm-wallet' },
    { id: uid('n'), to: 'mar', at: D(-3, '12:00'), title: 'رحلة جديدة', body: 'رحلة دير الأنبا بيشوي. الحجز مفتوح.', kind: 'event', route: 'm-events', read: true },
    { id: uid('n'), to: 's4a', at: D(0, '08:00'), title: '3 محتاجين افتقاد', body: 'غياب 3 أسابيع أو أكتر في فصلك.', kind: 'follow', route: 's-follow' },
    { id: uid('n'), to: 'a1', at: D(0, '08:00'), title: 'حالات غياب 4 أسابيع', body: 'فيه مخدومين غايبين 4 أسابيع، ومحتاجين متابعة.', kind: 'follow', route: 'a-service' },
    { id: uid('n'), to: 'a1', at: D(-1, '16:20'), title: 'طلبات سحب جديدة', body: 'فيه طلبات سحب كاش مستنية موافقتك.', kind: 'withdraw', route: 'a-finance' },
    { id: uid('n'), to: 'p1', at: D(0, '09:00'), title: 'مسابقة الجمعة', body: 'ما تنساش تسجّل الفريق الكسبان بعد المسابقة.', kind: 'system', route: 'p-award' },
  ]
  const audit: AuditEntry[] = [
    { id: uid('l'), at: D(-1, '21:10'), by: 's5a', action: 'تسجيل يدوي', detail: 'حضور يدوي في العشية — السبب: نسي الموبايل (المرة الرابعة الشهر ده لنفس المخدوم)', flag: true },
    { id: uid('l'), at: D(-2, '14:00'), by: 'a1', action: 'تعديل إعداد', detail: 'نقط المبادرة من 25 لـ 20 بعد مراجعة التكلفة' },
    { id: uid('l'), at: at(9, meetOffset, '21:05'), by: 'a1', action: 'حركة عكسية', detail: 'عكس 15 توكن لمارينا عادل: تسجيل مكرر' },
  ]
  const yearStartStr = yearStart
  void yearStartStr; void streak; void parseLocal

  /* fictional illustrated photos (no real people), class tiles, event covers and galleries */
  staff.push({ id: 'g1', name: 'أ. سمير لبيب', role: 'admin', general: true, hue: 20, ...cred('general', '1234'), mustChange: false, overrides: [{ perm: 'releases.manage', mode: 'allow', by: 'system', at: today + 'T09:00', reason: 'مسؤول الإصدارات التقني في المعاينة (تجريبي)' }] })
  const hs = (s: string) => { let x = 7; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x }
  const sex = (f: Staff) => f.role === 'servant' ? classes.find((c) => c.id === f.classId)!.gender : f.id === 'p2' ? 'f' : 'm'
  staff.forEach((f) => { f.photo = `gen:avatar:${sex(f)}:${f.id}`; if (f.role === 'servant') f.assignments = [{ id: 'as' + f.id, classId: f.classId!, kind: 'primary', from: yearStart.slice(0, 10) }] })
  // a servant with two classes in one family, and one serving in two families
  const bola = staff.find((f) => f.id === 's3a')!; Object.assign(bola, { username: 'bola', password: '1234', mustChange: false }); bola.assignments!.push({ id: 'as-bola2', classId: 'c5', kind: 'additional', from: D(-30).slice(0, 10) })
  const mic = staff.find((f) => f.id === 's7a')!; Object.assign(mic, { username: 'michael', password: '1234', mustChange: false }); mic.assignments!.push({ id: 'as-mic2', classId: 'c11', kind: 'additional', from: D(-20).slice(0, 10) })
  members.forEach((m) => { if (m.id === 'mar' || hs(m.id) % 3 === 0) { m.photo = `gen:avatar:${m.gender}:${m.id}`; m.photoConsent = true } })
  classes.forEach((c) => { c.image = `gen:class:${c.id}` })
  events[0].familyId = 'fe'; events[4].familyId = 'fe'
  followups.forEach((f) => { f.classId = members.find((m) => m.id === f.memberId)?.classId })
  events.forEach((e) => { e.cover = `gen:event:${e.type}:${e.id}` })
  events[4].gallery = ['gen:event:trip:g1', 'gen:event:trip:g2', 'gen:event:season:g3']
  events[1].gallery = ['gen:event:conference:g4', 'gen:event:season:g5']
  notices.forEach((n) => { if (n.kind === 'event' || n.kind === 'booking') { const e = events.find((x) => n.body.includes(x.title) || n.title.includes(x.title)); if (e) n.image = e.cover } })
  { const lc = members.find((m) => m.classId === 'c4' && m.id !== 'mar'); if (lc) lc.legacyCode = 'OLD-0103' }
  const cs = compSeed(today, yearStart, members, (x) => tx(x.memberId, x.at, x.item, x.amount, x.kind, x.by, x.source, { label: x.label, ref: x.ref }))
  const ls = liveSeed(T, cs.questions, members, (m, at, amount, source, ref) => tx(m, at, 'live_comp', amount, 'earn', 'p1', source, { ref }))
  staff.forEach((f) => { if (f.id === 'p1') f.resp = ['competitions', 'comp_publish', 'comp_host', 'comp_results', 'comp_regrade']; if (f.id === 's3a') f.resp = ['competitions'] })
  // demo for «مخدوم يخدم في اجتماع آخر»: serves in another meeting at the same time, so few attendance tokens
  members.push({ id: 'kyr', name: 'كيرلس ماهر', gender: 'm', classId: 'c3', hue: 210, weeks: [1, 0, 4, 0, 0, 1, 0, 0, 4, 0, 0, 1, 0], bibleWeek: 0, ...cred('kyrillos', '1234'), mustChange: false, guardianPhone: '01011112222' })
  tx('kyr', D(-40, '10:30'), 'liturgy', 15, 'earn', 's3a', 'حضور القداس'); tx('kyr', D(-12, '19:10'), 'vespers', 15, 'earn', 's3a', 'حضور العشية'); tx('kyr', D(-5, '18:40'), 'initiative', 20, 'earn', 's3a', 'مشاركة في مبادرة')
  const pickM = (cid: string, k: number) => members.filter((m) => m.classId === cid && m.active)[k]?.id
  const ys10 = yearStart.slice(0, 10)
  const exceptions: MemberException[] = [
    { id: 'x1', memberId: pickM('c7', 2)!, version: 1, attendance: true, tokens: true, fullCash: true, reasonId: 'r-serve', duration: 'year', from: ys10, status: 'active', by: 'a3', at: ys10 + 'T10:00', updatedBy: 'a3', updatedAt: ys10 + 'T10:00', approvedBy: 'a3', history: [{ at: ys10 + 'T10:00', by: 'a3', what: 'اتفعّل' }] },
    { id: 'x2', memberId: pickM('c2', 4)!, version: 2, attendance: true, tokens: true, fullCash: true, reasonId: 'r-study', duration: 'range', from: D(-60).slice(0, 10), to: D(8).slice(0, 10), status: 'active', by: 'a1', at: D(-60), updatedBy: 'a1', updatedAt: D(-20), approvedBy: 'a1', history: [{ at: D(-20), by: 'a1', what: 'اتمدّ', old: D(-10).slice(0, 10), new: D(8).slice(0, 10) }, { at: D(-60), by: 'a1', what: 'اتفعّل' }] },
    { id: 'x3', memberId: pickM('c5', 3)!, version: 1, attendance: true, tokens: true, fullCash: true, reasonId: 'r-move', duration: 'manual', from: D(-90).slice(0, 10), status: 'revoked', by: 'a1', at: D(-90), updatedBy: 'a1', updatedAt: D(-30), revokedBy: 'a1', revokedAt: D(-30), history: [{ at: D(-30), by: 'a1', what: 'اتلغى: رجع يحضر بانتظام' }, { at: D(-90), by: 'a1', what: 'اتفعّل' }] },
    { id: 'x4', memberId: pickM('c7', 5)!, version: 1, attendance: true, tokens: true, fullCash: true, reasonId: 'r-work', note: 'شغل بعد المدرسة يوم الاجتماع', duration: 'year', from: D(0).slice(0, 10), status: 'pending', by: 's7a', at: D(-1), updatedBy: 's7a', updatedAt: D(-1), history: [{ at: D(-1), by: 's7a', what: 'طلب استثناء' }] },
  ]
  /* ===== 0.9.0: different family structures, a family without classes, registrations and correction demo ===== */
  // أسرة خريجين (Structure C: no classes — members belong to the family through an implicit unit)
  classes.push({ id: 'c13', name: 'أسرة خريجين', short: 'خريجين', gender: 'm', familyId: 'fg', implicit: true, image: 'gen:class-cover:c13' })
  staff.push({ id: 'a4', name: 'أ. رامز عادل', role: 'admin', hue: 160, username: 'grads', password: '1234', mustChange: false, active: true, familyId: 'fg', finance: false, photo: 'gen:avatar:m:a4' })
  ;[['s13a', 'ريمون سمير', 'raymond', 'm'], ['s13b', 'نرمين فؤاد', 'nermine', 'f']].forEach(([id, nm, un, g]) => staff.push({ id, name: nm, role: 'servant', classId: 'c13', hue: id === 's13a' ? 20 : 280, username: un, password: '1234', mustChange: false, active: true, finance: id === 's13a', photo: `gen:avatar:${g}:${id}`, assignments: [{ id: 'as' + id, classId: 'c13', kind: 'primary', from: yearStart.slice(0, 10) }] }))
  const gradNames = ['أبانوب سعيد', 'مارينا جميل', 'بيتر فايز', 'كاترين نصيف', 'مينا عاطف', 'سارة رفعت', 'جون مجدي', 'إيريني سامح', 'فادي شكري', 'دميانة لبيب', 'أنطونيوس كمال', 'مريم هاني']
  gradNames.forEach((nm, k) => {
    const id = 'gm' + (k + 1); const weeks = Array.from({ length: W }, (_, i) => ((k + i) % 4 === 0 ? 0 : (k + i) % 3 === 0 ? 5 : 7))
    members.push({ id, name: nm, gender: k % 2 ? 'f' : 'm', classId: 'c13', hue: (k * 37) % 360, weeks, bibleWeek: 0, ...(k === 0 ? { username: 'abanoub', password: '1234', mustChange: false, active: true } : cred()), photo: `gen:avatar:${k % 2 ? 'f' : 'm'}:${id}` })
    tx(id, yearStart.slice(0, 10) + 'T09:00', 'opening', 200 + k * 35, 'opening', 'system', 'رصيد السنة الخدمية اللي فاتت (التوكن ما بتنتهيش)')
  })
  const gOpen: Session = { id: 'open-c13', type: 'meeting', classId: 'c13', title: 'اجتماع الخريجين', date: today, start: '17:00', end: '22:00', status: 'open', createdBy: 's13a' }
  sessions.push(gOpen)
  ;['gm2', 'gm3', 'gm5'].forEach((mid, k) => { const tm = `19:0${k * 2}`; const t = tx(mid, today + 'T' + tm, 'meeting', 15, 'earn', 's13a', 'QR — اجتماع الخريجين'); attendance.push({ id: uid('at'), sessionId: gOpen.id, memberId: mid, at: today + 'T' + tm, by: 's13a', tokens: 15, txId: t.id }); members.find((m) => m.id === mid)!.weeks[W - 1] |= 2 })
  // Structure A for إعدادي: every class has a class admin (the second servant)
  ;['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].forEach((cid, i) => { classes.find((c) => c.id === cid)!.adminId = `s${i + 1}b` })
  const structures: Record<string, Partial<FamilyStructure>> = {
    fe: { useClasses: true, classAdmins: true, regApproval: 'approval', attCorrection: 'class_admin', attOwnOnly: true, attWindowHours: 48, attAfterClose: 'family_admin' },
    fp: { useClasses: true, classAdmins: false, regApproval: 'direct', attCorrection: 'direct', attOwnOnly: false, attWindowHours: 72, attAfterClose: 'same' },
    fs: { useClasses: true, classAdmins: false, coordinator: true, regApproval: 'approval', attCorrection: 'family_admin', attAfterClose: 'family_admin' },
    fg: { useClasses: false, classAdmins: false, regApproval: 'direct', attCorrection: 'direct', attOwnOnly: true, attWindowHours: 24, attAfterClose: 'family_admin' },
  }
  const c4m = members.filter((m) => m.classId === 'c4' && m.id !== 'mar')
  const openC4 = attendance.filter((a) => a.sessionId === 'open-c4')
  const regRequests: RegRequest[] = [
    { id: 'rg1', familyId: 'fe', status: 'pending', data: { name: 'جوليا فايز', gender: 'f', classId: 'c4', phone: '01055500111', guardianPhone: c4m[0].guardianPhone ?? '01000000001', guardianName: 'فايز جرجس', address: 'شارع الهرم — عمارة 12' }, by: 's4a', at: D(-1, '20:10'), history: [{ at: D(-1, '20:10'), by: 's4a', what: 'اتبعت للاعتماد' }] },
    { id: 'rg2', familyId: 'fs', status: 'correction', data: { name: 'يوسف', gender: 'm', classId: 'c7', guardianPhone: '0101234' }, by: 's7a', at: D(-3, '19:00'), history: [{ at: D(-2, '11:00'), by: 'a3', what: 'رجع للتصحيح', note: 'اكتب الاسم الثلاثي ورقم ولي الأمر صح' }, { at: D(-3, '19:00'), by: 's7a', what: 'اتبعت للاعتماد' }] },
  ]
  const corrections: AttCorrection[] = openC4.length > 1 ? [{ id: 'cr1', attendanceId: openC4[1].id, memberId: openC4[1].memberId, sessionId: 'open-c4', type: 'cancel', reason: 'اتسجلت بالغلط مكان أختها', by: 's4a', at: D(0, '17:50'), status: 'pending' }] : []
  return {
    regRequests, corrections, reconciles: [], tokenRules: seedRules(DEFAULT_CONFIG.values, yearStart.slice(0, 10)), ...ls, ...planSeed(today, members), invites: [], recoveries: [], inbox: [], deletions: [], imports: [], devices: [], notifPrefs: {}, releases: releaseSeed(T), client: { version: '0.9.0', patch: 0, update: { state: 'idle', progress: 0 } },
    exceptions, excReasons: DEFAULT_REASONS.map((r) => ({ ...r })),
    questions: cs.questions, competitions: cs.competitions, attempts: cs.attempts, clockOffsetMin: 0,
    version: 10, migrations: ['v11-accounts', 'v11-comp-split', 'v12-result-privacy', 'v12-qtypes'], now: T, classes, members, staff, sessions, attendance, ledger, withdrawals, events, bookings,
    followups, notices, audit, awards: [], offlineQueue: [], online: true,
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG)),
    prefs: { theme: 'system', notify: { token: true, event: true, withdraw: true, streak: true, booking: true }, onboarded: false, loggedIn: false },
    role: 'member', userId: DEMO.member, bibleAnswered: [],
    perms: JSON.parse(JSON.stringify(PERMS)), pendingCreds: null,
    org: {
      church: { name: 'كنيسة القديسة دميانة', place: 'الهرم', logo: 'gen:church-logo:1', cover: 'gen:church-cover:1', loc: { label: 'كنيسة القديسة دميانة (موقع تجريبي)', line: 'شارع الكنيسة، الطالبية، الهرم، الجيزة', lat: 29.9862, lng: 31.1448, placeId: 'pl-church', mapsLink: 'https://www.google.com/maps?q=29.9862,31.1448', source: 'search' } },
      families: [
        { id: 'fp', name: 'أسرة ابتدائي', logo: 'gen:family-logo:fp', cover: 'gen:family-cover:fp', adminIds: ['a2'], structure: structures.fp },
        { id: 'fe', name: 'أسرة إعدادي', logo: 'gen:family-logo:fe', cover: 'gen:family-cover:fe', adminIds: ['a1'], structure: structures.fe },
        { id: 'fg', name: 'أسرة خريجين', logo: 'gen:family-logo:fg', cover: 'gen:family-cover:fg', adminIds: ['a4'], structure: structures.fg },
        { id: 'fs', name: 'أسرة ثانوي', logo: 'gen:family-logo:fs', cover: 'gen:family-cover:fs', adminIds: ['a3'], structure: structures.fs, coordinatorId: 's7a' },
      ],
    },
    orgHistory: [
      { id: 'oh1', personId: 's3a', personKind: 'staff', kind: 'assign', toClass: 'c5', toFamily: 'fe', effective: D(-30).slice(0, 10), reason: 'نقص خدام في تالتة إعدادي بنين', by: 'a1', at: D(-31, '18:00'), status: 'done', payload: { assignmentKind: 'additional' } },
      { id: 'oh2', personId: 's7a', personKind: 'staff', kind: 'assign', toClass: 'c11', toFamily: 'fp', effective: D(-20).slice(0, 10), reason: 'دعم أسرة ابتدائي في الأنشطة', by: 'g1', at: D(-21, '19:00'), status: 'done', payload: { assignmentKind: 'additional' } },
    ],
    soundPrefs: {},
    content: [
      { id: 'k1', kind: 'reading', title: 'قراءة الأسبوع: معجزة الخمس خبزات', body: 'اقرا الإصحاح مع عيلتك، وجاوب سؤال الكتاب المقدس اليومي.', ref: 'يوحنا 6: 1–14', image: 'gen:reading:k1', active: true, at: D(-2, '10:00'), by: 'a1' },
      { id: 'k2', kind: 'competition', title: 'مسابقة حفظ المزمور 23', body: 'سمّع المزمور لخادم فصلك قبل آخر الشهر. البند التقييمي «مسابقة عامة» بيتسجل للفايزين.', date: D(20, '18:00'), image: 'gen:competition:k2', active: true, at: D(-3, '12:00'), by: 'a1' },
      { id: 'k3', kind: 'announcement', title: 'اجتماع خاص للشباب يوم الجمعة', body: 'لقاء بعد القداس في قاعة البابا كيرلس، ومعاه فطار جماعي.', image: 'gen:announcement:k3', active: true, at: D(-1, '20:00'), by: 'a1' },
      { id: 'k4', kind: 'announcement', title: 'الحجز في رحلة دير الأنبا بيشوي مفتوح', body: 'الأماكن محدودة وفيه حصة لكل فصل.', image: 'gen:event:trip:e1', active: true, at: D(-4, '17:00'), by: 'a1' },
    ],
  }
}

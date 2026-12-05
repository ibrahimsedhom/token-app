/* Fictional demo content for the daily competition module. Bible references are standard, well-known passages. */
import type { Question, Competition, Attempt, Tx, Member } from '../types'
import { grade, DEFAULT_COMP, shuffled } from '../engine/comp'

type Q = [string, string[], number[], string, string?] // text, options, correct indexes, reference, type
const BANK: Q[] = [
  ['من كان في البدء؟', ['موسى', 'الكلمة', 'إبراهيم', 'داود'], [1], 'يوحنا 1:1'],
  ['كام سفر في الأناجيل؟', ['3', '4', '5', '12'], [1], 'متى ومرقس ولوقا ويوحنا'],
  ['أول معجزة للسيد المسيح كانت فين؟', ['كفرناحوم', 'قانا الجليل', 'أورشليم', 'بيت عنيا'], [1], 'يوحنا 2:1-11'],
  ['اتولد السيد المسيح في مدينة…', ['الناصرة', 'بيت لحم', 'أريحا', 'السامرة'], [1], 'متى 2:1'],
  ['مين اللي غلب جليات؟', ['شاول', 'يوناثان', 'داود', 'صموئيل'], [2], '1 صموئيل 17'],
  ['يونان فضل في بطن الحوت كام يوم؟', ['يوم', 'يومين', '3 أيام', '7 أيام'], [2], 'يونان 1:17'],
  ['زكا طلع على شجرة إيه علشان يشوف يسوع؟', ['زيتون', 'جميزة', 'تين', 'نخل'], [1], 'لوقا 19:4'],
  ['عدد التلاميذ الاتني عشر', ['10', '12', '70', '7'], [1], 'متى 10:1-4'],
  ['«الرب راعيّ فلا يعوزني شيء» من مزمور رقم…', ['1', '23', '51', '91'], [1], 'مزمور 23:1'],
  ['دانيال اترمى في جب…', ['الأسود', 'النار', 'المية', 'الحيات'], [0], 'دانيال 6'],
  ['مين اللي بنى الفلك؟', ['إبراهيم', 'نوح', 'موسى', 'يعقوب'], [1], 'تكوين 6'],
  ['يوسف اتباع على إيد…', ['أبوه', 'إخواته', 'فرعون', 'التجار المصريين'], [1], 'تكوين 37'],
  ['مثل السامري الصالح موجود في إنجيل…', ['متى', 'مرقس', 'لوقا', 'يوحنا'], [2], 'لوقا 10:25-37'],
  ['بطرس أنكر المسيح كام مرة؟', ['مرة', 'مرتين', '3 مرات', '7 مرات'], [2], 'متى 26:69-75'],
  ['الصلاة الربانية علّمها المسيح لتلاميذه', ['صح', 'غلط'], [0], 'متى 6:9-13', 'tf'],
  ['إسحق هو ابن إبراهيم وسارة', ['صح', 'غلط'], [0], 'تكوين 21:1-3', 'tf'],
  ['مين من دول من الاتني عشر تلميذ؟ (اختار كل الصح)', ['بطرس', 'بولس', 'يوحنا', 'برنابا'], [0, 2], 'متى 10:2-4', 'multi'],
]

export function compSeed(today: string, yearStart: string, members: Member[], addTx: (t: Omit<Tx, 'id'>) => Tx) {
  const day = (k: number) => { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10) }
  const questions: Question[] = BANK.map(([text, opts, cor, ref, type], i) => {
    const id = 'q' + String(i + 1).padStart(3, '0')
    const options = opts.map((o, j) => ({ id: `${id}o${j + 1}`, text: o }))
    return { id, text, type: (type as Question['type']) ?? 'single', options, correct: cor.map((c) => options[c].id), score: 1, ref, explanation: ref, version: 1, bank: true, category: 'الكتاب المقدس', by: 'p1', at: yearStart }
  })
  const pick = (k: number, n = 5) => Array.from({ length: n }, (_, j) => ({ ...questions[(k * 3 + j) % questions.length] }))
  const titles = ['أسبوع الأناجيل', 'أبطال العهد القديم', 'معجزات المسيح', 'أمثال المسيح', 'التلاميذ', 'المزامير', 'رحلة مع يوسف', 'دانيال ورفاقه', 'آباء الإيمان', 'كلمة اليوم', 'مسابقة الأسبوع']
  const comps: Competition[] = []
  const mk = (k: number, extra: Partial<Competition> = {}): Competition => ({
    id: 'cp' + (k + 10), title: titles[(k + 11) % titles.length], desc: 'خمس أسئلة من قراءة الأسبوع. اقرا الأول وبعدين جاوب.', cover: `gen:event:conference:cp${k + 10}`,
    subject: 'الكتاب المقدس', questions: pick(k + 10), date: day(k), open: DEFAULT_COMP.open, close: DEFAULT_COMP.close, attempts: 1,
    status: 'scheduled', owner: 'p1', by: 'p1', at: yearStart, version: 1, log: [{ at: yearStart, by: 'p1', what: 'اتجدولت' }], ...extra,
  })
  for (let k = -6; k <= 4; k++) comps.push(mk(k, k < -1 ? { resultsPublished: true } : {}))
  // a draft prepared ahead, with one question still missing its model answer
  const draftQs = pick(20).map((q, i) => (i === 2 ? { ...q, id: 'qd3', correct: [] } : q))
  comps.push(mk(5, { id: 'cp-draft', title: 'مسابقة نهاية الأسبوع (مسودة)', status: 'draft', questions: draftQs, log: [{ at: yearStart, by: 's3a', what: 'اتعملت مسودة' }], owner: 's3a', by: 's3a' }))
  // past attempts: about 40% of إعدادي members take each closed competition; Marina took most of them
  const attempts: Attempt[] = []
  const eligibleIds = members.filter((m) => m.active).map((m) => m.id)
  comps.filter((c) => c.date < today).forEach((c, ci) => {
    eligibleIds.forEach((mid, mi) => {
      const take = mid === 'mar' ? ci !== 2 : (mi * 7 + ci * 3) % 10 < 4
      if (!take) return
      const answers: Record<string, string[]> = {}
      c.questions.forEach((q, qi) => { const right = (mi + qi + ci) % 5 !== 0 || mid === 'mar' && qi !== 4; answers[q.id] = [right ? q.correct[0] : q.options.find((o) => !q.correct.includes(o.id))!.id] })
      const g = grade(c.questions, answers, DEFAULT_COMP)
      const reward = Math.floor((g.pct / 100) * DEFAULT_COMP.maxReward * (g.pct >= DEFAULT_COMP.minPctForReward ? 1 : 0))
      const at = `${c.date}T22:${String(10 + (mi % 40)).padStart(2, '0')}:00`
      const t = reward > 0 ? addTx({ memberId: mid, at, item: 'daily_comp', label: 'المسابقة اليومية: ' + c.title, amount: reward, kind: 'earn', by: 'system', source: 'تصحيح تلقائي', ref: c.id }) : undefined
      attempts.push({ id: `at-${c.id}-${mid}`, compId: c.id, memberId: mid, answers, order: shuffled(c.questions.map((q) => q.id), mid + c.id), startedAt: `${c.date}T22:0${mi % 9}:00`, submittedAt: at, score: g.score, max: g.max, pct: g.pct, correct: g.correct, reward, txId: t?.id, gradedVersion: 1 })
    })
  })
  const extra = extraQuestions(yearStart)
  return { questions: [...questions, ...extra], competitions: comps, attempts }
}
/** 0.12 (§207): one reviewed demo question for each new type, appended to the bank only (seed competitions keep their questions).
    The complete-the-verse sample is a PLACEHOLDER from an unapproved demo source — it contains no Bible text. */
export function extraQuestions(yearStart: string): Question[] {
  const by = 'p1', at = yearStart, base = { score: 1, version: 1, bank: true, by, at }
  return [
    { ...base, id: 'qt-order', type: 'order', text: 'رتّب أول 3 أسفار في الكتاب المقدس', options: [{ id: 'qto1', text: 'التكوين' }, { id: 'qto2', text: 'الخروج' }, { id: 'qto3', text: 'اللاويين' }], correct: ['qto1', 'qto2', 'qto3'], category: 'الكتاب المقدس', ref: 'فهرس العهد القديم', explanation: 'التكوين ثم الخروج ثم اللاويين.' },
    { ...base, id: 'qt-match', type: 'match', text: 'وصّل كل شخصية بالحدث', options: [{ id: 'qtm1', text: 'نوح' }, { id: 'qtm2', text: 'داود' }, { id: 'qtm3', text: 'يونان' }], matches: [{ id: 'qtr1', text: 'الفلك' }, { id: 'qtr2', text: 'جليات' }, { id: 'qtr3', text: 'الحوت' }], pairs: { qtm1: 'qtr1', qtm2: 'qtr2', qtm3: 'qtr3' }, correct: [], category: 'الكتاب المقدس', ref: 'تكوين 6، 1 صموئيل 17، يونان 1', explanation: 'نوح والفلك، داود وجليات، يونان والحوت.' },
    { ...base, id: 'qt-short', type: 'short', text: 'كام عدد التلاميذ اللي اختارهم المسيح؟ (اكتب الرقم أو الكلمة)', options: [], correct: [], accepted: ['12', '١٢', 'اتناشر', 'اثنا عشر', 'اثنى عشر'], category: 'الكتاب المقدس', ref: 'متى 10:1-4', explanation: 'اتنين وعشر تلميذ — ١٢.' },
    { ...base, id: 'qt-poll', type: 'poll', text: 'تحب المسابقة الجاية تبقى عن إيه؟', options: [{ id: 'qtp1', text: 'العهد القديم' }, { id: 'qtp2', text: 'العهد الجديد' }, { id: 'qtp3', text: 'القديسين' }], correct: [], category: 'استطلاع' },
    { ...base, id: 'qt-verse', type: 'verse', text: 'كمّل الآية (عينة تجريبية من غير نص كتابي)', options: [], correct: [], accepted: ['الكلمة'], verse: { sourceId: 'src-demo', book: 'يوحنا', chapter: 1, verse: '1', prompt: '[هنا بيتحط نص الآية من الترجمة المعتمدة، والكلمة الناقصة مكانها ___ ]', reviewedBy: 'p1' }, category: 'كمّل الآية', ref: 'يوحنا 1:1', explanation: 'عينة لتجربة الواجهة بس — النص الحقيقي من المصدر اللي الكنيسة تعتمده.' },
    { ...base, id: 'qt-audio', type: 'audio', text: 'اسمع المقطع (محاكاة) واختار رقم المقطع اللي اتشغّل', options: [{ id: 'qta1', text: 'المقطع 1' }, { id: 'qta2', text: 'المقطع 2' }, { id: 'qta3', text: 'المقطع 3' }], correct: ['qta2'], audio: { label: 'المقطع 2 (محاكاة — مفيش ملف صوت)', seconds: 12 }, category: 'تجربة الواجهة', explanation: 'سؤال تجريبي لواجهة الصوت بس.' },
  ]
}

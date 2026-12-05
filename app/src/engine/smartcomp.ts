/* Smart competition engine (pure functions): grading contracts per question type, Arabic answer normalization,
   competition quality check, question-bank statistics, TOKEN Teams fair scoring and the deterministic
   «مساعد إعداد المسابقات الذكي» simulation.

   IMPORTANT: the assistant here is a deterministic fixture simulation labelled «محاكاة». It does not call any AI
   provider, never publishes, never changes balances and never grants permissions. Every draft it produces must be
   reviewed by an authorized person, and it never produces Bible quotations — only questions with verified model
   answers and chapter-level references. */
import type { Question, State, LiveComp, LiveResult, Competition } from '../types'
import { questionIssues } from './comp'

// ---------- Arabic normalization (for short-text answers and duplicate detection) ----------
const DIAC = /[ً-ْٰـ]/g // tashkeel + superscript alef + tatweel
export function normAr(s: string) {
  return (s ?? '')
    .replace(DIAC, '')
    .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim().toLowerCase()
}

// ---------- question types & grading contracts ----------
export type QKind = 'single' | 'multi' | 'tf' | 'image' | 'order' | 'match' | 'verse' | 'short' | 'audio' | 'poll'
export type ContractStatus = 'implemented' | 'engine_only' | 'proposed' | 'deferred'
export const QTYPES: { kind: QKind; label: string; status: ContractStatus; grading: string }[] = [
  { kind: 'single', label: 'اختيار واحد', status: 'implemented', grading: 'صح لو الاختيار = الإجابة النموذجية الوحيدة' },
  { kind: 'multi', label: 'اختيار متعدد', status: 'implemented', grading: 'صح لو مجموعة الاختيارات = مجموعة الإجابات النموذجية بالظبط (مفيش درجة جزئية)' },
  { kind: 'tf', label: 'صح وغلط', status: 'implemented', grading: 'اختيارين بالظبط وإجابة نموذجية واحدة' },
  { kind: 'image', label: 'سؤال بصورة', status: 'implemented', grading: 'نفس عقد الاختيار الواحد/المتعدد والصورة جزء من السؤال' },
  { kind: 'order', label: 'رتّب', status: 'engine_only', grading: 'صح لو الترتيب مطابق بالكامل — عقد التصحيح مختبر، واجهة السحب مؤجلة' },
  { kind: 'match', label: 'وصّل', status: 'engine_only', grading: 'صح لو كل الأزواج صح — عقد التصحيح مختبر، واجهة التوصيل مؤجلة' },
  { kind: 'short', label: 'إجابة قصيرة', status: 'engine_only', grading: 'مطابقة بعد توحيد الحروف العربية والتشكيل مع أي إجابة مقبولة من قائمة يعتمدها المسؤول' },
  { kind: 'verse', label: 'كمّل الآية', status: 'proposed', grading: 'مقترح: محتاج نص كتابي معتمد من صاحب المنتج — مش هنولّد آيات' },
  { kind: 'audio', label: 'سؤال صوتي', status: 'deferred', grading: 'مؤجل للإنتاج: محتاج تخزين ملفات صوت وتشغيل موثوق على كل الأجهزة' },
  { kind: 'poll', label: 'استطلاع بدون تصحيح', status: 'engine_only', grading: 'من غير درجة ومن غير مكافأة ومش بيدخل في الترتيب' },
]
export type AnyAnswer = { choice?: string[]; order?: string[]; pairs?: Record<string, string>; text?: string }
export type GradingSpec = { kind: QKind; correct?: string[]; order?: string[]; pairs?: Record<string, string>; accepted?: string[] }
/** returns true/false, or null for ungraded kinds (poll) and unsupported kinds */
export function gradeAnswer(q: GradingSpec, a: AnyAnswer): boolean | null {
  const same = (x: string[] = [], y: string[] = []) => x.length === y.length && x.every((v) => y.includes(v))
  switch (q.kind) {
    case 'single': case 'tf': case 'image': return (a.choice?.length ?? 0) === 1 && same(a.choice, q.correct)
    case 'multi': return same(a.choice, q.correct)
    case 'order': return !!q.order && !!a.order && a.order.length === q.order.length && a.order.every((v, i) => v === q.order![i])
    case 'match': { const k = Object.keys(q.pairs ?? {}); return k.length > 0 && Object.keys(a.pairs ?? {}).length === k.length && k.every((x) => a.pairs?.[x] === q.pairs![x]) }
    case 'short': { const t = normAr(a.text ?? ''); return !!t && (q.accepted ?? []).some((x) => normAr(x) === t) }
    case 'poll': return null
    default: return null
  }
}

// ---------- quality check (فحص جودة المسابقة) ----------
export type QualityItem = { level: 'error' | 'warn'; q?: number; text: string }
export function qualityCheck(questions: Question[], timeSec?: number): { items: QualityItem[]; errors: number; warns: number; score: number } {
  const items: QualityItem[] = []
  questions.forEach((q, i) => { for (const x of questionIssues(q)) items.push({ level: 'error', q: i, text: x }) })
  const seen = new Map<string, number>()
  questions.forEach((q, i) => { const k = normAr(q.text); if (!k) return; if (seen.has(k)) items.push({ level: 'error', q: i, text: `مكرر مع سؤال ${seen.get(k)! + 1}` }); else seen.set(k, i) })
  questions.forEach((q, i) => {
    if (!q.explanation?.trim()) items.push({ level: 'warn', q: i, text: 'مفيش شرح للإجابة' })
    if (!q.category) items.push({ level: 'warn', q: i, text: 'مفيش تصنيف' })
    if ((q.category === 'كتاب مقدس' || q.book) && !q.ref?.trim()) items.push({ level: 'warn', q: i, text: 'سؤال كتابي من غير مرجع (سفر وأصحاح)' })
    if (timeSec && q.text.length > 140 && timeSec < 20) items.push({ level: 'warn', q: i, text: 'السؤال طويل والوقت قصير' })
    if (q.options.some((o) => o.text.length > 80)) items.push({ level: 'warn', q: i, text: 'اختيار طويل جدًا للموبايل' })
  })
  // all model answers in the same option position is a guessable pattern
  const single = questions.filter((q) => q.type !== 'multi' && q.correct.length === 1)
  if (single.length >= 4) { const pos = single.map((q) => q.options.findIndex((o) => o.id === q.correct[0])); if (pos.every((p) => p === pos[0])) items.push({ level: 'warn', text: 'كل الإجابات الصح في نفس مكان الاختيار — ممكن تتخمن' }) }
  if (!questions.length) items.push({ level: 'error', text: 'مفيش أسئلة' })
  const errors = items.filter((x) => x.level === 'error').length, warns = items.length - errors
  return { items, errors, warns, score: Math.max(0, 100 - errors * 20 - warns * 4) }
}

// ---------- question bank statistics ----------
export function bankStats(st: State) {
  const all: { q: Question; where: string }[] = [
    ...(st.questions ?? []).filter((q) => !q.archived).map((q) => ({ q, where: 'bank' })),
    ...st.competitions.flatMap((c: Competition) => c.questions.map((q) => ({ q, where: 'daily:' + c.id }))),
    ...st.live.flatMap((c) => c.questions.map((q) => ({ q, where: 'live:' + c.id }))),
  ]
  const byText = new Map<string, { q: Question; uses: string[] }>()
  for (const { q, where } of all) { const k = normAr(q.text); const x = byText.get(k); if (x) x.uses.push(where); else byText.set(k, { q, uses: [where] }) }
  // correct rate from real live answers (simulated participants excluded) and daily attempts
  const rate = new Map<string, { n: number; ok: number }>()
  const bump = (k: string, ok: boolean) => { const r = rate.get(k) ?? { n: 0, ok: 0 }; r.n++; if (ok) r.ok++; rate.set(k, r) }
  for (const a of st.liveAnswers) { const c = st.live.find((x) => x.id === a.compId); const q = c?.questions[a.idx]; if (q) bump(normAr(q.text), q.correct.length === a.choice.length && q.correct.every((v) => a.choice.includes(v))) }
  for (const at of st.attempts ?? []) { const c = st.competitions.find((x) => x.id === at.compId); for (const q of c?.questions ?? []) { const ans = at.submittedAt ? at.answers?.[q.id] : undefined; if (ans) bump(normAr(q.text), q.correct.length === ans.length && q.correct.every((v) => ans.includes(v))) } }
  return [...byText.entries()].map(([k, v]) => { const r = rate.get(k); return { id: v.q.id, text: v.q.text, category: v.q.category, version: v.q.version, usage: v.uses.filter((u) => u !== 'bank').length, duplicate: v.uses.filter((u) => u === 'bank').length > 1, attempts: r?.n ?? 0, correctRate: r && r.n ? Math.round((r.ok / r.n) * 100) : null } })
}

// ---------- TOKEN Teams ----------
export type Team = { id: string; name: string; memberIds: string[] }
/** deterministic balanced split (alternating by name order) — the host can review before start; frozen at start */
export function autoTeams(memberIds: { id: string; name: string }[], k: number): Team[] {
  const names = ['الفريق الأزرق', 'الفريق الأخضر', 'الفريق الذهبي', 'الفريق الأحمر']
  const sorted = [...memberIds].sort((a, b) => a.name.localeCompare(b.name, 'ar'))
  const teams: Team[] = Array.from({ length: Math.max(2, Math.min(4, k)) }, (_, i) => ({ id: 't' + (i + 1), name: names[i], memberIds: [] }))
  sorted.forEach((m, i) => teams[i % teams.length].memberIds.push(m.id))
  return teams
}
/** fair scoring: average correct answers per ASSIGNED member (absent members count as zero, so a bigger team has no advantage
 *  and a team gains nothing by leaving weak members out). Simulated participants never count. Zero is never a winner. */
export function teamScores(teams: Team[], results: LiveResult[]) {
  const rows = teams.map((t) => { const rs = results.filter((r) => !r.sim && t.memberIds.includes(r.memberId)); const sum = rs.reduce((a, r) => a + r.correct, 0); return { ...t, played: rs.length, sum, score: t.memberIds.length ? Math.round((sum / t.memberIds.length) * 100) / 100 : 0 } })
  const top = Math.max(0, ...rows.map((r) => r.score))
  return rows.map((r) => ({ ...r, winner: top > 0 && r.score === top }))
}

// ---------- smart builder (deterministic simulation) ----------
type Fx = { topic: string; diff: 1 | 2 | 3; text: string; options: string[]; correct: number; explanation: string; ref?: string; category: string }
export const BUILDER_TOPICS: Record<string, string> = { bible_books: 'أسفار الكتاب المقدس', church: 'كنيستنا والطقس', feasts: 'الأعياد والمناسبات' }
const FIX: Fx[] = [
  { topic: 'bible_books', diff: 1, text: 'كام عدد البشائر (الأناجيل) في العهد الجديد؟', options: ['3', '4', '5', '7'], correct: 1, explanation: 'متى ومرقس ولوقا ويوحنا.', category: 'كتاب مقدس', ref: 'العهد الجديد — البشائر الأربعة' },
  { topic: 'bible_books', diff: 1, text: 'إيه أول سفر في الكتاب المقدس؟', options: ['الخروج', 'التكوين', 'المزامير', 'متى'], correct: 1, explanation: 'سفر التكوين هو أول أسفار موسى الخمسة.', category: 'كتاب مقدس', ref: 'سفر التكوين ١' },
  { topic: 'bible_books', diff: 2, text: 'كام عدد أسفار العهد الجديد؟', options: ['24', '27', '39', '22'], correct: 1, explanation: 'العهد الجديد فيه 27 سفر.', category: 'كتاب مقدس', ref: 'فهرس العهد الجديد' },
  { topic: 'bible_books', diff: 2, text: 'إيه آخر سفر في الكتاب المقدس؟', options: ['يهوذا', 'الرؤيا', 'أعمال الرسل', 'العبرانيين'], correct: 1, explanation: 'سفر الرؤيا هو آخر الأسفار.', category: 'كتاب مقدس', ref: 'سفر الرؤيا' },
  { topic: 'bible_books', diff: 3, text: 'السفر اللي بعد أعمال الرسل في ترتيب العهد الجديد هو؟', options: ['رومية', 'كورنثوس الأولى', 'يعقوب', 'العبرانيين'], correct: 0, explanation: 'بعد أعمال الرسل تيجي رسالة رومية.', category: 'كتاب مقدس', ref: 'فهرس العهد الجديد' },
  { topic: 'church', diff: 1, text: 'كنيستنا على اسم مين؟', options: ['مار جرجس', 'القديسة دميانة', 'العذراء مريم', 'الأنبا أنطونيوس'], correct: 1, explanation: 'كنيسة القديسة دميانة بالهرم.', category: 'كنيستنا' },
  { topic: 'church', diff: 1, text: 'كام عدد التلاميذ الاتني عشر؟', options: ['7', '10', '12', '70'], correct: 2, explanation: 'الرب اختار اتني عشر تلميذ.', category: 'كتاب مقدس', ref: 'متى ١٠' },
  { topic: 'church', diff: 2, text: 'كام عدد أسرار الكنيسة السبعة؟', options: ['5', '6', '7', '12'], correct: 2, explanation: 'الأسرار السبعة في الكنيسة القبطية الأرثوذكسية.', category: 'عقيدة' },
  { topic: 'feasts', diff: 1, text: 'عيد العنصرة بييجي بعد عيد القيامة بكام يوم؟', options: ['40', '50', '30', '7'], correct: 1, explanation: 'العنصرة يوم الخمسين بعد القيامة.', category: 'أعياد', ref: 'أعمال الرسل ٢' },
  { topic: 'feasts', diff: 2, text: 'عيد الصعود بييجي بعد القيامة بكام يوم؟', options: ['40', '50', '12', '3'], correct: 0, explanation: 'الصعود بعد أربعين يوم من القيامة.', category: 'أعياد', ref: 'أعمال الرسل ١' },
  { topic: 'feasts', diff: 2, text: 'عيد الميلاد المجيد عندنا بيكون في أنهي شهر قبطي؟', options: ['توت', 'كيهك', 'طوبة', 'برمهات'], correct: 1, explanation: 'عيد الميلاد في 29 كيهك.', category: 'أعياد' },
]
/** deterministic: same topic/count/difficulty → same drafts. Never publishes; output is marked for human review. */
export function builderDraft(topic: string, count: number, maxDiff: 1 | 2 | 3, by: string, at: string): { questions: Question[]; note: string } {
  const pool = FIX.filter((f) => f.topic === topic && f.diff <= maxDiff)
  const qs = pool.slice(0, Math.max(1, Math.min(count, pool.length))).map((f, i): Question => ({
    id: `ai-${topic}-${i + 1}`, text: f.text, type: 'single', options: f.options.map((o, k) => ({ id: 'o' + (k + 1), text: o })), correct: ['o' + (f.correct + 1)], score: 1,
    explanation: f.explanation, ref: f.ref, category: f.category, version: 1, by, at, aiDraft: true,
  }))
  return { questions: qs, note: pool.length < count ? `المحاكاة عندها ${pool.length} سؤال بس في الموضوع ده` : '' }
}
export function liveWithTeamsFrozen(c: LiveComp) { return c.run?.teams ?? c.teams ?? [] }
;(globalThis as unknown as { __tokenSC: unknown }).__tokenSC = { normAr, gradeAnswer, qualityCheck, bankStats, autoTeams, teamScores, builderDraft, QTYPES }

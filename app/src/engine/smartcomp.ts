/* Smart competition engine (pure functions): grading contracts per question type, Arabic answer normalization,
   competition quality check, question-bank statistics, TOKEN Teams fair scoring and the deterministic
   «مساعد إعداد المسابقات الذكي» simulation.

   IMPORTANT: the assistant here is a deterministic fixture simulation labelled «محاكاة». It does not call any AI
   provider, never publishes, never changes balances and never grants permissions. Every draft it produces must be
   reviewed by an authorized person, and it never produces Bible quotations — only questions with verified model
   answers and chapter-level references. */
import type { Question, State, LiveComp, LiveResult, Competition } from '../types'
import { questionIssues } from './comp'
import * as QT from './qtypes'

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
export type ContractStatus = 'implemented' | 'simulated' | 'policy'
export const QTYPES: { kind: QKind; label: string; status: ContractStatus; grading: string }[] = [
  { kind: 'single', label: 'اختيار واحد', status: 'implemented', grading: 'صح لو الاختيار = الإجابة النموذجية الوحيدة' },
  { kind: 'multi', label: 'اختيار متعدد', status: 'implemented', grading: 'صح لو مجموعة الاختيارات = مجموعة الإجابات النموذجية بالظبط (المسابقة اليومية فيها إعداد للدرجة الجزئية)' },
  { kind: 'tf', label: 'صح وغلط', status: 'implemented', grading: 'اختيارين بالظبط وإجابة نموذجية واحدة' },
  { kind: 'image', label: 'سؤال بصورة', status: 'implemented', grading: 'نفس عقد الاختيار الواحد/المتعدد والصورة جزء من السؤال' },
  { kind: 'order', label: 'رتّب', status: 'implemented', grading: 'صح لو الترتيب مطابق بالكامل — المشارك بيرتّب بأزرار طلّع/نزّل' },
  { kind: 'match', label: 'وصّل', status: 'implemented', grading: 'صح لو كل الأزواج صح — المشارك بيختار مقابل كل عنصر' },
  { kind: 'short', label: 'إجابة قصيرة', status: 'implemented', grading: 'مطابقة بعد توحيد الحروف العربية والتشكيل مع أي صيغة من الإجابات المقبولة' },
  { kind: 'verse', label: 'كمّل الآية', status: 'policy', grading: 'الواجهة والتصحيح شغالين؛ النشر محتاج مصدر كتابي تعتمده الكنيسة — المصدر التجريبي مكان فاضي من غير نص' },
  { kind: 'audio', label: 'سؤال صوتي', status: 'simulated', grading: 'محاكاة: وصف ومدة من غير ملف، والتصحيح زي الاختيار الواحد' },
  { kind: 'poll', label: 'استطلاع بدون تصحيح', status: 'implemented', grading: 'من غير درجة ومن غير مكافأة ومش بيدخل في الدقة ولا الفوز' },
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
  for (const a of st.liveAnswers) { const c = st.live.find((x) => x.id === a.compId); const q = c?.questions[a.idx]; const sim = st.liveJoins.some((j) => j.compId === a.compId && j.memberId === a.memberId && j.sim); if (q && q.type !== 'poll' && !sim) bump(normAr(q.text), !!QT.isRight(q, a.choice)) }
  for (const at of st.attempts ?? []) { const c = st.competitions.find((x) => x.id === at.compId); for (const q of c?.questions ?? []) { const ans = at.submittedAt ? at.answers?.[q.id] : undefined; if (ans && q.type !== 'poll') bump(normAr(q.text), !!QT.isRight(q, ans)) } }
  return [...byText.entries()].map(([k, v]) => { const r = rate.get(k); return { id: v.q.id, text: v.q.text, category: v.q.category, version: v.q.version, usage: v.uses.filter((u) => u !== 'bank').length, duplicate: v.uses.filter((u) => u === 'bank').length > 1, attempts: r?.n ?? 0, correctRate: r && r.n ? Math.round((r.ok / r.n) * 100) : null } })
}

// ---------- TOKEN Teams ----------
export type Team = { id: string; name: string; memberIds: string[]; color?: string }
export const TEAM_COLORS = ['#2f5d9c', '#2e7d4f', '#b8862b', '#a3273a']
/** deterministic balanced split (alternating by name order) — the host can review before start; frozen at start */
export function autoTeams(memberIds: { id: string; name: string }[], k: number): Team[] {
  const names = ['الفريق الأزرق', 'الفريق الأخضر', 'الفريق الذهبي', 'الفريق الأحمر']
  const sorted = [...memberIds].sort((a, b) => a.name.localeCompare(b.name, 'ar'))
  const teams: Team[] = Array.from({ length: Math.max(2, Math.min(4, k)) }, (_, i) => ({ id: 't' + (i + 1), name: names[i], memberIds: [], color: TEAM_COLORS[i] }))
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
/** validation of a manual team plan (§212) */
export function teamPlanIssues(teams: Team[], eligible: string[]) {
  const out: string[] = []
  if (teams.length < 2) out.push('لازم فريقين على الأقل')
  if (teams.some((t) => !t.name.trim())) out.push('فيه فريق من غير اسم')
  if (new Set(teams.map((t) => t.name.trim())).size !== teams.length) out.push('فيه فريقين بنفس الاسم')
  const all = teams.flatMap((t) => t.memberIds)
  if (new Set(all).size !== all.length) out.push('فيه مخدوم في أكتر من فريق')
  if (all.some((m) => !eligible.includes(m))) out.push('فيه مخدوم مش من جمهور المسابقة')
  const un = eligible.filter((m) => !all.includes(m)); if (un.length) out.push(`${un.length} مخدوم من غير فريق — وزّعهم الأول`)
  if (teams.some((t) => !t.memberIds.length)) out.push('فيه فريق فاضي')
  const sizes = teams.map((t) => t.memberIds.length); const warn = Math.max(...sizes) - Math.min(...sizes) > 1 ? 'أحجام الفرق مختلفة — الدرجة بتتقسم على عدد أعضاء كل فريق فالمقارنة عادلة، بس الفريق الصغير كل عضو فيه بيأثر أكتر' : ''
  return { errors: out, warn, unassigned: un }
}
/* ---------- smart assistant review (§209, deterministic simulation) ---------- */
export type Advice = { qid: string; text: string; kind: 'duplicate' | 'ambiguous' | 'missing' | 'alternatives' | 'difficulty'; why: string; suggestion?: string }
export function assistantReview(qs: Question[]): Advice[] {
  const out: Advice[] = []; const seen = new Map<string, string>()
  for (const q of qs) {
    const k = normAr(q.text)
    if (seen.has(k)) out.push({ qid: q.id, text: q.text, kind: 'duplicate', why: 'نفس السؤال موجود قبل كده', suggestion: 'شيل التكرار أو غيّر الصياغة' }); else seen.set(k, q.id)
    if (QT.isScored(q) && questionIssues(q).length) out.push({ qid: q.id, text: q.text, kind: 'missing', why: questionIssues(q)[0], suggestion: 'كمّل الإجابة النموذجية قبل النشر' })
    const opts = q.options.map((o) => normAr(o.text))
    if (opts.some((o) => /كل ما سبق|لا شيء مما سبق|كل اللي فات/.test(o))) out.push({ qid: q.id, text: q.text, kind: 'ambiguous', why: 'اختيار «كل ما سبق» بيخلّي السؤال ملتبس', suggestion: 'استخدم «أكتر من إجابة» بدل كده' })
    if (/\b(ليس|مش|لا يوجد)\b/.test(q.text) && !/[«(].*(ليس|مش).*[»)]/.test(q.text)) out.push({ qid: q.id, text: q.text, kind: 'ambiguous', why: 'السؤال فيه نفي ممكن يتفهم غلط', suggestion: 'وضّح النفي أو اكتبه بصيغة إيجابية' })
    for (let i = 0; i < opts.length; i++) for (let j = i + 1; j < opts.length; j++) if (opts[i] && opts[j] && (opts[i].includes(opts[j]) || opts[j].includes(opts[i])) && opts[i] !== opts[j]) { out.push({ qid: q.id, text: q.text, kind: 'ambiguous', why: `اختيارين قريبين جدًا: «${q.options[i].text}» و«${q.options[j].text}»` }); i = opts.length; break }
    if ((q.type === 'short' || q.type === 'verse') && (q.accepted ?? []).length) { const alt = suggestAlternatives(q.accepted ?? []); if (alt.length) out.push({ qid: q.id, text: q.text, kind: 'alternatives', why: 'صيغ تانية ممكن المشارك يكتبها', suggestion: alt.join(' / ') }) }
  }
  return out
}
/** spelling variants an approver may add (never added automatically) */
export function suggestAlternatives(accepted: string[]) {
  const have = new Set(accepted.map(normAr)); const out = new Set<string>()
  const dig = '٠١٢٣٤٥٦٧٨٩'
  for (const a of accepted) {
    const v = [a.replace(/[0-9]/g, (d) => dig[+d]), a.replace(/[٠-٩]/g, (d) => String(dig.indexOf(d))), a.startsWith('ال') ? a.slice(2) : 'ال' + a]
    for (const x of v) if (x && !have.has(normAr(x)) && x !== a) out.add(x)
  }
  return [...out].slice(0, 4)
}
/** topics with few questions in the bank (coverage gaps) */
export function coverageGaps(st: State, min = 3) {
  const cats = new Map<string, number>()
  for (const q of st.questions.filter((x) => !x.archived)) cats.set(q.category ?? 'من غير تصنيف', (cats.get(q.category ?? 'من غير تصنيف') ?? 0) + 1)
  return [...cats.entries()].map(([cat, n]) => ({ cat, n })).sort((a, b) => a.n - b.n).filter((x) => x.n < min)
}
/** Smart Practice pool (D62/§256): complete, non-poll questions; verse drafts never reach distributed practice */
export function practicePool(st: State) {
  return st.questions.filter((q) => !q.archived && q.type !== 'poll' && !questionIssues(q).length && !QT.verseDraftReasons(q, QT.sourcesOf(st.config)).length)
}
/** deterministic daily schedule draft: N days, k questions a day, no repeats until the bank is used up */
export function scheduleDraft(st: State, startISO: string, days: number, perDay: number) {
  // D62/§256: verse drafts (unreviewed, unapproved source, invalid reference or unconfirmed rights) never reach distributed practice
  const pool = st.questions.filter((q) => !q.archived && QT.isScored(q) && !questionIssues(q).length && !QT.verseDraftReasons(q, QT.sourcesOf(st.config)).length).sort((a, b) => a.id.localeCompare(b.id))
  const out: { date: string; qids: string[] }[] = []; let k = 0
  for (let i = 0; i < days; i++) { const d = new Date(startISO + 'T12:00:00'); d.setDate(d.getDate() + i); out.push({ date: d.toISOString().slice(0, 10), qids: Array.from({ length: Math.min(perDay, pool.length) }, () => pool[k++ % pool.length].id) }) }
  return out
}

/* ---------- learning analytics (§210): no spiritual scores, no personal ranking ---------- */
export function learningStats(st: State, memberId?: string) {
  const rows = new Map<string, { qid: string; text: string; category: string; n: number; ok: number; blank: number }>()
  const bump = (q: Question, ans: string[] | undefined) => { if (!QT.isScored(q)) return; const r = rows.get(q.id) ?? { qid: q.id, text: q.text, category: q.category ?? 'من غير تصنيف', n: 0, ok: 0, blank: 0 }; r.n++; if (!ans?.length) r.blank++; else if (QT.isRight(q, ans)) r.ok++; rows.set(q.id, r) }
  for (const a of st.attempts) { if (!a.submittedAt || (memberId && a.memberId !== memberId)) continue; const c = st.competitions.find((x) => x.id === a.compId); for (const q of c?.questions ?? []) bump(q, a.answers?.[q.id]) }
  for (const c of st.live.filter((x) => x.results)) { const real = (c.results ?? []).filter((r) => !r.sim && (!memberId || r.memberId === memberId)); for (const r of real) c.questions.forEach((q, i) => bump(q, st.liveAnswers.find((a) => a.compId === c.id && a.memberId === r.memberId && a.idx === i)?.choice)) }
  const list = [...rows.values()].map((r) => ({ ...r, rate: r.n ? Math.round((r.ok / r.n) * 100) : 0, level: !r.n ? '—' : r.ok / r.n >= 0.8 ? 'سهل' : r.ok / r.n >= 0.5 ? 'متوسط' : 'صعب' }))
  const cats = new Map<string, { n: number; ok: number }>(); for (const r of list) { const c = cats.get(r.category) ?? { n: 0, ok: 0 }; c.n += r.n; c.ok += r.ok; cats.set(r.category, c) }
  const topics = [...cats.entries()].map(([cat, v]) => ({ cat, rate: v.n ? Math.round((v.ok / v.n) * 100) : 0, n: v.n })).sort((a, b) => a.rate - b.rate)
  const weeks = new Map<string, number>(); for (const a of st.attempts) { if (!a.submittedAt || (memberId && a.memberId !== memberId)) continue; const w = a.submittedAt.slice(0, 7); weeks.set(w, (weeks.get(w) ?? 0) + 1) }
  return { questions: list, hardest: [...list].filter((r) => r.n).sort((a, b) => a.rate - b.rate).slice(0, 5), unanswered: list.filter((r) => r.blank).sort((a, b) => b.blank - a.blank).slice(0, 5), topics, trend: [...weeks.entries()].sort(), revision: topics.filter((t) => t.n && t.rate < 60).map((t) => t.cat) }
}
export function liveWithTeamsFrozen(c: LiveComp) { return c.run?.teams ?? c.teams ?? [] }
;(globalThis as unknown as { __tokenSC: unknown }).__tokenSC = { practicePool, normAr, gradeAnswer, qualityCheck, bankStats, autoTeams, teamScores, builderDraft, QTYPES, assistantReview, suggestAlternatives, coverageGaps, scheduleDraft, learningStats, teamPlanIssues }

/** private Smart Practice history (§237): own sessions, topics, revision list and a suggestion. No ranking, no score of the person. */
export function practiceStats(st: State, memberId: string) {
  const mine = (st.practice ?? []).filter((p) => p.memberId === memberId)
  const bySession = new Map<string, typeof mine>()
  for (const p of mine) bySession.set(p.session, [...(bySession.get(p.session) ?? []), p])
  const sessions = [...bySession.entries()].map(([id, xs]) => ({ id, at: xs[0].at, topics: [...new Set(xs.map((x) => x.topic))], attempted: xs.length, correct: xs.filter((x) => x.correct).length })).sort((a, b) => b.at.localeCompare(a.at))
  const last = new Map<string, boolean>(); for (const p of [...mine].sort((a, b) => a.at.localeCompare(b.at))) last.set(p.qid, p.correct)
  const revise = [...last.entries()].filter(([, ok]) => !ok).map(([qid]) => st.questions.find((q) => q.id === qid)).filter((q): q is NonNullable<typeof q> => !!q)
  const topicMap = new Map<string, { n: number; ok: number }>()
  for (const p of mine) { const e = topicMap.get(p.topic) ?? { n: 0, ok: 0 }; e.n++; if (p.correct) e.ok++; topicMap.set(p.topic, e) }
  const topics = [...topicMap.entries()].map(([topic, e]) => ({ topic, n: e.n, pct: Math.round((e.ok / e.n) * 100) })).sort((a, b) => a.pct - b.pct)
  const suggest = revise.length ? `راجع ${revise.length} سؤال غلطت فيهم آخر مرة` : topics.length ? `جرّب أسئلة «${topics[0].topic}»` : 'ابدأ أول تدريب'
  return { sessions, revise, topics, suggest, total: mine.length, correct: mine.filter((p) => p.correct).length }
}
;((globalThis as unknown as { __tokenSC: Record<string, unknown> }).__tokenSC).practiceStats = practiceStats

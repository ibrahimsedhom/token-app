/* Question types (§207–208): one validation and one grading contract per type, used by the daily competition,
   TOKEN Live, practice, analytics and the question bank.

   Answers are always stored as string[] so every existing store/record keeps working:
     single / tf / image / audio → [optionId]          multi → [optionIds]
     order  → optionIds in the participant's order    match → ['leftId=rightId', …]
     short / verse → [typed text]                      poll  → [optionId] (never graded)
   Polls are unscored: they never count in accuracy, totals, winner selection or rewards.
   Complete-the-verse needs an APPROVED Bible text source; the demo source is a placeholder and contains no scripture.
   Audio is a labelled simulation in the artifact phase (no audio files are stored). */
import type { Question, BibleSource } from '../types'
import { normAr } from './smartcomp'

export type QType = Question['type']
export const QTYPE_AR: Record<QType, string> = {
  single: 'اختيار واحد', multi: 'أكتر من إجابة', tf: 'صح وغلط', order: 'رتّب', match: 'وصّل', short: 'إجابة قصيرة',
  poll: 'استطلاع (من غير درجة)', verse: 'كمّل الآية', audio: 'سؤال صوتي (محاكاة)',
}
export const CHOICE_TYPES: QType[] = ['single', 'multi', 'tf', 'audio', 'poll']
export const isScored = (q: Pick<Question, 'type'>) => q.type !== 'poll'
/** placeholder approved-source registry for the demo — no Bible text is included */
export const REVIEW_MSG = 'سؤال الآية محتاج مراجعة بشرية قبل الاستخدام'
/** D62: a verse question that is not yet usable (no human review or no approved source) is a draft */
export function verseDraftReasons(q: Question, sources: BibleSource[] = DEMO_SOURCES): string[] {
  if (q.type !== 'verse') return []
  const out: string[] = []
  const v = q.verse; const src = sources.find((x) => x.id === v?.sourceId)
  // §256: usable only with a valid reference, a reviewed model answer, an approved source and confirmed usage rights
  if (!v?.book?.trim() || !(Number(v.chapter) >= 1) || !/^\d{1,3}(-\d{1,3})?$/.test(String(v.verse ?? '').trim())) out.push('المرجع ناقص أو غلط')
  if (!v?.reviewedBy || !(q.accepted ?? []).some((x) => x.trim())) out.push('الإجابات لسه ما اتراجعتش')
  if (!src?.approved) out.push('المصدر لسه مش معتمد')
  if (!src?.rights) out.push('حقوق الاستخدام لسه ما اتأكدتش')
  return out
}
export const DEMO_SOURCES: BibleSource[] = [
  { id: 'src-demo', name: 'مصدر تجريبي (مكان الترجمة المعتمدة)', approved: false, note: 'لازم الكنيسة تعتمد ترجمة أو نص مرخّص قبل الإنتاج' },
  /** §234: suggested by the PO, NOT approved — no Bible text is stored in the prototype */
  { id: 'src-vandyke', name: 'ترجمة فاندايك (مقترحة — مستنية موافقة الكنيسة وحقوق الاستخدام)', approved: false, note: 'اقتراح صاحب المنتج في 0.13 — مش معتمدة رسميًا. مفيش نص كتابي محفوظ في النموذج.' },
]
export const sourcesOf = (cfg: { bibleSources?: BibleSource[] }) => cfg.bibleSources?.length ? cfg.bibleSources : DEMO_SOURCES

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
/** true / false, or null when the type is not graded (poll) or the answer is empty */
export function isRight(q: Question, ans: string[] | undefined): boolean | null {
  if (!isScored(q)) return null
  const a = ans ?? []; if (!a.length) return false
  switch (q.type) {
    case 'order': return a.length === q.correct.length && a.every((x, i) => x === q.correct[i])
    case 'match': { const want = Object.entries(q.pairs ?? {}).map(([l, r]) => `${l}=${r}`); return want.length > 0 && same(a, want) }
    case 'short': case 'verse': { const t = normAr(a[0] ?? ''); return !!t && (q.accepted ?? []).some((x) => normAr(x) === t) }
    case 'multi': return same(a, q.correct)
    default: return a.length === 1 && q.correct.includes(a[0])
  }
}
/** human-readable model answer (for reveal screens and previews) */
export function modelAnswer(q: Question): string {
  if (q.type === 'poll') return 'استطلاع — مفيش إجابة صح'
  if (q.type === 'order') return q.correct.map((id, i) => `${i + 1}. ${q.options.find((o) => o.id === id)?.text ?? ''}`).join('  ')
  if (q.type === 'match') return Object.entries(q.pairs ?? {}).map(([l, r]) => `${q.options.find((o) => o.id === l)?.text} ← ${q.matches?.find((m) => m.id === r)?.text}`).join('، ')
  if (q.type === 'short' || q.type === 'verse') return (q.accepted ?? []).join(' / ')
  return q.options.filter((o) => q.correct.includes(o.id)).map((o) => o.text).join('، ')
}
export function answerText(q: Question, a: string[] | undefined): string {
  if (!a?.length) return 'من غير إجابة'
  if (q.type === 'short' || q.type === 'verse') return a[0]
  if (q.type === 'match') return a.map((p) => { const [l, r] = p.split('='); return `${q.options.find((o) => o.id === l)?.text} ← ${q.matches?.find((m) => m.id === r)?.text}` }).join('، ')
  if (q.type === 'order') return a.map((id, i) => `${i + 1}. ${q.options.find((o) => o.id === id)?.text ?? ''}`).join('  ')
  return q.options.filter((o) => a.includes(o.id)).map((o) => o.text).join('، ')
}
/** per-type validation; scored types must have a valid model answer */
export function typeIssues(q: Question, sources: BibleSource[] = DEMO_SOURCES): string[] {
  const out: string[] = []
  const ids = new Set(q.options.map((o) => o.id))
  const filledOpts = () => { if (q.options.some((o) => !o.text.trim())) out.push('فيه اختيار فاضي'); if (new Set(q.options.map((o) => o.text.trim())).size !== q.options.length) out.push('فيه اختيارين بنفس النص') }
  switch (q.type) {
    case 'poll':
      if (q.options.length < 2) out.push('الاستطلاع محتاج اختيارين على الأقل'); filledOpts()
      if (q.correct.length) out.push('الاستطلاع مالوش إجابة صح — شيل الإجابة النموذجية')
      return out
    case 'order':
      if (q.options.length < 3) out.push('الترتيب محتاج 3 عناصر على الأقل'); filledOpts()
      if (q.correct.length !== q.options.length || !q.correct.every((c) => ids.has(c))) out.push('الترتيب الصح لازم يشمل كل العناصر')
      break
    case 'match': {
      const r = new Set((q.matches ?? []).map((m) => m.id))
      if (q.options.length < 2 || (q.matches ?? []).length < q.options.length) out.push('التوصيل محتاج زوجين على الأقل وكل عنصر ليه مقابل'); filledOpts()
      if ((q.matches ?? []).some((m) => !m.text.trim())) out.push('فيه مقابل فاضي')
      const p = q.pairs ?? {}
      if (!q.options.every((o) => p[o.id] && r.has(p[o.id]))) out.push('مفيش إجابة نموذجية لكل زوج')
      if (new Set(Object.values(p)).size !== Object.values(p).length) out.push('نفس المقابل متوصّل لعنصرين')
      break
    }
    case 'short':
      if (!(q.accepted ?? []).some((x) => x.trim())) out.push('مفيش إجابة نموذجية مقبولة')
      break
    case 'verse': {
      const v = q.verse
      if (!v?.sourceId || !v.book?.trim() || !v.chapter || !v.verse?.trim()) out.push('محتاج المصدر والسفر والأصحاح ورقم الآية')
      else if (!sources.some((s) => s.id === v.sourceId)) out.push('المصدر الكتابي مش موجود')
      if (!v?.prompt?.includes('___')) out.push('النص لازم يكون فيه مكان الكلمة الناقصة ___')
      if (!(q.accepted ?? []).some((x) => x.trim())) out.push('مفيش إجابة نموذجية مقبولة')
      if (!v?.reviewedBy) out.push(REVIEW_MSG)
      break
    }
    default: break
  }
  return out
}
/** may this question be published in a real competition? (verse: only from a source the church approved) */
export function publishIssues(q: Question, sources: BibleSource[] = DEMO_SOURCES): string[] {
  if (q.type !== 'verse') return []
  const s = sources.find((x) => x.id === q.verse?.sourceId)
  // §256: an approved source AND confirmed usage rights are both required before a verse question can be published
  if (!s?.approved) return ['المصدر الكتابي لسه مش معتمد من الكنيسة — السؤال ينفع للمعاينة بس']
  return s.rights ? [] : ['حقوق استخدام النص لسه ما اتأكدتش — السؤال ينفع للمعاينة بس']
}
/** stable pseudo-shuffle for ordering / matching interfaces (never shows the model order) */
export function shuffleFor<T extends { id: string }>(xs: T[], seed: string): T[] {
  const h = (s: string) => { let x = 2166136261; for (const ch of s) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0 }
  const out = [...xs].sort((a, b) => h(seed + a.id) - h(seed + b.id))
  if (out.length > 1 && out.every((x, i) => x.id === xs[i].id)) out.push(out.shift()!)
  return out
}
;(globalThis as unknown as { __tokenQT: unknown }).__tokenQT = { isRight, typeIssues, publishIssues, isScored, modelAnswer, shuffleFor, verseDraftReasons, REVIEW_MSG }

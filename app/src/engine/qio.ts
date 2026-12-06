/* Structured question import / export for every question type (§235). Schema «token-questions/1», as JSON or CSV.
   Binary formats (Word, PDF, Excel, images, audio files) are NOT parsed here — only their text/metadata. */
import type { Question, QOption } from '../types'
import * as C from './comp'
import * as QT from './qtypes'
import { parseCSV } from './datafix'

export const SCHEMA = 'token-questions/1'
export const FIELDS = ['type', 'text', 'options', 'correct', 'pairs', 'accepted', 'category', 'difficulty', 'explanation', 'ref', 'verse_source', 'verse_book', 'verse_chapter', 'verse_verse', 'verse_prompt', 'audio_label', 'audio_seconds', 'image_label'] as const
export type Field = typeof FIELDS[number]
/** Arabic and English header aliases accepted in CSV files; anything else must be mapped by hand */
export const ALIASES: Record<string, Field> = {
  type: 'type', 'النوع': 'type', text: 'text', question: 'text', 'السؤال': 'text', options: 'options', 'الاختيارات': 'options', correct: 'correct', answer: 'correct', 'الإجابة': 'correct', 'الإجابة الصحيحة': 'correct',
  pairs: 'pairs', 'التوصيل': 'pairs', accepted: 'accepted', 'الإجابات المقبولة': 'accepted', category: 'category', 'التصنيف': 'category', 'الموضوع': 'category', difficulty: 'difficulty', 'الصعوبة': 'difficulty',
  explanation: 'explanation', 'الشرح': 'explanation', ref: 'ref', 'المرجع': 'ref', verse_source: 'verse_source', 'المصدر': 'verse_source', verse_book: 'verse_book', 'السفر': 'verse_book', verse_chapter: 'verse_chapter', 'الإصحاح': 'verse_chapter',
  verse_verse: 'verse_verse', 'الآية': 'verse_verse', verse_prompt: 'verse_prompt', 'نص السؤال الكتابي': 'verse_prompt', audio_label: 'audio_label', 'وصف الصوت': 'audio_label', audio_seconds: 'audio_seconds', 'مدة الصوت': 'audio_seconds', image_label: 'image_label', 'وصف الصورة': 'image_label',
}
export const TYPE_ALIASES: Record<string, Question['type']> = { single: 'single', 'اختيار': 'single', 'اختيار واحد': 'single', multi: 'multi', 'متعدد': 'multi', 'اختيار متعدد': 'multi', tf: 'tf', 'صح وغلط': 'tf', image: 'single', 'صورة': 'single', order: 'order', 'ترتيب': 'order', match: 'match', 'توصيل': 'match', short: 'short', 'إجابة قصيرة': 'short', poll: 'poll', 'استطلاع': 'poll', verse: 'verse', 'كمل الآية': 'verse', 'كمّل الآية': 'verse', audio: 'audio', 'صوت': 'audio' }

export type Row = Partial<Record<Field, string>>
export interface Checked { row: number; raw: Row; status: 'ok' | 'error' | 'duplicate'; type?: Question['type']; detected: boolean; msgs: string[]; q?: Question }
const split = (v?: string) => (v ?? '').split('|').map((x) => x.trim()).filter(Boolean)
let seq = 0; const oid = () => 'qo' + Date.now().toString(36) + (++seq).toString(36)

/** detect the type when the file leaves it empty; polls must be named explicitly (they have no model answer) */
export function detectType(r: Row): Question['type'] | undefined {
  if (r.verse_prompt) return 'verse'
  if (r.audio_label) return 'audio'
  if (r.pairs) return 'match'
  const opts = split(r.options); const cor = split(r.correct)
  if (!opts.length && split(r.accepted).length) return 'short'
  if (opts.length === 2 && opts.every((o) => ['صح', 'غلط', 'صحيح', 'خطأ', 'خطا'].includes(o))) return 'tf'
  if (opts.length && cor.length > 1 && cor.length === opts.length && opts.every((o, i) => o === cor[i])) return 'order'
  if (opts.length && cor.length > 1) return 'multi'
  if (opts.length && cor.length === 1) return 'single'
  return undefined
}

export function rowToQuestion(r: Row): { q?: Question; type?: Question['type']; detected: boolean; msgs: string[] } {
  const msgs: string[] = []
  const named = r.type?.trim(); const type = named ? TYPE_ALIASES[named] ?? TYPE_ALIASES[named.toLowerCase()] : detectType(r)
  if (named && !type) return { detected: false, msgs: [`نوع مش معروف: «${named}»`] }
  if (!type) return { detected: true, msgs: ['مش قادرين نحدد النوع — اكتب عمود النوع'] }
  const text = (r.text ?? '').trim()
  const opts: QOption[] = split(r.options).map((t) => ({ id: oid(), text: t }))
  const byText = (t: string) => opts.find((o) => o.text === t)?.id ?? (/^\d+$/.test(t) ? opts[+t - 1]?.id : undefined)
  const q: Question = { id: 'imp', text: type === 'verse' ? (r.verse_prompt ?? text) : text, type, options: opts, correct: [], score: 1, version: 1, bank: true, category: r.category || undefined, explanation: r.explanation || undefined, ref: r.ref || undefined }
  const d = Number(r.difficulty); if (r.difficulty) { if ([1, 2, 3].includes(d)) q.difficulty = d as 1 | 2 | 3; else msgs.push('الصعوبة لازم 1 أو 2 أو 3') }
  if (type === 'single' || type === 'multi' || type === 'tf' || type === 'audio') {
    const cor = split(r.correct).map(byText)
    if (cor.some((x) => !x)) msgs.push('الإجابة النموذجية مش من الاختيارات')
    q.correct = cor.filter((x): x is string => !!x)
  }
  if (type === 'order') { const seqIds = split(r.correct || r.options).map(byText); if (seqIds.some((x) => !x)) msgs.push('ترتيب الإجابة لازم يكون من نفس العناصر'); q.correct = seqIds.filter((x): x is string => !!x) }
  if (type === 'match') {
    const pairs = split(r.pairs).map((p) => p.split('=').map((x) => x.trim()))
    if (!pairs.length || pairs.some((p) => p.length !== 2 || !p[0] || !p[1])) return { type, detected: !named, msgs: ['التوصيل لازم يكون «يمين=شمال | …»'] }
    q.options = pairs.map((p) => ({ id: oid(), text: p[0] })); q.matches = pairs.map((p) => ({ id: oid(), text: p[1] }))
    q.pairs = Object.fromEntries(q.options.map((o, i) => [o.id, q.matches![i].id])); q.correct = q.options.map((o) => o.id)
  }
  if (type === 'short' || type === 'verse') q.accepted = split(r.accepted)
  if (type === 'verse') q.verse = { sourceId: r.verse_source ?? '', book: r.verse_book ?? '', chapter: Number(r.verse_chapter) || 0, verse: r.verse_verse ?? '', prompt: r.verse_prompt ?? '' }
  if (type === 'audio') q.audio = { label: r.audio_label ?? '', seconds: Number(r.audio_seconds) || 0 }
  if (r.image_label) q.media = { kind: 'image', label: r.image_label, simulated: true }
  if (type === 'poll') q.correct = []
  if (!text && type !== 'verse') msgs.push('نص السؤال فاضي')
  // a verse question may enter the bank unreviewed; it cannot be used until a person reviews it (and the source is approved)
  msgs.push(...(['order', 'match', 'short', 'poll', 'verse', 'audio'].includes(type) ? QT.typeIssues(q) : C.questionIssues(q)).filter((m) => m !== QT.REVIEW_MSG))
  return { q, type, detected: !named, msgs: [...new Set(msgs)] }
}

export function checkRows(rows: Row[], bank: Question[]): Checked[] {
  const seen = new Map<string, number>(); const existing = new Set(bank.filter((q) => !q.archived).map((q) => C.normQ(q.text)))
  return rows.map((raw, i) => {
    const r = rowToQuestion(raw)
    if (r.msgs.length || !r.q) return { row: i + 1, raw, status: 'error' as const, type: r.type, detected: r.detected, msgs: r.msgs }
    const k = C.normQ(r.q.text)
    if (existing.has(k)) return { row: i + 1, raw, status: 'duplicate' as const, type: r.type, detected: r.detected, msgs: ['نفس السؤال موجود في البنك'], q: r.q }
    if (seen.has(k)) return { row: i + 1, raw, status: 'duplicate' as const, type: r.type, detected: r.detected, msgs: [`متكرر في الملف (سطر ${seen.get(k)})`], q: r.q }
    seen.set(k, i + 1)
    return { row: i + 1, raw, status: 'ok' as const, type: r.type, detected: r.detected, msgs: [], q: r.q }
  })
}

/** CSV: headers matched through ALIASES unless a manual mapping is given (header → field, '' = ignore) */
export function parseRowsCSV(text: string, mapping?: Record<string, Field | ''>): { rows: Row[]; headers: string[]; unmapped: string[] } {
  const recs = parseCSV(text); const headers = recs.length ? Object.keys(recs[0]) : (text.split(/\r?\n/)[0] ?? '').split(',').map((h) => h.trim())
  const map = (h: string): Field | '' => mapping && h in mapping ? mapping[h] : ALIASES[h.trim()] ?? ALIASES[h.trim().toLowerCase()] ?? ''
  const unmapped = headers.filter((h) => !map(h))
  return { headers, unmapped, rows: recs.map((r) => { const o: Row = {}; for (const h of headers) { const f = map(h); if (f && r[h] !== undefined && r[h] !== '') o[f] = r[h] }; return o }) }
}
export function parseRowsJSON(text: string): { rows: Row[]; error?: string } {
  let j: unknown; try { j = JSON.parse(text) } catch { return { rows: [], error: 'الملف مش JSON صحيح' } }
  const o = j as { schema?: string; questions?: unknown[] }
  if (!o || !Array.isArray(o.questions)) return { rows: [], error: 'لازم يكون فيه «questions» كقائمة' }
  if (o.schema && o.schema !== SCHEMA) return { rows: [], error: `نسخة الملف ${o.schema} مش مدعومة (المدعوم ${SCHEMA})` }
  return { rows: o.questions.map((x) => { const r: Row = {}; const q = x as Record<string, unknown>
    for (const f of FIELDS) { const v = q[f]; if (v === undefined || v === null || v === '') continue; r[f] = Array.isArray(v) ? v.map((e) => Array.isArray(e) ? e.join('=') : String(e)).join(' | ') : String(v) }
    return r }) }
}

/** export: the same schema, so an exported file imports back unchanged */
export function toRow(q: Question): Row {
  const t = (id: string) => q.options.find((o) => o.id === id)?.text ?? ''
  const r: Row = { type: q.type, text: q.type === 'verse' ? '' : q.text, category: q.category, difficulty: q.difficulty ? String(q.difficulty) : undefined, explanation: q.explanation, ref: q.ref }
  if (q.type === 'match') r.pairs = q.options.map((o) => `${o.text}=${q.matches?.find((m) => m.id === q.pairs?.[o.id])?.text ?? ''}`).join(' | ')
  else if (q.options.length) r.options = q.options.map((o) => o.text).join(' | ')
  if (['single', 'multi', 'tf', 'audio', 'order'].includes(q.type)) r.correct = q.correct.map(t).join(' | ')
  if (q.accepted?.length) r.accepted = q.accepted.join(' | ')
  if (q.verse) Object.assign(r, { verse_source: q.verse.sourceId, verse_book: q.verse.book, verse_chapter: String(q.verse.chapter || ''), verse_verse: q.verse.verse, verse_prompt: q.verse.prompt })
  if (q.audio) Object.assign(r, { audio_label: q.audio.label, audio_seconds: String(q.audio.seconds) })
  if (q.media) r.image_label = q.media.label
  for (const k of Object.keys(r) as Field[]) if (r[k] === undefined || r[k] === '') delete r[k]
  return r
}
export function exportJSON(qs: Question[]) { return JSON.stringify({ schema: SCHEMA, exportedAt: new Date().toISOString(), count: qs.length, questions: qs.map(toRow) }, null, 2) }
const csvCell = (v: string) => { const safe = /^[=+\-@\t\r]/.test(v) ? "'" + v : v; return /[",\n]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe }
export function exportCSV(qs: Question[]) { return [FIELDS.join(','), ...qs.map(toRow).map((r) => FIELDS.map((f) => csvCell(r[f] ?? '')).join(','))].join('\n') }

export const TEMPLATE_JSON = JSON.stringify({ schema: SCHEMA, questions: [
  { type: 'single', text: 'مثال من القالب: مين بنى الفلك؟', options: ['نوح', 'موسى', 'إبراهيم'], correct: ['نوح'], category: 'العهد القديم', difficulty: 1 },
  { type: 'multi', text: 'اختار تلاميذ من الاتنى عشر', options: ['بطرس', 'يوحنا', 'بولس'], correct: ['بطرس', 'يوحنا'] },
  { type: 'tf', text: 'داود كان راعي غنم', options: ['صح', 'غلط'], correct: ['صح'] },
  { type: 'image', text: 'السؤال ده مع صورة (الصورة محاكاة)', options: ['أ', 'ب'], correct: ['أ'], image_label: 'صورة توضيحية تجريبية' },
  { type: 'order', text: 'رتّب الأيام', options: ['الأحد', 'الاتنين', 'التلات'], correct: ['الأحد', 'الاتنين', 'التلات'] },
  { type: 'match', text: 'وصّل', pairs: [['نوح', 'الفلك'], ['موسى', 'الوصايا']] },
  { type: 'short', text: 'اسم أول ملك لإسرائيل؟', accepted: ['شاول'] },
  { type: 'poll', text: 'أي نشاط تحبه أكتر؟', options: ['رحلة', 'مسابقة'] },
  { type: 'verse', verse_source: 'src-demo', verse_book: 'مثال', verse_chapter: 1, verse_verse: '1', verse_prompt: 'نص تجريبي ___ للعرض بس', accepted: ['كلمة'] },
  { type: 'audio', text: 'اسمع (محاكاة) واختار', options: ['أ', 'ب'], correct: ['أ'], audio_label: 'ترنيمة تجريبية', audio_seconds: 20 },
] }, null, 2)
export const TEMPLATE_CSV = FIELDS.join(',') + '\n' +
  'single,مثال من القالب: مين بنى الفلك؟,نوح | موسى | إبراهيم,نوح,,,العهد القديم,1,,,,,,,,,,\n' +
  'order,رتّب الأيام,الأحد | الاتنين | التلات,الأحد | الاتنين | التلات,,,,,,,,,,,,,,\n' +
  'match,وصّل,,,نوح=الفلك | موسى=الوصايا,,,,,,,,,,,,,\n' +
  'short,اسم أول ملك لإسرائيل؟,,,,شاول,,,,,,,,,,,,\n' +
  'poll,أي نشاط تحبه أكتر؟,رحلة | مسابقة,,,,,,,,,,,,,,,\n'
;(globalThis as unknown as { __tokenQIO: unknown }).__tokenQIO = { checkRows, parseRowsCSV, parseRowsJSON, exportJSON, exportCSV, rowToQuestion, detectType, TEMPLATE_JSON, TEMPLATE_CSV, SCHEMA }

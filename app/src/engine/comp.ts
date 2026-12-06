/* Daily competition engine: validation, schedule status, deterministic grading, reward policy, import parsing.
   Pure functions only, so every rule is testable and the UI never calculates rewards by itself. */
import * as QT from './qtypes'
import type { State, Question, Competition, CompConfig, Attempt, Tx } from '../types'

export const DEFAULT_COMP: CompConfig = {
  enabled: true, open: '22:00', close: '23:00', days: [0, 1, 2, 3, 4, 5, 6], tz: 'Africa/Cairo',
  questions: 10, attempts: 1, resume: true, navigate: true, change: true, shuffleQ: false, shuffleOpts: true,
  passPct: 50, multiScoring: 'all', rounding: 'floor',
  rewardMode: 'proportional', maxReward: 10, fixedReward: 10, completionReward: 2, minPctForReward: 50,
  dailyCap: 10, weeklyCap: 40, monthlyCap: 150,
  showScore: 'after_close', reveal: 'after_close', explanations: true, perQuestion: true,
  reminderMin: 30, approval: false, autoSubmit: true,
}

export function cfgOf(st: State): CompConfig { return { ...DEFAULT_COMP, ...(st.config.comp ?? {}) } }

/* ---------- time (Africa/Cairo by default, plus a labelled simulated clock for testing) ---------- */
export function zonedISO(d: Date, tz: string) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]))
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`
  } catch { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 19) }
}
export function simNow(st: State): string { return zonedISO(new Date(Date.now() + (st.clockOffsetMin ?? 0) * 60000), cfgOf(st).tz) }
export const dateOf = (iso: string) => iso.slice(0, 10)
export const hmOf = (iso: string) => iso.slice(11, 16)

/* ---------- question validation (model answer is mandatory) ---------- */
export interface QIssue { qid: string; n: number; msg: string }
export function questionIssues(q: Question): string[] {
  const out: string[] = []
  if (!q.text?.trim()) out.push('نص السؤال فاضي')
  if (!['single', 'multi', 'tf', 'audio', undefined].includes(q.type)) return [...out, ...QT.typeIssues(q)]
  if (q.type === 'audio' && !q.audio?.label?.trim()) out.push('اكتب وصف المقطع الصوتي (محاكاة)')
  const ids = new Set(q.options.map((o) => o.id))
  if (q.type === 'tf') {
    if (q.options.length !== 2) out.push('صح وغلط لازم يبقى فيه اختيارين')
  } else {
    if (q.options.length < 2) out.push('محتاج اختيارين على الأقل')
    if (q.options.some((o) => !o.text.trim())) out.push('فيه اختيار فاضي')
    if (new Set(q.options.map((o) => o.text.trim())).size !== q.options.length) out.push('فيه اختيارين بنفس النص')
  }
  if (!q.correct || q.correct.length === 0) out.push('مفيش إجابة نموذجية')
  else if (q.correct.some((c) => !ids.has(c))) out.push('الإجابة النموذجية مش من الاختيارات')
  else if ((q.type === 'single' || q.type === 'tf') && q.correct.length !== 1) out.push('لازم إجابة صح واحدة بالظبط')
  if (!(q.score > 0) || !Number.isFinite(q.score)) out.push('الدرجة لازم تكون أكبر من صفر')
  return out
}
export function validateQuestions(qs: Question[]) {
  const issues: QIssue[] = []
  qs.forEach((q, i) => questionIssues(q).forEach((msg) => issues.push({ qid: q.id, n: i + 1, msg })))
  const bad = new Set(issues.map((x) => x.qid))
  return { total: qs.length, complete: qs.length - bad.size, missingAnswer: qs.filter((q) => questionIssues(q).some((m) => m.includes('إجابة'))).length, issues, ok: qs.length > 0 && bad.size === 0 }
}
export function compIssues(c: Competition, cfg: CompConfig): string[] {
  const out: string[] = []
  if (!c.title.trim()) out.push('اكتب عنوان المسابقة')
  if (!c.date) out.push('اختار اليوم')
  if (c.open >= c.close) out.push('ميعاد القفل لازم يكون بعد ميعاد الفتح')
  const v = validateQuestions(c.questions)
  if (!v.total) out.push('ضيف سؤال واحد على الأقل')
  else if (!v.ok) out.push(`${v.total - v.complete} سؤال ناقصين`)
  if (c.attempts < 1) out.push('عدد المحاولات لازم يكون 1 على الأقل')
  void cfg
  return out
}

/* ---------- lifecycle ---------- */
export type LiveStatus = 'draft' | 'review' | 'scheduled' | 'active' | 'closed' | 'published' | 'cancelled' | 'archived'
export function liveStatus(c: Competition, now: string): LiveStatus {
  if (c.status === 'draft' || c.status === 'review' || c.status === 'cancelled' || c.status === 'archived') return c.status
  const d = dateOf(now), t = hmOf(now)
  if (d < c.date || (d === c.date && t < c.open)) return 'scheduled'
  if (d === c.date && t >= c.open && t < c.close) return 'active'
  return c.resultsPublished ? 'published' : 'closed'
}
export const STATUS_AR: Record<LiveStatus, string> = { draft: 'مسودة', review: 'مستنية مراجعة', scheduled: 'مجدولة', active: 'شغالة دلوقتي', closed: 'اتقفلت', published: 'النتايج اتنشرت', cancelled: 'اتلغت', archived: 'مؤرشفة' }
export const STATUS_TONE: Record<LiveStatus, 'mute' | 'warn' | 'info' | 'ok' | 'err' | 'gold' | 'pri'> = { draft: 'mute', review: 'warn', scheduled: 'info', active: 'ok', closed: 'pri', published: 'gold', cancelled: 'err', archived: 'mute' }

/** minutes from now until a time today/that date; negative when past */
export function minutesUntil(now: string, date: string, hm: string) {
  const a = new Date(now.slice(0, 16) + ':00Z').getTime(), b = new Date(`${date}T${hm}:00Z`).getTime()
  return Math.round((b - a) / 60000)
}

export function eligible(st: State, c: Competition, memberId: string) {
  const m = st.members.find((x) => x.id === memberId)
  if (!m || !m.active) return false
  const fam = st.classes.find((x) => x.id === m.classId)?.familyId
  if (fam && st.config.famComp?.[fam]?.daily === false) return false
  if (c.classIds?.length) return c.classIds.includes(m.classId)
  if (c.familyIds?.length) return !!fam && c.familyIds.includes(fam)
  return true
}

/* ---------- deterministic shuffle so a member always sees the same order, and the answer key never moves ---------- */
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
export function shuffled<T>(arr: T[], seed: string): T[] {
  const a = [...arr]; let x = hash(seed) || 1
  for (let i = a.length - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const j = (x >>> 0) % (i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/* ---------- grading ---------- */
export interface QResult { qid: string; got: number; max: number; correct: boolean; answered: boolean }
export function gradeQuestion(q: Question, ans: string[] | undefined, cfg: CompConfig): QResult {
  const given = [...new Set(ans ?? [])]
  const answered = given.length > 0
  const key = new Set(q.correct)
  let got = 0
  if (answered) {
    if (q.type === 'multi') {
      const right = given.filter((g) => key.has(g)).length, wrong = given.length - right
      if (cfg.multiScoring === 'all') got = right === key.size && wrong === 0 ? q.score : 0
      else got = Math.max(0, (right - wrong) / key.size) * q.score
    } else if (q.type === 'order' || q.type === 'match' || q.type === 'short' || q.type === 'verse') got = QT.isRight(q, ans) ? q.score : 0
    else got = given.length === 1 && key.has(given[0]) ? q.score : 0
  }
  // polls are unscored: no max, never correct, never unanswered
  if (!QT.isScored(q)) return { qid: q.id, got: 0, max: 0, correct: false, answered: true }
  return { qid: q.id, got, max: q.score, correct: got === q.score, answered }
}
export function grade(questions: Question[], answers: Record<string, string[]>, cfg: CompConfig) {
  const per = questions.map((q) => gradeQuestion(q, answers[q.id], cfg))
  const raw = per.reduce((a, r) => a + r.got, 0), max = per.reduce((a, r) => a + r.max, 0)
  const score = Math.round(raw * 100) / 100
  const pct = max ? Math.round((raw / max) * 1000) / 10 : 0
  return { per, score, max, pct, correct: per.filter((r) => r.correct).length, unanswered: per.filter((r) => !r.answered).length }
}

/* ---------- reward policy with daily / weekly / monthly / annual caps ---------- */
function weekStart(iso: string) { const d = new Date(iso.slice(0, 10) + 'T00:00:00Z'); const dow = (d.getUTCDay() + 1) % 7; d.setUTCDate(d.getUTCDate() - dow); return d.toISOString().slice(0, 10) } // weeks start Saturday
export function rewardFor(st: State, memberId: string, pct: number, cfg: CompConfig, at: string, yearStart: string, annualCap: number) {
  let base = 0
  if (pct >= cfg.minPctForReward) {
    if (cfg.rewardMode === 'proportional') base = (pct / 100) * cfg.maxReward
    else if (cfg.rewardMode === 'fixed') base = pct >= cfg.passPct ? cfg.fixedReward : 0
    else base = cfg.completionReward
  } else if (cfg.rewardMode === 'completion') base = cfg.completionReward
  base = cfg.rounding === 'round' ? Math.round(base) : Math.floor(base)
  const mine = st.ledger.filter((t: Tx) => t.memberId === memberId && t.item === 'daily_comp' && t.kind === 'earn' && !t.reversedBy)
  const sum = (f: (t: Tx) => boolean) => mine.filter(f).reduce((a, t) => a + t.amount, 0)
  const day = sum((t) => t.at.slice(0, 10) === at.slice(0, 10)), wk = sum((t) => weekStart(t.at) === weekStart(at)), mo = sum((t) => t.at.slice(0, 7) === at.slice(0, 7))
  const year = st.ledger.filter((t) => t.memberId === memberId && t.kind === 'earn' && !t.reversedBy && t.at >= yearStart).reduce((a, t) => a + t.amount, 0)
  const room = Math.max(0, Math.min(cfg.dailyCap - day, cfg.weeklyCap - wk, cfg.monthlyCap - mo, annualCap - year))
  const amount = Math.min(base, room)
  const why = amount < base ? (cfg.weeklyCap - wk <= amount ? `اتحدد بسقف الأسبوع (${cfg.weeklyCap})` : annualCap - year <= amount ? 'اتحدد بالسقف السنوي' : cfg.monthlyCap - mo <= amount ? `اتحدد بسقف الشهر (${cfg.monthlyCap})` : `اتحدد بسقف اليوم (${cfg.dailyCap})`) : ''
  return { base, amount, why }
}

export function revealAllowed(c: Competition, cfg: CompConfig, now: string) {
  const st = liveStatus(c, now)
  if (cfg.reveal === 'never') return false
  if (cfg.reveal === 'published') return st === 'published'
  return st === 'closed' || st === 'published'
}

export function attemptOf(st: State, compId: string, memberId: string): Attempt | undefined {
  return st.attempts.filter((a) => a.compId === compId && a.memberId === memberId).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
}

/* ---------- import: structured text and CSV (real parsing in the browser) ---------- */
export interface Parsed { ref: string; n: number; text: string; options: { id: string; text: string; letter: string }[]; correctLetters: string[]; score: number; explanation?: string; problems: string[] }
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
const AR_LET: Record<string, string> = { 'أ': 'A', 'ا': 'A', 'ب': 'B', 'ج': 'C', 'د': 'D', 'ه': 'E', 'و': 'F' }
function letterOf(s: string) { const t = s.trim().toUpperCase(); return AR_LET[t] ?? (LETTERS.includes(t) ? t : '') }
function normalizeTF(s: string) { const t = s.trim(); if (/^(صح|صحيح|true|t)$/i.test(t)) return 'A'; if (/^(غلط|خطأ|خطا|false|f)$/i.test(t)) return 'B'; return '' }

export function parseQuestions(text: string): Parsed[] {
  const src = text.replace(/\r/g, '').trim()
  if (!src) return []
  if (/^[^\n]*,/.test(src) && /(question|سؤال)/i.test(src.split('\n')[0])) return parseCSV(src)
  const blocks = src.split(/\n(?=\s*(?:Question ID|رقم السؤال|ID)\s*[:：])/i).filter((b) => b.trim())
  const chunks = blocks.length > 1 ? blocks : src.split(/\n\s*\n(?=\s*(?:\d+[.)-]|Q\d+|Question|سؤال))/i)
  return chunks.map((b, i) => parseBlock(b, i + 1)).filter((p) => p.text || p.options.length)
}
function parseBlock(b: string, n: number): Parsed {
  const lines = b.split('\n').map((l) => l.trim()).filter(Boolean)
  let ref = '', text = '', score = 1, explanation = '', correct: string[] = []
  const options: Parsed['options'] = []
  let mode: 'q' | 'exp' | '' = ''
  for (const l of lines) {
    let m: RegExpMatchArray | null
    if ((m = l.match(/^(?:Question ID|رقم السؤال|ID)\s*[:：]\s*(.+)$/i))) { ref = m[1].trim(); continue }
    if ((m = l.match(/^(?:Question|السؤال)\s*[:：]\s*(.*)$/i))) { text = m[1].trim(); mode = 'q'; continue }
    if ((m = l.match(/^(?:Correct Answers?|الإجابة الصحيحة|الإجابة النموذجية|الإجابة)\s*[:：]\s*(.*)$/i))) { correct = m[1].split(/[,،\s]+/).map((x) => letterOf(x) || normalizeTF(x)).filter(Boolean); mode = ''; continue }
    if ((m = l.match(/^(?:Score|الدرجة)\s*[:：]\s*([\d.]+)/i))) { score = Number(m[1]); mode = ''; continue }
    if ((m = l.match(/^(?:Explanation|الشرح|المرجع)\s*[:：]\s*(.*)$/i))) { explanation = m[1].trim(); mode = 'exp'; continue }
    if ((m = l.match(/^([A-Fأابجده])\s*[.)\-:]\s*(.+)$/))) { const L = letterOf(m[1]); if (L) { options.push({ id: '', letter: L, text: m[2].trim() }); mode = ''; continue } }
    if ((m = l.match(/^(?:Q?\d+)\s*[.)\-]\s*(.+)$/i)) && !text) { if (!ref) ref = String(n); text = m[1].trim(); mode = 'q'; continue }
    if (mode === 'q' && !options.length) { text = text ? text + ' ' + l : l; continue }
    if (mode === 'exp') { explanation += ' ' + l; continue }
    if (!text) { text = l; mode = 'q' }
  }
  const problems: string[] = []
  if (!text) problems.push('مش لاقي نص السؤال')
  if (options.length < 2) problems.push('مش لاقي اختيارات كفاية')
  if (!correct.length) problems.push('مفيش إجابة صحيحة في الملف')
  else if (correct.some((c) => !options.some((o) => o.letter === c))) problems.push('الإجابة الصحيحة مش من الاختيارات')
  return { ref: ref || String(n), n, text, options, correctLetters: correct, score: score > 0 ? score : 1, explanation: explanation.trim() || undefined, problems }
}
function splitCSV(line: string) { const out: string[] = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = '' } else cur += ch } out.push(cur); return out.map((x) => x.trim()) }
function parseCSV(src: string): Parsed[] {
  const [head, ...rows] = src.split('\n').filter((l) => l.trim())
  const h = splitCSV(head).map((x) => x.toLowerCase())
  const col = (...names: string[]) => h.findIndex((x) => names.some((n) => x.includes(n)))
  const ci = { id: col('id', 'رقم'), q: col('question', 'سؤال'), a: col('option a', 'a', 'أ'), b: col('option b', 'b', 'ب'), c: col('option c', 'c', 'ج'), d: col('option d', 'd', 'د'), k: col('correct', 'answer', 'إجابة'), s: col('score', 'درجة'), e: col('explanation', 'شرح') }
  return rows.map((r, i) => {
    const v = splitCSV(r)
    const options = (['a', 'b', 'c', 'd'] as const).map((k, j) => ({ id: '', letter: LETTERS[j], text: ci[k] >= 0 ? v[ci[k]] ?? '' : '' })).filter((o) => o.text)
    const correctLetters = (ci.k >= 0 ? v[ci.k] ?? '' : '').split(/[;|،\s]+/).map((x) => letterOf(x) || normalizeTF(x)).filter(Boolean)
    const p: Parsed = { ref: (ci.id >= 0 && v[ci.id]) || String(i + 1), n: i + 1, text: ci.q >= 0 ? v[ci.q] ?? '' : '', options, correctLetters, score: Number(ci.s >= 0 ? v[ci.s] : 1) || 1, explanation: ci.e >= 0 ? v[ci.e] || undefined : undefined, problems: [] }
    if (!p.text) p.problems.push('مش لاقي نص السؤال')
    if (p.options.length < 2) p.problems.push('مش لاقي اختيارات كفاية')
    if (!p.correctLetters.length) p.problems.push('مفيش إجابة صحيحة في الملف')
    else if (p.correctLetters.some((c) => !p.options.some((o) => o.letter === c))) p.problems.push('الإجابة الصحيحة مش من الاختيارات')
    return p
  })
}
/** separate answer-key file: lines like "Q001: B" or "3 - ج". Matches by question id first, then by number. Never guesses. */
export function parseAnswerKey(text: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  text.replace(/\r/g, '').split('\n').forEach((l) => {
    const m = l.trim().match(/^([A-Za-z]*\d+)\s*[:：.)\-]\s*(.+)$/)
    if (!m) return
    const v = m[2].split(/[,،\s]+/).map((x) => letterOf(x) || normalizeTF(x)).filter(Boolean)
    if (v.length) out[m[1].toUpperCase()] = v
  })
  return out
}
export function applyAnswerKey(items: Parsed[], key: Record<string, string[]>) {
  const used = new Set<string>(); const unmatchedKeys: string[] = []
  const next = items.map((p) => {
    const k = key[p.ref.toUpperCase()] ? p.ref.toUpperCase() : key[String(p.n)] ? String(p.n) : ''
    if (!k) return p
    used.add(k)
    const letters = key[k]
    const problems = p.problems.filter((x) => !x.includes('إجابة'))
    if (letters.some((c) => !p.options.some((o) => o.letter === c))) problems.push('الإجابة في ملف الإجابات مش من الاختيارات')
    return { ...p, correctLetters: letters, problems }
  })
  Object.keys(key).forEach((k) => { if (!used.has(k)) unmatchedKeys.push(k) })
  return { items: next, unmatchedKeys }
}
export const normQ = (s: string) => s.replace(/[\s؟?.،,]+/g, '').trim()
export function duplicateTexts(items: { text: string }[], bank: Question[]) {
  const norm = (s: string) => s.replace(/[\s؟?.،,]+/g, '').trim()
  const seen = new Map<string, number>(); const dup = new Set<number>()
  items.forEach((p, i) => { const k = norm(p.text); if (!k) return; if (seen.has(k) || bank.some((q) => norm(q.text) === k && !q.archived)) dup.add(i); seen.set(k, i) })
  return dup
}
export const TEMPLATE_TXT = `Question ID: Q001
Question: من كان في البدء؟
A. موسى
B. الكلمة
C. إبراهيم
D. داود
Correct Answer: B
Score: 1
Explanation: يوحنا 1:1

Question ID: Q002
Question: كام سفر في الأناجيل؟
A. 3
B. 4
C. 5
Correct Answer: B
Score: 1
Explanation: متى ومرقس ولوقا ويوحنا`
export const TEMPLATE_CSV = `id,question,option a,option b,option c,option d,correct,score,explanation
Q001,من كان في البدء؟,موسى,الكلمة,إبراهيم,داود,B,1,يوحنا 1:1
Q002,كام سفر في الأناجيل؟,3,4,5,,B,1,متى ومرقس ولوقا ويوحنا`

// test hook: lets automated checks run the real grading and reward rules in the browser (like the sound log)
;(globalThis as unknown as { __tokenComp: unknown }).__tokenComp = { grade, gradeQuestion, rewardFor, parseQuestions, parseAnswerKey, applyAnswerKey, questionIssues, validateQuestions, liveStatus, shuffled, DEFAULT_COMP }

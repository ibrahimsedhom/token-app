/* Data migration from the church's existing database — fictional fixture records only.
   Mapping → validation → duplicates / existing accounts → class assignment → preview → confirm. */
import type { State } from '../types'
import * as R from './rules'
import * as M from './map'

export const LEGACY_COLUMNS = ['الكود', 'الاسم الكامل', 'النوع', 'الفصل', 'موبايل', 'اسم ولي الأمر', 'موبايل ولي الأمر', 'العنوان']
/** fictional export of the existing database (no real people) */
export const LEGACY_ROWS: Record<string, string>[] = [
  ['OLD-0101', 'بيشوي عماد سامي', 'ذكر', 'أولى إعدادي بنين', '01011110001', 'عماد سامي', '01011110000', 'شارع الكنيسة، الطالبية'],
  ['OLD-0102', 'كاترينا مجدي نبيل', 'أنثى', 'أولى إعدادي بنات', '01211110002', 'مجدي نبيل', '01211110009', 'شارع المدارس'],
  ['OLD-0103', 'تحديث بيانات مخدوم موجود', 'أنثى', 'تانية إعدادي بنات', '01511110003', 'ولي أمر تجريبي', '01511110008', 'ميدان الزهور'],
  ['OLD-0104', 'مارينا عادل', 'أنثى', 'تانية إعدادي بنات', '', 'عادل', '01011110007', ''],
  ['OLD-0105', 'فيلوباتير رامي', 'ذكر', 'تالتة إعدادي بنين', '0101111', 'رامي فوزي', '', 'شارع السوق'],
  ['OLD-0106', '', 'ذكر', 'تالتة إعدادي بنين', '01011110006', '', '', ''],
  ['OLD-0107', 'يوستينا ماهر', 'أنثى', 'رابعة إعدادي بنات', '01111110007', 'ماهر لطفي', '01111110006', 'شارع النادي'],
  ['OLD-0108', 'أندرو صفوت', 'ذكر', 'أولى ثانوي بنين', '01011110008', 'صفوت حليم', '01011110005', 'شارع المحطة'],
  ['OLD-0109', 'ساندرا عاطف', 'أنثى', 'أولى ثانوي بنات', '01211110009', 'عاطف وديع', '01211110004', ''],
  ['OLD-0110', 'مينا جورج', 'ذكر', 'خامسة ابتدائي بنين', '', 'جورج ميلاد', '01511110003', 'شارع الحديقة'],
  ['OLD-0111', 'ماريا سمير', 'أنثى', 'خامسة ابتدائي بنات', '', 'سمير عزمي', '01011110002', ''],
  ['OLD-0112', 'بيتر ناجي', 'ذك', 'سادسة ابتدائي بنين', '', 'ناجي فهمي', '01011110001', ''],
].map((r) => Object.fromEntries(LEGACY_COLUMNS.map((c, i) => [c, r[i]])))

export const TARGETS = [
  { id: 'legacyCode', label: 'الكود القديم' }, { id: 'name', label: 'الاسم', required: true }, { id: 'gender', label: 'النوع', required: true },
  { id: 'class', label: 'الفصل', required: true }, { id: 'phone', label: 'موبايل المخدوم' }, { id: 'guardianName', label: 'ولي الأمر' },
  { id: 'guardianPhone', label: 'موبايل ولي الأمر' }, { id: 'address', label: 'العنوان (نص)' }, { id: 'location', label: 'الموقع (لينك خريطة أو إحداثيات)' },
] as const
export type Target = typeof TARGETS[number]['id']
export type Mapping = Partial<Record<Target, string>>
const GUESS: Record<Target, RegExp> = { legacyCode: /كود|code/i, name: /اسم(?!.*ولي)|name/i, gender: /نوع|gender/i, class: /فصل|class/i, phone: /^موبايل$|mobile|phone/i, guardianName: /ولي الأمر$|اسم ولي/i, guardianPhone: /موبايل ولي|guardian/i, location: /موقع|location|maps/i, address: /عنوان|address/i }
export function guessMapping(cols: string[]): Mapping { const m: Mapping = {}; for (const t of TARGETS) { const c = cols.find((x) => GUESS[t.id].test(x) && !Object.values(m).includes(x)); if (c) m[t.id] = c } return m }
export const PHONE = /^01[0125]\d{8}$/
/** Arabic-Indic digits, spaces, dashes and +20 / 0020 prefixes → 01xxxxxxxxx */
export function normPhone(p: string) {
  let x = p.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[\s\-().]/g, '')
  if (x.startsWith('+20')) x = '0' + x.slice(3); else if (x.startsWith('0020')) x = '0' + x.slice(4); else if (/^20(1\d{9})$/.test(x)) x = '0' + x.slice(2)
  return x
}
const norm = (s: string) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim()

export interface RowCheck { row: number; raw: Record<string, string>; status: 'new' | 'update' | 'duplicate' | 'error'; msgs: string[]; data: { legacyCode?: string; name: string; gender?: 'm' | 'f'; classId?: string; phone?: string; guardianName?: string; guardianPhone?: string; address?: string; lat?: number; lng?: number }; matchId?: string }
export function classGuess(st: State, txt: string) { const n = norm(txt); return st.classes.find((c) => !c.archived && (norm(c.name) === n || norm(c.short ?? '') === n))?.id }
export function checkRows(st: State, rows: Record<string, string>[], map: Mapping, classMap: Record<string, string>, scopeClasses: string[] | 'all'): RowCheck[] {
  const seen = new Map<string, number>()
  return rows.map((raw, i) => {
    const g = (t: Target) => (map[t] ? (raw[map[t]!] ?? '').trim() : '')
    const msgs: string[] = []; const ctext = g('class')
    const classId = classMap[ctext] || classGuess(st, ctext)
    const gtxt = g('gender'); const gender = /^(ذكر|ولد|م|m|male)$/i.test(gtxt) ? 'm' : /^(أنثى|انثى|بنت|ف|f|female)$/i.test(gtxt) ? 'f' : undefined
    // §93: Arabic-Indic digits, spaces and +20 prefixes are normalized before the phone check; names are compared normalized
    const ph = g('phone') ? normPhone(g('phone')) : '', gph = g('guardianPhone') ? normPhone(g('guardianPhone')) : ''
    const data = { legacyCode: g('legacyCode') || undefined, name: g('name').replace(/\s+/g, ' '), gender, classId, phone: ph || undefined, guardianName: g('guardianName') || undefined, guardianPhone: gph || undefined, address: g('address') || undefined } as RowCheck['data']
    const loc = g('location'); if (loc) { const p = M.parseLink(loc); if (!p) msgs.push(`الموقع مش مفهوم «${loc}»`); else if (!M.inBox(p.lat, p.lng)) msgs.push('الموقع برا منطقة المعاينة التجريبية'); else { data.lat = p.lat; data.lng = p.lng } }
    if (!data.name) msgs.push('الاسم فاضي')
    if (!gender) msgs.push(`النوع مش مفهوم «${gtxt}»`)
    if (!classId) msgs.push(`الفصل «${ctext}» محتاج ربط`)
    else if (scopeClasses !== 'all' && !scopeClasses.includes(classId)) msgs.push('الفصل برا نطاقك')
    if (data.phone && !PHONE.test(data.phone)) msgs.push(`موبايل المخدوم غلط «${data.phone}»`)
    if (data.guardianPhone && !PHONE.test(data.guardianPhone)) msgs.push(`موبايل ولي الأمر غلط «${data.guardianPhone}»`)
    if (msgs.length) return { row: i + 1, raw, status: 'error', msgs, data }
    // a source ID must identify one person: a repeated code is an error that cannot be forced through with «create anyway» (§216)
    if (data.legacyCode && seen.has('code:' + data.legacyCode)) return { row: i + 1, raw, status: 'error', msgs: [`نفس الكود ${data.legacyCode} متكرر جوه الملف (سطر ${seen.get('code:' + data.legacyCode)})`], data }
    if (data.legacyCode) seen.set('code:' + data.legacyCode, i + 1)
    const byCode = data.legacyCode ? st.members.find((m) => m.legacyCode === data.legacyCode) : undefined
    // matching never crosses families: a code that belongs to a member of another family is refused, not merged (§216)
    if (byCode && R.familyOfClass(st, byCode.classId) !== R.familyOfClass(st, classId!)) return { row: i + 1, raw, status: 'error', msgs: [`الكود ${data.legacyCode} لمخدوم في أسرة تانية — مينفعش يتربط عبر الأسر`], data, matchId: byCode.id }
    if (byCode) return { row: i + 1, raw, status: 'update', msgs: [`موجود بالفعل بالكود ${data.legacyCode} (${byCode.name}) — هيتحدّث`], data, matchId: byCode.id }
    const fam = R.familyOfClass(st, classId!)
    const dup = st.members.find((m) => R.familyOfClass(st, m.classId) === fam && (norm(m.name) === norm(data.name) || (!!data.phone && m.phone === data.phone)))
    const key = norm(data.name) + '|' + fam
    if (dup) return { row: i + 1, raw, status: 'duplicate', msgs: [`مكرر محتمل مع «${dup.name}»`], data, matchId: dup.id }
    if (seen.has(key)) return { row: i + 1, raw, status: 'duplicate', msgs: [`مكرر جوه الملف مع سطر ${seen.get(key)}`], data }
    seen.set(key, i + 1)
    // siblings often share one guardian number: that is information, never a duplicate
    const sib = data.guardianPhone ? st.members.find((m) => m.guardianPhone === data.guardianPhone) : undefined
    return { row: i + 1, raw, status: 'new', msgs: sib ? [`رقم ولي الأمر مشترك مع «${sib.name}» (إخوات؟) — مش مكرر`] : [], data }
  })
}
/** CSV with a header row (comma or semicolon); quoted fields supported */
export function parseCSV(text: string): Record<string, string>[] {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim())
  if (lines.length < 2) return []
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ','
  const split = (l: string) => { const out: string[] = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = '' } else cur += ch } out.push(cur); return out.map((x) => x.trim()) }
  const head = split(lines[0])
  return lines.slice(1).map((l) => { const v = split(l); return Object.fromEntries(head.map((h, i) => [h, v[i] ?? ''])) })
}
export function toCSV(rows: Record<string, unknown>[], cols: { id: string; label: string }[]) {
  // CSV/spreadsheet formula injection: a text cell starting with = + - @ (or tab/CR) is prefixed with ' so spreadsheet apps show it as text
  const esc = (v: unknown) => { let s = v === undefined || v === null ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
  return '﻿' + [cols.map((c) => esc(c.label)).join(','), ...rows.map((r) => cols.map((c) => esc(r[c.id])).join(','))].join('\n')
}

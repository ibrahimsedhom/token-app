/* §93/§94 (0.14): bulk import of servants, families, classes and organisational assignments — fictional fixtures only.
   Same review discipline as the member import: map → validate → review & correct → confirm → results.
   Nothing is overwritten silently: existing records are listed and only updated when the update policy is chosen. */
import type { State } from '../types'
import * as R from './rules'
import { PHONE, normPhone } from './datafix'
export { normPhone }

export type OrgKind = 'servants' | 'families' | 'classes' | 'assignments'
export const KIND_AR: Record<OrgKind, string> = { servants: 'الخدام', families: 'الأسر', classes: 'الفصول', assignments: 'تكليفات الخدام' }
export const FIELDS: Record<OrgKind, { id: string; label: string; required?: boolean; re: RegExp }[]> = {
  servants: [{ id: 'name', label: 'الاسم', required: true, re: /اسم|name/i }, { id: 'phone', label: 'الموبايل', re: /موبايل|phone|mobile/i }, { id: 'family', label: 'الأسرة', required: true, re: /أسرة|اسرة|خدمة|family/i }, { id: 'class', label: 'الفصل', re: /فصل|class/i }],
  families: [{ id: 'name', label: 'اسم الأسرة', required: true, re: /اسم|أسرة|name/i }],
  classes: [{ id: 'name', label: 'اسم الفصل', required: true, re: /اسم|فصل|name/i }, { id: 'short', label: 'الاسم المختصر', re: /مختصر|short/i }, { id: 'family', label: 'الأسرة', required: true, re: /أسرة|اسرة|خدمة|family/i }, { id: 'gender', label: 'بنين/بنات', re: /نوع|gender|بنين/i }, { id: 'year', label: 'السنة الدراسية', re: /سنة|صف|grade|year/i }],
  assignments: [{ id: 'servant', label: 'الخادم (الاسم أو اسم المستخدم)', required: true, re: /خادم|servant/i }, { id: 'class', label: 'الفصل', required: true, re: /فصل|class/i }, { id: 'kind', label: 'النوع (أساسي/إضافي)', re: /نوع|kind/i }, { id: 'from', label: 'من تاريخ', re: /تاريخ|من|from|date/i }],
}
/** fictional sample sources for each record type (no real people) */
export const SAMPLES: Record<OrgKind, Record<string, string>[]> = {
  servants: [
    { 'الاسم': 'خادم تجريبي أول', 'الموبايل': '01022220001', 'الأسرة': 'أسرة إعدادي', 'الفصل': 'أولى إعدادي بنين' },
    { 'الاسم': 'خادمة تجريبية تانية', 'الموبايل': '٠١٢٢٢٢٢٠٠٠٢', 'الأسرة': 'أسرة إعدادي', 'الفصل': 'أولى إعدادي بنات' },
    { 'الاسم': 'خادم برقم غلط', 'الموبايل': '0102222', 'الأسرة': 'أسرة إعدادي', 'الفصل': '' },
    { 'الاسم': 'خادم في أسرة مش موجودة', 'الموبايل': '01522220004', 'الأسرة': 'أسرة الشباب التجريبية', 'الفصل': '' },
    { 'الاسم': 'خادم تجريبي أول', 'الموبايل': '01022220001', 'الأسرة': 'أسرة إعدادي', 'الفصل': 'أولى إعدادي بنين' },
  ],
  families: [{ 'اسم الأسرة': 'أسرة جامعيين تجريبية' }, { 'اسم الأسرة': 'أسرة إعدادي' }, { 'اسم الأسرة': '' }],
  classes: [
    { 'اسم الفصل': 'فصل تجريبي جديد بنين', 'الاسم المختصر': 'تجريبي ب', 'الأسرة': 'أسرة إعدادي', 'النوع': 'بنين', 'السنة': '1' },
    { 'اسم الفصل': 'أولى إعدادي بنين', 'الاسم المختصر': '1 ب', 'الأسرة': 'أسرة إعدادي', 'النوع': 'بنين', 'السنة': '1' },
    { 'اسم الفصل': 'فصل من غير أسرة', 'الاسم المختصر': 'x', 'الأسرة': 'أسرة مش موجودة', 'النوع': 'بنات', 'السنة': '' },
  ],
  assignments: [
    { 'الخادم': 'mariam', 'الفصل': 'أولى إعدادي بنين', 'النوع': 'إضافي', 'من تاريخ': '' },
    { 'الخادم': 'mariam', 'الفصل': 'خامسة ابتدائي بنين', 'النوع': 'إضافي', 'من تاريخ': '' },
    { 'الخادم': 'خادم مش موجود', 'الفصل': 'أولى إعدادي بنين', 'النوع': 'إضافي', 'من تاريخ': '' },
    { 'الخادم': 'mariam', 'الفصل': 'تانية إعدادي بنين', 'النوع': 'إضافي', 'من تاريخ': '2026-13-40' },
  ],
}
export const norm = (s: string) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '').replace(/\s+/g, ' ').trim()
export const validDate = (d: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const t = new Date(d + 'T00:00:00'); return !isNaN(+t) && t.toISOString().slice(0, 10) === d }
export function guess(kind: OrgKind, cols: string[]) { const m: Record<string, string> = {}; for (const f of FIELDS[kind]) { const c = cols.find((x) => f.re.test(x) && !Object.values(m).includes(x)); if (c) m[f.id] = c } return m }

export interface OrgCheck { row: number; raw: Record<string, string>; status: 'new' | 'existing' | 'duplicate' | 'error'; msgs: string[]; data: Record<string, string>; matchId?: string }
const famBy = (st: State, t: string) => st.org.families.find((f) => !f.archived && norm(f.name) === norm(t))
const clsBy = (st: State, t: string) => st.classes.find((c) => !c.archived && (norm(c.name) === norm(t) || norm(c.short ?? '') === norm(t)))
const staffBy = (st: State, t: string) => st.staff.find((x) => x.active && (x.username === t.trim().toLowerCase() || norm(x.name) === norm(t)))

/** validates every row against the current state and the actor's scope (families he may manage) */
export function checkOrg(st: State, kind: OrgKind, rows: Record<string, string>[], map: Record<string, string>, scopeFamilies: string[] | 'all'): OrgCheck[] {
  const seen = new Map<string, number>()
  const inScope = (fid?: string) => !!fid && (scopeFamilies === 'all' || scopeFamilies.includes(fid))
  return rows.map((raw, i) => {
    const g = (k: string) => (map[k] ? (raw[map[k]] ?? '').trim() : '')
    const msgs: string[] = []; const data: Record<string, string> = {}
    for (const f of FIELDS[kind]) { data[f.id] = g(f.id); if (f.required && !data[f.id]) msgs.push(`${f.label} فاضي`) }
    const row = i + 1
    if (kind === 'servants') {
      if (data.phone) { const n = normPhone(data.phone); if (n !== data.phone) data.phone = n; if (!PHONE.test(n)) msgs.push(`الموبايل غلط «${raw[map.phone] ?? ''}»`) }
      const fam = data.family ? famBy(st, data.family) : undefined
      if (data.family && !fam) msgs.push(`الأسرة «${data.family}» مش موجودة`)
      else if (fam && !inScope(fam.id)) msgs.push('الأسرة برا نطاقك')
      if (fam) data.familyId = fam.id
      if (data.class) { const c = clsBy(st, data.class); if (!c) msgs.push(`الفصل «${data.class}» مش موجود`); else if (fam && c.familyId !== fam.id) msgs.push('الفصل مش في نفس الأسرة — مينفعش تكليف عبر الأسر'); else data.classId = c.id }
      if (msgs.length) return { row, raw, status: 'error', msgs, data }
      const key = norm(data.name) + '|' + data.familyId
      if (seen.has(key)) return { row, raw, status: 'duplicate', msgs: [`مكرر جوه الملف مع سطر ${seen.get(key)}`], data }
      seen.set(key, row)
      const ex = st.staff.find((x) => (data.phone && x.phone === data.phone) || (norm(x.name) === norm(data.name) && (x.familyId === data.familyId || R.familyOfClass(st, x.classId ?? '') === data.familyId)))
      if (ex) return { row, raw, status: 'existing', msgs: [`موجود بالفعل: «${ex.name}»`], data, matchId: ex.id }
      return { row, raw, status: 'new', msgs: [], data }
    }
    if (kind === 'families') {
      if (msgs.length) return { row, raw, status: 'error', msgs, data }
      if (scopeFamilies !== 'all') return { row, raw, status: 'error', msgs: ['إنشاء الأسر لأمين عام الخدمة بس'], data }
      const key = norm(data.name); if (seen.has(key)) return { row, raw, status: 'duplicate', msgs: [`مكرر جوه الملف مع سطر ${seen.get(key)}`], data }
      seen.set(key, row)
      const ex = famBy(st, data.name); if (ex) return { row, raw, status: 'existing', msgs: [`الأسرة «${ex.name}» موجودة — مش هتتكرر`], data, matchId: ex.id }
      return { row, raw, status: 'new', msgs: [], data }
    }
    if (kind === 'classes') {
      const fam = data.family ? famBy(st, data.family) : undefined
      if (data.family && !fam) msgs.push(`الأسرة «${data.family}» مش موجودة`)
      else if (fam && !inScope(fam.id)) msgs.push('الأسرة برا نطاقك')
      if (fam) data.familyId = fam.id
      if (data.gender && !/^(بنين|ولاد|ذكور|m|بنات|إناث|اناث|f)$/i.test(data.gender)) msgs.push(`النوع مش مفهوم «${data.gender}»`)
      if (data.year && !/^\d{1,2}$/.test(data.year)) msgs.push(`السنة لازم رقم «${data.year}»`)
      if (msgs.length) return { row, raw, status: 'error', msgs, data }
      const key = norm(data.name); if (seen.has(key)) return { row, raw, status: 'duplicate', msgs: [`مكرر جوه الملف مع سطر ${seen.get(key)}`], data }
      seen.set(key, row)
      const ex = st.classes.find((c) => !c.archived && norm(c.name) === norm(data.name)); if (ex) return { row, raw, status: 'existing', msgs: [`الفصل «${ex.name}» موجود`], data, matchId: ex.id }
      return { row, raw, status: 'new', msgs: [], data }
    }
    // assignments
    const sv = data.servant ? staffBy(st, data.servant) : undefined
    if (data.servant && !sv) msgs.push(`الخادم «${data.servant}» مش موجود`)
    else if (sv && sv.role !== 'servant') msgs.push('التكليف بالفصول للخدام بس')
    const c = data.class ? clsBy(st, data.class) : undefined
    if (data.class && !c) msgs.push(`الفصل «${data.class}» مش موجود`)
    if (sv && c) {
      const svFam = R.familyOfClass(st, sv.classId ?? '') ?? sv.familyId
      if (svFam !== c.familyId) msgs.push('الفصل في أسرة تانية — مينفعش تكليف عبر الأسر')
      else if (!inScope(c.familyId)) msgs.push('الفصل برا نطاقك')
    }
    if (data.kind && !/^(أساسي|اساسي|إضافي|اضافي|primary|additional)$/i.test(data.kind)) msgs.push(`النوع «${data.kind}» لازم أساسي أو إضافي`)
    if (data.from && !validDate(data.from)) msgs.push(`التاريخ غلط «${data.from}» — اكتبه زي 2026-12-01`)
    if (msgs.length) return { row, raw, status: 'error', msgs, data }
    data.staffId = sv!.id; data.classId = c!.id
    const key = sv!.id + '|' + c!.id; if (seen.has(key)) return { row, raw, status: 'duplicate', msgs: [`مكرر جوه الملف مع سطر ${seen.get(key)}`], data }
    seen.set(key, row)
    if (sv!.classId === c!.id || (sv!.assignments ?? []).some((a) => a.classId === c!.id && !a.to)) return { row, raw, status: 'existing', msgs: [`«${sv!.name}» مكلّف بالفصل ده بالفعل`], data, matchId: sv!.id }
    return { row, raw, status: 'new', msgs: [], data }
  })
}
export function summary(checks: OrgCheck[]) {
  const c = (k: OrgCheck['status']) => checks.filter((x) => x.status === k).length
  return { total: checks.length, valid: checks.length - c('error'), new: c('new'), existing: c('existing'), duplicate: c('duplicate'), errors: c('error') }
}
;(globalThis as unknown as { __tokenOI: unknown }).__tokenOI = { checkOrg, summary, SAMPLES, FIELDS, guess, normPhone, validDate, norm }

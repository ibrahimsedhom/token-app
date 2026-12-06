/* Structured question import/export for all types (§235) and question version history with comparison/restore (§236). */
import { useMemo, useRef, useState } from 'react'
import { Download, History, RotateCcw, Upload } from 'lucide-react'
import { useStore } from '../store'
import { Badge, Field, Section, Seg, useUI, Warn } from '../ui'
import { AsyncButton } from '../loading'
import * as QIO from '../engine/qio'
import * as QT from '../engine/qtypes'
import type { Question } from '../types'

function download(name: string, text: string, type: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const STATUS_AR = { ok: 'جاهز', error: 'فيه خطأ', duplicate: 'متكرر' } as const

export function StructuredImport() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [fmt, setFmt] = useState<'json' | 'csv'>('json'); const [text, setText] = useState('')
  const [mapping, setMapping] = useState<Record<string, QIO.Field | ''>>({})
  const [rows, setRows] = useState<QIO.Row[] | null>(null); const [err, setErr] = useState(''); const [note, setNote] = useState('')
  const [incDup, setIncDup] = useState(false); const [edit, setEdit] = useState<number | null>(null); const [editText, setEditText] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const parsed = useMemo(() => fmt === 'csv' && text.trim() ? QIO.parseRowsCSV(text, mapping) : null, [fmt, text, mapping])
  const checked = useMemo(() => rows ? QIO.checkRows(rows, s.questions) : [], [rows, s.questions])
  const analyse = () => {
    setErr('')
    if (fmt === 'json') { const r = QIO.parseRowsJSON(text); if (r.error) { setErr(r.error); setRows(null); return } setRows(r.rows) }
    else { const r = QIO.parseRowsCSV(text, mapping); if (!r.rows.length) { setErr('مفيش صفوف في الملف'); setRows(null); return } setRows(r.rows) }
  }
  const readFile = (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
    if (['docx', 'doc', 'pdf', 'xlsx', 'xls', 'png', 'jpg', 'jpeg', 'mp3', 'wav', 'm4a'].includes(ext)) { setNote(`ملف ${ext.toUpperCase()} مش بيتقري في النموذج — محتاج محلل على السيرفر. صدّر البيانات كـ JSON أو CSV.`); return }
    if (!['json', 'csv', 'txt'].includes(ext)) { setNote('النوع ده مش مدعوم — JSON أو CSV بس'); return }
    setNote(''); setFmt(ext === 'json' ? 'json' : 'csv'); const r = new FileReader(); r.onload = () => { setText(String(r.result ?? '').replace(/^﻿/, '')); setRows(null) }; r.readAsText(f, 'utf-8')
  }
  const usable = checked.filter((c) => c.q && (c.status === 'ok' || (incDup && c.status === 'duplicate')))
  const fix = (i: number) => { try { const r = JSON.parse(editText) as QIO.Row; setRows(rows!.map((x, j) => j === i ? r : x)); setEdit(null) } catch { ui.toast('التعديل مش JSON صحيح', 'err') } }
  return <div className="stack" aria-label="استيراد منظم">
    <Warn tone="info">ملف منظم لكل أنواع الأسئلة (نسخة {QIO.SCHEMA}). الصور والصوت بوصف بس (محاكاة) — مفيش ملفات بتترفع. الاستطلاع مالوش درجة ولا مكافأة.</Warn>
    <div className="row wrap" style={{ gap: 6 }}>
      <button className="btn sm sec" onClick={() => download('token-questions-template.json', QIO.TEMPLATE_JSON, 'application/json')}><Download size={14} /> قالب JSON</button>
      <button className="btn sm sec" onClick={() => download('token-questions-template.csv', QIO.TEMPLATE_CSV, 'text/csv')}><Download size={14} /> قالب CSV</button>
    </div>
    <Seg label="الشكل" value={fmt} onChange={(v) => { setFmt(v as 'json' | 'csv'); setRows(null) }} items={[{ id: 'json', label: 'JSON' }, { id: 'csv', label: 'CSV' }]} />
    <input ref={fileRef} type="file" hidden accept=".json,.csv,.txt,.docx,.pdf,.xlsx,.png,.jpg,.mp3" data-testid="qio-file" onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f); e.target.value = '' }} />
    <button className="btn sec block" onClick={() => fileRef.current?.click()}><Upload size={16} /> اختار ملف JSON أو CSV</button>
    {note && <Warn tone="warn">{note}</Warn>}
    <Field label="أو الصق المحتوى" id="qio-t"><textarea id="qio-t" className="input ltr-mixed" rows={6} value={text} onChange={(e) => { setText(e.target.value); setRows(null) }} /></Field>
    {parsed && parsed.headers.length > 0 && <div className="card stack" style={{ gap: 4 }} aria-label="ربط الأعمدة"><b className="tiny">ربط الأعمدة</b>{parsed.headers.map((h) => <label key={h} className="row between tiny" style={{ gap: 6 }}><span>{h}</span><select className="input" aria-label={'عمود ' + h} value={mapping[h] ?? (QIO.ALIASES[h.trim()] ?? QIO.ALIASES[h.trim().toLowerCase()] ?? '')} onChange={(e) => { setMapping({ ...mapping, [h]: e.target.value as QIO.Field | '' }); setRows(null) }}><option value="">— تجاهل —</option>{QIO.FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}</select></label>)}{parsed.unmapped.length > 0 && <span className="tiny warnc">أعمدة متجاهلة: {parsed.unmapped.join('، ')}</span>}</div>}
    <button className="btn pri block" disabled={!text.trim()} onClick={analyse}>حلّل ووريني المعاينة</button>
    {err && <Warn tone="err">{err}</Warn>}
    {rows && <Section title={`المعاينة (${checked.length})`}>
      <div className="row wrap" style={{ gap: 6 }}><Badge tone="ok">جاهز {checked.filter((c) => c.status === 'ok').length}</Badge><Badge tone="warn">متكرر {checked.filter((c) => c.status === 'duplicate').length}</Badge><Badge tone="err">أخطاء {checked.filter((c) => c.status === 'error').length}</Badge></div>
      <div className="list" aria-label="صفوف الاستيراد">{checked.map((c, i) => <div key={i} className="li stack" style={{ alignItems: 'stretch', gap: 4 }} aria-label={'صف ' + c.row}>
        <div className="row between" style={{ gap: 6 }}><span className="small">{c.row}. {c.q?.text || c.raw.text || c.raw.verse_prompt || '—'}</span><Badge tone={c.status === 'ok' ? 'ok' : c.status === 'duplicate' ? 'warn' : 'err'}>{STATUS_AR[c.status]}</Badge></div>
        <span className="tiny mute">{c.type ? QT.QTYPE_AR[c.type] + (c.detected ? ' (اتحدد تلقائي)' : '') : 'نوع مش معروف'}{c.q?.media ? ' — صورة محاكاة' : ''}{c.type === 'poll' ? ' — من غير درجة' : ''}</span>
        {c.msgs.length > 0 && <span className="tiny errc">{c.msgs.join(' — ')}</span>}
        {c.status !== 'ok' && (edit === i ? <div className="stack" style={{ gap: 4 }}><textarea className="input ltr-mixed" rows={4} aria-label={'تعديل صف ' + c.row} value={editText} onChange={(e) => setEditText(e.target.value)} /><div className="row" style={{ gap: 6 }}><button className="btn sm pri" onClick={() => fix(i)}>طبّق التعديل</button><button className="btn sm ghost" onClick={() => setEdit(null)}>إلغاء</button></div></div>
          : <button className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => { setEdit(i); setEditText(JSON.stringify(c.raw, null, 1)) }}>صحّح الصف</button>)}
      </div>)}</div>
      <label className="row tiny" style={{ gap: 6, marginTop: 6 }}><input type="checkbox" checked={incDup} onChange={(e) => setIncDup(e.target.checked)} /> ضيف المتكرر برضه</label>
      <AsyncButton className="btn pri block" disabled={!usable.length} busy="بنحفظ" onRun={() => st.importQuestions(usable.map((c) => c.q as Question))} onDone={(r) => { ui.toast(r.ok ? `${r.msg} — الصفوف اللي فيها أخطاء فضلت للتصحيح` : r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setRows(checked.filter((c) => !usable.includes(c)).map((c) => c.raw)) }}>احفظ {usable.length} سؤال في البنك</AsyncButton>
      <span className="tiny mute">بعد الحفظ بيفضل هنا الصفوف اللي ما اتحفظتش بس. إعادة المحاولة آمنة: الأسئلة اللي اتحفظت بتظهر «متكرر» ومش بتتضاف تاني.</span>
    </Section>}
  </div>
}

export function ExportQuestions() {
  const { s } = useStore(); const [inc, setInc] = useState(false)
  const qs = s.questions.filter((q) => inc || !q.archived)
  return <div className="stack" aria-label="تصدير الأسئلة">
    <span className="small">{qs.length} سؤال — كل الأنواع، بنفس شكل الاستيراد ({QIO.SCHEMA}).</span>
    <label className="row tiny" style={{ gap: 6 }}><input type="checkbox" checked={inc} onChange={(e) => setInc(e.target.checked)} /> ضيف المؤرشف</label>
    <div className="row wrap" style={{ gap: 6 }}>
      <button className="btn sm pri" onClick={() => download(`token-questions-${qs.length}.json`, QIO.exportJSON(qs), 'application/json')}><Download size={14} /> JSON</button>
      <button className="btn sm sec" onClick={() => download(`token-questions-${qs.length}.csv`, QIO.exportCSV(qs), 'text/csv')}><Download size={14} /> CSV</button>
    </div>
    <span className="tiny mute">الصور والصوت بيتصدروا كوصف بس. مفيش ملفات.</span>
  </div>
}

type Snap = Omit<Question, 'history'>
const fields = (q: Snap): [string, string][] => [
  ['النوع', QT.QTYPE_AR[q.type]], ['النص', q.text], ['الاختيارات', q.options.map((o) => o.text).join(' | ')],
  ['الإجابة النموذجية', QT.modelAnswer(q as Question)], ['الإجابات المقبولة', (q.accepted ?? []).join(' | ')], ['الصعوبة', q.difficulty ? String(q.difficulty) : '—'],
  ['التصنيف', q.category ?? '—'], ['الشرح', q.explanation ?? '—'], ['المرجع', q.ref ?? '—'],
]
/** full version history with side-by-side comparison, usage and restore (§236) */
export function QuestionHistory({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const q = s.questions.find((x) => x.id === id)
  const { history: _h, ...curSnap } = q ?? ({} as Question); void _h
  const versions = q ? [{ version: q.version, at: q.at ?? '', by: q.by, reason: 'النسخة الحالية', snap: curSnap as Snap }, ...(q.history ?? []).map((h) => ({ version: h.version, at: h.at, by: h.by, reason: h.reason, snap: h.snap }))] : []
  const [a, setA] = useState(versions[1]?.version ?? versions[0]?.version); const [b, setB] = useState(versions[0]?.version)
  const [why, setWhy] = useState('')
  if (!q) return <span className="tiny">السؤال مش موجود</span>
  const va = versions.find((v) => v.version === a); const vb = versions.find((v) => v.version === b)
  const usage = [...s.competitions.filter((c) => c.questions.some((x) => x.id === id)).map((c) => ({ t: 'يومية: ' + c.title, d: c.date, v: c.questions.find((x) => x.id === id)!.version })), ...s.live.filter((c) => c.questions.some((x) => x.id === id)).map((c) => ({ t: 'مباشرة: ' + c.title, d: c.startAt.slice(0, 10), v: c.questions.find((x) => x.id === id)!.version }))]
  const name = (by?: string) => s.staff.find((x) => x.id === by)?.name ?? '—'
  const opt = versions.map((v) => <option key={v.version} value={v.version}>نسخة {v.version}{v.version === q.version ? ' (الحالية)' : ''}</option>)
  return <div className="stack" aria-label="تاريخ السؤال">
    <span className="small">الأصلية: نسخة {versions[versions.length - 1].version} — {versions.length} نسخة متسجلة</span>
    <div className="list">{versions.map((v) => <div key={v.version} className="li" style={{ gap: 6 }}><History size={15} className="mute" /><span className="grow tiny">نسخة {v.version} — {v.at.slice(0, 16).replace('T', ' ')} — {name(v.by)}{v.reason ? ' — ' + v.reason : ''}{!v.snap ? ' (من غير تفاصيل — قبل 0.13)' : ''}</span></div>)}</div>
    <div className="row" style={{ gap: 6 }}><label className="field grow"><span className="label">قارن</span><select id="qh-a" className="input" value={a} onChange={(e) => setA(+e.target.value)}>{opt}</select></label><label className="field grow"><span className="label">مع</span><select id="qh-b" className="input" value={b} onChange={(e) => setB(+e.target.value)}>{opt}</select></label></div>
    {va?.snap && vb?.snap ? <table className="tbl tiny" aria-label="مقارنة النسخ" style={{ width: '100%', tableLayout: 'fixed', wordBreak: 'break-word' }}><thead><tr><th style={{ width: '24%' }}></th><th>نسخة {va.version}</th><th>نسخة {vb.version}</th></tr></thead><tbody>
      {fields(va.snap).map(([k, x], i) => { const y = fields(vb.snap!)[i][1]; return <tr key={k} data-changed={x !== y ? 'yes' : 'no'} style={x !== y ? { background: 'color-mix(in srgb,var(--warn) 18%,transparent)' } : undefined}><th>{k}</th><td>{x}</td><td>{y}</td></tr> })}
    </tbody></table> : <span className="tiny mute">نسخة من دول من غير تفاصيل كاملة — المقارنة مش متاحة.</span>}
    <Section title={`الاستخدام (${usage.length})`}><div className="stack" style={{ gap: 3 }} aria-label="استخدام السؤال">{usage.map((u, i) => <span key={i} className="tiny">{u.t} — {u.d} — بنسخة {u.v} (محفوظة كما هي)</span>)}{!usage.length && <span className="tiny mute">لسه مااستخدمش في مسابقة.</span>}</div></Section>
    {va && va.version !== q.version && va.snap && <div className="card stack" style={{ gap: 6 }}>
      <b className="tiny">استرجاع نسخة {va.version}</b>
      <span className="tiny mute">هتتعمل نسخة جديدة رقم {q.version + 1} بمحتوى نسخة {va.version}. المسابقات اللي خلصت مش هتتغير.</span>
      <Field label="سبب الاسترجاع" id="qh-w"><input id="qh-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
      <AsyncButton className="btn sec" disabled={why.trim().length < 3} busy="…" onRun={() => st.restoreQuestion(id, va.version, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) { setWhy(''); setB(q.version + 1) } }}><RotateCcw size={14} /> رجّع النسخة دي</AsyncButton>
    </div>}
  </div>
}

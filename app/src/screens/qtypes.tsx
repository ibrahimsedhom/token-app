// Interactive authoring and participant interfaces for every question type (§207–208).
import { useEffect, useState } from 'react'
import { ArrowUp, ArrowDown, Volume2, Plus, X } from 'lucide-react'
import type { Question, QOption } from '../types'
import * as QT from '../engine/qtypes'
import { useStore } from '../store'
import { Badge, Warn, Field } from '../ui'

const nid = () => Math.random().toString(36).slice(2, 7)

/* ---------- participant: one input for every type, value is always string[] ---------- */
export function AnswerInput({ q, value, onChange, disabled, seed = 'x' }: { q: Question; value: string[]; onChange: (v: string[]) => void; disabled?: boolean; seed?: string }) {
  const [played, setPlayed] = useState(0)
  useEffect(() => { if (q.type === 'order' && !value.length) onChange(QT.shuffleFor(q.options, seed + q.id).map((o) => o.id)) }, [q.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (q.type === 'order') {
    const ids = value.length ? value : QT.shuffleFor(q.options, seed + q.id).map((o) => o.id)
    const mv = (i: number, d: number) => { const n = [...ids]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n) }
    return <div className="stack" style={{ gap: 6 }} role="list" aria-label="رتّب العناصر">{ids.map((id, i) => <div key={id} role="listitem" className="card row between" style={{ padding: '8px 10px' }}>
      <span className="small"><b className="num">{i + 1}.</b> {q.options.find((o) => o.id === id)?.text}</span>
      <span className="row" style={{ gap: 4 }}><button className="btn sm ghost" disabled={disabled || i === 0} aria-label={'طلّع ' + (q.options.find((o) => o.id === id)?.text ?? '')} onClick={() => mv(i, -1)}><ArrowUp size={16} /></button><button className="btn sm ghost" disabled={disabled || i === ids.length - 1} aria-label={'نزّل ' + (q.options.find((o) => o.id === id)?.text ?? '')} onClick={() => mv(i, 1)}><ArrowDown size={16} /></button></span>
    </div>)}</div>
  }
  if (q.type === 'match') {
    const cur: Record<string, string> = Object.fromEntries(value.map((p) => p.split('=')))
    const rights = QT.shuffleFor(q.matches ?? [], seed + q.id + 'r')
    return <div className="stack" style={{ gap: 6 }} aria-label="وصّل كل عنصر بمقابله">{q.options.map((o) => <label key={o.id} className="row between card" style={{ padding: '8px 10px', gap: 8 }}>
      <span className="small">{o.text}</span>
      <select className="input" style={{ maxWidth: '55%' }} disabled={disabled} aria-label={'مقابل ' + o.text} value={cur[o.id] ?? ''} onChange={(e) => { const n = { ...cur, [o.id]: e.target.value }; if (!e.target.value) delete n[o.id]; onChange(Object.entries(n).map(([l, r]) => `${l}=${r}`)) }}>
        <option value="">— اختار —</option>{rights.map((r) => <option key={r.id} value={r.id}>{r.text}</option>)}
      </select></label>)}</div>
  }
  if (q.type === 'short' || q.type === 'verse') return <div className="stack" style={{ gap: 6 }}>
    {q.type === 'verse' && q.verse && <div className="card stack" style={{ gap: 4 }}><span className="small">{q.verse.prompt}</span><span className="tiny mute">{q.verse.book} {q.verse.chapter}: {q.verse.verse}</span></div>}
    <input className="input" aria-label={q.type === 'verse' ? 'الكلمة الناقصة' : 'إجابتك'} disabled={disabled} value={value[0] ?? ''} onChange={(e) => onChange(e.target.value ? [e.target.value] : [])} />
    <span className="tiny mute">الإجابة بتتقارن بعد توحيد الحروف والتشكيل (أ/ا، ة/ه، ى/ي).</span></div>
  // choice types: single / multi / tf / audio / poll
  return <div className="stack" style={{ gap: 6 }}>
    {q.type === 'audio' && <div className="card row between" aria-label="المقطع الصوتي (محاكاة)"><span className="small"><Volume2 size={16} style={{ verticalAlign: -3 }} /> {q.audio?.label} — {q.audio?.seconds ?? 0} ث</span><button className="btn sm sec" disabled={disabled} onClick={() => setPlayed(played + 1)}>{played ? 'اتشغّل (محاكاة) — شغّل تاني' : 'شغّل المقطع (محاكاة)'}</button></div>}
    {q.type === 'poll' && <Badge tone="mute">استطلاع — مفيش إجابة صح ومش بيتحسب</Badge>}
    {q.options.map((o) => { const on = value.includes(o.id)
      return <button key={o.id} className="chip" style={{ justifyContent: 'flex-start', minHeight: 44 }} disabled={disabled} aria-pressed={on} onClick={() => onChange(q.type === 'multi' ? (on ? value.filter((x) => x !== o.id) : [...value, o.id]) : [o.id])}>{o.text}</button> })}
  </div>
}

/* ---------- participant preview inside the editor ---------- */
export function QPreview({ q }: { q: Question }) {
  const [v, setV] = useState<string[]>([])
  const r = QT.isRight(q, v)
  return <div className="card stack" style={{ gap: 6 }} aria-label="معاينة المشارك">
    <b className="small">معاينة المشارك</b><span className="small">{q.text || '—'}</span>
    <AnswerInput q={q} value={v} onChange={setV} seed="preview" />
    {v.length > 0 && <span className={'tiny ' + (r === null ? 'mute' : r ? 'okc' : 'errc')}>{r === null ? 'استطلاع — بيتسجل من غير تصحيح' : r ? 'دي هتتحسب صح' : 'دي هتتحسب غلط'}</span>}
    <span className="tiny mute">الإجابة النموذجية: {QT.modelAnswer(q) || '—'}</span>
  </div>
}

/* ---------- author: type-specific editors for the new types ---------- */
export function TypeEditor({ q, setQ }: { q: Question; setQ: (q: Question) => void }) {
  const { s } = useStore(); const sources = QT.sourcesOf(s.config)
  const optRow = (o: QOption, i: number, list: 'options' | 'matches', label: string) => <div key={o.id} className="row" style={{ gap: 6 }}>
    <input className="input grow" aria-label={label + ' ' + (i + 1)} value={o.text} onChange={(e) => setQ({ ...q, [list]: (q[list] ?? []).map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} />
    {(q[list] ?? []).length > 2 && <button className="btn sm ghost" aria-label={'شيل ' + label + ' ' + (i + 1)} onClick={() => { const rest = (q[list] ?? []).filter((x) => x.id !== o.id); const pairs = { ...(q.pairs ?? {}) }; if (list === 'options') delete pairs[o.id]; else for (const k of Object.keys(pairs)) if (pairs[k] === o.id) delete pairs[k]; setQ({ ...q, [list]: rest, pairs, correct: list === 'options' && q.type === 'order' ? rest.map((x) => x.id) : q.correct }) }}><X size={14} /></button>}
  </div>
  if (q.type === 'order') return <div className="stack" style={{ gap: 6 }} role="group" aria-label="عناصر الترتيب">
    <span className="small"><b>العناصر بالترتيب الصح</b> — المشارك بيشوفها متلخبطة</span>
    {q.options.map((o, i) => optRow(o, i, 'options', 'عنصر'))}
    {q.options.length < 8 && <button className="link tiny" style={{ justifySelf: 'start' }} onClick={() => { const n = [...q.options, { id: 'o' + nid(), text: '' }]; setQ({ ...q, options: n, correct: n.map((x) => x.id) }) }}><Plus size={12} /> عنصر</button>}
  </div>
  if (q.type === 'match') return <div className="stack" style={{ gap: 6 }} role="group" aria-label="أزواج التوصيل">
    <span className="small"><b>الأزواج الصح</b> — كل عنصر ومقابله في نفس السطر</span>
    {q.options.map((o, i) => { const m = (q.matches ?? []).find((x) => x.id === q.pairs?.[o.id]); return <div key={o.id} className="row" style={{ gap: 6 }}>
      <input className="input grow" aria-label={'عنصر ' + (i + 1)} value={o.text} onChange={(e) => setQ({ ...q, options: q.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} />
      <span className="tiny">←</span>
      <input className="input grow" aria-label={'مقابل ' + (i + 1)} value={m?.text ?? ''} onChange={(e) => { const mid = m?.id ?? 'm' + nid(); const matches = m ? (q.matches ?? []).map((x) => (x.id === mid ? { ...x, text: e.target.value } : x)) : [...(q.matches ?? []), { id: mid, text: e.target.value }]; setQ({ ...q, matches, pairs: { ...(q.pairs ?? {}), [o.id]: mid } }) }} />
    </div> })}
    {q.options.length < 6 && <button className="link tiny" style={{ justifySelf: 'start' }} onClick={() => setQ({ ...q, options: [...q.options, { id: 'o' + nid(), text: '' }] })}><Plus size={12} /> زوج</button>}
  </div>
  if (q.type === 'short' || q.type === 'verse') return <div className="stack" style={{ gap: 6 }} role="group" aria-label="الإجابات المقبولة">
    {q.type === 'verse' && <>
      <Warn tone="info">مش هنولّد آيات. النص بييجي من مصدر الكنيسة المعتمد بس، والمصدر التجريبي هنا مكان فاضي من غير نص كتابي.</Warn>
      <label className="field"><span className="label">المصدر الكتابي</span><select id="qv-src" className="input" value={q.verse?.sourceId ?? ''} onChange={(e) => setQ({ ...q, verse: { ...(q.verse ?? { book: '', chapter: 1, verse: '', prompt: '' }), sourceId: e.target.value } })}><option value="">— اختار —</option>{sources.map((x) => <option key={x.id} value={x.id}>{x.name}{x.approved ? '' : ' (مش معتمد)'}</option>)}</select></label>
      <div className="row" style={{ gap: 6 }}>
        <Field label="السفر" id="qv-b"><input id="qv-b" className="input" value={q.verse?.book ?? ''} onChange={(e) => setQ({ ...q, verse: { ...(q.verse ?? { sourceId: '', chapter: 1, verse: '', prompt: '' }), book: e.target.value } })} /></Field>
        <Field label="أصحاح" id="qv-c"><input id="qv-c" className="input num" type="number" min={1} value={q.verse?.chapter ?? 1} onChange={(e) => setQ({ ...q, verse: { ...(q.verse ?? { sourceId: '', book: '', verse: '', prompt: '' }), chapter: +e.target.value } })} /></Field>
        <Field label="آية" id="qv-v"><input id="qv-v" className="input num" value={q.verse?.verse ?? ''} onChange={(e) => setQ({ ...q, verse: { ...(q.verse ?? { sourceId: '', book: '', chapter: 1, prompt: '' }), verse: e.target.value } })} /></Field>
      </div>
      <Field label="النص من المصدر المعتمد (حط ___ مكان الكلمة الناقصة)" id="qv-p"><textarea id="qv-p" className="input" rows={2} value={q.verse?.prompt ?? ''} onChange={(e) => setQ({ ...q, verse: { ...(q.verse ?? { sourceId: '', book: '', chapter: 1, verse: '' }), prompt: e.target.value } })} /></Field>
    </>}
    <span className="small"><b>الإجابات المقبولة</b> (سطر لكل صيغة)</span>
    <textarea id="qs-acc" className="input" rows={2} aria-label="الإجابات المقبولة" value={(q.accepted ?? []).join('\n')} onChange={(e) => setQ({ ...q, accepted: e.target.value.split('\n') })} />
    {q.type === 'verse' && <label className="row" style={{ gap: 8 }}><input type="checkbox" aria-label="راجعت النص والإجابة" checked={!!q.verse?.reviewedBy} onChange={(e) => setQ({ ...q, verse: { ...(q.verse ?? { sourceId: '', book: '', chapter: 1, verse: '', prompt: '' }), reviewedBy: e.target.checked ? s.userId : undefined } })} /><span className="small">راجعت النص والإجابة المقبولة (مراجعة بشرية)</span></label>}
  </div>
  if (q.type === 'audio') return <div className="stack" style={{ gap: 6 }}>
    <Warn tone="info">السؤال الصوتي محاكاة في النموذج — مفيش ملف صوت بيتحفظ. في الإنتاج بيتحمّل المقطع على تخزين خاص.</Warn>
    <div className="row" style={{ gap: 6 }}>
      <Field label="وصف المقطع" id="qa-l"><input id="qa-l" className="input" value={q.audio?.label ?? ''} onChange={(e) => setQ({ ...q, audio: { seconds: q.audio?.seconds ?? 10, label: e.target.value } })} /></Field>
      <Field label="المدة بالثواني" id="qa-s"><input id="qa-s" className="input num" type="number" min={1} max={120} value={q.audio?.seconds ?? 10} onChange={(e) => setQ({ ...q, audio: { label: q.audio?.label ?? '', seconds: +e.target.value } })} /></Field>
    </div>
  </div>
  return null
}
/** switching type keeps the text and builds a valid skeleton for the new type */
export function retype(q: Question, t: Question['type']): Question {
  const base = { ...q, type: t }
  if (t === 'tf') return { ...base, options: [{ id: q.id + 't', text: 'صح' }, { id: q.id + 'f', text: 'غلط' }], correct: [] }
  if (t === 'order') { const filled = q.options.filter((o) => o.text.trim()); const o = filled.length >= 3 ? filled : [...filled, ...Array.from({ length: 3 - filled.length }, () => ({ id: 'o' + nid(), text: '' }))]; return { ...base, options: o, correct: o.map((x) => x.id) } }
  if (t === 'match') { const filled = q.options.filter((o) => o.text.trim()).slice(0, 4); const o = filled.length >= 2 ? filled : [...filled, ...Array.from({ length: 2 - filled.length }, () => ({ id: 'o' + nid(), text: '' }))]; return { ...base, options: o, matches: q.matches ?? [], pairs: q.pairs ?? {}, correct: [] } }
  if (t === 'poll') return { ...base, correct: [], score: q.score || 1 }
  if (t === 'short' || t === 'verse') return { ...base, correct: [], accepted: q.accepted ?? [], verse: t === 'verse' ? (q.verse ?? { sourceId: 'src-demo', book: '', chapter: 1, verse: '', prompt: '' }) : undefined }
  if (t === 'audio') return { ...base, correct: q.correct.slice(0, 1), audio: q.audio ?? { label: '', seconds: 10 } }
  return { ...base, correct: t === 'single' ? q.correct.slice(0, 1) : q.correct }
}

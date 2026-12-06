import { QualityCard } from './live'
import { useCritical } from '../critical'
import * as QT from '../engine/qtypes'
import { TypeEditor, QPreview, retype } from './qtypes'
import { StructuredImport, ExportQuestions, QuestionHistory } from './qio'
/* المسابقة اليومية — management side: dashboard, calendar, wizard, question bank, import, results, settings */
import { useMemo, useRef, useState } from 'react'
import { History, Radio, Plus, Upload, BookOpen, CalendarDays, Settings, Trophy, CircleCheck, CircleAlert, ArrowUp, ArrowDown, Trash2, Pencil, Copy, Archive, RotateCcw, Eye, Download, Clock, Users, FileText, ListChecks, Send, Ban, Wand2 } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile, HBars, SearchBox, Stepper } from '../ui'
import { AsyncButton, ProgressBar, SectionLoader, useWarm, wait } from '../loading'
import * as R from '../engine/rules'
import * as C from '../engine/comp'
import { hasPerm, compFamilies, canTouchComp } from '../store-comp'
import type { Competition, Question, CompConfig, State } from '../types'

const todayOf = (s: State) => C.dateOf(C.simNow(s))
const addDay = (d: string, k: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10) }
const dow = (d: string) => new Date(d + 'T12:00:00Z').getUTCDay()
function useScopedComps() {
  const { s } = useStore()
  const fams = compFamilies(s)
  return s.competitions.filter((c) => fams === 'all' || !c.familyIds?.length && !c.classIds?.length || canTouchComp(s, c) || (c.familyIds ?? []).some((f) => fams.includes(f)))
}
function audienceLabel(s: State, c: Competition) {
  if (c.classIds?.length) return c.classIds.map((x) => s.classes.find((k) => k.id === x)?.short ?? '').join('، ')
  if (c.familyIds?.length) return c.familyIds.map((f) => R.familyName(s, f)).join('، ')
  return 'كل الكنيسة'
}
export function StatusChip({ c }: { c: Competition }) {
  const { s } = useStore(); const ls = C.liveStatus(c, C.simNow(s))
  return <Badge tone={C.STATUS_TONE[ls]}>{C.STATUS_AR[ls]}</Badge>
}

/* ---------- simulated clock (clearly labelled, for testing the schedule) ---------- */
export function SimClock({ compact }: { compact?: boolean }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const cfg = C.cfgOf(s)
  const real = C.zonedISO(new Date(), cfg.tz)
  const to = (hm: string) => C.minutesUntil(real, C.dateOf(real), hm)
  const shift = (h: string, m: number) => { const [a, b] = h.split(':').map(Number); const t = a * 60 + b + m; return `${String(Math.floor(((t % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((t % 60) + 60) % 60).padStart(2, '0')}` }
  const opts = [{ id: 'real', label: 'الساعة الحقيقية', off: 0 }, { id: 'before', label: `قبل الفتح (${R.hm(shift(cfg.open, -10))})`, off: to(shift(cfg.open, -10)) }, { id: 'during', label: `أثناء المسابقة (${R.hm(shift(cfg.open, 15))})`, off: to(shift(cfg.open, 15)) }, { id: 'after', label: `بعد القفل (${R.hm(shift(cfg.close, 5))})`, off: to(shift(cfg.close, 5)) }]
  const now = C.simNow(s)
  return (
    <div className={compact ? '' : 'card flat'} style={compact ? undefined : { padding: 12 }}>
      <div className="row between" style={{ gap: 8 }}><span className="small"><Clock size={14} style={{ verticalAlign: -2 }} /> <b>ساعة تجريبية</b> — {R.fmtDate(now, true)} {R.hm(C.hmOf(now))} ({cfg.tz === 'Africa/Cairo' ? 'توقيت القاهرة' : cfg.tz})</span>{s.clockOffsetMin ? <Badge tone="warn">مش الساعة الحقيقية</Badge> : null}</div>
      <div className="chips" style={{ marginTop: 8, flexWrap: 'wrap' }} role="group" aria-label="الساعة التجريبية">{opts.map((o) => <button key={o.id} className="chip" aria-pressed={o.id === 'real' ? !s.clockOffsetMin : s.clockOffsetMin === o.off} onClick={() => { const r = st.setClock(o.off); ui.toast(r.msg, 'info', { sound: false }) }}>{o.label}</button>)}</div>
      {!compact && <p className="tiny mute" style={{ margin: '6px 0 0' }}>للعرض بس: الفتح والقفل التلقائي في النموذج محسوبين من ساعة المتصفح. في الإنتاج هيبقوا مهام مجدولة على السيرفر.</p>}
    </div>
  )
}

/* ===== إدارة المسابقات ===== */
export function CompHome() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const ready = useWarm()
  const cfg = C.cfgOf(s); const now = C.simNow(s); const today = todayOf(s)
  const mine = useScopedComps()
  const [tab, setTab] = useState<C.LiveStatus | 'all'>('all')
  const todays = mine.filter((c) => c.date === today && !['cancelled', 'archived', 'draft'].includes(c.status))
  const next14 = Array.from({ length: 14 }, (_, i) => addDay(today, i + 1)).filter((d) => cfg.days.includes(dow(d)))
  const missing = next14.filter((d) => !mine.some((c) => c.date === d && ['scheduled', 'review'].includes(c.status)))
  const review = mine.filter((c) => c.status === 'review')
  const bankIssues = s.questions.filter((q) => q.bank && !q.archived && C.questionIssues(q).length).length
  const week = mine.filter((c) => c.date > addDay(today, -7) && c.date <= today)
  const weekAtt = s.attempts.filter((a) => a.submittedAt && week.some((c) => c.id === a.compId))
  const tokens = weekAtt.reduce((a, x) => a + (x.reward ?? 0), 0)
  const list = mine.filter((c) => tab === 'all' || C.liveStatus(c, now) === tab).sort((a, b) => b.date.localeCompare(a.date))
  const count = (k: C.LiveStatus) => mine.filter((c) => C.liveStatus(c, now) === k).length
  const fam = compFamilies(s)
  const quick = [
    { t: 'مسابقة جديدة', i: <Plus size={15} />, go: () => nav.go('c-edit', 'new:' + (missing[0] ?? today)) },
    hasPerm(s, 'comp.import') && { t: 'رفع ملف أسئلة', i: <Upload size={15} />, go: () => nav.go('c-import') },
    { t: 'بنك الأسئلة', i: <BookOpen size={15} />, go: () => nav.go('c-bank') },
    { t: 'أنواع الأسئلة والإحصائيات', i: <BookOpen size={15} />, go: () => nav.go('c-qtypes') },
    { t: 'تحليلات التعلّم', i: <BookOpen size={15} />, go: () => nav.go('c-analytics') },
    { t: 'جدول المسابقات', i: <CalendarDays size={15} />, go: () => nav.go('c-cal') },
    { t: 'إعدادات الأسر', i: <Settings size={15} />, go: () => nav.go('c-fam') },
    hasPerm(s, 'comp.settings') && { t: 'إعدادات المسابقات', i: <Settings size={15} />, go: () => nav.go('c-settings') },
  ].filter(Boolean) as { t: string; i: React.ReactElement; go: () => void }[]
  return (
    <>
      <TopBar title="مركز المسابقات" back sub={fam === 'all' ? 'كل الكنيسة' : fam.map((f) => R.familyName(s, f)).join('، ')} end={<button className="btn sm pri" aria-label="مسابقة جديدة" onClick={() => nav.go('c-edit', 'new:' + (missing[0] ?? today))}><Plus size={16} /> جديدة</button>} />
      <div className="scroll-area">
        <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label="إجراءات سريعة">{quick.map((q) => <button key={q.t} className="chip row" style={{ gap: 4 }} onClick={q.go}>{q.i} {q.t}</button>)}</div>
        <button className="card row lv-card" style={{ gap: 10, width: '100%', textAlign: 'start', marginTop: 10 }} onClick={() => nav.go('c-live')} aria-label="المسابقة المباشرة TOKEN Live"><Radio size={20} className="gold" /><span className="stack grow" style={{ gap: 2 }}><b className="small">المسابقة المباشرة — TOKEN Live</b><span className="tiny">{s.live.filter((x) => !['archived', 'cancelled', 'published'].includes(x.status)).length} مسابقة جاية أو شغالة — الكل على نفس السؤال في نفس اللحظة</span></span></button>
        <div style={{ marginTop: 10 }}><SimClock /></div>
        {!cfg.enabled && <Warn>المسابقات اليومية مقفولة من الإعدادات. المخدومين مش هيشوفوها.</Warn>}
        <Section title="مسابقة النهارده">
          {!ready ? <SectionLoader rows={1} kind="cards" /> : todays.length === 0 ? <Empty icon={<Trophy size={26} />} title="مفيش مسابقة مجدولة النهارده" action={<button className="btn sm pri" onClick={() => nav.go('c-edit', 'new:' + today)}>اعمل مسابقة النهارده</button>} />
            : todays.map((c) => { const ls = C.liveStatus(c, now); const att = s.attempts.filter((a) => a.compId === c.id); const left = C.minutesUntil(now, c.date, ls === 'scheduled' ? c.open : c.close)
              return <div key={c.id} className="card stack" style={{ gap: 6 }}>
                <div className="row between"><b>{c.title}</b><StatusChip c={c} /></div>
                <span className="tiny mute">{R.hm(c.open)}–{R.hm(c.close)} — {c.questions.length} أسئلة — {audienceLabel(s, c)}</span>
                {ls === 'scheduled' && <span className="small">هتفتح لوحدها بعد {left >= 60 ? `${Math.floor(left / 60)} ساعة و${left % 60} دقيقة` : `${left} دقيقة`}</span>}
                {ls === 'active' && <span className="small" style={{ color: 'var(--ok)' }}>شغالة: {att.filter((a) => a.submittedAt).length} سلّموا و{att.filter((a) => !a.submittedAt).length} بيحلّوا — بتقفل بعد {left} دقيقة</span>}
                <div className="row" style={{ gap: 6 }}><button className="btn sm sec" onClick={() => nav.go('c-results', c.id)}><ListChecks size={15} /> النتايج</button>{c.status !== 'scheduled' || ls === 'scheduled' ? <button className="btn sm sec" onClick={() => nav.go('c-edit', c.id)}><Eye size={15} /> فتح</button> : null}</div>
              </div> })}
        </Section>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, marginTop: 10 }}>
          <div className="card flat center"><b className="num">{weekAtt.length}</b><div className="tiny mute">مشاركة الأسبوع</div></div>
          <div className="card flat center"><b className="num">{R.n(tokens)}</b><div className="tiny mute">توكن اتمنحت</div></div>
          <div className="card flat center"><b className="num">{bankIssues}</b><div className="tiny mute">سؤال محتاج مراجعة</div></div>
        </div>
        {review.length > 0 && <Section title={`مستنية مراجعة (${review.length})`}>
          <div className="list">{review.map((c) => <Row key={c.id} icon={<IconTile tone="warn"><Send size={16} /></IconTile>} title={c.title} sub={`${R.fmtDate(c.date)} — ${s.staff.find((x) => x.id === c.by)?.name ?? ''}`} end={hasPerm(s, 'comp.approve') ? <button className="btn sm pri" onClick={() => { const r = st.approveCompetition(c.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>اعتماد</button> : <Badge tone="warn">مستنية</Badge>} onClick={() => nav.go('c-edit', c.id)} />)}</div>
        </Section>}
        <Section title={`أيام ناقصة في الأسبوعين الجايين (${missing.length})`} action={missing.length ? <button className="link" onClick={() => ui.sheet({ title: 'تجهيز الأيام الناقصة', body: <FillDays dates={missing} /> })}>جهّز مسودات</button> : undefined}>
          {missing.length === 0 ? <p className="small mute" style={{ margin: 0 }}>كل الأيام متجهزة.</p> : <div className="chips" style={{ flexWrap: 'wrap' }}>{missing.map((d) => <button key={d} className="chip" onClick={() => nav.go('c-edit', 'new:' + d)}>{R.fmtDate(d, true)}</button>)}</div>}
        </Section>
        <Section title="كل المسابقات">
          <Chips label="الحالة" value={tab} onChange={setTab} items={[{ id: 'all', label: 'الكل', count: mine.length }, ...(['draft', 'review', 'scheduled', 'active', 'closed', 'published', 'cancelled', 'archived'] as C.LiveStatus[]).map((k) => ({ id: k, label: C.STATUS_AR[k], count: count(k) }))]} />
          {list.length === 0 ? <Empty title="مفيش مسابقات هنا" /> : <div className="list" style={{ marginTop: 8 }}>{list.slice(0, 40).map((c) => <Row key={c.id} icon={<IconTile><Trophy size={16} /></IconTile>} title={<span className="small">{c.title} <StatusChip c={c} /></span>} sub={`${R.fmtDate(c.date, true)} ${R.hm(c.open)} — ${c.questions.length} أسئلة — ${audienceLabel(s, c)}`} onClick={() => nav.go(['closed', 'published', 'active'].includes(C.liveStatus(c, now)) ? 'c-results' : 'c-edit', c.id)} />)}</div>}
        </Section>
      </div>
    </>
  )
}
function FillDays({ dates }: { dates: string[] }) {
  const st = useStore(); const ui = useUI(); const { s } = st
  const [pick, setPick] = useState<Set<string>>(new Set(dates.slice(0, 7))); const [n, setN] = useState(C.cfgOf(s).questions > 5 ? 5 : C.cfgOf(s).questions)
  const valid = s.questions.filter((q) => q.bank && !q.archived && !C.questionIssues(q).length).length
  const fams = compFamilies(s)
  return <div className="stack">
    <p className="small" style={{ margin: 0 }}>هيتعمل مسودة لكل يوم بأسئلة مختلفة من بنك الأسئلة ({valid} سؤال صالح). المسودات مش بتتنشر لوحدها: بتراجعها وتجدولها.</p>
    <div className="chips" style={{ flexWrap: 'wrap' }}>{dates.map((d) => <button key={d} className="chip" aria-pressed={pick.has(d)} onClick={() => { const x = new Set(pick); if (x.has(d)) x.delete(d); else x.add(d); setPick(x) }}>{R.fmtDate(d, true)}</button>)}</div>
    <Stepper label="أسئلة لكل مسابقة" value={n} onChange={setN} min={1} max={Math.min(20, valid)} />
    <div className="card flat small">المعاينة: {pick.size} مسودة × {n} أسئلة{fams !== 'all' ? ` — لـ ${fams.map((f) => R.familyName(s, f)).join('، ')}` : ''}</div>
    <AsyncButton disabled={!pick.size} busy="بنجهّز المسودات" onRun={() => st.fillDays([...pick].sort(), n, fams === 'all' ? undefined : fams)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() }}><Wand2 size={17} /> جهّز {pick.size} مسودة</AsyncButton>
  </div>
}

/* ===== جدول المسابقات ===== */
export function CompCalendar() {
  const { s } = useStore(); const nav = useNav()
  const [view, setView] = useState<'day' | 'week' | 'month'>('week')
  const [anchor, setAnchor] = useState(todayOf(s))
  const cfg = C.cfgOf(s); const now = C.simNow(s)
  const mine = useScopedComps().filter((c) => c.status !== 'archived')
  const days = view === 'day' ? [anchor] : view === 'week' ? Array.from({ length: 7 }, (_, i) => addDay(anchor, i - ((dow(anchor) + 1) % 7))) : (() => { const first = anchor.slice(0, 8) + '01'; const n = new Date(Date.UTC(+anchor.slice(0, 4), +anchor.slice(5, 7), 0)).getUTCDate(); return Array.from({ length: n }, (_, i) => addDay(first, i)) })()
  const step = view === 'day' ? 1 : view === 'week' ? 7 : 30
  return (
    <>
      <TopBar title="جدول المسابقات" back sub={`${R.hm(cfg.open)}–${R.hm(cfg.close)} — ${cfg.days.length === 7 ? 'كل يوم' : cfg.days.length + ' أيام في الأسبوع'}`} />
      <div className="scroll-area">
        <Seg label="العرض" value={view} onChange={setView} items={[{ id: 'day', label: 'يوم' }, { id: 'week', label: 'أسبوع' }, { id: 'month', label: 'شهر' }]} />
        <div className="row between" style={{ marginTop: 8 }}><button className="btn sm sec" onClick={() => setAnchor(addDay(anchor, -step))}>السابق</button><b className="small">{R.fmtDate(days[0])} — {R.fmtDate(days[days.length - 1])}</b><button className="btn sm sec" onClick={() => setAnchor(addDay(anchor, step))}>اللي بعده</button></div>
        <div className="list" style={{ marginTop: 10 }}>{days.map((d) => { const cs = mine.filter((c) => c.date === d); const active = cfg.days.includes(dow(d))
          return <div key={d} className="li" style={{ alignItems: 'flex-start' }}>
            <div style={{ minWidth: 74 }}><b className="small">{R.fmtDate(d, true)}</b>{d === todayOf(s) && <div><Badge tone="pri">النهارده</Badge></div>}</div>
            <div className="grow stack" style={{ gap: 4 }}>
              {cs.length ? cs.map((c) => <button key={c.id} className="row link" style={{ gap: 6, justifyContent: 'flex-start' }} onClick={() => nav.go(['closed', 'published', 'active'].includes(C.liveStatus(c, now)) ? 'c-results' : 'c-edit', c.id)}><span className="small">{c.title}</span> <StatusChip c={c} /></button>)
                : active ? <button className="row link tiny errc" style={{ gap: 4, justifyContent: 'flex-start' }} onClick={() => nav.go('c-edit', 'new:' + d)}><CircleAlert size={13} /> يوم ناقص — اعمل مسابقة</button> : <span className="tiny mute">مفيش مسابقات في اليوم ده (حسب الإعدادات)</span>}
            </div>
          </div> })}</div>
      </div>
    </>
  )
}

/* ===== question form (bank and wizard) ===== */
const blankQ = (): Question => ({ id: 'new', text: '', type: 'single', options: [{ id: 'o' + Math.random().toString(36).slice(2, 7), text: '' }, { id: 'o' + Math.random().toString(36).slice(2, 7), text: '' }, { id: 'o' + Math.random().toString(36).slice(2, 7), text: '' }], correct: [], score: 1, version: 1, category: 'الكتاب المقدس' })
export function QuestionForm({ q0, onSave, saveLabel = 'احفظ السؤال', withReason }: { q0?: Question; onSave: (q: Question, reason?: string) => { ok: boolean; msg: string } | void; saveLabel?: string; withReason?: boolean }) {
  const [q, setQ] = useState<Question>(() => structuredClone(q0 ?? blankQ()))
  const [why, setWhy] = useState('')
  const issues = C.questionIssues(q).filter((m) => m !== QT.REVIEW_MSG) // D62: unreviewed verse = draft
  const { s: s0 } = useStore(); const draft = QT.verseDraftReasons(q, QT.sourcesOf(s0.config))
  const setType = (t: Question['type']) => setQ(retype(q, t))
  const [pv, setPv] = useState(false)
  const choice = ['single', 'multi', 'tf', 'audio', 'poll'].includes(q.type)
  const toggle = (id: string) => setQ({ ...q, correct: q.type === 'multi' ? (q.correct.includes(id) ? q.correct.filter((x) => x !== id) : [...q.correct, id]) : [id] })
  return (
    <div className="stack">
      <Field label="نص السؤال" id="qf-t"><textarea id="qf-t" className="input" rows={2} value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} /></Field>
      <label className="field"><span className="label">نوع السؤال</span><select id="qf-type" className="input" value={q.type} onChange={(e) => setType(e.target.value as Question['type'])}>{(Object.keys(QT.QTYPE_AR) as Question['type'][]).map((k) => <option key={k} value={k}>{QT.QTYPE_AR[k]}</option>)}</select></label>
      <TypeEditor q={q} setQ={setQ} />
      {choice && <div className="stack" style={{ gap: 6 }} role="group" aria-label="الاختيارات والإجابة النموذجية">
        <span className="small"><b>الاختيارات</b>{q.type === 'poll' ? ' — استطلاع من غير إجابة صح ومش بيتحسب' : ' — اختار الإجابة النموذجية' + (q.type === 'multi' ? ' (واحدة أو أكتر)' : '')}</span>
        {q.options.map((o, i) => <div key={o.id} className="row" style={{ gap: 6 }}>
          {q.type !== 'poll' && <input type={q.type === 'multi' ? 'checkbox' : 'radio'} name={'qc' + q.id} aria-label={'إجابة صحيحة: ' + (o.text || 'اختيار ' + (i + 1))} checked={q.correct.includes(o.id)} onChange={() => toggle(o.id)} />}
          <input className="input grow" aria-label={'اختيار ' + (i + 1)} value={o.text} disabled={q.type === 'tf'} onChange={(e) => setQ({ ...q, options: q.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} />
          {q.type !== 'tf' && q.options.length > 2 && <button className="btn sm ghost" aria-label={'شيل اختيار ' + (i + 1)} onClick={() => setQ({ ...q, options: q.options.filter((x) => x.id !== o.id), correct: q.correct.filter((x) => x !== o.id) })}><Trash2 size={15} /></button>}
        </div>)}
        {q.type !== 'tf' && q.options.length < 6 && <button className="link tiny" style={{ justifySelf: 'start' }} onClick={() => setQ({ ...q, options: [...q.options, { id: 'o' + Math.random().toString(36).slice(2, 7), text: '' }] })}>+ اختيار</button>}
      </div>}
      <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
        <Field label="الدرجة" id="qf-s"><input id="qf-s" className="input num" type="number" min={0.5} step={0.5} value={q.score} onChange={(e) => setQ({ ...q, score: Number(e.target.value) })} /></Field>
        <Field label="المرجع" id="qf-r"><input id="qf-r" className="input" value={q.ref ?? ''} onChange={(e) => setQ({ ...q, ref: e.target.value })} placeholder="مثلًا: يوحنا 1:1" /></Field>
      </div>
      <Field label="الشرح (بيظهر بعد القفل)" id="qf-e"><input id="qf-e" className="input" value={q.explanation ?? ''} onChange={(e) => setQ({ ...q, explanation: e.target.value })} /></Field>
      {issues.length > 0 ? <Warn tone="err"><CircleAlert size={14} style={{ verticalAlign: -2 }} /> {issues.join(' — ')}</Warn> : <Warn tone="ok"><CircleCheck size={14} style={{ verticalAlign: -2 }} /> السؤال كامل وليه إجابة نموذجية</Warn>}
      <button className="btn sm sec" onClick={() => setPv(!pv)}>{pv ? 'اقفل المعاينة' : 'معاينة المشارك'}</button>
      {pv && <QPreview q={q} />}
      {draft.length > 0 && <Warn tone="info">هيتحفظ <b>مسودة</b>: {draft.join('، ')}. مينفعش يتستخدم في مسابقة لحد ما يتراجع والمصدر يتعتمد.</Warn>}
      {withReason && q0 && <Field label="سبب التعديل (بيتسجل في تاريخ السؤال)" id="qf-why"><input id="qf-why" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>}
      <AsyncButton disabled={issues.length > 0} delay={250} busy="بنحفظ" onRun={() => onSave(q, why) ?? { ok: true, msg: '' }}>{saveLabel}</AsyncButton>
    </div>
  )
}

/* ===== معالج المسابقة ===== */
const STEPS = ['البيانات', 'الجمهور', 'الأسئلة', 'الإجابات النموذجية', 'الميعاد والمكافأة', 'المراجعة والنشر']
export function CompEditor({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const cfg = C.cfgOf(s)
  const src = param && !param.startsWith('new') ? s.competitions.find((c) => c.id === param) : undefined
  const fams = compFamilies(s)
  const [c, setC] = useState<Competition>(() => src ? structuredClone(src) : { id: 'new', title: '', desc: '', subject: 'الكتاب المقدس', questions: [], date: param?.split(':')[1] ?? todayOf(s), open: cfg.open, close: cfg.close, attempts: cfg.attempts, status: 'draft', owner: s.userId, by: s.userId, at: '', version: 1, log: [], familyIds: fams === 'all' ? undefined : fams, cover: 'gen:event:conference:' + Date.now().toString(36) })
  const [step, setStep] = useState(0)
  const [c0] = useState(() => JSON.stringify(c))
  useCritical('comp-draft-' + (param ?? 'new'), JSON.stringify(c) !== c0 ? 'عندك مسودة مسابقة مش محفوظة' : null)
  const locked = !!src && s.attempts.some((a) => a.compId === src.id)
  const v = C.validateQuestions(c.questions); const issues = C.compIssues(c, cfg)
  if (param && !param.startsWith('new') && !src) return <><TopBar title="المسابقة" back /><div className="scroll-area"><Empty title="المسابقة دي مش موجودة" /></div></>
  if (src && !canTouchComp(s, src) && fams !== 'all') return <><TopBar title={src.title} back /><div className="scroll-area"><Warn>المسابقة دي على مستوى أوسع من نطاقك. تقدر تشوف نتايج فصلك بس.</Warn><button className="btn sec block" style={{ marginTop: 10 }} onClick={() => nav.go('c-results', src.id)}>النتايج</button></div></>
  const upd = (p: Partial<Competition>) => setC({ ...c, ...p })
  const save = (intent: 'draft' | 'schedule') => { const r = st.saveCompetition(c, intent); if (r.ok && r.data && c.id === 'new') setC({ ...c, id: r.data }); return r }
  const myClasses = R.scopeOf(s, s.userId).classes
  const classChoices = s.classes.filter((k) => !k.archived && (fams === 'all' || fams.includes(k.familyId)))
  const score = c.questions.reduce((a, q) => a + (q.score || 0), 0)
  const prev = (pct: number) => C.rewardFor({ ...s, ledger: [] }, '_', pct, cfg, `${c.date}T${c.open}:00`, '0000', s.config.annualCap).amount
  return (
    <>
      <TopBar title={src ? c.title || 'مسابقة' : 'مسابقة جديدة'} back sub={<span>{src ? <StatusChip c={src} /> : 'مسودة'} — خطوة {step + 1} من 6: {STEPS[step]}</span>} />
      <div className="scroll-area">
        {locked && <Warn tone="info">فيه مخدومين شاركوا. الأسئلة مقفولة، وأي تصحيح بيبقى من «إعادة التصحيح» في النتايج.</Warn>}
        <div className="chips" role="tablist" aria-label="خطوات المعالج" style={{ flexWrap: 'wrap' }}>{STEPS.map((t, i) => <button key={t} role="tab" aria-selected={step === i} className="chip" onClick={() => setStep(i)}>{i + 1}. {t}{i === 3 && v.total > v.complete ? ' ⚠' : ''}</button>)}</div>
        {step === 0 && <Section title="بيانات المسابقة">
          <div className="stack">
            <Field label="العنوان" id="ce-t"><input id="ce-t" className="input" value={c.title} disabled={locked} onChange={(e) => upd({ title: e.target.value })} placeholder="مثلًا: معجزات المسيح" /></Field>
            <Field label="الوصف" id="ce-d"><input id="ce-d" className="input" value={c.desc ?? ''} disabled={locked} onChange={(e) => upd({ desc: e.target.value })} /></Field>
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
              <Field label="الموضوع" id="ce-s"><input id="ce-s" className="input" value={c.subject ?? ''} disabled={locked} onChange={(e) => upd({ subject: e.target.value })} /></Field>
              <Field label="السفر" id="ce-b"><input id="ce-b" className="input" value={c.book ?? ''} disabled={locked} onChange={(e) => upd({ book: e.target.value })} placeholder="يوحنا" /></Field>
              <Field label="الإصحاح" id="ce-c"><input id="ce-c" className="input" value={c.chapter ?? ''} disabled={locked} onChange={(e) => upd({ chapter: e.target.value })} placeholder="2" /></Field>
            </div>
            <p className="tiny mute" style={{ margin: 0 }}>الغلاف بيتعمل تلقائي، وتقدر تغيّره من إدارة الصور.</p>
          </div>
        </Section>}
        {step === 1 && <Section title="مين يشارك؟">
          <div className="stack">
            {fams === 'all' && <label className="row small card flat" style={{ gap: 8, padding: 10 }}><input type="radio" name="aud" checked={!c.familyIds?.length && !c.classIds?.length} disabled={locked} onChange={() => upd({ familyIds: undefined, classIds: undefined })} /> كل الكنيسة</label>}
            <span className="small"><b>أسر</b></span>
            <div className="chips" style={{ flexWrap: 'wrap' }}>{s.org.families.filter((f) => !f.archived && (fams === 'all' || fams.includes(f.id))).map((f) => <button key={f.id} className="chip" disabled={locked} aria-pressed={!!c.familyIds?.includes(f.id) && !c.classIds?.length} onClick={() => { const cur = c.familyIds ?? []; const next = cur.includes(f.id) ? cur.filter((x) => x !== f.id) : [...cur, f.id]; upd({ familyIds: next.length ? next : fams === 'all' ? undefined : [f.id], classIds: undefined }) }}>{f.name}</button>)}</div>
            <span className="small"><b>أو فصول بعينها</b></span>
            <div className="chips" style={{ flexWrap: 'wrap' }}>{classChoices.map((k) => <button key={k.id} className="chip" disabled={locked} aria-pressed={!!c.classIds?.includes(k.id)} onClick={() => { const cur = c.classIds ?? []; const next = cur.includes(k.id) ? cur.filter((x) => x !== k.id) : [...cur, k.id]; upd({ classIds: next.length ? next : undefined }) }}>{k.short}{myClasses.includes(k.id) ? ' ★' : ''}</button>)}</div>
            <div className="card flat small"><Users size={14} style={{ verticalAlign: -2 }} /> هيشارك {s.members.filter((m) => C.eligible(s, c, m.id)).length} مخدوم — {audienceLabel(s, c)}</div>
          </div>
        </Section>}
        {step === 2 && <Section title={`الأسئلة (${c.questions.length})`} action={!locked ? <span className="row" style={{ gap: 10 }}><button className="link" onClick={() => ui.sheet({ title: 'من بنك الأسئلة', body: <BankPicker exclude={c.questions.map((q) => q.id)} onPick={(qs) => { upd({ questions: [...c.questions, ...qs] }); ui.closeSheet() }} /> })}>من البنك</button><button className="link" onClick={() => ui.sheet({ title: 'سؤال جديد', body: <QuestionForm onSave={(q) => { upd({ questions: [...c.questions, { ...q, id: 'cq' + Math.random().toString(36).slice(2, 8) }] }); ui.closeSheet(); return { ok: true, msg: '' } }} saveLabel="ضيف للمسابقة" /> })}>سؤال جديد</button></span> : undefined}>
          {c.questions.length === 0 ? <Empty icon={<FileText size={26} />} title="لسه مفيش أسئلة" text="ضيف من بنك الأسئلة أو اكتب سؤال جديد أو ارفع ملف." action={hasPerm(s, 'comp.import') ? <button className="btn sm sec" onClick={() => nav.go('c-import')}><Upload size={15} /> رفع ملف أسئلة</button> : undefined} />
            : <div className="list">{c.questions.map((q, i) => { const bad = C.questionIssues(q)
              return <div key={q.id + i} className="li" style={{ gap: 6 }}>
                <span className="num small mute" style={{ minWidth: 18 }}>{i + 1}</span>
                <div className="grow"><div className="small">{q.text || '—'}</div><div className="tiny" style={{ color: bad.length ? 'var(--err)' : 'var(--ok)' }}>{bad.length ? bad.join('، ') : `${q.options.length} اختيارات — ${q.score} درجة`}</div></div>
                {!locked && <><button className="btn sm ghost" aria-label={'لفوق ' + (i + 1)} disabled={i === 0} onClick={() => { const a = [...c.questions];[a[i - 1], a[i]] = [a[i], a[i - 1]]; upd({ questions: a }) }}><ArrowUp size={15} /></button>
                  <button className="btn sm ghost" aria-label={'لتحت ' + (i + 1)} disabled={i === c.questions.length - 1} onClick={() => { const a = [...c.questions];[a[i + 1], a[i]] = [a[i], a[i + 1]]; upd({ questions: a }) }}><ArrowDown size={15} /></button>
                  <button className="btn sm ghost" aria-label={'تعديل السؤال ' + (i + 1)} onClick={() => ui.sheet({ title: 'تعديل السؤال ' + (i + 1), body: <QuestionForm q0={q} onSave={(nq) => { upd({ questions: c.questions.map((x, j) => (j === i ? { ...nq, version: x.version } : x)) }); ui.closeSheet(); return { ok: true, msg: '' } }} saveLabel="حدّث السؤال" /> })}><Pencil size={15} /></button>
                  <button className="btn sm ghost" aria-label={'شيل السؤال ' + (i + 1)} onClick={() => upd({ questions: c.questions.filter((_, j) => j !== i) })}><Trash2 size={15} /></button></>}
              </div> })}</div>}
        </Section>}
        {step === 3 && <Section title="الإجابات النموذجية">
          <ValidationSummary v={v} />
          <div className="list" style={{ marginTop: 8 }}>{c.questions.map((q, i) => <div key={q.id + i} className="li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <span className="small"><b>{i + 1}.</b> {q.text}</span>
            <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label={'الإجابة النموذجية للسؤال ' + (i + 1)}>{q.options.map((o) => <button key={o.id} className="chip" disabled={locked} aria-pressed={q.correct.includes(o.id)} onClick={() => upd({ questions: c.questions.map((x, j) => j !== i ? x : { ...x, correct: x.type === 'multi' ? (x.correct.includes(o.id) ? x.correct.filter((y) => y !== o.id) : [...x.correct, o.id]) : [o.id] }) })}>{q.correct.includes(o.id) ? '✓ ' : ''}{o.text}</button>)}</div>
            <div className="row" style={{ gap: 8 }}><span className="tiny mute">الدرجة</span><input className="input num" style={{ maxWidth: 80, minHeight: 34 }} type="number" min={0.5} step={0.5} aria-label={'درجة السؤال ' + (i + 1)} disabled={locked} value={q.score} onChange={(e) => upd({ questions: c.questions.map((x, j) => (j === i ? { ...x, score: Number(e.target.value) } : x)) })} />{C.questionIssues(q).length > 0 && <span className="tiny errc">{C.questionIssues(q)[0]}</span>}</div>
          </div>)}</div>
        </Section>}
        {step === 4 && <Section title="الميعاد والمكافأة">
          <div className="stack">
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
              <Field label="اليوم" id="ce-dt"><input id="ce-dt" type="date" className="input" value={c.date} min={todayOf(s)} disabled={locked} onChange={(e) => upd({ date: e.target.value })} /></Field>
              <Field label="بتفتح" id="ce-o"><input id="ce-o" type="time" className="input" value={c.open} disabled={locked} onChange={(e) => upd({ open: e.target.value })} /></Field>
              <Field label="بتقفل" id="ce-x"><input id="ce-x" type="time" className="input" value={c.close} disabled={locked} onChange={(e) => upd({ close: e.target.value })} /></Field>
            </div>
            {(c.open !== cfg.open || c.close !== cfg.close) ? <span className="tiny" style={{ color: 'var(--warn)' }}>ميعاد خاص بالمسابقة دي (الافتراضي {R.hm(cfg.open)}–{R.hm(cfg.close)}) <button className="link tiny" onClick={() => upd({ open: cfg.open, close: cfg.close })}>رجّع الافتراضي</button></span> : <span className="tiny mute">موروث من الإعدادات العامة</span>}
            <Stepper label="عدد المحاولات" value={c.attempts} onChange={(x) => upd({ attempts: x })} min={1} max={5} />
            <div className="card flat stack" style={{ gap: 4 }}>
              <b className="small">المكافأة (من إعدادات المسابقات)</b>
              <span className="tiny">{cfg.rewardMode === 'proportional' ? `نسبية لحد ${cfg.maxReward} توكن` : cfg.rewardMode === 'fixed' ? `ثابتة ${cfg.fixedReward} توكن عند النجاح (${cfg.passPct}%)` : `${cfg.completionReward} توكن للمشاركة`} — أقل نسبة للمكافأة {cfg.minPctForReward}% — سقف الأسبوع {cfg.weeklyCap}</span>
              <span className="tiny mute">معاينة: {score ? `${Math.round(score * 0.8 * 10) / 10}/${score}` : '8/10'} (80%) ← {prev(80)} توكن، 50% ← {prev(50)} توكن، 30% ← {prev(30)} توكن</span>
            </div>
          </div>
        </Section>}
        {step === 5 && <Section title="المراجعة والنشر">
          <ValidationSummary v={v} />
          <QualityCard questions={c.questions} />
          {issues.length > 0 ? <Warn tone="err">{issues.map((x) => <div key={x}>• {x}</div>)}</Warn> : <Warn tone="ok">كل حاجة كاملة. تقدر تجدولها.</Warn>}
          <div className="card flat small stack" style={{ gap: 4, marginTop: 8 }}>
            <span><b>{c.title || '—'}</b> — {R.fmtDate(c.date, true)} {R.hm(c.open)}–{R.hm(c.close)}</span>
            <span>{c.questions.length} أسئلة — {score} درجة — {c.attempts} محاولة — {audienceLabel(s, c)}</span>
            <span className="tiny mute">{hasPerm(s, 'comp.publish') && !cfg.approval ? 'الجدولة هتنشرها لوحدها في ميعادها.' : 'هتتبعت للمراجعة قبل الجدولة (مش عندك صلاحية النشر أو المراجعة مفعّلة).'}</span>
          </div>
          <button className="btn sec block" style={{ marginTop: 8 }} disabled={!c.questions.length} onClick={() => ui.sheet({ title: 'معاينة زي ما المخدوم هيشوفها', body: <MemberPreview c={c} /> })}><Eye size={16} /> معاينة تجربة المخدوم</button>
          {src?.log.length ? <Section title="السجل"><div className="list">{src.log.slice(0, 8).map((l, i) => <Row key={i} title={<span className="small">{l.what}</span>} sub={`${R.fmtDateTime(l.at)} — ${s.staff.find((x) => x.id === l.by)?.name ?? ''}`} />)}</div></Section> : null}
        </Section>}
        <div className="row" style={{ gap: 8, marginTop: 14 }}>
          {step > 0 && <button className="btn sec" onClick={() => setStep(step - 1)}>السابق</button>}
          {step < 5 && <button className="btn sec grow" onClick={() => setStep(step + 1)}>التالي</button>}
        </div>
        {!locked && <div className="stack" style={{ gap: 8, marginTop: 10 }}>
          <AsyncButton className="btn sec block" busy="بنحفظ" onRun={() => save('draft')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false })}>احفظ مسودة</AsyncButton>
          <AsyncButton className="btn pri block" disabled={issues.length > 0} busy="بنجدول" onRun={() => save('schedule')} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) nav.go('c-home') }}><CalendarDays size={17} /> {hasPerm(s, 'comp.publish') && !cfg.approval ? 'جدولة ونشر' : 'ابعت للمراجعة'}</AsyncButton>
          {issues.length > 0 && <span className="tiny errc center">النشر مقفول لحد ما الأسئلة تكمل.</span>}
        </div>}
        {src && <CompActionsRow c={src} />}
      </div>
    </>
  )
}
function CompActionsRow({ c }: { c: Competition }) {
  const st = useStore(); const ui = useUI(); const nav = useNav(); const { s } = st
  const ls = C.liveStatus(c, C.simNow(s)); const has = s.attempts.some((a) => a.compId === c.id)
  const run = (r: { ok: boolean; msg: string }, go?: string) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok && go) nav.go(go) }
  return <Section title="إجراءات">
    <div className="chips" style={{ flexWrap: 'wrap' }}>
      <button className="chip row" style={{ gap: 4 }} onClick={() => run(st.duplicateCompetition(c.id, addDay(todayOf(s), 1)), 'c-home')}><Copy size={13} /> نسخة لبكرة</button>
      {['scheduled', 'review'].includes(c.status) && ls !== 'closed' && <button className="chip row" style={{ gap: 4 }} onClick={() => ui.confirm({ title: 'تلغي المسابقة؟', body: 'هتختفي من عند المخدومين. الإلغاء بيتسجل.', ok: 'إلغاء المسابقة', danger: true, onOk: () => run(st.setCompStatus(c.id, 'cancelled', 'إلغاء يدوي')) })}><Ban size={13} /> إلغاء</button>}
      {c.status === 'review' || (c.status === 'scheduled' && ls === 'scheduled' && !has) ? <button className="chip row" style={{ gap: 4 }} onClick={() => run(st.setCompStatus(c.id, 'draft'))}><RotateCcw size={13} /> رجّعها مسودة</button> : null}
      {c.status !== 'archived' && c.status !== 'draft' && <button className="chip row" style={{ gap: 4 }} onClick={() => run(st.setCompStatus(c.id, 'archived'))}><Archive size={13} /> أرشفة</button>}
      {c.status === 'draft' && !has && <button className="chip row" style={{ gap: 4 }} onClick={() => ui.confirm({ title: 'تمسح المسودة؟', body: 'المسح نهائي ومفيش مشاركات فيها.', ok: 'امسح', danger: true, onOk: () => run(st.deleteCompetition(c.id), 'c-home') })}><Trash2 size={13} /> مسح المسودة</button>}
      {has && <button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('c-results', c.id)}><ListChecks size={13} /> النتايج</button>}
    </div>
  </Section>
}
function ValidationSummary({ v }: { v: ReturnType<typeof C.validateQuestions> }) {
  return <div className="card flat row" style={{ gap: 10 }} aria-label="ملخص التحقق">
    <IconTile tone={v.ok ? 'ok' : 'err'}>{v.ok ? <CircleCheck size={18} /> : <CircleAlert size={18} />}</IconTile>
    <div className="small"><b>{v.total} سؤال</b> — {v.complete} كاملين{v.missingAnswer ? ` — ${v.missingAnswer} من غير إجابة نموذجية` : ''}{v.total - v.complete - v.missingAnswer > 0 ? ` — ${v.total - v.complete - v.missingAnswer} فيهم مشكلة تانية` : ''}</div>
  </div>
}
function MemberPreview({ c }: { c: Competition }) {
  const [i, setI] = useState(0); const q = c.questions[i]
  return <div className="stack">
    <ProgressBar value={((i + 1) / c.questions.length) * 100} label={`سؤال ${i + 1} من ${c.questions.length}`} />
    <b>{q.text}</b>
    <div className="stack" style={{ gap: 6 }}>{q.options.map((o) => <div key={o.id} className="card flat small">{o.text}</div>)}</div>
    <span className="tiny mute">الإجابة النموذجية مش بتظهر للمخدوم وهو بيحل.</span>
    <div className="row" style={{ gap: 8 }}><button className="btn sec" disabled={i === 0} onClick={() => setI(i - 1)}>السابق</button><button className="btn sec grow" disabled={i === c.questions.length - 1} onClick={() => setI(i + 1)}>التالي</button></div>
  </div>
}
function BankPicker({ exclude, onPick }: { exclude: string[]; onPick: (qs: Question[]) => void }) {
  const { s } = useStore(); const [q, setQ] = useState(''); const [sel, setSel] = useState<Set<string>>(new Set())
  const list = s.questions.filter((x) => x.bank && !x.archived && !exclude.includes(x.id) && (x.text.includes(q.trim()) || (x.ref ?? '').includes(q.trim())))
  return <div className="stack">
    <SearchBox id="bp-q" value={q} onChange={setQ} placeholder="دوّر بالنص أو المرجع" />
    <div className="list" style={{ maxHeight: 340, overflow: 'auto' }}>{list.map((x) => { const bad = C.questionIssues(x).length > 0
      return <label key={x.id} className="li" style={{ gap: 8, opacity: bad ? 0.5 : 1 }}><input type="checkbox" disabled={bad} checked={sel.has(x.id)} onChange={() => { const n = new Set(sel); if (n.has(x.id)) n.delete(x.id); else n.add(x.id); setSel(n) }} /><span className="grow small">{x.text}<div className="tiny mute">{x.ref ?? ''}{bad ? ' — ناقص' : ''}</div></span></label> })}</div>
    <button className="btn pri" disabled={!sel.size} onClick={() => onPick(s.questions.filter((x) => sel.has(x.id)).map((x) => structuredClone(x)))}>ضيف {sel.size} سؤال</button>
  </div>
}

/* ===== بنك الأسئلة ===== */
export function QuestionBank() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const ready = useWarm()
  const [q, setQ] = useState(''); const [f, setF] = useState<'all' | 'single' | 'tf' | 'multi' | 'bad' | 'archived'>('all')
  const all = s.questions.filter((x) => x.bank)
  const list = all.filter((x) => (f === 'archived' ? x.archived : !x.archived) && (f === 'all' || f === 'archived' || (f === 'bad' ? C.questionIssues(x).length > 0 : x.type === f)) && (x.text.includes(q.trim()) || (x.ref ?? '').includes(q.trim()) || (x.category ?? '').includes(q.trim())))
  const open = (x?: Question) => ui.sheet({ title: x ? 'تعديل سؤال' : 'سؤال جديد', body: <QuestionForm q0={x} withReason onSave={(nq, why) => { const r = st.saveQuestion(x ? nq : { ...nq, id: 'new' }, why ?? ''); ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet(); return r }} /> })
  return (
    <>
      <TopBar title="بنك الأسئلة" back sub={`${all.filter((x) => !x.archived).length} سؤال`} end={<button className="btn sm pri" aria-label="سؤال جديد" onClick={() => open()}><Plus size={16} /> سؤال</button>} />
      <div className="scroll-area">
        <SearchBox id="qb-q" value={q} onChange={setQ} placeholder="دوّر بالنص أو المرجع أو التصنيف" />
        <div style={{ marginTop: 8 }}><Chips label="فلتر" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل' }, { id: 'single', label: 'اختيار واحد' }, { id: 'tf', label: 'صح وغلط' }, { id: 'multi', label: 'أكتر من إجابة' }, { id: 'bad', label: 'ناقص', count: all.filter((x) => !x.archived && C.questionIssues(x).length).length }, { id: 'archived', label: 'مؤرشف' }]} /></div>
        {hasPerm(s, 'comp.import') && <button className="btn sec block" style={{ marginTop: 8 }} onClick={() => nav.go('c-import')}><Upload size={16} /> رفع ملف أسئلة</button>}
        <button className="btn sec block" style={{ marginTop: 6 }} onClick={() => ui.sheet({ title: 'تصدير بنك الأسئلة', body: <ExportQuestions /> })}><Download size={16} /> تصدير الأسئلة (JSON/CSV)</button>
        {!ready ? <SectionLoader /> : list.length === 0 ? <Empty icon={<BookOpen size={26} />} title={q ? 'مفيش نتايج' : 'مفيش أسئلة هنا'} /> : <div className="list" style={{ marginTop: 10 }}>{list.map((x) => { const bad = C.questionIssues(x)
          return <div key={x.id} className="li" style={{ gap: 8 }}>
            {bad.length ? <CircleAlert size={18} className="errc" /> : <CircleCheck size={18} style={{ color: 'var(--ok)' }} />}
            <button className="grow" style={{ background: 'none', border: 0, textAlign: 'start', padding: 0 }} onClick={() => open(x)}><div className="small">{x.text}{QT.verseDraftReasons(x, QT.sourcesOf(s.config)).length > 0 && <> <Badge tone="warn">مسودة — {QT.verseDraftReasons(x, QT.sourcesOf(s.config)).join('، ')}</Badge></>}</div><div className="tiny mute">{QT.QTYPE_AR[x.type]} — {x.score} درجة — {x.ref ?? 'من غير مرجع'} — نسخة {x.version}{bad.length ? ' — ' + bad[0] : ''}</div>{(x.history?.length ?? 0) > 0 && <div className="tiny mute" aria-label={'تاريخ نسخ السؤال ' + x.text.slice(0, 20)}>نسخ سابقة: {x.history!.map((h) => `${h.version} (${h.at.slice(0, 10)})`).join('، ')}</div>}</button>
            <button className="btn sm ghost" aria-label={'تاريخ ' + x.text} onClick={() => ui.sheet({ title: 'تاريخ السؤال', body: <QuestionHistory id={x.id} /> })}><History size={15} /></button>
            <button className="btn sm ghost" aria-label={'نسخة من ' + x.text} onClick={() => { const r = st.duplicateQuestion(x.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}><Copy size={15} /></button>
            <button className="btn sm ghost" aria-label={(x.archived ? 'استرجاع ' : 'أرشفة ') + x.text} onClick={() => { const r = st.archiveQuestion(x.id, !x.archived); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>{x.archived ? <RotateCcw size={15} /> : <Archive size={15} />}</button>
          </div> })}</div>}
        <p className="tiny mute" style={{ marginTop: 8 }}>تعديل سؤال بيعمل نسخة جديدة منه. المسابقات اللي اتعملت قبل كده محتفظة بالنسخة اللي اتصححت بيها.</p>
      </div>
    </>
  )
}

/* ===== رفع ملف أسئلة ===== */
function download(name: string, text: string, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: type + ';charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
export function ImportQuestions() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const [mode, setMode] = useState<'one' | 'two' | 'structured'>('one')
  const [text, setText] = useState(''); const [keyText, setKeyText] = useState('')
  const [items, setItems] = useState<C.Parsed[] | null>(null); const [unmatched, setUnmatched] = useState<string[]>([])
  const [skip, setSkip] = useState<Set<number>>(new Set())
  const [prog, setProg] = useState<number | null>(null); const [phase, setPhase] = useState<'' | 'reading' | 'processing'>('')
  const [note, setNote] = useState(''); const fileRef = useRef<HTMLInputElement>(null); const keyRef = useRef<HTMLInputElement>(null)
  const dups = useMemo(() => items ? C.duplicateTexts(items, s.questions) : new Set<number>(), [items, s.questions])
  const readFile = (f: File, into: (t: string) => void) => {
    const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
    if (f.size > 5 * 1024 * 1024) { ui.toast('الملف أكبر من 5 ميجا', 'err'); return }
    if (['docx', 'pdf', 'xlsx', 'doc', 'xls'].includes(ext)) { setNote(`ملفات ${ext.toUpperCase()} محتاجة محلل على السيرفر في الإنتاج. في النموذج ده: افتح الملف وانسخ النص هنا، أو احفظه CSV.`); ui.toast('الصيغة دي محاكاة في النموذج — استخدم النص أو CSV', 'warn'); return }
    if (!['txt', 'csv', 'tsv', 'md'].includes(ext) && !f.type.startsWith('text')) { ui.toast('النوع ده مش مدعوم', 'err'); return }
    setNote(''); setPhase('reading'); setProg(0)
    const r = new FileReader()
    r.onprogress = (e) => { if (e.lengthComputable) setProg(Math.round((e.loaded / e.total) * 100)) }
    r.onload = async () => { setProg(100); await wait(250); into(String(r.result ?? '')); setPhase(''); setProg(null) }
    r.onerror = () => { setPhase(''); setProg(null); ui.toast('مقدرناش نقرا الملف. جرّب تاني', 'err') }
    r.readAsText(f, 'utf-8')
  }
  const process = async () => {
    setPhase('processing'); await wait(600)
    let p = C.parseQuestions(text); let um: string[] = []
    if (mode === 'two' && keyText.trim()) { const k = C.parseAnswerKey(keyText); const res = C.applyAnswerKey(p, k); p = res.items; um = res.unmatchedKeys }
    setItems(p); setUnmatched(um); setSkip(new Set()); setPhase('')
    ui.toast(p.length ? `لقينا ${p.length} سؤال. راجعهم قبل الحفظ` : 'مش لاقيين أسئلة. اتأكد من الشكل أو نزّل القالب', p.length ? 'info' : 'warn', { sound: false })
  }
  const setCorrect = (i: number, letter: string) => setItems(items!.map((p, j) => { if (j !== i) return p; const correctLetters = [letter]; return { ...p, correctLetters, problems: p.problems.filter((x) => !x.includes('إجابة')) } }))
  const toQuestion = (p: C.Parsed): Question => { const options = p.options.map((o, j) => ({ id: 'io' + j + Math.random().toString(36).slice(2, 6), text: o.text })); const isTF = options.length === 2 && options.every((o) => ['صح', 'غلط', 'صحيح', 'خطأ'].includes(o.text.trim())); return { id: 'new', text: p.text, type: isTF ? 'tf' : p.correctLetters.length > 1 ? 'multi' : 'single', options, correct: p.correctLetters.map((L) => options[p.options.findIndex((o) => o.letter === L)]?.id).filter(Boolean), score: p.score, explanation: p.explanation, ref: p.explanation, version: 1, category: 'مستورد' } }
  const usable = items ? items.map((p, i) => ({ p, i })).filter(({ p, i }) => !skip.has(i) && !p.problems.length && !dups.has(i)) : []
  const bad = items ? items.filter((p, i) => p.problems.length || dups.has(i)).length : 0
  if (mode === 'structured') return <><TopBar title="رفع ملف أسئلة" back sub="مراجعة بشرية قبل أي حفظ" /><div className="scroll-area">
        <Seg label="شكل الملفات" value={mode} onChange={(v) => { setMode(v); setItems(null) }} items={[{ id: 'one', label: 'الأسئلة والإجابات في ملف واحد' }, { id: 'two', label: 'ملف أسئلة + ملف إجابات' }, { id: 'structured', label: 'ملف منظم لكل الأنواع' }]} />
        <StructuredImport />
      </div></>
  return (
    <>
      <TopBar title="رفع ملف أسئلة" back sub="مراجعة بشرية قبل أي حفظ" />
      <div className="scroll-area">
        <Seg label="شكل الملفات" value={mode} onChange={(v) => { setMode(v); setItems(null) }} items={[{ id: 'one', label: 'الأسئلة والإجابات في ملف واحد' }, { id: 'two', label: 'ملف أسئلة + ملف إجابات' }, { id: 'structured', label: 'ملف منظم لكل الأنواع' }]} />
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}><button className="btn sm sec" onClick={() => download('token-questions-template.txt', C.TEMPLATE_TXT)}><Download size={15} /> قالب نص</button><button className="btn sm sec" onClick={() => download('token-questions-template.csv', C.TEMPLATE_CSV, 'text/csv')}><Download size={15} /> قالب CSV</button></div>
        <Section title="1. ملف الأسئلة">
          <input ref={fileRef} type="file" hidden accept=".txt,.csv,.tsv,.md,.docx,.pdf,.xlsx" data-testid="q-file" onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f, setText); e.target.value = '' }} />
          <button className="btn sec block" onClick={() => fileRef.current?.click()}><Upload size={16} /> اختار ملف (TXT أو CSV — Word وPDF وExcel محاكاة)</button>
          {note && <Warn tone="info">{note}</Warn>}
          {phase === 'reading' && <div style={{ marginTop: 8 }}><ProgressBar value={prog ?? 0} label="بنرفع الملف" /></div>}
          <label htmlFor="imp-t" className="tiny mute" style={{ display: 'block', marginTop: 8 }}>أو الصق النص هنا</label>
          <textarea id="imp-t" className="input ltr-mixed" rows={7} value={text} onChange={(e) => { setText(e.target.value); setItems(null) }} placeholder={'Question ID: Q001\nQuestion: ...\nA. ...\nB. ...\nCorrect Answer: B'} />
        </Section>
        {mode === 'two' && <Section title="2. ملف الإجابات النموذجية">
          <input ref={keyRef} type="file" hidden accept=".txt,.csv" data-testid="key-file" onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f, setKeyText); e.target.value = '' }} />
          <button className="btn sec block" onClick={() => keyRef.current?.click()}><Upload size={16} /> اختار ملف الإجابات</button>
          <label htmlFor="imp-k" className="tiny mute" style={{ display: 'block', marginTop: 8 }}>كل سطر: رقم السؤال أو الـ ID وبعده الإجابة. مثلًا «Q001: B» أو «3 - ج»</label>
          <textarea id="imp-k" className="input" rows={4} value={keyText} onChange={(e) => { setKeyText(e.target.value); setItems(null) }} />
        </Section>}
        <AsyncButton className="btn pri block" style={{ marginTop: 12 }} disabled={!text.trim() || phase !== ''} busy="بنحلّل الملف" delay={150} onRun={async () => { await process(); return undefined as never }}><FileText size={17} /> حلّل واعرض المعاينة</AsyncButton>
        {phase === 'processing' && <div style={{ marginTop: 8 }}><ProgressBar indeterminate label="بنستخرج الأسئلة والاختيارات والإجابات" /></div>}
        {items && <Section title="المعاينة">
          <div className="card flat small stack" style={{ gap: 2 }} aria-label="ملخص الاستيراد">
            <b>{items.length} سؤال اتلقوا</b>
            <span>{items.length - bad} جاهزين — {items.filter((p) => p.problems.some((x) => x.includes('إجابة'))).length} من غير إجابة صحيحة — {dups.size} مكرر</span>
            {unmatched.length > 0 && <span className="errc">إجابات في ملف الإجابات من غير سؤال مطابق: {unmatched.join('، ')} — اتسابت، مفيش حاجة اتحطت تلقائي</span>}
          </div>
          <div className="list" style={{ marginTop: 8 }}>{items.map((p, i) => { const dup = dups.has(i)
            return <div key={i} className="li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, opacity: skip.has(i) ? 0.5 : 1 }}>
              <div className="row between" style={{ gap: 6 }}><span className="small"><b>{p.ref}.</b> {p.text || '—'}</span><label className="tiny row" style={{ gap: 4 }}><input type="checkbox" aria-label={'استبعد ' + p.ref} checked={skip.has(i)} onChange={() => { const n = new Set(skip); if (n.has(i)) n.delete(i); else n.add(i); setSkip(n) }} /> استبعاد</label></div>
              <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label={'الإجابة الصحيحة لـ ' + p.ref}>{p.options.map((o) => <button key={o.letter} className="chip" aria-pressed={p.correctLetters.includes(o.letter)} onClick={() => setCorrect(i, o.letter)}>{o.letter}. {o.text}</button>)}</div>
              {(p.problems.length > 0 || dup) && <span className="tiny errc">{[...p.problems, dup ? 'سؤال مكرر (في الملف أو في البنك)' : ''].filter(Boolean).join(' — ')}</span>}
            </div> })}</div>
          <AsyncButton className="btn pri block" style={{ marginTop: 12 }} disabled={!usable.length} busy="بنضيف الأسئلة" onRun={() => st.importQuestions(usable.map(({ p }) => toQuestion(p)))} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) { const ids: string[] = r.data; setItems(null); setText(''); setKeyText(''); ui.confirm({ title: 'تعمل مسابقة منهم؟', body: `${ids.length} سؤال اتضافوا للبنك. تقدر تعمل مسودة مسابقة بيهم دلوقتي.`, ok: 'اعمل مسودة', onOk: () => { const qs = st.s.questions.filter((q) => ids.includes(q.id)); const r2 = st.saveCompetition({ id: 'new', title: 'مسابقة من ملف مستورد', questions: qs.length ? qs : [], date: todayOf(st.s), open: C.cfgOf(st.s).open, close: C.cfgOf(st.s).close, attempts: 1, status: 'draft', owner: '', by: '', at: '', version: 1, log: [], familyIds: compFamilies(st.s) === 'all' ? undefined : compFamilies(st.s) as string[] }, 'draft'); if (r2.ok) nav.go('c-edit', r2.data) } }) } }}><ListChecks size={17} /> ضيف {usable.length} سؤال لبنك الأسئلة{bad ? ` (${bad} محتاجين تصحيح)` : ''}</AsyncButton>
        </Section>}
        <p className="tiny mute" style={{ marginTop: 8 }}>TXT وCSV بيتحللوا فعلًا جوه المتصفح. Word وPDF وExcel محاكاة في النموذج ده. أي سؤال من غير إجابة نموذجية واضحة مش بيتحفظ، ومفيش إجابة بتتخمّن.</p>
      </div>
    </>
  )
}

/* ===== نتايج المسابقة ===== */
export function CompResults({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const ready = useWarm()
  const c = s.competitions.find((x) => x.id === param)
  if (!c) return <><TopBar title="النتايج" back /><div className="scroll-area"><Empty title="المسابقة دي مش موجودة" /></div></>
  const now = C.simNow(s); const ls = C.liveStatus(c, now); const cfg = C.cfgOf(s)
  const full = hasPerm(s, 'comp.results'); const scope = R.scopeOf(s, s.userId)
  const inView = (mid: string) => { const m = s.members.find((x) => x.id === mid); return !!m && (full ? (scope.general || st.me.role === 'score' || scope.classes.includes(m.classId)) : scope.classes.includes(m.classId)) }
  const elig = s.members.filter((m) => C.eligible(s, c, m.id) && inView(m.id))
  const atts = s.attempts.filter((a) => a.compId === c.id && a.submittedAt && inView(a.memberId))
  const avg = atts.length ? Math.round(atts.reduce((a, x) => a + (x.pct ?? 0), 0) / atts.length) : 0
  const passed = atts.filter((a) => (a.pct ?? 0) >= cfg.passPct).length
  const tokens = atts.reduce((a, x) => a + (x.reward ?? 0), 0)
  const perQ = c.questions.map((q, i) => ({ label: `${i + 1}. ${q.text.slice(0, 28)}`, value: atts.length ? Math.round((atts.filter((a) => C.gradeQuestion(q, a.answers[q.id], cfg).correct).length / atts.length) * 100) : 0 }))
  const exportCsv = () => download(`results-${c.date}.csv`, ['name,class,score,max,pct,reward', ...atts.map((a) => { const m = s.members.find((x) => x.id === a.memberId)!; return `${m.name},${s.classes.find((k) => k.id === m.classId)?.short},${a.score},${a.max},${a.pct},${a.reward ?? 0}` })].join('\n'), 'text/csv')
  return (
    <>
      <TopBar title={c.title} back sub={<span><StatusChip c={c} /> — {R.fmtDate(c.date, true)} {R.hm(c.open)}–{R.hm(c.close)}</span>} />
      <div className="scroll-area">
        {!full && <Warn tone="info">بتشوف نتايج فصلك بس.</Warn>}
        {ls === 'active' && <Warn tone="info">المسابقة شغالة. الأرقام بتتحدث مع كل تسليم.</Warn>}
        {!ready ? <SectionLoader kind="cards" rows={2} /> : <>
          <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
            <div className="card flat center"><b className="num">{atts.length}/{elig.length}</b><div className="tiny mute">شاركوا من المؤهلين</div></div>
            <div className="card flat center"><b className="num">{avg}%</b><div className="tiny mute">متوسط الدرجة</div></div>
            <div className="card flat center"><b className="num">{passed}</b><div className="tiny mute">عدّوا {cfg.passPct}%</div></div>
            <div className="card flat center"><b className="num">{R.n(tokens)}</b><div className="tiny mute">توكن اتمنحت</div></div>
          </div>
          <Section title="الإجابات الصح لكل سؤال"><HBars rows={perQ} fmt={(v) => v + '%'} max={100} /></Section>
          {hasPerm(s, 'comp.regrade') && ['closed', 'published'].includes(ls) && <Section title="إعادة التصحيح">
            <p className="tiny mute" style={{ margin: 0 }}>لو إجابة نموذجية طلعت غلط: غيّرها، وكل النتايج والتوكن بتتحسب تاني بحركات عكسية مسجلة.</p>
            <div className="list" style={{ marginTop: 6 }}>{c.questions.map((q, i) => <Row key={q.id} title={<span className="small">{i + 1}. {q.text}</span>} sub={`الإجابة: ${q.options.filter((o) => q.correct.includes(o.id)).map((o) => o.text).join('، ')} — نسخة ${q.version}`} end={<button className="btn sm sec" aria-label={'إعادة تصحيح السؤال ' + (i + 1)} onClick={() => ui.sheet({ title: 'إعادة تصحيح السؤال ' + (i + 1), body: <Regrade c={c} qid={q.id} /> })}>غيّر</button>} />)}</div>
          </Section>}
          <Section title="المشاركين" action={full ? <button className="link" onClick={exportCsv}><Download size={14} style={{ verticalAlign: -2 }} /> تصدير CSV</button> : undefined}>
            {atts.length === 0 ? <Empty title={ls === 'scheduled' ? 'لسه مفتحتش' : 'محدش سلّم لسه'} /> : <div className="list">{atts.sort((a, b) => (s.members.find((m) => m.id === a.memberId)!.name).localeCompare(s.members.find((m) => m.id === b.memberId)!.name, 'ar')).slice(0, 60).map((a) => { const m = s.members.find((x) => x.id === a.memberId)!
              return <Row key={a.id} title={<span className="small">{m.name}</span>} sub={`${s.classes.find((k) => k.id === m.classId)?.short} — ${R.hm(C.hmOf(a.submittedAt!))}${a.auto ? ' — تسليم تلقائي' : ''}`} end={<span className="small num">{a.score}/{a.max}{a.reward ? <Badge tone="gold">+{a.reward}</Badge> : null}</span>} /> })}</div>}
            <p className="tiny mute" style={{ marginTop: 6 }}>القايمة مرتبة أبجدي. مفيش ترتيب للمشاركين.</p>
          </Section>
          {hasPerm(s, 'comp.results.publish') && ls === 'closed' && <AsyncButton className="btn pri block" style={{ marginTop: 10 }} busy="بننشر النتايج" onRun={() => st.publishResults(c.id)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false })}><Send size={17} /> انشر النتايج وابعت إشعار</AsyncButton>}
          {c.log.length > 0 && <Section title="السجل"><div className="list">{c.log.slice(0, 10).map((l, i) => <Row key={i} title={<span className="small">{l.what}</span>} sub={`${R.fmtDateTime(l.at)} — ${s.staff.find((x) => x.id === l.by)?.name ?? 'النظام'}`} />)}</div></Section>}
          {hasPerm(s, 'comp.manage') && canTouchComp(s, c) && <button className="btn sec block" style={{ marginTop: 10 }} onClick={() => nav.go('c-edit', c.id)}>تفاصيل المسابقة</button>}
        </>}
      </div>
    </>
  )
}
function Regrade({ c, qid }: { c: Competition; qid: string }) {
  const st = useStore(); const ui = useUI(); const { s } = st
  const q = c.questions.find((x) => x.id === qid)!
  const [cor, setCor] = useState<string[]>(q.correct); const [reason, setReason] = useState('')
  const cfg = C.cfgOf(s)
  const affected = s.attempts.filter((a) => a.compId === c.id && a.submittedAt && C.gradeQuestion(q, a.answers[qid], cfg).correct !== C.gradeQuestion({ ...q, correct: cor }, a.answers[qid], cfg).correct).length
  return <div className="stack">
    <b className="small">{q.text}</b>
    <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label="الإجابة النموذجية الجديدة">{q.options.map((o) => <button key={o.id} className="chip" aria-pressed={cor.includes(o.id)} onClick={() => setCor(q.type === 'multi' ? (cor.includes(o.id) ? cor.filter((x) => x !== o.id) : [...cor, o.id]) : [o.id])}>{o.text}</button>)}</div>
    <Field label="السبب" id="rg-r"><input id="rg-r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلًا: المرجع بيقول إجابة تانية" /></Field>
    <div className="card flat small">المعاينة: {affected} مشاركة نتيجتها هتتغير في السؤال ده. التوكن بتتعدل بحركة عكسية وحركة جديدة، والقديم بيفضل في السجل.</div>
    <AsyncButton disabled={JSON.stringify(cor) === JSON.stringify(q.correct) || reason.trim().length < 3} busy="بنصحح تاني" onRun={() => st.regrade(c.id, qid, cor, reason)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() }}>صحّح تاني</AsyncButton>
  </div>
}

/* ===== إعدادات المسابقات ===== */
export function CompSettings() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [c, setC] = useState<CompConfig>(C.cfgOf(s)); const [adv, setAdv] = useState(false)
  const general = R.scopeOf(s, s.userId).general
  const set = <K extends keyof CompConfig>(k: K, v: CompConfig[K]) => setC({ ...c, [k]: v })
  const inh = (k: keyof CompConfig) => JSON.stringify(c[k]) === JSON.stringify(C.DEFAULT_COMP[k]) ? <span className="tiny mute"> (افتراضي)</span> : <span className="tiny" style={{ color: 'var(--warn)' }}> (متغيّر)</span>
  const dirty = JSON.stringify(c) !== JSON.stringify(C.cfgOf(s))
  const last = s.audit.find((a) => a.action === 'إعدادات المسابقات')
  const prev = (pct: number) => C.rewardFor({ ...s, ledger: [], config: { ...s.config, comp: c } }, '_', pct, c, '2026-01-01T22:00:00', '0000', s.config.annualCap).amount
  const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت']
  const num = (label: string, k: keyof CompConfig, min = 0, max = 1000) => <Field label={label} id={'cs-' + k}><div className="row" style={{ gap: 4 }}><input id={'cs-' + k} type="number" className="input num" min={min} max={max} disabled={!general} value={c[k] as number} onChange={(e) => set(k, Number(e.target.value) as never)} />{inh(k)}</div></Field>
  const sw = (label: string, k: keyof CompConfig) => <div className="row between"><span className="small">{label}{inh(k)}</span><Switch label={label} on={!!c[k]} onChange={(v) => general && set(k, v as never)} /></div>
  return (
    <>
      <TopBar title="إعدادات المسابقات" back sub={last ? `آخر تعديل ${R.fmtDateTime(last.at)}` : 'القيم الافتراضية'} />
      <div className="scroll-area">
        {!general && <Warn tone="info">الإعدادات العامة بيعدّلها أمين عام الخدمة. بتشوفها للعلم.</Warn>}
        <Section title="أساسي"><div className="stack">{sw('المسابقة اليومية شغالة', 'enabled')}{num('عدد الأسئلة الافتراضي', 'questions', 1, 30)}</div></Section>
        <Section title="الميعاد">
          <div className="stack">
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
              <Field label="بتفتح" id="cs-open"><input id="cs-open" type="time" className="input" disabled={!general} value={c.open} onChange={(e) => set('open', e.target.value)} /></Field>
              <Field label="بتقفل" id="cs-close"><input id="cs-close" type="time" className="input" disabled={!general} value={c.close} onChange={(e) => set('close', e.target.value)} /></Field>
            </div>
            <span className="tiny mute">{inh('open')} التوقيت: القاهرة. الفتح والقفل تلقائي من غير ما حد ينشر كل يوم.</span>
            <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label="أيام المسابقة">{DAYS.map((d, i) => <button key={d} className="chip" disabled={!general} aria-pressed={c.days.includes(i)} onClick={() => set('days', c.days.includes(i) ? c.days.filter((x) => x !== i) : [...c.days, i].sort())}>{d}</button>)}</div>
            {sw('تسليم تلقائي مع القفل (بيتقال للمخدوم قبل ما يبدأ)', 'autoSubmit')}
          </div>
        </Section>
        <Section title="المكافأة">
          <div className="stack">
            <Seg label="طريقة المكافأة" value={c.rewardMode} onChange={(v) => general && set('rewardMode', v)} items={[{ id: 'proportional', label: 'نسبية' }, { id: 'fixed', label: 'ثابتة عند النجاح' }, { id: 'completion', label: 'للمشاركة' }]} />
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
              {c.rewardMode === 'proportional' && num('أقصى توكن', 'maxReward', 0, 100)}
              {c.rewardMode === 'fixed' && num('توكن النجاح', 'fixedReward', 0, 100)}
              {c.rewardMode === 'completion' && num('توكن المشاركة', 'completionReward', 0, 100)}
              {num('أقل نسبة للمكافأة %', 'minPctForReward', 0, 100)}
              {num('نسبة النجاح %', 'passPct', 0, 100)}
              {num('سقف اليوم', 'dailyCap', 0, 200)}
              {num('سقف الأسبوع', 'weeklyCap', 0, 1000)}
              {num('سقف الشهر', 'monthlyCap', 0, 4000)}
            </div>
            <div className="card flat tiny">معاينة: 100% ← {prev(100)} توكن، 80% ← {prev(80)}، 50% ← {prev(50)}، 30% ← {prev(30)}. السقف السنوي العام {R.n(s.config.annualCap)} توكن ومفيش مكافأة مكررة لنفس المسابقة.</div>
          </div>
        </Section>
        <Section title="ظهور النتايج">
          <div className="stack">
            <Seg label="الدرجة بتظهر" value={c.showScore} onChange={(v) => general && set('showScore', v)} items={[{ id: 'immediate', label: 'بعد التسليم على طول' }, { id: 'after_close', label: 'بعد القفل' }]} />
            <Seg label="الإجابات النموذجية بتظهر" value={c.reveal} onChange={(v) => general && set('reveal', v)} items={[{ id: 'after_close', label: 'بعد القفل للكل' }, { id: 'published', label: 'بعد نشر النتايج' }, { id: 'never', label: 'لا' }]} />
            {sw('إظهار الشرح', 'explanations')}{sw('نتيجة كل سؤال', 'perQuestion')}
          </div>
        </Section>
        <Section title="الموافقات"><div className="stack">{sw('مراجعة قبل النشر لكل المسابقات', 'approval')}<span className="tiny mute">التحضير والاستيراد والنشر وإعادة التصحيح صلاحيات منفصلة في «الأدوار والصلاحيات»، ومسؤولية «مسؤول المسابقات» بتتدي لخادم من ملفه.</span></div></Section>
        <button className="link" style={{ marginTop: 8 }} aria-expanded={adv} onClick={() => setAdv(!adv)}>{adv ? 'إخفاء الإعدادات المتقدمة' : 'إعدادات متقدمة'}</button>
        {adv && <Section title="متقدم">
          <div className="stack">
            {num('عدد المحاولات الافتراضي', 'attempts', 1, 5)}
            {sw('يكمّل محاولة ما خلصتش', 'resume')}{sw('التنقل بين الأسئلة', 'navigate')}{sw('تغيير الإجابة قبل التسليم', 'change')}
            {sw('ترتيب الأسئلة عشوائي', 'shuffleQ')}{sw('ترتيب الاختيارات عشوائي', 'shuffleOpts')}
            <Seg label="أسئلة أكتر من إجابة" value={c.multiScoring} onChange={(v) => general && set('multiScoring', v)} items={[{ id: 'all', label: 'كلها صح أو صفر' }, { id: 'partial', label: 'درجة جزئية' }]} />
            <Seg label="تقريب المكافأة" value={c.rounding} onChange={(v) => general && set('rounding', v)} items={[{ id: 'floor', label: 'لتحت' }, { id: 'round', label: 'لأقرب رقم' }]} />
            {num('تذكير قبل الفتح (دقايق)', 'reminderMin', 0, 240)}
          </div>
        </Section>}
        {general && <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button className="btn sec" onClick={() => setC(C.DEFAULT_COMP)}><RotateCcw size={15} /> الافتراضي</button>
          <button className="btn sec" disabled={!dirty} onClick={() => setC(C.cfgOf(s))}>إلغاء</button>
          <AsyncButton className="btn pri grow" disabled={!dirty} busy="بنحفظ" onRun={() => st.updateCompConfig(c)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false })}>احفظ</AsyncButton>
        </div>}
      </div>
    </>
  )
}

export const CompScreens = {
  'c-home': () => <CompHome />, 'c-cal': () => <CompCalendar />, 'c-edit': ({ param }: { param?: string }) => <CompEditor key={param} param={param} />,
  'c-bank': () => <QuestionBank />, 'c-import': () => <ImportQuestions />, 'c-results': ({ param }: { param?: string }) => <CompResults param={param} />, 'c-settings': () => <CompSettings />,
}

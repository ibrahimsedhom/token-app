/* Phase C screens: Bible reading plans (staff + member) and pastoral follow-up review */
import { useState } from 'react'
import { BookOpen, Plus, Check, Bell, Archive, HeartHandshake, MapPin, Phone } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as P from '../engine/plans'
import { hasPerm } from '../store-comp'
import { canReviewFollow } from '../store-plans'
import type { ReadingPlan, PlanItem, State } from '../types'

const today = () => R.localISO(new Date()).slice(0, 10)
const sName = (s: State, id?: string) => s.staff.find((x) => x.id === id)?.name ?? s.members.find((x) => x.id === id)?.name ?? '—'
const aud = (s: State, p: ReadingPlan) => p.classIds.length ? p.classIds.map((c) => s.classes.find((k) => k.id === c)?.name).join('، ') : p.familyIds.map((f) => R.familyName(s, f)).join('، ')

/* ===== staff ===== */
function PlansCenter({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav()
  const [tab, setTab] = useState<'active' | 'draft' | 'archived'>('active')
  if (param === 'new' || param?.startsWith('edit:')) return <PlanEditor id={param.startsWith('edit:') ? param.slice(5) : undefined} />
  if (param) return <PlanDetail id={param} />
  const sc = R.scopeOf(s, s.userId)
  const mine = s.plans.filter((p) => sc.all || p.familyIds.some((f) => sc.families.includes(f)) || p.classIds.some((c) => sc.classes.includes(c)))
  const list = mine.filter((p) => p.status === tab)
  return (
    <>
      <TopBar title="خطط قراءة الكتاب المقدس" back end={hasPerm(s, 'plans.manage') ? <button className="btn sm pri" aria-label="خطة جديدة" onClick={() => nav.go('k-plans', 'new')}><Plus size={15} /> جديدة</button> : undefined} />
      <div className="scroll-area">
        <Chips label="الحالة" value={tab} onChange={setTab} items={[{ id: 'active', label: 'مفعّلة', count: mine.filter((p) => p.status === 'active').length }, { id: 'draft', label: 'مسودات', count: mine.filter((p) => p.status === 'draft').length }, { id: 'archived', label: 'مؤرشفة' }]} />
        {list.length === 0 ? <Empty icon={<BookOpen size={26} />} title="مفيش خطط هنا" text="اعمل خطة يومية أو أسبوعية أو شهرية لأسرتك أو فصلك." /> : <div className="list" style={{ marginTop: 10 }}>{list.map((p) => { const ms = s.members.filter((m) => P.planEligible(s, p, m)); const avg = ms.length ? Math.round(ms.reduce((a, m) => a + P.progressOf(s, p, m.id, today()).pct, 0) / ms.length) : 0
          return <Row key={p.id} icon={<IconTile><BookOpen size={17} /></IconTile>} title={p.title} sub={`${P.PERIOD_AR[p.period]} — ${p.items.length} قراءة — ${aud(s, p)}`} end={<Badge tone="info">{avg}%</Badge>} onClick={() => nav.go('k-plans', p.id)} /> })}</div>}
        <p className="tiny mute" style={{ marginTop: 8 }}>التوكن من القراءة بتمشي على قاعدة «الكتاب المقدس» وبتشارك السقف الأسبوعي الأصلي ({s.config.bibleWeeklyCap} توكن) مع سؤال الكتاب المقدس.</p>
      </div>
    </>
  )
}
function PlanEditor({ id }: { id?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId); const isAdmin = s.role === 'admin'
  const old = id ? s.plans.find((p) => p.id === id) : undefined
  const fams = s.org.families.filter((f) => !f.archived && (sc.all || sc.families.includes(f.id)))
  const classes = s.classes.filter((c) => !c.archived && (sc.all || sc.classes.includes(c.id)))
  const [p, setP] = useState<ReadingPlan>(() => old ? structuredClone(old) : { id: '', title: '', period: 'daily', familyIds: isAdmin && fams.length === 1 ? [fams[0].id] : [], classIds: !isAdmin && classes.length === 1 ? [classes[0].id] : [], from: today(), to: today(), items: [], reminders: { on: true, time: '20:00' }, reward: true, status: 'draft', by: s.userId, at: '', log: [] })
  const [lines, setLines] = useState(() => old ? old.items.map((i) => i.ref).join('\n') : '')
  const gen = (txt: string, period = p.period, from = p.from) => { const refs = txt.split('\n').map((x) => x.trim()).filter(Boolean); const dates = P.itemDates(period, from, refs.length); setP((x) => ({ ...x, period, from, items: refs.map((ref, i) => ({ ...(x.items[i] ?? { id: 'it' + Date.now().toString(36) + i }), ref, date: dates[i] })) })) }
  const setItem = (i: number, it: PlanItem) => setP({ ...p, items: p.items.map((x, k) => k === i ? it : x) })
  const iss = P.planIssues(p)
  return (
    <>
      <TopBar title={old ? 'تعديل خطة' : 'خطة قراءة جديدة'} back />
      <div className="scroll-area stack">
        <Field label="اسم الخطة" id="pe-t"><input id="pe-t" className="input" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} placeholder="مثلًا: رحلة مع إنجيل مرقس" /></Field>
        <Seg label="الدورية" value={p.period} onChange={(v) => gen(lines, v)} items={[{ id: 'daily', label: 'يومية' }, { id: 'weekly', label: 'أسبوعية' }, { id: 'monthly', label: 'شهرية' }]} />
        <Field label="تبدأ من" id="pe-f"><input id="pe-f" type="date" className="input" value={p.from} onChange={(e) => gen(lines, p.period, e.target.value)} /></Field>
        {isAdmin && fams.length > 0 && <><b className="tiny">للأسرة كلها</b>{fams.map((f) => <label key={f.id} className="row small" style={{ gap: 8 }}><input type="checkbox" aria-label={'خطة لـ ' + f.name} checked={p.familyIds.includes(f.id)} onChange={() => setP({ ...p, classIds: [], familyIds: p.familyIds.includes(f.id) ? p.familyIds.filter((x) => x !== f.id) : [...p.familyIds, f.id] })} /> {f.name}</label>)}</>}
        <b className="tiny">{isAdmin ? 'أو فصول معيّنة' : 'الفصول'}</b>
        <div className="row wrap" style={{ gap: 10 }}>{classes.map((c) => <label key={c.id} className="row tiny" style={{ gap: 4 }}><input type="checkbox" aria-label={'خطة لفصل ' + c.name} checked={p.classIds.includes(c.id)} onChange={() => setP({ ...p, familyIds: [], classIds: p.classIds.includes(c.id) ? p.classIds.filter((x) => x !== c.id) : [...p.classIds, c.id] })} /> {c.implicit ? 'الأسرة كلها' : c.name}</label>)}</div>
        <Field label="الشواهد — شاهد في كل سطر" id="pe-l" hint="كل سطر = قراءة يوم/أسبوع/شهر بالترتيب"><textarea id="pe-l" className="input" rows={6} value={lines} onChange={(e) => { setLines(e.target.value); gen(e.target.value) }} placeholder={'مرقس 1\nمرقس 2\nمرقس 3'} /></Field>
        {p.items.length > 0 && <Section title={`القراءات (${p.items.length})`}><div className="stack" style={{ gap: 6 }}>{p.items.map((it, i) => <div key={it.id} className="card stack" style={{ gap: 4, padding: 10 }}>
          <div className="row between"><span className="small"><b>{it.ref}</b> — {R.fmtDate(it.date)}</span><label className="row tiny" style={{ gap: 4 }}><input type="checkbox" aria-label={'سؤال للقراءة ' + (i + 1)} checked={!!it.question} onChange={() => setItem(i, { ...it, question: it.question ? undefined : { text: '', options: [1, 2, 3].map((k) => ({ id: `${it.id}o${k}`, text: '' })), correct: [] } })} /> سؤال اختياري</label></div>
          {it.question && <div className="stack" style={{ gap: 4 }}>
            <input className="input" aria-label={'نص سؤال القراءة ' + (i + 1)} value={it.question.text} onChange={(e) => setItem(i, { ...it, question: { ...it.question!, text: e.target.value } })} placeholder="السؤال" />
            {it.question.options.map((o, k) => <div key={o.id} className="row" style={{ gap: 6 }}><input type="radio" name={'c' + it.id} aria-label={`الإجابة النموذجية ${k + 1} للقراءة ${i + 1}`} checked={it.question!.correct.includes(o.id)} onChange={() => setItem(i, { ...it, question: { ...it.question!, correct: [o.id] } })} /><input className="input" aria-label={`اختيار ${k + 1} للقراءة ${i + 1}`} value={o.text} onChange={(e) => setItem(i, { ...it, question: { ...it.question!, options: it.question!.options.map((x) => x.id === o.id ? { ...x, text: e.target.value } : x) } })} /></div>)}
          </div>}
        </div>)}</div></Section>}
        <div className="row between"><span className="small">تذكير يومي</span><Switch label="تذكير" on={p.reminders.on} onChange={(v) => setP({ ...p, reminders: { ...p.reminders, on: v } })} /></div>
        {p.reminders.on && <Field label="ميعاد التذكير" id="pe-r"><input id="pe-r" type="time" className="input" value={p.reminders.time} onChange={(e) => setP({ ...p, reminders: { ...p.reminders, time: e.target.value } })} /></Field>}
        <div className="row between"><span className="small">توكن على القراءة (قاعدة الكتاب المقدس)</span><Switch label="توكن على القراءة" on={p.reward} onChange={(v) => setP({ ...p, reward: v })} /></div>
        {iss.length > 0 && <Warn>{iss.slice(0, 3).map((x) => <div key={x}>• {x}</div>)}</Warn>}
        <AsyncButton className="btn sec block" busy="بنحفظ" onRun={() => st.savePlan(p, false)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go('k-plans', r.data) }}>احفظ مسودة</AsyncButton>
        <AsyncButton className="btn pri block" disabled={iss.length > 0} busy="بنفعّل" onRun={() => st.savePlan(p, true)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go('k-plans', r.data) }}>فعّل الخطة</AsyncButton>
      </div>
    </>
  )
}
function PlanDetail({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const p = s.plans.find((x) => x.id === id)
  if (!p) return <><TopBar title="خطة" back /><div className="scroll-area"><Empty title="الخطة مش موجودة" /></div></>
  const sc = R.scopeOf(s, s.userId)
  const ms = s.members.filter((m) => P.planEligible(s, p, m) && (sc.all || sc.classes.includes(m.classId)))
  const rows = ms.map((m) => ({ m, pr: P.progressOf(s, p, m.id, today()) })).sort((a, b) => b.pr.behind - a.pr.behind)
  const cur = P.currentItem(p, today())
  return (
    <>
      <TopBar title={p.title} back sub={`${P.PERIOD_AR[p.period]} — ${aud(s, p)}`} />
      <div className="scroll-area">
        <div className="card stack" style={{ gap: 4 }}>
          <span className="small">{p.items.length} قراءة من {R.fmtDate(p.from)} لـ {R.fmtDate(p.to)}</span>
          {cur && <span className="small">قراءة النهارده: <b>{cur.ref}</b></span>}
          <span className="tiny mute"><Bell size={12} /> {p.reminders.on ? `تذكير ${p.reminders.time}` : 'من غير تذكير'} — {p.reward ? 'بتوكن (قاعدة الكتاب المقدس)' : 'من غير توكن'}</span>
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
          {hasPerm(s, 'plans.manage') && <button className="btn sm sec" onClick={() => nav.go('k-plans', 'edit:' + p.id)}>تعديل</button>}
          {p.status !== 'archived' && hasPerm(s, 'plans.manage') && <AsyncButton className="btn sm sec" busy="بنأرشف" onRun={() => st.setPlanStatus(p.id, 'archived')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><Archive size={14} /> أرشفة</AsyncButton>}
          {p.status === 'draft' && <AsyncButton className="btn sm pri" busy="بنفعّل" onRun={() => st.setPlanStatus(p.id, 'active')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>فعّل</AsyncButton>}
        </div>
        <Section title={`التقدم (${ms.length})`}><div className="list">{rows.map(({ m, pr }) => <Row key={m.id} title={m.name} sub={`خلّص ${pr.done} من ${pr.total}${pr.behind ? ` — متأخر ${pr.behind}` : ''}`} end={pr.behind >= 3 ? <Badge tone="warn">محتاج متابعة</Badge> : <Badge tone={pr.pct >= 50 ? 'ok' : 'mute'}>{pr.pct}%</Badge>} onClick={() => nav.go(s.role === 'servant' ? 's-member' : 'a-member', m.id)} />)}</div></Section>
        <p className="tiny mute">المتأخرين 3 قراءات أو أكتر بيظهروا في «مراجعة الافتقاد». مفيش ترتيب بين المخدومين.</p>
      </div>
    </>
  )
}

/* ===== member ===== */
export function PlanCard() {
  const { s } = useStore(); const nav = useNav()
  const me = s.members.find((m) => m.id === s.userId)
  const p = s.plans.find((x) => P.planEligible(s, x, me) && P.currentItem(x, today()))
  if (!p) return null
  const it = P.currentItem(p, today())!; const done = s.planProgress.some((x) => x.planId === p.id && x.itemId === it.id && x.memberId === s.userId)
  return <button className="card row" style={{ gap: 10, width: '100%', textAlign: 'start' }} onClick={() => nav.go('m-plans', p.id)} aria-label={'خطة القراءة: ' + p.title}>
    <IconTile><BookOpen size={18} /></IconTile><span className="stack grow" style={{ gap: 2 }}><b className="small">قراءة النهارده: {it.ref}</b><span className="tiny">{p.title}</span></span>
    {done ? <Badge tone="ok"><Check size={12} /> اتقرت</Badge> : <Badge tone="gold">اقرا</Badge>}
  </button>
}
function MemberPlans({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const me = s.members.find((m) => m.id === s.userId)
  const mine = s.plans.filter((p) => P.planEligible(s, p, me))
  const [ans, setAns] = useState<Record<string, string>>({})
  if (!param) return <><TopBar title="خطط القراءة" back /><div className="scroll-area">{mine.length ? <div className="list">{mine.map((p) => { const pr = P.progressOf(s, p, s.userId, today()); return <Row key={p.id} icon={<IconTile><BookOpen size={17} /></IconTile>} title={p.title} sub={`${P.PERIOD_AR[p.period]} — خلّصت ${pr.done} من ${pr.total}`} end={<Badge tone="info">{pr.pct}%</Badge>} onClick={() => nav.go('m-plans', p.id)} /> })}</div> : <Empty icon={<BookOpen size={26} />} title="مفيش خطط قراءة لفصلك دلوقتي" />}</div></>
  const p = mine.find((x) => x.id === param)
  if (!p) return <><TopBar title="خطة القراءة" back /><div className="scroll-area"><Empty title="الخطة دي مش ليك" /></div></>
  const pr = P.progressOf(s, p, s.userId, today())
  return (
    <>
      <TopBar title={p.title} back sub={`${P.PERIOD_AR[p.period]} — ${pr.pct}%`} />
      <div className="scroll-area">
        <div className="card stack" style={{ gap: 6 }}><div className="row between"><span className="small">خلّصت {pr.done} من {pr.total}</span><span className="small">{pr.tokens ? `${pr.tokens} توكن` : ''}</span></div><div className="lv-bar"><i style={{ width: pr.pct + '%' }} /></div>{p.desc && <span className="tiny">{p.desc}</span>}</div>
        <div className="stack" style={{ marginTop: 10, gap: 8 }}>{p.items.map((it, i) => { const d = s.planProgress.find((x) => x.planId === p.id && x.itemId === it.id && x.memberId === s.userId); const future = it.date > today(); const now = P.currentItem(p, today())?.id === it.id
          return <div key={it.id} className={'card stack' + (now ? ' lv-card' : '')} style={{ gap: 6, opacity: future ? 0.55 : 1 }}>
            <div className="row between"><span className="small"><b>{it.ref}</b> — {R.fmtDate(it.date)}{now ? ' (النهارده)' : ''}</span>{d ? <Badge tone={d.correct === false ? 'warn' : 'ok'}><Check size={12} /> {d.tokens ? `+${d.tokens}` : 'اتقرت'}</Badge> : future ? <Badge tone="mute">لسه</Badge> : null}</div>
            {!d && !future && <>
              {it.question && <div className="stack" style={{ gap: 4 }}><span className="small">{it.question.text}</span>{it.question.options.map((o) => <label key={o.id} className="row small" style={{ gap: 6 }}><input type="radio" name={'q' + it.id} aria-label={o.text} checked={ans[it.id] === o.id} onChange={() => setAns({ ...ans, [it.id]: o.id })} /> {o.text}</label>)}</div>}
              <AsyncButton className="btn sm pri" disabled={!!it.question && !ans[it.id]} busy="بنسجّل" onRun={() => st.completePlanItem(p.id, it.id, it.question ? [ans[it.id]] : undefined)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok && r.data?.tokens ? 'token' : undefined })}>{it.question ? 'قريت — ابعت الإجابة' : `قريت ${it.ref.split(' ')[0]}`}</AsyncButton>
            </>}
            {d?.correct === false && it.question && <span className="tiny mute">الإجابة الصح: {it.question.options.find((o) => it.question!.correct.includes(o.id))?.text}</span>}
          </div> })}</div>
        <p className="tiny mute" style={{ marginTop: 8 }}>{i18nCap(s)}</p>
      </div>
    </>
  )
}
const i18nCap = (s: State) => `القراءة اللي بتتسجل في ميعادها بتاخد توكن من قاعدة الكتاب المقدس لحد السقف الأسبوعي (${s.config.bibleWeeklyCap}). لو فيه سؤال، التوكن على الإجابة الصح.`

/* ===== pastoral follow-up review ===== */
function CareReview() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const [tab, setTab] = useState<'absent' | 'logs' | 'plans'>('absent')
  const sc = R.scopeOf(s, s.userId)
  const ms = s.members.filter((m) => m.active && (sc.all || sc.classes.includes(m.classId)) && canReviewFollow(s, m.id))
  const recent = (mid: string) => s.followups.filter((f) => f.memberId === mid && f.at >= R.addDays(today() + 'T00:00', -14))
  const absent = ms.filter((m) => R.absentWeeks(m.weeks) >= 3).map((m) => ({ m, w: R.absentWeeks(m.weeks), f: recent(m.id) })).sort((a, b) => b.w - a.w)
  const logs = s.followups.filter((f) => ms.some((m) => m.id === f.memberId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40)
  const behind = s.plans.filter((p) => p.status === 'active').flatMap((p) => ms.filter((m) => P.planEligible(s, p, m)).map((m) => ({ p, m, pr: P.progressOf(s, p, m.id, today()) }))).filter((x) => x.pr.behind >= 3)
  return (
    <>
      <TopBar title="مراجعة الافتقاد الرعوي" back sub="الغياب والقراءة وتسجيلات الافتقاد" />
      <div className="scroll-area">
        <Chips label="القسم" value={tab} onChange={setTab} items={[{ id: 'absent', label: 'غياب 3 أسابيع', count: absent.length }, { id: 'logs', label: 'تسجيلات الافتقاد', count: logs.filter((f) => !f.review).length }, { id: 'plans', label: 'متأخرين في القراءة', count: behind.length }]} />
        {tab === 'absent' && (absent.length ? <div className="stack" style={{ marginTop: 10 }}>{absent.map(({ m, w, f }) => <div key={m.id} className="card stack" style={{ gap: 4 }}>
          <div className="row between"><b className="small">{m.name}</b><Badge tone={f.length ? 'ok' : 'warn'}>{f.length ? 'اتفتقد' : 'محتاج افتقاد'}</Badge></div>
          <span className="tiny">غايب {w} أسابيع — {s.classes.find((c) => c.id === m.classId)?.name}{f[0] ? ` — آخر افتقاد ${f[0].at.slice(0, 10)} (${sName(s, f[0].by)})` : ''}</span>
          <div className="row" style={{ gap: 6 }}>{m.addr?.lat !== undefined && <button className="chip" onClick={() => nav.go('k-visit', m.id)}><MapPin size={12} /> زيارة</button>}{(m.phone || m.guardianPhone) && <span className="chip"><Phone size={12} /> {m.phone || m.guardianPhone}</span>}<button className="chip" onClick={() => nav.go(s.role === 'servant' ? 's-member' : 'a-member', m.id)}>الملف</button></div>
        </div>)}</div> : <Empty icon={<HeartHandshake size={26} />} title="مفيش غياب طويل" />)}
        {tab === 'logs' && (logs.length ? <div className="stack" style={{ marginTop: 10 }}>{logs.map((f) => <div key={f.id} className="card stack" style={{ gap: 4 }}>
          <div className="row between"><b className="small">{sName(s, f.memberId)}</b>{f.review ? <Badge tone={f.review.outcome === 'ok' ? 'ok' : 'warn'}>{f.review.outcome === 'ok' ? 'اتراجع — تمام' : f.review.outcome === 'visit' ? 'محتاج زيارة' : 'اتصعّد'}</Badge> : <Badge tone="info">مستني مراجعة</Badge>}</div>
          <span className="tiny">{f.at.slice(0, 10)} — {sName(s, f.by)} — {({ call: 'مكالمة', visit: 'زيارة', message: 'رسالة', church: 'في الكنيسة' } as Record<string, string>)[f.channel]}: {f.note}</span>
          {f.review && <span className="tiny mute">مراجعة {sName(s, f.review.by)}: {f.review.note}</span>}
          {!f.review && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'مراجعة الافتقاد', body: <ReviewForm id={f.id} /> })}>راجع</button>}
        </div>)}</div> : <Empty icon={<HeartHandshake size={26} />} title="مفيش تسجيلات افتقاد" />)}
        {tab === 'plans' && (behind.length ? <div className="list" style={{ marginTop: 10 }}>{behind.map(({ p, m, pr }) => <Row key={p.id + m.id} title={m.name} sub={`${p.title} — متأخر ${pr.behind} قراءات`} onClick={() => nav.go('k-plans', p.id)} />)}</div> : <Empty icon={<BookOpen size={26} />} title="مفيش حد متأخر 3 قراءات" />)}
        <p className="tiny mute" style={{ marginTop: 8 }}>الملاحظات الرعوية سرية ومتاحة لأمين الفصل وأمين الأسرة ومسؤول الافتقاد بس.</p>
      </div>
    </>
  )
}
function ReviewForm({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [o, setO] = useState<'ok' | 'visit' | 'escalate'>('ok'); const [n, setN] = useState('')
  return <div className="stack"><Seg label="النتيجة" value={o} onChange={setO} items={[{ id: 'ok', label: 'تمام' }, { id: 'visit', label: 'محتاج زيارة' }, { id: 'escalate', label: 'صعّد' }]} />
    <Field label="ملاحظة" id="rv-n"><input id="rv-n" className="input" value={n} onChange={(e) => setN(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={n.trim().length < 3} busy="بنحفظ" onRun={() => st.reviewFollowUp(id, o, n)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ المراجعة</AsyncButton></div>
}

export const PlanScreens = {
  'k-plans': ({ param }: { param?: string }) => <PlansCenter key={param} param={param} />, 'k-care': () => <CareReview />,
  'm-plans': ({ param }: { param?: string }) => <MemberPlans key={param} param={param} />,
}

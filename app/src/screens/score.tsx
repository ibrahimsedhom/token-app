import type React from 'react'
import { useState } from 'react'
import { Sparkles, Users, Church, Trophy, MessageSquareText, CircleCheck, CircleX, ShieldCheck, Bell, Info, Lock } from 'lucide-react'
import { useStore } from '../store'
import { useNav, TopBar } from '../App'
import { useUI, Avatar, Badge, Section, Empty, Row, IconTile, SearchBox, Chips, HBars } from '../ui'
import * as R from '../engine/rules'
import type { ActivityKey } from '../types'
import { MoreMenu } from './servant'

const ICON: Record<string, React.ReactElement> = { initiative: <Sparkles size={20} />, special: <MessageSquareText size={20} />, retreat: <Church size={20} />, competition: <Trophy size={20} /> }
const CAP: Record<string, (c: ReturnType<typeof useStore>['s']['config']) => string> = {
  initiative: (c) => `${c.values.initiative} توكن — ${c.initiativePerMonth} مرات في الشهر`,
  special: (c) => `${c.values.special} توكن — من غير سقف`,
  retreat: (c) => `${c.values.retreat} توكن — مرة كل ربع سنة`,
  competition: (c) => `${c.values.competition} لكل فرد في الفريق الكسبان`,
}

function Home() {
  const { s, me, today } = useStore(); const nav = useNav()
  const month = R.monthOf(today)
  const mine = s.ledger.filter((t) => t.by === me.id && t.kind === 'earn' && R.monthOf(t.at) === month && !t.reversedBy)
  const byAct = R.SCORE_ACTIVITIES.map((a) => ({ label: R.ACTIVITY[a].label.replace(' في الاجتماع', '').replace(' (فريق كسبان)', ''), value: mine.filter((t) => t.item === a).reduce((x, t) => x + t.amount, 0) }))
  const people = new Set(mine.map((t) => t.memberId)).size
  return (
    <>
      <TopBar title="خادم التقييم" sub={`${me.name} — كل الفصول`} />
      <div className="scroll-area">
        <div className="wallet">
          <div className="sub">منحت الشهر ده</div>
          <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><span className="amt">{R.n(mine.reduce((a, t) => a + t.amount, 0))}</span><span>توكن</span></div>
          <div className="split"><div><b>{mine.length}</b><span>منحة</span></div><div><b>{people}</b><span>مخدوم</span></div><div><b>{s.classes.length}</b><span>فصول</span></div></div>
        </div>
        <button className="btn pri block" style={{ marginTop: 12 }} onClick={() => nav.go('p-award')}><Sparkles size={18} /> سجّل نشاط</button>
        <Section title="حسب النشاط"><div className="card"><HBars rows={byAct} fmt={(v) => R.n(v)} /></div></Section>
        <Section title="البنود اللي تقدر تسجّلها">
          <div className="list">{R.SCORE_ACTIVITIES.map((a) => <Row key={a} icon={<IconTile tone="gold">{ICON[a]}</IconTile>} title={R.ACTIVITY[a].label} sub={CAP[a](s.config)} onClick={() => nav.go('p-award', a)} />)}</div>
          <p className="tiny mute" style={{ marginTop: 8, display: 'flex', gap: 6 }}><Lock size={14} style={{ flex: 'none', marginTop: 2 }} /> مالكش صلاحية على الحضور ولا السحب ولا الإعدادات ولا التعديل الحر في التوكن.</p>
        </Section>
      </div>
    </>
  )
}

function Award({ param }: { param?: string }) {
  const st = useStore(); const { s, today } = st; const ui = useUI()
  const [act, setAct] = useState<ActivityKey>(R.SCORE_ACTIVITIES.includes(param as ActivityKey) ? (param as ActivityKey) : 'initiative')
  const [q, setQ] = useState(''); const [cls, setCls] = useState('all'); const [sel, setSel] = useState<string[]>([])
  const [step, setStep] = useState<1 | 2>(1)
  const [result, setResult] = useState<{ id: string; ok: boolean; amount: number; reason: string }[] | null>(null)
  const list = s.members.filter((m) => m.active && (cls === 'all' || m.classId === cls) && m.name.includes(q.trim())).slice(0, 40)
  const group = act === 'competition'
  const toggle = (id: string) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : group ? [...x, id] : [...x, id]))
  const checks = sel.map((id) => ({ id, c: R.checkAward(s, id, act, today) }))
  const okCount = checks.filter((x) => x.c.ok).length
  const total = checks.reduce((a, x) => a + (x.c.ok ? x.c.amount : 0), 0)
  if (result) return (
    <>
      <TopBar title="اتسجل" />
      <div className="scroll-area">
        <div style={{ textAlign: 'center', padding: '20px 0' }}><div style={{ width: 72, height: 72, borderRadius: 24, margin: '0 auto', display: 'grid', placeItems: 'center', background: 'var(--ok-l)', color: 'var(--ok)' }}><CircleCheck size={36} /></div><h2 style={{ marginTop: 12 }}>{R.ACTIVITY[act].label}</h2><p className="mute small">اتسجل لـ {result.filter((r) => r.ok).length} من {result.length}</p></div>
        <div className="list">{result.map((r) => { const m = s.members.find((x) => x.id === r.id)!; return <Row key={r.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={36} />} title={m.name} sub={r.reason || undefined} end={r.ok ? <b className="num okc">+{r.amount}</b> : <Badge tone="err">ما اتسجلش</Badge>} /> })}</div>
        <button className="btn pri block" style={{ marginTop: 14 }} onClick={() => { setResult(null); setSel([]); setStep(1) }}>سجّل نشاط تاني</button>
      </div>
    </>
  )
  return (
    <>
      <TopBar title="تسجيل نشاط" sub={step === 1 ? 'اختار النشاط والمخدومين' : 'راجع قبل التأكيد'} />
      <div className="scroll-area">
        {step === 1 ? <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
            {R.SCORE_ACTIVITIES.map((a) => <button key={a} className="rolecard" aria-pressed={act === a} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }} onClick={() => { setAct(a); setSel([]) }}><span className="pri">{ICON[a]}</span><b className="small">{R.ACTIVITY[a].label}</b><span className="tiny mute">{CAP[a](s.config)}</span></button>)}
          </div>
          <Section title={group ? 'أفراد الفريق الكسبان' : 'المخدومين'} action={sel.length ? <button className="link" onClick={() => setSel([])}>امسح الاختيار ({sel.length})</button> : undefined}>
            <SearchBox id="ps" value={q} onChange={setQ} placeholder="دوّر في كل الفصول" />
            <div style={{ marginTop: 8 }}><Chips label="الفصل" value={cls} onChange={setCls} items={[{ id: 'all', label: 'كل الفصول' }, ...s.classes.map((c) => ({ id: c.id, label: c.short }))]} /></div>
            <div className="list" style={{ marginTop: 6 }}>{list.map((m) => { const on = sel.includes(m.id); const c = R.checkAward(s, m.id, act, today)
              return <button key={m.id} className="li" role="checkbox" aria-checked={on} onClick={() => toggle(m.id)}>
                <span style={{ width: 24, height: 24, borderRadius: 7, border: '1.5px solid ' + (on ? 'var(--pri)' : 'var(--line)'), background: on ? 'var(--pri)' : 'transparent', display: 'grid', placeItems: 'center', color: '#fff', flex: 'none' }}>{on && <CircleCheck size={16} />}</span>
                <Avatar name={m.name} hue={m.hue} src={m.photo} size={34} /><div className="grow"><div className="t">{m.name}</div><div className="s">{s.classes.find((x) => x.id === m.classId)?.short}</div></div>
                {!c.ok && <span className="tiny errc" style={{ maxWidth: 130, textAlign: 'end' }}>{c.reason}</span>}
              </button> })}</div>
            <p className="tiny mute" style={{ marginTop: 6 }}>البحث بيظهر الاسم والفصل بس. الرصيد والحضور مش ظاهرين لخادم التقييم.</p>
          </Section>
        </> : <>
          <div className="card"><div className="row"><IconTile tone="gold">{ICON[act]}</IconTile><div><b>{R.ACTIVITY[act].label}</b><div className="small mute">{CAP[act](s.config)}</div></div></div></div>
          <Section title="المعاينة"><div className="list">{checks.map(({ id, c }) => { const m = s.members.find((x) => x.id === id)!; return <Row key={id} icon={c.ok ? <CircleCheck size={20} className="okc" /> : <CircleX size={20} className="errc" />} title={m.name} sub={c.reason || s.classes.find((x) => x.id === m.classId)?.short} end={c.ok ? <b className="num okc">+{c.amount}</b> : <Badge tone="err">هيتخطّى</Badge>} /> })}</div></Section>
          <div className="card tint small" style={{ marginTop: 12 }}>هيتسجل <b className="num">{R.n(total)}</b> توكن لـ {okCount} مخدوم. التسجيل بيتحفظ في الدفتر باسمك، وأي تصحيح بيكون بحركة عكسية من الأمين.</div>
        </>}
        <div className="row" style={{ marginTop: 14 }}>
          {step === 2 && <button className="btn sec grow" onClick={() => setStep(1)}>رجوع</button>}
          <button className="btn pri grow" disabled={!sel.length || (step === 2 && !okCount)} onClick={() => { if (step === 1) { setStep(2); return } ui.busy('بنسجّل التوكن', 450).then(() => { const r = st.award(sel, act); ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok ? 'token' : 'error' }); if (r.data) setResult(r.data) }) }}>{step === 1 ? `معاينة (${sel.length})` : 'أكّد التسجيل'}</button>
        </div>
      </div>
    </>
  )
}

function History() {
  const { s, me } = useStore()
  const [f, setF] = useState<'all' | ActivityKey>('all')
  const list = s.ledger.filter((t) => t.by === me.id && t.kind === 'earn' && R.SCORE_ACTIVITIES.includes(t.item as ActivityKey) && (f === 'all' || t.item === f)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 80)
  return (
    <>
      <TopBar title="السجل" />
      <div className="scroll-area">
        <Chips label="النشاط" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل' }, ...R.SCORE_ACTIVITIES.map((a) => ({ id: a, label: R.ACTIVITY[a].label.replace(' في الاجتماع', '').replace(' (فريق كسبان)', '') }))]} />
        {list.length === 0 ? <Empty icon={<Sparkles size={26} />} title="مفيش منح لسه" /> : <div className="list" style={{ marginTop: 8 }}>{list.map((t) => { const m = s.members.find((x) => x.id === t.memberId)!; return <Row key={t.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={36} />} title={m.name} sub={`${R.ACTIVITY[t.item as ActivityKey].label} — ${R.fmtDateTime(t.at)}`} end={<span className="num" style={{ fontWeight: 700, color: t.reversedBy ? 'var(--mute)' : 'var(--ok)', textDecoration: t.reversedBy ? 'line-through' : undefined }}>+{t.amount}</span>} /> })}</div>}
      </div>
    </>
  )
}

export const ScoreScreens = {
  'p-home': () => <Home />, 'p-award': ({ param }: { param?: string }) => <Award param={param} />, 'p-history': () => <History />,
  'p-more': () => <MoreMenu items={[{ icon: <Trophy size={18} />, t: 'المسابقات', s: 'المسابقة اليومية وبنك الأسئلة والنتايج', go: 'c-home' }, { icon: <Bell size={18} />, t: 'الإشعارات', go: 'x-notices' }, { icon: <ShieldCheck size={18} />, t: 'صلاحياتي', s: 'البنود التقييمية في كل الفصول بس', go: 'x-docs' }, { icon: <Info size={18} />, t: 'عن النموذج', go: 'x-docs' }]} />,
}
export { Users }

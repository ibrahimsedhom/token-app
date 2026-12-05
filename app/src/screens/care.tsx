import { useState } from 'react'
import { HeartHandshake, Users, CircleCheck, Clock3, Church } from 'lucide-react'
import { useStore } from '../store'
import { useNav, TopBar } from '../App'
import { Avatar, Badge, Section, Empty, Row, Chips, HBars, Img } from '../ui'
import { SectionLoader, useWarm } from '../loading'
import * as R from '../engine/rules'
import { followList } from './servant'

/** «متابعة الخدمة»: attendance and pastoral follow-up, aggregated — never an individual leaderboard */
export function ServiceCare({ scope }: { scope: 'servant' | 'admin' }) {
  const { s, me } = useStore(); const nav = useNav(); const ready = useWarm()
  const sc = R.scopeOf(s, s.userId)
  const classes = s.classes.filter((c) => !c.archived && (scope === 'servant' ? sc.classes.includes(c.id) : sc.classes.includes(c.id)))
  const fams = s.org.families.filter((f) => !f.archived && sc.families.includes(f.id))
  const [fam, setFam] = useState<string>('all')
  const shown = classes.filter((c) => fam === 'all' || c.familyId === fam)
  const members = s.members.filter((m) => m.active && shown.some((c) => c.id === m.classId))
  const last = (m: { weeks: number[] }) => m.weeks[m.weeks.length - 2] ?? 0
  const pct = (bit: number, ms = members) => (ms.length ? Math.round((ms.filter((m) => last(m) & bit).length / ms.length) * 100) : 0)
  const counted = (ms = members) => (ms.length ? Math.round((ms.filter((m) => R.weekCounted(last(m))).length / ms.length) * 100) : 0)
  const fl = followList(s, members)
  const since = R.addDays(s.now.slice(0, 10) + 'T00:00', -14)
  const recentFollow = s.followups.filter((f) => f.at >= since && members.some((m) => m.id === f.memberId))
  const contacted = new Set(recentFollow.map((f) => f.memberId))
  const pending = fl.filter((x) => !contacted.has(x.m.id))
  const route = scope === 'admin' ? 'a-member' : 's-member'
  return (
    <>
      <TopBar title="متابعة الخدمة" back sub={scope === 'admin' ? (sc.general ? 'كل الأسر' : R.familyName(s, sc.families[0])) : `${me.name.split(' ')[0]} — ${classes.length} ${classes.length > 1 ? 'فصول' : 'فصل'}`} />
      <div className="scroll-area">
        <p className="tiny mute" style={{ marginBottom: 10 }}>دي متابعة رعوية للحضور والافتقاد. مفيش ترتيب للأفراد، والتوكن مش مقياس لقيمة حد.</p>
        {scope === 'admin' && fams.length > 1 && <Chips label="الأسرة" value={fam} onChange={setFam} items={[{ id: 'all', label: 'كل الأسر' }, ...fams.map((f) => ({ id: f.id, label: f.name }))]} />}
        {!ready ? <SectionLoader label="بنجهّز إحصائيات الحضور" rows={4} /> : members.length === 0 ? <Empty icon={<Users size={28} />} title="مفيش مخدومين في النطاق ده" /> : <>
          <div className="kpis" style={{ marginTop: 10 }}>
            <div className="kpi"><div className="v">{counted()}%</div><div className="l">أسبوعهم اتحسب ({R.weekRequired()} من 3)</div></div>
            <div className="kpi"><div className="v">{fl.length}</div><div className="l">محتاجين افتقاد</div></div>
            <div className="kpi"><div className="v">{recentFollow.length}</div><div className="l">افتقاد آخر أسبوعين</div></div>
            <div className="kpi"><div className="v">{pending.length}</div><div className="l">لسه ما اتفقدوش</div></div>
          </div>
          <Section title="الحضور الأسبوع اللي فات">
            <div className="grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
              {[{ b: 1, t: 'العشية' }, { b: 2, t: 'الاجتماع' }, { b: 4, t: 'القداس' }].map((x) => <div key={x.b} className="card flat" style={{ padding: 12, textAlign: 'center' }}><Church size={18} className="pri" /><div className="num" style={{ fontSize: 22, fontWeight: 800 }}>{pct(x.b)}%</div><div className="tiny mute">{x.t}</div></div>)}
            </div>
          </Section>
          {shown.length > 1 && <Section title={scope === 'admin' ? 'الحضور حسب الفصل (مجمّع)' : 'فصولي'}>
            <div className="card"><HBars rows={shown.map((c) => ({ label: c.short, value: counted(members.filter((m) => m.classId === c.id)) }))} /><p className="tiny mute" style={{ marginTop: 6 }}>نسبة المخدومين اللي أسبوعهم اتحسب. الهدف نعرف فين محتاجين دعم، مش مقارنة.</p></div>
          </Section>}
          <Section title="محتاجين افتقاد" action={<span className="tiny mute">الأطول غياب الأول</span>}>
            {pending.length === 0 ? <Empty icon={<CircleCheck size={26} />} title="كل اللي محتاجين اتفقدوا" /> :
              <div className="list">{pending.slice(0, 15).map((x) => <Row key={x.m.id} icon={<Avatar name={x.m.name} hue={x.m.hue} src={x.m.photo} size={36} />} title={x.m.name} sub={`${s.classes.find((c) => c.id === x.m.classId)?.short} — ${x.a ? `غياب ${x.a} أسابيع` : 'بيحضر قليل'} — ${x.last ? 'آخر افتقاد ' + R.fmtDate(x.last.at) : 'ما اتفقدش'}`} end={<Badge tone={x.prio === 3 ? 'err' : 'warn'}>{x.prio === 3 ? 'مصعّد' : 'مهم'}</Badge>} onClick={() => nav.go(route, x.m.id)} />)}</div>}
          </Section>
          <Section title="آخر افتقاد">
            {recentFollow.length === 0 ? <Empty icon={<HeartHandshake size={26} />} title="مفيش افتقاد آخر أسبوعين" /> :
              <div className="list">{recentFollow.slice(0, 8).map((f) => { const m = s.members.find((x) => x.id === f.memberId)!; return <Row key={f.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={34} />} title={m.name} sub={`${R.fmtDate(f.at)} — ${s.staff.find((x) => x.id === f.by)?.name ?? ''}`} end={<Clock3 size={16} className="mute" />} /> })}</div>}
          </Section>
          {scope === 'admin' && fams.length > 1 && fam === 'all' && <Section title="الأسر">
            <div className="list">{fams.map((f) => { const ms = s.members.filter((m) => m.active && s.classes.find((c) => c.id === m.classId)?.familyId === f.id); return <Row key={f.id} icon={<Img src={f.logo} className="thumb" style={{ width: 36, height: 36, borderRadius: '50%' }} />} title={f.name} sub={`${ms.length} مخدوم — ${counted(ms)}% أسبوعهم اتحسب — ${followList(s, ms).length} محتاجين افتقاد`} onClick={() => setFam(f.id)} /> })}</div>
          </Section>}
        </>}
      </div>
    </>
  )
}

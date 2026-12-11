import type React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { UserCog, KeyRound, Send, BookOpen, Radio, ScanLine, UserPlus, HeartHandshake, Ticket, Users, CalendarDays, CircleCheck, CircleX, Clock3, Copy, WifiOff, RefreshCw, Plus, Phone, Trophy, ChartColumn, Bell, Info, LogOut, Palette, TriangleAlert, Lock, MessageSquareText, Church, Keyboard, UserX, Pencil, UserCheck, ClipboardCheck, Network, Shield } from 'lucide-react'
import { useCritical } from '../critical'
import { useStore } from '../store'
import { AddressCard } from './ops'
import { useNav, TopBar } from '../App'
import { ProfileActions, ReadingPanel, PracticeSummary, WithdrawalsPanel, AssignmentsPanel, AccountActivity, MemberAudit, accessOf } from './profile'
import { useUI, Avatar, Badge, StatusBadge, Bar, Section, Empty, Row, IconTile, Seg, Chips, SearchBox, Field, Switch, Warn, Stepper, HBars } from '../ui'
import { InputActionGroup, SmartSelect, FormField, ResponsiveChipGroup } from '../ds'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as C from '../engine/comp'
import type { Member, Session, SessionType } from '../types'
import { TxRow } from './member'
import { MemberForm, AccountPanel, BookFlow, PaymentList } from './manage'
import { ShieldCheck } from 'lucide-react'
import { canOpen } from '../engine/perm'
import { EditImage } from '../imaging'
import { OrgBanner, OrgTree } from '../brand'
import { ContextSwitcher, OrgHistory } from './org'
import { CorrectionForm, AttendanceHistory, ClassAdminCard } from './org2'
import { ExceptionPanel } from './exc'
import { ServiceCare } from './care'
import { SectionLoader, useWarm, Spinner } from '../loading'
import { sound } from '../sound'
import { Img } from '../ui'

export function useMyClass() {
  const { s, me } = useStore()
  const mine = R.staffClasses(s, s.userId)
  const classId = me.classId && mine.includes(me.classId) ? me.classId : mine[0] ?? me.classId ?? s.classes[0].id
  const cls = s.classes.find((c) => c.id === classId)!
  const all = s.members.filter((m) => m.classId === classId)
  const members = all.filter((m) => m.active)
  return { cls, members, classId, all }
}
export const lastSeen = (m: Member) => { const w = R.lastAttendanceWeek(m.weeks); return w < 0 ? 'ما حضرش السنة دي' : w === 0 ? 'الأسبوع ده' : w === 1 ? 'الأسبوع اللي فات' : `من ${w} أسابيع` }
export function followList(st: ReturnType<typeof useStore>['s'], members: Member[]) {
  return members.map((m) => {
    const a = R.absentWeeks(m.weeks)
    const last = st.followups.filter((f) => f.memberId === m.id).sort((x, y) => y.at.localeCompare(x.at))[0]
    const pct = R.attendancePct(m.weeks, { vespers: true, meeting: true, liturgy: true }, 4)
    const sw = R.cfgFor(st, m.classId, 'followServantWeeks'); const aw = R.cfgFor(st, m.classId, 'followAdminWeeks')
    const stalled = a < sw && pct <= 25
    const prio = a >= aw ? 3 : a >= sw ? 2 : stalled ? 1 : 0
    return { m, a, last, prio, pct }
  }).filter((x) => x.prio > 0).sort((x, y) => y.prio - x.prio || y.a - x.a)
}
const TYPE_LABEL: Record<SessionType, string> = { vespers: 'العشية', meeting: 'الاجتماع', liturgy: 'القداس', event: 'حدث' }

/* ===== Home ===== */
function Home() {
  const st = useStore(); const { s, me } = st; const nav = useNav(); const ui = useUI()
  const { cls, members, classId } = useMyClass()
  const open = s.sessions.filter((x) => x.classId === classId && x.status === 'open')
  const todayAtt = s.attendance.filter((a) => open.some((o) => o.id === a.sessionId)).length
  const fl = followList(s, members)
  const weekPct = members.length ? Math.round((members.filter((m) => R.weekCounted(m.weeks[m.weeks.length - 2])).length / members.length) * 100) : 0
  const recent = s.attendance.filter((a) => members.some((m) => m.id === a.memberId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4)
  const evs = s.events.filter((e) => e.status === 'open').slice(0, 2)
  return (
    <>
      <TopBar title={cls.name} sub={`أهلًا ${me.name.split(' ')[0]} — ${R.familyName(s, cls.familyId)}`} end={st.can('accounts.class') ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'إضافة مخدوم', body: <MemberForm /> })}><UserPlus size={16} /> إضافة مخدوم</button> : undefined} />
      <div className="scroll-area">
        <ContextSwitcher />
        <div style={{ marginBottom: 12 }}><OrgBanner sub={cls.name} /></div>
        <div className="wallet" style={{ paddingBottom: 18 }}>
          <div className="sub">حضور النهارده</div>
          <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><span className="amt">{todayAtt}</span><span>من {members.length}</span></div>
          <div className="wbar" style={{ marginTop: 10 }}><i style={{ width: (members.length ? (todayAtt / members.length) * 100 : 0) + '%' }} /></div>
          <div className="split"><div><b>{members.length}</b><span>في الفصل</span></div><div><b>{weekPct}%</b><span>اتحسب الأسبوع اللي فات</span></div><div><b>{open.length}</b><span>جلسة مفتوحة</span></div></div>
        </div>
        {R.approvalItems(s, me.id).length > 0 && <button className="scan-result info" style={{ border: 0, textAlign: 'start', alignItems: 'center', width: '100%', marginTop: 12 }} onClick={() => nav.go('s-approvals')}><ShieldCheck size={20} /><div className="grow small"><b>{new Set(R.approvalItems(s, me.id).map((x) => x.booking.id)).size} حجوزات وتحويلات</b> مستنية اعتمادك</div></button>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8, marginTop: 12 }}>
          {[{ i: <ScanLine size={22} />, t: 'امسح الحضور', r: 's-attend' }, { i: <HeartHandshake size={22} />, t: `الافتقاد (${fl.filter((x) => x.prio >= 2).length})`, r: 's-follow' }, { i: <Ticket size={22} />, t: 'حجوزات الفصل', r: 's-bookings' }, { i: <ChartColumn size={22} />, t: 'متابعة الخدمة', r: 's-care' }, { i: <Users size={22} />, t: 'تفاصيل الفصل', r: 's-class' }, { i: <Trophy size={22} />, t: 'المسابقات', r: 'c-home' }].filter((q) => canOpen('servant', q.r)).map((q) => (
            <button key={q.r} className="card flat row" style={{ padding: 14, borderRadius: 18 }} onClick={() => nav.go(q.r)}><span className="pri">{q.i}</span><b className="small">{q.t}</b></button>
          ))}
        </div>
        <ClassAdminCard />
        <ServantCompCard />
        {fl.length > 0 && <Section title="محتاجين افتقاد" action={<button className="link" onClick={() => nav.go('s-follow')}>الكل</button>}>
          <div className="list">{fl.slice(0, 3).map((x) => <Row key={x.m.id} icon={<Avatar name={x.m.name} hue={x.m.hue} src={x.m.photo} />} title={x.m.name} sub={x.a ? `غياب ${x.a} أسابيع — ${x.last ? 'آخر افتقاد ' + R.fmtDate(x.last.at) : 'ما اتفقدش لسه'}` : 'بيحضر قليل الشهر ده'} end={<Badge tone={x.prio === 3 ? 'err' : x.prio === 2 ? 'warn' : 'mute'}>{x.prio === 3 ? 'وصل للأمين' : x.prio === 2 ? 'مهم' : 'متابعة'}</Badge>} onClick={() => nav.go('s-member', x.m.id)} />)}</div>
        </Section>}
        <Section title="الجلسات المفتوحة">
          {open.length ? <div className="list">{open.map((o) => <Row key={o.id} icon={<IconTile tone="gold"><Church size={20} /></IconTile>} title={o.title} sub={`${o.start}–${o.end}`} end={<button className="btn sm pri" onClick={() => nav.go('s-attend', o.id)}>افتح الماسح</button>} />)}</div> : <Empty title="مفيش جلسة مفتوحة" action={<button className="btn sm pri" onClick={() => nav.go('s-attend')}>افتح جلسة</button>} />}
        </Section>
        <Section title="آخر نشاط">
          <div className="list">{recent.map((a) => { const m = s.members.find((x) => x.id === a.memberId)!; return <Row key={a.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={36} />} title={m.name} sub={`${R.fmtTime(a.at)} — ${a.manual ? 'يدوي: ' + a.reason : a.offline ? 'اتبعت بعد رجوع النت' : 'بالكود'}`} end={<span className="num okc" style={{ fontWeight: 700 }}>{a.tokens ? '+' + a.tokens : '0'}</span>} /> })}</div>
        </Section>
        <Section title="أحداث جاية"><div className="list">{evs.map((e) => <Row key={e.id} icon={<IconTile><CalendarDays size={20} /></IconTile>} title={e.title} sub={R.fmtDate(e.date, true)} onClick={() => nav.go('s-bookings', e.id)} />)}</div></Section>
      </div>
    </>
  )
}

/* ===== Members ===== */
function Members() {
  const ready = useWarm()
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI(); const { members, cls, all, classId } = useMyClass()
  const [q, setQ] = useState(''); const [f, setF] = useState<'all' | 'follow' | 'regular' | 'off'>('all')
  const list = (f === 'off' ? all.filter((m) => !m.active) : members).filter((m) => m.name.includes(q.trim())).filter((m) => f === 'all' || f === 'off' || (f === 'follow' ? R.absentWeeks(m.weeks) >= 3 : R.streak(m.weeks) >= s.config.streakWeeks.streak4))
  const canAdd = st.can('accounts.class')
  return (
    <>
      <TopBar title="أولادي" sub={`${cls.name} — ${members.length}`} end={canAdd ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'إضافة مخدوم', body: <MemberForm /> })}><UserPlus size={16} /> إضافة مخدوم</button> : undefined} />
      <div className="scroll-area">
        <ContextSwitcher />
        <SearchBox id="ms" value={q} onChange={setQ} placeholder="دوّر بالاسم" />
        <div style={{ marginTop: 10 }}><Chips label="فلتر" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل' }, { id: 'follow', label: 'محتاجين افتقاد' }, { id: 'regular', label: `سلسلة ${R.weeksWord(s.config.streakWeeks.streak4)}+` }, ...(all.length > members.length ? [{ id: 'off' as const, label: 'متوقفين', count: all.length - members.length }] : [])]} /></div>
        {!ready ? <SectionLoader label="بنحمّل أولادك" /> : list.length === 0 ? <Empty title={q ? 'مفيش نتايج' : 'مفيش حد هنا'} text={q ? 'جرّب اسم تاني' : undefined} action={canAdd && !q ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'إضافة مخدوم', body: <MemberForm /> })}><UserPlus size={16} /> أضف مخدوم</button> : undefined} /> : <div className="list" style={{ marginTop: 8 }}>
          {list.map((m) => { const w = R.wallet(s.ledger, s.withdrawals, m.id); const a = R.absentWeeks(m.weeks); const pct = R.attendancePct(m.weeks, { vespers: true, meeting: true, liturgy: true }, 12)
            return <Row key={m.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} />} title={<span>{m.name} {!m.active && <Badge tone="err">متوقف</Badge>}{m.active && m.mustChange && <Badge tone="warn">لسه ما دخلش</Badge>}</span>} sub={`آخر حضور ${lastSeen(m)} — حضور ${pct}%`} end={<div style={{ textAlign: 'end' }}><div className="num" style={{ fontWeight: 700 }}>{R.n(w.available)}</div>{a >= 3 ? <Badge tone={a >= 4 ? 'err' : 'warn'}>غياب {a}</Badge> : <span className="tiny mute">توكن</span>}</div>} onClick={() => nav.go('s-member', m.id)} /> })}
        </div>}
        <p className="tiny mute" style={{ marginTop: 10, display: 'flex', gap: 6 }}><Lock size={14} /> بتشوف فصلك بس.</p>
      </div>
    </>
  )
}

function MemberBookings({ memberId }: { memberId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const m = s.members.find((x) => x.id === memberId)!
  const mine = s.bookings.filter((b) => b.memberId === memberId && !['cancelled', 'refunded'].includes(b.status))
  const open = s.events.filter((e) => e.status === 'open' && st.today <= e.deadline && !mine.some((b) => b.eventId === e.id))
  const canBook = st.can('bookings.onbehalf') && m.active
  return (
    <Section title="الحجوزات">
      <div className="stack" style={{ gap: 8 }}>
        {mine.map((b) => { const e = s.events.find((x) => x.id === b.eventId)!; return <details key={b.id} className="card" style={{ padding: 12 }}><summary className="row between" style={{ cursor: 'pointer', listStyle: 'none' }}><span><b className="small">{e.title}</b><div className="tiny mute">{R.n(b.tokens)} توكن + {R.n(b.cashDue)} جنيه — اتأكد {R.n(b.cashPaid)}{b.approval === 'pending' ? ' — مستني اعتماد' : ''}</div></span><StatusBadge s={b.status} /></summary><div style={{ marginTop: 8 }}><PaymentList b={b} />{!b.payments.length && <p className="tiny mute">لسه مفيش دفعات.</p>}</div></details> })}
        {!mine.length && <p className="small mute" style={{ margin: 0 }}>مفيش حجوزات حالية.</p>}
        {canBook && open.length > 0 && <div className="row wrap" style={{ gap: 8 }}>{open.map((e) => <button key={e.id} className="btn sm sec" onClick={() => ui.sheet({ title: `حجز ${e.title} لـ ${m.name.split(' ')[0]}`, body: <BookFlow eventId={e.id} memberId={m.id} onDone={() => ui.closeSheet()} /> })}><Ticket size={15} /> احجز له: {e.title.replace('رحلة ', '')}</button>)}</div>}
      </div>
    </Section>
  )
}

const PROFILE_TABS: [string, string][] = [['all', 'الكل'], ['basic', 'البيانات'], ['account', 'الحساب'], ['attendance', 'الحضور والتصحيحات'], ['wallet', 'المحفظة'], ['bookings', 'الحجوزات والمدفوعات'], ['exceptions', 'الاستثناءات'], ['pastoral', 'الرعاية'], ['reading', 'خطط القراءة'], ['learning', 'القراءة والمسابقات'], ['practice', 'التدريب'], ['history', 'السجل']]
function CorrectionsPanel({ memberId }: { memberId: string }) {
  const { s } = useStore()
  const cs = s.corrections.filter((c) => c.memberId === memberId).slice(0, 10); const rc = s.reconciles.filter((r) => r.memberId === memberId).slice(0, 10)
  if (!cs.length && !rc.length) return null
  return <Section title="تصحيحات الحضور والتسويات"><div className="list">
    {cs.map((c) => <Row key={c.id} title={<span className="small">{c.type} — {c.reason}</span>} sub={`${c.at.replace('T', ' ').slice(0, 16)} — ${c.status === 'applied' ? 'اتطبق' : c.status === 'rejected' ? 'اترفض' : 'مستني'}`} />)}
    {rc.map((r) => <Row key={r.id} title={<span className="small">تسوية {r.amount} توكن (اتعكس {r.applied})</span>} sub={`${r.status === 'open' ? 'مفتوحة' : 'اتقفلت'} — ${r.why}`} />)}
  </div></Section>
}
function LearningPanel({ memberId }: { memberId: string }) {
  const { s } = useStore()
  const plans = s.plans.map((p) => { const done = s.planProgress.filter((x) => x.planId === p.id && x.memberId === memberId); return { p, done: done.length, ok: done.filter((x) => x.correct !== false).length } }).filter((x) => x.done)
  const daily = s.attempts.filter((a) => a.memberId === memberId && a.submittedAt).slice(-8).reverse()
  const live = s.live.filter((c) => c.status === 'published' && c.results?.some((r) => r.memberId === memberId)).slice(0, 6)
  return <Section title="خطط القراءة والمسابقات"><div className="list" aria-label="القراءة والمسابقات">
    {plans.map(({ p, done, ok }) => <Row key={p.id} title={<span className="small">{p.title}</span>} sub={`خلص ${done} من ${p.items.length} — صح ${ok}`} />)}
    {daily.map((a) => <Row key={a.id} title={<span className="small">مسابقة يومية — {s.competitions.find((c) => c.id === a.compId)?.title ?? ''}</span>} sub={`${a.correct ?? 0} صح${a.reward ? ` — ${a.reward} توكن` : ''}`} />)}
    {live.map((c) => { const r = c.results!.find((x) => x.memberId === memberId)!; return <Row key={c.id} title={<span className="small">مباشرة — {c.title}</span>} sub={`${r.correct} صح${r.winner ? ' — فاز' : ''} (للمسابقة دي بس)`} /> })}
    {!plans.length && !daily.length && !live.length && <span className="tiny mute">مفيش مشاركات لسه.</span>}
    <span className="tiny mute">من غير ترتيب دائم ولا تصنيف للمخدوم.</span>
  </div></Section>
}
export function MemberProfile({ id, scope }: { id?: string; scope: 'servant' | 'admin' }) {
  const [tab, setTab] = useState('all')
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const m = s.members.find((x) => x.id === id)
  if (!m) return <><TopBar title="ملف مخدوم" back /><Empty title="المخدوم ده مش موجود" /></>
  if (scope === 'admin' && !R.memberInScope(s, s.userId, m.id)) return <><TopBar title="ملف مخدوم" back /><div className="denied"><Lock size={32} className="errc" /><h2>المخدوم ده في أسرة تانية</h2><p className="small mute">أمين الأسرة بيشوف أسرته بس. النقل بين الأسر من أمين عام الخدمة.</p></div></>
  if (scope === 'servant' && !R.staffClasses(s, s.userId).includes(m.classId)) return <><TopBar title="ملف مخدوم" back /><div className="denied"><Lock size={32} className="errc" /><h2>المخدوم ده مش في فصلك</h2><p className="small mute">خادم الفصل بيشوف أولاد فصله بس.</p></div></>
  const w = R.wallet(s.ledger, s.withdrawals, m.id)
  const cls = s.classes.find((c) => c.id === m.classId)!
  // pastoral notes stay with the class/family they were written in unless sharing was approved on transfer
  const myCls = R.scopeOf(s, s.userId).classes
  const allFus = s.followups.filter((f) => f.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at))
  const fus = allFus.filter((f) => !f.classId || myCls.includes(f.classId) || m.shareFollowups || R.scopeOf(s, s.userId).general)
  const hiddenFus = allFus.length - fus.length
  const txs = s.ledger.filter((t) => t.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, scope === 'admin' ? 30 : 10)
  const a = R.absentWeeks(m.weeks)
  const show = (k: string) => tab === 'all' || tab === k
  const acc = accessOf(s, m.id)
  const follow = () => ui.sheet({ title: 'تم الافتقاد', body: <FollowForm memberId={m.id} /> })
  return (
    <>
      <TopBar title="ملف مخدوم" back />
      <div className="scroll-area">
        <div className="card row" style={{ gap: 14 }}><EditImage imgKey={'member:' + m.id} title={'صورة ' + m.name} name={m.name} hue={m.hue}><Avatar name={m.name} hue={m.hue} src={m.photo} size={60} /></EditImage><div className="grow"><b style={{ fontSize: 18 }}>{m.name}</b><div className="small mute">{cls.name}</div>{m.deletionRequested && <Badge tone="err">طلب حذف حساب</Badge>}</div>
          <button className="icon-btn" aria-label="اتصال" onClick={() => ui.sheet({ title: 'اتصال', body: <div className="stack"><p>رقم ولي الأمر: <b className="num ltr">{m.guardianPhone ?? 'مش متسجل'}</b></p><p className="tiny mute">في النموذج مفيش اتصال حقيقي. اكتب الرقم على موبايلك.</p></div> })}><Phone size={20} /></button></div>
        <div className="kpis" style={{ marginTop: 12 }}>
          {acc.fin && <div className="kpi"><div className="v">{R.n(w.available)}</div><div className="l">توكن متاح</div></div>}
          <div className="kpi"><div className="v">{R.attendancePct(m.weeks, { vespers: true, meeting: true, liturgy: true }, 12)}%</div><div className="l">حضور 12 أسبوع</div></div>
          <div className="kpi"><div className="v">{R.streak(m.weeks)}</div><div className="l">أسابيع ورا بعض</div></div>
          <div className="kpi"><div className="v" style={{ color: a >= 3 ? 'var(--err)' : undefined }}>{a}</div><div className="l">أسابيع غياب متتالية</div></div>
        </div>
        <ProfileActions m={m} onEdit={() => ui.sheet({ title: 'تعديل بيانات ' + m.name, body: <MemberForm id={m.id} /> })} onFollow={follow} onException={() => setTab('exceptions')} />
        {m.graduated && <Warn tone="info">متخرّج من {R.fmtDate(m.graduated)}. الحساب والتوكن والتاريخ محفوظين.</Warn>}
        <div className="chips" role="tablist" aria-label="أقسام ملف المخدوم" style={{ flexWrap: 'wrap', marginTop: 10 }}>{PROFILE_TABS.map(([k, l]) => <button key={k} role="tab" className="chip" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
        {show('basic') && <Section title="البيانات الأساسية"><div className="card stack" style={{ gap: 3 }} aria-label="البيانات الأساسية">
          <span className="small">الاسم: <b>{m.name}</b></span><span className="small">الفصل: {cls.name} — {s.org.families.find((f) => f.id === cls.familyId)?.name ?? ''}</span>
          <span className="small">ولي الأمر: {m.guardianName ?? '—'} {m.guardianPhone ? <span className="num ltr">{m.guardianPhone}</span> : ''}</span>
          <span className="small">موبايل المخدوم: {m.phone ? <span className="num ltr">{m.phone}</span> : '—'}</span>
          <span className="small">حالة الحساب: {m.suspended ? 'موقوف' : m.active ? 'نشط' : 'متوقف'}{m.lastLoginAt ? ' — آخر دخول ' + m.lastLoginAt.replace('T', ' ').slice(0, 16) : ''}</span>
        </div></Section>}
        {show('basic') && <AssignmentsPanel m={m} />}
        {show('bookings') && acc.fin && <MemberBookings memberId={m.id} />}
        {show('account') && <AccountPanel id={m.id} />}
        {show('account') && <AccountActivity m={m} />}
        {show('attendance') && <AttendanceHistory memberId={m.id} />}
        {show('attendance') && <CorrectionsPanel memberId={m.id} />}
        {show('exceptions') && <ExceptionPanel memberId={m.id} />}
        {show('basic') && <Section title="العنوان"><AddressCard m={m} /></Section>}
        {show('account') && st.can('accounts.view') && <button className="btn sec block" style={{ marginTop: 8 }} onClick={() => nav.go('k-accounts', m.id)}><UserCog size={16} /> إدارة الحساب (الدعوة وكلمة السر)</button>}
        {show('history') && <OrgHistory personId={m.id} />}
        {show('history') && <MemberAudit m={m} />}
        {show('reading') && <ReadingPanel m={m} onFollow={follow} />}
        {show('practice') && <PracticeSummary m={m} />}
        {show('learning') && <LearningPanel memberId={m.id} />}
        {show('attendance') && <Section title="الحضور آخر 12 أسبوع">
          <div className="card">{[{ b: 1, t: 'العشية' }, { b: 2, t: 'الاجتماع' }, { b: 4, t: 'القداس' }].map((r) => (
            <div key={r.b} className="row" style={{ marginBottom: 6 }}><span className="small" style={{ width: 62 }}>{r.t}</span><div className="grow" style={{ display: 'grid', gridTemplateColumns: 'repeat(12,minmax(0,1fr))', gap: 3 }}>{m.weeks.slice(-12).map((x, i) => <span key={i} style={{ height: 18, borderRadius: 4, background: x & r.b ? 'var(--pri)' : 'var(--line)' }} />)}</div></div>
          ))}<div className="row between tiny mute"><span>من 12 أسبوع</span><span>الأسبوع ده</span></div></div>
        </Section>}
        {show('pastoral') && acc.pastoral && <Section title="الافتقاد" action={<button className="btn sm pri" onClick={() => ui.sheet({ title: 'تم الافتقاد', body: <FollowForm memberId={m.id} /> })}><Plus size={16} /> سجّل افتقاد</button>}>
          {fus.length ? <div className="list">{fus.map((f) => <Row key={f.id} icon={<IconTile tone="ok"><MessageSquareText size={18} /></IconTile>} title={<span className="small" style={{ fontWeight: 500 }}>{f.note}</span>} sub={`${R.fmtDateTime(f.at)} — ${s.staff.find((x) => x.id === f.by)?.name ?? ''} — ${{ call: 'مكالمة', visit: 'زيارة', message: 'رسالة', church: 'في الكنيسة' }[f.channel]}${f.edits?.length ? ` — اتعدّلت ${f.edits.length} مرة` : ''}`} end={(f.by === s.userId || (s.role === 'admin' && R.memberInScope(s, s.userId, m.id))) ? <button className="btn sm ghost" aria-label="تعديل الملاحظة" onClick={() => ui.sheet({ title: 'تعديل ملاحظة الافتقاد', body: <FollowEdit id={f.id} note={f.note} /> })}><Pencil size={14} /></button> : undefined} />)}</div> : <Empty icon={<HeartHandshake size={26} />} title="مفيش افتقاد مسجل" />}
          <p className="tiny mute" style={{ marginTop: 6, display: 'flex', gap: 6 }}><Lock size={14} /> الملاحظات سرية: خدام الفصل والأمين بس.{hiddenFus > 0 ? ` فيه ${hiddenFus} ملاحظات من فصل سابق مش ظاهرة لك.` : ''}</p>
        </Section>}
        {show('wallet') && acc.fin && <WithdrawalsPanel m={m} />}
        {show('wallet') && acc.fin && <Section title="التوكن">
          <div className="list">{txs.map((t) => <TxRow key={t.id} t={t} onClick={scope === 'admin' && t.kind === 'earn' && !t.reversedBy ? () => ui.sheet({ title: 'حركة عكسية', body: <ReverseForm txId={t.id} /> }) : undefined} />)}</div>
          {scope === 'admin' && <p className="tiny mute" style={{ marginTop: 6 }}>اضغط على حركة كسب علشان تعمل لها حركة عكسية. الدفتر ما بيتمسحش منه حاجة.</p>}
        </Section>}
        {scope === 'admin' && <button className="btn sec block" style={{ marginTop: 12 }} onClick={() => nav.go('a-service')}>كل المخدومين</button>}
      </div>
    </>
  )
}
function ReverseForm({ txId }: { txId: string }) {
  const st = useStore(); const ui = useUI(); const [reason, setReason] = useState('')
  const t = st.s.ledger.find((x) => x.id === txId)!
  return <div className="stack"><p className="small">هتتعمل حركة جديدة بـ <b className="num">−{t.amount}</b> والحركة الأصلية هتفضل في الدفتر.</p><Field label="السبب" id="rv"><input id="rv" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلًا: تسجيل مكرر" /></Field><button className="btn danger" onClick={() => { const r = st.reverseTx(txId, reason); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>اعمل حركة عكسية</button></div>
}
function ReasonForm2({ onRun }: { onRun: (r: string) => { ok: boolean; msg: string } }) {
  const ui = useUI(); const [r, setR] = useState('')
  return <div className="stack"><Field label="السبب" id="rq-r"><input id="rq-r" className="input" value={r} onChange={(e) => setR(e.target.value)} /></Field><button className="btn pri" onClick={() => { const x = onRun(r); ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) ui.closeSheet() }}>تأكيد</button></div>
}
function FollowEdit({ id, note: n0 }: { id: string; note: string }) {
  const st = useStore(); const ui = useUI(); const [note, setNote] = useState(n0); const [why, setWhy] = useState('')
  return <div className="stack"><Field label="الملاحظة" id="fe-n"><textarea id="fe-n" className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field><Field label="سبب التعديل" id="fe-w"><input id="fe-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field><button className="btn pri" disabled={why.trim().length < 3} onClick={() => { const r = st.editFollowUp(id, note, why); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ — النص القديم هيفضل في السجل</button></div>
}
export function FollowForm({ memberId }: { memberId: string }) {
  const st = useStore(); const ui = useUI()
  const [note, setNote] = useState(''); const [ch, setCh] = useState<'call' | 'visit' | 'message' | 'church'>('call')
  return (
    <div className="stack">
      <p className="small mute">{st.s.members.find((m) => m.id === memberId)?.name}</p>
      <Seg label="طريقة الافتقاد" value={ch} onChange={setCh} items={[{ id: 'call', label: 'مكالمة' }, { id: 'visit', label: 'زيارة' }, { id: 'message', label: 'رسالة' }, { id: 'church', label: 'في الكنيسة' }]} />
      <Field label="ملاحظة قصيرة" id="fn"><textarea id="fn" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="اتكلمت معاه؟ محتاج إيه؟" /></Field>
      <button className="btn pri" onClick={() => { const r = st.followUp(memberId, note, ch); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>تم الافتقاد</button>
    </div>
  )
}

/* ===== Attendance ===== */
function Attend({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const { classId, members, cls } = useMyClass()
  const sessions = s.sessions.filter((x) => x.classId === classId)
  const open = sessions.filter((x) => x.status === 'open')
  const active = sessions.find((x) => x.id === param) ?? open[0]
  if (active && active.status === 'open') return <Scanner ses={active} />
  const upcoming = sessions.filter((x) => x.status === 'scheduled').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const closed = sessions.filter((x) => x.status === 'closed').sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start)).slice(0, 6)
  const countFor = (x: Session) => { const wi = 12 - Math.round(R.daysBetween(x.date + 'T00:00', R.localISO(new Date()).slice(0, 10) + 'T00:00') / 7); const bit = R.SESSION_BIT[x.type]; return members.filter((m) => (m.weeks[Math.max(0, Math.min(12, wi))] ?? 0) & bit).length }
  return (
    <>
      <TopBar title="تسجيل الحضور" sub={cls.name} end={<button className="icon-btn" aria-label="جلسة جديدة" onClick={() => ui.sheet({ title: 'جلسة جديدة', body: <NewSession classId={classId} /> })}><Plus size={20} /></button>} />
      <div className="scroll-area">
        <Empty icon={<ScanLine size={26} />} title="مفيش جلسة مفتوحة دلوقتي" text="المسح بيتم جوه جلسة مفتوحة بس" action={<button className="btn pri" onClick={() => ui.sheet({ title: 'جلسة جديدة', body: <NewSession classId={classId} /> })}><Plus size={18} /> افتح جلسة</button>} />
        <Section title="جاية"><div className="list">{upcoming.map((x) => <Row key={x.id} icon={<IconTile><Clock3 size={18} /></IconTile>} title={x.title} sub={`${R.fmtDate(x.date + 'T00:00', true)}، ${x.start}–${x.end}`} end={<button className="btn sm sec" onClick={() => { const r = st.setSessionStatus(x.id, 'open'); ui.toast(r.msg); nav.go('s-attend', x.id) }}>افتحها</button>} />)}</div></Section>
        <Section title="اللي فاتت"><div className="list">{closed.map((x) => <Row key={x.id} icon={<IconTile tone="ok"><CircleCheck size={18} /></IconTile>} title={x.title} sub={R.fmtDate(x.date + 'T00:00', true)} end={<span className="small num">{countFor(x)} من {members.length}</span>} />)}</div></Section>
      </div>
    </>
  )
}
function NewSession({ classId }: { classId: string }) {
  const st = useStore(); const ui = useUI(); const nav = useNav()
  const [type, setType] = useState<SessionType>('meeting'); const [date, setDate] = useState(st.today.slice(0, 10)); const [start, setStart] = useState('18:00'); const [end, setEnd] = useState('20:30')
  return (
    <div className="stack">
      <Seg label="نوع الجلسة" value={type} onChange={setType} items={[{ id: 'vespers', label: 'عشية' }, { id: 'meeting', label: 'اجتماع' }, { id: 'liturgy', label: 'قداس' }, { id: 'event', label: 'حدث' }]} />
      <Field label="اليوم" id="sd"><input id="sd" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <div className="row"><div className="grow"><Field label="من" id="s1"><input id="s1" type="time" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field></div><div className="grow"><Field label="لحد" id="s2"><input id="s2" type="time" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field></div></div>
      <p className="tiny mute">{type === 'meeting' ? `الاجتماع: المسح لحد ${st.s.config.meetingCutoff} بـ ${st.s.config.values.meeting} توكن، وبعدها بـ ${st.s.config.values.meeting_late}. التطبيق بيحسبها لوحده.` : type === 'event' ? 'حضور الحدث بيتسجل بالكود والتوكن حسب الحدث.' : `${st.s.config.values[type as 'vespers']} توكن، مرة في الأسبوع.`}</p>
      <button className="btn pri" onClick={() => { const r = st.createSession({ type, date, start, end, classId }); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) { ui.closeSheet(); nav.go('s-attend', r.data) } }}>{date === st.today.slice(0, 10) ? 'افتح الجلسة' : 'جدول الجلسة'}</button>
    </div>
  )
}
type ScanState = { kind: string; msg: string; member?: string; tokens?: number; bonus?: number } | null
function Scanner({ ses }: { ses: Session }) {
  useCritical('scan-' + ses.id, ses.status === 'open' ? 'إنت بتسجل حضور' : null)
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const { members } = useMyClass()
  const [res, setRes] = useState<ScanState>(null)
  const [late, setLate] = useState(false)
  const [code, setCode] = useState('')
  const att = s.attendance.filter((a) => a.sessionId === ses.id && a.status !== 'cancelled')
  const cancelled = s.attendance.filter((a) => a.sessionId === ses.id && a.status === 'cancelled')
  const pending = s.offlineQueue.filter((q) => q.sessionId === ses.id)
  const scanned = new Set(att.map((a) => a.memberId))
  const queuedIds = new Set(pending.map((q) => q.memberId ?? q.code.split('-')[1]))
  const notYet = members.filter((m) => !scanned.has(m.id) && !queuedIds.has(m.id))
  const [lastCode, setLastCode] = useState('')
  const [scanning, setScanning] = useState(false)
  // meeting cutoff for this class (family override or global); demo late/early times are derived from it
  const cut = R.cfgFor(s, ses.classId, 'meetingCutoff')
  const shiftT = (mins: number) => { const [h, m] = cut.split(':').map(Number); const t = h * 60 + m + mins; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
  const lateT = shiftT(15); const earlyT = shiftT(-30)
  const doScan = async (c: string) => {
    if (scanning) return
    setLastCode(c); setScanning(true); await new Promise((r) => setTimeout(r, 220)); setScanning(false)
    const r = st.scan(ses.id, c, ses.type === 'meeting' ? { time: late ? lateT : R.localISO(new Date()).slice(11) <= cut ? R.localISO(new Date()).slice(11) : earlyT } : undefined)
    setRes({ kind: r.data?.kind ?? (r.ok ? 'ok' : 'invalid'), msg: r.msg, member: r.data?.member, tokens: r.data?.tokens, bonus: r.data?.bonus })
    sound.play(r.ok ? (r.data?.kind === 'queued' ? 'success' : r.data?.bonus ? 'achievement' : 'scan_ok') : 'scan_fail')
  }
  const other = s.members.find((m) => m.classId !== ses.classId)!
  const tone = (k: string) => (k === 'ok' ? 'ok' : k === 'queued' ? 'info' : k === 'dup' ? 'warn' : 'err')
  const RICON: Record<string, React.ReactElement> = { ok: <CircleCheck size={24} className="okc" />, queued: <WifiOff size={24} style={{ color: 'var(--info)' }} />, dup: <TriangleAlert size={24} className="warnc" /> }
  return (
    <>
      <TopBar title={ses.title} sub={`${ses.start}–${ses.end} — مفتوحة`} back end={<button className="btn sm sec" onClick={() => ui.confirm({ title: 'تقفل الجلسة؟', body: 'بعد القفل مفيش مسح في الجلسة دي.', ok: 'اقفل الجلسة', onOk: () => { const r = st.setSessionStatus(ses.id, 'closed'); ui.toast(r.msg); nav.go('s-attend', 'list') } })}>اقفل</button>} />
      <div className="scroll-area">
        <div className="viewfinder" aria-hidden="true"><div className="vf-frame"><i /><i /><i /><i /><div className="vf-line" /></div><div style={{ position: 'absolute', bottom: 12, color: '#E9D3DC', fontSize: 13 }}>وجّه الكاميرا على كود المخدوم</div></div>
        <div className="row between" style={{ marginTop: 12 }}>
          <div><b className="num" style={{ fontSize: 26 }}>{att.length}</b> <span className="mute small">من {members.length} اتسجلوا</span></div>
          <div className="row small" style={{ gap: 6 }}><span className="mute">محاكاة انقطاع النت</span><Switch label="محاكاة انقطاع النت" on={!s.online} onChange={(v) => st.setOnline(!v)} /></div>
        </div>
        {pending.filter((q) => q.status === 'review').map((q) => <div key={q.id} className="card stack" style={{ gap: 4, marginTop: 8 }} aria-label="مسح محتاج مراجعة">
          <span className="small"><b>محتاج مراجعة:</b> {q.memberId ? s.members.find((m) => m.id === q.memberId)?.name : 'كود مش معروف'} — {q.at.slice(11, 16)}</span>
          <span className="tiny mute">{q.reason}. مش هيتسجل تلقائي.</span>
          <div className="row" style={{ gap: 6 }}>
            {q.memberId && <button className="btn sm pri" onClick={() => ui.sheet({ title: 'قبول بعد المراجعة', body: <ReasonForm2 onRun={(r) => st.reviewOffline(q.id, true, r)} /> })}>اقبل بعد المراجعة</button>}
            <button className="btn sm sec" onClick={() => ui.sheet({ title: 'رفض التسجيل', body: <ReasonForm2 onRun={(r) => st.reviewOffline(q.id, false, r)} /> })}>ارفض</button>
          </div>
        </div>)}
        {pending.some((q) => q.status === 'failed') && <span className="tiny mute">فيه {pending.filter((q) => q.status === 'failed').length} تسجيل هيتعاد إرساله في المزامنة الجاية.</span>}
        {pending.length > 0 && <div className="scan-result info" style={{ marginTop: 10, alignItems: 'center' }}><WifiOff size={20} /><div className="grow small">{pending.length} مسح محفوظين على الموبايل{s.online ? ' ومستنيين يتبعتوا' : ' لحد ما النت يرجع'}</div><button className="btn sm pri" disabled={!s.online} onClick={async () => { await ui.busy(`بنزامن ${pending.length} تسجيل`, 300 + pending.length * 150); const r = st.sync(); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}><RefreshCw size={16} /> مزامنة</button></div>}
        {scanning && <div className="scan-result info" style={{ marginTop: 10, alignItems: 'center' }} role="status"><Spinner /> <span className="small">بنقرا الكود ونسجّل…</span></div>}
        {res && !scanning && <div className={'scan-result ' + tone(res.kind)} style={{ marginTop: 10 }} role="status">
          {(() => { const sm = s.members.find((x) => x.id === res.member); return sm && (res.kind === 'ok' || res.kind === 'dup' || res.kind === 'queued') ? <span style={{ position: 'relative', flex: 'none' }}><Avatar name={sm.name} hue={sm.hue} src={sm.photo} size={52} /><span style={{ position: 'absolute', bottom: -4, insetInlineEnd: -4, background: 'var(--surf)', borderRadius: '50%', lineHeight: 0 }}>{RICON[res.kind]}</span></span> : RICON[res.kind] ?? <CircleX size={24} className="errc" /> })()}
          <div className="grow"><b>{res.kind === 'ok' ? 'اتسجّل' : res.kind === 'queued' ? 'اتحفظ' : res.kind === 'dup' ? 'متسجل قبل كده' : res.kind === 'expired' ? 'كود قديم' : 'ما اتسجلش'}</b><div className="small">{res.msg}</div>
            {res.kind === 'ok' && <div className="small" style={{ marginTop: 2 }}>{res.tokens ? <b className="okc">+{res.tokens} توكن</b> : 'اتسجل الحضور من غير توكن (خد البند ده الأسبوع ده)'}{res.bonus ? <> و<b className="gold"> +{res.bonus} سلسلة الحضور</b></> : null}</div>}
          </div>
        </div>}
        {att.length > 0 && <Section title="سجل الجلسة"><div className="list">{att.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((a) => { const am = s.members.find((x) => x.id === a.memberId)!; return <Row key={a.id} icon={<Avatar name={am.name} hue={am.hue} src={am.photo} size={34} />} title={am.name} sub={`${a.at.slice(11, 16)}${a.manual ? ' — يدوي: ' + (a.reason ?? '') : ''}${a.offline ? ' — من غير نت' : ''}`} end={<b className="num okc">+{a.tokens}</b>} /> })}</div></Section>}
        <Section title="محاكاة المسح" action={ses.type === 'meeting' ? <button className="chip" aria-pressed={late} onClick={() => setLate(!late)}>{late ? `المسح بعد ${R.hm(cut)}` : `المسح قبل ${R.hm(cut)}`}</button> : undefined}>
          <div className="demo-note" style={{ marginBottom: 10 }}>مفيش كاميرا في النموذج. اضغط على مخدوم علشان تمسح الكود بتاعه اللي ظاهر على موبايله دلوقتي.</div>
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {notYet.slice(0, 14).map((m) => <button key={m.id} className="chip row" style={{ gap: 6, paddingInlineStart: 6 }} onClick={() => doScan(R.qrCode(m.id, R.qrWindow(Date.now(), s.config)))}><Avatar name={m.name} hue={m.hue} src={m.photo} size={26} />{m.name.split(' ')[0]}{m.id === 'mar' ? ' ★' : ''}</button>)}
            {notYet.length === 0 && <span className="small mute">الفصل كله اتسجل</span>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8, marginTop: 10 }}>
            <button className="btn sm sec" disabled={!lastCode} onClick={() => doScan(lastCode)}>امسح نفس الكود تاني</button>
            <button className="btn sm sec" onClick={() => doScan(R.qrCode(notYet[0]?.id ?? members[0].id, R.qrWindow(Date.now(), s.config) - 5))}>كود قديم</button>
            <button className="btn sm sec" onClick={() => doScan('PHOTO-1234')}>كود مش صالح</button>
            <button className="btn sm sec" onClick={() => doScan(R.qrCode(other.id, R.qrWindow(Date.now(), s.config)))}>مخدوم من فصل تاني</button>
          </div>
          <InputActionGroup label="إدخال الكود يدوي" style={{ marginTop: 10 }}><input id="pc" className="input ltr num" aria-label="الصق كود" placeholder="أو الصق كود هنا" dir={code ? 'ltr' : 'rtl'} autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" value={code} onChange={(e) => setCode(e.target.value.trim())} onKeyDown={(e) => { if (e.key === 'Enter' && code) doScan(code) }} /><button type="button" className="btn sec" disabled={!code || scanning} onClick={() => code && doScan(code)} aria-label="امسح الكود المكتوب"><Keyboard size={18} /></button></InputActionGroup>
        </Section>
        <button className="btn sec block" style={{ marginTop: 14 }} onClick={() => ui.sheet({ title: 'تسجيل يدوي', body: <ManualForm ses={ses} candidates={notYet} /> })}><UserPlus size={18} /> تسجيل يدوي</button>
        <Section title="اتسجلوا">
          {att.length === 0 ? <Empty title="لسه محدش اتسجل" /> : <div className="list">{[...att].reverse().map((a) => { const m = s.members.find((x) => x.id === a.memberId)!; return <Row key={a.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={36} />} title={m.name} sub={`${R.fmtTime(a.at)}${a.manual ? ' — يدوي: ' + a.reason : ''}${a.offline ? ' — بعد رجوع النت' : ''}`} end={<span className="row" style={{ gap: 6 }}>{a.manual ? <Badge tone="warn">يدوي</Badge> : <span className="num okc" style={{ fontWeight: 700 }}>+{a.tokens}</span>}{a.corrections?.length ? <Badge tone="info">اتصحح</Badge> : null}<button className="btn sm ghost" aria-label={'إلغاء تسجيل حضور ' + m.name} onClick={() => ui.sheet({ title: 'إلغاء تسجيل الحضور', body: <CorrectionForm attId={a.id} type0="cancel" /> })}><UserX size={16} /></button><button className="btn sm ghost" aria-label={'تصحيح حضور ' + m.name} onClick={() => ui.sheet({ title: 'تصحيح الحضور', body: <CorrectionForm attId={a.id} type0="time" /> })}><Pencil size={15} /></button></span>} /> })}</div>}
          <p className="tiny mute" style={{ marginTop: 6 }}>حد اتسجل بالغلط؟ اضغط <UserX size={12} style={{ verticalAlign: -2 }} /> «إلغاء تسجيل الحضور» جنب اسمه. التوكن بتتعكس بحركة مسجلة.</p>
        </Section>
        {cancelled.length > 0 && <Section title={`اتلغى تسجيلهم (${cancelled.length})`}><div className="list">{cancelled.map((a) => { const m = s.members.find((x) => x.id === a.memberId)!; const c = a.corrections?.[a.corrections.length - 1]; return <Row key={a.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={32} />} title={<span className="small" style={{ textDecoration: 'line-through' }}>{m.name}</span>} sub={`${c?.reason ?? ''} — ${s.staff.find((x) => x.id === c?.by)?.name ?? ''}`} end={<Badge tone="mute">اتلغى</Badge>} /> })}</div><p className="tiny mute">لو حضر فعلًا بعد كده، تقدر تسجله تاني عادي.</p></Section>}
      </div>
    </>
  )
}
function ManualForm({ ses, candidates }: { ses: Session; candidates: Member[] }) {
  const st = useStore(); const ui = useUI()
  const REASONS = ['نسي الموبايل', 'الموبايل فاصل شحن', 'مشكلة في الكود', 'سبب تاني'] as const
  const [mid, setMid] = useState(''); const [reason, setReason] = useState<string>('نسي الموبايل'); const [extra, setExtra] = useState(''); const [tried, setTried] = useState(false)
  if (!candidates.length) return <Empty title="الفصل كله اتسجل" />
  const cls = (id: string) => st.s.classes.find((c) => c.id === id)?.short ?? ''
  const items = candidates.map((m) => ({ id: m.id, label: m.name, sub: cls(m.classId), avatar: { name: m.name, hue: m.hue, src: m.photo } }))
  const errMember = tried && !mid ? 'اختار المخدوم الأول' : undefined
  const errReason = tried && reason === 'سبب تاني' && extra.trim().length < 3 ? 'اكتب السبب (3 حروف على الأقل)' : undefined
  return (
    <div className="stack manual-form">
      <FormField label="المخدوم" id="mm" error={errMember}><SmartSelect id="mm" value={mid} onChange={setMid} items={items} title="اختار المخدوم" placeholder="اختار من اللي لسه ما اتسجلوش" searchLabel="دوّر باسم المخدوم" /></FormField>
      <div className="field"><span className="lbl" id="mr-l">السبب (إجباري)</span><ResponsiveChipGroup label="السبب" value={reason} onChange={setReason} items={REASONS.map((x) => ({ id: x, label: x }))} /></div>
      {reason === 'سبب تاني' && <FormField label="اكتب السبب" id="mr" error={errReason}><input id="mr" className="input" value={extra} maxLength={120} onChange={(e) => setExtra(e.target.value)} placeholder="مثلًا: الموبايل اتسرق" /></FormField>}
      <p className="tiny mute">الحضور هيتعلم «يدوي». لو اتكرر لنفس المخدوم كتير، الأمين بيوصله تنبيه.{!st.s.online ? ' إنت دلوقتي من غير نت: التسجيل هيتحفظ على الموبايل ويتبعت مع المزامنة.' : ''}</p>
      <div className="sheet-actions"><AsyncButton className="btn pri block" busy="بنسجّل…" okSound={false} onRun={() => {
        setTried(true)
        if (!mid || (reason === 'سبب تاني' && extra.trim().length < 3)) return { ok: false, msg: !mid ? 'اختار المخدوم الأول' : 'اكتب السبب' }
        return st.manual(ses.id, mid, reason === 'سبب تاني' ? extra.trim() : reason)
      }} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>سجّل الحضور</AsyncButton></div>
    </div>
  )
}

/* ===== Follow-up ===== */
function Follow() {
  const { s } = useStore(); const ui = useUI(); const nav = useNav(); const { members } = useMyClass()
  const fl = followList(s, members)
  const [f, setF] = useState<'all' | 'esc' | 'three' | 'low'>('all')
  const list = fl.filter((x) => f === 'all' || (f === 'esc' ? x.prio === 3 : f === 'three' ? x.prio === 2 : x.prio === 1))
  return (
    <>
      <TopBar title="الافتقاد" />
      <div className="scroll-area">
        <div className="card tint small" style={{ display: 'flex', gap: 10 }}><Info size={18} style={{ flex: 'none' }} className="pri" /><span>غياب {s.config.followServantWeeks} أسابيع بيوصلك هنا، و{s.config.followAdminWeeks} أسابيع بيوصل للأمين كمان. المخدوم مش بتوصله رسالة غياب أوتوماتيك، الافتقاد منك إنت.</span></div>
        <div style={{ marginTop: 12 }}><Chips label="الأولوية" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل', count: fl.length }, { id: 'esc', label: `${R.weeksWord(s.config.followAdminWeeks)} وأكتر`, count: fl.filter((x) => x.prio === 3).length }, { id: 'three', label: '3 أسابيع', count: fl.filter((x) => x.prio === 2).length }, { id: 'low', label: 'حضور قليل', count: fl.filter((x) => x.prio === 1).length }]} /></div>
        {list.length === 0 ? <Empty icon={<HeartHandshake size={26} />} title="مفيش حد محتاج افتقاد هنا" text="ربنا يبارك تعبك" /> : <div className="stack" style={{ marginTop: 8 }}>{list.map((x) => (
          <div key={x.m.id} className="card">
            <div className="row"><Avatar name={x.m.name} hue={x.m.hue} src={x.m.photo} size={46} /><button className="grow" style={{ border: 0, background: 'none', textAlign: 'start', padding: 0 }} onClick={() => nav.go('s-member', x.m.id)}><b>{x.m.name}</b><div className="small mute">{x.a ? `غياب ${x.a} أسابيع ورا بعض` : `حضور ${x.pct}% آخر 4 أسابيع`} — آخر حضور {lastSeen(x.m)}</div></button>
              <Badge tone={x.prio === 3 ? 'err' : x.prio === 2 ? 'warn' : 'mute'}>{x.prio === 3 ? 'وصل للأمين' : x.prio === 2 ? 'أولوية' : 'متابعة'}</Badge></div>
            <div className="small" style={{ marginTop: 10, color: x.last ? 'var(--ink)' : 'var(--mute)' }}>{x.last ? <>آخر افتقاد {R.fmtDate(x.last.at)}: {x.last.note}</> : 'ما اتسجلش افتقاد لسه'}</div>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn sm sec" onClick={() => ui.sheet({ title: 'اتصال', body: <div className="stack"><p>رقم ولي الأمر: <b className="num ltr">0100 000 0000</b> (تجريبي)</p><p className="tiny mute">بعد المكالمة سجّل الافتقاد.</p></div> })}><Phone size={16} /> اتصال</button>
              <button className="btn sm pri grow" onClick={() => ui.sheet({ title: 'تم الافتقاد', body: <FollowForm memberId={x.m.id} /> })}><CircleCheck size={16} /> تم الافتقاد</button>
            </div>
          </div>))}</div>}
      </div>
    </>
  )
}

/* ===== Bookings ===== */
export function BookingsList({ eventId, classId }: { eventId: string; classId?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const e = s.events.find((x) => x.id === eventId)!
  const list = s.bookings.filter((b) => b.eventId === eventId && (!classId || s.members.find((m) => m.id === b.memberId)?.classId === classId)).sort((a, b) => a.at.localeCompare(b.at))
  if (!list.length) return <Empty icon={<Ticket size={26} />} title="مفيش حجوزات" />
  return (
    <div className="list">{list.map((b) => { const m = s.members.find((x) => x.id === b.memberId)!; const left = b.cashDue - b.cashPaid
      return <div key={b.id} className="li" style={{ alignItems: 'flex-start' }}>
        <Avatar name={m.name} hue={m.hue} src={m.photo} size={38} />
        <div className="grow"><div className="t">{m.name}</div><div className="s">{R.fmtDateTime(b.at)}</div>
          <div className="small" style={{ marginTop: 3 }}>{b.status === 'waitlisted' ? `انتظار — هيدفع ${R.n(b.waitTokens ?? 0)} توكن` : b.tokens && b.cashDue ? `${R.n(b.tokens)} توكن + ${R.n(b.cashDue)} كاش` : b.tokens ? `${R.n(b.tokens)} توكن بس` : `${R.n(b.cashDue)} كاش بس`}{b.cashDue > 0 && b.status !== 'waitlisted' ? ` — اتدفع ${R.n(b.cashPaid)}` : ''}</div>
          {left > 0 && ['pending_payment', 'partially_paid'].includes(b.status) && b.deadline && <div className="tiny warnc">المهلة {R.fmtDate(b.deadline)}</div>}
        </div>
        <div style={{ display: 'grid', justifyItems: 'end', gap: 6 }}><StatusBadge s={b.status} />{left > 0 && ['pending_payment', 'partially_paid'].includes(b.status) && (R.canApprove(s, b, s.userId) ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'تسجيل استلام كاش', body: <CashForm bookingId={b.id} /> })}>استلمت كاش</button> : <span className="tiny mute">التحصيل مع {R.collectorName(s, e, m.classId)}</span>)}{b.approval === 'pending' && <Badge tone="warn">مستني اعتماد</Badge>}</div>
      </div> })}</div>
  )
}
function CashForm({ bookingId }: { bookingId: string }) {
  const st = useStore(); const ui = useUI()
  const b = st.s.bookings.find((x) => x.id === bookingId)!; const left = b.cashDue - b.cashPaid
  const [amt, setAmt] = useState(left)
  return (
    <div className="stack" style={{ alignItems: 'stretch' }}>
      <p className="small">{st.s.members.find((m) => m.id === b.memberId)?.name} — باقي <b className="num">{R.n(left)}</b> جنيه</p>
      <div style={{ display: 'flex', justifyContent: 'center' }}><Stepper label="المبلغ" value={amt} onChange={setAmt} min={1} max={left} step={left >= 50 ? 25 : 1} suffix=" ج" /></div>
      <div className="chips" style={{ justifyContent: 'center' }}><button className="chip" aria-pressed={amt === left} onClick={() => setAmt(left)}>الباقي كله</button>{left > 100 && <button className="chip" aria-pressed={amt === 100} onClick={() => setAmt(100)}>100</button>}</div>
      <p className="tiny mute">الدفع الكاش بيتم إيد بإيد برا التطبيق، وإنت بتسجّله هنا.</p>
      <button className="btn pri" onClick={() => { const r = st.recordCash(bookingId, amt); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>سجّل {R.n(amt)} جنيه</button>
    </div>
  )
}
function Bookings({ param }: { param?: string }) {
  const { s } = useStore(); const { classId, cls } = useMyClass()
  const evs = s.events.filter((e) => e.status === 'open' || e.status === 'closed')
  const [ev, setEv] = useState(param && evs.some((e) => e.id === param) ? param : evs[0].id)
  const e = s.events.find((x) => x.id === ev)!
  const mine = s.bookings.filter((b) => b.eventId === ev && s.members.find((m) => m.id === b.memberId)?.classId === classId)
  const seats = R.seatsInfo(s, e, classId)
  const tokens = mine.filter((b) => R.ACTIVE.includes(b.status)).reduce((a, b) => a + b.tokens, 0)
  const cashLeft = mine.filter((b) => ['pending_payment', 'partially_paid'].includes(b.status)).reduce((a, b) => a + b.cashDue - b.cashPaid, 0)
  return (
    <>
      <TopBar title="حجوزات الفصل" sub={cls.name} back />
      <div className="scroll-area">
        <Chips label="الحدث" value={ev} onChange={setEv} items={evs.map((x) => ({ id: x.id, label: x.title.replace('رحلة ', '') }))} />
        <div className="kpis" style={{ marginTop: 8 }}>
          <div className="kpi"><div className="v">{mine.filter((b) => R.ACTIVE.includes(b.status)).length}</div><div className="l">{e.quota.on ? `حجزوا من حصة ${seats.classSeats}` : 'حجزوا من الفصل'}</div></div>
          <div className="kpi"><div className="v">{mine.filter((b) => b.status === 'waitlisted').length}</div><div className="l">في الانتظار</div></div>
          <div className="kpi"><div className="v">{R.n(tokens)}</div><div className="l">توكن اتدفعت</div></div>
          <div className="kpi"><div className="v" style={{ color: cashLeft ? 'var(--err)' : undefined }}>{R.n(cashLeft)}</div><div className="l">جنيه كاش باقي</div></div>
        </div>
        <Section title="مين حجز"><BookingsList eventId={ev} classId={classId} /></Section>
      </div>
    </>
  )
}

/* ===== Class details ===== */
function ClassDetails({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const ready = useWarm()
  const mine = R.staffClasses(s, s.userId)
  const { classId: ctx } = useMyClass()
  const classId = param && mine.includes(param) ? param : ctx
  if (param && !mine.includes(param)) return <><TopBar title="تفاصيل الفصل" back /><div className="denied"><Lock size={32} className="errc" /><h2>الفصل ده مش ضمن تعييناتك</h2></div></>
  const c = s.classes.find((x) => x.id === classId)!
  const ms = s.members.filter((m) => m.classId === c.id && m.active)
  const sv = s.staff.filter((x) => x.role === 'servant' && x.active && R.staffClasses(s, x.id).includes(c.id))
  return (
    <>
      <TopBar title={c.name} back sub={R.familyName(s, c.familyId)} end={st.can('accounts.class') ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'إضافة مخدوم في ' + c.name, body: <MemberForm fixedClass={c.id} /> })}><UserPlus size={16} /> إضافة مخدوم</button> : undefined} />
      <div className="scroll-area">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}><Img src={c.image} className="ev-cover" style={{ borderRadius: 0, aspectRatio: '21/9' }} /><div style={{ padding: 12 }} className="row between"><b>{c.name}</b><span className="tiny mute">{ms.length} مخدوم · {sv.length} خدام</span></div></div>
        <div className="chips" style={{ flexWrap: 'wrap', marginTop: 10 }} role="group" aria-label="إجراءات سريعة">
          {st.can('accounts.class') && <button className="chip" onClick={() => ui.sheet({ title: 'إضافة مخدوم', body: <MemberForm fixedClass={c.id} /> })}><UserPlus size={13} /> إضافة مخدوم</button>}
          <button className="chip" onClick={() => { if (c.id !== st.me.classId) st.switchContext(c.id); nav.go('s-attend') }}><ScanLine size={13} /> تسجيل الحضور</button>
          <button className="chip" onClick={() => { if (c.id !== st.me.classId) st.switchContext(c.id); nav.go('s-follow') }}><HeartHandshake size={13} /> الافتقاد</button>
          <button className="chip" onClick={() => nav.go('s-care')}><ChartColumn size={13} /> متابعة الخدمة</button>
        </div>
        <Section title="الخدام"><div className="row wrap" style={{ gap: 10 }}>{sv.map((x) => <span key={x.id} className="row small" style={{ gap: 6 }}><Avatar name={x.name} hue={x.hue} src={x.photo} size={30} />{x.name}</span>)}</div></Section>
        <Section title="المخدومين">{!ready ? <SectionLoader label="بنجهّز القايمة" /> : ms.length === 0 ? <Empty icon={<Users size={26} />} title="الفصل فاضي" action={st.can('accounts.class') ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'إضافة مخدوم', body: <MemberForm fixedClass={c.id} /> })}><UserPlus size={15} /> أضف أول مخدوم</button> : undefined} /> :
          <div className="list">{ms.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((m) => <Row key={m.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={34} />} title={m.name} sub={`آخر حضور ${lastSeen(m)}`} onClick={() => nav.go('s-member', m.id)} />)}</div>}</Section>
      </div>
    </>
  )
}

/* ===== More ===== */
function ServantCompCard() {
  const { s } = useStore(); const nav = useNav()
  const now = C.simNow(s); const cls = R.staffClasses(s, s.userId)
  const c = s.competitions.find((x) => x.date === C.dateOf(now) && x.status === 'scheduled' && s.members.some((m) => cls.includes(m.classId) && C.eligible(s, x, m.id)))
  if (!c || !canOpen('servant', 'c-results')) return null
  const ls = C.liveStatus(c, now); const kids = s.members.filter((m) => m.active && cls.includes(m.classId) && C.eligible(s, c, m.id))
  const done = s.attempts.filter((a) => a.compId === c.id && a.submittedAt && kids.some((k) => k.id === a.memberId)).length
  return <Section title="مسابقة النهارده"><Row icon={<IconTile tone="gold"><Trophy size={18} /></IconTile>} title={c.title} sub={ls === 'scheduled' ? `بتفتح ${R.hm(c.open)} — ${kids.length} من فصلك مؤهلين` : `${done} من ${kids.length} من فصلك سلّموا — ${C.STATUS_AR[ls]}`} onClick={() => nav.go('c-results', c.id)} /></Section>
}
export function MoreMenu({ items }: { items: { icon: React.ReactElement; t: string; s?: string; go?: string; on?: () => void }[] }) {
  const st = useStore(); const ui = useUI(); const nav = useNav()
  return (
    <>
      <TopBar title="المزيد" />
      <div className="scroll-area">
        <div className="card row" style={{ gap: 12 }}><EditImage imgKey={'staff:' + st.me.id} title="صورتي" name={st.me.name} hue={st.me.hue}><Avatar name={st.me.name} hue={st.me.hue} src={st.me.photo} size={56} /></EditImage><div><b>{st.me.name}</b><div className="small mute">{st.me.general ? 'الأمين العام' : { super: 'مدير النظام', member: 'المخدوم', servant: 'خادم الفصل', score: 'خادم التقييم', admin: 'أمين الخدمة' }[st.s.role]}</div></div></div>
        <div className="list" style={{ marginTop: 14 }}>{items.filter((x) => !x.go || canOpen(st.s.role, x.go)).map((x) => <Row key={x.t} icon={<IconTile>{x.icon}</IconTile>} title={x.t} sub={x.s} onClick={x.on ?? (() => nav.go(x.go!))} />)}</div>
        <div className="li card" style={{ display: 'block', marginTop: 14 }}><div className="row" style={{ marginBottom: 10 }}><IconTile><Palette size={18} /></IconTile><b>المظهر</b></div><Seg label="المظهر" value={st.s.prefs.theme} onChange={(v) => st.setPrefs({ theme: v })} items={[{ id: 'light', label: 'فاتح' }, { id: 'dark', label: 'غامق' }, { id: 'system', label: 'زي الجهاز' }]} /></div>
        <button className="btn danger block" style={{ marginTop: 14 }} onClick={() => ui.confirm({ title: 'تخرج من الحساب؟', ok: 'خروج', danger: true, onOk: () => st.setPrefs({ loggedIn: false }) })}><LogOut size={18} /> تسجيل خروج</button>
      </div>
    </>
  )
}

export const ServantScreens = {
  's-home': () => <Home />, 's-members': () => <Members />, 's-member': ({ param }: { param?: string }) => <MemberProfile id={param} scope="servant" />,
  's-attend': ({ param }: { param?: string }) => <Attend param={param} />, 's-follow': () => <Follow />, 's-bookings': ({ param }: { param?: string }) => <Bookings param={param} />,
  's-care': () => <ServiceCare scope="servant" />, 's-class': ({ param }: { param?: string }) => <ClassDetails param={param} />,
  's-org': () => <><TopBar title="هيكل الخدمة" back /><div className="scroll-area"><OrgBanner /><div className="card" style={{ marginTop: 12 }}><OrgTree /></div><p className="tiny mute" style={{ marginTop: 8 }}>تقدر تغيّر صورتك وصور مخدومين فصلك حسب سياسة الخصوصية. الشعارات والأغلفة وصور الفصول بيديرها أمين الخدمة.</p></div></>,
  's-more': () => <MoreMenu items={[{ icon: <BookOpen size={18} />, t: 'خطط القراءة', s: 'خطط الكتاب المقدس لفصلي والتقدم', go: 'k-plans' }, { icon: <Users size={18} />, t: 'عنواني', s: 'عنوانك المنظم (بيشوفه أمين عام الخدمة بس)', go: 'x-address' }, { icon: <Users size={18} />, t: 'موافقات الواتساب', s: 'إنت اللي بتقرر توكن يبعتلك إيه على واتساب', go: 'x-consent' }, { icon: <CalendarDays size={18} />, t: 'المواقع', s: 'الكنيسة وأماكن الاجتماعات والأحداث', go: 'k-locations' }, { icon: <HeartHandshake size={18} />, t: 'مراجعة الافتقاد', s: 'لأمين الفصل ومسؤول الافتقاد', go: 'k-care' }, { icon: <CalendarDays size={18} />, t: 'جلسات الحضور', s: 'إنشاء جلسات لفصولي وفتح وقفل', go: 'k-sessions' }, { icon: <Radio size={18} />, t: 'المسابقة المباشرة', s: 'TOKEN Live', go: 'c-live' }, { icon: <UserCog size={18} />, t: 'إدارة الحسابات', s: 'دعوات التفعيل وروابط كلمة السر', go: 'k-accounts' }, { icon: <Send size={18} />, t: 'مركز الدعوات', s: 'الواتساب بالجملة', go: 'k-invites' }, { icon: <KeyRound size={18} />, t: 'تغيير كلمة السر', s: 'بكلمة السر الحالية', go: 'x-password' }, { icon: <Bell size={18} />, t: 'الإشعارات والأجهزة', s: 'الإذن والتفضيلات والأجهزة', go: 'x-devices' }, { icon: <RefreshCw size={18} />, t: 'تحديث التطبيق', s: 'التحقق والتحديث', go: 'x-updates' }, { icon: <UserCheck size={18} />, t: 'طلبات تسجيل المخدومين', s: 'طلباتي واللي مستني قراري', go: 'k-reg' }, { icon: <ClipboardCheck size={18} />, t: 'تصحيحات الحضور', s: 'طلباتي والسجل', go: 'k-att' }, { icon: <Network size={18} />, t: 'أمين الخدام', s: 'تنسيق خدام الأسرة', go: 'k-coord' }, { icon: <ShieldCheck size={18} />, t: 'إدارة الاستثناءات', s: 'استثناءات المخدومين من شروط الرحلات', go: 'k-exc' }, { icon: <Trophy size={18} />, t: 'المسابقات', s: 'المسابقة اليومية وبنك الأسئلة والنتايج', go: 'c-home' }, { icon: <Users size={18} />, t: 'هيكل الخدمة', s: 'الكنيسة والخدمة والفصول والخدام', go: 's-org' }, { icon: <ShieldCheck size={18} />, t: 'الاعتمادات', s: 'حجوزات وتحويلات InstaPay مستنية اعتمادك', go: 's-approvals' }, { icon: <UserPlus size={18} />, t: 'أولادي والحسابات', s: 'إضافة مخدوم وإرسال بيانات الدخول', go: 's-members' }, { icon: <Ticket size={18} />, t: 'حجوزات الفصل', s: 'مين حجز وبكام واستلام الكاش', go: 's-bookings' }, { icon: <ChartColumn size={18} />, t: 'متابعة الخدمة', s: 'حضور وغياب وافتقاد فصولك — من غير ترتيب', go: 's-care' }, { icon: <Bell size={18} />, t: 'الإشعارات', go: 'x-notices' }, { icon: <Info size={18} />, t: 'عن النموذج', s: 'الصلاحيات والشاشات والافتراضات', go: 'x-docs' }]} />,
}
export { Users, Copy, useEffect, useMemo, Bar, Warn }

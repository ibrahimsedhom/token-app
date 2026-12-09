import type React from 'react'
import { useEffect, useState } from 'react'
import { Database, Send, Download, RefreshCw, BookOpen, HeartHandshake, Users, GraduationCap, Landmark, HandCoins, CalendarDays, TriangleAlert, Plus, Pencil, Ticket, Settings, ChartColumn, FileText, ClipboardList, Bell, Info, ShieldCheck, Copy, CircleCheck, CircleX, Trash2, Church, Trophy, RotateCcw, Lock, Flag, UserCheck, ClipboardCheck, Network, Shield, Scale } from 'lucide-react'
import { useStore } from '../store'
import { useNav, TopBar } from '../App'
import { useUI, Avatar, Badge, StatusBadge, Bar, Section, Empty, Row, IconTile, Seg, Chips, SearchBox, Field, Switch, Warn, Stepper, LineChart, HBars } from '../ui'
import * as R from '../engine/rules'
import * as X from '../engine/exc'
import type { EventItem, BookingStatus, Config, ActivityKey, Collector } from '../types'
import { MemberProfile, BookingsList, MoreMenu, followList } from './servant'
import { ServiceCare } from './care'
import { OrgAdmin, TransferCenter, Promotion, FamilySettings, OrgHistory } from './org'
import { AsyncButton, SectionLoader, useWarm, ProgressBar, wait } from '../loading'
import { MemberForm, StaffForm, ClassForm, AccountPanel, PaymentList } from './manage'
import { ImageManager, EditImage, GalleryManager } from '../imaging'
import { OrgBanner, OrgTree } from '../brand'
import { useMedia } from '../media'
import { Img } from '../ui'
import type { ContentItem } from '../types'
import { UserPlus, UserCog, School, Map, KeyRound, ArrowLeftRight, Volume2 } from 'lucide-react'

/* data visible to the signed-in admin: the General Service Admin sees every family, a Family Admin only theirs */
function useVis() {
  const { s } = useStore(); const sc = R.scopeOf(s, s.userId)
  const members = s.members.filter((m) => sc.all || sc.classes.includes(m.classId))
  const ids = new Set(members.map((m) => m.id))
  const staff = s.staff.filter((x) => R.staffInScope(s, s.userId, x.id))
  const sids = new Set(staff.map((x) => x.id))
  return {
    sc, members, staff,
    classes: s.classes.filter((c) => !c.archived && sc.classes.includes(c.id)),
    events: s.events.filter((e) => R.eventInScope(s, s.userId, e)),
    bookings: s.bookings.filter((b) => ids.has(b.memberId)),
    withdrawals: s.withdrawals.filter((w) => ids.has(w.memberId)),
    audit: sc.all ? s.audit : s.audit.filter((a) => sids.has(a.by) || ids.has(a.by)),
  }
}

/* ===== Dashboard ===== */
function Home() {
  const v = useVis()
  const st0 = useStore(); const { s, today } = st0; const nav = useNav(); const ui = useUI()
  const approvals = new Set(R.approvalItems(s, s.userId).map((x) => x.booking.id)).size
  const bm = R.budgetMetrics(s, today)
  const weeksPct = Array.from({ length: 12 }, (_, i) => { const idx = i; return Math.round((v.members.filter((m) => R.weekCounted(m.weeks[idx])).length / v.members.length) * 100) })
  const lastWeek = weeksPct[11]
  const active = v.members.filter((m) => m.weeks.slice(-5, -1).some((b) => b)).length
  const pending = v.withdrawals.filter((w) => w.status === 'pending')
  const esc = followList(s, v.members).filter((x) => x.prio === 3)
  const flags = v.audit.filter((a) => a.flag)
  const ys = R.serviceYearStart(today)
  void ys
  const classAtt = v.classes.map((c) => { const ms = v.members.filter((m) => m.classId === c.id && m.active); return { label: c.short, value: ms.length ? Math.round((ms.filter((m) => R.weekCounted(m.weeks[m.weeks.length - 2])).length / ms.length) * 100) : 0 } })
  const labels = Array.from({ length: 12 }, (_, i) => R.fmtDate(R.addDays(today.slice(0, 10) + 'T00:00', -(12 - i) * 7)).split(' ')[0] + '/' + (R.parseLocal(R.addDays(today.slice(0, 10) + 'T00:00', -(12 - i) * 7)).getMonth() + 1))
  return (
    <>
      <TopBar title="لوحة الخدمة" sub={`${s.org.church.name} — ${s.org.church.place}`} />
      <div className="scroll-area">
        <div style={{ marginBottom: 12 }}><OrgBanner sub={st0.me.general ? 'الأمين العام' : 'أمين الخدمة'} /></div>
        <div className="quick" style={{ marginBottom: 14 }} role="group" aria-label="إضافة سريعة">
          <button onClick={() => ui.sheet({ title: 'مخدوم جديد', body: <MemberForm /> })}><span className="q-ic"><UserPlus size={20} /></span>مخدوم جديد</button>
          <button onClick={() => ui.sheet({ title: 'خادم جديد', body: <StaffForm /> })}><span className="q-ic"><UserCog size={20} /></span>خادم جديد</button>
          <button onClick={() => nav.go('a-event', 'new')}><span className="q-ic"><Map size={20} /></span>رحلة جديدة</button>
          <button onClick={() => nav.go('c-edit', 'new')}><span className="q-ic"><Trophy size={20} /></span>مسابقة جديدة</button>
          <button onClick={() => ui.sheet({ title: 'فصل جديد', body: <ClassForm /> })}><span className="q-ic"><School size={20} /></span>فصل جديد</button>
        </div>
        {approvals > 0 && <button className="scan-result info" style={{ border: 0, textAlign: 'start', alignItems: 'center', width: '100%', marginBottom: 8 }} onClick={() => nav.go('a-approvals')}><ShieldCheck size={20} /><div className="grow small"><b>{approvals} حجوزات وتحويلات</b> مستنية اعتماد</div></button>}
        {(bm.level > 0 || pending.length > 0 || esc.length > 0 || flags.length > 0) && <div className="stack" style={{ gap: 8 }}>
          {bm.level > 0 && <button className={'scan-result ' + (bm.level === 2 ? 'err' : 'warn')} style={{ border: 0, textAlign: 'start', alignItems: 'center' }} onClick={() => nav.go('a-finance')}><TriangleAlert size={20} /><div className="grow small"><b>الميزانية:</b> التوقع لآخر السنة {Math.round(bm.fpct)}% من السقف (تنبيه {bm.level === 2 ? s.config.budget.warn2 : s.config.budget.warn1}%). راجع القيم أو وقّف السحب الكاش مؤقتًا.</div></button>}
          {pending.length > 0 && <button className="scan-result info" style={{ border: 0, textAlign: 'start', alignItems: 'center' }} onClick={() => nav.go('a-finance')}><HandCoins size={20} /><div className="grow small"><b>{pending.length} طلبات سحب</b> مستنية موافقتك</div></button>}
          {esc.length > 0 && <button className="scan-result warn" style={{ border: 0, textAlign: 'start', alignItems: 'center' }} onClick={() => nav.go('a-service', 'esc')}><Users size={20} /><div className="grow small"><b>{esc.length} غياب {R.weeksWord(s.config.followAdminWeeks)} أو أكتر</b> {v.sc.general ? 'في كل الأسر' : 'في أسرتك'}</div></button>}
          {flags.length > 0 && <button className="scan-result err" style={{ border: 0, textAlign: 'start', alignItems: 'center' }} onClick={() => nav.go('a-audit')}><Flag size={20} /><div className="grow small"><b>نمط غير طبيعي:</b> {flags[0].detail}</div></button>}
        </div>}
        <div className="kpis" style={{ marginTop: 14 }}>
          <div className="kpi"><div className="v">{v.members.filter((m) => m.active).length}</div><div className="l">مخدوم</div></div>
          <div className="kpi"><div className="v">{v.staff.filter((x) => x.role !== 'admin' && x.active).length}</div><div className="l">خادم</div></div>
          <div className="kpi"><div className="v">{v.classes.filter((c) => c.active !== false).length}</div><div className="l">فصل</div></div>
          <div className="kpi"><div className="v">{lastWeek}%</div><div className="l">حضور الأسبوع اللي فات ({R.weekRequired()} من 3)</div></div>
          <div className="kpi"><div className="v">{active}</div><div className="l">نشطين الشهر ده</div></div>
          <div className="kpi"><div className="v">{v.events.filter((e) => e.status === 'open').length}</div><div className="l">أحداث مفتوحة</div></div>
        </div>
        <div className="grid2" style={{ marginTop: 14 }}>
          <div className="card"><div className="row between"><h3>الميزانية</h3><button className="link" onClick={() => nav.go('a-finance')}>التفاصيل</button></div><BudgetMeter /></div>
          <div className="card"><h3>حضور الأسابيع ({R.weekRequired()} من 3)</h3><p className="tiny mute">نسبة المخدومين اللي أسبوعهم اتحسب</p><LineChart data={weeksPct} labels={labels} /></div>
        </div>
        <div className="grid2" style={{ marginTop: 14 }}>
          <div className="card"><div className="row between"><h3>الحضور حسب الفصل</h3><button className="link" onClick={() => nav.go('a-care')}>متابعة الخدمة</button></div><p className="tiny mute" style={{ marginBottom: 6 }}>نسبة اللي أسبوعهم اتحسب الأسبوع اللي فات — إحصائية مجمّعة مش ترتيب</p><HBars rows={classAtt} /></div>
          <div className="card"><h3>الأحداث الجاية</h3><div className="list" style={{ marginTop: 8 }}>{v.events.filter((e) => e.status === 'open' || e.status === 'soon').map((e) => { const si = R.seatsInfo(s, e); return <Row key={e.id} icon={<IconTile><CalendarDays size={18} /></IconTile>} title={e.title} sub={`${R.fmtDate(e.date)} — ${si.used} من ${e.capacity}${si.waiting ? ` — ${si.waiting} انتظار` : ''}`} onClick={() => nav.go('a-bookings', e.id)} /> })}</div></div>
        </div>
      </div>
    </>
  )
}
function BudgetMeter() {
  const { s, today } = useStore(); const bm = R.budgetMetrics(s, today); const b = s.config.budget
  const pos = (v: number) => Math.min(100, (v / b.ceiling) * 100)
  return (
    <div style={{ marginTop: 10 }}>
      <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><span className="num" style={{ fontSize: 30, fontWeight: 800 }}>{R.n(bm.issued)}</span><span className="small mute">جنيه صادر من سقف {R.n(b.ceiling)}</span></div>
      <div style={{ position: 'relative', height: 16, borderRadius: 8, background: 'var(--surf2)', border: '1px solid var(--line)', marginTop: 12 }}>
        <div style={{ position: 'absolute', insetBlock: 0, insetInlineStart: 0, width: pos(bm.forecast) + '%', borderRadius: 8, background: 'color-mix(in srgb,var(--pri) 22%,transparent)' }} />
        <div style={{ position: 'absolute', insetBlock: 0, insetInlineStart: 0, width: pos(bm.issued) + '%', borderRadius: 8, background: 'var(--pri)' }} />
        {[b.warn1, b.warn2].map((w) => <div key={w} style={{ position: 'absolute', top: -5, bottom: -5, width: 2, insetInlineStart: w + '%', background: w === b.warn2 ? 'var(--err)' : 'var(--warn)' }} />)}
        <div style={{ position: 'absolute', top: -5, bottom: -5, width: 2, insetInlineStart: pos(b.expected) + '%', background: 'var(--ink)', opacity: 0.4 }} />
      </div>
      <div className="row wrap tiny mute" style={{ marginTop: 8, gap: 12 }}>
        <span className="row" style={{ gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--pri)', display: 'inline-block' }} /> صادر {Math.round(bm.pct)}%</span>
        <span className="row" style={{ gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: 'color-mix(in srgb,var(--pri) 22%,transparent)', display: 'inline-block' }} /> توقع آخر السنة {R.n(bm.forecast)} ({Math.round(bm.fpct)}%)</span>
        <span>الخطوط: المتوقع {R.n(b.expected)}، تنبيه {b.warn1}% و{b.warn2}%</span>
      </div>
      <div className="kpis" style={{ marginTop: 12 }}>
        <div className="kpi"><div className="v">{R.n(bm.spent)}</div><div className="l">مصروف (رحلات وسحب)</div></div>
        <div className="kpi"><div className="v">{R.n(bm.liability)}</div><div className="l">التزام متبقي (أرصدة المخدومين)</div></div>
      </div>
    </div>
  )
}

/* ===== Service ===== */
function Service({ param }: { param?: string }) {
  const v = useVis()
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI()
  const [tab, setTab] = useState<'members' | 'classes' | 'staff' | 'sessions' | 'esc'>(param === 'esc' || param === 'staff' || param === 'classes' ? param : 'members')
  const [q, setQ] = useState(''); const [cls, setCls] = useState('all'); const [sq, setSq] = useState(''); const [role, setRole] = useState('all')
  const members = v.members.filter((m) => (cls === 'all' || (cls === 'off' ? !m.active : m.classId === cls)) && (m.name.includes(q.trim()) || m.username.includes(q.trim().toLowerCase())))
  const staff = v.staff.filter((x) => (role === 'all' || x.role === role) && x.name.includes(sq.trim()))
  const addBtn = tab === 'members' ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'مخدوم جديد', body: <MemberForm fixedClass={cls !== 'all' && cls !== 'off' ? undefined : undefined} /> })}><Plus size={16} /> مخدوم</button>
    : tab === 'staff' ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'خادم جديد', body: <StaffForm /> })}><Plus size={16} /> خادم</button>
      : tab === 'classes' ? <button className="btn sm pri" onClick={() => ui.sheet({ title: 'فصل جديد', body: <ClassForm /> })}><Plus size={16} /> فصل</button> : undefined
  const esc = followList(s, v.members).filter((x) => x.prio >= 3)
  const open = s.sessions.filter((x) => x.status === 'open' && v.classes.some((c) => c.id === x.classId))
  return (
    <>
      <TopBar title={v.sc.general ? 'الخدمة' : R.familyName(s, v.sc.families[0])} sub={v.sc.general ? 'كل الأسر' : 'أمين الأسرة'} end={addBtn} />
      <div className="scroll-area">
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <button className="btn sm sec grow" onClick={() => nav.go('a-org')}><Users size={15} /> إدارة الأسر والفصول</button>
          <button className="btn sm sec grow" onClick={() => nav.go('a-transfer')}><ArrowLeftRight size={15} /> التعيينات والنقل</button>
        </div>
        <div className="chips" role="tablist">{([['members', 'المخدومين'], ['classes', 'الفصول'], ['staff', 'الخدام والأدوار'], ['sessions', 'الجلسات'], ['esc', `التصعيد (${esc.length})`]] as const).map(([k, l]) => <button key={k} role="tab" className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
        {tab === 'members' && <div style={{ marginTop: 10 }}>
          <SearchBox id="as" value={q} onChange={setQ} placeholder={`دوّر بالاسم أو اسم المستخدم في ${v.members.length} مخدوم`} />
          <div style={{ marginTop: 8 }}><Chips label="الفصل" value={cls} onChange={setCls} items={[{ id: 'all', label: 'الكل' }, ...v.classes.map((c) => ({ id: c.id, label: c.short })), ...(v.members.some((m) => !m.active) ? [{ id: 'off', label: 'متوقفين' }] : [])]} /></div>
          {members.length === 0 && <Empty title="مفيش نتايج" text={q ? 'جرّب اسم تاني' : 'مفيش مخدومين هنا لسه'} action={<button className="btn sm pri" onClick={() => ui.sheet({ title: 'مخدوم جديد', body: <MemberForm /> })}><UserPlus size={16} /> أضف مخدوم</button>} />}
          <div className="list" style={{ marginTop: 6 }}>{members.slice(0, 60).map((m) => { const w = R.wallet(s.ledger, v.withdrawals, m.id); return <Row key={m.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={36} />} title={<span>{m.name} {m.deletionRequested && <Badge tone="err">طلب حذف</Badge>}{!m.active && <Badge tone="err">متوقف</Badge>}{m.active && m.mustChange && <Badge tone="warn">لسه ما دخلش</Badge>}</span>} sub={`${s.classes.find((c) => c.id === m.classId)?.short}${v.sc.general ? ' · ' + R.familyName(s, R.familyOfClass(s, m.classId)).replace('أسرة ', '') : ''} — حضور ${R.attendancePct(m.weeks, { vespers: true, meeting: true, liturgy: true }, 12)}%`} end={<b className="num">{R.n(w.available)}</b>} onClick={() => nav.go('a-member', m.id)} /> })}</div>
          {members.length > 60 && <p className="tiny mute" style={{ marginTop: 6 }}>بيظهر أول 60. استخدم البحث أو الفلتر.</p>}
        </div>}
        {tab === 'classes' && <div className="card xscroll" style={{ marginTop: 10, padding: 8 }}><table className="tbl"><thead><tr><th></th><th>الفصل</th><th>الخدام</th><th className="c">العدد</th><th className="c">حضور</th><th className="c">افتقاد</th></tr></thead><tbody>
          {v.classes.map((c) => { const ms = v.members.filter((m) => m.classId === c.id); const att = ms.length ? Math.round((ms.filter((m) => R.weekCounted(m.weeks[m.weeks.length - 2])).length / ms.length) * 100) : 0; const fl = followList(s, ms).filter((x) => x.prio >= 2).length
            return <tr key={c.id} style={{ cursor: 'pointer', opacity: c.active === false ? 0.5 : 1 }} onClick={() => ui.sheet({ title: 'تعديل الفصل', body: <ClassForm id={c.id} /> })}><td onClick={(ev) => ev.stopPropagation()}><EditImage imgKey={'class:' + c.id} title={'صورة ' + c.name}><Img src={c.image} className="thumb" style={{ width: 36, height: 36 }} fallback={<span className="thumb" style={{ display: 'inline-block', width: 36, height: 36 }} />} /></EditImage></td><td style={{ fontWeight: 600 }}>{c.name} <Pencil size={12} className="mute" /></td><td className="small mute">{v.staff.filter((x) => x.classId === c.id).map((x) => x.name.split(' ')[0]).join('، ')}</td><td className="c num">{ms.length}</td><td className="c num">{att}%</td><td className="c num" style={{ color: fl >= 4 ? 'var(--err)' : undefined }}>{fl}</td></tr> })}
        </tbody></table></div>}
        {tab === 'staff' && <div style={{ marginTop: 10 }}>
          <SearchBox id="ss" value={sq} onChange={setSq} placeholder="دوّر في الخدام" />
          <div style={{ marginTop: 8 }}><Chips label="الدور" value={role} onChange={setRole} items={[{ id: 'all', label: 'الكل' }, { id: 'servant', label: 'خدام الفصول' }, { id: 'score', label: 'التقييم' }, { id: 'admin', label: 'الأمناء' }]} /></div>
          <div className="list" style={{ marginTop: 6 }}>{staff.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={<span>{x.name} {!x.active && <Badge tone="err">متوقف</Badge>}</span>} sub={(x.role === 'servant' ? R.staffClasses(s, x.id).map((c) => s.classes.find((k) => k.id === c)?.short).join('، ') : x.role === 'admin' ? (x.general ? 'أمين عام الخدمة' : 'أمين ' + (R.familyName(s, x.familyId) || '— من غير أسرة')) : 'كل الفصول') + ' — ' + x.username} end={<Badge tone={x.role === 'admin' ? 'pri' : x.role === 'score' ? 'gold' : 'info'}>{{ super: 'مدير النظام', admin: 'أمين الخدمة', score: 'خادم التقييم', servant: 'خادم الفصل' }[x.role]}</Badge>} onClick={() => ui.sheet({ title: x.name, body: <div className="stack"><AccountPanel id={x.id} />{x.role === 'servant' && <button className="btn sec" onClick={() => { ui.closeSheet(); nav.go('a-transfer', 'staff:' + x.id) }}><ArrowLeftRight size={16} /> نقل أو تعيين</button>}<OrgHistory personId={x.id} /></div> })} />)}</div>
          {staff.length === 0 && <Empty title="مفيش نتايج" />}
          <button className="btn sec block" style={{ marginTop: 12 }} onClick={() => nav.go('a-perms')}><KeyRound size={16} /> الأدوار والصلاحيات</button>
        </div>}
        {tab === 'sessions' && <div style={{ marginTop: 10 }}><div className="list">{open.map((x) => { const c = v.classes.find((y) => y.id === x.classId)!; const n = s.attendance.filter((a) => a.sessionId === x.id).length; const tot = v.members.filter((m) => m.classId === x.classId).length
          return <Row key={x.id} icon={<IconTile tone="gold"><Church size={18} /></IconTile>} title={`${x.title} — ${c.short}`} sub={`${x.start}–${x.end} — ${n} من ${tot}`} end={<button className="btn sm sec" onClick={() => { const r = st.setSessionStatus(x.id, 'closed'); ui.toast(r.msg) }}>اقفل</button>} /> })}</div>{open.length === 0 && <Empty title="مفيش جلسات مفتوحة" />}</div>}
        {tab === 'esc' && <div style={{ marginTop: 10 }}>{esc.length === 0 ? <Empty title="مفيش حالات تصعيد" /> : <div className="list">{esc.map((x) => <Row key={x.m.id} icon={<Avatar name={x.m.name} hue={x.m.hue} src={x.m.photo} size={36} />} title={x.m.name} sub={`${v.classes.find((c) => c.id === x.m.classId)?.short} — غياب ${x.a} أسابيع — ${x.last ? 'آخر افتقاد ' + R.fmtDate(x.last.at) : 'ما اتفقدش'}`} end={<Badge tone="err">{x.a} أسابيع</Badge>} onClick={() => nav.go('a-member', x.m.id)} />)}</div>}</div>}
      </div>
    </>
  )
}

/* ===== Events ===== */
function Events() {
  const v = useVis()
  const { s } = useStore(); const nav = useNav(); const ui = useUI()
  void Ticket
  return (
    <>
      <TopBar title="الأحداث" end={<button className="btn sm pri" onClick={() => nav.go('a-event', 'new')}><Plus size={16} /> حدث جديد</button>} />
      <div className="scroll-area">
        {(() => { const n = new Set(R.approvalItems(s, s.userId).map((x) => x.booking.id)).size; return <button className="card row" style={{ width: '100%', textAlign: 'start', marginBottom: 12, gap: 12 }} onClick={() => nav.go('a-approvals')}><IconTile tone={n ? 'warn' : 'ok'}><ShieldCheck size={18} /></IconTile><div className="grow"><b className="small">الاعتمادات</b><div className="tiny mute">{n ? `${n} حجوزات وتحويلات مستنية` : 'مفيش حاجة مستنية'}</div></div>{n > 0 && <Badge tone="warn">{n}</Badge>}</button> })()}
        {v.events.length === 0 && <Empty icon={<CalendarDays size={28} />} title="مفيش أحداث لسه" action={<button className="btn sm pri" onClick={() => nav.go('a-event', 'new')}><Plus size={16} /> أول رحلة</button>} />}
        <div className="stack">{v.events.map((e) => { const si = R.seatsInfo(s, e); const bs = v.bookings.filter((b) => b.eventId === e.id)
          const cash = bs.filter((b) => ['pending_payment', 'partially_paid'].includes(b.status)).reduce((a, b) => a + b.cashDue - b.cashPaid, 0)
          return <div key={e.id} className="card" style={{ paddingTop: 0, overflow: 'hidden' }}>
            <div style={{ margin: '0 -16px 12px' }}><Img src={e.cover} className="ev-cover" style={{ borderRadius: 0, aspectRatio: '21/9' }} fallback={<div style={{ height: 8 }} />} /></div>
            <div className="row between"><div><span className="tiny mute">{R.EVENT_TYPE[e.type]} — {R.fmtDate(e.date, true)}</span><h3>{e.title}</h3></div><Badge tone={e.status === 'open' ? 'ok' : e.status === 'soon' ? 'info' : e.status === 'draft' ? 'mute' : 'mute'}>{{ open: 'مفتوح', soon: 'قريبًا', draft: 'مسودة', closed: 'انتهى' }[e.status]}</Badge></div>
            <div style={{ marginTop: 10 }}><Bar value={(si.used / e.capacity) * 100} /></div>
            <div className="row wrap small mute" style={{ marginTop: 6, gap: 12 }}><span>{si.used} من {e.capacity}</span>{si.waiting > 0 && <span>{si.waiting} انتظار</span>}<span>{R.n(e.price)} جنيه</span>{cash > 0 && <span className="errc">{R.n(cash)} كاش باقي</span>}{e.cond.on && <span>شرط حضور {e.cond.pct}%</span>}{e.quota.on && <span>حصص للفصول</span>}</div>
            <div className="row" style={{ marginTop: 10 }}><button className="btn sm sec grow" onClick={() => nav.go('a-event', e.id)}><Pencil size={15} /> الإعدادات</button><button className="btn sm pri grow" onClick={() => nav.go('a-bookings', e.id)}><Ticket size={15} /> الحجوزات</button>{e.status === 'closed' && e.date > R.localISO(new Date()).slice(0, 10) && <button className="btn sm ghost" onClick={() => ui.sheet({ title: 'إعادة فتح ' + e.title, body: <ReopenForm id={e.id} /> })}>إعادة فتح</button>}</div>
          </div> })}</div>
      </div>
    </>
  )
}

function blankEvent(cfg: Config, classes: { id: string }[]): EventItem {
  const d = R.addDays(R.localISO(new Date()), 45).slice(0, 10) + 'T07:00'
  return { id: 'e' + Date.now().toString(36), type: 'trip', title: '', desc: '', place: '', date: d, price: 400, capacity: 50, deadline: R.addDays(d, -10), minPct: cfg.defaultMinPct, payDays: cfg.booking.defaultPayDays, priority: 'first', status: 'draft', attendTokens: 0, collectors: structuredClone(cfg.defaultCollectors), needsApproval: cfg.booking.defaultNeedsApproval, methods: { ...cfg.payMethods },
    refund: structuredClone(cfg.booking.defaultRefund),
    cond: { on: false, pct: 60, period: '3m', customWeeks: 8, criteria: { vespers: true, meeting: true, liturgy: true }, exceptions: [] },
    quota: { on: false, seats: Object.fromEntries(classes.map((c) => [c.id, 6])) } }
}
export function CollectorsEditor({ value, onChange }: { value: Record<string, Collector>; onChange: (v: Record<string, Collector>) => void; eventId?: string }) {
  const { s } = useStore()
  const fin = s.staff.filter((x) => x.role === 'servant' && x.active && x.finance)
  const opts = (classId: string, not: string) => [...fin.filter((x) => x.classId === classId), ...fin.filter((x) => x.classId !== classId)].filter((x) => x.id !== not)
  const set = (cid: string, k: keyof Collector, v: string) => { const c: Collector = { ...(value[cid] ?? { primary: '', backup: '' }) }; c[k] = v; if (k === 'primary' && c.backup === v) c.backup = ''; onChange({ ...value, [cid]: c }) }
  return (
    <div className="stack" style={{ gap: 6 }}>
      {s.classes.filter((c) => c.active !== false).map((c) => { const v = value[c.id] ?? { primary: '', backup: '' }
        return <div key={c.id} className="card flat" style={{ padding: 10 }}>
          <div className="small" style={{ fontWeight: 600, marginBottom: 6 }}>{c.name}</div>
          <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
            <select className="input" style={{ minHeight: 40 }} aria-label={`المسؤول عن ${c.name}`} value={v.primary} onChange={(x) => set(c.id, 'primary', x.target.value)}><option value="">المسؤول: أمين الخدمة</option>{opts(c.id, '').map((x) => <option key={x.id} value={x.id}>{x.name}{x.classId !== c.id ? ' (فصل تاني)' : ''}</option>)}</select>
            <select className="input" style={{ minHeight: 40 }} aria-label={`الاحتياطي لـ ${c.name}`} value={v.backup} onChange={(x) => set(c.id, 'backup', x.target.value)}><option value="">من غير احتياطي</option>{opts(c.id, v.primary).map((x) => <option key={x.id} value={x.id}>{x.name}{x.classId !== c.id ? ' (فصل تاني)' : ''}</option>)}</select>
          </div>
        </div> })}
      {fin.length === 0 && <Warn>مفيش خادم مصرّح له باعتماد المدفوعات. كل الاعتمادات هتروح لأمين الخدمة.</Warn>}
    </div>
  )
}
function EventEditor({ param }: { param?: string }) {
  const v = useVis()
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const src = v.events.find((x) => x.id === param)
  const outOfScope = !!param && param !== 'new' && !src && s.events.some((x) => x.id === param)
  const [e, setE] = useState<EventItem>(() => {
    if (src) return structuredClone(src)
    const b = blankEvent(s.config, v.classes)
    // a Family Admin's events belong to their family and use its booking overrides
    if (!v.sc.general) { const fid = v.sc.families[0]; const anyC = s.classes.find((c) => c.familyId === fid)?.id; b.familyId = fid; b.minPct = R.cfgFor(s, anyC, 'defaultMinPct'); b.payDays = R.cfgFor(s, anyC, 'defaultPayDays') }
    return b
  })
  const up = (p: Partial<EventItem>) => setE((x) => ({ ...x, ...p }))
  const canEdit = R.canManageEvent(s, s.userId, e)
  if (outOfScope) return <><TopBar title="إعدادات الحدث" back /><div className="denied"><Lock size={32} className="errc" /><h2>الحدث ده تبع أسرة تانية</h2></div></>
  const sum = R.quotaSum(e)
  const [exM, setExM] = useState(''); const [exR, setExR] = useState('')
  const over = e.quota.on && sum > e.capacity
  return (
    <>
      <TopBar title={src ? 'إعدادات الحدث' : 'حدث جديد'} back />
      <div className="scroll-area">
        {!canEdit && <Warn tone="info">ده حدث على مستوى الكنيسة. تقدر تشوفه وتتابع حجوزات أسرتك، والتعديل لأمين عام الخدمة.</Warn>}
        <div className="card stack" style={{ marginBottom: 14 }}>
          <div className="lbl">تبع</div>
          {v.sc.general ? <select className="input" aria-label="الحدث تبع" value={e.familyId ?? ''} onChange={(x) => up({ familyId: x.target.value || undefined })}><option value="">الكنيسة كلها</option>{s.org.families.filter((f) => !f.archived).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select> : <div className="small">{e.familyId ? R.familyName(s, e.familyId) : 'الكنيسة كلها'}</div>}
          <p className="tiny mute" style={{ margin: 0 }}>الحدث بيظهر لمخدومين {e.familyId ? R.familyName(s, e.familyId) + ' بس' : 'كل الأسر'}.</p>
        </div>
        <div className="card stack" style={{ marginBottom: 14 }}>
          <h3>الغلاف والمعرض</h3>
          {src ? <><ImageManager imgKey={`event:${src.id}:cover`} /><div className="lbl">معرض الصور</div><GalleryManager eventId={src.id} /></> : <p className="small mute" style={{ margin: 0 }}>هيتحط غلاف افتراضي حسب نوع الحدث. احفظ الحدث الأول وبعدها تقدر ترفع غلاف ومعرض صور.</p>}
        </div>
        <div className="card stack">
          <h3>البيانات الأساسية</h3>
          <Seg label="النوع" value={e.type} onChange={(v) => up({ type: v })} items={[{ id: 'trip', label: 'رحلة' }, { id: 'summer', label: 'مصيف' }, { id: 'conference', label: 'مؤتمر' }, { id: 'season', label: 'موسم' }]} />
          <Field label="الاسم" id="et"><input id="et" className="input" value={e.title} onChange={(x) => up({ title: x.target.value })} placeholder="مثلًا: رحلة دير الأنبا بيشوي" /></Field>
          <Field label="الوصف" id="ed"><textarea id="ed" className="input" value={e.desc} onChange={(x) => up({ desc: x.target.value })} /></Field>
          <Field label="المكان" id="ep"><input id="ep" className="input" value={e.place} onChange={(x) => up({ place: x.target.value })} /></Field>
          <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
            <Field label="التاريخ" id="edt"><input id="edt" type="date" className="input" value={e.date.slice(0, 10)} onChange={(x) => up({ date: x.target.value + 'T07:00' })} /></Field>
            <Field label="آخر موعد للحجز" id="edl"><input id="edl" type="date" className="input" value={e.deadline.slice(0, 10)} onChange={(x) => up({ deadline: x.target.value + 'T23:59' })} /></Field>
            <Field label="السعر للفرد (جنيه)" id="epr"><input id="epr" type="number" min={1} className="input num" value={e.price} onChange={(x) => up({ price: Number(x.target.value) })} /></Field>
            <Field label="السعة" id="ecp"><input id="ecp" type="number" min={1} className="input num" value={e.capacity} onChange={(x) => up({ capacity: Number(x.target.value) })} /></Field>
            <Field label="مهلة دفع الباقي (أيام)" id="epd"><input id="epd" type="number" min={1} className="input num" value={e.payDays} onChange={(x) => up({ payDays: Number(x.target.value) })} /></Field>
            <Field label="توكن حضور الحدث" id="eat" hint="مثلًا المؤتمر 30"><input id="eat" type="number" min={0} className="input num" value={e.attendTokens} onChange={(x) => up({ attendTokens: Number(x.target.value) })} /></Field>
          </div>
          <div className="lbl">أقل نسبة بالتوكن</div>
          <div className="row between"><Stepper label="أقل نسبة" value={e.minPct} onChange={(v) => up({ minPct: v })} min={0} max={100} step={5} suffix="%" /><span className="small mute">= {R.n(R.minTokens(e))} توكن</span></div>
          <div className="lbl">الحالة</div>
          <Seg label="الحالة" value={e.status} onChange={(v) => up({ status: v })} items={[{ id: 'draft', label: 'مسودة' }, { id: 'open', label: 'مفتوح' }, { id: 'soon', label: 'قريبًا' }, { id: 'closed', label: 'منتهي' }]} />
        </div>

        <div className="card stack" style={{ marginTop: 14 }}>
          <div className="row between"><div><h3>شرط الحضور</h3><p className="tiny mute">لكل رحلة على حدة</p></div><Switch label="تطبيق شرط الحضور" on={e.cond.on} onChange={(v) => up({ cond: { ...e.cond, on: v } })} /></div>
          {e.cond.on && <>
            <div className="row between"><span className="lbl">النسبة المطلوبة</span><Stepper label="النسبة" value={e.cond.pct} onChange={(v) => up({ cond: { ...e.cond, pct: v } })} min={0} max={100} step={5} suffix="%" /></div>
            <div className="lbl">فترة الحساب</div>
            <Seg label="فترة الحساب" value={e.cond.period} onChange={(v) => up({ cond: { ...e.cond, period: v } })} items={[{ id: '1m', label: 'شهر' }, { id: '3m', label: '3 شهور' }, { id: '6m', label: '6 شهور' }, { id: 'custom', label: 'مخصصة' }]} />
            {e.cond.period === 'custom' && <div className="row between"><span className="lbl">عدد الأسابيع</span><Stepper label="الأسابيع" value={e.cond.customWeeks} onChange={(v) => up({ cond: { ...e.cond, customWeeks: v } })} min={1} max={26} /></div>}
            <div className="lbl">الجلسات اللي بتتحسب</div>
            <div className="chips">{(['vespers', 'meeting', 'liturgy'] as const).map((k) => <button key={k} className="chip" aria-pressed={e.cond.criteria[k]} onClick={() => up({ cond: { ...e.cond, criteria: { ...e.cond.criteria, [k]: !e.cond.criteria[k] } } })}>{{ vespers: 'العشية', meeting: 'الاجتماع', liturgy: 'القداس' }[k]}</button>)}</div>
            <div className="small mute">مؤهلين دلوقتي: <b className="num">{v.members.filter((m) => R.eligibility(m, e).ok).length}</b> من {v.members.length}</div>
            <div className="lbl">استثناءات</div>
            {e.cond.exceptions.map((x, i) => <div key={i} className="row small"><span className="grow">{v.members.find((m) => m.id === x.memberId)?.name} — {x.reason}</span><button className="icon-btn plain" aria-label="شيل الاستثناء" onClick={() => up({ cond: { ...e.cond, exceptions: e.cond.exceptions.filter((_, k) => k !== i) } })}><Trash2 size={16} /></button></div>)}
            <div className="row wrap"><select className="input grow" aria-label="المخدوم" value={exM} onChange={(x) => setExM(x.target.value)}><option value="">اختار مخدوم غير مؤهل</option>{v.members.filter((m) => !R.eligibility(m, { ...e, cond: { ...e.cond, exceptions: [] } }).ok && !e.cond.exceptions.some((x) => x.memberId === m.id)).slice(0, 60).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              <input className="input grow" aria-label="سبب الاستثناء" placeholder="السبب" value={exR} onChange={(x) => setExR(x.target.value)} />
              <button className="btn sm sec" onClick={() => { if (!exM || exR.trim().length < 3) { ui.toast('اختار مخدوم واكتب السبب', 'err'); return } up({ cond: { ...e.cond, exceptions: [...e.cond.exceptions, { memberId: exM, reason: exR }] } }); setExM(''); setExR('') }}>استثني</button></div>
          </>}
        </div>

        <div className="card stack" style={{ marginTop: 14 }}>
          <div className="row between"><div><h3>حصص الفصول</h3><p className="tiny mute">قايمة انتظار لكل فصل لما تكون مفعّلة، وقايمة عامة لما تكون مقفولة</p></div><Switch label="تطبيق حصة الفصل" on={e.quota.on} onChange={(v) => up({ quota: { ...e.quota, on: v } })} /></div>
          {e.quota.on && <>
            {v.classes.map((c) => <div key={c.id} className="row between"><span className="small">{c.name}</span><Stepper label={c.short} value={e.quota.seats[c.id] ?? 0} onChange={(v) => up({ quota: { ...e.quota, seats: { ...e.quota.seats, [c.id]: v } } })} min={0} max={e.capacity} /></div>)}
            <div className={'scan-result ' + (over ? 'err' : 'ok')} style={{ alignItems: 'center' }}>{over ? <CircleX size={18} /> : <CircleCheck size={18} />}<span className="small">المجموع {sum} من سعة {e.capacity}{over ? `: قلّل ${sum - e.capacity}` : ''}</span></div>
          </>}
          <div className="lbl">أولوية الحجز وترتيب الانتظار</div>
          <Seg label="الأولوية" value={e.priority} onChange={(v) => up({ priority: v })} items={[{ id: 'first', label: 'أسبقية الحجز' }, { id: 'attendance', label: 'نسبة الحضور' }, { id: 'balance', label: 'رصيد التوكن' }]} />
          <p className="tiny mute">لما حد يلغي، المكان بيروح أوتوماتيك لأول مخدوم مؤهل في الانتظار حسب الأولوية والحصة.</p>
        </div>

        <div className="card stack" style={{ marginTop: 14 }}>
          <h3>الدفع والاعتماد</h3>
          {(!s.config.payMethods.cash || !s.config.payMethods.instapay) && <Warn tone="info">{!s.config.payMethods.cash ? 'الكاش' : 'InstaPay'} مقفول من الإعدادات العامة، فمش هيظهر في الحجز حتى لو مفعّل هنا.</Warn>}
          <div className="row between"><span className="small">كاش</span><Switch label="الدفع كاش" on={e.methods.cash} onChange={(v) => { if (!v && !e.methods.instapay) { ui.toast('لازم طريقة دفع واحدة على الأقل', 'err'); return } up({ methods: { ...e.methods, cash: v } }) }} /></div>
          <div className="row between"><span className="small">InstaPay (بصورة التحويل والرقم المرجعي)</span><Switch label="الدفع InstaPay" on={e.methods.instapay} onChange={(v) => { if (!v && !e.methods.cash) { ui.toast('لازم طريقة دفع واحدة على الأقل', 'err'); return } up({ methods: { ...e.methods, instapay: v } }) }} /></div>
          <div className="row between"><div><span className="small">الحجز محتاج اعتماد خادم</span><div className="tiny mute">لو مقفول، الحجز بيتسجل على طول والتحويلات بس هي اللي بتتراجع</div></div><Switch label="الحجز محتاج اعتماد" on={e.needsApproval} onChange={(v) => up({ needsApproval: v })} /></div>
          <div className="lbl">المسؤول عن جمع الاشتراكات لكل فصل</div>
          <CollectorsEditor value={e.collectors} onChange={(v) => up({ collectors: v })} eventId={e.id} />
          <p className="tiny mute">الترتيب: المسؤول ← الاحتياطي ← أمين الخدمة. بيظهر هنا الخدام المصرّح لهم باعتماد المدفوعات بس (من ملف الخادم). أمين الخدمة يقدر يعتمد أي حاجة.</p>
        </div>

        <div className="card stack" style={{ marginTop: 14 }}>
          <h3>جدول الإلغاء والاسترداد</h3>
          {e.refund.map((r, i) => <div key={i} className="row"><span className="small">قبل</span><input className="input num" style={{ width: 80 }} type="number" min={0} aria-label="أيام قبل الحدث" value={r.daysBefore} onChange={(x) => { const rf = [...e.refund]; rf[i] = { ...r, daysBefore: Number(x.target.value) }; up({ refund: rf }) }} /><span className="small">يوم: يرجع</span><input className="input num" style={{ width: 80 }} type="number" min={0} max={100} aria-label="نسبة الاسترداد" value={r.refundPct} onChange={(x) => { const rf = [...e.refund]; rf[i] = { ...r, refundPct: Number(x.target.value) }; up({ refund: rf }) }} /><span className="small">%</span><button className="icon-btn plain" aria-label="شيل المرحلة" onClick={() => up({ refund: e.refund.filter((_, k) => k !== i) })}><Trash2 size={16} /></button></div>)}
          <button className="btn sm sec" onClick={() => up({ refund: [...e.refund, { daysBefore: 7, refundPct: 25 }] })}><Plus size={15} /> مرحلة</button>
        </div>

        <button className="btn pri block" style={{ marginTop: 16 }} disabled={over || !canEdit} onClick={() => { if (e.title.trim().length < 3) { ui.toast('اكتب اسم الحدث', 'err'); return } if (e.deadline > e.date) { ui.toast('آخر موعد للحجز لازم يكون قبل الحدث', 'err'); return } if (e.price <= 0 || e.capacity <= 0) { ui.toast('السعر والسعة لازم يكونوا أكبر من صفر', 'err'); return } const r = st.saveEvent(e); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go('a-events') }}>{src ? 'احفظ التعديلات' : e.status === 'open' ? 'احفظ وانشر' : 'احفظ الحدث'}</button>
        {!src && e.status === 'draft' && <p className="tiny mute" style={{ textAlign: 'center', marginTop: 6 }}>المسودة مش بتظهر للمخدومين. غيّر الحالة لـ«مفتوح» علشان تنشر.</p>}
      </div>
    </>
  )
}

function EventBookings({ param }: { param?: string }) {
  const v = useVis()
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const e = v.events.find((x) => x.id === param) ?? v.events[0]
  const [f, setF] = useState<'all' | BookingStatus>('all')
  const bs = v.bookings.filter((b) => b.eventId === e.id)
  const count = (k: BookingStatus) => bs.filter((b) => b.status === k).length
  const order: BookingStatus[] = ['pending_payment', 'partially_paid', 'confirmed', 'attended', 'no_show', 'waitlisted', 'cancelled', 'refunded']
  const list = bs.filter((b) => f === 'all' || b.status === f).sort((a, b) => a.at.localeCompare(b.at))
  const wait = R.waitOrder(s, e, bs.filter((b) => b.status === 'waitlisted'))
  return (
    <>
      <TopBar title="حجوزات الحدث" sub={e.title} back />
      <div className="scroll-area">
        <div className="kpis"><div className="kpi"><div className="v">{R.seatsInfo(s, e).used}/{e.capacity}</div><div className="l">محجوز</div></div><div className="kpi"><div className="v">{R.n(bs.filter((b) => R.ACTIVE.includes(b.status)).reduce((a, b) => a + b.tokens, 0))}</div><div className="l">توكن</div></div><div className="kpi"><div className="v">{R.n(bs.filter((b) => R.ACTIVE.includes(b.status)).reduce((a, b) => a + b.cashPaid, 0))}</div><div className="l">كاش اتحصّل</div></div><div className="kpi"><div className="v">{count('waitlisted')}</div><div className="l">انتظار</div></div></div>
        <Section title="دورة حياة الحجز">
          <div className="chips" style={{ flexWrap: 'wrap' }}><button className="chip" aria-pressed={f === 'all'} onClick={() => setF('all')}>الكل ({bs.length})</button>{order.map((k) => <button key={k} className="chip" aria-pressed={f === k} onClick={() => setF(k)}>{R.STATUS_LABEL[k]} ({count(k)})</button>)}</div>
        </Section>
        {e.quota.on && <Section title="الحصص وقوايم الانتظار" action={<button className="btn sm sec" onClick={() => { const r = st.redistribute(e.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}><RotateCcw size={15} /> أعد التوزيع</button>}>
          <div className="card">{v.classes.map((c) => { const si = R.seatsInfo(s, e, c.id); return <div key={c.id} className="hbar"><span>{c.short}</span><div className="b"><i style={{ width: si.classSeats ? (si.classUsed / si.classSeats) * 100 + '%' : '0%', background: si.classUsed >= si.classSeats ? 'var(--err)' : undefined }} /></div><span className="num small">{si.classUsed}/{si.classSeats}{si.waiting ? ` +${si.waiting}` : ''}</span></div> })}</div>
        </Section>}
        {wait.length > 0 && <Section title={`قايمة الانتظار (حسب ${R.PRIORITY_LABEL[e.priority]})`}>
          <div className="list">{wait.map((b, i) => { const m = v.members.find((x) => x.id === b.memberId)!; return <Row key={b.id} icon={<span className="num" style={{ width: 22, fontWeight: 700 }}>{i + 1}</span>} title={m.name} sub={`${v.classes.find((c) => c.id === m.classId)?.short} — ${R.fmtDateTime(b.at)}`} end={<button className="btn sm pri" onClick={() => { const r = st.promote(b.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>أكّد</button>} /> })}</div>
        </Section>}
        <Section title={f === 'all' ? 'كل الحجوزات' : R.STATUS_LABEL[f]}>
          <div className="list">{list.length === 0 ? <Empty title="مفيش حجوزات في الحالة دي" /> : list.map((b) => { const m = v.members.find((x) => x.id === b.memberId)!
            return <div key={b.id} className="li" style={{ alignItems: 'flex-start' }}><Avatar name={m.name} hue={m.hue} src={m.photo} size={36} /><div className="grow"><div className="t">{m.name}</div><div className="s">{v.classes.find((c) => c.id === m.classId)?.short} — {R.fmtDateTime(b.at)}</div><div className="small">{b.status === 'waitlisted' ? 'في الانتظار' : `${R.n(b.tokens)} توكن + ${R.n(b.cashDue)} كاش (اتدفع ${R.n(b.cashPaid)})`}</div></div>
              <div style={{ display: 'grid', justifyItems: 'end', gap: 6 }}><StatusBadge s={b.status} /><button className="btn sm sec" onClick={() => ui.sheet({ title: m.name, body: <BookingActions id={b.id} /> })}>إجراءات</button></div></div> })}</div>
        </Section>
      </div>
    </>
  )
}
function BookingActions({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const b = st.s.bookings.find((x) => x.id === id)!; const e = st.s.events.find((x) => x.id === b.eventId)!
  const left = b.cashDue - b.cashPaid
  const [amt, setAmt] = useState(Math.max(1, left))
  const rf = R.refundPctFor(e, st.today)
  return (
    <div className="stack">
      <div className="row between"><StatusBadge s={b.status} /><span className="small mute">{R.fmtDateTime(b.at)}</span></div>
      <ol className="small" style={{ margin: 0, paddingInlineStart: 18 }}>{b.history.map((h, i) => <li key={i}><b>{R.STATUS_LABEL[h.status]}</b> — {h.note}</li>)}</ol>
      {b.approval === 'pending' && <div className="row" style={{ gap: 8 }}><Badge tone="warn">مستني اعتماد</Badge><span className="grow" /><button className="btn sm pri" onClick={() => { const r = st.decideBooking(id, true); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>اعتمد</button></div>}
      <PaymentList b={b} />
      {left > 0 && ['pending_payment', 'partially_paid'].includes(b.status) && <div className="card flat stack"><b className="small">تسجيل استلام كاش (باقي {R.n(left)})</b><div style={{ display: 'flex', justifyContent: 'center' }}><Stepper label="المبلغ" value={amt} onChange={setAmt} min={1} max={left} step={25} /></div><button className="btn pri" onClick={() => { const r = st.recordCash(id, amt); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>سجّل</button></div>}
      {b.status === 'confirmed' && <div className="row"><button className="btn sec grow" onClick={() => { const r = st.markEventAttendance(id, true); ui.toast(r.msg); ui.closeSheet() }}>حضر</button><button className="btn sec grow" onClick={() => { const r = st.markEventAttendance(id, false); ui.toast(r.msg); ui.closeSheet() }}>ما حضرش</button></div>}
      {['pending_payment', 'partially_paid', 'confirmed', 'waitlisted'].includes(b.status) && <button className="btn danger" onClick={() => ui.confirm({ title: 'تلغي الحجز؟', danger: true, ok: 'إلغاء', body: `حسب الجدول هيرجع ${rf.pct}% (فاضل ${rf.days} يوم). أول واحد مؤهل في الانتظار هياخد المكان.`, onOk: () => { const r = st.cancelBooking(id); ui.toast(r.msg, r.ok ? 'ok' : 'err'); ui.closeSheet() } })}>إلغاء الحجز</button>}
    </div>
  )
}

/* ===== Finance ===== */
function Finance() {
  const v = useVis()
  const st = useStore(); const { s, today } = st; const ui = useUI()
  const pending = v.withdrawals.filter((w) => w.status === 'pending').sort((a, b) => a.at.localeCompare(b.at))
  const done = v.withdrawals.filter((w) => w.status !== 'pending').sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10)
  const [exp, setExp] = useState(s.config.budget.expected); const [ceil, setCeil] = useState(s.config.budget.ceiling)
  const months = Array.from({ length: 4 }, (_, i) => { const d = R.parseLocal(today); const dt = new Date(d.getFullYear(), d.getMonth() - 3 + i, 1); const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
    const issued = s.ledger.filter((t) => R.monthOf(t.at) === key && (t.kind === 'earn' || t.kind === 'reversal')).reduce((a, t) => a + t.amount, 0)
    const spent = s.ledger.filter((t) => R.monthOf(t.at) === key && t.kind === 'spend').reduce((a, t) => a - t.amount, 0)
    return { key, label: R.monthName(dt.getMonth()), issued, spent } })
  const mx = Math.max(...months.map((m) => Math.max(m.issued, m.spent)), 1)
  return (
    <>
      <TopBar title="المالية" />
      <div className="scroll-area">
        <div className="grid2">
          <div className="card"><h3>ميزانية الصندوق</h3><BudgetMeter /></div>
          <div className="card stack">
            <h3>الصادر والمصروف شهريًا</h3>
            <div className="vbars">{months.map((m) => <div key={m.key} className="c" style={{ flexDirection: 'column' }}><div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 120, width: '100%', justifyContent: 'center' }}><i style={{ height: (m.issued / mx) * 120, maxWidth: 18 }} /><i className="g" style={{ height: (m.spent / mx) * 120, maxWidth: 18 }} /></div><span>{m.label}</span></div>)}</div>
            <div className="row tiny mute" style={{ gap: 14 }}><span className="row" style={{ gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--pri)', display: 'inline-block' }} /> صادر</span><span className="row" style={{ gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--gold)', display: 'inline-block' }} /> مصروف في الأحداث</span></div>
          </div>
        </div>
        {v.sc.general && <div className="card row between" style={{ marginTop: 14 }}><div><b>إيقاف السحب الكاش مؤقتًا</b><div className="small mute">الصرف في الرحلات بيفضل شغال</div></div><Switch label="إيقاف السحب الكاش" on={s.config.cashoutPaused} onChange={(v) => { const r = st.updateConfig({ cashoutPaused: v }, v ? 'إيقاف السحب الكاش مؤقتًا' : 'رجوع السحب الكاش'); ui.toast(v ? 'السحب الكاش وقف' : 'السحب الكاش رجع', r.ok ? 'ok' : 'err') }} /></div>}
        <Section title={`طلبات السحب (${pending.length})`}>
          {pending.length === 0 ? <Empty icon={<HandCoins size={26} />} title="مفيش طلبات مستنية" /> : <div className="list">{pending.map((w) => { const m = v.members.find((x) => x.id === w.memberId)!; const wl = R.wallet(s.ledger, v.withdrawals, m.id)
            return <div key={w.id} className="li" style={{ alignItems: 'flex-start' }}><Avatar name={m.name} hue={m.hue} src={m.photo} size={38} /><div className="grow"><div className="t">{m.name}</div><div className="s">{v.classes.find((c) => c.id === m.classId)?.short} — {R.fmtDateTime(w.at)}</div><div className="small">الطلب <b className="num">{R.n(w.amount)}</b> — الرصيد بعد الحجز <span className="num">{R.n(wl.available)}</span></div>
              <div className="row" style={{ marginTop: 8 }}><button className="btn sm pri" onClick={() => ui.confirm({ title: `توافق على ${R.n(w.amount)} توكن لـ ${m.name}؟`, body: 'هيتسجل في الدفتر كسحب، ويوصل للمخدوم إشعار.', ok: 'موافقة', onOk: () => { const r = st.decideWithdraw(w.id, true); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}><CircleCheck size={15} /> موافقة</button><button className="btn sm danger" onClick={() => ui.sheet({ title: 'رفض الطلب', body: <RejectForm id={w.id} /> })}><CircleX size={15} /> رفض</button></div></div></div> })}</div>}
        </Section>
        <Section title="آخر القرارات"><div className="list">{done.map((w) => { const m = v.members.find((x) => x.id === w.memberId)!; return <Row key={w.id} title={m.name} sub={`${R.fmtDate(w.at)}${w.reason ? ' — ' + w.reason : ''}`} end={<div className="row"><span className="num small">{R.n(w.amount)}</span><Badge tone={w.status === 'approved' ? 'ok' : w.status === 'rejected' ? 'err' : 'mute'}>{{ approved: 'اتوافق', rejected: 'اترفض', cancelled: 'اتلغى', pending: '' }[w.status]}</Badge></div>} /> })}</div></Section>
        {!v.sc.general && <p className="tiny mute" style={{ marginTop: 10 }}>الميزانية وإيقاف السحب على مستوى الكنيسة لأمين عام الخدمة. هنا بتشوف طلبات سحب أسرتك بس.</p>}
        {v.sc.general && <Section title="إعدادات الميزانية">
          <div className="card stack">
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
              <Field label="المتوقع للسنة" id="bx"><input id="bx" type="number" className="input num" value={exp} onChange={(e) => setExp(Number(e.target.value))} /></Field>
              <Field label="السقف المعتمد" id="bc"><input id="bc" type="number" className="input num" value={ceil} onChange={(e) => setCeil(Number(e.target.value))} /></Field>
            </div>
            <button className="btn sec" onClick={() => { if (exp <= 0 || ceil < exp) { ui.toast('السقف لازم يكون أكبر من أو يساوي المتوقع', 'err'); return } const r = st.updateConfig({ budget: { ...s.config.budget, expected: exp, ceiling: ceil } }, `الميزانية: متوقع ${R.n(exp)}، سقف ${R.n(ceil)}`); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>احفظ</button>
            <p className="tiny mute">راجع التكلفة الفعلية بعد أول ربع سنة، وعدّل القيم قبل ما المخدومين يتعودوا عليها.</p>
          </div>
        </Section>}
      </div>
    </>
  )
}
function RejectForm({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [r, setR] = useState('')
  return <div className="stack"><Chips label="أسباب جاهزة" value={r} onChange={setR} items={['الميزانية قربت من السقف', 'محتاج نتكلم الأول', 'الطلب مكرر'].map((x) => ({ id: x, label: x }))} /><Field label="السبب" id="rj"><input id="rj" className="input" value={r} onChange={(e) => setR(e.target.value)} /></Field><p className="tiny mute">التوكن المحجوزة هترجع لرصيد المخدوم بحركة جديدة.</p><button className="btn danger" onClick={() => { const x = st.decideWithdraw(id, false, r); ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) ui.closeSheet() }}>ارفض الطلب</button></div>
}

/* ===== Settings (all operational rules) ===== */
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const CFG_LABEL: Record<string, string> = {
  annualCap: 'السقف السنوي', monthlyExtraCap: 'سقف البنود الإضافية', initiativePerMonth: 'المبادرة في الشهر', encouragePerMonth: 'شجّع صاحبك في الشهر', retreatPerQuarter: 'الخلوة في الربع', bibleWeeklyCap: 'سقف الكتاب المقدس الأسبوعي',
  meetingCutoff: 'ميعاد الاجتماع', weekRequired: 'حضور الأسبوع المطلوب', manualFlagThreshold: 'تنبيه الحضور اليدوي', qrSeconds: 'تجديد الكود', serviceYearMonth: 'بداية السنة الخدمية', reminderDays: 'التذكير قبل المهلة',
  withdrawMin: 'أقل سحب', withdrawPerQuarter: 'السحب في الربع', defaultMinPct: 'أقل نسبة توكن افتراضية', instapayHandle: 'عنوان InstaPay', instapayName: 'اسم مستلم InstaPay', instapayPhone: 'موبايل InstaPay', appUrl: 'رابط التطبيق',
  followServantWeeks: 'غياب لخادم الفصل', followAdminWeeks: 'غياب للأمين', 'payMethods.cash': 'الدفع كاش', 'payMethods.instapay': 'الدفع InstaPay', 'booking.defaultPayDays': 'مهلة الدفع الافتراضية', 'booking.defaultNeedsApproval': 'الاعتماد الافتراضي للحجز',
  'booking.autoCancelExpired': 'الإلغاء التلقائي بعد المهلة', 'booking.defaultRefund': 'جدول الإلغاء الافتراضي', defaultCollectors: 'مسؤولو التحصيل الافتراضيين', 'features.bible': 'الكتاب المقدس اليومي', 'features.withdraw': 'سحب الكاش', 'features.rankings': 'الترتيب للخدام', 'features.badges': 'الشارات',
  'streakWeeks.streak4': 'أول مكافأة سلسلة (أسابيع)', 'streakWeeks.streak8': 'تاني مكافأة سلسلة (أسابيع)', 'streakWeeks.streak12': 'تالت مكافأة / طول الدورة (أسابيع)',
}
function diffConfig(a: unknown, b: unknown, path = ''): string[] {
  if (JSON.stringify(a) === JSON.stringify(b)) return []
  const lbl = (p: string) => CFG_LABEL[p] ?? (p.startsWith('values.') ? R.ACTIVITY[p.slice(7) as ActivityKey]?.label : p.startsWith('templates.') ? 'قالب: ' + R.TEMPLATE_LABEL[p.slice(10) as keyof typeof R.TEMPLATE_LABEL] : p.startsWith('budget.') ? 'الميزانية' : p) ?? p
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !CFG_LABEL[path]) return Object.keys({ ...(a as object), ...(b as object) }).flatMap((k) => diffConfig((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], path ? path + '.' + k : k))
  const show = (v: unknown) => typeof v === 'boolean' ? (v ? 'مفعّل' : 'مقفول') : typeof v === 'object' ? 'اتعدّل' : String(v).slice(0, 30)
  return [`${lbl(path)}: ${show(a)} ← ${show(b)}`]
}
function Rules() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const [c, setC] = useState<Config>(() => structuredClone(s.config))
  const [sec, setSec] = useState<'earn' | 'attend' | 'book' | 'pay' | 'notify' | 'features'>('earn')
  const keys: ActivityKey[] = ['vespers', 'meeting', 'meeting_late', 'liturgy', 'bible', 'special', 'initiative', 'encourage', 'monthly', 'retreat', 'conference', 'competition', 'streak4', 'streak8', 'streak12']
  const num = (label: string, v: number, set: (n: number) => void, id: string, hint?: string, min = 0) => <div className="row between" style={{ padding: '6px 0' }}><label htmlFor={id} className="small" style={{ fontWeight: 500 }}>{label}{hint && <div className="tiny mute">{hint}</div>}</label><input id={id} type="number" min={min} className="input num" style={{ width: 96, minHeight: 42, textAlign: 'center' }} value={v} onChange={(e) => set(Number(e.target.value))} /></div>
  const sw = (label: string, on: boolean, set: (v: boolean) => void, hint?: string) => <div className="row between" style={{ padding: '8px 0' }}><div><span className="small" style={{ fontWeight: 500 }}>{label}</span>{hint && <div className="tiny mute">{hint}</div>}</div><Switch label={label} on={on} onChange={set} /></div>
  const changes = diffConfig(s.config, c)
  const validate = () => {
    const w = c.streakWeeks
    if (!(w.streak4 >= 1 && w.streak4 < w.streak8 && w.streak8 < w.streak12 && w.streak12 <= 16)) return 'أسابيع مكافآت السلسلة لازم تكون متصاعدة ومن 1 لـ 16'
    if (c.withdrawMin <= 0 || c.annualCap <= 0) return 'السقوف لازم تكون أكبر من صفر'
    if (!c.payMethods.cash && !c.payMethods.instapay) return 'لازم طريقة دفع واحدة على الأقل'
    if (c.payMethods.instapay && !/^[^\s@]+@[^\s@]+$/.test(c.instapayHandle) && !/^01[0-9]{9}$/.test(c.instapayHandle)) return 'عنوان InstaPay لازم يكون زي name@instapay أو رقم موبايل'
    if (c.instapayPhone && !/^01[0-9]{9}$/.test(c.instapayPhone)) return 'موبايل InstaPay لازم 11 رقم ويبدأ بـ 01'
    if (c.booking.defaultPayDays < 1 || c.reminderDays < 0) return 'مهلة الدفع والتذكير لازم أرقام موجبة'
    if (c.defaultMinPct < 0 || c.defaultMinPct > 100) return 'أقل نسبة توكن من 0 لـ 100'
    for (const [k, v] of Object.entries(c.templates)) if (!v.trim()) return `قالب «${R.TEMPLATE_LABEL[k as keyof typeof R.TEMPLATE_LABEL]}» فاضي`
    return ''
  }
  const save = () => {
    if (!changes.length) { ui.toast('مفيش تغييرات', 'info'); return }
    const err = validate(); if (err) { ui.toast(err, 'err'); return }
    ui.confirm({ title: `تحفظ ${changes.length} تعديل؟`, body: <div><ul style={{ margin: 0, paddingInlineStart: 18 }}>{changes.slice(0, 10).map((x) => <li key={x}>{x}</li>)}</ul>{changes.length > 10 && <p className="tiny mute">و{changes.length - 10} كمان</p>}<p className="tiny mute">بيتطبق على الحركات الجاية بس. الحركات المالية القديمة ما بتتغيرش.</p></div>, ok: 'احفظ', onOk: () => { ui.busy('بنحفظ الإعدادات', 450).then(() => { const r = st.updateConfig(c, changes.join('، ')); ui.toast(r.ok ? 'اتحفظ واتطبق فورًا' : r.msg, r.ok ? 'ok' : 'err') }) } })
  }
  const tplKeys = Object.keys(c.templates) as (keyof Config['templates'])[]
  const scR = R.scopeOf(s, s.userId)
  if (!scR.general) return (
    <>
      <TopBar title="إعدادات الأسرة" back sub={R.familyName(s, scR.families[0])} />
      <div className="scroll-area">
        <Warn tone="info">الإعدادات العامة (قيم التوكن، السقوف، الدفع، القوالب، الخصائص) لأمين عام الخدمة. هنا بتغيّر اللي مسموح لأسرتك تخصّصه.</Warn>
        {scR.families.map((fid) => <Section key={fid} title={R.familyName(s, fid)}><FamilySettings familyId={fid} /></Section>)}
      </div>
    </>
  )
  return (
    <>
      <TopBar title="الإعدادات" back sub="كل قواعد التشغيل من غير تعديل كود" />
      <div className="scroll-area">
        <div className="card tint small">التعديل بيتطبق فورًا على الشاشات والعمليات الجاية. الحركات المالية القديمة في الدفتر ما بتتغيرش، وكل تعديل بيتسجل باسمك في سجل التدقيق.</div>
        <button className="btn sec block" style={{ marginTop: 8 }} onClick={() => nav.go('k-settings')}>إعدادات التشغيل والبيانات (العناوين، الخرائط، الاستيراد، الحسابات، الدعوات، الواتساب، القوالب، الإشعارات، الأجهزة، الإصدارات)</button>
        <div style={{ marginTop: 12 }}><Chips label="القسم" value={sec} onChange={setSec} items={[{ id: 'earn', label: 'التوكن والسقوف' }, { id: 'attend', label: 'الحضور والسلسلة' }, { id: 'book', label: 'الحجز والإلغاء' }, { id: 'pay', label: 'الدفع والسحب' }, { id: 'notify', label: 'الإشعارات' }, { id: 'features', label: 'الخصائص' }]} /></div>
        {sec === 'earn' && <>
          <Section title="قيم البنود (توكن)"><div className="card">{keys.map((k) => num(R.ACTIVITY[k].label, c.values[k], (v) => setC({ ...c, values: { ...c.values, [k]: v } }), 'v' + k))}</div></Section>
          <Section title="سقوف الكسب"><div className="card">
            {num('السقف السنوي للمخدوم', c.annualCap, (v) => setC({ ...c, annualCap: v }), 'r1', undefined, 1)}
            {num('سقف البنود الإضافية في الشهر', c.monthlyExtraCap, (v) => setC({ ...c, monthlyExtraCap: v }), 'r2', 'المبادرة وشجّع صاحبك والمسابقات')}
            {num('المبادرة: مرات في الشهر', c.initiativePerMonth, (v) => setC({ ...c, initiativePerMonth: v }), 'r3')}
            {num('شجّع صاحبك: مرات في الشهر', c.encouragePerMonth, (v) => setC({ ...c, encouragePerMonth: v }), 'r4')}
            {num('الخلوة: مرات في الربع', c.retreatPerQuarter, (v) => setC({ ...c, retreatPerQuarter: v }), 'r5')}
            {num('الكتاب المقدس: سقف الأسبوع', c.bibleWeeklyCap, (v) => setC({ ...c, bibleWeeklyCap: v }), 'r6')}
          </div></Section>
          <Section title="السنة الخدمية"><div className="card"><div className="row between"><label htmlFor="sy" className="small">بتبدأ أول شهر</label><select id="sy" className="input" style={{ width: 140, minHeight: 42 }} value={c.serviceYearMonth} onChange={(e) => setC({ ...c, serviceYearMonth: Number(e.target.value) })}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div><p className="tiny mute" style={{ marginTop: 6 }}>بيأثر على توكن السنة والسقف السنوي والتقارير والميزانية.</p></div></Section>
        </>}
        {sec === 'attend' && <>
          <Section title="قواعد الحضور"><div className="card">
            <div className="row between" style={{ padding: '6px 0' }}><span className="small" style={{ fontWeight: 500 }}>الأسبوع بيتحسب لو حضر<div className="tiny mute">من العشية والاجتماع والقداس</div></span><Stepper label="عدد الجلسات" value={c.weekRequired} onChange={(v) => setC({ ...c, weekRequired: v })} min={1} max={3} suffix=" من 3" /></div>
            <div className="row between" style={{ padding: '6px 0' }}><label htmlFor="r7" className="small">ميعاد فصل الاجتماع<div className="tiny mute">قبل {R.hm(c.meetingCutoff)}: {c.values.meeting} توكن، بعدها {c.values.meeting_late}</div></label><input id="r7" type="time" className="input" style={{ width: 120, minHeight: 42 }} value={c.meetingCutoff} onChange={(e) => setC({ ...c, meetingCutoff: e.target.value })} /></div>
            {num('تجديد الكود (ثانية)', c.qrSeconds, (v) => setC({ ...c, qrSeconds: Math.max(30, Math.min(60, v)) }), 'f3', 'من 30 لـ 60')}
            {num('تنبيه الحضور اليدوي المتكرر (مرات في 30 يوم)', c.manualFlagThreshold, (v) => setC({ ...c, manualFlagThreshold: v }), 'f4')}
            {num('غياب يوصل لخادم الفصل (أسابيع)', c.followServantWeeks, (v) => setC({ ...c, followServantWeeks: v }), 'f1')}
            {num('غياب يوصل للأمين (أسابيع)', c.followAdminWeeks, (v) => setC({ ...c, followAdminWeeks: v }), 'f2')}
          </div></Section>
          <Section title="مكافآت السلسلة"><div className="card">
            {num(`أول مكافأة بعد (أسابيع) — ${c.values.streak4} توكن`, c.streakWeeks.streak4, (v) => setC({ ...c, streakWeeks: { ...c.streakWeeks, streak4: v } }), 'sw1', undefined, 1)}
            {num(`تاني مكافأة بعد (أسابيع) — ${c.values.streak8} توكن`, c.streakWeeks.streak8, (v) => setC({ ...c, streakWeeks: { ...c.streakWeeks, streak8: v } }), 'sw2', undefined, 1)}
            {num(`تالت مكافأة وطول الدورة — ${c.values.streak12} توكن`, c.streakWeeks.streak12, (v) => setC({ ...c, streakWeeks: { ...c.streakWeeks, streak12: v } }), 'sw3', 'بعدها الدورة بتبدأ من الأول', 1)}
            <p className="tiny mute">قيم المكافآت نفسها من «التوكن والسقوف». لو السلسلة اتقطعت بتبدأ من الأول ومفيش توكن بيتخصم.</p>
          </div></Section>
        </>}
        {sec === 'book' && <>
          <Section title="افتراضيات الأحداث الجديدة"><div className="card">
            {num('أقل نسبة بالتوكن %', c.defaultMinPct, (v) => setC({ ...c, defaultMinPct: v }), 'w3')}
            {num('مهلة دفع الباقي (أيام)', c.booking.defaultPayDays, (v) => setC({ ...c, booking: { ...c.booking, defaultPayDays: v } }), 'bd1', undefined, 1)}
            {sw('الحجز محتاج اعتماد', c.booking.defaultNeedsApproval, (v) => setC({ ...c, booking: { ...c.booking, defaultNeedsApproval: v } }), 'التوكن بتتحجز لحد الاعتماد')}
            <p className="tiny mute">بتتنسخ لكل حدث جديد، وتقدر تغيّرها في إعدادات الحدث نفسه.</p>
          </div></Section>
          <Section title="المهلة والتذكير"><div className="card">
            {num('تذكير قبل مهلة الدفع (أيام)', c.reminderDays, (v) => setC({ ...c, reminderDays: v }), 'rm1')}
            {sw('إلغاء تلقائي بعد المهلة', c.booking.autoCancelExpired, (v) => setC({ ...c, booking: { ...c.booking, autoCancelExpired: v } }), 'بجدول الإلغاء، والمكان بيروح للانتظار. الحجوزات اللي فيها تحويل مستني مراجعة ما بتتلغيش.')}
          </div></Section>
          <Section title="جدول الإلغاء والاسترداد الافتراضي"><div className="card stack">
            {c.booking.defaultRefund.map((r, i) => <div key={i} className="row"><span className="small">قبل</span><input className="input num" style={{ width: 72 }} type="number" min={0} aria-label="أيام قبل الحدث" value={r.daysBefore} onChange={(x) => { const rf = [...c.booking.defaultRefund]; rf[i] = { ...r, daysBefore: Number(x.target.value) }; setC({ ...c, booking: { ...c.booking, defaultRefund: rf } }) }} /><span className="small">يوم: يرجع</span><input className="input num" style={{ width: 72 }} type="number" min={0} max={100} aria-label="نسبة الاسترداد" value={r.refundPct} onChange={(x) => { const rf = [...c.booking.defaultRefund]; rf[i] = { ...r, refundPct: Number(x.target.value) }; setC({ ...c, booking: { ...c.booking, defaultRefund: rf } }) }} /><span className="small">%</span><button className="icon-btn plain" aria-label="شيل المرحلة" onClick={() => setC({ ...c, booking: { ...c.booking, defaultRefund: c.booking.defaultRefund.filter((_, k) => k !== i) } })}><Trash2 size={16} /></button></div>)}
            <button className="btn sm sec" onClick={() => setC({ ...c, booking: { ...c.booking, defaultRefund: [...c.booking.defaultRefund, { daysBefore: 7, refundPct: 25 }] } })}><Plus size={15} /> مرحلة</button>
          </div></Section>
          <Section title="مسؤولو التحصيل الافتراضيين"><CollectorsEditor value={c.defaultCollectors} onChange={(v) => setC({ ...c, defaultCollectors: v })} /><p className="tiny mute" style={{ marginTop: 6 }}>بيتنسخوا لكل حدث جديد. لتغيير حدث موجود افتح إعداداته. التصريح باعتماد المدفوعات من ملف كل خادم.</p></Section>
        </>}
        {sec === 'pay' && <>
          <Section title="طرق الدفع"><div className="card">
            {sw('كاش للخادم المسؤول', c.payMethods.cash, (v) => setC({ ...c, payMethods: { ...c.payMethods, cash: v } }))}
            {sw('InstaPay بصورة ورقم مرجعي', c.payMethods.instapay, (v) => setC({ ...c, payMethods: { ...c.payMethods, instapay: v } }))}
          </div></Section>
          <Section title="بيانات مستلم InstaPay"><div className="card stack">
            <Field label="العنوان (name@instapay أو موبايل)" id="ip1"><input id="ip1" className="input ltr" value={c.instapayHandle} onChange={(e) => setC({ ...c, instapayHandle: e.target.value.trim() })} /></Field>
            <Field label="اسم المستلم اللي هيظهر" id="ip2"><input id="ip2" className="input" value={c.instapayName} onChange={(e) => setC({ ...c, instapayName: e.target.value })} /></Field>
            <Field label="موبايل المستلم (اختياري)" id="ip3"><input id="ip3" className="input num ltr" inputMode="tel" value={c.instapayPhone} onChange={(e) => setC({ ...c, instapayPhone: e.target.value.replace(/[^0-9]/g, '').slice(0, 11) })} /></Field>
            <p className="tiny mute">بيانات تجريبية. ما تحطش بيانات حساب حقيقي في النموذج المنشور.</p>
          </div></Section>
          <Section title="السحب الكاش"><div className="card">
            {num('أقل سحب كاش', c.withdrawMin, (v) => setC({ ...c, withdrawMin: v }), 'w1', undefined, 1)}
            {num('مرات السحب في الربع', c.withdrawPerQuarter, (v) => setC({ ...c, withdrawPerQuarter: v }), 'w2')}
          </div><p className="tiny mute" style={{ marginTop: 6 }}>الإيقاف المؤقت للسحب وسقف الميزانية وتنبيهاتها من «المالية».</p><button className="btn sm sec" style={{ marginTop: 6 }} onClick={() => nav.go('a-finance')}>الميزانية والسحب</button></Section>
          <Section title="رابط التطبيق"><div className="card"><Field label="الرابط اللي بيتبعت في رسالة واتساب" id="w5"><input id="w5" className="input ltr" value={c.appUrl} onChange={(e) => setC({ ...c, appUrl: e.target.value.trim() })} /></Field></div></Section>
        </>}
        {sec === 'notify' && <Section title="قوالب الرسايل والإشعارات">
          <div className="stack">{tplKeys.map((k) => <div key={k} className="card stack" style={{ gap: 6 }}>
            <label htmlFor={'tp' + k} className="small" style={{ fontWeight: 600 }}>{R.TEMPLATE_LABEL[k]}</label>
            <textarea id={'tp' + k} className="input" rows={k === 'invite' ? 6 : 2} value={c.templates[k]} onChange={(e) => setC({ ...c, templates: { ...c.templates, [k]: e.target.value } })} />
            <div className="row wrap" style={{ gap: 4 }}>{R.TEMPLATE_VARS[k].map((v) => <button key={v} className="status-pill" onClick={() => setC({ ...c, templates: { ...c.templates, [k]: c.templates[k] + ' {' + v + '}' } })}>{'{' + v + '}'}</button>)}</div>
            <div className="tiny mute" style={{ whiteSpace: 'pre-wrap' }}>معاينة: {R.fillTemplate(c.templates[k], { 'الاسم': 'مارينا', 'الرابط': c.appUrl, 'المستخدم': 'tk1024', 'كلمة_السر': '483920', 'الحدث': 'رحلة دير الأنبا بيشوي', 'المسؤول': 'مريم فايز', 'الباقي': 'باقي 150 جنيه.', 'السبب': 'الصورة مش واضحة', 'المبلغ': 150, 'المهلة': '10 يناير' })}</div>
          </div>)}</div>
        </Section>}
        {sec === 'features' && <Section title="إظهار الخصائص الاختيارية"><div className="card">
          {sw('سؤال الكتاب المقدس اليومي', c.features.bible, (v) => setC({ ...c, features: { ...c.features, bible: v } }), 'في رئيسية المخدوم')}
          {sw('طلب سحب كاش', c.features.withdraw, (v) => setC({ ...c, features: { ...c.features, withdraw: v } }), 'لو مقفول الشاشة بتتقفل والطلبات القديمة بتفضل في المالية')}
          {sw('شارات الإنجاز', c.features.badges, (v) => setC({ ...c, features: { ...c.features, badges: v } }), 'شارات من غير ترتيب ولا مقارنة')}
        </div></Section>}
        {sec === 'features' && <Section title="تخصيص الأسر">
          <div className="list">{s.org.families.filter((f) => !f.archived).map((f) => <Row key={f.id} icon={<Img src={f.logo} className="thumb" style={{ width: 34, height: 34, borderRadius: '50%' }} />} title={f.name} sub={f.overrides && Object.keys(f.overrides).length ? `${Object.keys(f.overrides).length} إعدادات مخصصة` : 'ماشية على الإعدادات العامة'} onClick={() => ui.sheet({ title: 'إعدادات ' + f.name, body: <FamilySettings familyId={f.id} /> })} />)}</div>
        </Section>}
        {sec === 'features' && <Section title="خصوصية الصور"><div className="card">
          {sw('المخدوم يغيّر صورته بنفسه', c.privacy.memberSelfPhoto, (v) => setC({ ...c, privacy: { ...c.privacy, memberSelfPhoto: v } }))}
          {sw('خادم الفصل يرفع صور مخدومين فصله', c.privacy.servantMemberPhoto, (v) => setC({ ...c, privacy: { ...c.privacy, servantMemberPhoto: v } }), 'ومعاها صلاحية «صور المخدومين» من الأدوار')}
          {sw('لازم موافقة ولي الأمر قبل رفع صورة مخدوم', c.privacy.guardianConsent, (v) => setC({ ...c, privacy: { ...c.privacy, guardianConsent: v } }), 'بتتسجل مع الصورة')}
          <p className="tiny mute">صور المخدومين بتظهر للخدام والأمين بس، ومش بتظهر لمخدومين تانيين.</p>
        </div></Section>}
        <div className="row" style={{ marginTop: 16, position: 'sticky', bottom: 8 }}><button className="btn sec grow" disabled={!changes.length} onClick={() => setC(structuredClone(s.config))}>تراجع</button><button className="btn pri grow" onClick={save}>احفظ{changes.length ? ` (${changes.length})` : ''}</button></div>
      </div>
    </>
  )
}

/* ===== Reports ===== */
function Reports() {
  const v = useVis()
  const { s, today } = useStore(); const ui = useUI()
  const [rep, setRep] = useState<'att' | 'reg' | 'abs' | 'fund' | 'exc'>('att')
  const [prog, setProg] = useState<number | null>(0)
  const gen = async () => { for (let p = 0; p <= 100; p += 25) { setProg(p); await wait(90) } setProg(null) }
  useEffect(() => { gen() }, [])
  const ys = R.serviceYearStart(today)
  const rows: string[][] = rep === 'att' ? [['الفصل', 'العدد', 'العشية %', 'الاجتماع %', 'القداس %'], ...v.classes.map((c) => { const ms = v.members.filter((m) => m.classId === c.id); const p = (bit: number) => Math.round(ms.reduce((a, m) => a + m.weeks.slice(-5, -1).filter((b) => b & bit).length, 0) / (ms.length * 4) * 100); return [c.name, String(ms.length), String(p(1)), String(p(2)), String(p(4))] })]
    : rep === 'reg' ? [['الأسرة', 'الفصل', 'العدد', `سلسلة ${s.config.streakWeeks.streak4}+ أسابيع`, 'النسبة %'], ...v.classes.map((c) => { const ms = v.members.filter((m) => m.classId === c.id && m.active); const n = ms.filter((m) => R.streak(m.weeks) >= s.config.streakWeeks.streak4).length; return [R.familyName(s, c.familyId), c.name, String(ms.length), String(n), String(ms.length ? Math.round((n / ms.length) * 100) : 0)] })]
    : rep === 'abs' ? [['المخدوم', 'الفصل', 'أسابيع الغياب', 'آخر افتقاد'], ...v.members.filter((m) => R.absentWeeks(m.weeks) >= 3).map((m) => { const f = s.followups.filter((x) => x.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at))[0]; return [m.name, v.classes.find((c) => c.id === m.classId)!.short, String(R.absentWeeks(m.weeks)), f ? R.fmtDate(f.at) : 'ما اتفقدش'] })]
    : rep === 'exc' ? [['الحدث', 'عادي', 'من غير شرط حضور', 'كاش بالكامل (استثناء)', 'توكن', 'كاش مستحق', 'كاش اتأكد', 'متبقي', 'استرداد'], ...v.events.map((e) => { const bs = v.bookings.filter((b) => b.eventId === e.id && !['cancelled'].includes(b.status) && b.status !== 'waitlisted'); const std = bs.filter((b) => !b.decision?.attendanceExempt && !b.decision?.tokenExempt).length
      return [e.title, String(std), String(bs.filter((b) => b.decision?.attendanceExempt).length), String(bs.filter((b) => b.decision?.tokenExempt).length), R.n(bs.reduce((a, b) => a + b.tokens, 0)), R.n(bs.filter((b) => b.status !== 'refunded').reduce((a, b) => a + b.cashDue, 0)), R.n(bs.reduce((a, b) => a + R.verifiedPaid(b), 0)), R.n(bs.filter((b) => b.status !== 'refunded').reduce((a, b) => a + Math.max(0, b.cashDue - b.cashPaid), 0)), R.n(bs.reduce((a, b) => a + (b.refundCash ?? 0), 0))] }).filter((r) => r.slice(1, 4).some((x) => x !== '0'))]
    : [['الشهر', 'صادر', 'مصروف أحداث', 'سحب معتمد', 'استرداد'], ...Array.from({ length: 4 }, (_, i) => { const d = R.parseLocal(today); const dt = new Date(d.getFullYear(), d.getMonth() - 3 + i, 1); const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; const L = s.ledger.filter((t) => R.monthOf(t.at) === k); return [R.monthName(dt.getMonth()), String(L.filter((t) => t.kind === 'earn' || t.kind === 'reversal').reduce((a, t) => a + t.amount, 0)), String(-L.filter((t) => t.kind === 'spend').reduce((a, t) => a + t.amount, 0)), String(v.withdrawals.filter((w) => w.status === 'approved' && R.monthOf(w.at) === k).reduce((a, w) => a + w.amount, 0)), String(L.filter((t) => t.kind === 'refund').reduce((a, t) => a + t.amount, 0))] })]
  const copy = () => { const csv = rows.map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(',')).join('\n'); navigator.clipboard?.writeText(csv).then(() => ui.toast('اتنسخ كـ CSV. الصقه في Excel أو Google Sheets.'), () => ui.toast('المتصفح منع النسخ هنا', 'err')) }
  return (
    <>
      <TopBar title="التقارير" back />
      <div className="scroll-area">
        <Chips label="التقرير" value={rep} onChange={(x) => { setRep(x); gen() }} items={[{ id: 'att', label: 'حضور حسب الفصل' }, { id: 'reg', label: 'السلاسل حسب الفصل' }, { id: 'abs', label: 'الغياب الطويل' }, { id: 'fund', label: 'حركة الصندوق' }, { id: 'exc', label: 'الحجوزات والاستثناءات' }]} />
        <p className="tiny mute" style={{ marginTop: 6 }}>{v.sc.general ? 'كل الأسر' : R.familyName(s, v.sc.families[0])} — مفيش تقارير ترتيب أفراد.</p>
        {rep === 'exc' && (() => { const xs = s.exceptions.filter((x) => R.memberInScope(s, s.userId, x.memberId)); const now = R.localISO(new Date()); const c = (k: string[]) => xs.filter((x) => k.includes(X.excLive(s, x, now))).length
          return <div className="card flat small" style={{ marginTop: 8 }}>استثناءات: {c(['active', 'expiring'])} شغالة — {c(['expired'])} خلصت — {c(['revoked'])} اتلغت — {c(['pending'])} طلبات. الحجز كاش بالكامل مش خصم ولا رحلة مجانية: المبلغ كله مستحق كاش. الأسباب مش بتظهر في التقارير.</div> })()}
        {prog !== null ? <div className="card" style={{ marginTop: 10 }}><ProgressBar value={prog} label="بنجهّز التقرير" /></div> : <><div className="card xscroll" style={{ marginTop: 10, padding: 8 }}><table className="tbl"><thead><tr>{rows[0].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.slice(1, 40).map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j} className={j ? 'num' : ''}>{x}</td>)}</tr>)}</tbody></table>{rows.length > 41 && <p className="tiny mute" style={{ padding: 6 }}>وكمان {rows.length - 41} صف في الملف</p>}</div></>}
        <button className="btn pri block" style={{ marginTop: 12 }} onClick={copy}><Copy size={18} /> انسخ التقرير (CSV)</button>
        <p className="tiny mute" style={{ marginTop: 6 }}>التحميل المباشر مقفول في وضع العرض، فبننسخ التقرير بدل كده.</p>
      </div>
    </>
  )
}

function Audit() {
  const v = useVis()
  const { s } = useStore(); const [f, setF] = useState<'all' | 'flag'>('all')
  const list = v.audit.filter((a) => f === 'all' || a.flag)
  return (
    <>
      <TopBar title="سجل التدقيق" back />
      <div className="scroll-area">
        <Chips label="فلتر" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل', count: v.audit.length }, { id: 'flag', label: 'أنماط غير طبيعية', count: v.audit.filter((a) => a.flag).length }]} />
        <div className="list" style={{ marginTop: 8 }}>{list.map((a) => <Row key={a.id} icon={<IconTile tone={a.flag ? 'err' : 'pri'}>{a.flag ? <Flag size={18} /> : <ClipboardList size={18} />}</IconTile>} title={<span>{a.action}{a.flag && <Badge tone="err">محتاج مراجعة</Badge>}</span>} sub={`${a.detail} — ${v.staff.find((x) => x.id === a.by)?.name ?? v.members.find((x) => x.id === a.by)?.name ?? a.by} — ${R.fmtDateTime(a.at)}`} />)}</div>
        <p className="tiny mute" style={{ marginTop: 6 }}>السجل ما بيتمسحش ولا بيتعدل.</p>
      </div>
    </>
  )
}

/* ===== Identity & structure ===== */
function Brand() {
  const st = useStore(); const { s } = st; const ui = useUI(); const md = useMedia()
  const sc = R.scopeOf(s, s.userId)
  const myFams = s.org.families.filter((f) => !f.archived && sc.families.includes(f.id))
  const [fid, setFid] = useState(myFams[0]?.id ?? '')
  const fam = s.org.families.find((f) => f.id === fid) ?? myFams[0]
  const [names, setNames] = useState({ church: s.org.church.name, place: s.org.church.place, family: fam.name })
  const canChurch = R.canEditImage(s, s.userId, 'church.logo').ok
  const stats = md.stats()
  const slot = (k: string, t: string) => <div className="card stack" style={{ gap: 8 }}><b className="small">{t}</b><ImageManager imgKey={k} /></div>
  return (
    <>
      <TopBar title="الهوية والهيكل" back sub="هوية الكنيسة والخدمة جوه تطبيق توكن" />
      <div className="scroll-area">
        <OrgBanner edit={false} />
        <p className="tiny mute" style={{ marginTop: 8 }}>علامة توكن ثابتة. شعار وغلاف الكنيسة والخدمة بيظهروا في الدخول ورأس الشاشات ولوحة الخدمة. الخدمة هي نفسها «العيلة»، مفيش مستوى زيادة.</p>
        <Section title="الكنيسة">
          {!canChurch && <Warn tone="info">هوية الكنيسة بيديرها الأمين العام. تقدر تشوفها بس.</Warn>}
          <div className="card stack">
            <Field label="اسم الكنيسة" id="bn1"><input id="bn1" className="input" disabled={!canChurch} value={names.church} onChange={(e) => setNames({ ...names, church: e.target.value })} /></Field>
            <Field label="المكان" id="bn2"><input id="bn2" className="input" disabled={!canChurch} value={names.place} onChange={(e) => setNames({ ...names, place: e.target.value })} /></Field>
            {canChurch && <button className="btn sm sec" onClick={() => { const r = st.saveOrgNames({ church: names.church, place: names.place }); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>احفظ اسم الكنيسة</button>}
          </div>
          <div className="grid2" style={{ marginTop: 10 }}>{slot('church.logo', 'شعار الكنيسة')}{slot('church.cover', 'غلاف الكنيسة')}</div>
        </Section>
        {myFams.length > 1 && <div style={{ marginTop: 12 }}><Chips label="الأسرة" value={fam.id} onChange={(x) => { setFid(x); setNames({ ...names, family: s.org.families.find((f) => f.id === x)!.name }) }} items={myFams.map((f) => ({ id: f.id, label: f.name }))} /></div>}
        <Section title={'الأسرة: ' + fam.name}>
          <div className="card stack"><Field label="اسم الخدمة" id="bn3"><input id="bn3" className="input" value={names.family} onChange={(e) => setNames({ ...names, family: e.target.value })} /></Field>
            <button className="btn sm sec" onClick={() => { const r = st.saveOrgNames({ family: names.family, familyId: fam.id }); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>احفظ اسم الخدمة</button></div>
          <div className="grid2" style={{ marginTop: 10 }}>{slot(`family:${fam.id}:logo`, 'شعار الخدمة')}{slot(`family:${fam.id}:cover`, 'غلاف الخدمة')}</div>
        </Section>
        <Section title="شجرة الهيكل"><div className="card"><OrgTree /></div><p className="tiny mute" style={{ marginTop: 6 }}>اضغط على أي فصل تشوف خدامه ومخدوميه. زرار الكاميرا بيظهر بس على الصور اللي مسموح لك تعدّلها.</p></Section>
        <Section title="تخزين الصور في النموذج"><div className="card small">{stats.count} صورة مرفوعة على الجهاز ده — حوالي {stats.kb} ك.ب. {md.persistent ? 'محفوظة في متصفحك بس.' : 'المتصفح ده مش سامح بالتخزين، فالصور هتتمسح لما تقفل الصفحة.'} مفيش صور بتترفع على GitHub ولا على أي سيرفر.</div></Section>
      </div>
    </>
  )
}

/* ===== Readings, competitions, announcements ===== */
function Content() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [k, setK] = useState<'all' | ContentItem['kind']>('all')
  const L = { reading: 'قراءة', competition: 'مسابقة', announcement: 'إعلان' }
  const list = s.content.filter((c) => k === 'all' || c.kind === k)
  return (
    <>
      <TopBar title="القراءات والمسابقات والإعلانات" back end={<button className="btn sm pri" onClick={() => ui.sheet({ title: 'محتوى جديد', body: <ContentForm /> })}><Plus size={16} /> جديد</button>} />
      <div className="scroll-area">
        <Chips label="النوع" value={k} onChange={setK} items={[{ id: 'all', label: 'الكل' }, { id: 'reading', label: 'قراءات' }, { id: 'competition', label: 'مسابقات' }, { id: 'announcement', label: 'إعلانات' }]} />
        {list.length === 0 && <Empty title="مفيش محتوى هنا" action={<button className="btn sm pri" onClick={() => ui.sheet({ title: 'محتوى جديد', body: <ContentForm /> })}><Plus size={16} /> أضف</button>} />}
        <div className="stack" style={{ marginTop: 10 }}>{list.map((c) => (
          <div key={c.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <EditImage imgKey={'content:' + c.id} title={'صورة ' + c.title} className="block"><Img src={c.image} className="ev-cover" style={{ borderRadius: 0, aspectRatio: '21/9' }} fallback={<div className="slot-prev empty cover" style={{ borderRadius: 0, aspectRatio: '21/9' }} />} /></EditImage>
            <div style={{ padding: 12 }}><div className="row between"><Badge tone="gold">{L[c.kind]}</Badge>{!c.active && <Badge tone="mute">مخفي</Badge>}</div><b style={{ display: 'block', marginTop: 6 }}>{c.title}</b><p className="small mute" style={{ margin: '4px 0 0' }}>{c.body}</p>
              <div className="row" style={{ gap: 8, marginTop: 10 }}><button className="btn sm sec grow" onClick={() => ui.sheet({ title: 'تعديل', body: <ContentForm id={c.id} /> })}><Pencil size={15} /> تعديل</button><button className="btn sm ghost" onClick={() => ui.confirm({ title: 'تمسح المحتوى ده؟', ok: 'مسح', danger: true, onOk: () => { const r = st.deleteContent(c.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}><Trash2 size={15} /> مسح</button></div></div>
          </div>))}</div>
      </div>
    </>
  )
}
function ContentForm({ id }: { id?: string }) {
  const st = useStore(); const ui = useUI(); const src = st.s.content.find((c) => c.id === id)
  const [c, setC] = useState<ContentItem>(() => src ? { ...src } : { id: 'k' + Date.now().toString(36), kind: 'announcement', title: '', body: '', active: true, at: R.localISO(new Date()), by: st.s.userId })
  return (
    <div className="stack">
      {!src && <Seg label="النوع" value={c.kind} onChange={(v) => setC({ ...c, kind: v })} items={[{ id: 'announcement', label: 'إعلان' }, { id: 'reading', label: 'قراءة' }, { id: 'competition', label: 'مسابقة' }]} />}
      <Field label="العنوان" id="cf1"><input id="cf1" className="input" value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} /></Field>
      <Field label="التفاصيل" id="cf2"><textarea id="cf2" className="input" value={c.body} onChange={(e) => setC({ ...c, body: e.target.value })} /></Field>
      {c.kind === 'reading' && <Field label="الشاهد" id="cf3"><input id="cf3" className="input" value={c.ref ?? ''} onChange={(e) => setC({ ...c, ref: e.target.value })} placeholder="مثلًا يوحنا 6: 1–14" /></Field>}
      {c.kind === 'competition' && <Field label="آخر موعد" id="cf4"><input id="cf4" type="date" className="input" value={(c.date ?? '').slice(0, 10)} onChange={(e) => setC({ ...c, date: e.target.value + 'T18:00' })} /></Field>}
      <div className="row between"><span className="small">ظاهر للمخدومين</span><Switch label="ظاهر للمخدومين" on={c.active} onChange={(v) => setC({ ...c, active: v })} /></div>
      {!src && <p className="tiny mute" style={{ margin: 0 }}>هيتحط رسم افتراضي، وبعد الحفظ تقدر ترفع صورة من زرار الكاميرا على الكارت.</p>}
      <button className="btn pri" onClick={() => { const r = st.saveContent(src ? c : { ...c, image: `gen:${c.kind}:${c.id}` }); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>{src ? 'احفظ' : 'انشر'}</button>
    </div>
  )
}

export const AdminScreens = {
  'a-home': () => <Home />, 'a-service': ({ param }: { param?: string }) => <Service param={param} />, 'a-member': ({ param }: { param?: string }) => <MemberProfile id={param} scope="admin" />,
  'a-events': () => <Events />, 'a-event': ({ param }: { param?: string }) => <EventEditor key={param} param={param} />, 'a-bookings': ({ param }: { param?: string }) => <EventBookings param={param} />,
  'a-finance': () => <Finance />, 'a-rules': () => <Rules />, 'a-reports': () => <Reports />, 'a-audit': () => <Audit />, 'a-care': () => <ServiceCare scope="admin" />,
  'a-org': () => <OrgAdmin />, 'a-transfer': ({ param }: { param?: string }) => <TransferCenter key={param} param={param} />, 'a-promote': ({ param }: { param?: string }) => <Promotion key={param} param={param} />,
  'a-brand': () => <Brand />, 'a-content': () => <Content />,
  'a-more': () => <MoreMenu items={[{ icon: <KeyRound size={18} />, t: 'الأدوار والصلاحيات', s: 'أفراد وأدوار مخصصة وبالجملة ومحاكي', go: 'k-perms' }, { icon: <Scale size={18} />, t: 'قرارات صاحب المنتج', s: 'الاقتراحات والأسئلة المفتوحة بشرح بسيط', go: 'k-decisions' }, { icon: <UserCog size={18} />, t: 'إدارة الحسابات', s: 'دعوات وروابط كلمة السر وإيقاف', go: 'k-accounts' }, { icon: <KeyRound size={18} />, t: 'تغيير كلمة السر', s: 'بكلمة السر الحالية', go: 'x-password' }, { icon: <BookOpen size={18} />, t: 'خطط القراءة', s: 'خطط الكتاب المقدس للأسرة والفصول', go: 'k-plans' }, { icon: <HeartHandshake size={18} />, t: 'مراجعة الافتقاد', s: 'الغياب والمتأخرين وتسجيلات الافتقاد', go: 'k-care' }, { icon: <Database size={18} />, t: 'مركز إدارة البيانات', s: 'نقل المخدومين والخدام والأسر والفصول والتكليفات بمراجعة', go: 'k-data' }, { icon: <Landmark size={18} />, t: 'إعدادات التشغيل والبيانات', s: 'العناوين والخرائط والاستيراد والحسابات والدعوات والإشعارات والأجهزة والإصدارات', go: 'k-settings' }, { icon: <Map size={18} />, t: 'المواقع', s: 'الكنيسة وأماكن اجتماع الأسر والأحداث والرحلات', go: 'k-locations' }, { icon: <Map size={18} />, t: 'موافقات الواتساب', s: 'موافقتك على رسائل واتساب', go: 'x-consent' }, { icon: <Send size={18} />, t: 'مركز الدعوات والواتساب', s: 'قوالب ومشاركة وإرسال تجريبي', go: 'k-invites' }, { icon: <Download size={18} />, t: 'التصدير', s: 'أدلة وتقارير', go: 'k-export' }, { icon: <Bell size={18} />, t: 'الإشعارات والأجهزة', s: 'الإذن والتفضيلات', go: 'x-devices' }, { icon: <RefreshCw size={18} />, t: 'تحديث التطبيق', s: 'تحديثات سريعة ونسخ المتجر', go: 'x-updates' }, { icon: <CalendarDays size={18} />, t: 'جلسات الحضور', s: 'إنشاء جلسات لأسر وفصول وفتح وقفل', go: 'k-sessions' }, { icon: <HandCoins size={18} />, t: 'قواعد اكتساب التوكن', s: 'إصدارات وحدود ومحاكي', go: 'k-rules' }, { icon: <UserCheck size={18} />, t: 'طلبات تسجيل المخدومين', s: 'اعتماد ورفض وإرجاع للتصحيح', go: 'k-reg' }, { icon: <ClipboardCheck size={18} />, t: 'تصحيحات الحضور', s: 'الطلبات والسجل والتسويات', go: 'k-att' }, { icon: <Network size={18} />, t: 'هيكل الأسرة', s: 'الفصول وأمين الفصل وأمين الخدام والاعتمادات', go: 'k-struct' }, { icon: <Shield size={18} />, t: 'المسؤوليات المخصصة', s: 'حزم صلاحيات للخدام', go: 'k-roles' }, { icon: <Network size={18} />, t: 'أمين الخدام', s: 'تنسيق الخدام', go: 'k-coord' }, { icon: <ShieldCheck size={18} />, t: 'إدارة الاستثناءات', s: 'استثناءات المخدومين من شروط الرحلات', go: 'k-exc' }, { icon: <Trophy size={18} />, t: 'المسابقات', s: 'المسابقة اليومية وبنك الأسئلة والنتايج', go: 'c-home' }, { icon: <Users size={18} />, t: 'إدارة الأسر والفصول', s: 'شجرة الكنيسة والأسر والفصول بإجراءات سريعة', go: 'a-org' }, { icon: <ArrowLeftRight size={18} />, t: 'التعيينات والنقل', s: 'نقل وتعيين الخدام والمخدومين', go: 'a-transfer' }, { icon: <GraduationCap size={18} />, t: 'ترحيل الفصول', s: 'مقترح — ترحيل سنوي', go: 'a-promote' }, { icon: <ChartColumn size={18} />, t: 'متابعة الخدمة', s: 'حضور وافتقاد مجمّع للأسر والفصول', go: 'a-care' }, { icon: <Volume2 size={18} />, t: 'الأصوات والتنبيهات', go: 'x-sound' }, { icon: <Church size={18} />, t: 'الهوية والهيكل', s: 'شعارات وأغلفة الكنيسة والخدمة، صور الفصول', go: 'a-brand' }, { icon: <Bell size={18} />, t: 'القراءات والمسابقات والإعلانات', s: 'محتوى بصور للمخدومين', go: 'a-content' }, { icon: <ShieldCheck size={18} />, t: 'الاعتمادات', s: 'حجوزات وتحويلات مستنية', go: 'a-approvals' }, { icon: <KeyRound size={18} />, t: 'الأدوار والصلاحيات', s: 'تفعيل وقفل الصلاحيات لكل دور', go: 'a-perms' }, { icon: <UserCog size={18} />, t: 'المخدومين والخدام والفصول', s: 'إضافة وتعديل وإيقاف الحسابات', go: 'a-service' }, { icon: <Settings size={18} />, t: 'الإعدادات', s: 'التوكن، الحضور، الحجز، الدفع، الإشعارات، الخصائص', go: 'a-rules' }, { icon: <FileText size={18} />, t: 'التقارير', go: 'a-reports' }, { icon: <ClipboardList size={18} />, t: 'سجل التدقيق', go: 'a-audit' }, { icon: <Bell size={18} />, t: 'الإشعارات', go: 'x-notices' }, { icon: <ShieldCheck size={18} />, t: 'مصفوفة الصلاحيات', go: 'x-docs' }]} />,
}
export { GraduationCap, Landmark, ChartColumn, Info, Lock, Warn, BookingsList }

function ReopenForm({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [why, setWhy] = useState('')
  return <div className="stack"><p className="small">الحدث هيرجع مفتوح للحجز. الحجوزات الموجودة مش هتتغير.</p><Field label="السبب" id="ev-ro"><input id="ev-ro" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field><button className="btn pri" disabled={why.trim().length < 3} onClick={() => { const r = st.reopenEvent(id, why); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>افتح الحجز تاني</button></div>
}

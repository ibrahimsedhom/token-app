/* استثناءات المخدوم — profile panel, form, management centre, settings */
import { useState } from 'react'
import { ShieldCheck, ShieldOff, History, Plus, CalendarPlus, Ban, Check, X as XIcon, Users, Settings, Info, Pencil } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile, SearchBox, Avatar } from '../ui'
import { AutoSelect } from '../ds'
import { AsyncButton, SectionLoader, useWarm } from '../loading'
import * as R from '../engine/rules'
import * as X from '../engine/exc'
import { hasPerm } from '../store-comp'
import { canExc, canSeeSensitive, excScope, type ExcInput } from '../store-exc'
import type { MemberException, State, ExcReason } from '../types'

const todayStr = () => R.localISO(new Date()).slice(0, 10)
const nameOf = (s: State, id: string) => s.staff.find((x) => x.id === id)?.name ?? (id === 'system' ? 'النظام' : '')
function typeLabel(x: Pick<MemberException, 'attendance' | 'tokens' | 'fullCash'>) {
  return [x.attendance && 'شرط الحضور', x.tokens && 'أقل توكن', x.fullCash && 'كاش بالكامل'].filter(Boolean).join(' + ')
}
export function ExcBadge({ s, x }: { s: State; x: MemberException }) { const l = X.excLive(s, x, R.localISO(new Date())); return <Badge tone={X.EXC_TONE[l]}>{X.EXC_LABEL[l]}</Badge> }

/* ===== profile section «الاستثناءات وشروط الاشتراك» ===== */
export function ExceptionPanel({ memberId }: { memberId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const cfg = X.excCfg(s)
  if (!cfg.enabled || s.role === 'member' || !hasPerm(s, 'members.exceptions.view') || !excScope(s, memberId)) return null
  const now = R.localISO(new Date())
  const mine = s.exceptions.filter((x) => x.memberId === memberId)
  const cur = mine.find((x) => ['active', 'expiring', 'scheduled', 'pending'].includes(X.excLive(s, x, now)) && x.duration !== 'event')
  const live = cur ? X.excLive(s, cur, now) : undefined
  const on = !!cur && live !== 'pending'
  const direct = canExc(s, memberId, 'members.exceptions.create')
  const mayRequest = !direct && canExc(s, memberId, 'members.exceptions.request') && cfg.servantRequests
  const sens = canSeeSensitive(s, memberId)
  const m = s.members.find((x) => x.id === memberId)!
  const toggle = (v: boolean) => {
    if (v) { ui.sheet({ title: direct ? 'تفعيل استثناء' : 'طلب استثناء', body: <ExceptionForm memberId={memberId} /> }); return }
    if (!cur) return
    if (!canExc(s, memberId, 'members.exceptions.revoke')) { ui.toast('إلغاء الاستثناء مش ضمن صلاحياتك', 'err'); return }
    ui.sheet({ title: 'إلغاء الاستثناء', body: <RevokeForm x={cur} /> })
  }
  return (
    <Section title="الاستثناءات وشروط الاشتراك">
      <div className="card stack" style={{ gap: 8 }}>
        <div className="row between" style={{ gap: 10 }}>
          <span className="small"><b>استثناء من شروط حضور الرحلات والتوكن</b><div className="tiny mute">يقدر يحجز من غير شرط الحضور ومن غير توكن، ويدفع السعر كله كاش.</div></span>
          <Switch label="استثناء من شروط حضور الرحلات والتوكن" on={on} onChange={(v) => (direct || (!v && cur) ? toggle(v) : mayRequest && v ? toggle(v) : ui.toast('محتاج صلاحية الاستثناءات', 'err'))} />
        </div>
        {cur && <div className="list">
          <Row title={<span className="small">الحالة <ExcBadge s={s} x={cur} /></span>} sub={`${typeLabel(cur)} — ${X.DURATION_LABEL[cur.duration]}${X.lastDay(s, cur) ? ' لحد ' + R.fmtDate(X.lastDay(s, cur)!) : ''}`} />
          <Row title={<span className="small">السبب</span>} sub={X.reasonLabel(s, cur, sens)} end={cur.note && sens ? <Badge tone="mute">ملاحظة سرية</Badge> : undefined} />
          <Row title={<span className="small">فعّله</span>} sub={`${nameOf(s, cur.approvedBy ?? cur.by)} — ${R.fmtDateTime(cur.at)}${cur.version > 1 ? ` — آخر تعديل ${R.fmtDateTime(cur.updatedAt)} (نسخة ${cur.version})` : ''}`} />
        </div>}
        {live === 'pending' && <Warn tone="info">الطلب مستني اعتماد أمين الأسرة.</Warn>}
        {!direct && !mayRequest && <span className="tiny mute">بتشوف بس. التفعيل من أمين الأسرة.</span>}
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {cur && live !== 'pending' && canExc(s, memberId, 'members.exceptions.edit') && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'تعديل الاستثناء', body: <ExceptionForm memberId={memberId} x={cur} /> })}><Pencil size={15} /> تعديل</button>}
          {!cur && mine.some((x) => x.status === 'revoked') && (canExc(s, memberId, 'members.exceptions.edit') || direct) && <button className="btn sm sec" onClick={() => { const r0 = mine.find((x) => x.status === 'revoked')!; ui.sheet({ title: 'استرجاع الاستثناء', body: <RestoreForm id={r0.id} /> }) }}><History size={15} /> استرجاع آخر استثناء ملغي</button>}
          {mine.length > 0 && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'سجل استثناءات ' + m.name.split(' ')[0], body: <ExcHistory memberId={memberId} /> })}><History size={15} /> السجل ({mine.length})</button>}
          {direct && <button className="btn sm ghost" onClick={() => ui.sheet({ title: 'استثناء لحدث معيّن', body: <ExceptionForm memberId={memberId} eventOnly /> })}><CalendarPlus size={15} /> لحدث معيّن</button>}
        </div>
        <span className="tiny mute">الاستثناء مش بيغيّر الحضور ولا التوكن ولا الافتقاد. الأماكن والمواعيد واعتماد الدفع بيفضلوا زي ما هم.</span>
      </div>
    </Section>
  )
}

/* ===== create / edit form ===== */
export function ExceptionForm({ memberId, x, eventOnly }: { memberId: string; x?: MemberException; eventOnly?: boolean }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const cfg = X.excCfg(s)
  const direct = canExc(s, memberId, x ? 'members.exceptions.edit' : 'members.exceptions.create')
  const m = s.members.find((v) => v.id === memberId)!
  const fam = R.familyOfClass(s, m.classId)
  const events = s.events.filter((e) => ['open', 'soon'].includes(e.status) && (!e.familyId || e.familyId === fam))
  const [p, setP] = useState<ExcInput>(() => x ? { ...x } : { memberId, attendance: cfg.allowAttendance, tokens: cfg.allowTokens, fullCash: cfg.allowFullCash, reasonId: '', duration: eventOnly ? 'event' : cfg.defaultDuration, from: todayStr(), to: undefined, eventId: eventOnly ? events[0]?.id : undefined })
  const [adv, setAdv] = useState(false); const [why, setWhy] = useState('')
  const reasons = s.excReasons.filter((r) => r.active || r.id === p.reasonId)
  const sample = s.events.find((e) => e.id === p.eventId) ?? events.find((e) => e.minPct > 0) ?? s.events[0]
  const min = sample ? R.minTokens(sample) : 0
  const approval = !x && (!direct || (X.needsApproval(s, fam) && !hasPerm(s, 'members.exceptions.approve')))
  const err = !p.attendance && !p.tokens ? 'اختار استثناء واحد على الأقل' : cfg.requireReason && !p.reasonId ? 'اختار السبب' : p.duration === 'range' && (!p.to || p.to < p.from) ? 'تاريخ النهاية لازم يكون بعد البداية' : p.duration === 'event' && !p.eventId ? 'اختار الحدث' : ''
  return (
    <div className="stack">
      <div className="card flat row" style={{ gap: 10 }}><Avatar name={m.name} hue={m.hue} src={m.photo} size={40} /><div className="small"><b>{m.name}</b><div className="tiny mute">{R.familyName(s, fam!)} — {s.classes.find((c) => c.id === m.classId)?.name}</div></div></div>
      <Field label="السبب" id="ex-r"><select id="ex-r" className="input" value={p.reasonId} onChange={(e) => setP({ ...p, reasonId: e.target.value })}><option value="">اختار السبب</option>{reasons.map((r) => <option key={r.id} value={r.id}>{r.label}{r.sensitive ? ' (خاص)' : ''}</option>)}</select></Field>
      <Field label="ملاحظة إدارية سرية (اختياري)" id="ex-n"><input id="ex-n" className="input" value={p.note ?? ''} onChange={(e) => setP({ ...p, note: e.target.value })} placeholder="من غير تفاصيل طبية أو شخصية حساسة" /></Field>
      {!eventOnly && <Seg label="المدة" value={p.duration} onChange={(v) => setP({ ...p, duration: v, eventId: v === 'event' ? (p.eventId ?? events[0]?.id) : undefined })} items={(['year', 'manual', 'range', 'event'] as const).filter((k) => k !== 'event' || cfg.eventSpecific).map((k) => ({ id: k, label: X.DURATION_LABEL[k] }))} />}
      <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
        <Field label="من" id="ex-f"><input id="ex-f" type="date" className="input" value={p.from} onChange={(e) => setP({ ...p, from: e.target.value })} /></Field>
        {p.duration === 'range' && <Field label="لحد" id="ex-t"><input id="ex-t" type="date" className="input" value={p.to ?? ''} min={p.from} onChange={(e) => setP({ ...p, to: e.target.value })} /></Field>}
      </div>
      {p.duration === 'event' && <Field label="الحدث" id="ex-e"><AutoSelect id="ex-e" value={p.eventId ?? ''} onChange={(v) => setP({ ...p, eventId: v })} title="الحدث" options={events.map((e) => ({ id: e.id, label: e.title }))} /></Field>}
      <button className="link tiny" style={{ justifySelf: 'start' }} aria-expanded={adv} onClick={() => setAdv(!adv)}>{adv ? 'إخفاء الإعدادات المتقدمة' : 'إعدادات متقدمة'}</button>
      {adv && <div className="card flat stack" style={{ gap: 8 }}>
        {[['attendance', 'من غير شرط حضور الرحلات', cfg.allowAttendance], ['tokens', 'من غير أقل نسبة توكن', cfg.allowTokens], ['fullCash', 'دفع السعر كله كاش', cfg.allowFullCash]].map(([k, l, allowed]) => <div key={k as string} className="row between"><span className="small">{l as string}{!allowed && <span className="tiny errc"> — مقفول في الإعدادات</span>}</span><Switch label={l as string} on={!!p[k as 'attendance']} onChange={(v) => allowed && setP({ ...p, [k as string]: v })} /></div>)}
        <span className="tiny mute">السياسات المتقدمة دي لسه مستنية مراجعة صاحب المنتج.</span>
      </div>}
      {sample && <div className="card flat small stack" style={{ gap: 2 }} aria-label="معاينة الحجز">
        <b>معاينة: {sample.title}</b>
        <span>السعر {R.n(sample.price)} جنيه — الطبيعي {R.n(min)} توكن ({sample.minPct}%) + {R.n(sample.price - min)} كاش</span>
        <span style={{ color: 'var(--ok)' }}>مع الاستثناء: {p.tokens && p.fullCash ? `0 توكن + ${R.n(sample.price)} جنيه كاش` : `${R.n(min)} توكن`}{p.attendance && sample.cond.on ? ' — من غير شرط الحضور' : ''}</span>
      </div>}
      {x && <Field label="سبب التعديل" id="ex-w"><input id="ex-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>}
      {err && <span className="tiny errc">{err}</span>}
      {approval && <Warn tone="info">{direct ? 'أسرتك محتاجة اعتماد للاستثناءات.' : 'هيتبعت طلب لأمين الأسرة يعتمده.'}</Warn>}
      <AsyncButton disabled={!!err} busy={approval ? 'بنبعت الطلب' : 'بنحفظ'} onRun={() => st.saveException(p, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}><ShieldCheck size={17} /> {x ? 'احفظ التعديل' : approval ? 'ابعت الطلب' : 'فعّل الاستثناء'}</AsyncButton>
    </div>
  )
}
function RestoreForm({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [why, setWhy] = useState(''); const [to, setTo] = useState('')
  return <div className="stack">
    <p className="small" style={{ margin: 0 }}>هيرجع كنسخة جديدة من النهارده بنفس الشروط. الفترة اللي كان ملغي فيها والحجوزات القديمة مش هتتغير.</p>
    <Field label="سبب الاسترجاع" id="xr-w"><input id="xr-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    <Field label="لحد تاريخ (اختياري)" id="xr-t"><input id="xr-t" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
    <AsyncButton disabled={why.trim().length < 3} busy="بنرجّع" onRun={() => st.restoreException(id, why, to || undefined)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>رجّع الاستثناء</AsyncButton>
  </div>
}
function RevokeForm({ x }: { x: MemberException }) {
  const st = useStore(); const ui = useUI(); const [why, setWhy] = useState('')
  const pend = st.s.bookings.filter((b) => b.decision?.exceptionId === x.id && ['pending_payment', 'partially_paid', 'waitlisted'].includes(b.status)).length
  return <div className="stack">
    <p className="small" style={{ margin: 0 }}>الحجوزات الجاية هترجع للشروط العادية. الحجوزات المؤكدة بتفضل زي ما هي.{pend ? ` فيه ${pend} حجز مستني هيتعلّم للمراجعة.` : ''}</p>
    <Field label="سبب الإلغاء" id="rv-w"><input id="rv-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    <AsyncButton className="btn danger block" disabled={why.trim().length < 3} busy="بنلغي" onRun={() => st.revokeException(x.id, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}><ShieldOff size={17} /> إلغاء الاستثناء</AsyncButton>
  </div>
}
function ExtendForm({ x }: { x: MemberException }) {
  const st = useStore(); const ui = useUI(); const last = X.lastDay(st.s, x)
  const [to, setTo] = useState(R.addDays((last ?? todayStr()) + 'T00:00', 30).slice(0, 10))
  return <div className="stack">
    <p className="small" style={{ margin: 0 }}>دلوقتي {last ? 'لحد ' + R.fmtDate(last) : 'من غير نهاية'}. التمديد مش بيحصل لوحده.</p>
    <Field label="يمتد لحد" id="xt-t"><input id="xt-t" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
    <AsyncButton busy="بنمدّ" onRun={() => st.extendException(x.id, to)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}><CalendarPlus size={17} /> مدّ</AsyncButton>
  </div>
}
function ExcHistory({ memberId }: { memberId: string }) {
  const { s } = useStore(); const sens = canSeeSensitive(s, memberId)
  return <div className="stack">{s.exceptions.filter((x) => x.memberId === memberId).map((x) => <div key={x.id} className="card flat stack" style={{ gap: 4 }}>
    <div className="row between"><b className="small">{typeLabel(x)}</b><ExcBadge s={s} x={x} /></div>
    <span className="tiny mute">{X.DURATION_LABEL[x.duration]} — من {R.fmtDate(x.from)}{X.lastDay(s, x) ? ' لحد ' + R.fmtDate(X.lastDay(s, x)!) : ''} — {X.reasonLabel(s, x, sens)}</span>
    <ol className="tiny" style={{ margin: 0, paddingInlineStart: 16 }}>{x.history.map((h, i) => <li key={i}>{h.what}{h.old ? ` (${h.old} ← ${h.new})` : ''} — {nameOf(s, h.by)} — {R.fmtDateTime(h.at)}</li>)}</ol>
  </div>)}</div>
}

/* ===== إدارة الاستثناءات ===== */
type Tab = 'active' | 'temporary' | 'expiring' | 'expired' | 'revoked' | 'pending' | 'history'
export function ExcCenter() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const ready = useWarm()
  const now = R.localISO(new Date())
  const [tab, setTab] = useState<Tab>('active'); const [q, setQ] = useState(''); const [fam, setFam] = useState('all'); const [cls, setCls] = useState('all'); const [type, setType] = useState<'all' | 'attendance' | 'tokens'>('all')
  const sc = R.scopeOf(s, s.userId)
  const vis = s.exceptions.filter((x) => excScope(s, x.memberId))
  const live = (x: MemberException) => X.excLive(s, x, now)
  const pred = (t: Tab) => (x: MemberException) => t === 'history' ? true : t === 'active' ? ['active', 'expiring'].includes(live(x)) : t === 'temporary' ? ['active', 'expiring', 'scheduled'].includes(live(x)) && x.duration !== 'manual' : t === 'expiring' ? live(x) === 'expiring' : t === 'expired' ? live(x) === 'expired' : t === 'revoked' ? ['revoked', 'rejected'].includes(live(x)) : live(x) === 'pending'
  const inTab = pred(tab)
  const list = vis.filter((x) => { const m = s.members.find((v) => v.id === x.memberId); if (!m) return false; const f = R.familyOfClass(s, m.classId)
    return inTab(x) && (fam === 'all' || f === fam) && (cls === 'all' || m.classId === cls) && (type === 'all' || x[type]) && (!q.trim() || m.name.includes(q.trim())) })
  const count = (t: Tab) => vis.filter(pred(t)).length
  const fams = s.org.families.filter((f) => !f.archived && (sc.all || sc.families.includes(f.id) || sc.classes.some((c) => R.familyOfClass(s, c) === f.id)))
  const classes = s.classes.filter((c) => !c.archived && fams.some((f) => f.id === c.familyId) && (fam === 'all' || c.familyId === fam))
  return (
    <>
      <TopBar title="إدارة الاستثناءات" back sub={sc.general ? 'كل الأسر' : fams.map((f) => f.name).join('، ')} end={hasPerm(s, 'members.exceptions.bulk_manage') && X.excCfg(s).bulk ? <button className="btn sm sec" aria-label="استثناءات بالجملة" onClick={() => ui.sheet({ title: 'استثناءات بالجملة', body: <BulkExc /> })}><Users size={16} /> بالجملة</button> : undefined} />
      <div className="scroll-area">
        {!X.excCfg(s).enabled && <Warn>استثناءات المخدوم مقفولة من الإعدادات.</Warn>}
        <div className="chips" style={{ flexWrap: 'wrap' }}><button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('k-exc-set')}><Settings size={14} /> إعدادات الاستثناءات</button><button className="chip row" style={{ gap: 4 }} onClick={() => nav.go(s.role === 'admin' ? 'a-service' : 's-members')}><Plus size={14} /> استثناء جديد من ملف المخدوم</button></div>
        <div style={{ marginTop: 8 }}><SearchBox id="ex-q" value={q} onChange={setQ} placeholder="دوّر باسم المخدوم" /></div>
        <div style={{ marginTop: 8 }}><Chips label="الحالة" value={tab} onChange={setTab} items={([['active', 'شغالة'], ['temporary', 'مؤقتة'], ['expiring', 'بتخلص قريب'], ['pending', 'طلبات'], ['expired', 'خلصت'], ['revoked', 'اتلغت'], ['history', 'الكل']] as [Tab, string][]).map(([id, label]) => ({ id, label, count: count(id) }))} /></div>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6, marginTop: 8 }}>
          <select className="input" aria-label="الأسرة" value={fam} onChange={(e) => { setFam(e.target.value); setCls('all') }}><option value="all">كل الأسر</option>{fams.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          <select className="input" aria-label="الفصل" value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">كل الفصول</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
          <select className="input" aria-label="النوع" value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="all">كل الأنواع</option><option value="attendance">شرط الحضور</option><option value="tokens">أقل توكن</option></select>
        </div>
        {!ready ? <SectionLoader kind="list" /> : list.length === 0 ? <Empty icon={<ShieldCheck size={26} />} title="مفيش استثناءات هنا" text="الاستثناء بيتفعّل من ملف المخدوم، في قسم «الاستثناءات وشروط الاشتراك»." />
          : <div className="list" style={{ marginTop: 10 }}>{list.map((x) => { const m = s.members.find((v) => v.id === x.memberId)!; const c = s.classes.find((k) => k.id === m.classId)
            return <Row key={x.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={38} />} title={<span className="small">{m.name} <ExcBadge s={s} x={x} /></span>} sub={`${R.familyName(s, c?.familyId ?? '')} / ${c?.short} — ${typeLabel(x)} — ${R.fmtDate(x.from)}${X.lastDay(s, x) ? ' ← ' + R.fmtDate(X.lastDay(s, x)!) : ''} — ${nameOf(s, x.approvedBy ?? x.by)}`} onClick={() => ui.sheet({ title: 'استثناء ' + m.name, body: <ExcDetails id={x.id} /> })} /> })}</div>}
      </div>
    </>
  )
}
function ExcDetails({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const x = s.exceptions.find((v) => v.id === id); if (!x) return <Empty title="مش موجود" />
  const m = s.members.find((v) => v.id === x.memberId)!; const live = X.excLive(s, x, R.localISO(new Date())); const sens = canSeeSensitive(s, x.memberId)
  const [why, setWhy] = useState('')
  const used = s.bookings.filter((b) => b.decision?.exceptionId === x.id)
  return <div className="stack">
    <div className="row between"><b>{m.name}</b><ExcBadge s={s} x={x} /></div>
    <div className="list">
      <Row title={<span className="small">النوع</span>} sub={typeLabel(x)} />
      <Row title={<span className="small">المدة</span>} sub={`${X.DURATION_LABEL[x.duration]} — من ${R.fmtDate(x.from)}${X.lastDay(s, x) ? ' لحد ' + R.fmtDate(X.lastDay(s, x)!) : ''}${x.eventId ? ' — ' + s.events.find((e) => e.id === x.eventId)?.title : ''}`} />
      <Row title={<span className="small">السبب</span>} sub={X.reasonLabel(s, x, sens) + (sens && x.note ? ' — ' + x.note : '')} />
      <Row title={<span className="small">طلبه / فعّله</span>} sub={`${nameOf(s, x.by)}${x.approvedBy && x.approvedBy !== x.by ? ' — اعتمده ' + nameOf(s, x.approvedBy) : ''} — نسخة ${x.version}`} />
      <Row title={<span className="small">اتطبق على</span>} sub={used.length ? used.map((b) => s.events.find((e) => e.id === b.eventId)?.title).join('، ') : 'لسه ما اتطبقش على حجز'} />
    </div>
    {live === 'pending' && canExc(s, x.memberId, 'members.exceptions.approve') && <div className="stack" style={{ gap: 6 }}>
      <AsyncButton busy="بنعتمد" onRun={() => st.decideException(x.id, true)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok ? 'approve' : undefined }); if (r.ok) ui.closeSheet() }}><Check size={17} /> اعتماد</AsyncButton>
      <Field label="سبب الرفض" id="xd-w"><input id="xd-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
      <AsyncButton className="btn sec block" disabled={why.trim().length < 3} busy="بنرفض" onRun={() => st.decideException(x.id, false, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok ? 'warning' : undefined }); if (r.ok) ui.closeSheet() }}><XIcon size={17} /> رفض</AsyncButton>
    </div>}
    {['active', 'expiring', 'scheduled', 'expired'].includes(live) && <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
      {canExc(s, x.memberId, 'members.exceptions.edit') && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'تمديد الاستثناء', body: <ExtendForm x={x} /> })}><CalendarPlus size={15} /> تمديد</button>}
      {canExc(s, x.memberId, 'members.exceptions.edit') && live !== 'expired' && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'تعديل الاستثناء', body: <ExceptionForm memberId={x.memberId} x={x} /> })}><Pencil size={15} /> تعديل</button>}
      {canExc(s, x.memberId, 'members.exceptions.revoke') && live !== 'expired' && <button className="btn sm danger" onClick={() => ui.sheet({ title: 'إلغاء الاستثناء', body: <RevokeForm x={x} /> })}><Ban size={15} /> إلغاء</button>}
    </div>}
    <button className="btn sm ghost" onClick={() => { ui.closeSheet(); nav.go(s.role === 'admin' ? 'a-member' : 's-member', m.id) }}>ملف المخدوم</button>
    {(hasPerm(s, 'members.exceptions.view_audit') || x.history.length) && <><b className="small">السجل</b><ol className="tiny" style={{ margin: 0, paddingInlineStart: 16 }}>{x.history.map((h, i) => <li key={i}>{h.what}{h.old && sens ? ` (${h.old} ← ${h.new})` : ''} — {nameOf(s, h.by)} — {R.fmtDateTime(h.at)}</li>)}</ol></>}
  </div>
}
function BulkExc() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const cfg = X.excCfg(s)
  const classes = s.classes.filter((c) => !c.archived && s.members.some((m) => m.classId === c.id && excScope(s, m.id)))
  const [cid, setCid] = useState(classes[0]?.id ?? ''); const [sel, setSel] = useState<Set<string>>(new Set()); const [reasonId, setReason] = useState('r-serve'); const [dur, setDur] = useState<MemberException['duration']>(cfg.defaultDuration === 'event' ? 'year' : cfg.defaultDuration); const [to, setTo] = useState('')
  const [preview, setPreview] = useState(false)
  const now = R.localISO(new Date())
  const ms = s.members.filter((m) => m.classId === cid && m.active && excScope(s, m.id))
  const has = (id: string) => s.exceptions.some((x) => x.memberId === id && ['active', 'expiring', 'pending', 'scheduled'].includes(X.excLive(s, x, now)) && x.duration !== 'event')
  const p = { attendance: cfg.allowAttendance, tokens: cfg.allowTokens, fullCash: cfg.allowFullCash, reasonId, duration: dur, from: todayStr(), to: dur === 'range' ? to : undefined }
  return <div className="stack">
    <select className="input" aria-label="الفصل" value={cid} onChange={(e) => { setCid(e.target.value); setSel(new Set()) }}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    <div className="list" style={{ maxHeight: 240, overflow: 'auto' }}>{ms.map((m) => <label key={m.id} className="li" style={{ gap: 8, opacity: has(m.id) ? 0.5 : 1 }}><input type="checkbox" disabled={has(m.id)} aria-label={m.name} checked={sel.has(m.id)} onChange={() => { const n = new Set(sel); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); setSel(n); setPreview(false) }} /><span className="small grow">{m.name}{has(m.id) ? ' — عنده استثناء' : ''}</span></label>)}</div>
    <select className="input" aria-label="السبب" value={reasonId} onChange={(e) => setReason(e.target.value)}>{s.excReasons.filter((r) => r.active).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
    <Seg label="المدة" value={dur} onChange={setDur} items={(['year', 'manual', 'range'] as const).map((k) => ({ id: k, label: X.DURATION_LABEL[k] }))} />
    {dur === 'range' && <input type="date" className="input" aria-label="لحد" value={to} onChange={(e) => setTo(e.target.value)} />}
    {!preview ? <button className="btn sec" disabled={!sel.size} onClick={() => setPreview(true)}>معاينة ({sel.size})</button>
      : <><div className="card flat small" aria-label="معاينة الجملة">هيتفعّل {sel.size} استثناء ({typeLabel(p)}) — {X.DURATION_LABEL[dur]}. كل واحد هيتسجل في السجل باسمك.</div>
        <AsyncButton busy="بنفعّل" onRun={() => st.bulkExceptions([...sel], p)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>تأكيد</AsyncButton></>}
  </div>
}

/* ===== إعدادات الاستثناءات ===== */
export function ExcSettings() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId); const general = sc.general
  const [c, setC] = useState(X.excCfg(s))
  const set = <K extends keyof typeof c>(k: K, v: (typeof c)[K]) => setC({ ...c, [k]: v })
  const dirty = JSON.stringify(c) !== JSON.stringify(X.excCfg(s))
  const sw = (k: keyof typeof c, label: string, hint?: string) => <div className="row between" style={{ gap: 8 }}><span className="small">{label}{hint && <div className="tiny mute">{hint}</div>}</span><Switch label={label} on={!!c[k]} onChange={(v) => general && set(k, v as never)} /></div>
  const ev = s.events.find((e) => e.minPct > 0 && e.status === 'open')
  return (
    <>
      <TopBar title="إعدادات الاستثناءات" back sub="الكنيسة ← الأسرة ← الحدث ← المخدوم" />
      <div className="scroll-area">
        {!general && <Warn tone="info">إعدادات الكنيسة من أمين عام الخدمة. تقدر تطلب اعتماد لاستثناءات أسرتك.</Warn>}
        <Section title="السماح">
          <div className="stack">
            {sw('enabled', 'استثناءات المخدوم شغالة')}
            {sw('allowAttendance', 'استثناء من شرط حضور الرحلات')}
            {sw('allowTokens', 'استثناء من أقل نسبة توكن')}
            {sw('allowFullCash', 'الحجز كاش بالكامل')}
            {sw('eventSpecific', 'استثناء لحدث معيّن')}
            {sw('voluntaryTokens', 'المستثنى يقدر يدفع جزء بالتوكن لو حب', 'مقترح مستني اعتماد صاحب المنتج. مقفول افتراضيًا: مفيش خصم توكن من المستثنى.')}
          </div>
        </Section>
        <Section title="الطلب والاعتماد">
          <div className="stack">
            {sw('requireReason', 'السبب إجباري')}
            {sw('requireApproval', 'اعتماد إداري لكل استثناء', 'لو مقفول: أمين الأسرة بيفعّل مباشرة')}
            {sw('servantRequests', 'الخادم يقدر يطلب استثناء لأولاده')}
            {sw('bulk', 'استثناءات بالجملة للمسؤولين')}
            <Seg label="المدة الافتراضية" value={c.defaultDuration} onChange={(v) => general && set('defaultDuration', v)} items={(['year', 'manual', 'range'] as const).map((k) => ({ id: k, label: X.DURATION_LABEL[k] }))} />
            <Field label="تذكير قبل النهاية (أيام)" id="xs-r"><input id="xs-r" type="number" className="input num" min={0} max={90} disabled={!general} value={c.reminderDays} onChange={(e) => set('reminderDays', Number(e.target.value))} /></Field>
          </div>
        </Section>
        <Section title="على مستوى الأسرة">
          <div className="stack">{s.org.families.filter((f) => !f.archived && (general || sc.families.includes(f.id))).map((f) => <div key={f.id} className="row between"><span className="small">{f.name}: اعتماد إجباري{c.requireApproval ? ' (مطلوب من الكنيسة)' : ''}</span><Switch label={'اعتماد إجباري ' + f.name} on={c.requireApproval || !!c.familyApproval[f.id]} onChange={(v) => { if (c.requireApproval) return; const fa = { ...c.familyApproval, [f.id]: v }; if (general) set('familyApproval', fa); else { const r = st.updateExcConfig({ familyApproval: { [f.id]: v } }); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setC({ ...c, familyApproval: fa }) } }} /></div>)}
          <span className="tiny mute">الأسرة تقدر تشدّد (تطلب اعتماد) بس، ومتقدرش تفتح حاجة الكنيسة قافلاها.</span></div>
        </Section>
        {ev && <Section title="معاينة"><div className="card flat small stack" style={{ gap: 2 }}><b>{ev.title} — {R.n(ev.price)} جنيه، أقل {ev.minPct}%</b><span>مخدوم عادي: {R.n(R.minTokens(ev))} توكن + {R.n(ev.price - R.minTokens(ev))} كاش{ev.cond.on ? `، ومحتاج حضور ${ev.cond.pct}%` : ''}</span><span style={{ color: 'var(--ok)' }}>مخدوم مستثنى: {c.enabled && c.allowTokens && c.allowFullCash ? `0 توكن + ${R.n(ev.price)} كاش` : `${R.n(R.minTokens(ev))} توكن`}{c.enabled && c.allowAttendance && ev.cond.on ? '، من غير شرط الحضور' : ''}</span><span className="tiny mute">الأماكن وآخر موعد واعتماد الدفع بيفضلوا زي ما هم.</span></div></Section>}
        <ReasonsEditor />
        {general && <AsyncButton className="btn pri block" style={{ marginTop: 12 }} disabled={!dirty} busy="بنحفظ" onRun={() => st.updateExcConfig(c)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>احفظ</AsyncButton>}
        <p className="tiny mute" style={{ marginTop: 8 }}><Info size={12} style={{ verticalAlign: -2 }} /> كل إعداد هنا بيأثّر فعلًا على الحجز في النموذج.</p>
      </div>
    </>
  )
}
function ReasonsEditor() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const can = hasPerm(s, 'members.exceptions.manage_reasons') && R.scopeOf(s, s.userId).general
  const [nw, setNw] = useState('')
  const save = (r: ExcReason) => { const x = st.saveReason(r); ui.toast(x.msg, x.ok ? 'ok' : 'err') }
  return <Section title="أسباب الاستثناء">
    <div className="list">{s.excReasons.map((r) => <div key={r.id} className="li" style={{ gap: 8 }}>
      <span className="grow small" style={{ opacity: r.active ? 1 : 0.5 }}>{r.label}{r.sensitive ? <Badge tone="mute">خاص</Badge> : null}{!r.active ? <Badge tone="err">موقوف</Badge> : null}</span>
      {can && <><button className="btn sm ghost" aria-label={(r.sensitive ? 'إلغاء خاص ' : 'خاص ') + r.label} onClick={() => save({ ...r, sensitive: !r.sensitive })}>{r.sensitive ? 'عام' : 'خاص'}</button><button className="btn sm ghost" aria-label={(r.active ? 'إيقاف ' : 'تفعيل ') + r.label} onClick={() => save({ ...r, active: !r.active })}>{r.active ? 'إيقاف' : 'تفعيل'}</button></>}
    </div>)}</div>
    {can && <div className="row" style={{ gap: 6, marginTop: 8 }}><input className="input grow" aria-label="سبب جديد" value={nw} onChange={(e) => setNw(e.target.value)} placeholder="سبب جديد" /><button className="btn sm pri" disabled={nw.trim().length < 3} onClick={() => { save({ id: '', label: nw, sensitive: false, active: true }); setNw('') }}>ضيف</button></div>}
    <span className="tiny mute">الأسباب «الخاصة» مش بتظهر غير لأمين الأسرة وأمين عام الخدمة، ومش بتظهر في التقارير ولا الإشعارات ولا شاشات الدفع.</span>
  </Section>
}

export const ExcScreens = { 'k-exc': () => <ExcCenter />, 'k-exc-set': () => <ExcSettings /> }

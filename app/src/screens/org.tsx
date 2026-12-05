import { useMemo, useState } from 'react'
import { Plus, ChevronDown, Pencil, UserPlus, UserCog, ArrowLeftRight, GraduationCap, Archive, ArchiveRestore, Settings, Image as ImageIcon, Users, CalendarClock, ShieldCheck, History, School, TriangleAlert, CircleCheck } from 'lucide-react'
import { useStore } from '../store'
import { useNav, TopBar } from '../App'
import { useUI, Avatar, Badge, Section, Empty, Row, Seg, Chips, Field, Switch, Warn, SearchBox, Img } from '../ui'
import { AsyncButton, SectionLoader, useWarm } from '../loading'
import { ImageManager, EditImage } from '../imaging'
import { MemberForm, StaffForm, ClassForm } from './manage'
import * as R from '../engine/rules'
import * as O from '../engine/org'
import type { OrgEvent, FamilyOverrides } from '../types'

const todayISO = () => R.localISO(new Date()).slice(0, 10)
const KIND_AR: Record<OrgEvent['kind'], string> = { create: 'إنشاء', transfer: 'نقل', assign: 'تعيين إضافي', temporary: 'تعيين مؤقت', end: 'إنهاء تعيين', promotion: 'ترحيل', admin: 'أمين أسرة', archive: 'أرشفة', restore: 'استرجاع' , graduate: 'تخرّج' }

/* ===== إدارة الأسر والفصول ===== */
export function OrgAdmin() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const ready = useWarm()
  const sc = R.scopeOf(s, s.userId)
  const [open, setOpen] = useState<string | null>(sc.general ? null : sc.families[0] ?? null)
  const [openCls, setOpenCls] = useState<string | null>(null)
  const [showArch, setShowArch] = useState(false)
  const fams = s.org.families.filter((f) => (sc.general || sc.families.includes(f.id)) && (showArch || !f.archived))
  const count = (cid: string) => s.members.filter((m) => m.active && m.classId === cid).length
  const servantsOf = (cid: string) => s.staff.filter((x) => x.role === 'servant' && x.active && R.staffClasses(s, x.id).includes(cid))
  return (
    <>
      <TopBar title="إدارة الأسر والفصول" back sub={sc.general ? 'أمين عام الخدمة — كل الأسر' : 'أمين ' + R.familyName(s, sc.families[0])} end={sc.general ? <button className="btn sm pri" aria-label="أسرة جديدة" onClick={() => ui.sheet({ title: 'أسرة جديدة', body: <FamilyForm /> })}><Plus size={16} /> أسرة</button> : undefined} />
      <div className="scroll-area">
        <div className="tree-node" style={{ paddingTop: 0 }}><EditImage imgKey="church.logo" title="شعار الكنيسة"><Img src={s.org.church.logo} className="thumb" style={{ borderRadius: '50%' }} /></EditImage><div><b>{s.org.church.name}</b><div className="tiny mute">{s.org.church.place} — الكنيسة · أمين عام الخدمة: {s.staff.filter((x) => x.general).map((x) => x.name).join('، ')}</div></div></div>
        <div className="kpis" style={{ marginTop: 6 }}>
          <div className="kpi"><div className="v">{fams.filter((f) => !f.archived).length}</div><div className="l">أسرة</div></div>
          <div className="kpi"><div className="v">{s.classes.filter((c) => !c.archived && fams.some((f) => f.id === c.familyId)).length}</div><div className="l">فصل</div></div>
          <div className="kpi"><div className="v">{s.staff.filter((x) => x.role === 'servant' && x.active && R.staffInScope(s, s.userId, x.id)).length}</div><div className="l">خادم</div></div>
          <div className="kpi"><div className="v">{s.members.filter((m) => m.active && sc.classes.includes(m.classId)).length}</div><div className="l">مخدوم</div></div>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <button className="btn sm sec grow" onClick={() => nav.go('a-transfer')}><ArrowLeftRight size={15} /> التعيينات والنقل</button>
          <button className="btn sm sec grow" onClick={() => nav.go('a-promote')}><GraduationCap size={15} /> ترحيل الفصول</button>
        </div>
        {!ready ? <SectionLoader label="بنجهّز شجرة الخدمة" kind="cards" rows={3} /> : <div className="stack" style={{ marginTop: 12 }}>
          {fams.map((f) => { const cls = s.classes.filter((c) => c.familyId === f.id && (showArch || !c.archived)); const admins = s.staff.filter((x) => f.adminIds.includes(x.id)); const mem = cls.reduce((a, c) => a + count(c.id), 0)
            return <div key={f.id} className="card" style={{ padding: 0, overflow: 'hidden', opacity: f.archived ? 0.6 : 1 }}>
              <button className="row" style={{ width: '100%', padding: 12, border: 0, background: 'none', textAlign: 'start', gap: 10 }} aria-expanded={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)}>
                <Img src={f.logo} className="thumb" style={{ borderRadius: '50%' }} />
                <div className="grow"><b>{f.name}</b> {f.archived && <Badge tone="mute">مؤرشفة</Badge>}<div className="tiny mute">{O.structOf(s, f.id).useClasses ? `${cls.filter((c) => !c.archived && !c.implicit).length} فصول` : 'من غير فصول'} — {mem} مخدوم — {O.structureLabel(O.structOf(s, f.id))} — أمين الأسرة: {admins.map((a) => a.name).join('، ') || <span className="errc">مش متحدد</span>}</div></div>
                <ChevronDown size={18} className="mute" style={{ transform: open === f.id ? 'rotate(180deg)' : undefined }} />
              </button>
              {open === f.id && <div style={{ padding: '0 12px 12px' }}>
                <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label={'إجراءات ' + f.name}>
                  {sc.general && <button className="chip" onClick={() => ui.sheet({ title: 'تعديل الأسرة', body: <FamilyForm id={f.id} /> })}><Pencil size={13} /> تعديل</button>}
                  <button className="chip" onClick={() => ui.sheet({ title: 'شعار وغلاف ' + f.name, body: <div className="stack"><b className="small">الشعار</b><ImageManager imgKey={`family:${f.id}:logo`} /><b className="small">الغلاف</b><ImageManager imgKey={`family:${f.id}:cover`} /></div> })}><ImageIcon size={13} /> الشعار والغلاف</button>
                  {sc.general && <button className="chip" onClick={() => ui.sheet({ title: 'أمين ' + f.name, body: <AdminPicker familyId={f.id} /> })}><UserCog size={13} /> {admins.length ? 'تغيير الأمين' : 'تعيين أمين'}</button>}
                  {(sc.general || sc.families.includes(f.id)) && <button className="chip" onClick={() => nav.go('k-struct', f.id)}><Settings size={13} /> هيكل الأسرة</button>}
                  {!f.archived && O.structOf(s, f.id).useClasses && <button className="chip" onClick={() => ui.sheet({ title: 'فصل جديد في ' + f.name, body: <ClassForm familyId={f.id} /> })}><School size={13} /> فصل جديد</button>}
                  {!f.archived && cls.some((c) => !c.archived) && <button className="chip" onClick={() => ui.sheet({ title: 'خادم جديد', body: <StaffForm familyId={f.id} /> })}><UserPlus size={13} /> خادم جديد</button>}
                  {!f.archived && cls.some((c) => !c.archived) && <button className="chip" onClick={() => ui.sheet({ title: 'مخدوم جديد', body: <MemberForm familyId={f.id} /> })}><UserPlus size={13} /> مخدوم جديد</button>}
                  <button className="chip" onClick={() => ui.sheet({ title: 'إعدادات ' + f.name, body: <FamilySettings familyId={f.id} /> })}><Settings size={13} /> إعدادات الأسرة</button>
                  {sc.general && <button className="chip" onClick={() => ui.confirm({ title: f.archived ? 'ترجّع الأسرة؟' : 'تأرشف الأسرة؟', body: f.archived ? 'الأسرة هترجع، وفصولها هتفضل مؤرشفة لحد ما ترجّعها واحد واحد.' : 'الأرشفة مش مسح: التاريخ والأرصدة محفوظين. لازم يكون مفيش مخدومين نشطين.', ok: f.archived ? 'استرجاع' : 'أرشفة', danger: !f.archived, onOk: () => { const r = st.archiveFamily(f.id, !f.archived); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>{f.archived ? <ArchiveRestore size={13} /> : <Archive size={13} />} {f.archived ? 'استرجاع' : 'أرشفة'}</button>}
                </div>
                {cls.length === 0 ? <Empty icon={<School size={26} />} title="مفيش فصول لسه" action={<button className="btn sm pri" onClick={() => ui.sheet({ title: 'فصل جديد', body: <ClassForm familyId={f.id} /> })}><Plus size={15} /> أول فصل</button>} /> :
                  <div className="tree" style={{ marginTop: 8 }}>{cls.map((c) => { const sv = servantsOf(c.id); const n = count(c.id)
                    return <div key={c.id} style={{ opacity: c.archived ? 0.6 : 1 }}>
                      <button className="tree-node" style={{ width: '100%', border: 0, background: 'none', textAlign: 'start' }} aria-expanded={openCls === c.id} onClick={() => setOpenCls(openCls === c.id ? null : c.id)}>
                        <Img src={c.image} className="thumb" style={{ width: 38, height: 38 }} />
                        <div className="grow"><b className="small">{c.implicit ? (O.structOf(s, f.id).useClasses ? 'عام (من غير فصل)' : 'الأسرة كلها (من غير فصول)') : c.name}</b> {c.archived && <Badge tone="mute">مؤرشف</Badge>}{O.classAdminOf(s, c.id) && <span className="tiny" style={{ color: 'var(--gold-d, #A67B2C)' }}> — أمين الفصل: {s.staff.find((x) => x.id === O.classAdminOf(s, c.id))?.name}</span>}<div className="row" style={{ gap: 3, marginTop: 2 }}>{sv.map((x) => <Avatar key={x.id} name={x.name} hue={x.hue} src={x.photo} size={20} />)}<span className="tiny mute" style={{ marginInlineStart: 4 }}>{sv.length} خدام · {n} مخدوم</span></div></div>
                        <ChevronDown size={16} className="mute" style={{ transform: openCls === c.id ? 'rotate(180deg)' : undefined }} />
                      </button>
                      {openCls === c.id && <div style={{ paddingBottom: 10 }}>
                        <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label={'إجراءات ' + c.name}>
                          <button className="chip" onClick={() => ui.sheet({ title: 'تعديل الفصل', body: <ClassForm id={c.id} /> })}><Pencil size={13} /> تعديل</button>
                          {!c.archived && <><button className="chip" onClick={() => ui.sheet({ title: 'مخدوم جديد في ' + c.name, body: <MemberForm fixedClass={c.id} /> })}><UserPlus size={13} /> إضافة مخدوم</button>
                            <button className="chip" onClick={() => ui.sheet({ title: 'خادم جديد في ' + c.name, body: <StaffForm fixedClass={c.id} /> })}><UserPlus size={13} /> خادم جديد</button>
                            <button className="chip" onClick={() => nav.go('a-transfer', 'assign:' + c.id)}><Users size={13} /> تعيين خادم موجود</button>
                            <button className="chip" onClick={() => nav.go('a-transfer', 'class:' + c.id)}><ArrowLeftRight size={13} /> نقل مخدوم</button>
                            <button className="chip" onClick={() => nav.go('a-promote', c.id)}><GraduationCap size={13} /> ترحيل</button></>}
                          <button className="chip" onClick={() => ui.confirm({ title: c.archived ? 'ترجّع الفصل؟' : 'تأرشف الفصل؟', body: c.archived ? '' : 'تعيينات الخدام فيه هتنتهي، والتاريخ محفوظ. لازم يكون مفيش مخدومين نشطين.', ok: c.archived ? 'استرجاع' : 'أرشفة', danger: !c.archived, onOk: () => { const r = st.archiveClass(c.id, !c.archived); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>{c.archived ? <ArchiveRestore size={13} /> : <Archive size={13} />} {c.archived ? 'استرجاع' : 'أرشفة'}</button>
                        </div>
                        <div className="list" style={{ marginTop: 6 }}>{sv.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={30} />} title={<span className="small">{x.name}</span>} sub={R.activeAssignments(s, x.id).map((a) => s.classes.find((k) => k.id === a.classId)?.short + (a.kind === 'temporary' ? ' (مؤقت)' : a.kind === 'additional' ? ' (إضافي)' : '')).join('، ') + (x.finance ? ' — مصرّح ماليًا' : '')} onClick={() => nav.go('a-transfer', 'staff:' + x.id)} />)}</div>
                        {sv.length === 0 && <Warn>الفصل ده مالوش خدام. عيّن خادم علشان الحضور والافتقاد.</Warn>}
                      </div>}
                    </div> })}</div>}
              </div>}
            </div> })}
          {fams.length === 0 && <Empty title="مفيش أسر في نطاقك" />}
          <button className="link" onClick={() => setShowArch(!showArch)}>{showArch ? 'إخفاء المؤرشف' : 'إظهار المؤرشف'}</button>
        </div>}
      </div>
    </>
  )
}

function FamilyForm({ id }: { id?: string }) {
  const st = useStore(); const ui = useUI(); const nav = useNav(); const src = st.s.org.families.find((f) => f.id === id)
  const [name, setName] = useState(src?.name ?? 'أسرة ')
  const free = st.s.staff.filter((x) => x.role === 'admin' && !x.general && x.active)
  const [admin, setAdmin] = useState('')
  return (
    <div className="stack">
      <Field label="اسم الأسرة / الخدمة" id="fm-n"><input id="fm-n" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلًا: أسرة جامعيين" /></Field>
      {!src && <Field label="أمين الأسرة (اختياري)" id="fm-a" hint="تقدر تعيّنه بعدين. الأمين اللي عنده أسرة هيتنقل منها."><select id="fm-a" className="input" value={admin} onChange={(e) => setAdmin(e.target.value)}><option value="">بعدين</option>{free.map((x) => <option key={x.id} value={x.id}>{x.name}{x.familyId ? ` (حاليًا ${R.familyName(st.s, x.familyId)})` : ' (من غير أسرة)'}</option>)}</select></Field>}
      {!src && <p className="tiny mute" style={{ margin: 0 }}>هيتعمل شعار وغلاف افتراضيين، وتقدر تغيّرهم من «الشعار والغلاف».</p>}
      <AsyncButton busy="بنحفظ الأسرة" onRun={() => st.saveFamily({ id, name, adminId: admin || undefined })} onDone={(r) => { if (r) { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) { ui.closeSheet(); if (!src) nav.go('a-org') } } }}>{src ? 'احفظ' : <><Plus size={18} /> اعمل الأسرة</>}</AsyncButton>
    </div>
  )
}
function AdminPicker({ familyId }: { familyId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const f = s.org.families.find((x) => x.id === familyId)!
  const cands = s.staff.filter((x) => x.role === 'admin' && !x.general && x.active && !f.adminIds.includes(x.id))
  const [pick, setPick] = useState(''); const [reason, setReason] = useState('')
  const cur = s.staff.filter((x) => f.adminIds.includes(x.id))
  const p = s.staff.find((x) => x.id === pick)
  return (
    <div className="stack">
      <div className="small">الأمين الحالي: <b>{cur.map((x) => x.name).join('، ') || 'مش متحدد'}</b></div>
      <Field label="الأمين الجديد" id="ap-p"><select id="ap-p" className="input" value={pick} onChange={(e) => setPick(e.target.value)}><option value="">اختار</option>{cands.map((x) => <option key={x.id} value={x.id}>{x.name}{x.familyId ? ` (أمين ${R.familyName(s, x.familyId)})` : ' (من غير أسرة)'}</option>)}</select></Field>
      <button className="link tiny" style={{ justifySelf: 'start' }} onClick={() => ui.sheet({ title: 'أمين أسرة جديد', body: <StaffForm role="admin" familyId={familyId} /> })}>أو اعمل حساب أمين جديد</button>
      <Field label="السبب" id="ap-r"><input id="ap-r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلًا: بداية السنة الخدمية" /></Field>
      {p && <div className="card flat small stack" style={{ gap: 4 }}><b>المعاينة</b><span>{p.name} هيبقى أمين {f.name}.</span>{cur.length > 0 && <span>{cur.map((x) => x.name).join('، ')} هيفضل حسابه نشط من غير أسرة.</span>}{p.familyId && <span className="warnc">{p.name} هيسيب {R.familyName(s, p.familyId)}، والأسرة دي هتفضل من غير أمين لحد ما تعيّن.</span>}<span className="tiny mute">صلاحية اعتماد المدفوعات للأمين بتتحدد لوحدها (مش تلقائية).</span></div>}
      <AsyncButton disabled={!pick} busy="بنغيّر الأمين" onRun={() => st.setFamilyAdmin(familyId, pick, reason)} onDone={(r) => { if (r) { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() } }}><ShieldCheck size={18} /> تأكيد</AsyncButton>
    </div>
  )
}

/* ===== family-specific overrides ===== */
export function FamilySettings({ familyId }: { familyId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const f = s.org.families.find((x) => x.id === familyId)!
  const [o, setO] = useState<FamilyOverrides>({ ...(f.overrides ?? {}) })
  const can = R.scopeOf(s, s.userId).families.includes(familyId)
  const row = (k: keyof FamilyOverrides, label: string, global: string | number, type: 'number' | 'time' = 'number') => (
    <div className="row between" style={{ padding: '6px 0', gap: 8 }}>
      <label htmlFor={'fo' + k} className="small" style={{ fontWeight: 500 }}>{label}<div className="tiny mute">العام: {global}{o[k] !== undefined ? '' : ' (مستخدم)'}</div></label>
      <span className="row" style={{ gap: 6 }}><input id={'fo' + k} disabled={!can} type={type} className="input num" style={{ width: type === 'time' ? 120 : 84, minHeight: 40, textAlign: 'center' }} value={(o[k] as string | number | undefined) ?? ''} placeholder={String(global)} onChange={(e) => setO({ ...o, [k]: e.target.value === '' ? undefined : type === 'time' ? e.target.value : Number(e.target.value) })} />{o[k] !== undefined && <button className="link tiny" onClick={() => setO({ ...o, [k]: undefined })}>العام</button>}</span>
    </div>)
  return (
    <div className="stack">
      <p className="tiny mute" style={{ margin: 0 }}>سيب الخانة فاضية علشان الأسرة تمشي على الإعداد العام. التغيير بيتطبق على العمليات الجاية بس.</p>
      <div className="card">
        {row('meetingCutoff', 'ميعاد فصل الاجتماع', s.config.meetingCutoff, 'time')}
        {row('followServantWeeks', 'غياب يوصل لخادم الفصل (أسابيع)', s.config.followServantWeeks)}
        {row('followAdminWeeks', 'غياب يتصعّد للأمين (أسابيع)', s.config.followAdminWeeks)}
        {row('defaultMinPct', 'أقل نسبة توكن لرحلات الأسرة %', s.config.defaultMinPct)}
        {row('defaultPayDays', 'مهلة دفع رحلات الأسرة (أيام)', s.config.booking.defaultPayDays)}
        {row('reminderDays', 'التذكير قبل المهلة (أيام)', s.config.reminderDays)}
      </div>
      {can ? <AsyncButton busy="بنحفظ" onRun={() => st.setFamilyOverrides(familyId, o)} onDone={(r) => { if (r) { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() } }}>احفظ إعدادات الأسرة</AsyncButton> : <Warn tone="info">الأسرة دي مش ضمن نطاقك.</Warn>}
    </div>
  )
}

/* ===== التعيينات والنقل ===== */
type Mode = 'staff-transfer' | 'staff-assign' | 'staff-temp' | 'staff-end' | 'member-transfer' | 'family-admin'
export function TransferCenter({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId)
  const [pk, pv] = (param ?? '').split(':')
  const [mode, setMode] = useState<Mode>(pk === 'member' || pk === 'class' ? 'member-transfer' : pk === 'assign' ? 'staff-assign' : 'staff-transfer')
  const [person, setPerson] = useState(pk === 'member' || pk === 'staff' ? pv : '')
  const [q, setQ] = useState('')
  const [fromClass, setFromClass] = useState(pk === 'class' ? pv : '')
  const [toClass, setToClass] = useState(pk === 'assign' ? pv : '')
  const [eff, setEff] = useState(todayISO()); const [end, setEnd] = useState(R.addDays(todayISO() + 'T00:00', 30).slice(0, 10))
  const [reason, setReason] = useState(''); const [share, setShare] = useState(false)
  const [repl, setRepl] = useState<Record<string, string>>({})
  const isMember = mode === 'member-transfer'
  const liveClasses = s.classes.filter((c) => !c.archived)
  const people = isMember
    ? s.members.filter((m) => m.active && sc.classes.includes(m.classId) && (!fromClass || m.classId === fromClass) && m.name.includes(q.trim()))
    : s.staff.filter((x) => x.role === 'servant' && x.active && R.staffInScope(s, s.userId, x.id) && x.name.includes(q.trim()))
  const m = isMember ? s.members.find((x) => x.id === person) : undefined
  const f = !isMember ? s.staff.find((x) => x.id === person) : undefined
  const fCls = f ? R.staffClasses(s, f.id) : []
  const curClass = m?.classId ?? (mode === 'staff-transfer' || mode === 'staff-end' ? fromClass || fCls[0] : '')
  const kind: OrgEvent['kind'] = isMember ? 'transfer' : mode === 'staff-transfer' ? 'transfer' : mode === 'staff-assign' ? 'assign' : mode === 'staff-temp' ? 'temporary' : 'end'
  const targets = liveClasses.filter((c) => c.id !== curClass && !(f && fCls.includes(c.id)) && (sc.general || sc.families.includes(c.familyId)))
  const cross = curClass && toClass && R.familyOfClass(s, curClass) !== R.familyOfClass(s, toClass)
  const needsTo = mode !== 'staff-end'
  // responsibilities that leave with the servant
  const resp = useMemo(() => (f && (mode === 'staff-transfer' || mode === 'staff-end') && curClass) ? s.events.filter((e) => { const c = e.collectors?.[curClass]; return c && (c.primary === f.id || c.backup === f.id) }) : [], [f, mode, curClass, s.events])
  const pendingFor = (eid: string) => s.bookings.filter((b) => b.eventId === eid && s.members.find((x) => x.id === b.memberId)?.classId === curClass && (b.approval === 'pending' || b.payments.some((p) => p.status === 'submitted')) && !['cancelled', 'refunded'].includes(b.status)).length
  const finServants = (cid: string) => s.staff.filter((x) => x.role === 'servant' && x.active && x.finance && x.id !== f?.id && (R.staffClasses(s, x.id).includes(cid)))
  const cname = (id?: string) => s.classes.find((c) => c.id === id)?.name ?? '—'
  const w = m ? R.wallet(s.ledger, s.withdrawals, m.id) : null
  const ready = person && (needsTo ? !!toClass : !!curClass) && reason.trim().length >= 3
  const submit = () => {
    if (mode === 'family-admin') return
    const ev: Omit<OrgEvent, 'id' | 'at' | 'by' | 'status'> = { personId: person, personKind: isMember ? 'member' : 'staff', kind, fromClass: mode === 'staff-assign' || mode === 'staff-temp' ? undefined : curClass, toClass: needsTo ? toClass : undefined, fromFamily: R.familyOfClass(s, curClass), toFamily: R.familyOfClass(s, toClass), effective: eff, reason, payload: { to: mode === 'staff-temp' ? end : undefined, replaceCollectors: resp.length ? repl : undefined, shareFollowups: isMember ? share : undefined } }
    return st.orgChange(ev)
  }
  const recent = s.orgHistory.filter((h) => h.kind !== 'create' && (sc.general || [h.fromFamily, h.toFamily].some((x) => x && sc.families.includes(x)))).slice(0, 12)
  return (
    <>
      <TopBar title="التعيينات والنقل" back sub={sc.general ? 'كل الأسر' : R.familyName(s, sc.families[0]) + ' — النقل بين الأسر من أمين عام الخدمة'} />
      <div className="scroll-area">
        <Chips label="نوع العملية" value={mode} onChange={(v) => { setMode(v); setPerson(''); setToClass(''); setRepl({}) }} items={[{ id: 'staff-transfer', label: 'نقل خادم' }, { id: 'staff-assign', label: 'تعيين إضافي' }, { id: 'staff-temp', label: 'تعيين مؤقت' }, { id: 'staff-end', label: 'إنهاء تعيين' }, { id: 'member-transfer', label: 'نقل مخدوم' }, ...(sc.general ? [{ id: 'family-admin' as Mode, label: 'تغيير أمين أسرة' }] : [])]} />
        {mode === 'family-admin' ? <div className="stack" style={{ marginTop: 10 }}>{s.org.families.filter((x) => !x.archived).map((x) => <Row key={x.id} icon={<Img src={x.logo} className="thumb" style={{ borderRadius: '50%', width: 36, height: 36 }} />} title={x.name} sub={'الأمين: ' + (s.staff.filter((a) => x.adminIds.includes(a.id)).map((a) => a.name).join('، ') || '—')} onClick={() => ui.sheet({ title: 'أمين ' + x.name, body: <AdminPicker familyId={x.id} /> })} />)}</div> : <>
          <Section title="1. الشخص">
            {!person ? <>
              <SearchBox id="tr-q" value={q} onChange={setQ} placeholder={isMember ? 'دوّر على مخدوم' : 'دوّر على خادم'} />
              {isMember && <div style={{ marginTop: 6 }}><Chips label="الفصل الحالي" value={fromClass || 'all'} onChange={(v) => setFromClass(v === 'all' ? '' : v)} items={[{ id: 'all', label: 'كل الفصول' }, ...liveClasses.filter((c) => sc.classes.includes(c.id)).map((c) => ({ id: c.id, label: c.short }))]} /></div>}
              <div className="list" style={{ marginTop: 6 }}>{people.slice(0, 30).map((p) => <Row key={p.id} icon={<Avatar name={p.name} hue={p.hue} src={p.photo} size={34} />} title={p.name} sub={'classId' in p && isMember ? cname(p.classId) : R.staffClasses(s, p.id).map(cname).join('، ')} onClick={() => setPerson(p.id)} />)}</div>
              {people.length === 0 && <Empty title="مفيش نتايج" />}
            </> : <div className="card row" style={{ gap: 10 }}>
              <Avatar name={(m ?? f)!.name} hue={(m ?? f)!.hue} src={(m ?? f)!.photo} size={44} />
              <div className="grow"><b>{(m ?? f)!.name}</b><div className="tiny mute">{isMember ? `${cname(m!.classId)} — ${R.familyName(s, R.familyOfClass(s, m!.classId))}` : R.activeAssignments(s, f!.id).map((a) => cname(a.classId) + (a.kind !== 'primary' ? ` (${a.kind === 'temporary' ? 'مؤقت لحد ' + R.fmtDate(a.to!) : 'إضافي'})` : '')).join('، ')}</div></div>
              <button className="link" onClick={() => { setPerson(''); setToClass('') }}>غيّر</button>
            </div>}
          </Section>
          {person && <>
            {!isMember && (mode === 'staff-transfer' || mode === 'staff-end') && fCls.length > 1 && <Section title="الفصل اللي هيسيبه"><Chips label="الفصل الحالي" value={curClass} onChange={setFromClass} items={fCls.map((c) => ({ id: c, label: cname(c) }))} /></Section>}
            {needsTo && <Section title="2. التعيين الجديد">
              <select className="input" aria-label="الفصل الجديد" value={toClass} onChange={(e) => setToClass(e.target.value)}><option value="">اختار الفصل</option>{s.org.families.filter((x) => !x.archived).map((fam) => { const cs = targets.filter((c) => c.familyId === fam.id); return cs.length ? <optgroup key={fam.id} label={fam.name}>{cs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup> : null })}</select>
              {!sc.general && <p className="tiny mute" style={{ marginTop: 6 }}>بيظهر فصول أسرتك بس. النقل لأسرة تانية محتاج أمين عام الخدمة.</p>}
              {cross && <Warn tone="info">نقل بين أسرتين: {R.familyName(s, R.familyOfClass(s, curClass))} ← {R.familyName(s, R.familyOfClass(s, toClass))}</Warn>}
            </Section>}
            <Section title="3. التاريخ والسبب">
              <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
                <Field label="تاريخ السريان" id="tr-e"><input id="tr-e" type="date" className="input" value={eff} min={todayISO()} onChange={(e) => setEff(e.target.value)} /></Field>
                {mode === 'staff-temp' && <Field label="لحد" id="tr-t"><input id="tr-t" type="date" className="input" value={end} min={eff} onChange={(e) => setEnd(e.target.value)} /></Field>}
              </div>
              <Field label="السبب" id="tr-r"><input id="tr-r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={isMember ? 'مثلًا: نقل السكن' : 'مثلًا: احتياج خدام في الفصل'} /></Field>
              {isMember && <label className="row small card flat" style={{ gap: 8, padding: 10, marginTop: 8 }}><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> مشاركة ملاحظات الافتقاد السابقة مع خدام الفصل الجديد</label>}
            </Section>
            {resp.length > 0 && <Section title="مسؤوليات بتتنقل">
              <Warn>{f!.name} مسؤول اشتراكات {cname(curClass)} في {resp.length} أحداث. اختار مين ياخدها، وإلا هتروح للاحتياطي أو لأمين الأسرة.</Warn>
              <div className="stack" style={{ marginTop: 8, gap: 6 }}>{resp.map((e) => <div key={e.id} className="row between" style={{ gap: 8 }}><span className="small">{e.title}{pendingFor(e.id) ? <Badge tone="warn">{pendingFor(e.id)} مستنيين</Badge> : null}</span><select className="input" style={{ maxWidth: 170, minHeight: 40 }} aria-label={'البديل في ' + e.title} value={repl[e.id] ?? ''} onChange={(x) => setRepl({ ...repl, [e.id]: x.target.value })}><option value="">التوجيه التلقائي</option>{finServants(curClass).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>)}</div>
            </Section>}
            {ready && <Section title="4. المعاينة">
              <div className="card stack" style={{ gap: 6 }} aria-label="معاينة التغيير">
                <div className="row small" style={{ gap: 6 }}><b>{(m ?? f)!.name}</b>: {kind === 'end' ? `إنهاء التعيين في ${cname(curClass)}` : kind === 'assign' ? `تعيين إضافي في ${cname(toClass)}` : kind === 'temporary' ? `تعيين مؤقت في ${cname(toClass)} لحد ${R.fmtDate(end)}` : `${cname(curClass)} ← ${cname(toClass)}`}</div>
                <div className="tiny mute">يسري {eff === todayISO() ? 'النهارده' : R.fmtDate(eff) + ' (هيتجدول)'} — بواسطة {st.me.name} — {reason}</div>
                <div className="tiny" style={{ color: 'var(--ok)' }}><CircleCheck size={13} style={{ verticalAlign: -2 }} /> محفوظ: الحساب واسم المستخدم والصورة{w ? ` ورصيد ${R.n(w.available)} توكن` : ''} والحضور والحجوزات والحركات المالية والتاريخ.</div>
                {isMember && <div className="tiny mute">ملاحظات الافتقاد السابقة: {share ? 'هتبان لخدام الفصل الجديد' : 'هتفضل مع خدام الفصل القديم والأمين بس'}.</div>}
                {!isMember && kind !== 'assign' && kind !== 'temporary' && <div className="tiny mute">صلاحية شوفان افتقاد {cname(curClass)} هتقف مع نهاية التعيين.</div>}
              </div>
            </Section>}
            <AsyncButton disabled={!ready} busy="بننفذ التغيير" className="btn pri block" style={{ marginTop: 14 }} onRun={submit} onDone={(r) => { if (r) { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) { setPerson(''); setToClass(''); setReason(''); setRepl({}) } } }}><ArrowLeftRight size={18} /> أكّد {kind === 'end' ? 'إنهاء التعيين' : kind === 'assign' || kind === 'temporary' ? 'التعيين' : 'النقل'}</AsyncButton>
          </>}
        </>}
        <Section title="آخر التغييرات">
          {recent.length === 0 ? <Empty icon={<History size={26} />} title="مفيش تغييرات لسه" /> : <div className="list">{recent.map((h) => <OrgRow key={h.id} h={h} />)}</div>}
        </Section>
        <p className="tiny mute" style={{ marginTop: 8 }}>محاكاة على المتصفح ده بس: مفيش مزامنة حقيقية بين أجهزة أو مستخدمين في النموذج.</p>
        <button className="link" style={{ marginTop: 4 }} onClick={() => nav.go('a-org')}>إدارة الأسر والفصول</button>
      </div>
    </>
  )
}
function OrgRow({ h }: { h: OrgEvent }) {
  const { s } = useStore()
  const p = h.personKind === 'member' ? s.members.find((x) => x.id === h.personId) : s.staff.find((x) => x.id === h.personId)
  const cname = (id?: string) => s.classes.find((c) => c.id === id)?.short
  return <Row icon={p ? <Avatar name={p.name} hue={p.hue} src={p.photo} size={32} /> : <History size={18} />} title={<span className="small">{p?.name ?? '—'} <Badge tone={h.status === 'scheduled' ? 'info' : 'mute'}>{KIND_AR[h.kind]}{h.status === 'scheduled' ? ' — مجدول' : ''}</Badge></span>} sub={`${h.fromClass ? cname(h.fromClass) + ' ← ' : ''}${h.toClass ? cname(h.toClass) : h.toFamily ? R.familyName(s, h.toFamily) : ''} — ${R.fmtDate(h.effective)} — ${h.reason}`} />
}
/** organizational history shown in a person's profile */
export function OrgHistory({ personId }: { personId: string }) {
  const { s } = useStore()
  const list = s.orgHistory.filter((h) => h.personId === personId)
  if (!list.length) return null
  return <Section title="السجل التنظيمي"><div className="list">{list.map((h) => <OrgRow key={h.id} h={h} />)}</div></Section>
}

/* ===== ترحيل الفصول (proposed) ===== */
function GraduateForm() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId)
  const classes = s.classes.filter((c) => !c.archived && (sc.general || sc.families.includes(c.familyId)))
  const [cid, setCid] = useState(classes.slice().sort((a, b) => (b.grade ?? 0) - (a.grade ?? 0))[0]?.id ?? '')
  const ms = s.members.filter((m) => m.classId === cid && m.active && !m.graduated)
  const [sel, setSel] = useState<Set<string>>(new Set()); const [reason, setReason] = useState(''); const [eff, setEff] = useState(st.today.slice(0, 10))
  return <div className="stack">
    <p className="small" style={{ margin: 0 }}>للي خلّصوا آخر سنة ومفيش أسرة شباب مناسبة. الحساب والتوكن والتاريخ بيفضلوا، ومفيش صرف كاش تلقائي. لو فيه أسرة شباب استخدم النقل بدل التخرّج.</p>
    <select className="input" aria-label="الفصل" value={cid} onChange={(e) => { setCid(e.target.value); setSel(new Set()) }}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    <div className="list" style={{ maxHeight: 220, overflow: 'auto' }}>{ms.map((m) => <label key={m.id} className="li" style={{ gap: 8 }}><input type="checkbox" aria-label={'تخرّج ' + m.name} checked={sel.has(m.id)} onChange={() => { const n = new Set(sel); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); setSel(n) }} /><span className="small">{m.name}</span></label>)}</div>
    <Field label="من تاريخ" id="gr-e"><input id="gr-e" type="date" className="input" value={eff} onChange={(e) => setEff(e.target.value)} /></Field>
    <Field label="السبب" id="gr-r"><input id="gr-r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    <span className="tiny mute">سياسة التخرّج والأهلية بعده مستنية مراجعة صاحب المنتج.</span>
    <AsyncButton disabled={!sel.size || reason.trim().length < 3} busy="بنسجّل" onRun={() => st.graduateMembers([...sel], eff, reason)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>سجّل {sel.size} متخرّج</AsyncButton>
  </div>
}
export function Promotion({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId)
  const [mode, setMode] = useState<'class' | 'plan' | 'one'>(param ? 'class' : 'class')
  const mine = s.classes.filter((c) => !c.archived && sc.classes.includes(c.id))
  const allTargets = s.classes.filter((c) => !c.archived && (sc.general || sc.families.includes(c.familyId)))
  const suggest = (cid: string) => { const c = s.classes.find((x) => x.id === cid); if (!c?.grade) return ''; return allTargets.find((x) => x.grade === c.grade! + 1 && x.gender === c.gender)?.id ?? allTargets.find((x) => x.grade === c.grade! + 1)?.id ?? '' }
  const [src, setSrc] = useState(param ?? mine[0]?.id ?? ''); const [dst, setDst] = useState(() => suggest(param ?? mine[0]?.id ?? ''))
  const [skip, setSkip] = useState<Set<string>>(new Set())
  const [eff, setEff] = useState(todayISO()); const [reason, setReason] = useState('ترحيل السنة الخدمية')
  const [plan, setPlan] = useState<Record<string, string>>(() => Object.fromEntries(mine.map((c) => [c.id, suggest(c.id)])))
  const [one, setOne] = useState(''); const [oneTo, setOneTo] = useState('')
  const members = s.members.filter((m) => m.active && m.classId === src)
  const items = mode === 'class' ? members.filter((m) => !skip.has(m.id)).map((m) => ({ memberId: m.id, toClass: dst }))
    : mode === 'plan' ? mine.filter((c) => plan[c.id]).flatMap((c) => s.members.filter((m) => m.active && m.classId === c.id).map((m) => ({ memberId: m.id, toClass: plan[c.id] })))
      : one && oneTo ? [{ memberId: one, toClass: oneTo }] : []
  const crossN = items.filter((it) => R.familyOfClass(s, s.members.find((m) => m.id === it.memberId)!.classId) !== R.familyOfClass(s, it.toClass)).length
  const tokens = items.reduce((a, it) => a + R.wallet(s.ledger, s.withdrawals, it.memberId).available, 0)
  const cname = (id?: string) => s.classes.find((c) => c.id === id)?.name ?? '—'
  return (
    <>
      <TopBar title="ترحيل الفصول" back sub="مقترح تشغيلي — مستني اعتماد المالك" />
      <div className="scroll-area">
        <Warn tone="info">الحساب نفسه بيتنقل: نفس اسم المستخدم والصورة ورصيد التوكن والتاريخ. التوكن ما بتنتهيش ولا بتتصفّر بسبب الترحيل.</Warn>
        <button className="btn sm sec" style={{ marginTop: 10 }} onClick={() => ui.sheet({ title: 'تخرّج آخر سنة', body: <GraduateForm /> })}>تخرّج آخر سنة (من غير فصل جديد)</button>
        <div style={{ marginTop: 10 }}><Seg label="نوع الترحيل" value={mode} onChange={setMode} items={[{ id: 'class', label: 'فصل كامل' }, { id: 'plan', label: 'خطة السنة' }, { id: 'one', label: 'مخدوم واحد' }]} /></div>
        {mode === 'class' && <>
          <Section title="من ← إلى">
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
              <select className="input" aria-label="الفصل الحالي" value={src} onChange={(e) => { setSrc(e.target.value); setDst(suggest(e.target.value)); setSkip(new Set()) }}>{mine.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <select className="input" aria-label="الفصل الجديد" value={dst} onChange={(e) => setDst(e.target.value)}><option value="">اختار</option>{allTargets.filter((c) => c.id !== src).map((c) => <option key={c.id} value={c.id}>{c.name} — {R.familyName(s, c.familyId)}</option>)}</select>
            </div>
            {!sc.general && <p className="tiny mute" style={{ marginTop: 6 }}>الترحيل لأسرة تانية (زي تالتة إعدادي ← أولى ثانوي) محتاج أمين عام الخدمة.</p>}
          </Section>
          <Section title={`المخدومين (${members.length - skip.size} من ${members.length})`} action={<span className="tiny mute">شيل العلامة = استثناء</span>}>
            {members.length === 0 ? <Empty title="مفيش مخدومين في الفصل ده" /> : <div className="list">{members.map((m) => <label key={m.id} className="li" style={{ cursor: 'pointer' }}><input type="checkbox" checked={!skip.has(m.id)} onChange={() => { const n = new Set(skip); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); setSkip(n) }} aria-label={m.name} /><Avatar name={m.name} hue={m.hue} src={m.photo} size={30} /><span className="grow small">{m.name}</span><span className="tiny mute num">{R.n(R.wallet(s.ledger, s.withdrawals, m.id).available)} توكن</span></label>)}</div>}
          </Section>
        </>}
        {mode === 'plan' && <Section title="خطة الترحيل لكل الفصول">
          <div className="stack" style={{ gap: 6 }}>{mine.map((c) => <div key={c.id} className="row between card flat" style={{ padding: 10, gap: 8 }}><span className="small">{c.name}<div className="tiny mute">{s.members.filter((m) => m.active && m.classId === c.id).length} مخدوم</div></span><select className="input" style={{ maxWidth: 190, minHeight: 40 }} aria-label={'ترحيل ' + c.name} value={plan[c.id] ?? ''} onChange={(e) => setPlan({ ...plan, [c.id]: e.target.value })}><option value="">يفضل زي ما هو</option>{allTargets.filter((x) => x.id !== c.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>)}</div>
          <p className="tiny mute" style={{ marginTop: 6 }}>الاقتراح تلقائي بالسنة الدراسية والنوع. «يفضل زي ما هو» للسنة الأخيرة أو اللي هتتعامل معاه لوحده.</p>
        </Section>}
        {mode === 'one' && <Section title="مخدوم واحد">
          <select className="input" aria-label="المخدوم" value={one} onChange={(e) => { setOne(e.target.value); const m = s.members.find((x) => x.id === e.target.value); setOneTo(m ? suggest(m.classId) : '') }}><option value="">اختار</option>{s.members.filter((m) => m.active && sc.classes.includes(m.classId)).map((m) => <option key={m.id} value={m.id}>{m.name} — {s.classes.find((c) => c.id === m.classId)?.short}</option>)}</select>
          <select className="input" aria-label="الفصل الجديد" style={{ marginTop: 8 }} value={oneTo} onChange={(e) => setOneTo(e.target.value)}><option value="">الفصل الجديد</option>{allTargets.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Section>}
        <Section title="التاريخ والسبب">
          <Field label="تاريخ السريان" id="pr-e" hint="لو تاريخ جاي، الترحيل بيتجدول وبيتنفذ لوحده يومها"><input id="pr-e" type="date" className="input" value={eff} min={todayISO()} onChange={(e) => setEff(e.target.value)} /></Field>
          <Field label="السبب" id="pr-r"><input id="pr-r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        </Section>
        <Section title="المعاينة">
          <div className="card stack" style={{ gap: 4 }}>
            <b className="small">{items.length} مخدوم هيترحّلوا{mode === 'class' && dst ? ` من ${cname(src)} لـ ${cname(dst)}` : ''}</b>
            {crossN > 0 && <span className="tiny">{crossN} منهم بين أسرتين{!sc.general ? ' — محتاج أمين عام الخدمة' : ''}</span>}
            {mode === 'class' && skip.size > 0 && <span className="tiny">{skip.size} استثناء هيفضلوا في {cname(src)}</span>}
            <span className="tiny" style={{ color: 'var(--ok)' }}>إجمالي أرصدتهم {R.n(tokens)} توكن — مش هيتغير منها حاجة.</span>
            <span className="tiny mute">{eff === todayISO() ? 'هيتنفذ النهارده' : 'هيتجدول ليوم ' + R.fmtDate(eff)} ويتسجل في السجل التنظيمي لكل مخدوم وفي سجل التدقيق.</span>
          </div>
        </Section>
        <AsyncButton className="btn pri block" style={{ marginTop: 12 }} disabled={!items.length} busy={`بنرحّل ${items.length} مخدوم`} delay={700} onRun={() => new Promise<{ ok: boolean; msg: string } | void>((res) => ui.confirm({ title: `ترحيل ${items.length} مخدوم؟`, body: 'تقدر تنقل أي حد تاني بعدين من «التعيينات والنقل».', ok: 'رحّل', onOk: () => res(st.promoteClasses(items, eff, reason)), onCancel: () => res(undefined) }))} onDone={(r) => { if (r) { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) setSkip(new Set()) } }}><GraduationCap size={18} /> رحّل</AsyncButton>
        <p className="tiny mute" style={{ marginTop: 8 }}><CalendarClock size={13} style={{ verticalAlign: -2 }} /> الترحيل المجدول بيظهر في «آخر التغييرات» في التعيينات والنقل.</p>
        {mine.length === 0 && <Warn><TriangleAlert size={14} /> مفيش فصول في نطاقك.</Warn>}
      </div>
    </>
  )
}

export function ContextSwitcher() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const u = s.staff.find((x) => x.id === s.userId)
  if (!u || u.role !== 'servant') return null
  const cls = R.activeAssignments(s, u.id)
  if (cls.length <= 1) return null
  return (
    <div className="ctx-switch" role="group" aria-label="الفصل اللي شغال عليه">
      {cls.map((a) => { const c = s.classes.find((x) => x.id === a.classId)!; return <button key={a.id} className="chip row" style={{ gap: 6, paddingInlineStart: 6 }} aria-pressed={u.classId === c.id} onClick={() => { if (u.classId === c.id) return; ui.busy('بنجهّز بيانات ' + c.name, 450).then(() => { const r = st.switchContext(c.id); ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }) }) }}><Img src={c.image} className="thumb" style={{ width: 22, height: 22, borderRadius: 6 }} />{c.short}<span className="tiny mute">{R.familyName(s, c.familyId).replace('أسرة ', '')}{a.kind === 'temporary' ? ' · مؤقت' : ''}</span></button> })}
    </div>
  )
}

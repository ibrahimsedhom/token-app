/* 0.15 Super Admin (مدير النظام): dashboard, organization centre (churches, services, families, classes, tree),
   service setup wizard, administrator accounts, assignment centre with before/after access preview,
   feature management with inheritance, competition governance, audit log and security. */
import { useMemo, useState, type ReactNode } from 'react'
import { Church as ChurchIc, Building2, Users, UserPlus, UserCog, Network, ToggleRight, Trophy, ShieldCheck, History, Settings2, Database, FileBarChart, Rocket, KeyRound, Mail, Layers, School, ArrowLeftRight, Plus, Pencil, Archive, Pause, Play, ChevronDown, ChevronLeft, AlertTriangle, CheckCircle2, Search, Lock, Unlock, Save, Trash2, Eye } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile, Avatar } from '../ui'
import { AutoSelect, type SmartItem } from '../ds'
import { AsyncButton, SectionLoader, useWarm } from '../loading'
import { EditImage } from '../imaging'
import { useMedia } from '../media'
import { useCritical } from '../critical'
import * as R from '../engine/rules'
import * as OM from '../engine/orgmulti'
import { ADMIN_KINDS, KIND_LABEL, COMP_RESP, previewAssign, wizardIssues, accessSummary, type AdminKind, type Target } from '../store-super'
import { RESP_LABEL, ROLE_LABEL } from '../engine/perm'
import { APP_VERSION, APP_BUILD } from './demo'
import type { State, Service, Church, FeatureKey, WizardDraft, Staff } from '../types'

type Res = { ok: boolean; msg: string; data?: unknown }
const today = () => R.localISO(new Date()).slice(0, 10)
const STATUS: Record<string, { t: string; tone: 'ok' | 'warn' | 'err' | 'mute' | 'info' }> = { active: { t: 'نشطة', tone: 'ok' }, suspended: { t: 'موقوفة', tone: 'warn' }, archived: { t: 'مؤرشفة', tone: 'mute' }, draft: { t: 'مسودة', tone: 'info' } }
const Status = ({ s }: { s: string }) => <Badge tone={STATUS[s]?.tone ?? 'mute'}>{STATUS[s]?.t ?? s}</Badge>
function useToast() { const ui = useUI(); return (r: Res) => ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }) }
function Act({ run, children, className = 'btn pri', busy = 'بنحفظ', disabled, then }: { run: () => Res; children: ReactNode; className?: string; busy?: string; disabled?: boolean; then?: (r: Res) => void }) {
  const t = useToast()
  return <AsyncButton className={className} busy={busy} disabled={disabled} onRun={run} onDone={(r) => { if (r) { t(r); if (r.ok) then?.(r) } }}>{children}</AsyncButton>
}
/** a reason is required for every status change and responsibility change */
function ReasonSheet({ text, ok, danger, onOk }: { text: string; ok: string; danger?: boolean; onOk: (reason: string) => Res }) {
  const ui = useUI(); const [r, setR] = useState('')
  return <div className="stack"><p className="small">{text}</p><Field label="السبب (بيتسجل في سجل العمليات)" id="z-reason"><input id="z-reason" className="input" value={r} onChange={(e) => setR(e.target.value)} placeholder="مثال: بداية سنة خدمة جديدة" /></Field>
    <Act className={danger ? 'btn danger block' : 'btn pri block'} disabled={r.trim().length < 3} run={() => onOk(r)} then={() => ui.closeSheet()}>{ok}</Act></div>
}
function useReason() { const ui = useUI(); return (title: string, text: string, ok: string, onOk: (r: string) => Res, danger = false) => ui.sheet({ title, body: <ReasonSheet text={text} ok={ok} danger={danger} onOk={onOk} /> }) }
const svcLabel = (s: State, id?: string) => OM.serviceById(s, id)?.name ?? '—'
function famLabel(s: State, id?: string) { const f = s.org.families.find((x) => x.id === id); if (!f) return '—'; return f.implicitSvc ? svcLabel(s, f.serviceId) : f.name }
function placeOfClass(s: State, cid: string) { const c = s.classes.find((x) => x.id === cid); const f = s.org.families.find((x) => x.id === c?.familyId); const sv = OM.serviceById(s, f?.serviceId); return [OM.churchName(s, sv?.churchId), sv?.name, f && !f.implicitSvc ? f.name : null].filter(Boolean).join(' › ') }
/** 0.16.1: churches, services, families and classes stay a native select while short and become searchable when long;
 *  people pickers (people) always open the searchable list */
function Select({ id, label, value, onChange, options, empty, people }: { id: string; label: string; value: string; onChange: (v: string) => void; options: SmartItem[]; empty?: string; people?: boolean }) {
  return <AutoSelect id={id} label={label} value={value} onChange={onChange} options={options} empty={empty} people={people} />
}
const churchOpts = (s: State, all = false) => OM.churchesOf(s).filter((c) => all || c.status === 'active').map((c) => ({ id: c.id, label: c.name + ' — ' + c.place }))
const serviceOpts = (s: State, churchId?: string) => OM.servicesOf(s).filter((x) => x.status !== 'archived' && x.status !== 'draft' && (!churchId || x.churchId === churchId)).map((x) => ({ id: x.id, label: x.name + (churchId ? '' : ' — ' + OM.churchName(s, x.churchId)) }))
const familyOpts = (s: State, serviceId?: string) => s.org.families.filter((f) => !f.archived && !f.implicitSvc && (!serviceId || f.serviceId === serviceId)).map((f) => ({ id: f.id, label: f.name }))
const classOpts = (s: State, serviceId?: string, familyId?: string) => s.classes.filter((c) => !c.archived && !c.implicit && (!familyId || c.familyId === familyId) && (!serviceId || s.org.families.find((f) => f.id === c.familyId)?.serviceId === serviceId)).map((c) => ({ id: c.id, label: c.name }))
const staffOpts = (s: State, filter: (x: Staff) => boolean): SmartItem[] => s.staff.filter((x) => x.active && !x.suspended && x.role !== 'super' && filter(x)).map((x) => ({ id: x.id, label: x.name, sub: `${x.general ? 'أمين عام' : ROLE_LABEL[x.role]}${x.churchId ? ' — ' + OM.churchName(s, x.churchId) : ''}`, avatar: { name: x.name, hue: x.hue, src: x.photo }, keys: x.username }))

/* ======================= Dashboard ======================= */
function Dashboard() {
  const { s } = useStore(); const nav = useNav(); const ready = useWarm()
  const k = useMemo(() => OM.dashboardCounts(s), [s])
  const alerts: { t: string; go?: [string, string?]; tone: 'warn' | 'err' | 'info' }[] = [
    ...k.incomplete.map((sv) => ({ t: `${sv.name}: ${OM.serviceIssues(s, sv).join('، ')}`, go: ['z-service', sv.id] as [string, string], tone: 'warn' as const })),
    ...OM.churchesOf(s).filter((c) => c.status === 'active' && !OM.generalAdminsOf(s, c.id).length).map((c) => ({ t: `${c.name}: من غير أمين عام`, go: ['z-church', c.id] as [string, string], tone: 'err' as const })),
    ...(k.notActivated ? [{ t: `${k.notActivated} حساب لسه ما اتفعّلش`, go: ['k-invites'] as [string], tone: 'info' as const }] : []),
  ]
  const quick: [string, ReactNode, string, string?][] = [['إنشاء كنيسة', <ChurchIc size={20} />, 'z-churches', 'new'], ['إنشاء خدمة', <Building2 size={20} />, 'z-wizard'], ['إنشاء أسرة', <Layers size={20} />, 'z-families', 'new'], ['إنشاء فصل', <School size={20} />, 'z-classes', 'new'], ['إنشاء حساب مسؤول', <UserPlus size={20} />, 'z-admin-new'],
    ['تعيين أمين عام الخدمة', <UserCog size={20} />, 'z-assign', 'general'], ['تعيين أمين خدمة', <UserCog size={20} />, 'z-assign', 'service'], ['تعيين أمين أسرة', <UserCog size={20} />, 'z-assign', 'family'], ['تعيين أمين فصل', <UserCog size={20} />, 'z-assign', 'class'], ['مراجعة الصلاحيات', <KeyRound size={20} />, 'k-perms']]
  const kpi = (l: string, v: number, go?: string) => <button key={l} className="kpi" style={{ textAlign: 'start', cursor: go ? 'pointer' : 'default' }} onClick={() => go && nav.go(go)} aria-label={`${l}: ${v}`}><div className="v">{v}</div><div className="l">{l}</div></button>
  return (
    <><TopBar title="لوحة تحكم مدير النظام" sub={`${k.churches} كنيسة · ${k.services} خدمة`} />
      <div className="scroll-area stack">
        {!ready ? <SectionLoader kind="cards" /> : <>
          <div className="kpis" aria-label="أرقام النظام">
            {kpi('الكنائس', k.churches, 'z-churches')}{kpi('الخدمات', k.services, 'z-services')}{kpi('الأسر', k.families, 'z-families')}{kpi('الفصول', k.classes, 'z-classes')}
            {kpi('أمناء الخدمات', k.serviceAdmins, 'z-assign')}{kpi('أمناء الأسر', k.familyAdmins, 'z-assign')}{kpi('أمناء الفصول', k.classAdmins, 'z-assign')}
            {kpi('الخدام', k.servants)}{kpi('المخدومين', k.members)}{kpi('حسابات نشطة', k.active, 'k-accounts')}{kpi('حسابات موقوفة', k.suspended, 'k-accounts')}{kpi('لسه ما اتفعّلتش', k.notActivated, 'k-invites')}
          </div>
          <Section title="إجراءات سريعة"><div className="z-quick">{quick.map(([t, ic, r, p]) => <button key={t} className="z-q" onClick={() => nav.go(r, p)}><span className="inst-ic">{ic}</span>{t}</button>)}</div></Section>
          <Section title={`تنبيهات إدارية (${alerts.length})`}>{alerts.length ? <div className="list">{alerts.slice(0, 12).map((a, i) => <Row key={i} icon={<AlertTriangle size={18} className={a.tone === 'err' ? 'errc' : 'warnc'} />} title={a.t} onClick={a.go ? () => nav.go(a.go![0], a.go![1]) : undefined} />)}</div> : <Empty icon={<CheckCircle2 size={26} />} title="مفيش تنبيهات" text="كل الخدمات مكتملة إداريًا" />}</Section>
          <Section title="خدمات غير مكتملة إداريًا">{k.incomplete.length ? <div className="list">{k.incomplete.map((sv) => <Row key={sv.id} icon={<IconTile tone="warn"><Building2 size={18} /></IconTile>} title={sv.name} sub={OM.serviceIssues(s, sv).join('، ')} end={<Status s={sv.status} />} onClick={() => nav.go(sv.status === 'draft' ? 'z-wizard' : 'z-service', sv.id)} />)}</div> : <p className="small mute">كل الخدمات ليها أمين وفصول.</p>}</Section>
          <Section title="آخر العمليات" action={<button className="link" onClick={() => nav.go('z-audit')}>السجل كله</button>}><AuditList items={s.audit.slice(0, 6)} /></Section>
          <Section title="حالة النظام والإصدارات"><div className="card stack" style={{ gap: 6 }}>
            <div className="row between"><span className="small">نسخة النموذج</span><b className="num">{APP_VERSION}</b></div>
            <div className="row between"><span className="small">البناء</span><span className="small">{APP_BUILD}</span></div>
            <div className="row between"><span className="small">إصدارات مسجلة</span><b className="num">{s.releases.length}</b></div>
            <div className="row between"><span className="small">الاتصال</span><Badge tone={s.online ? 'ok' : 'warn'}>{s.online ? 'متصل' : 'من غير نت'}</Badge></div>
            <p className="tiny mute">نموذج تفاعلي ببيانات خيالية على الجهاز — مفيش سيرفر ولا مزامنة حقيقية بين الأجهزة.</p>
            <button className="btn sec sm" onClick={() => nav.go('k-versions')}><Rocket size={16} /> إدارة الإصدارات</button>
          </div></Section>
        </>}
      </div></>
  )
}

/* ======================= Organization hub & tree ======================= */
function OrgHub() {
  const { s } = useStore(); const nav = useNav()
  return (<><TopBar title="الهيكل الإداري" end={<button className="btn pri sm" onClick={() => nav.go('z-wizard')}><Plus size={16} /> خدمة</button>} />
    <div className="scroll-area stack">
      <div className="list">
        <Row icon={<IconTile><ChurchIc size={18} /></IconTile>} title="الكنائس" sub={`${OM.churchesOf(s).length} كنيسة`} onClick={() => nav.go('z-churches')} />
        <Row icon={<IconTile><Building2 size={18} /></IconTile>} title="الخدمات" sub={`${OM.servicesOf(s).length} خدمة`} onClick={() => nav.go('z-services')} />
        <Row icon={<IconTile><Layers size={18} /></IconTile>} title="الأسر" sub={`${s.org.families.filter((f) => !f.implicitSvc).length} أسرة`} onClick={() => nav.go('z-families')} />
        <Row icon={<IconTile><School size={18} /></IconTile>} title="الفصول" sub={`${s.classes.filter((c) => !c.implicit).length} فصل`} onClick={() => nav.go('z-classes')} />
        <Row icon={<IconTile><ArrowLeftRight size={18} /></IconTile>} title="التكليفات والنقل" sub="تعيين وتغيير الأمناء ونقل الخدام" onClick={() => nav.go('z-assign')} />
      </div>
      <Section title="شجرة الهيكل"><OrgTree15 /></Section>
    </div></>)
}
function OrgTree15() {
  const { s } = useStore(); const nav = useNav(); const [open, setOpen] = useState<Record<string, boolean>>({ [OM.churchesOf(s)[0]?.id ?? '']: true })
  const tog = (id: string) => setOpen((o) => ({ ...o, [id]: !o[id] }))
  const node = (id: string, depth: number, icon: ReactNode, title: string, sub: string, kids: boolean, go: [string, string]) => (
    <div className="z-node" style={{ paddingInlineStart: 8 + depth * 16 }}>
      {kids ? <button className="icon-btn plain" style={{ width: 32, height: 32 }} aria-label={(open[id] ? 'اقفل ' : 'افتح ') + title} aria-expanded={!!open[id]} onClick={() => tog(id)}>{open[id] ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}</button> : <span style={{ width: 32 }} />}
      <button className="z-node-b" onClick={() => nav.go(go[0], go[1])}>{icon}<span className="grow"><b className="small">{title}</b><span className="tiny mute" style={{ display: 'block' }}>{sub}</span></span></button>
    </div>)
  return <div className="list" role="tree" aria-label="شجرة الكنائس والخدمات والأسر والفصول">{OM.churchesOf(s).map((c) => <div key={c.id}>
    {node(c.id, 0, <ChurchIc size={18} className="pri" />, c.name, `${STATUS[c.status].t} · أمين عام: ${OM.generalAdminsOf(s, c.id).map((x) => x.name).join('، ') || '—'}`, true, ['z-church', c.id])}
    {open[c.id] && OM.servicesOfChurch(s, c.id).filter((x) => x.status !== 'archived').map((sv) => <div key={sv.id}>
      {node(sv.id, 1, <Building2 size={17} className="gold" />, sv.name, `${STATUS[sv.status].t} · أمين: ${OM.serviceAdmins(s, sv).map((x) => OM.nameOf(s, x)).join('، ') || '—'}`, true, [sv.status === 'draft' ? 'z-wizard' : 'z-service', sv.id])}
      {open[sv.id] && (sv.structure === 'families' ? OM.visibleFamilies(s, sv.id).filter((f) => !f.archived).map((f) => <div key={f.id}>
        {node(f.id, 2, <Layers size={16} />, f.name, `أمين: ${f.adminIds.map((x) => OM.nameOf(s, x)).join('، ') || '—'}`, true, ['z-families', f.id])}
        {open[f.id] && s.classes.filter((k) => k.familyId === f.id && !k.archived && !k.implicit).map((k) => <div key={k.id}>{node(k.id, 3, <School size={15} />, k.name, `أمين الفصل: ${OM.nameOf(s, k.adminId)} · ${s.members.filter((m) => m.classId === k.id && m.active).length} مخدوم`, false, ['z-class', k.id])}</div>)}
      </div>) : OM.classesOfService(s, sv.id).filter((k) => !k.archived).map((k) => <div key={k.id}>{node(k.id, 2, <School size={15} />, k.name, `أمين الفصل: ${OM.nameOf(s, k.adminId)} · ${s.members.filter((m) => m.classId === k.id && m.active).length} مخدوم`, false, ['z-class', k.id])}</div>))}
    </div>)}
  </div>)}</div>
}

/* ======================= Churches ======================= */
function ChurchForm({ c, done }: { c?: Church; done: (id?: string) => void }) {
  const st = useStore(); const [v, setV] = useState({ name: c?.name ?? '', place: c?.place ?? '', gov: c?.gov ?? '', area: c?.area ?? '', phone: c?.phone ?? '', email: c?.email ?? '', line: c?.addr?.street ?? '', reason: '' })
  const dirty = JSON.stringify(v) !== JSON.stringify({ name: c?.name ?? '', place: c?.place ?? '', gov: c?.gov ?? '', area: c?.area ?? '', phone: c?.phone ?? '', email: c?.email ?? '', line: c?.addr?.street ?? '', reason: '' })
  useCritical('church-form-' + (c?.id ?? 'new'), dirty ? 'عندك بيانات كنيسة مش محفوظة' : null)
  const f = (k: keyof typeof v, label: string, ph = '', type = 'text') => <Field label={label} id={'zc-' + k}><input id={'zc-' + k} className={'input' + (type === 'tel' || type === 'email' ? ' ltr' : '')} type={type} value={v[k]} placeholder={ph} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>
  return <div className="stack">{f('name', 'اسم الكنيسة', 'كنيسة مار مرقس')}{f('place', 'المنطقة أو المدينة', 'المعادي')}
    <div className="row" style={{ gap: 8 }}>{f('gov', 'المحافظة', 'القاهرة')}{f('area', 'الحي', 'المعادي')}</div>{f('line', 'العنوان (خيالي)', 'شارع 9')}
    {f('phone', 'موبايل التواصل', '01xxxxxxxxx', 'tel')}{f('email', 'البريد (اختياري)', 'office@example.org', 'email')}
    {c && f('reason', 'سبب التعديل', 'تصحيح بيانات')}
    <Act className="btn pri block" run={() => st.saveChurch({ id: c?.id, ...v })} then={(r) => done(r.data as string)}><Save size={16} /> {c ? 'احفظ التعديل' : 'اعمل الكنيسة'}</Act></div>
}
function Churches({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav(); const ui = useUI(); const [q, setQ] = useState(''); const [f, setF] = useState<'all' | Church['status']>('all')
  const openNew = () => ui.sheet({ title: 'كنيسة جديدة', body: <ChurchForm done={(id) => { ui.closeSheet(); if (id) nav.go('z-church', id) }} /> })
  useState(() => { if (param === 'new') setTimeout(openNew, 50) })
  const list = OM.churchesOf(s).filter((c) => (f === 'all' || c.status === f) && (!q || (c.name + c.place).includes(q)))
  return (<><TopBar title="الكنائس" back end={<button className="btn pri sm" onClick={openNew}><Plus size={16} /> كنيسة</button>} />
    <div className="scroll-area stack">
      <div className="search"><Search size={18} /><input className="input" aria-label="بحث في الكنائس" placeholder="اسم الكنيسة أو المنطقة" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Chips label="حالة الكنيسة" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل' }, { id: 'active', label: 'نشطة' }, { id: 'suspended', label: 'موقوفة' }, { id: 'archived', label: 'مؤرشفة' }]} />
      {list.length ? <div className="list">{list.map((c) => <Row key={c.id} icon={<ChurchLogo c={c} />} title={c.name} sub={`${c.place} · ${OM.servicesOfChurch(s, c.id).filter((x) => x.status !== 'archived').length} خدمة · أمين عام: ${OM.generalAdminsOf(s, c.id).map((x) => x.name).join('، ') || '—'}`} end={<Status s={c.status} />} onClick={() => nav.go('z-church', c.id)} />)}</div>
        : <Empty icon={<ChurchIc size={26} />} title="مفيش كنائس بالبحث ده" action={<button className="btn pri sm" onClick={openNew}>اعمل كنيسة</button>} />}
    </div></>)
}
function ChurchLogo({ c, size = 40 }: { c: Church; size?: number }) { const u = useMedia().resolve(c.logo); return u ? <img src={u} alt="" style={{ width: size, height: size, borderRadius: 12, objectFit: 'cover' }} /> : <IconTile><ChurchIc size={18} /></IconTile> }
const imgKey = (c: Church, part: 'logo' | 'cover') => (c.id === R.DEFAULT_CHURCH ? `church.${part}` : `chx:${c.id}:${part}`)
function ChurchDetail({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI(); const reason = useReason()
  const c = OM.churchById(s, param)
  if (!c) return <><TopBar title="الكنيسة" back /><div className="scroll-area"><Empty title="الكنيسة مش موجودة" /></div></>
  const svcs = OM.servicesOfChurch(s, c.id); const gas = OM.generalAdminsOf(s, c.id)
  const hist = s.audit.filter((a) => a.entity === 'church:' + c.id || a.scope === c.name).slice(0, 15)
  return (<><TopBar title={c.name} sub={c.place} back end={<button className="icon-btn" aria-label="تعديل الكنيسة" onClick={() => ui.sheet({ title: 'تعديل ' + c.name, body: <ChurchForm c={c} done={() => ui.closeSheet()} /> })}><Pencil size={18} /></button>} />
    <div className="scroll-area stack">
      <div className="card row" style={{ gap: 12 }}>
        <EditImage imgKey={imgKey(c, 'logo')} title={'شعار ' + c.name}><ChurchLogo c={c} size={64} /></EditImage>
        <div className="grow stack" style={{ gap: 2 }}><b>{c.name}</b><span className="small mute">{[c.gov, c.area, c.addr?.street].filter(Boolean).join(' — ') || c.place}</span><span className="small mute ltr">{c.phone ?? ''} {c.email ?? ''}</span></div><Status s={c.status} />
      </div>
      <EditImage imgKey={imgKey(c, 'cover')} title={'صورة ' + c.name} className="block banner-edit"><div className="btn sec block"><Pencil size={15} /> صورة الكنيسة</div></EditImage>
      <div className="row wrap" style={{ gap: 8 }}>
        {c.status !== 'active' && <button className="btn sec sm" onClick={() => reason('تفعيل ' + c.name, 'الحسابات هترجع تقدر تدخل.', 'فعّل', (r) => st.setChurchStatus(c.id, 'active', r))}><Play size={15} /> تفعيل</button>}
        {c.status === 'active' && <button className="btn sec sm" onClick={() => reason('إيقاف ' + c.name, 'حسابات الكنيسة مش هتقدر تدخل لحد ما تتفعّل. مفيش أي بيانات بتتمسح.', 'أوقف', (r) => st.setChurchStatus(c.id, 'suspended', r), true)}><Pause size={15} /> إيقاف</button>}
        {c.status !== 'archived' && <button className="btn sec sm" onClick={() => reason('أرشفة ' + c.name, 'الأرشفة بتخفي الكنيسة من غير ما تمسح أي سجل. لازم خدماتها تكون متوقفة أو مؤرشفة.', 'أرشف', (r) => st.setChurchStatus(c.id, 'archived', r), true)}><Archive size={15} /> أرشفة</button>}
        <button className="btn sec sm" onClick={() => nav.go('z-features', 'church:' + c.id)}><ToggleRight size={15} /> المميزات</button>
        <button className="btn sec sm" onClick={() => nav.go('k-locations')}><Settings2 size={15} /> الموقع على الخريطة</button>
      </div>
      <Section title="أمين عام الخدمة" action={<button className="link" onClick={() => nav.go('z-assign', 'general:' + c.id)}>تعيين</button>}>{gas.length ? <div className="list">{gas.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name} sub={x.username} />)}</div> : <Warn tone="err">الكنيسة من غير أمين عام. عيّن واحد من «التكليفات» أو اعمل حساب جديد.</Warn>}</Section>
      <Section title={`الخدمات (${svcs.length})`} action={<button className="link" onClick={() => nav.go('z-wizard', 'church:' + c.id)}>خدمة جديدة</button>}>{svcs.length ? <div className="list">{svcs.map((sv) => <Row key={sv.id} icon={<IconTile tone="gold"><Building2 size={18} /></IconTile>} title={sv.name} sub={OM.serviceIssues(s, sv).join('، ') || 'مكتملة إداريًا'} end={<Status s={sv.status} />} onClick={() => nav.go(sv.status === 'draft' ? 'z-wizard' : 'z-service', sv.id)} />)}</div> : <Empty icon={<Building2 size={26} />} title="مفيش خدمات لسه" action={<button className="btn pri sm" onClick={() => nav.go('z-wizard', 'church:' + c.id)}>ابدأ معالج الخدمة</button>} />}</Section>
      <Section title="سجل التعديلات"><AuditList items={hist} /></Section>
    </div></>)
}

/* ======================= Services ======================= */
function ServiceForm({ sv, churchId, done }: { sv?: Service; churchId?: string; done: (id?: string) => void }) {
  const st = useStore(); const { s } = st
  const [v, setV] = useState({ churchId: sv?.churchId ?? churchId ?? OM.churchesOf(s).find((c) => c.status === 'active')?.id ?? '', name: sv?.name ?? '', desc: sv?.desc ?? '', meetings: sv?.meetings ?? '', structure: sv?.structure ?? 'direct' as Service['structure'], reason: '' })
  return <div className="stack">
    {!sv && <Select id="zs-church" label="الكنيسة" value={v.churchId} onChange={(x) => setV({ ...v, churchId: x })} options={churchOpts(s)} />}
    <Field label="اسم الخدمة" id="zs-name"><input id="zs-name" className="input" value={v.name} placeholder="خدمة ابتدائي" onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
    <Field label="الوصف" id="zs-desc"><input id="zs-desc" className="input" value={v.desc} onChange={(e) => setV({ ...v, desc: e.target.value })} /></Field>
    <Field label="مواعيد الاجتماعات" id="zs-meet"><input id="zs-meet" className="input" value={v.meetings} placeholder="الجمعة 6 مساءً" onChange={(e) => setV({ ...v, meetings: e.target.value })} /></Field>
    {!sv && <Seg label="الهيكل" value={v.structure} onChange={(x) => setV({ ...v, structure: x })} items={[{ id: 'direct', label: 'فصول مباشرة' }, { id: 'families', label: 'أسر ثم فصول' }]} />}
    {sv && <Field label="سبب التعديل" id="zs-reason"><input id="zs-reason" className="input" value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} /></Field>}
    <Act className="btn pri block" run={() => st.saveService({ id: sv?.id, ...v })} then={(r) => done(r.data as string)}><Save size={16} /> {sv ? 'احفظ' : 'اعمل الخدمة'}</Act></div>
}
function Services({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav(); const [ch, setCh] = useState(param?.startsWith('church:') ? param.slice(7) : ''); const [f, setF] = useState<'all' | Service['status'] | 'incomplete'>('all')
  const list = OM.servicesOf(s).filter((x) => (!ch || x.churchId === ch) && (f === 'all' || (f === 'incomplete' ? OM.serviceIssues(s, x).length > 0 : x.status === f)))
  return (<><TopBar title="الخدمات" back end={<button className="btn pri sm" onClick={() => nav.go('z-wizard', ch ? 'church:' + ch : undefined)}><Plus size={16} /> خدمة</button>} />
    <div className="scroll-area stack">
      <Select id="zs-filter-church" label="الكنيسة" value={ch} onChange={setCh} options={churchOpts(s, true)} empty="كل الكنائس" />
      <Chips label="حالة الخدمة" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل' }, { id: 'active', label: 'نشطة' }, { id: 'draft', label: 'مسودات' }, { id: 'incomplete', label: 'غير مكتملة' }, { id: 'suspended', label: 'موقوفة' }, { id: 'archived', label: 'مؤرشفة' }]} />
      {list.length ? <div className="list">{list.map((sv) => <Row key={sv.id} icon={<IconTile tone="gold"><Building2 size={18} /></IconTile>} title={sv.name} sub={`${OM.churchName(s, sv.churchId)} · ${sv.structure === 'families' ? OM.visibleFamilies(s, sv.id).length + ' أسرة · ' : ''}${OM.classesOfService(s, sv.id).length} فصل · أمين: ${OM.serviceAdmins(s, sv).map((x) => OM.nameOf(s, x)).join('، ') || '—'}`} end={<Status s={sv.status} />} onClick={() => nav.go(sv.status === 'draft' ? 'z-wizard' : 'z-service', sv.id)} />)}</div>
        : <Empty icon={<Building2 size={26} />} title="مفيش خدمات هنا" action={<button className="btn pri sm" onClick={() => nav.go('z-wizard')}>ابدأ معالج الخدمة</button>} />}
    </div></>)
}
function ServiceDetail({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI(); const reason = useReason()
  const sv = OM.serviceById(s, param)
  if (!sv) return <><TopBar title="الخدمة" back /><div className="scroll-area"><Empty title="الخدمة مش موجودة" /></div></>
  const admins = OM.serviceAdmins(s, sv); const issues = OM.serviceIssues(s, sv); const cls = OM.classesOfService(s, sv.id).filter((c) => !c.archived)
  const famKey = (part: 'logo' | 'cover') => `svc:${sv.id}:${part}`
  return (<><TopBar title={sv.name} sub={OM.churchName(s, sv.churchId)} back end={<button className="icon-btn" aria-label="تعديل الخدمة" onClick={() => ui.sheet({ title: 'تعديل ' + sv.name, body: <ServiceForm sv={sv} done={() => ui.closeSheet()} /> })}><Pencil size={18} /></button>} />
    <div className="scroll-area stack">
      <div className="card row" style={{ gap: 12 }}><EditImage imgKey={famKey('logo')} title={'شعار ' + sv.name}><SvcLogo sv={sv} /></EditImage><div className="grow"><b>{sv.name}</b><div className="small mute">{sv.desc || '—'}</div><div className="tiny mute">{sv.meetings ? 'الاجتماع: ' + sv.meetings : ''} · {sv.structure === 'families' ? 'أسر ثم فصول' : 'فصول مباشرة'}</div></div><Status s={sv.status} /></div>
      {issues.length > 0 && <Warn>{issues.join('، ')}</Warn>}
      <div className="row wrap" style={{ gap: 8 }}>
        {sv.status === 'suspended' && <button className="btn sec sm" onClick={() => reason('تفعيل ' + sv.name, 'الخدمة هترجع تشتغل بكل بياناتها.', 'فعّل', (r) => st.setServiceStatus(sv.id, 'active', r))}><Play size={15} /> تفعيل</button>}
        {sv.status === 'active' && <button className="btn sec sm" onClick={() => reason('إيقاف ' + sv.name, 'الإيقاف ما بيمسحش أي بيانات.', 'أوقف', (r) => st.setServiceStatus(sv.id, 'suspended', r), true)}><Pause size={15} /> إيقاف</button>}
        {sv.status !== 'archived' && <button className="btn sec sm" onClick={() => reason('أرشفة ' + sv.name, 'لازم المخدومين يتنقلوا الأول. السجلات بتفضل محفوظة.', 'أرشف', (r) => st.setServiceStatus(sv.id, 'archived', r), true)}><Archive size={15} /> أرشفة</button>}
        <button className="btn sec sm" onClick={() => nav.go('z-features', 'service:' + sv.id)}><ToggleRight size={15} /> المميزات</button>
        <button className="btn sec sm" onClick={() => nav.go('z-comp', sv.id)}><Trophy size={15} /> المسابقات</button>
      </div>
      <Section title="أمين الخدمة ونائبه" action={<button className="link" onClick={() => nav.go('z-assign', 'service:' + sv.id)}>تعيين</button>}>
        <div className="list">{admins.map((x) => { const u = s.staff.find((y) => y.id === x); return <Row key={x} icon={<Avatar name={u?.name ?? ''} hue={u?.hue ?? 0} src={u?.photo} size={36} />} title={u?.name ?? x} sub="أمين الخدمة" /> })}
          {sv.deputyId && <Row icon={<Avatar name={OM.nameOf(s, sv.deputyId)} hue={40} size={36} />} title={OM.nameOf(s, sv.deputyId)} sub="نائب أمين الخدمة" />}
          {!admins.length && <Row icon={<AlertTriangle size={18} className="warnc" />} title="من غير أمين خدمة" sub="عيّن أمين من التكليفات" onClick={() => nav.go('z-assign', 'service:' + sv.id)} />}</div>
      </Section>
      {sv.structure === 'families' && <Section title={`الأسر (${OM.visibleFamilies(s, sv.id).filter((f) => !f.archived).length})`} action={<button className="link" onClick={() => nav.go('z-families', 'new:' + sv.id)}>أسرة جديدة</button>}><div className="list">{OM.visibleFamilies(s, sv.id).filter((f) => !f.archived).map((f) => <Row key={f.id} icon={<IconTile><Layers size={18} /></IconTile>} title={f.name} sub={`أمين: ${f.adminIds.map((x) => OM.nameOf(s, x)).join('، ') || '—'} · ${s.classes.filter((c) => c.familyId === f.id && !c.archived).length} فصل`} onClick={() => nav.go('z-families', f.id)} />)}</div></Section>}
      <Section title={`الفصول (${cls.length})`} action={<button className="link" onClick={() => nav.go('z-classes', 'new:' + sv.id)}>فصل جديد</button>}>{cls.length ? <div className="list">{cls.map((c) => <Row key={c.id} icon={<IconTile><School size={18} /></IconTile>} title={c.name} sub={`أمين الفصل: ${OM.nameOf(s, c.adminId)} · ${R.staffClasses.length ? s.staff.filter((x) => x.role === 'servant' && R.staffClasses(s, x.id).includes(c.id)).length : 0} خادم · ${s.members.filter((m) => m.classId === c.id && m.active).length} مخدوم`} onClick={() => nav.go('z-class', c.id)} />)}</div> : <Empty icon={<School size={26} />} title="مفيش فصول" />}</Section>
      <Section title="سجل التعديلات"><AuditList items={s.audit.filter((a) => a.entity === 'service:' + sv.id || a.scope?.includes(sv.name)).slice(0, 12)} /></Section>
    </div></>)
}
function SvcLogo({ sv }: { sv: Service }) { const u = useMedia().resolve(sv.logo); return u ? <img src={u} alt="" style={{ width: 64, height: 64, borderRadius: 16, objectFit: 'cover' }} /> : <IconTile tone="gold"><Building2 size={22} /></IconTile> }

/* ======================= Service setup wizard ======================= */
const STEPS = ['الكنيسة', 'بيانات الخدمة', 'الهيكل', 'أمين الخدمة', 'الأسر', 'الفصول', 'الخدام', 'المميزات', 'الصلاحيات', 'المراجعة والتفعيل']
const blankDraft = (): WizardDraft => ({ step: 0, structure: 'direct', families: [], classes: [], servants: [], features: {}, savedAt: '' })
let kc = 0; const key = () => 'k' + Date.now().toString(36) + (++kc)
function Wizard({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI(); const toast = useToast()
  const existing = param && !param.startsWith('church:') ? OM.serviceById(s, param) : undefined
  const [id, setId] = useState<string | undefined>(existing?.status === 'draft' ? existing.id : undefined)
  const [base, setBase] = useState({ churchId: existing?.churchId ?? (param?.startsWith('church:') ? param.slice(7) : OM.churchesOf(s).find((c) => c.status === 'active')?.id ?? ''), name: existing?.name ?? '', desc: existing?.desc ?? '', meetings: existing?.meetings ?? '' })
  const [w, setW] = useState<WizardDraft>(existing?.draft ?? blankDraft())
  const [saved, setSaved] = useState(JSON.stringify({ base, w }))
  useCritical('svc-wizard', JSON.stringify({ base, w }) !== saved ? 'عندك خطوات في معالج الخدمة مش محفوظة' : null)
  if (existing && existing.status !== 'draft') return <><TopBar title="معالج الخدمة" back /><div className="scroll-area"><Warn tone="info">الخدمة دي اتفعّلت خلاص.</Warn><button className="btn sec block" onClick={() => nav.go('z-service', existing.id)}>افتح الخدمة</button></div></>
  const step = w.step; const set = (p: Partial<WizardDraft>) => setW({ ...w, ...p })
  const save = (next?: number): Res => { const r = st.saveServiceDraft({ id, ...base, draft: { ...w, step: next ?? w.step } }); if (r.ok) { setId(r.data as string); const nw = { ...w, step: next ?? w.step }; setW(nw); setSaved(JSON.stringify({ base, w: nw })) } return r }
  const stepErr = (): string => {
    if (step === 0 && !base.churchId) return 'اختار الكنيسة'
    if (step === 1 && base.name.trim().length < 3) return 'اكتب اسم الخدمة'
    if (step === 3 && (!w.admin || (w.admin.mode === 'existing' && !w.admin.staffId) || (w.admin.mode === 'new' && (!w.admin.name || !w.admin.username)))) return 'اختار أو اعمل أمين الخدمة'
    if (step === 4 && w.structure === 'families' && !w.families.length) return 'ضيف أسرة واحدة على الأقل'
    if (step === 5 && !w.classes.length) return 'ضيف فصل واحد على الأقل'
    return ''
  }
  const go = (n: number) => { const e = n > step ? stepErr() : ''; if (e) { ui.toast(e, 'err'); return } const r = save(n); if (!r.ok) toast(r) }
  const svDraft: Service | undefined = id ? OM.serviceById(s, id) : undefined
  const issues = svDraft ? wizardIssues(s, { ...svDraft, ...base, draft: w }) : ['احفظ المسودة الأول']
  const admins = staffOpts(s, (x) => x.role === 'admin' && !x.general && (!x.churchId || x.churchId === base.churchId))
  const servants = staffOpts(s, (x) => x.role === 'servant' && (!x.churchId || x.churchId === base.churchId))
  const NewPerson = ({ v, on, label }: { v?: { name: string; phone?: string; username: string }; on: (x?: { name: string; phone?: string; username: string }) => void; label: string }) => v ? <div className="card stack" style={{ gap: 6 }}>
    <b className="small">{label} — حساب جديد</b>
    <input className="input" aria-label={label + ' الاسم'} placeholder="الاسم بالكامل" value={v.name} onChange={(e) => on({ ...v, name: e.target.value })} />
    <input className="input ltr" aria-label={label + ' الموبايل'} placeholder="01xxxxxxxxx" value={v.phone ?? ''} onChange={(e) => on({ ...v, phone: e.target.value })} />
    <input className="input ltr" aria-label={label + ' اسم المستخدم'} placeholder="username" value={v.username} onChange={(e) => on({ ...v, username: e.target.value.toLowerCase() })} />
    <button className="link" onClick={() => on(undefined)}>إلغاء الحساب الجديد</button></div> : null
  const body: ReactNode[] = [
    <div className="stack" key={0}><p className="small mute">الخدمة بتتبع كنيسة واحدة، وبياناتها معزولة عن باقي الكنائس.</p><Select id="zw-church" label="الكنيسة" value={base.churchId} onChange={(x) => setBase({ ...base, churchId: x })} options={churchOpts(s)} empty="اختار" /></div>,
    <div className="stack" key={1}><Field label="اسم الخدمة" id="zw-name"><input id="zw-name" className="input" value={base.name} placeholder="خدمة ابتدائي" onChange={(e) => setBase({ ...base, name: e.target.value })} /></Field>
      <Field label="الوصف" id="zw-desc"><input id="zw-desc" className="input" value={base.desc} onChange={(e) => setBase({ ...base, desc: e.target.value })} /></Field>
      <Field label="مواعيد الاجتماعات" id="zw-meet"><input id="zw-meet" className="input" value={base.meetings} placeholder="الجمعة 5 مساءً" onChange={(e) => setBase({ ...base, meetings: e.target.value })} /></Field>
      {id && <EditImage imgKey={`svc:${id}:logo`} title="شعار الخدمة"><div className="btn sec block"><Pencil size={15} /> الشعار والصورة</div></EditImage>}
      {!id && <p className="tiny mute">الشعار والصورة بيتضافوا بعد أول حفظ للمسودة.</p>}</div>,
    <div className="stack" key={2}><p className="small">اختار الهيكل اللي يناسب الخدمة — مش لازم كل خدمة يبقى فيها أسر.</p>
      <Seg label="هيكل الخدمة" value={w.structure} onChange={(x) => set({ structure: x, families: x === 'direct' ? [] : w.families })} items={[{ id: 'direct', label: 'فصول مباشرة (من غير أسر)' }, { id: 'families', label: 'أسر وتحتها فصول' }]} />
      <Warn tone="info">{w.structure === 'direct' ? 'الخدمة → الفصول. أمين الخدمة بيدير الفصول مباشرة.' : 'الخدمة → الأسر → الفصول. لكل أسرة أمين، وأمين الخدمة بيشوف كل الأسر.'}</Warn></div>,
    <div className="stack" key={3}><Seg label="أمين الخدمة" value={w.admin?.mode ?? 'existing'} onChange={(m) => set({ admin: m === 'new' ? { mode: 'new', name: '', phone: '', username: '' } : { mode: 'existing' } })} items={[{ id: 'existing', label: 'حساب موجود' }, { id: 'new', label: 'حساب جديد' }]} />
      {(w.admin?.mode ?? 'existing') === 'existing' ? <Select id="zw-admin" label="اختار أمين (حساب أمين نشط)" value={w.admin?.staffId ?? ''} onChange={(x) => set({ admin: { mode: 'existing', staffId: x } })} options={admins} empty="اختار" />
        : <NewPerson label="أمين الخدمة" v={{ name: w.admin?.name ?? '', phone: w.admin?.phone, username: w.admin?.username ?? '' }} on={(x) => set({ admin: x ? { mode: 'new', ...x } : { mode: 'existing' } })} />}
      <p className="tiny mute">الحساب الجديد بيتعمل عند التفعيل، وكلمة السر ما بتظهرش ولا بتتبعت — رابط تفعيل من الدعوات.</p></div>,
    <div className="stack" key={4}>{w.structure === 'direct' ? <Warn tone="info">الخدمة دي من غير أسر — كمّل للفصول.</Warn> : <>
      {w.families.map((f, i) => <div key={f.key} className="card stack" style={{ gap: 6 }}>
        <div className="row between"><b className="small">أسرة {i + 1}</b><button className="icon-btn plain" aria-label={'شيل الأسرة ' + (i + 1)} onClick={() => set({ families: w.families.filter((x) => x.key !== f.key), classes: w.classes.map((c) => (c.familyKey === f.key ? { ...c, familyKey: undefined } : c)) })}><Trash2 size={16} /></button></div>
        <input className="input" aria-label={`اسم الأسرة ${i + 1}`} placeholder="أسرة القديس مرقس" value={f.name} onChange={(e) => set({ families: w.families.map((x) => (x.key === f.key ? { ...x, name: e.target.value } : x)) })} />
        <select className="input" aria-label={`أمين الأسرة ${i + 1}`} value={f.newAdmin ? '__new' : f.adminId ?? ''} onChange={(e) => set({ families: w.families.map((x) => (x.key === f.key ? (e.target.value === '__new' ? { ...x, adminId: undefined, newAdmin: { name: '', username: '' } } : { ...x, adminId: e.target.value || undefined, newAdmin: undefined }) : x)) })}><option value="">من غير أمين دلوقتي</option>{admins.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}<option value="__new">+ حساب أمين جديد</option></select>
        <NewPerson label={`أمين الأسرة ${i + 1}`} v={f.newAdmin} on={(x) => set({ families: w.families.map((y) => (y.key === f.key ? { ...y, newAdmin: x } : y)) })} />
      </div>)}
      <button className="btn sec block" onClick={() => set({ families: [...w.families, { key: key(), name: '' }] })}><Plus size={16} /> ضيف أسرة</button></>}</div>,
    <div className="stack" key={5}>{w.classes.map((c, i) => <div key={c.key} className="card stack" style={{ gap: 6 }}>
      <div className="row between"><b className="small">فصل {i + 1}</b><button className="icon-btn plain" aria-label={'شيل الفصل ' + (i + 1)} onClick={() => set({ classes: w.classes.filter((x) => x.key !== c.key), servants: w.servants.filter((x) => x.classKey !== c.key) })}><Trash2 size={16} /></button></div>
      <input className="input" aria-label={`اسم الفصل ${i + 1}`} placeholder="تالتة ابتدائي ولاد" value={c.name} onChange={(e) => set({ classes: w.classes.map((x) => (x.key === c.key ? { ...x, name: e.target.value } : x)) })} />
      <div className="row" style={{ gap: 6 }}><input className="input" aria-label={`المرحلة ${i + 1}`} placeholder="المرحلة" value={c.stage ?? ''} onChange={(e) => set({ classes: w.classes.map((x) => (x.key === c.key ? { ...x, stage: e.target.value } : x)) })} />
        <select className="input" aria-label={`النوع ${i + 1}`} value={c.gender} onChange={(e) => set({ classes: w.classes.map((x) => (x.key === c.key ? { ...x, gender: e.target.value as 'm' | 'f' } : x)) })}><option value="m">ولاد</option><option value="f">بنات</option></select></div>
      {w.structure === 'families' && <select className="input" aria-label={`أسرة الفصل ${i + 1}`} value={c.familyKey ?? ''} onChange={(e) => set({ classes: w.classes.map((x) => (x.key === c.key ? { ...x, familyKey: e.target.value || undefined } : x)) })}><option value="">اختار الأسرة</option>{w.families.map((f) => <option key={f.key} value={f.key}>{f.name || 'أسرة من غير اسم'}</option>)}</select>}
      <select className="input" aria-label={`أمين الفصل ${i + 1}`} value={c.newAdmin ? '__new' : c.adminId ?? ''} onChange={(e) => set({ classes: w.classes.map((x) => (x.key === c.key ? (e.target.value === '__new' ? { ...x, adminId: undefined, newAdmin: { name: '', username: '' } } : { ...x, adminId: e.target.value || undefined, newAdmin: undefined }) : x)) })}><option value="">من غير أمين فصل دلوقتي</option>{servants.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}<option value="__new">+ حساب خادم جديد</option></select>
      <NewPerson label={`أمين الفصل ${i + 1}`} v={c.newAdmin} on={(x) => set({ classes: w.classes.map((y) => (y.key === c.key ? { ...y, newAdmin: x } : y)) })} />
    </div>)}<button className="btn sec block" onClick={() => set({ classes: [...w.classes, { key: key(), name: '', gender: 'm', familyKey: w.families[0]?.key }] })}><Plus size={16} /> ضيف فصل</button></div>,
    <div className="stack" key={6}>{!w.classes.length ? <Warn>ضيف فصول الأول.</Warn> : <>{w.servants.map((sv0, i) => <div key={i} className="card stack" style={{ gap: 6 }}>
      <div className="row between"><b className="small">خادم {i + 1}</b><button className="icon-btn plain" aria-label={'شيل الخادم ' + (i + 1)} onClick={() => set({ servants: w.servants.filter((_, j) => j !== i) })}><Trash2 size={16} /></button></div>
      <select className="input" aria-label={`حساب الخادم ${i + 1}`} value={sv0.newServant ? '__new' : sv0.staffId ?? ''} onChange={(e) => set({ servants: w.servants.map((x, j) => (j === i ? (e.target.value === '__new' ? { ...x, staffId: undefined, newServant: { name: '', username: '' } } : { ...x, staffId: e.target.value || undefined, newServant: undefined }) : x)) })}><option value="">اختار</option>{servants.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}<option value="__new">+ حساب خادم جديد</option></select>
      <NewPerson label={`الخادم ${i + 1}`} v={sv0.newServant} on={(x) => set({ servants: w.servants.map((y, j) => (j === i ? { ...y, newServant: x } : y)) })} />
      <select className="input" aria-label={`فصل الخادم ${i + 1}`} value={sv0.classKey} onChange={(e) => set({ servants: w.servants.map((x, j) => (j === i ? { ...x, classKey: e.target.value } : x)) })}>{w.classes.map((c) => <option key={c.key} value={c.key}>{c.name || 'فصل من غير اسم'}</option>)}</select>
    </div>)}<button className="btn sec block" onClick={() => set({ servants: [...w.servants, { classKey: w.classes[0].key }] })}><Plus size={16} /> ضيف خادم</button><p className="tiny mute">تقدر تضيف خدام بعدين من التكليفات.</p></>}</div>,
    <div className="stack" key={7}><p className="small">المميزات بتتورث من الكنيسة. اختار اللي يتقفل للخدمة دي.</p>{OM.FEATURES.map((f) => <Switch key={f.key} label={f.label} on={w.features[f.key] !== false} onChange={(on) => set({ features: { ...w.features, [f.key]: on ? undefined : false } })} />)}</div>,
    <div className="stack" key={8}><p className="small">اللي هيتعمل عند التفعيل (الصلاحيات من محرك الصلاحيات نفسه):</p><div className="list">
      <Row icon={<UserCog size={18} />} title={`أمين الخدمة: ${w.admin?.mode === 'new' ? (w.admin.name || '—') + ' (جديد)' : OM.nameOf(s, w.admin?.staffId)}`} sub={w.structure === 'direct' ? 'يدير كل فصول الخدمة' : 'يدير كل أسر الخدمة وفصولها'} />
      {w.families.map((f) => <Row key={f.key} icon={<Layers size={18} />} title={`${f.name || '—'}: ${f.newAdmin ? f.newAdmin.name + ' (جديد)' : OM.nameOf(s, f.adminId)}`} sub="أمين الأسرة — نطاق الأسرة بس" />)}
      {w.classes.map((c) => <Row key={c.key} icon={<School size={18} />} title={`${c.name || '—'}: ${c.newAdmin ? c.newAdmin.name + ' (جديد)' : OM.nameOf(s, c.adminId)}`} sub={`أمين الفصل · ${w.servants.filter((x) => x.classKey === c.key).length} خادم`} />)}
    </div><Warn tone="info">مفيش حد هياخد صلاحيات برا الخدمة دي، ومفيش حد بيكلّف نفسه. الصلاحيات المالية والرعوية الحساسة ما بتتمنحش من هنا.</Warn></div>,
    <div className="stack" key={9}><div className="card stack" style={{ gap: 4 }}><b>{base.name || '—'}</b><span className="small mute">{OM.churchName(s, base.churchId)} · {w.structure === 'families' ? `${w.families.length} أسرة · ` : ''}{w.classes.length} فصل · {w.servants.length} خادم</span><span className="tiny mute">مميزات متقفلة: {OM.FEATURES.filter((f) => w.features[f.key] === false).map((f) => f.label).join('، ') || 'مفيش'}</span></div>
      {issues.length ? <Warn tone="err"><b>قبل التفعيل:</b><ul style={{ margin: '4px 0 0', paddingInlineStart: 18 }}>{issues.map((x) => <li key={x}>{x}</li>)}</ul></Warn> : <Warn tone="ok">كل البيانات سليمة وجاهزة للتفعيل.</Warn>}
      <Act className="btn pri block" disabled={!id || issues.length > 0} busy="بنفعّل" run={() => { const r0 = save(9); if (!r0.ok) return r0; return st.activateServiceDraft(id!) }} then={(r) => { setSaved(JSON.stringify({ base, w })); nav.go('z-service', r.data as string) }}><CheckCircle2 size={16} /> فعّل الخدمة</Act>
      {id && <button className="btn sec block" onClick={() => ui.confirm({ title: 'إلغاء المسودة؟', body: 'المسودة هتتشال. مفيش حسابات اتعملت لسه.', ok: 'ألغي المسودة', danger: true, onOk: () => { const r = st.discardServiceDraft(id); toast(r); if (r.ok) { setSaved(JSON.stringify({ base, w })); nav.go('z-services') } } })}><Trash2 size={16} /> إلغاء المسودة</button>}</div>,
  ]
  return (<><TopBar title="معالج إنشاء خدمة" sub={`خطوة ${step + 1} من ${STEPS.length}: ${STEPS[step]}`} back />
    <div className="scroll-area stack">
      <div className="lv-steps" role="list" aria-label="خطوات المعالج">{STEPS.map((t, i) => <button key={t} role="listitem" className="lv-step" aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}><span>{i + 1}</span>{t}</button>)}</div>
      <div className="bar" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={10} aria-label="تقدم المعالج"><i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      {body[step]}
      <div className="row" style={{ gap: 8 }}>
        {step > 0 && <button className="btn sec grow" onClick={() => go(step - 1)}>السابق</button>}
        {step < 9 && <button className="btn pri grow" onClick={() => go(step + 1)}>التالي</button>}
      </div>
      <Act className="btn ghost block" run={() => save()} busy="بنحفظ المسودة"><Save size={16} /> احفظ المسودة وكمّل بعدين</Act>
      {svDraft?.draft?.savedAt && <p className="tiny mute" style={{ textAlign: 'center' }}>آخر حفظ: {R.fmtDate(svDraft.draft.savedAt.slice(0, 10))} {svDraft.draft.savedAt.slice(11, 16)}</p>}
    </div></>)
}

/* ======================= Families & classes ======================= */
function FamilyForm({ serviceId, fid, done }: { serviceId?: string; fid?: string; done: () => void }) {
  const st = useStore(); const { s } = st; const f0 = s.org.families.find((x) => x.id === fid)
  const [v, setV] = useState({ serviceId: f0?.serviceId ?? serviceId ?? OM.servicesOf(s).find((x) => x.structure === 'families' && x.status === 'active')?.id ?? '', name: f0?.name ?? '', adminId: '', reason: '' })
  return <div className="stack">{!f0 && <Select id="zf-svc" label="الخدمة (بأسر)" value={v.serviceId} onChange={(x) => setV({ ...v, serviceId: x })} options={OM.servicesOf(s).filter((x) => x.structure === 'families' && x.status === 'active').map((x) => ({ id: x.id, label: `${x.name} — ${OM.churchName(s, x.churchId)}` }))} empty="اختار" />}
    <Field label="اسم الأسرة" id="zf-name"><input id="zf-name" className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
    {!f0 && <Select people id="zf-admin" label="أمين الأسرة (اختياري)" value={v.adminId} onChange={(x) => setV({ ...v, adminId: x })} options={staffOpts(s, (x) => x.role === 'admin' && !x.general && (!x.churchId || x.churchId === OM.serviceById(s, v.serviceId)?.churchId))} empty="بعدين" />}
    {f0 && <Field label="سبب التعديل" id="zf-reason"><input id="zf-reason" className="input" value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} /></Field>}
    <Act className="btn pri block" run={() => st.saveFamily15({ id: fid, serviceId: v.serviceId, name: v.name, adminId: v.adminId || undefined, reason: v.reason })} then={done}><Save size={16} /> احفظ</Act></div>
}
function Families({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI(); const reason = useReason(); const [svc, setSvc] = useState('')
  const openNew = (sid?: string) => ui.sheet({ title: 'أسرة جديدة', body: <FamilyForm serviceId={sid} done={() => ui.closeSheet()} /> })
  useState(() => { if (param === 'new' || param?.startsWith('new:')) setTimeout(() => openNew(param.slice(4) || undefined), 50) })
  const sel = param && !param.startsWith('new') ? s.org.families.find((f) => f.id === param) : undefined
  const list = s.org.families.filter((f) => !f.implicitSvc && (!svc || f.serviceId === svc))
  return (<><TopBar title={sel ? sel.name : 'الأسر'} back end={<button className="btn pri sm" onClick={() => openNew()}><Plus size={16} /> أسرة</button>} />
    <div className="scroll-area stack">
      {sel && <div className="card stack" style={{ gap: 8 }}><b>{sel.name}</b><span className="small mute">{svcLabel(s, sel.serviceId)} · أمين: {sel.adminIds.map((x) => OM.nameOf(s, x)).join('، ') || '—'}</span>
        <div className="row wrap" style={{ gap: 8 }}><button className="btn sec sm" onClick={() => ui.sheet({ title: 'تعديل ' + sel.name, body: <FamilyForm fid={sel.id} done={() => ui.closeSheet()} /> })}><Pencil size={15} /> تعديل</button>
          <button className="btn sec sm" onClick={() => nav.go('z-assign', 'family:' + sel.id)}><UserCog size={15} /> تغيير الأمين</button>
          <button className="btn sec sm" onClick={() => nav.go('z-classes', 'new:fam:' + sel.id)}><Plus size={15} /> فصل</button>
          <button className="btn sec sm" onClick={() => nav.go('z-features', 'family:' + sel.id)}><ToggleRight size={15} /> المميزات</button>
          <button className="btn sec sm" onClick={() => reason(sel.archived ? 'استرجاع ' + sel.name : 'أرشفة ' + sel.name, sel.archived ? 'الأسرة هترجع.' : 'لازم المخدومين يتنقلوا الأول. السجلات محفوظة.', sel.archived ? 'رجّع' : 'أرشف', (r) => st.setFamilyStatus15(sel.id, !sel.archived, r), !sel.archived)}><Archive size={15} /> {sel.archived ? 'استرجاع' : 'أرشفة'}</button></div></div>}
      <Select id="zf-filter" label="الخدمة" value={svc} onChange={setSvc} options={serviceOpts(s)} empty="كل الخدمات" />
      {list.length ? <div className="list">{list.map((f) => <Row key={f.id} icon={<IconTile><Layers size={18} /></IconTile>} title={f.name} sub={`${svcLabel(s, f.serviceId)} · ${OM.churchName(s, R.churchOfFamily(s, f.id))} · أمين: ${f.adminIds.map((x) => OM.nameOf(s, x)).join('، ') || '—'}`} end={f.archived ? <Badge>مؤرشفة</Badge> : undefined} onClick={() => nav.go('z-families', f.id)} />)}</div> : <Empty icon={<Layers size={26} />} title="مفيش أسر" text="الخدمات اللي من غير أسر فصولها بتظهر في «الفصول»" />}
    </div></>)
}
function ClassForm({ cid, serviceId, familyId, done }: { cid?: string; serviceId?: string; familyId?: string; done: (id?: string) => void }) {
  const st = useStore(); const { s } = st; const c0 = s.classes.find((x) => x.id === cid); const f0 = s.org.families.find((f) => f.id === (c0?.familyId ?? familyId))
  const [v, setV] = useState({ serviceId: f0?.serviceId ?? serviceId ?? '', familyId: f0 && !f0.implicitSvc ? f0.id : '', name: c0?.name ?? '', gender: c0?.gender ?? 'm' as 'm' | 'f', stage: c0?.stage ?? '', year: c0?.year ?? '', place: c0?.place ?? '', meeting: c0?.meeting ?? '', reason: '' })
  const sv = OM.serviceById(s, v.serviceId)
  return <div className="stack">
    {!c0 && <Select id="zk-svc" label="الخدمة" value={v.serviceId} onChange={(x) => setV({ ...v, serviceId: x, familyId: '' })} options={serviceOpts(s)} empty="اختار" />}
    {!c0 && sv?.structure === 'families' && <Select id="zk-fam" label="الأسرة" value={v.familyId} onChange={(x) => setV({ ...v, familyId: x })} options={familyOpts(s, v.serviceId)} empty="اختار" />}
    <Field label="اسم الفصل" id="zk-name"><input id="zk-name" className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
    <div className="row" style={{ gap: 8 }}><Field label="المرحلة الدراسية" id="zk-stage"><input id="zk-stage" className="input" value={v.stage} onChange={(e) => setV({ ...v, stage: e.target.value })} /></Field><Field label="السنة" id="zk-year"><input id="zk-year" className="input" value={v.year} placeholder="2026/2027" onChange={(e) => setV({ ...v, year: e.target.value })} /></Field></div>
    <Seg label="النوع" value={v.gender} onChange={(x) => setV({ ...v, gender: x })} items={[{ id: 'm', label: 'ولاد' }, { id: 'f', label: 'بنات' }]} />
    <div className="row" style={{ gap: 8 }}><Field label="مكان الاجتماع" id="zk-place"><input id="zk-place" className="input" value={v.place} onChange={(e) => setV({ ...v, place: e.target.value })} /></Field><Field label="الموعد" id="zk-meet"><input id="zk-meet" className="input" value={v.meeting} onChange={(e) => setV({ ...v, meeting: e.target.value })} /></Field></div>
    {c0 && <Field label="سبب التعديل" id="zk-reason"><input id="zk-reason" className="input" value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} /></Field>}
    <Act className="btn pri block" run={() => st.saveClass15({ id: cid, familyId: c0?.familyId ?? (v.familyId || undefined), serviceId: v.serviceId || undefined, name: v.name, gender: v.gender, stage: v.stage, year: v.year, place: v.place, meeting: v.meeting, reason: v.reason })} then={(r) => done(r.data as string)}><Save size={16} /> احفظ</Act></div>
}
function Classes({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav(); const ui = useUI(); const [svc, setSvc] = useState(''); const [q, setQ] = useState('')
  const openNew = (sid?: string, fid?: string) => ui.sheet({ title: 'فصل جديد', body: <ClassForm serviceId={sid} familyId={fid} done={(id) => { ui.closeSheet(); if (id) nav.go('z-class', id) }} /> })
  useState(() => { if (param === 'new') setTimeout(() => openNew(), 50); else if (param?.startsWith('new:fam:')) setTimeout(() => openNew(undefined, param.slice(8)), 50); else if (param?.startsWith('new:')) setTimeout(() => openNew(param.slice(4)), 50) })
  const list = s.classes.filter((c) => !c.implicit && (!svc || s.org.families.find((f) => f.id === c.familyId)?.serviceId === svc) && (!q || c.name.includes(q)))
  return (<><TopBar title="الفصول" back end={<button className="btn pri sm" onClick={() => openNew()}><Plus size={16} /> فصل</button>} />
    <div className="scroll-area stack">
      <Select id="zk-filter" label="الخدمة" value={svc} onChange={setSvc} options={serviceOpts(s)} empty="كل الخدمات" />
      <div className="search"><Search size={18} /><input className="input" aria-label="بحث في الفصول" placeholder="اسم الفصل" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.length ? <div className="list">{list.slice(0, 80).map((c) => <Row key={c.id} icon={<IconTile><School size={18} /></IconTile>} title={c.name} sub={`${placeOfClass(s, c.id)} · أمين: ${OM.nameOf(s, c.adminId)} · ${s.members.filter((m) => m.classId === c.id && m.active).length} مخدوم`} end={c.archived ? <Badge>مؤرشف</Badge> : undefined} onClick={() => nav.go('z-class', c.id)} />)}</div> : <Empty icon={<School size={26} />} title="مفيش فصول" />}
    </div></>)
}
function ClassDetail({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const nav = useNav(); const ui = useUI(); const reason = useReason(); const toast = useToast()
  const c = s.classes.find((x) => x.id === param)
  const [add, setAdd] = useState({ name: '', gender: (c?.gender ?? 'm') as 'm' | 'f', phone: '' })
  if (!c) return <><TopBar title="الفصل" back /><div className="scroll-area"><Empty title="الفصل مش موجود" /></div></>
  const servants = s.staff.filter((x) => x.role === 'servant' && R.staffClasses(s, x.id).includes(c.id))
  const members = s.members.filter((m) => m.classId === c.id && m.active)
  const moveMember = (mid: string) => { let to = ''; let why = ''; ui.sheet({ title: 'نقل مخدوم', body: <div className="stack"><Select id="zk-move-to" label="الفصل الجديد (نفس الكنيسة)" value="" onChange={(x) => { to = x }} options={s.classes.filter((k) => !k.archived && !k.implicit && k.id !== c.id && R.churchOfClass(s, k.id) === R.churchOfClass(s, c.id)).map((k) => ({ id: k.id, label: `${k.name} — ${placeOfClass(s, k.id)}` }))} empty="اختار" /><Field label="السبب" id="zk-move-why"><input id="zk-move-why" className="input" onChange={(e) => { why = e.target.value }} /></Field><button className="btn pri block" onClick={() => { const r = st.transferMember15(mid, to, why); toast(r); if (r.ok) ui.closeSheet() }}>انقل</button><p className="tiny mute">الرصيد والحضور والمسابقات بيتنقلوا معاه زي ما هم.</p></div> }) }
  return (<><TopBar title={c.name} sub={placeOfClass(s, c.id)} back end={<button className="icon-btn" aria-label="تعديل الفصل" onClick={() => ui.sheet({ title: 'تعديل ' + c.name, body: <ClassForm cid={c.id} done={() => ui.closeSheet()} /> })}><Pencil size={18} /></button>} />
    <div className="scroll-area stack">
      <div className="card stack" style={{ gap: 4 }}><span className="small">{[c.stage, c.year, c.gender === 'f' ? 'بنات' : 'ولاد'].filter(Boolean).join(' · ')}</span><span className="small mute">{[c.place, c.meeting].filter(Boolean).join(' · ') || 'من غير مكان أو موعد'}</span></div>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn sec sm" onClick={() => nav.go('z-assign', 'class:' + c.id)}><UserCog size={15} /> أمين الفصل</button>
        <button className="btn sec sm" onClick={() => nav.go('z-assign', 'servant:' + c.id)}><UserPlus size={15} /> تعيين خادم</button>
        <button className="btn sec sm" onClick={() => nav.go('z-features', 'class:' + c.id)}><ToggleRight size={15} /> المميزات</button>
        <button className="btn sec sm" onClick={() => nav.go('a-promote')} disabled title="الترحيل الدراسي من شاشة أمين الخدمة">الترحيل الدراسي</button>
        <button className="btn sec sm" onClick={() => reason(c.archived ? 'استرجاع ' + c.name : 'أرشفة ' + c.name, c.archived ? 'الفصل هيرجع.' : 'انقل المخدومين الأول. تعيينات الخدام بتنتهي والسجل محفوظ.', c.archived ? 'رجّع' : 'أرشف', (r) => st.setClassStatus15(c.id, !c.archived, r), !c.archived)}><Archive size={15} /> {c.archived ? 'استرجاع' : 'أرشفة'}</button>
      </div>
      <Section title="أمين الفصل">{c.adminId ? <Row icon={<Avatar name={OM.nameOf(s, c.adminId)} hue={50} size={36} />} title={OM.nameOf(s, c.adminId)} sub="أمين الفصل" /> : <p className="small mute">من غير أمين فصل.</p>}</Section>
      <Section title={`الخدام (${servants.length})`}><div className="list">{servants.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name} sub={(x.assignments ?? []).filter((a) => a.classId === c.id && (!a.to || a.to >= today())).map((a) => (a.kind === 'primary' ? 'أساسي' : a.kind === 'additional' ? 'إضافي' : 'مؤقت لحد ' + a.to)).join('، ')} end={<button className="btn sec sm" onClick={() => nav.go('z-assign', 'transfer:' + x.id)}>نقل</button>} />)}{!servants.length && <Row title="مفيش خدام" sub="عيّن خادم" onClick={() => nav.go('z-assign', 'servant:' + c.id)} />}</div></Section>
      <Section title={`المخدومين (${members.length})`}>
        <div className="list">{members.slice(0, 40).map((m) => <Row key={m.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={34} />} title={m.name} sub={m.username} end={<button className="btn sec sm" onClick={() => moveMember(m.id)}>نقل</button>} />)}</div>
        <div className="card stack" style={{ gap: 6, marginTop: 8 }}><b className="small">إضافة مخدوم (بيانات أساسية بس)</b>
          <input className="input" aria-label="اسم المخدوم الجديد" placeholder="الاسم الأول واسم الأب" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
          <div className="row" style={{ gap: 6 }}><select className="input" aria-label="نوع المخدوم" value={add.gender} onChange={(e) => setAdd({ ...add, gender: e.target.value as 'm' | 'f' })}><option value="m">ولد</option><option value="f">بنت</option></select><input className="input ltr" aria-label="موبايل ولي الأمر" placeholder="01xxxxxxxxx" value={add.phone} onChange={(e) => setAdd({ ...add, phone: e.target.value })} /></div>
          <Act className="btn sec block" run={() => st.addMemberToClass(c.id, { name: add.name, gender: add.gender, guardianPhone: add.phone || undefined })} then={() => setAdd({ name: '', gender: c.gender, phone: '' })}><UserPlus size={16} /> ضيف المخدوم</Act></div>
      </Section>
    </div></>)
}

/* ======================= People hub, admin accounts, assignments ======================= */
function People() {
  const { s } = useStore(); const nav = useNav(); const [q, setQ] = useState('')
  const admins = s.staff.filter((x) => x.role !== 'servant' && (!q || (x.name + x.username).includes(q)))
  return (<><TopBar title="المستخدمون والصلاحيات" end={<button className="btn pri sm" onClick={() => nav.go('z-admin-new')}><UserPlus size={16} /> مسؤول</button>} />
    <div className="scroll-area stack">
      <div className="list">
        <Row icon={<IconTile><UserPlus size={18} /></IconTile>} title="إنشاء حساب مسؤول" sub="حساب جديد أو تعيين مستخدم موجود" onClick={() => nav.go('z-admin-new')} />
        <Row icon={<IconTile><ArrowLeftRight size={18} /></IconTile>} title="التكليفات والنقل" sub="الأمناء والخدام والمؤقت والبديل" onClick={() => nav.go('z-assign')} />
        <Row icon={<IconTile><Users size={18} /></IconTile>} title="إدارة الحسابات" sub="الحالة والإيقاف والروابط" onClick={() => nav.go('k-accounts')} />
        <Row icon={<IconTile><KeyRound size={18} /></IconTile>} title="الأدوار والصلاحيات" sub="صلاحيات الأفراد والأدوار المخصصة والقوالب" onClick={() => nav.go('k-perms')} />
        <Row icon={<IconTile><Layers size={18} /></IconTile>} title="قوالب الصلاحيات والمسؤوليات" sub="المسؤوليات المخصصة" onClick={() => nav.go('k-roles')} />
        <Row icon={<IconTile><Mail size={18} /></IconTile>} title="الدعوات والتفعيل" sub="روابط التفعيل والواتساب بموافقة متسجلة" onClick={() => nav.go('k-invites')} />
      </div>
      <Section title="المسؤولون"><div className="search"><Search size={18} /><input className="input" aria-label="بحث في المسؤولين" placeholder="الاسم أو اسم المستخدم" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="list" style={{ marginTop: 8 }}>{admins.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name} sub={`${x.role === 'super' ? 'مدير النظام' : x.general ? 'أمين عام — ' + OM.churchName(s, R.churchOfStaff(s, x.id)) : ROLE_LABEL[x.role]} · ${accessSummary(s, x.id).scope}`} end={x.suspended || !x.active ? <Badge tone="warn">موقوف</Badge> : undefined} />)}</div></Section>
    </div></>)
}
function TargetPicker({ kind, t, setT, churchFixed }: { kind: AdminKind; t: Target; setT: (t: Target) => void; churchFixed?: string }) {
  const { s } = useStore(); const needs = ADMIN_KINDS.find((k) => k.id === kind)!.needs
  const ch = churchFixed ?? t.churchId ?? ''; const sv = OM.serviceById(s, t.serviceId)
  return <div className="stack">
    {!churchFixed && <Select id="zt-church" label="الكنيسة" value={ch} onChange={(x) => setT({ churchId: x })} options={churchOpts(s)} empty="اختار" />}
    {needs !== 'church' && <Select id="zt-svc" label="الخدمة" value={t.serviceId ?? ''} onChange={(x) => setT({ ...t, churchId: ch, serviceId: x, familyId: undefined, classId: undefined })} options={serviceOpts(s, ch)} empty="اختار" />}
    {(needs === 'family' || needs === 'class') && sv?.structure === 'families' && <Select id="zt-fam" label="الأسرة" value={t.familyId ?? ''} onChange={(x) => setT({ ...t, familyId: x, classId: undefined })} options={familyOpts(s, t.serviceId)} empty={needs === 'family' ? 'اختار' : 'كل الأسر'} />}
    {needs === 'family' && sv?.structure === 'direct' && kind === 'family' && <Warn tone="info">الخدمة دي من غير أسر — اختار «أمين الخدمة» بدل أمين أسرة.</Warn>}
    {needs === 'class' && <Select id="zt-class" label="الفصل" value={t.classId ?? ''} onChange={(x) => setT({ ...t, classId: x })} options={classOpts(s, t.serviceId, t.familyId)} empty="اختار" />}
    {kind === 'custom' && <Select id="zt-role" label="الدور المخصص" value={t.roleId ?? ''} onChange={(x) => setT({ ...t, roleId: x })} options={(s.config.customRoles ?? []).filter((r) => r.active).map((r) => ({ id: r.id, label: r.label }))} empty="اختار" />}
  </div>
}
function AdminNew() {
  const st = useStore(); const { s } = st; const nav = useNav()
  const [mode, setMode] = useState<'new' | 'existing'>('new')
  const [v, setV] = useState({ name: '', phone: '', email: '', username: '', since: today(), until: '', reason: '' })
  const [kind, setKind] = useState<AdminKind>('service'); const [t, setT] = useState<Target>({ churchId: OM.churchesOf(s)[0]?.id })
  const [staffId, setStaffId] = useState('')
  useCritical('admin-new', mode === 'new' && (v.name || v.username) ? 'عندك حساب مسؤول مش محفوظ' : null)
  return (<><TopBar title="إنشاء حساب مسؤول" back />
    <div className="scroll-area stack">
      <Seg label="طريقة الإضافة" value={mode} onChange={setMode} items={[{ id: 'new', label: 'حساب جديد' }, { id: 'existing', label: 'تعيين مستخدم موجود' }]} />
      <Warn tone="info">إنشاء الحساب منفصل عن التكليف: لو الشخص عنده حساب، عيّنه بدل ما تعمل حساب مكرر.</Warn>
      {mode === 'new' ? <>
        <Field label="الاسم بالكامل" id="za-name"><input id="za-name" className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <div className="row" style={{ gap: 8 }}><Field label="الموبايل" id="za-phone"><input id="za-phone" className="input ltr" value={v.phone} placeholder="01xxxxxxxxx" onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field><Field label="البريد (اختياري)" id="za-email"><input id="za-email" className="input ltr" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field></div>
        <Field label="اسم المستخدم" id="za-user" hint="حروف إنجليزي وأرقام. كلمة السر بتتعمل بالتفعيل ومش بتظهر هنا"><input id="za-user" className="input ltr" value={v.username} onChange={(e) => setV({ ...v, username: e.target.value.toLowerCase() })} /></Field>
      </> : <Select id="za-staff" label="المستخدم" value={staffId} onChange={setStaffId} options={staffOpts(s, () => true)} empty="اختار" />}
      <Select id="za-kind" label="الدور / المسؤولية" value={kind} onChange={(x) => { setKind(x as AdminKind); setT({ churchId: t.churchId }) }} options={ADMIN_KINDS.map((k) => ({ id: k.id, label: k.label }))} />
      <TargetPicker kind={kind} t={t} setT={setT} />
      {kind === 'comp' && <Warn tone="info">الحساب الجديد بيبقى «خادم التقييم والمسابقات» على مستوى كنيسته، بمسؤوليات: {COMP_RESP.map((r) => RESP_LABEL[r]).join('، ')}.</Warn>}
      <div className="row" style={{ gap: 8 }}><Field label="بداية التكليف" id="za-since"><input id="za-since" type="date" className="input" value={v.since} onChange={(e) => setV({ ...v, since: e.target.value })} /></Field><Field label="نهاية التكليف (اختياري)" id="za-until"><input id="za-until" type="date" className="input" value={v.until} onChange={(e) => setV({ ...v, until: e.target.value })} /></Field></div>
      <Field label="السبب" id="za-reason"><input id="za-reason" className="input" value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} placeholder="تأسيس الخدمة" /></Field>
      {mode === 'existing' && staffId && <PreviewBox staffId={staffId} kind={kind} t={t} o={{ since: v.since, until: v.until, reason: v.reason || 'معاينة' }} />}
      {mode === 'new' ? <Act className="btn pri block" busy="بنعمل الحساب" run={() => st.createAdminAccount({ ...v, until: v.until || undefined, kind, target: t })} then={() => { setV({ name: '', phone: '', email: '', username: '', since: today(), until: '', reason: '' }); nav.go('z-people') }}><UserPlus size={16} /> اعمل الحساب وكلّفه</Act>
        : <Act className="btn pri block" disabled={!staffId} run={() => st.assignResponsibility(staffId, kind, t, { since: v.since, until: v.until || undefined, reason: v.reason })} then={() => nav.go('z-people')}><UserCog size={16} /> عيّن المسؤولية</Act>}
    </div></>)
}
function PreviewBox({ staffId, kind, t, o }: { staffId: string; kind: AdminKind; t: Target; o: { since?: string; until?: string; reason: string } }) {
  const { s } = useStore(); const p = useMemo(() => previewAssign(s, staffId, kind, t, { ...o, reason: o.reason || 'معاينة' }), [s, staffId, kind, JSON.stringify(t), JSON.stringify(o)])
  return <div className="card stack" style={{ gap: 6 }} aria-label="معاينة الصلاحيات قبل وبعد">
    <b className="small"><Eye size={15} /> معاينة الصلاحيات قبل وبعد</b>
    {p.err ? <Warn tone="err">{p.err}</Warn> : <>
      <div className="z-ba"><div><span className="tiny mute">قبل</span><b className="small" style={{ display: 'block' }}>{p.before.scope}</b><span className="tiny">{p.before.perms} صلاحية</span></div><div><span className="tiny mute">بعد</span><b className="small" style={{ display: 'block' }}>{p.after.scope}</b><span className="tiny">{p.after.perms} صلاحية</span></div></div>
      {p.gained.length > 0 && <span className="tiny okc">+ {p.gained.slice(0, 8).join('، ')}{p.gained.length > 8 ? ` و${p.gained.length - 8} كمان` : ''}</span>}
      {p.lost.length > 0 && <span className="tiny errc">− {p.lost.slice(0, 8).join('، ')}</span>}
      {!p.gained.length && !p.lost.length && <span className="tiny mute">نفس الصلاحيات — النطاق بس اللي بيتغير</span>}</>}
  </div>
}
function Assign({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const toast = useToast()
  const [pk, pv] = (param ?? '').split(':') as [string, string?]
  const initialKind: AdminKind = (['general', 'service', 'deputy', 'family', 'class', 'servant', 'comp', 'attendance', 'finance', 'custom'] as string[]).includes(pk) ? pk as AdminKind : 'servant'
  const [tab, setTab] = useState<'assign' | 'transfer' | 'temp' | 'end' | 'sub' | 'multi' | 'history'>(pk === 'transfer' ? 'transfer' : 'assign')
  const [kind, setKind] = useState<AdminKind>(initialKind)
  const pre: Target = pk === 'general' ? { churchId: pv } : pk === 'service' || pk === 'deputy' ? { serviceId: pv, churchId: OM.serviceById(s, pv)?.churchId } : pk === 'family' ? { familyId: pv, serviceId: s.org.families.find((f) => f.id === pv)?.serviceId, churchId: pv ? R.churchOfFamily(s, pv) : undefined } : pk === 'class' || pk === 'servant' ? { classId: pv, serviceId: s.org.families.find((f) => f.id === R.familyOfClass(s, pv))?.serviceId, churchId: pv ? R.churchOfClass(s, pv) : undefined } : { churchId: OM.churchesOf(s)[0]?.id }
  const [t, setT] = useState<Target>(pre); const [staffId, setStaffId] = useState(pk === 'transfer' ? pv ?? '' : ''); const [o, setO] = useState({ since: today(), until: '', reason: '', mode: 'additional' as 'primary' | 'additional' | 'temporary' })
  const [to, setTo] = useState(''); const [tmode, setTmode] = useState<'move' | 'add' | 'temporary'>('move'); const [subId, setSubId] = useState('')
  const kindRole = ADMIN_KINDS.find((k) => k.id === kind)!.role
  const people = staffOpts(s, (x) => kind === 'comp' || kind === 'attendance' || kind === 'custom' ? x.role !== 'admin' || !x.general : x.role === kindRole && (kind !== 'service' && kind !== 'family' && kind !== 'deputy' || !x.general))
  const servantsAll = staffOpts(s, (x) => x.role === 'servant')
  const u = s.staff.find((x) => x.id === staffId)
  const ends = u ? [
    ...(u.general ? [{ k: 'general' as const, id: undefined, t: 'أمين عام الخدمة' }] : []),
    ...OM.servicesOf(s).filter((sv) => OM.serviceAdmins(s, sv).includes(u.id)).map((sv) => ({ k: 'service' as const, id: sv.id, t: 'أمين ' + sv.name })),
    ...OM.servicesOf(s).filter((sv) => sv.deputyId === u.id).map((sv) => ({ k: 'deputy' as const, id: sv.id, t: 'نائب أمين ' + sv.name })),
    ...s.org.families.filter((f) => !f.implicitSvc && f.adminIds.includes(u.id)).map((f) => ({ k: 'family' as const, id: f.id, t: 'أمين ' + f.name })),
    ...s.classes.filter((c) => c.adminId === u.id).map((c) => ({ k: 'class' as const, id: c.id, t: 'أمين فصل ' + c.name })),
    ...R.activeAssignments(s, u.id).map((a) => ({ k: 'assignment' as const, id: a.id, t: `${a.kind === 'primary' ? 'خادم أساسي' : a.kind === 'additional' ? 'خادم إضافي' : 'مؤقت لحد ' + a.to} — ${s.classes.find((c) => c.id === a.classId)?.name}` })),
    ...((u.resp ?? []).some((r) => COMP_RESP.includes(r)) ? [{ k: 'comp' as const, id: undefined, t: 'مسؤول المسابقات' }] : []),
    ...(u.finance ? [{ k: 'finance' as const, id: undefined, t: 'مسؤول مالي' }] : []),
  ] : []
  const multi = s.staff.filter((x) => x.role === 'servant' && R.activeAssignments(s, x.id).length > 1)
  const hist = s.orgHistory.filter((h) => h.personKind === 'staff').slice(0, 30)
  return (<><TopBar title="التكليفات والنقل" back />
    <div className="scroll-area stack">
      <Chips label="نوع العملية" value={tab} onChange={setTab} items={[{ id: 'assign', label: 'تعيين' }, { id: 'transfer', label: 'نقل خادم' }, { id: 'temp', label: 'تكليف مؤقت' }, { id: 'sub', label: 'بديل' }, { id: 'end', label: 'إنهاء تكليف' }, { id: 'multi', label: 'تكليفات متعددة' }, { id: 'history', label: 'السجل' }]} />
      {tab === 'assign' && <>
        <Select id="zg-kind" label="المسؤولية" value={kind} onChange={(x) => { setKind(x as AdminKind); setStaffId('') }} options={ADMIN_KINDS.map((k) => ({ id: k.id, label: k.label }))} />
        <TargetPicker kind={kind} t={t} setT={setT} />
        <Select id="zg-staff" label="الشخص" value={staffId} onChange={setStaffId} options={people} empty="اختار" people />
        {kind === 'servant' && <Seg label="نوع تعيين الخادم" value={o.mode} onChange={(x) => setO({ ...o, mode: x })} items={[{ id: 'primary', label: 'أساسي' }, { id: 'additional', label: 'إضافي' }, { id: 'temporary', label: 'مؤقت' }]} />}
        <div className="row" style={{ gap: 8 }}><Field label="من" id="zg-since"><input id="zg-since" type="date" className="input" value={o.since} onChange={(e) => setO({ ...o, since: e.target.value })} /></Field><Field label="لحد (اختياري)" id="zg-until"><input id="zg-until" type="date" className="input" value={o.until} onChange={(e) => setO({ ...o, until: e.target.value })} /></Field></div>
        <Field label="السبب" id="zg-reason"><input id="zg-reason" className="input" value={o.reason} onChange={(e) => setO({ ...o, reason: e.target.value })} /></Field>
        {staffId && <PreviewBox staffId={staffId} kind={kind} t={t} o={{ ...o, until: o.until || undefined }} />}
        <Act className="btn pri block" disabled={!staffId} run={() => st.assignResponsibility(staffId, kind, t, { ...o, until: o.until || undefined })}><UserCog size={16} /> سجّل التكليف</Act>
      </>}
      {(tab === 'transfer' || tab === 'temp') && <>
        <Select id="zg-tstaff" label="الخادم" value={staffId} onChange={setStaffId} options={servantsAll} empty="اختار" />
        {u && <p className="small mute">حاليًا: {R.staffClasses(s, u.id).map((c) => s.classes.find((k) => k.id === c)?.name).join('، ') || 'من غير فصل'}</p>}
        <Select id="zg-to" label="الفصل الجديد (نفس الكنيسة — أي خدمة أو أسرة)" value={to} onChange={setTo} options={s.classes.filter((k) => !k.archived && !k.implicit && (!u || R.churchOfClass(s, k.id) === R.churchOfStaff(s, u.id))).map((k) => ({ id: k.id, label: `${k.name} — ${placeOfClass(s, k.id)}` }))} empty="اختار" />
        {tab === 'transfer' && <Seg label="نوع النقل" value={tmode === 'temporary' ? 'move' : tmode} onChange={(x) => setTmode(x)} items={[{ id: 'move', label: 'نقل كامل' }, { id: 'add', label: 'فصل إضافي' }]} />}
        {tab === 'temp' && <Field label="لحد" id="zg-tuntil"><input id="zg-tuntil" type="date" className="input" value={o.until} onChange={(e) => setO({ ...o, until: e.target.value })} /></Field>}
        <Field label="السبب" id="zg-treason"><input id="zg-treason" className="input" value={o.reason} onChange={(e) => setO({ ...o, reason: e.target.value })} /></Field>
        {u && to && <PreviewBox staffId={u.id} kind="servant" t={{ classId: to }} o={{ reason: o.reason || 'معاينة', until: tab === 'temp' ? o.until : undefined }} />}
        <Warn tone="info">الحضور والمعاملات والمسابقات القديمة ما بتتمسحش ولا بتتغير بسبب النقل.</Warn>
        <Act className="btn pri block" disabled={!staffId || !to} run={() => st.transferServant(staffId, to, tab === 'temp' ? 'temporary' : tmode === 'temporary' ? 'move' : tmode, o.reason, tab === 'temp' ? o.until : undefined)}><ArrowLeftRight size={16} /> نفّذ</Act>
      </>}
      {tab === 'sub' && <>
        <Select id="zg-absent" label="الخادم الغايب" value={staffId} onChange={setStaffId} options={servantsAll} empty="اختار" />
        <Select id="zg-sub" label="البديل" value={subId} onChange={setSubId} options={servantsAll.filter((x) => x.id !== staffId)} empty="اختار" />
        <Field label="لحد" id="zg-suntil"><input id="zg-suntil" type="date" className="input" value={o.until} onChange={(e) => setO({ ...o, until: e.target.value })} /></Field>
        <Field label="السبب" id="zg-sreason"><input id="zg-sreason" className="input" value={o.reason} onChange={(e) => setO({ ...o, reason: e.target.value })} /></Field>
        <Act className="btn pri block" disabled={!staffId || !subId} run={() => st.assignSubstitute(staffId, subId, o.until, o.reason)}><UserCog size={16} /> عيّن البديل</Act>
      </>}
      {tab === 'end' && <>
        <Select id="zg-estaff" label="الشخص" value={staffId} onChange={setStaffId} options={staffOpts(s, () => true)} empty="اختار" />
        <Field label="السبب" id="zg-ereason"><input id="zg-ereason" className="input" value={o.reason} onChange={(e) => setO({ ...o, reason: e.target.value })} /></Field>
        {u && (ends.length ? <div className="list">{ends.map((e, i) => <Row key={i} title={e.t} end={<Act className="btn sec sm" disabled={o.reason.trim().length < 3} run={() => st.endResponsibility(u.id, { kind: e.k, id: e.id }, o.reason)}>إنهاء</Act>} />)}</div> : <p className="small mute">مالوش تكليفات نشطة.</p>)}
      </>}
      {tab === 'multi' && <div className="list">{multi.length ? multi.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name} sub={R.activeAssignments(s, x.id).map((a) => `${s.classes.find((c) => c.id === a.classId)?.name} (${a.kind === 'primary' ? 'أساسي' : a.kind === 'additional' ? 'إضافي' : 'مؤقت'})`).join(' · ')} />) : <Row title="مفيش خدام بأكتر من تكليف" />}</div>}
      {tab === 'history' && <div className="list">{hist.map((h) => <Row key={h.id} icon={<History size={18} />} title={`${OM.nameOf(s, h.personId)} — ${({ create: 'حساب جديد', transfer: 'نقل', assign: 'تكليف', temporary: 'تكليف مؤقت', end: 'إنهاء تكليف', admin: 'تعيين أمين', promotion: 'ترحيل', archive: 'أرشفة', restore: 'استرجاع', graduate: 'تخرج' } as Record<string, string>)[h.kind] ?? h.kind}`} sub={`${R.fmtDate(h.effective)} · ${h.reason}${h.toClass ? ' · ' + (s.classes.find((c) => c.id === h.toClass)?.name ?? '') : ''}`} />)}</div>}
      {void toast}
    </div></>)
}

/* ======================= Features & competition governance ======================= */
function Features({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const reason = useReason()
  const [lv0, id0] = (param ?? '').split(':') as ['church' | 'service' | 'family' | 'class' | '', string?]
  const [level, setLevel] = useState<'church' | 'service' | 'family' | 'class'>(lv0 || 'church')
  const [id, setId] = useState(id0 ?? (lv0 ? '' : OM.churchesOf(s)[0]?.id ?? ''))
  const opts = level === 'church' ? churchOpts(s, true) : level === 'service' ? serviceOpts(s) : level === 'family' ? familyOpts(s).map((f) => ({ ...f, label: f.label + ' — ' + famLabel(s, f.id) })) : classOpts(s).map((c) => ({ ...c, label: c.label + ' — ' + placeOfClass(s, c.id) }))
  const ent = level === 'church' ? OM.churchById(s, id) : level === 'service' ? OM.serviceById(s, id) : level === 'family' ? s.org.families.find((f) => f.id === id) : s.classes.find((c) => c.id === id)
  const ctx = level === 'church' ? { churchId: id } : level === 'service' ? { serviceId: id } : level === 'family' ? { familyId: id } : { classId: id }
  const groups = [...new Set(OM.FEATURES.map((f) => f.group))]
  return (<><TopBar title="إدارة المميزات" back />
    <div className="scroll-area stack">
      <Seg label="المستوى" value={level} onChange={(x) => { setLevel(x); setId('') }} items={[{ id: 'church', label: 'كنيسة' }, { id: 'service', label: 'خدمة' }, { id: 'family', label: 'أسرة' }, { id: 'class', label: 'فصل' }]} />
      <Select id="zf-ent" label="النطاق" value={id} onChange={setId} options={opts} empty="اختار" />
      <Warn tone="info">كل ميزة بتتورث: كنيسة ← خدمة ← أسرة ← فصل. الإيقاف بيخفي الميزة ويمنعها من غير ما يمسح بياناتها، والتشغيل تاني بيرجّع نفس البيانات والإعدادات.</Warn>
      {ent ? groups.map((g) => <Section key={g} title={g}><div className="list">{OM.FEATURES.filter((f) => f.group === g).map((f) => {
        const src = OM.featureSrc(s, f.key, ctx); const own = (ent.features ?? {})[f.key]
        const from = src.level === 'default' ? 'افتراضي' : src.level === 'needs' ? `محتاجة «${src.name}»` : src.explicit && own !== undefined ? 'مضبوطة هنا' : `موروثة من ${src.name}`
        const setV = (v: boolean | null) => reason(`${f.label} — ${ent.name}`, v === null ? 'هترجع تتورث من المستوى الأعلى.' : v ? 'الميزة هتشتغل في النطاق ده.' : 'الميزة هتتقفل في النطاق ده. بياناتها محفوظة.', v === null ? 'رجّع للوراثة' : v ? 'شغّل' : 'اقفل', (r) => st.setFeature(level, id, f.key, v, r), v === false)
        return <div key={f.key} className="li" aria-label={`${f.label}: ${src.on ? 'شغالة' : 'متوقفة'}`}><div className="grow"><div className="t">{f.label}</div><div className="s">{src.on ? 'شغالة' : 'متوقفة'} · {from}</div></div>
          <div className="row" style={{ gap: 4 }}><button className="chip" aria-pressed={own === true} onClick={() => setV(true)}>تشغيل</button><button className="chip" aria-pressed={own === false} onClick={() => setV(false)}>إيقاف</button><button className="chip" aria-pressed={own === undefined} onClick={() => setV(null)} disabled={own === undefined}>وراثة</button></div></div>
      })}</div></Section>) : <Empty icon={<ToggleRight size={26} />} title="اختار نطاق" />}
    </div></>)
}
function CompGov({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const nav = useNav(); const reason = useReason()
  const [svc, setSvc] = useState(param ?? serviceOpts(s)[0]?.id ?? '')
  const sv = OM.serviceById(s, svc)
  const fams = sv ? OM.familiesOfService(s, sv.id).map((f) => f.id) : []
  const officials = s.staff.filter((x) => x.active && (x.resp ?? []).some((r) => COMP_RESP.includes(r)) && (x.role === 'score' ? R.churchOfStaff(s, x.id) === sv?.churchId : R.scopeOf(s, x.id).families.some((f) => fams.includes(f))))
  const comps = s.competitions?.filter((c) => !c.familyIds?.length || c.familyIds.some((f: string) => fams.includes(f))).length ?? 0
  const lives = s.live.filter((l) => !l.familyIds?.length || l.familyIds.some((f) => fams.includes(f))).length
  return (<><TopBar title="حوكمة المسابقات" back />
    <div className="scroll-area stack">
      <Select id="zc-svc" label="الخدمة" value={svc} onChange={setSvc} options={serviceOpts(s)} empty="اختار" />
      {sv ? <>
        <Section title="تشغيل المسابقات للخدمة"><div className="list">{OM.COMP_FEATURES.map((k) => { const src = OM.featureSrc(s, k, { serviceId: sv.id }); return <Row key={k} title={OM.FEATURE_LABEL[k]} sub={`${src.on ? 'شغالة' : 'متوقفة'} · ${src.level === 'default' ? 'افتراضي' : src.level === 'needs' ? 'محتاجة ' + src.name : src.level === 'service' ? 'مضبوطة للخدمة' : 'موروثة من ' + src.name}`} end={<Switch label={OM.FEATURE_LABEL[k] + ' لـ' + sv.name} on={src.on} onChange={(on) => reason(`${OM.FEATURE_LABEL[k]} — ${sv.name}`, on ? 'هتشتغل للخدمة دي.' : 'هتتقفل للخدمة دي. المسابقات والأسئلة والنتايج القديمة محفوظة.', on ? 'شغّل' : 'اقفل', (r) => st.setFeature('service', sv.id, k, on, r), !on)} />} /> })}</div></Section>
        <Section title="مسؤولو المسابقات" action={<button className="link" onClick={() => nav.go('z-assign', 'comp:' + sv.id)}>تعيين مسؤول</button>}>{officials.length ? <div className="list">{officials.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name} sub={(x.resp ?? []).filter((r) => COMP_RESP.includes(r)).map((r) => RESP_LABEL[r]).join('، ')} />)}</div> : <p className="small mute">مفيش مسؤول مسابقات للخدمة دي.</p>}</Section>
        <Section title="صلاحيات الإعداد والمراجعة والنشر والاستضافة"><div className="list">
          {COMP_RESP.map((r) => <Row key={r} icon={<Trophy size={18} />} title={RESP_LABEL[r]} sub="بتتمنح كمسؤولية لشخص في نطاق الخدمة — ومينفعش حد يمنحها لنفسه" />)}
          <Row icon={<KeyRound size={18} />} title="تعديل صلاحيات مسابقات لفرد" sub="سماح أو منع فردي بنطاق وتاريخ انتهاء" onClick={() => nav.go('k-perms')} />
        </div></Section>
        <Section title="سياسات المكافآت والإعدادات"><div className="list">
          <Row icon={<Settings2 size={18} />} title="قيم مكافآت المسابقات" sub={`المسابقة اليومية ${s.config.values.competition} توكن · TOKEN Live ${s.config.values.live_comp} توكن`} onClick={() => nav.go('a-rules')} />
          <Row icon={<ShieldCheck size={18} />} title="الخصوصية" sub="مفيش ترتيب عام دائم للمخدومين — نتايج المسابقة المحددة بس حسب قواعد الخصوصية" />
        </div></Section>
        <Section title="سجل وتقارير"><div className="list"><Row title={`${comps} مسابقة يومية · ${lives} مسابقة مباشرة في نطاق الخدمة`} sub="البيانات القديمة بتفضل محفوظة حتى لو الميزة اتقفلت" /><Row icon={<History size={18} />} title="سجل عمليات المسابقات" onClick={() => nav.go('z-audit', 'مسابق')} /></div></Section>
        <Warn tone="info">المسابقة المباشرة في النموذج متزامنة على نفس الجهاز بس — مفيش مزامنة حقيقية بين الأجهزة في المرحلة دي.</Warn>
      </> : <Empty icon={<Trophy size={26} />} title="اختار خدمة" />}
    </div></>)
}

/* ======================= Audit, security, more ======================= */
function AuditList({ items }: { items: State['audit'] }) {
  const { s } = useStore()
  if (!items.length) return <p className="small mute">مفيش عمليات.</p>
  return <div className="list">{items.map((a) => <div key={a.id} className="li" style={{ alignItems: 'flex-start' }}><History size={16} className="mute" style={{ marginTop: 4 }} /><div className="grow" style={{ minWidth: 0 }}>
    <div className="t">{a.action} — {a.detail}</div>
    <div className="s">{OM.nameOf(s, a.by)} · {R.fmtDate(a.at.slice(0, 10))} {a.at.slice(11, 16)}{a.scope ? ' · ' + a.scope : ''}</div>
    {(a.before || a.after) && <div className="tiny" style={{ marginTop: 2 }}>{a.before && <span className="errc">قبل: {a.before}</span>}{a.before && a.after ? ' ← ' : ''}{a.after && <span className="okc">بعد: {a.after}</span>}</div>}
    {a.reason && <div className="tiny mute">السبب: {a.reason}</div>}</div></div>)}</div>
}
function Audit({ param }: { param?: string }) {
  const { s } = useStore(); const [q, setQ] = useState(param ?? ''); const [who, setWho] = useState(''); const [kind, setKind] = useState<'all' | 'org' | 'assign' | 'feature' | 'account'>('all')
  const actors = [...new Set(s.audit.map((a) => a.by))]
  const list = s.audit.filter((a) => (!q || (a.action + a.detail + (a.scope ?? '') + (a.reason ?? '')).includes(q)) && (!who || a.by === who) && (kind === 'all' || (kind === 'org' ? /كنيسة|خدمة|أسرة|فصل/.test(a.action) : kind === 'assign' ? /تكليف|نقل|بديل|أمين/.test(a.action) : kind === 'feature' ? a.action.startsWith('ميزة') : /حساب|وصول|مدير نظام/.test(a.action))))
  return (<><TopBar title="سجل العمليات" sub={`${list.length} عملية`} back />
    <div className="scroll-area stack">
      <div className="search"><Search size={18} /><input className="input" aria-label="بحث في السجل" placeholder="العملية أو الكيان أو السبب" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Chips label="نوع العملية" value={kind} onChange={setKind} items={[{ id: 'all', label: 'الكل' }, { id: 'org', label: 'الهيكل' }, { id: 'assign', label: 'التكليفات' }, { id: 'feature', label: 'المميزات' }, { id: 'account', label: 'الحسابات والأمان' }]} />
      <Select id="zl-who" label="المنفّذ" value={who} onChange={setWho} options={actors.map((a) => ({ id: a, label: OM.nameOf(s, a) }))} empty="الكل" />
      <AuditList items={list.slice(0, 120)} />
    </div></>)
}
function Security() {
  const st = useStore(); const { s } = st; const reason = useReason()
  const supers = s.staff.filter((x) => x.role === 'super')
  const [v, setV] = useState({ name: '', username: '', phone: '', reason: '' })
  return (<><TopBar title="الأمان" back />
    <div className="scroll-area stack">
      <Section title={`حسابات مدير النظام (${supers.length})`}><div className="list">{supers.map((x) => <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name + (x.id === s.userId ? ' (أنت)' : '')} sub={`${x.username}${x.sensitive && x.sensitive.until >= today() ? ' · وصول مؤقت لبيانات حساسة لحد ' + x.sensitive.until : ''}`}
        end={<div className="row" style={{ gap: 4 }}>
          {x.id !== s.userId && !x.suspended && (x.sensitive && x.sensitive.until >= today() ? <button className="btn sec sm" onClick={() => reason('قفل الوصول — ' + x.name, 'الوصول للبيانات الحساسة هيتقفل فورًا.', 'اقفل', (r) => st.revokeSensitive(x.id, r))}><Lock size={14} /> قفل</button> : <button className="btn sec sm" onClick={() => reason('وصول مؤقت — ' + x.name, 'قراءة بيانات رعوية وشخصية ومالية لحد آخر النهارده بس، ومتسجل. مدير النظام ما يقدرش يفتحها لنفسه.', 'افتح الوصول', (r) => st.grantSensitive(x.id, r), true)}><Unlock size={14} /> وصول مؤقت</button>)}
          <button className="btn sec sm" onClick={() => reason((x.suspended ? 'تفعيل ' : 'إيقاف ') + x.name, x.suspended ? 'الحساب هيرجع يدخل.' : 'آخر حساب مدير نظام نشط مينفعش يتوقف.', x.suspended ? 'فعّل' : 'أوقف', (r) => st.setSuperActive(x.id, !!x.suspended, r), !x.suspended)}>{x.suspended ? 'تفعيل' : 'إيقاف'}</button></div>} />)}</div></Section>
      <Section title="إضافة مدير نظام"><div className="card stack" style={{ gap: 6 }}>
        <input className="input" aria-label="اسم مدير النظام الجديد" placeholder="الاسم بالكامل" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <input className="input ltr" aria-label="اسم مستخدم مدير النظام الجديد" placeholder="username" value={v.username} onChange={(e) => setV({ ...v, username: e.target.value.toLowerCase() })} />
        <input className="input ltr" aria-label="موبايل مدير النظام الجديد" placeholder="01xxxxxxxxx" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        <input className="input" aria-label="سبب إضافة مدير النظام" placeholder="السبب" value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
        <Act className="btn pri block" run={() => st.addSuperAdmin({ ...v, phone: v.phone || undefined })} then={() => setV({ name: '', username: '', phone: '', reason: '' })}><UserPlus size={16} /> أضف</Act></div></Section>
      <Section title="قواعد الأمان"><div className="list">
        <Row icon={<ShieldCheck size={18} />} title="مدير النظام بيأسس الهيكل والحسابات بس" sub="البيانات الرعوية والشخصية والمالية مقفولة عليه إلا بوصول مؤقت بموافقة مدير نظام تاني" />
        <Row icon={<ShieldCheck size={18} />} title="آخر مدير نظام نشط ما بيتوقفش" />
        <Row icon={<ShieldCheck size={18} />} title="محدش بيكلّف نفسه أو يرفع صلاحياته" />
        <Row icon={<ShieldCheck size={18} />} title="كل كنيسة بياناتها معزولة" sub="أمين عام الكنيسة ما يشوفش ولا يعدّل كنيسة تانية" />
        <Row icon={<ShieldCheck size={18} />} title="مفيش حذف نهائي لكيان ليه معاملات أو سجلات" sub="إيقاف وأرشفة بس" />
      </div></Section>
    </div></>)
}
function More() {
  const nav = useNav(); const { s } = useStore()
  const groups: [string, [string, ReactNode, string, string][]][] = [
    ['الهيكل الإداري', [['الكنائس', <ChurchIc size={18} />, 'z-churches', ''], ['الخدمات', <Building2 size={18} />, 'z-services', ''], ['الأسر', <Layers size={18} />, 'z-families', ''], ['الفصول', <School size={18} />, 'z-classes', ''], ['التكليفات والنقل', <ArrowLeftRight size={18} />, 'z-assign', '']]],
    ['إدارة المميزات', [['إعدادات الخدمات', <ToggleRight size={18} />, 'z-features', 'service:'], ['الحضور', <ToggleRight size={18} />, 'z-features', ''], ['TOKEN', <Settings2 size={18} />, 'a-rules', ''], ['المسابقات', <Trophy size={18} />, 'z-comp', ''], ['المحتوى الروحي', <ToggleRight size={18} />, 'z-features', ''], ['الإشعارات', <ToggleRight size={18} />, 'z-features', '']]],
    ['إدارة النظام', [['البيانات والاستيراد', <Database size={18} />, 'k-data', ''], ['التقارير والتصدير', <FileBarChart size={18} />, 'k-export', ''], ['سجل العمليات', <History size={18} />, 'z-audit', ''], ['الإعدادات العامة', <Settings2 size={18} />, 'k-settings', ''], ['إدارة الإصدارات', <Rocket size={18} />, 'k-versions', ''], ['الأمان', <ShieldCheck size={18} />, 'z-security', '']]],
  ]
  return (<><TopBar title="إدارة النظام" />
    <div className="scroll-area stack">
      <div className="card row" style={{ gap: 12 }}><Avatar name="مدير النظام" hue={330} size={48} /><div><b>{OM.nameOf(s, s.userId)}</b><div className="small mute">مدير النظام — تأسيس الهيكل والحسابات</div></div></div>
      {groups.map(([g, items]) => <Section key={g} title={g}><div className="list">{items.map(([t, ic, r, p]) => <Row key={t} icon={<IconTile>{ic}</IconTile>} title={t} onClick={() => nav.go(r, p || undefined)} />)}</div></Section>)}
      <Section title="عام"><div className="list"><Row title="الإشعارات" onClick={() => nav.go('x-notices')} /><Row title="الأصوات والتنبيهات" onClick={() => nav.go('x-sound')} /><Row title="الإشعارات والأجهزة" onClick={() => nav.go('x-devices')} /><Row title="تغيير كلمة السر" onClick={() => nav.go('x-password')} /><Row title="مركز السيناريوهات" onClick={() => nav.go('x-demo')} /></div></Section>
    </div></>)
}

export const SuperScreens: Record<string, (p: { param?: string }) => ReactNode> = {
  'z-home': () => <Dashboard />, 'z-org': () => <OrgHub />, 'z-churches': ({ param }) => <Churches key={param} param={param} />, 'z-church': ({ param }) => <ChurchDetail key={param} param={param} />,
  'z-services': ({ param }) => <Services key={param} param={param} />, 'z-service': ({ param }) => <ServiceDetail key={param} param={param} />, 'z-wizard': ({ param }) => <Wizard key={param} param={param} />,
  'z-families': ({ param }) => <Families key={param} param={param} />, 'z-classes': ({ param }) => <Classes key={param} param={param} />, 'z-class': ({ param }) => <ClassDetail key={param} param={param} />,
  'z-people': () => <People />, 'z-admin-new': () => <AdminNew />, 'z-assign': ({ param }) => <Assign key={param} param={param} />,
  'z-features': ({ param }) => <Features key={param} param={param} />, 'z-comp': ({ param }) => <CompGov key={param} param={param} />,
  'z-audit': ({ param }) => <Audit key={param} param={param} />, 'z-security': () => <Security />, 'z-more': () => <More />,
}
void Network; void Building2

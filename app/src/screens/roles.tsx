/* «الأدوار والصلاحيات» (§168–169): people, roles, bulk changes, simulator, history and system invariants.
   Every decision shown here is computed by the same resolver the app uses for real actions (engine/authz.ts). */
import { useMemo, useState } from 'react'
import { Lock, Users, Shield, Copy, Layers, FlaskConical, History, ListChecks, Plus, GitCompare, Trash2, KeyRound } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Field, Avatar } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import { authorize, effectiveFor, explain, scopeLabel, ovKey, PROTECTED_INVARIANTS, type Ctx } from '../engine/authz'
import { previewOverride } from '../engine/eff'
import { PERM_GROUPS, PERM_LABEL, ROLE_LABEL, isProtected, isHighRisk, PRESETS, type Perm } from '../engine/perm'
import { overrideBlock } from '../store-pa'
import { compareRoles, permsOfRole, impactOf, assignBlock, type Scope } from '../store-roles'
import type { State, Staff } from '../types'

const today = () => R.localISO(new Date()).slice(0, 10)
const sName = (s: State, id?: string) => s.staff.find((x) => x.id === id)?.name ?? (id === 'system' ? 'النظام' : id ?? '—')
const visibleStaff = (s: State) => { const sc = R.scopeOf(s, s.userId); return s.staff.filter((x) => x.active && x.id !== s.userId && x.role !== 'super' && ((sc.general && R.generalOver(s, s.userId, x.id)) || (R.staffInScope(s, s.userId, x.id) && x.role !== 'admin'))) }
const BUILTIN = ['servant', 'score', 'admin'] as const
const roleName = (s: State, id: string) => (BUILTIN as readonly string[]).includes(id) ? 'قالب: ' + ROLE_LABEL[id as 'servant'] : s.config.customRoles?.find((r) => r.id === id)?.label ?? id

/** family / class picker limited to the viewer's scope */
/** a family admin with one family starts in that family (they may not act church-wide); General Admin starts church-wide */
function defScope(s: State): Scope { const sc = R.scopeOf(s, s.userId); return !sc.general && !sc.all && sc.families.length === 1 ? { familyId: sc.families[0] } : {} }
function ScopePicker({ value, onChange, allowAll = true, id = 'sp' }: { value: Scope; onChange: (v: Scope) => void; allowAll?: boolean; id?: string }) {
  const { s } = useStore(); const sc = R.scopeOf(s, s.userId)
  const fams = s.org.families.filter((f) => !f.archived && (sc.all || sc.families.includes(f.id)))
  const classes = s.classes.filter((c) => !c.archived && !c.implicit && (!value.familyId || c.familyId === value.familyId) && (sc.all || sc.classes.includes(c.id)))
  return <div className="row" style={{ gap: 6 }}>
    <select className="input" aria-label="الأسرة" id={id + '-f'} value={value.familyId ?? ''} onChange={(e) => onChange({ familyId: e.target.value || undefined })}>{(allowAll || sc.general) && <option value="">{sc.general ? 'كل الكنيسة' : 'كل نطاقي'}</option>}{fams.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
    <select className="input" aria-label="الفصل" id={id + '-c'} value={value.classId ?? ''} onChange={(e) => onChange({ familyId: value.familyId, classId: e.target.value || undefined })} disabled={!value.familyId}><option value="">كل الأسرة</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
  </div>
}

function RolesCenter({ param }: { param?: string }) {
  const [tab, setTab] = useState<'people' | 'roles' | 'bulk' | 'sim' | 'log' | 'rules'>('people')
  if (param?.startsWith('role:')) return <RoleDetail id={param.slice(5)} />
  if (param) return <Person id={param} />
  return <>
    <TopBar title="الأدوار والصلاحيات" back sub="موروثة / سماح / منع — لكل أسرة وفصل" />
    <div className="scroll-area">
      <Chips label="القسم" value={tab} onChange={setTab} items={[{ id: 'people', label: 'الأفراد' }, { id: 'roles', label: 'الأدوار' }, { id: 'bulk', label: 'بالجملة' }, { id: 'sim', label: 'المحاكي' }, { id: 'log', label: 'السجل' }, { id: 'rules', label: 'القواعد الثابتة' }]} />
      <div style={{ marginTop: 10 }}>{tab === 'people' ? <People /> : tab === 'roles' ? <Roles /> : tab === 'bulk' ? <Bulk /> : tab === 'sim' ? <Simulator /> : tab === 'log' ? <PermLog /> : <Invariants />}</div>
    </div>
  </>
}
function People() {
  const { s } = useStore(); const nav = useNav(); const [q, setQ] = useState('')
  const list = visibleStaff(s).filter((x) => !q || x.name.includes(q) || x.username.includes(q))
  return <>
    <Warn tone="info">كل حساب بياخد صلاحيات دوره وأدواره المخصصة ومسؤولياته. تقدر تسمح أو تمنع لشخص واحد في أسرة أو فصل معيّن، بمدة وسبب. المنع دايمًا أقوى، والسماح المربوط بأسرة ما بيتطبقش على الباقي.</Warn>
    <Field label="بحث" id="rp-q"><input id="rp-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم أو اسم مستخدم" /></Field>
    <div className="list" style={{ marginTop: 8 }}>{list.map((x) => { const ov = (x.overrides ?? []).filter((o) => !o.until || o.until >= today()); const ra = (x.roleAssignments ?? []).length
      return <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={x.name} sub={`${ROLE_LABEL[x.role]}${x.general ? ' (عام)' : ''} — ${x.username}`} end={ov.length || ra ? <Badge tone="gold">{ov.length + ra} تخصيص</Badge> : <span className="tiny mute">موروثة</span>} onClick={() => nav.go('k-perms', x.id)} /> })}</div>
    {!list.length && <Empty icon={<Users size={26} />} title="مفيش نتايج" />}
  </>
}
function Person({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const u = s.staff.find((x) => x.id === id)
  const [sc, setSc] = useState<Scope>(() => defScope(s)); const [only, setOnly] = useState<'all' | 'on' | 'custom'>('all')
  const [pq, setPq] = useState('')
  // D60 (approved): simple by default for family admins, advanced for the General Admin; each user's choice is remembered
  const mode = s.prefs.permModes?.[s.userId] ?? (R.scopeOf(s, s.userId).general ? 'advanced' : 'simple')
  if (!u) return <><TopBar title="صلاحيات" back /><div className="scroll-area"><Empty title="الحساب مش موجود" /></div></>
  const ctx: Ctx | undefined = sc.familyId || sc.classId ? sc : undefined
  const eff = effectiveFor(s, id, ctx); const map = new Map(eff.map((e) => [e.perm, e]))
  const allOv = u.overrides ?? []
  const expired = allOv.filter((o) => o.until && o.until < today())
  const liveOv = allOv.filter((o) => !o.until || o.until >= today())
  return <>
    <TopBar title={u.name} back sub={`${ROLE_LABEL[u.role]} — الصلاحيات الفعلية`} />
    <div className="scroll-area">
      <Seg label="طريقة العرض" value={mode} onChange={(v) => st.setPrefs({ permMode: v as 'simple' | 'advanced', permModes: { ...(s.prefs.permModes ?? {}), [s.userId]: v as 'simple' | 'advanced' } })} items={[{ id: 'simple', label: 'بسيط' }, { id: 'advanced', label: 'متقدم' }]} />
      {mode === 'simple' ? <SimpleMode u={u} liveOv={liveOv} /> : <>
      <Warn tone="info">ترتيب القرار: منع فردي ← سماح فردي ← دور مخصص ← مسؤولية ← الدور. الصلاحية الأساسية للدور (قفل) ما بتتمنعش.</Warn>
      <b className="tiny">اعرض الصلاحيات في</b>
      <ScopePicker value={sc} onChange={setSc} id="pp" />
      <Seg label="عرض" value={only} onChange={setOnly} items={[{ id: 'all', label: 'الكل' }, { id: 'on', label: 'المسموح' }, { id: 'custom', label: 'المخصص' }]} />
      <Field label="دوّر على صلاحية" id="pp-q"><input id="pp-q" className="input" value={pq} onChange={(e) => setPq(e.target.value)} placeholder="مثلًا: الحضور، المكافآت، التصدير" /></Field>
      {PERM_GROUPS.map((g) => { const ps = g.perms.map((p) => map.get(p as Perm)!).filter((e) => e && (only === 'all' || (only === 'on' ? e.on : e.overrides.length > 0)) && (!pq.trim() || e.label.includes(pq.trim()) || g.title.includes(pq.trim()))); if (!ps.length) return null
        return <Section key={g.title} title={g.title}><div className="card" style={{ padding: '4px 12px' }}>{ps.map((e) => { const ov = e.overrides.find((o) => ovKey(o) === ovKey({ perm: e.perm, ...sc }))
          return <button key={e.perm} className="perm-row" aria-label={`صلاحية ${e.label}`} onClick={() => ui.sheet({ title: e.label, body: <OverrideForm staffId={id} perm={e.perm} sc={sc} /> })}>
            <span className="stack grow" style={{ gap: 2 }}><span className="small">{e.protected && <Lock size={12} className="mute" />} {e.label}{isHighRisk(e.perm) && <Badge tone="warn">حساسة</Badge>}</span><span className="tiny mute">{e.d.reason}{e.d.by?.until ? ' لحد ' + e.d.by.until : ''}</span></span>
            <Badge tone={ov ? (ov.mode === 'allow' ? 'gold' : 'err') : e.on ? 'ok' : 'mute'}>{ov ? (ov.mode === 'allow' ? 'سماح' : 'منع') : e.on ? 'مسموح' : 'ممنوع'}</Badge>
          </button> })}</div></Section> })}
      <Section title={`التخصيصات (${liveOv.length})`}>{liveOv.length ? <OverrideList u={u} /> : <p className="tiny mute">كل الصلاحيات موروثة.</p>}</Section>
      <Section title="الأدوار المخصصة">{(u.roleAssignments ?? []).length ? <div className="card stack" style={{ gap: 6 }}>{u.roleAssignments!.map((a, i) => <div key={i} className="row between"><span className="small">{roleName(s, a.roleId)} — {scopeLabel(s, a)}{a.until ? ' لحد ' + a.until : ''}</span><AsyncButton className="btn sm sec" busy="…" onRun={() => st.unassignRole(id, a.roleId, { familyId: a.familyId, classId: a.classId }, 'شيل من شاشة الصلاحيات')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>شيل</AsyncButton></div>)}</div> : <p className="tiny mute">مفيش أدوار مخصصة.</p>}
        <button className="btn sm sec" style={{ marginTop: 6 }} onClick={() => ui.sheet({ title: 'تعيين دور', body: <AssignForm targets={[id]} /> })}><Plus size={14} /> عيّن دور</button></Section>
      <div className="row wrap" style={{ gap: 6, marginTop: 8 }}><button className="btn sm sec" onClick={() => ui.sheet({ title: 'نسخ الصلاحيات لحسابات تانية', body: <CopyForm fromId={id} /> })}><Copy size={14} /> انسخ صلاحياته لحساب تاني</button></div>
      <Compare id={id} sc={sc} />
      </>}
      {expired.length > 0 && <Section title="تخصيصات انتهت"><div className="card stack" style={{ gap: 4 }}>{expired.map((o) => <span key={ovKey(o)} className="tiny mute">{PERM_LABEL[o.perm as Perm]} ({scopeLabel(s, o)}): {o.mode === 'allow' ? 'سماح' : 'منع'} انتهى {o.until} — رجعت موروثة</span>)}</div></Section>}
      <Section title="سجل التغييرات"><div className="card stack" style={{ gap: 4 }}>{s.audit.filter((a) => /صلاحي|دور|نسخ|موروث/.test(a.action) && a.detail.includes(u.name)).slice(0, 10).map((a) => <span key={a.id} className="tiny">{a.at.slice(0, 16).replace('T', ' ')} — {sName(s, a.by)}: {a.action} — {a.detail}</span>)}{!s.audit.some((a) => /صلاحي|دور/.test(a.action) && a.detail.includes(u.name)) && <span className="tiny mute">مفيش تغييرات لسه</span>}</div></Section>
    </div>
  </>
}
function OverrideList({ u }: { u: Staff }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const [sel, setSel] = useState<string[]>([])
  const live = (u.overrides ?? []).filter((o) => !o.until || o.until >= today())
  return <div className="card stack" style={{ gap: 6 }}>
    {live.map((o) => { const k = ovKey(o); return <label key={k} className="row small" style={{ gap: 8 }}><input type="checkbox" aria-label={'تحديد ' + PERM_LABEL[o.perm as Perm] + ' ' + scopeLabel(s, o)} checked={sel.includes(k)} onChange={() => setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k])} /><span className="grow">{PERM_LABEL[o.perm as Perm]} — {scopeLabel(s, o)}</span><Badge tone={o.mode === 'allow' ? 'gold' : 'err'}>{o.mode === 'allow' ? 'سماح' : 'منع'}{o.until ? ' لحد ' + o.until : ''}</Badge></label> })}
    <div className="row" style={{ gap: 6 }}>
      <AsyncButton className="btn sm sec" disabled={!sel.length} busy="بنرجّع" onRun={() => st.removeOverrides(u.id, sel, 'رجوع للموروث')} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setSel([]) }}><Trash2 size={13} /> شيل المحدد</AsyncButton>
      <AsyncButton className="btn sm sec" busy="بنرجّع" onRun={() => st.removeOverrides(u.id, live.map(ovKey), 'رجوع كامل للموروث')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>رجّع الكل موروث</AsyncButton>
    </div>
  </div>
}
function OverrideForm({ staffId, perm, sc: sc0 }: { staffId: string; perm: Perm; sc: Scope }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const u = s.staff.find((x) => x.id === staffId)!
  const [sc, setSc] = useState<Scope>(sc0)
  const cur = (u.overrides ?? []).find((o) => ovKey(o) === ovKey({ perm, ...sc }))
  const [mode, setMode] = useState<'inherit' | 'allow' | 'deny'>(cur?.mode ?? 'inherit')
  const [until, setUntil] = useState(cur?.until ?? ''); const [why, setWhy] = useState('')
  const pv = previewOverride(s, staffId, perm, mode, today(), until || undefined, sc.familyId, sc.classId)
  const block = overrideBlock(s, s.userId, staffId, perm, mode, sc.familyId, sc.classId)
  return <div className="stack">
    <b className="tiny">النطاق</b><ScopePicker value={sc} onChange={(v) => { setSc(v); const o = (u.overrides ?? []).find((x) => ovKey(x) === ovKey({ perm, ...v })); setMode(o?.mode ?? 'inherit'); setUntil(o?.until ?? '') }} id="of" />
    <div className="stack" style={{ gap: 2 }}>{pv.before.d.sources.length ? pv.before.d.sources.map((x, i) => <span key={i} className="tiny">• {x.label}{x.until ? ' لحد ' + x.until : ''}</span>) : <span className="tiny mute">مش جاية من الدور ولا من أي مسؤولية</span>}</div>
    <Seg label="الحالة" value={mode} onChange={setMode} items={[{ id: 'inherit', label: 'موروثة' }, { id: 'allow', label: 'سماح' }, { id: 'deny', label: 'منع' }]} />
    {mode !== 'inherit' && <Field label="لحد تاريخ (اختياري — مؤقتة)" id="ov-u"><input id="ov-u" type="date" className="input" value={until} min={today()} onChange={(x) => setUntil(x.target.value)} /></Field>}
    <div className="card row between" style={{ background: 'var(--surf2)' }}><span className="small">قبل: <b>{pv.before.on ? 'مسموح' : 'ممنوع'}</b></span><span className="small">بعد: <b style={{ color: pv.changes ? 'var(--gold)' : undefined }}>{pv.after.on ? 'مسموح' : 'ممنوع'}</b></span></div>
    <span className="tiny mute">في: {scopeLabel(s, sc)} — باقي النطاقات ما بتتغيرش.</span>
    <Impact sc={sc} />
    {mode === 'allow' && isHighRisk(perm) && <Warn>صلاحية حساسة (فلوس أو حسابات أو بيانات شخصية أو صلاحيات). اتأكد إن الشخص محتاجها فعلًا، ويُفضّل تخليها مؤقتة.</Warn>}
    {block ? <Warn tone="err">{block}</Warn> : isProtected(perm) && <Warn>صلاحية محمية — التغيير بيتعلّم في سجل التدقيق.</Warn>}
    <Field label="السبب" id="ov-w"><input id="ov-w" className="input" value={why} onChange={(x) => setWhy(x.target.value)} placeholder="مثلًا: تغطية أثناء سفر أمين الفصل" /></Field>
    <AsyncButton className="btn pri block" disabled={!!block || why.trim().length < 3} busy="بنحفظ" onRun={() => st.setOverride(staffId, perm, mode, { until: until || undefined, familyId: sc.familyId, classId: sc.classId, reason: why })} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ الصلاحية</AsyncButton>
  </div>
}

/** simple mode (§225): responsibility presets for non-technical administrators — same overrides as the advanced mode */
function presetState(s: State, u: Staff, presetId: string) {
  const p = PRESETS.find((x) => x.id === presetId)!
  const live = (u.overrides ?? []).filter((o) => o.mode === 'allow' && (!o.until || o.until >= today()))
  const scopes = new Map<string, { familyId?: string; classId?: string; until?: string; n: number }>()
  for (const o of live) if (p.perms.includes(o.perm as Perm)) { const k = (o.familyId ?? '') + '|' + (o.classId ?? ''); const e = scopes.get(k) ?? { familyId: o.familyId, classId: o.classId, until: o.until, n: 0 }; e.n++; scopes.set(k, e) }
  return [...scopes.values()].filter((e) => e.n === p.perms.length)
}
function SimpleMode({ u, liveOv }: { u: Staff; liveOv: NonNullable<Staff['overrides']> }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  return <>
    <Warn tone="info">اختار المسؤولية اللي عايز تديها، والنطاق (أسرة أو فصل) والمدة. كل مسؤولية بتتحول لصلاحيات فردية تقدر تشوفها وتعدّلها في «متقدم» — الطريقتين على نفس البيانات.</Warn>
    <div className="list">{PRESETS.map((p) => { const on = presetState(s, u, p.id)
      return <Row key={p.id} icon={<Layers size={16} />} aria-label={'مسؤولية ' + p.label} title={<span className="small">{p.label}{on.length > 0 && <> <Badge tone="ok">مفعّلة في {on.map((e) => scopeLabel(s, e) + (e.until ? ' لحد ' + e.until : '')).join('، ')}</Badge></>}</span>} sub={`${p.desc} — ${p.perms.length} صلاحية${p.days ? ` · ${p.days} يوم` : ''}${p.perms.some(isHighRisk) ? ' · فيها عملية حساسة' : ''}`} onClick={() => ui.sheet({ title: p.label, body: <PresetForm staffId={u.id} presetId={p.id} /> })} />
    })}</div>
    <Section title={`الصلاحيات الفردية الحالية (${liveOv.length})`}>{liveOv.length ? <OverrideList u={u} /> : <p className="tiny mute">كل الصلاحيات موروثة من الدور.</p>}</Section>
  </>
}
function Compare({ id, sc }: { id: string; sc: Scope }) {
  const { s } = useStore(); const [other, setOther] = useState('')
  const ctx = sc.familyId || sc.classId ? sc : undefined
  const a = new Map(effectiveFor(s, id, ctx).map((e) => [e.perm, e.on])); const b = other ? new Map(effectiveFor(s, other, ctx).map((e) => [e.perm, e.on])) : null
  const diff = b ? [...a.keys()].filter((k) => a.get(k) !== b.get(k)) : []
  return <Section title="قارن مع حساب تاني">
    <label className="field"><span className="label">الحساب</span><select id="pp-cmp" className="input" value={other} onChange={(e) => setOther(e.target.value)}><option value="">—</option>{s.staff.filter((x) => x.id !== id && x.active !== false).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    {b && <div className="card stack" style={{ gap: 4 }} aria-label="نتيجة المقارنة">{diff.length ? diff.map((k) => <span key={k} className="tiny row between"><span>{PERM_LABEL[k]}</span><b>{a.get(k) ? 'عنده هو بس' : 'عند التاني بس'}</b></span>) : <span className="tiny mute">نفس الصلاحيات الفعلية في النطاق ده.</span>}</div>}
  </Section>
}
function Impact({ sc }: { sc: Scope }) {
  const { s } = useStore()
  const cls = s.classes.filter((c) => !c.archived && (sc.classId ? c.id === sc.classId : sc.familyId ? c.familyId === sc.familyId : true))
  const n = s.members.filter((m) => m.active !== false && cls.some((c) => c.id === m.classId)).length
  return <span className="tiny">التأثير: {cls.length} فصل — {n} مخدوم{!sc.familyId && !sc.classId ? ' (الكنيسة كلها)' : ''}</span>
}
function PresetForm({ staffId, presetId }: { staffId: string; presetId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const p = PRESETS.find((x) => x.id === presetId)!
  const [sc, setSc] = useState<Scope>(() => defScope(s)); const [why, setWhy] = useState('')
  const [until, setUntil] = useState(() => p.days ? R.localISO(new Date(Date.now() + p.days * 86400000)).slice(0, 10) : '')
  const ctx = sc.familyId || sc.classId ? sc : undefined
  const eff = new Map(effectiveFor(s, staffId, ctx).map((e) => [e.perm, e]))
  const blocks = p.perms.map((perm) => [perm, overrideBlock(s, s.userId, staffId, perm, 'allow', sc.familyId, sc.classId)] as const).filter((x) => x[1])
  return <div className="stack">
    <span className="small">{p.desc}</span>
    <b className="tiny">النطاق</b><ScopePicker value={sc} onChange={setSc} allowAll={false} id="pr" />
    <span className="tiny">المدة: {until ? 'لحد ' + until : 'مفتوحة لحد ما تتشال'}</span>
    <b className="tiny">الصلاحيات الفعلية بعد التطبيق</b>
    <div className="card stack" style={{ gap: 4, background: 'var(--surf2)' }} aria-label="معاينة الصلاحيات">{p.perms.map((perm) => { const on = eff.get(perm)?.on; return <span key={perm} className="tiny row between"><span>{PERM_LABEL[perm]}{isHighRisk(perm) ? ' — حساسة' : ''}</span><b>{on ? 'مسموحة بالفعل (' + (eff.get(perm)?.d.by?.label ?? 'من الدور') + ')' : 'هتتسمح'}</b></span> })}</div>
    <Impact sc={sc} />
    <span className="tiny">الشخص اللي هيتأثر: <b>{s.staff.find((x) => x.id === staffId)?.name}</b></span>
    {p.perms.some(isHighRisk) ? <Warn>عمليات حساسة: {p.perms.filter(isHighRisk).map((x) => PERM_LABEL[x]).join('، ')} — يُفضّل تكون مؤقتة.</Warn> : <span className="tiny mute">مفيهاش عمليات حساسة.</span>}
    {blocks.length > 0 && <Warn tone="err">{PERM_LABEL[blocks[0][0]]}: {blocks[0][1]}</Warn>}
    <Field label="لحد تاريخ (اختياري — مؤقتة)" id="pr-u"><input id="pr-u" type="date" className="input" value={until} min={today()} onChange={(x) => setUntil(x.target.value)} /></Field>
    <Field label="السبب" id="pr-w"><input id="pr-w" className="input" value={why} onChange={(x) => setWhy(x.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={!!blocks.length || why.trim().length < 3 || (!sc.familyId && !sc.classId)} busy="بنطبّق" onRun={() => st.applyPreset(staffId, p.id, { until: until || undefined, familyId: sc.familyId, classId: sc.classId, reason: why })} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>طبّق القالب</AsyncButton>
  </div>
}

/* ----- roles ----- */
function Roles() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const [a, setA] = useState<string>('servant'); const [b, setB] = useState<string>(s.config.customRoles?.[0]?.id ?? 'admin')
  const all = [...BUILTIN, ...(s.config.customRoles ?? []).map((r) => r.id)]
  const cmp = compareRoles(s, a, b)
  return <>
    <button className="btn pri block" onClick={() => ui.sheet({ title: 'دور مخصص جديد', body: <RoleForm /> })}><Plus size={15} /> دور مخصص جديد</button>
    <Section title="قوالب الأدوار الأساسية"><div className="list">{BUILTIN.map((r) => <Row key={r} icon={<Shield size={17} />} title={ROLE_LABEL[r]} sub={`${permsOfRole(s, r).length} صلاحية — قالب أساسي`} onClick={() => nav.go('k-perms', 'role:' + r)} />)}</div></Section>
    <Section title={`الأدوار المخصصة (${s.config.customRoles?.length ?? 0})`}>{s.config.customRoles?.length ? <div className="list">{s.config.customRoles.map((r) => { const holders = s.staff.filter((x) => x.roleAssignments?.some((y) => y.roleId === r.id)).length
      return <Row key={r.id} icon={<Layers size={17} />} title={r.label} sub={`${r.perms.length} صلاحية — ${holders} حساب — إصدار ${r.version}`} end={<Badge tone={r.active ? 'ok' : 'mute'}>{r.active ? 'مفعّل' : 'موقوف'}</Badge>} onClick={() => nav.go('k-perms', 'role:' + r.id)} /> })}</div> : <Empty icon={<Layers size={24} />} title="مفيش أدوار مخصصة لسه" text="اعمل دور من الصفر أو نسخة من قالب، وعيّنه لحسابات في أسرة أو فصل." />}</Section>
    <Section title="قارن دورين"><div className="card stack">
      <div className="row" style={{ gap: 6 }}><select className="input" aria-label="الدور الأول" value={a} onChange={(e) => setA(e.target.value)}>{all.map((x) => <option key={x} value={x}>{roleName(s, x)}</option>)}</select><GitCompare size={18} className="mute" /><select className="input" aria-label="الدور التاني" value={b} onChange={(e) => setB(e.target.value)}>{all.map((x) => <option key={x} value={x}>{roleName(s, x)}</option>)}</select></div>
      <span className="tiny">مشترك: {cmp.both.length} — في الأول بس: {cmp.onlyA.length} — في التاني بس: {cmp.onlyB.length}</span>
      {cmp.onlyA.length > 0 && <span className="tiny"><b>في الأول بس:</b> {cmp.onlyA.map((p) => PERM_LABEL[p as Perm] ?? p).join('، ')}</span>}
      {cmp.onlyB.length > 0 && <span className="tiny"><b>في التاني بس:</b> {cmp.onlyB.map((p) => PERM_LABEL[p as Perm] ?? p).join('، ')}</span>}
    </div></Section>
  </>
}
function DupForm({ from }: { from: string }) {
  const st = useStore(); const ui = useUI(); const [l, setL] = useState('')
  return <div className="stack"><Field label="اسم الدور الجديد" id="dp-l"><input id="dp-l" className="input" value={l} onChange={(e) => setL(e.target.value)} placeholder="مثلًا: مسؤول حسابات إعدادي" /></Field>
    <span className="tiny mute">الصلاحيات المحمية أو اللي مش عندك بتتشال من النسخة تلقائي.</span>
    <AsyncButton className="btn pri block" disabled={l.trim().length < 3} busy="بننسخ" onRun={() => st.duplicateRole(from, l)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>اعمل النسخة</AsyncButton></div>
}
function RoleForm({ id }: { id?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const old = id ? s.config.customRoles?.find((r) => r.id === id) : undefined
  const [label, setLabel] = useState(old?.label ?? ''); const [desc, setDesc] = useState(old?.desc ?? ''); const [perms, setPerms] = useState<string[]>(old?.perms ?? []); const [note, setNote] = useState('')
  const general = R.scopeOf(s, s.userId).general
  const toggle = (p: string) => setPerms(perms.includes(p) ? perms.filter((x) => x !== p) : [...perms, p])
  return <div className="stack">
    <Field label="اسم الدور" id="rf-l"><input id="rf-l" className="input" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
    <Field label="وصف" id="rf-d"><input id="rf-d" className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
    {PERM_GROUPS.map((g) => <details key={g.title} open={g.perms.some((p) => perms.includes(p))}><summary className="small"><b>{g.title}</b> <span className="tiny mute">({g.perms.filter((p) => perms.includes(p)).length}/{g.perms.length})</span></summary>
      <div className="stack" style={{ gap: 4, padding: '6px 4px' }}>{g.perms.map((p) => { const dis = !general && (isProtected(p) || !st.can(p as Perm)); return <label key={p} className="row tiny" style={{ gap: 6, opacity: dis ? 0.5 : 1 }}><input type="checkbox" aria-label={'في الدور: ' + PERM_LABEL[p as Perm]} disabled={dis} checked={perms.includes(p)} onChange={() => toggle(p)} /> {PERM_LABEL[p as Perm]}{isProtected(p) ? ' 🔒' : ''}</label> })}</div></details>)}
    <Field label="سبب / ملاحظة" id="rf-n"><input id="rf-n" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" busy="بنحفظ" onRun={() => st.saveCustomRole({ id, label, desc, perms }, note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>{old ? 'احفظ الدور' : 'اعمل الدور'}</AsyncButton>
  </div>
}
function RoleDetail({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const builtin = (BUILTIN as readonly string[]).includes(id); const r = s.config.customRoles?.find((x) => x.id === id)
  if (!builtin && !r) return <><TopBar title="دور" back /><div className="scroll-area"><Empty title="الدور مش موجود" /></div></>
  const perms = permsOfRole(s, id)
  const holders = builtin ? s.staff.filter((x) => x.role === id && x.active) : s.staff.filter((x) => x.roleAssignments?.some((y) => y.roleId === id))
  return <><TopBar title={roleName(s, id)} back sub={builtin ? 'قالب أساسي — التعديل من «الصلاحيات حسب الدور»' : `إصدار ${r!.version} — ${r!.active ? 'مفعّل' : 'موقوف'}`} /><div className="scroll-area">
    {r?.desc && <p className="small">{r.desc}</p>}
    <div className="row wrap" style={{ gap: 6 }}>
      <button className="btn sm sec" onClick={() => ui.sheet({ title: 'نسخة', body: <DupForm from={id} /> })}><Copy size={13} /> نسخة</button>
      {r && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'تعديل الدور', body: <RoleForm id={id} /> })}>تعديل</button>}
      {r && <AsyncButton className="btn sm sec" busy="…" onRun={() => st.setRoleActive(id, !r.active)} onDone={(x) => ui.toast(x.msg, x.ok ? 'ok' : 'err')}>{r.active ? 'أوقف' : 'فعّل'}</AsyncButton>}
      {r?.active && <button className="btn sm pri" onClick={() => ui.sheet({ title: 'تعيين الدور', body: <AssignForm roleId={id} /> })}><Users size={13} /> عيّن لحسابات</button>}
    </div>
    <Section title={`الصلاحيات (${perms.length})`}><div className="card stack" style={{ gap: 3 }}>{PERM_GROUPS.map((g) => { const ps = g.perms.filter((p) => perms.includes(p)); return ps.length ? <span key={g.title} className="tiny"><b>{g.title}:</b> {ps.map((p) => PERM_LABEL[p as Perm]).join('، ')}</span> : null })}</div></Section>
    <Section title={`الحسابات (${holders.length})`}><div className="card stack" style={{ gap: 3 }}>{holders.map((h) => <span key={h.id} className="tiny">{h.name}{!builtin ? ' — ' + h.roleAssignments!.filter((y) => y.roleId === id).map((y) => scopeLabel(s, y)).join('، ') : ''}</span>)}{!holders.length && <span className="tiny mute">محدش</span>}</div></Section>
    {r && <Section title="السجل"><div className="card stack" style={{ gap: 3 }}>{r.history.map((h, i) => <span key={i} className="tiny">{h.at.replace('T', ' ').slice(0, 16)} — {sName(s, h.by)}: {h.what}</span>)}</div></Section>}
  </div></>
}
function AssignForm({ targets: t0, roleId: r0 }: { targets?: string[]; roleId?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [targets, setTargets] = useState<string[]>(t0 ?? []); const [roleId, setRoleId] = useState(r0 ?? s.config.customRoles?.find((r) => r.active)?.id ?? '')
  const [sc, setSc] = useState<Scope>(() => defScope(s)); const [until, setUntil] = useState(''); const [why, setWhy] = useState('')
  const role = s.config.customRoles?.find((r) => r.id === roleId)
  const imp = role && targets.length ? impactOf(s, targets, role.perms, 'role', sc) : null
  const blocks = targets.map((t) => assignBlock(s, s.userId, t, roleId, sc)).filter(Boolean)
  return <div className="stack">
    {!r0 && <Field label="الدور" id="as-r"><select id="as-r" className="input" value={roleId} onChange={(e) => setRoleId(e.target.value)}>{(s.config.customRoles ?? []).filter((r) => r.active).map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>}
    {!t0 && <><b className="tiny">الحسابات</b><div className="list" style={{ maxHeight: 180, overflowY: 'auto' }}>{visibleStaff(s).map((x) => <label key={x.id} className="li row" style={{ gap: 8 }}><input type="checkbox" aria-label={'حساب ' + x.name} checked={targets.includes(x.id)} onChange={() => setTargets(targets.includes(x.id) ? targets.filter((y) => y !== x.id) : [...targets, x.id])} /> <span className="small">{x.name}</span></label>)}</div></>}
    <b className="tiny">النطاق</b><ScopePicker value={sc} onChange={setSc} id="as" />
    <Field label="لحد تاريخ (اختياري)" id="as-u"><input id="as-u" type="date" className="input" value={until} min={today()} onChange={(e) => setUntil(e.target.value)} /></Field>
    {imp && <ImpactView imp={imp} />}
    {blocks.length > 0 && <Warn tone="err">{blocks[0]}</Warn>}
    <Field label="السبب" id="as-w"><input id="as-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={!role || !targets.length || blocks.length > 0 || why.trim().length < 3} busy="بنعيّن" onRun={() => st.assignRole(targets, roleId, sc, until || undefined, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>عيّن الدور</AsyncButton>
  </div>
}
function ImpactView({ imp }: { imp: ReturnType<typeof impactOf> }) {
  const grant = imp.rows.reduce((a, r) => a + r.granted.length, 0), rem = imp.rows.reduce((a, r) => a + r.removed.length, 0), conf = imp.rows.reduce((a, r) => a + r.conflicts.length, 0), pend = imp.rows.reduce((a, r) => a + r.pending.length, 0)
  return <div className="card stack" style={{ gap: 4, background: 'var(--surf2)' }} aria-label="أثر التغيير">
    <b className="small">قبل الحفظ</b>
    <span className="tiny">صلاحيات هتتدّى: {grant} — هتتشال: {rem} — حسابات: {imp.rows.length} — النطاق: {imp.where}</span>
    {imp.protectedPerms.length > 0 && <span className="tiny warnc">صلاحيات محمية: {imp.protectedPerms.map((p) => PERM_LABEL[p as Perm] ?? p).join('، ')}</span>}
    {conf > 0 && <span className="tiny errc">تعارض: {conf} صلاحية عليها منع فردي هيفضل أقوى</span>}
    {pend > 0 && <span className="tiny">مسؤوليات مستنية ممكن تتأثر: {pend}</span>}
    {imp.rows.slice(0, 6).map((r) => <span key={r.id} className="tiny mute">{r.name}: +{r.granted.length} / −{r.removed.length}</span>)}
  </div>
}
function CopyForm({ fromId }: { fromId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const src = s.staff.find((x) => x.id === fromId)!; const ovPerms = [...new Set((src.overrides ?? []).map((o) => o.perm))] as Perm[]
  const [perms, setPerms] = useState<Perm[]>(ovPerms); const [targets, setTargets] = useState<string[]>([]); const [why, setWhy] = useState('')
  if (!ovPerms.length) return <Empty title="الحساب ده مالوش تخصيصات فردية تتنسخ" />
  return <div className="stack">
    <b className="tiny">الصلاحيات</b>{ovPerms.map((p) => <label key={p} className="row tiny" style={{ gap: 6 }}><input type="checkbox" checked={perms.includes(p)} onChange={() => setPerms(perms.includes(p) ? perms.filter((x) => x !== p) : [...perms, p])} /> {PERM_LABEL[p]}</label>)}
    <b className="tiny">لـ</b><div className="list" style={{ maxHeight: 180, overflowY: 'auto' }}>{visibleStaff(s).filter((x) => x.id !== fromId).map((x) => <label key={x.id} className="li row" style={{ gap: 8 }}><input type="checkbox" aria-label={'نسخ لـ ' + x.name} checked={targets.includes(x.id)} onChange={() => setTargets(targets.includes(x.id) ? targets.filter((y) => y !== x.id) : [...targets, x.id])} /> <span className="small">{x.name}</span></label>)}</div>
    <Field label="السبب" id="cp-w"><input id="cp-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={!targets.length || !perms.length || why.trim().length < 3} busy="بننسخ" onRun={() => st.copyPerms(fromId, targets, perms, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>انسخ</AsyncButton>
  </div>
}

/* ----- bulk ----- */
function Bulk() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [targets, setTargets] = useState<string[]>([]); const [perms, setPerms] = useState<Perm[]>([]); const [mode, setMode] = useState<'allow' | 'deny' | 'inherit'>('allow')
  const [sc, setSc] = useState<Scope>(() => defScope(s)); const [until, setUntil] = useState(''); const [why, setWhy] = useState(''); const [g, setG] = useState(0)
  const imp = targets.length && perms.length ? impactOf(s, targets, perms, mode, sc) : null
  return <div className="stack">
    <Warn tone="info">نفس الاختيار لكذا حساب وكذا صلاحية مرة واحدة. لو أي تغيير ممنوع، مفيش حاجة بتتحفظ.</Warn>
    <b className="tiny">الحسابات ({targets.length})</b>
    <div className="list" style={{ maxHeight: 200, overflowY: 'auto' }}>{visibleStaff(s).map((x) => <label key={x.id} className="li row" style={{ gap: 8 }}><input type="checkbox" aria-label={'بالجملة: ' + x.name} checked={targets.includes(x.id)} onChange={() => setTargets(targets.includes(x.id) ? targets.filter((y) => y !== x.id) : [...targets, x.id])} /> <span className="small">{x.name}</span><span className="tiny mute">{ROLE_LABEL[x.role]}</span></label>)}</div>
    <b className="tiny">الصلاحيات ({perms.length})</b>
    <select className="input" aria-label="مجموعة الصلاحيات" value={g} onChange={(e) => setG(+e.target.value)}>{PERM_GROUPS.map((x, i) => <option key={x.title} value={i}>{x.title}</option>)}</select>
    <div className="stack" style={{ gap: 3 }}>{PERM_GROUPS[g].perms.map((p) => <label key={p} className="row tiny" style={{ gap: 6 }}><input type="checkbox" aria-label={'بالجملة صلاحية ' + PERM_LABEL[p as Perm]} checked={perms.includes(p as Perm)} onChange={() => setPerms(perms.includes(p as Perm) ? perms.filter((x) => x !== p) : [...perms, p as Perm])} /> {PERM_LABEL[p as Perm]}{isProtected(p) ? ' 🔒' : ''}</label>)}</div>
    <Seg label="الحالة" value={mode} onChange={setMode} items={[{ id: 'inherit', label: 'موروثة' }, { id: 'allow', label: 'سماح' }, { id: 'deny', label: 'منع' }]} />
    <b className="tiny">النطاق</b><ScopePicker value={sc} onChange={setSc} id="bk" />
    {mode !== 'inherit' && <Field label="لحد تاريخ (اختياري)" id="bk-u"><input id="bk-u" type="date" className="input" value={until} min={today()} onChange={(e) => setUntil(e.target.value)} /></Field>}
    {imp && <ImpactView imp={imp} />}
    <Field label="السبب" id="bk-w"><input id="bk-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={!imp || why.trim().length < 3} busy="بنطبّق" onRun={() => st.bulkOverride(targets, perms, mode, sc, until || undefined, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) { setTargets([]); setPerms([]) } }}><ListChecks size={15} /> طبّق</AsyncButton>
  </div>
}

/* ----- simulator ----- */
function Simulator() {
  const { s } = useStore()
  const staff = visibleStaff(s)
  const [uid, setUid] = useState(staff[0]?.id ?? ''); const [sc, setSc] = useState<Scope>(() => defScope(s)); const [perm, setPerm] = useState<Perm>('attendance.manual')
  const all = useMemo(() => Object.keys(PERM_LABEL) as Perm[], [])
  const d = uid ? authorize(s, uid, perm, sc.familyId || sc.classId ? sc : undefined) : null
  return <div className="stack">
    <Warn tone="info">المحاكي بيسأل نفس محرك الصلاحيات اللي بيحكم الأزرار والإجراءات فعلًا.</Warn>
    <Field label="المستخدم" id="sm-u"><select id="sm-u" className="input" value={uid} onChange={(e) => setUid(e.target.value)}>{staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <b className="tiny">الأسرة والفصل</b><ScopePicker value={sc} onChange={setSc} id="sm" />
    <Field label="الإجراء" id="sm-p"><select id="sm-p" className="input" value={perm} onChange={(e) => setPerm(e.target.value as Perm)}>{PERM_GROUPS.map((g) => <optgroup key={g.title} label={g.title}>{g.perms.filter((p) => all.includes(p as Perm)).map((p) => <option key={p} value={p}>{PERM_LABEL[p as Perm]}</option>)}</optgroup>)}</select></Field>
    {d && <div className={'card stack ' + (d.allowed ? 'ok-card' : 'err-card')} role="status" aria-label="نتيجة المحاكي" style={{ gap: 4 }}>
      <b>{d.allowed ? 'مسموح' : 'ممنوع'}</b><span className="small">{explain(s, d)}</span>
      {d.sources.map((x, i) => <span key={i} className="tiny">• {x.label}{x.until ? ' لحد ' + x.until : ''}</span>)}
    </div>}
  </div>
}
function PermLog() {
  const { s } = useStore()
  const items = s.audit.filter((a) => /صلاحي|دور|نسخ|موروث/.test(a.action)).slice(0, 60)
  return items.length ? <div className="stack">{items.map((a) => <div key={a.id} className="card stack" style={{ gap: 2 }}><span className="tiny mute">{a.at.replace('T', ' ').slice(0, 16)} — {sName(s, a.by)}</span><span className="small"><History size={12} /> {a.action}</span><span className="tiny">{a.detail}</span></div>)}</div> : <Empty icon={<History size={24} />} title="مفيش تغييرات صلاحيات لسه" />
}
function Invariants() {
  return <div className="card stack" style={{ gap: 6 }}><b className="small"><KeyRound size={14} /> قواعد ما بتتغيرش من الشاشة</b>{PROTECTED_INVARIANTS.map((x) => <span key={x} className="small">• {x}</span>)}<span className="tiny mute">في التطبيق الحقيقي السيرفر بيطبّق نفس القواعد على كل طلب (docs/ACCOUNT_SECURITY.md).</span></div>
}

export const RolesScreens = { 'k-perms': ({ param }: { param?: string }) => <RolesCenter key={param} param={param} /> }
void FlaskConical

/* Phase D screens: structured address + map simulation, pastoral visit, data centre, bulk accounts, invitations, account activation,
   exports, notifications & devices, app updates, version management */
import { useEffect, useMemo, useRef, useState } from 'react'
import * as PO from '../engine/decisions'
import * as XL from '../engine/xlsx'
import { MapPin, LocateFixed, Search, Link2, Database, UserPlus, Send, Copy, Download, Printer, Bell, Smartphone, RefreshCw, Rocket, LogOut, KeyRound, FileJson, CheckCircle2, AlertTriangle, WifiOff } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile } from '../ui'
import { InstallButton } from '../install'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as M from '../engine/map'
import * as DF from '../engine/datafix'
import { hasPerm } from '../store-comp'
import { DATASETS, buildExport, CATS, prefsOf, catOn, inviteLink, inviteLive, fillTemplate, DEFAULT_TEMPLATES, cmpVer, recipientOf, type Dataset } from '../store-ops'
import { saveFile, copyText, inArtifact } from '../fileio'
import { APP_VERSION } from './demo'
import type { Address, Member, Staff, State, Invite } from '../types'
import * as OS from '../engine/opsset'
import { staffMaySeeAddress } from '../store-ops2'
import { ConsentPanel, OrgImport } from './ops2'
import * as CN from '../engine/consent'
import * as OI from '../engine/orgimport'

const sName = (s: State, id?: string) => s.staff.find((x) => x.id === id)?.name ?? s.members.find((x) => x.id === id)?.name ?? '—'
const INV_AR: Record<Invite['status'], string> = { created: 'جاهز للإرسال', sent: 'اتبعت', failed: 'فشل', activated: 'اتفعّل', expired: 'خلص', revoked: 'اتلغى' }
const INV_TONE: Record<Invite['status'], 'ok' | 'warn' | 'err' | 'info' | 'mute' | 'gold'> = { created: 'info', sent: 'gold', failed: 'err', activated: 'ok', expired: 'mute', revoked: 'mute' }

/* ===================== address + map ===================== */
type Geo = 'idle' | 'asking' | 'granted' | 'denied' | 'unavailable' | 'offline'
export function MapSim({ lat, lng, onPick, height = 220 }: { lat?: number; lng?: number; onPick?: (lat: number, lng: number) => void; height?: number }) {
  const W = 360, H = height; const ref = useRef<SVGSVGElement>(null)
  const pin = lat !== undefined && lng !== undefined ? M.toXY(lat, lng, W, H) : null
  const click = (e: React.MouseEvent<SVGSVGElement>) => { if (!onPick || !ref.current) return; const r = ref.current.getBoundingClientRect(); const p = M.fromXY(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H, W, H); onPick(p.lat, p.lng) }
  const key = (e: React.KeyboardEvent) => { if (!onPick || lat === undefined || lng === undefined) return; const d = 0.0006; const m: Record<string, [number, number]> = { ArrowUp: [d, 0], ArrowDown: [-d, 0], ArrowLeft: [0, d], ArrowRight: [0, -d] }; const v = m[e.key]; if (v) { e.preventDefault(); onPick(+(lat + v[0]).toFixed(5), +(lng + v[1]).toFixed(5)) } }
  return <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="map-sim" role="application" aria-label={onPick ? 'خريطة تجريبية — اضغط لتحريك الدبوس، أو الأسهم' : 'خريطة تجريبية'} tabIndex={onPick ? 0 : -1} onClick={click} onKeyDown={key}>
    <rect width={W} height={H} className="map-bg" />
    {M.STREETS.map((s) => { const a = M.toXY(s.from[0], s.from[1], W, H), b = M.toXY(s.to[0], s.to[1], W, H); return <g key={s.name}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="map-st" /><text x={(a.x + b.x) / 2 + 4} y={(a.y + b.y) / 2 - 3} className="map-lbl">{s.name}</text></g> })}
    {M.PLACES.map((p) => { const q = M.toXY(p.lat, p.lng, W, H); return <g key={p.id}><circle cx={q.x} cy={q.y} r={3.5} className="map-pl" /></g> })}
    {pin && <g transform={`translate(${pin.x},${pin.y})`}><path d="M0,0 C-8,-12 -9,-22 0,-24 C9,-22 8,-12 0,0Z" className="map-pin" /><circle cy={-17} r={3} fill="#fff" /></g>}
    <text x={6} y={H - 6} className="map-lbl">خريطة تجريبية — مش خريطة حقيقية</text>
  </svg>
}
function AddressForm({ m, onDone, staff }: { m: Member | Staff; onDone?: () => void; staff?: boolean }) {
  const st = useStore(); const ui = useUI(); const o = OS.opsOf(st.s.config)
  const [a, setA] = useState<Address>(m.addr ?? { country: 'مصر', governorate: 'الجيزة', city: 'الهرم', district: '', street: '' })
  const [q, setQ] = useState(''); const [link, setLink] = useState(''); const [geo, setGeo] = useState<Geo>('idle'); const [linkErr, setLinkErr] = useState('')
  const set = (p: Partial<Address>) => setA({ ...a, ...p })
  const fromPlace = (p: M.Place, src: Address['source']) => set({ lat: p.lat, lng: p.lng, governorate: p.governorate, city: p.city, district: a.district || p.district, street: a.street || p.street, source: src, placeId: p.id })
  const res = M.search(q)
  const locate = (outcome: Geo) => { setGeo(outcome); if (outcome === 'granted') { const p = M.PLACES[0]; set({ lat: +(p.lat + 0.0012).toFixed(5), lng: +(p.lng - 0.0009).toFixed(5), source: 'current' }) } }
  // §89: required marks follow the settings centre; governorate and district offer the configured lists (free text stays allowed)
  const req = (k: keyof Address) => (o.addrRequired as string[]).includes(k as string)
  const f = (k: keyof Address, label: string, list?: string[]) => <Field label={label + (req(k) ? ' *' : '')} id={'ad-' + k}><input id={'ad-' + k} className="input" list={list ? 'dl-' + k : undefined} value={(a[k] as string) ?? ''} onChange={(e) => set({ [k]: e.target.value } as Partial<Address>)} />{list && <datalist id={'dl-' + k}>{list.map((x) => <option key={x} value={x} />)}</datalist>}</Field>
  const govs = Object.keys(o.geo); const dists = o.geo[a.governorate] ?? []
  const iss = OS.addressIssuesFor(a, o)
  return <div className="stack">
    <Warn tone="info">العنوان خاص: بيشوفه المخدوم وخدام فصله المسموح لهم بس. الموقع بيتاخد لما تطلب إنت، ومفيش تتبّع.</Warn>
    <Field label="ابحث عن مكان" id="ad-q"><div className="row" style={{ gap: 6 }}><Search size={16} className="mute" /><input id="ad-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثلًا: ميدان الزهور" /></div></Field>
    {res.length > 0 && <div className="list">{res.map((p) => <Row key={p.id} icon={<MapPin size={16} />} title={p.name} sub={`${p.street}، ${p.district}`} onClick={() => { fromPlace(p, 'search'); setQ('') }} />)}</div>}
    <div className="row wrap" style={{ gap: 6 }}>
      <button className="chip" onClick={() => setGeo('asking')}><LocateFixed size={13} /> موقعي الحالي</button>
      <span className="tiny mute">أو اضغط على الخريطة لتحريك الدبوس</span>
    </div>
    {geo === 'asking' && <div className="card stack" role="dialog" aria-label="طلب إذن الموقع"><b className="small">«توكن» عايز يعرف موقعك مرة واحدة لتحديد العنوان</b><span className="tiny mute">محاكاة لنافذة الإذن في الجهاز</span><div className="row wrap" style={{ gap: 6 }}><button className="btn sm pri" onClick={() => locate('granted')}>اسمح مرة واحدة</button><button className="btn sm sec" onClick={() => locate('denied')}>ارفض</button><button className="btn sm sec" onClick={() => locate('unavailable')}>الموقع مش متاح</button><button className="btn sm sec" onClick={() => locate('offline')}>من غير إنترنت</button></div></div>}
    {geo === 'denied' && <Warn>إذن الموقع اترفض. تقدر تبحث أو تحرك الدبوس بإيدك، أو تفعّل الإذن من إعدادات الجهاز.</Warn>}
    {geo === 'unavailable' && <Warn>الموقع مش متاح دلوقتي (الـGPS مقفول أو مفيش إشارة). كمّل بالبحث أو الدبوس.</Warn>}
    {geo === 'offline' && <Warn><WifiOff size={14} /> مفيش إنترنت: الخريطة والبحث مش متاحين. اكتب العنوان بالحقول، وتقدر تضيف الموقع بعدين.</Warn>}
    {geo !== 'offline' && <MapSim lat={a.lat} lng={a.lng} onPick={(lat, lng) => set({ lat, lng, source: 'pin' })} />}
    {a.lat !== undefined && <span className="tiny mute">الإحداثيات {a.lat}، {a.lng} — أقرب مكان: {M.nearest(a.lat, a.lng!).name}</span>}
    <Field label="أو الصق لينك خريطة" id="ad-l" hint="مثلًا https://maps.google.com/?q=29.98,31.14"><div className="row" style={{ gap: 6 }}><input id="ad-l" className="input" value={link} onChange={(e) => { setLink(e.target.value); setLinkErr('') }} /><button className="btn sm sec" onClick={() => { const p = M.parseLink(link); if (!p) setLinkErr('اللينك مش مفهوم'); else if (!M.inBox(p.lat, p.lng)) setLinkErr('الموقع برا منطقة المعاينة التجريبية'); else { set({ lat: p.lat, lng: p.lng, placeId: p.placeId, source: 'link' }); setLink('') } }}><Link2 size={14} /> استخدم</button></div></Field>
    {linkErr && <span className="tiny errc" role="alert">{linkErr}</span>}
    <div className="row" style={{ gap: 6 }}>{f('country', 'الدولة')}{f('governorate', 'المحافظة', govs)}{f('city', 'المدينة')}</div>
    {a.governorate && !govs.includes(a.governorate) && <span className="tiny mute">المحافظة دي مش في القائمة المعتمدة — اتأكد من الكتابة</span>}
    <div className="row" style={{ gap: 6 }}>{f('district', 'الحي', dists)}{f('street', 'الشارع')}</div>
    <div className="row" style={{ gap: 6 }}>{f('building', 'العمارة')}{f('floor', 'الدور')}{f('apartment', 'الشقة')}</div>
    <div className="row" style={{ gap: 6 }}>{f('landmark', 'علامة مميزة')}{f('postal', 'الرمز البريدي')}</div>{f('notes', 'ملاحظات')}
    {iss.length > 0 && <span className="tiny warnc" role="status">ناقص: {iss.join('، ')}</span>}
    <span className="tiny mute">{o.coordsOptional ? 'العنوان المكتوب بيتحفظ حتى لو مفيش موقع على الخريطة.' : 'الموقع على الخريطة مطلوب حسب إعدادات الكنيسة.'}</span>
    <AsyncButton className="btn pri block" busy="بنحفظ" onRun={() => staff ? st.saveStaffAddress(m.id, a) : st.saveAddress(m.id, a)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) onDone?.() }}>احفظ العنوان</AsyncButton>
  </div>
}
export function AddressCard({ m }: { m: Member }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const can = staffMaySeeAddress(s, m.id)
  if (!can) return <div className="card tiny mute">العنوان خاص ومش ظاهر لحسابك.</div>
  return <div className="card stack" style={{ gap: 6 }}>
    {m.addr ? <><span className="small"><MapPin size={13} /> {M.addressLine(m.addr)}</span>{m.addr.landmark && <span className="tiny">علامة: {m.addr.landmark}</span>}{m.addr.lat !== undefined && <MapSim lat={m.addr.lat} lng={m.addr.lng} height={150} />}</> : <span className="tiny mute">{m.address ? `عنوان قديم (نص): ${m.address}` : 'مفيش عنوان منظم لسه'}</span>}
    <div className="row wrap" style={{ gap: 6 }}><button className="btn sm sec" onClick={() => ui.sheet({ title: 'العنوان', body: <AddressForm m={m} onDone={() => ui.closeSheet()} /> })}>{m.addr ? 'تعديل العنوان' : 'ضيف عنوان'}</button>{m.addr && <button className="btn sm ghost" onClick={() => ui.confirm({ title: 'تشيل العنوان المنظم؟', body: 'العنوان والموقع هيتشالوا. الحذف بيتسجل في سجل التدقيق.', ok: 'شيل العنوان', danger: true, onOk: () => { const r = st.removeAddress(m.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>شيل العنوان</button>}{s.role !== 'member' && <button className="btn sm sec" onClick={() => nav.go('k-visit', m.id)}>زيارة رعوية</button>}</div>
  </div>
}
function MyAddress() {
  const st = useStore(); const { s } = st; const ui = useUI(); const m = s.members.find((x) => x.id === s.userId); const f = s.staff.find((x) => x.id === s.userId)
  return <><TopBar title="عنواني" back /><div className="scroll-area">{m ? <AddressCard m={m} /> : f ? <div className="card stack" style={{ gap: 6 }} aria-label="عنوان الخادم">
    {f.addr ? <><span className="small"><MapPin size={13} /> {M.addressLine(f.addr)}</span>{f.addr.lat !== undefined && <MapSim lat={f.addr.lat} lng={f.addr.lng} height={150} />}</> : <span className="tiny mute">مفيش عنوان منظم لسه</span>}
    <span className="tiny mute">عنوانك بيشوفه أمين عام الخدمة بس.</span>
    <div className="row wrap" style={{ gap: 6 }}><button className="btn sm sec" onClick={() => ui.sheet({ title: 'العنوان', body: <AddressForm m={f} staff onDone={() => ui.closeSheet()} /> })}>{f.addr ? 'تعديل العنوان' : 'ضيف عنوان'}</button>{f.addr && <button className="btn sm ghost" onClick={() => { const r = st.removeAddress(f.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>شيل العنوان</button>}</div>
  </div> : <Empty title="مفيش حساب" />}</div></>
}
function Visit({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const m = s.members.find((x) => x.id === param)
  const [note, setNote] = useState(''); const [date, setDate] = useState(R.localISO(new Date()).slice(0, 10)); const [purpose, setPurpose] = useState('')
  if (!m || !R.memberInScope(s, s.userId, m.id)) return <><TopBar title="زيارة رعوية" back /><div className="scroll-area"><Empty title="المخدوم مش في نطاقك" /></div></>
  const fu = s.followups.filter((f) => f.memberId === m.id).slice(0, 6)
  const vs = (s.visits ?? []).filter((v) => v.memberId === m.id).slice().reverse()
  const can = staffMaySeeAddress(s, m.id)
  return <><TopBar title="زيارة رعوية" back sub={m.name} /><div className="scroll-area stack">
    <AddressCard m={m} />
    {can && m.addr?.mapsLink && <a className="btn sec block" href={m.addr.mapsLink} target="_blank" rel="noreferrer" onClick={() => st.logLocationAccess(m.id, 'فتح الملاحة')}><MapPin size={15} /> افتح في تطبيق الخرايط</a>}
    {(m.guardianPhone || m.phone) && <div className="row wrap" style={{ gap: 6 }} aria-label="التواصل قبل الزيارة"><span className="small">التواصل قبل الزيارة:</span>{m.phone && <a className="btn sm sec" href={'tel:' + m.phone}>كلّم المخدوم</a>}{m.guardianPhone && <a className="btn sm sec" href={'tel:' + m.guardianPhone}>كلّم {m.guardianName ? m.guardianName.split(' ')[0] : 'ولي الأمر'}</a>}</div>}
    <Field label="ملاحظة الزيارة" id="vi-n"><input id="vi-n" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={note.trim().length < 3} busy="بنسجّل" onRun={() => st.followUp(m.id, note, 'visit')} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setNote('') }}>سجّل الزيارة</AsyncButton>
    {can && <Section title="حدد زيارة"><div className="card stack" aria-label="تحديد زيارة">
      <div className="row" style={{ gap: 6 }}><Field label="التاريخ" id="vi-d"><input id="vi-d" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field><Field label="سبب الزيارة" id="vi-p"><input id="vi-p" className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="مثلًا: غياب 3 أسابيع" /></Field></div>
      <AsyncButton className="btn sec" busy="…" onRun={() => st.scheduleVisit(m.id, date, purpose)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setPurpose('') }}>حدد الزيارة</AsyncButton>
    </div></Section>}
    <Section title="الزيارات">{vs.length ? <div className="stack">{vs.map((v) => <div key={v.id} className="card stack" style={{ gap: 4 }} aria-label={'زيارة ' + v.date}>
      <div className="row between"><b className="small">{v.date} — {v.purpose}</b><Badge tone={v.status === 'done' ? 'ok' : v.status === 'cancelled' ? 'mute' : 'gold'}>{{ scheduled: 'متحددة', done: 'اتعملت', cancelled: 'اتلغت' }[v.status]}</Badge></div>
      <span className="tiny mute">حددها {sName(s, v.by)}</span>
      {v.outcome && <span className="small">النتيجة: {v.outcome}{v.nextFollowUp ? ` — المتابعة الجاية ${v.nextFollowUp}` : ''}</span>}
      {v.cancelWhy && <span className="tiny">سبب الإلغاء: {v.cancelWhy}</span>}
      {v.status === 'scheduled' && can && <div className="row wrap" style={{ gap: 6 }}>
        <button className="btn sm pri" onClick={() => ui.sheet({ title: 'نتيجة الزيارة', body: <VisitOutcome id={v.id} min={v.date} /> })}>سجّل النتيجة</button>
        <button className="btn sm ghost" onClick={() => ui.sheet({ title: 'إلغاء الزيارة', body: <VisitCancel id={v.id} /> })}>إلغاء</button>
      </div>}
    </div>)}</div> : <p className="tiny mute">مفيش زيارات متحددة</p>}</Section>
    <Section title="آخر افتقاد">{fu.length ? <div className="card stack" style={{ gap: 4 }}>{fu.map((f) => <span key={f.id} className="tiny">{f.at.slice(0, 10)} — {sName(s, f.by)}: {f.note}</span>)}</div> : <p className="tiny mute">مفيش</p>}</Section>
    <p className="tiny mute">التطبيق مش بيسجل موقع الخادم ولا بيتتبع حد. فتح الملاحة لبيت المخدوم بيتسجل في سجل التدقيق.</p>
  </div></>
}
function VisitOutcome({ id, min }: { id: string; min: string }) {
  const st = useStore(); const ui = useUI(); const [o, setO] = useState(''); const [n, setN] = useState('')
  return <div className="stack"><Field label="نتيجة الزيارة" id="vo-o"><textarea id="vo-o" className="input" rows={3} value={o} onChange={(e) => setO(e.target.value)} /></Field>
    <Field label="المتابعة الجاية (اختياري)" id="vo-n"><input id="vo-n" type="date" min={min} className="input" value={n} onChange={(e) => setN(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" busy="بنسجّل" onRun={() => st.completeVisit(id, o, n || undefined)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ النتيجة</AsyncButton></div>
}
function VisitCancel({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [w, setW] = useState('')
  return <div className="stack"><Field label="سبب الإلغاء" id="vc-w"><input id="vc-w" className="input" value={w} onChange={(e) => setW(e.target.value)} /></Field>
    <AsyncButton className="btn danger block" busy="…" onRun={() => st.cancelVisit(id, w)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>ألغِ الزيارة</AsyncButton></div>
}

/* ===================== data centre ===================== */
function DataCenter() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId)
  const o = OS.opsOf(s.config)
  const [kind, setKind] = useState<'members' | OI.OrgKind>('members')
  const [step, setStep] = useState(0); const [src, setSrc] = useState<'db' | 'csv' | 'json'>(o.importSources[0] ?? 'csv'); const [csv, setCsv] = useState('')
  const base = useMemo(() => { if (src === 'db') return DF.LEGACY_ROWS; if (src === 'json') { try { return (JSON.parse(csv) as Record<string, unknown>[]).map((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, String(v ?? '')]))) } catch { return [] } } return DF.parseCSV(csv) }, [src, csv])
  // §93 step 5: rows can be corrected before the import; corrections stay local until confirmed
  const [edits, setEdits] = useState<Record<number, Record<string, string>>>({}); const [fixRow, setFixRow] = useState<number | null>(null)
  useEffect(() => { setEdits({}) }, [src, csv])
  const rows = useMemo(() => base.map((r, i) => (edits[i] ? { ...r, ...edits[i] } : r)), [base, edits])
  const [allClass, setAllClass] = useState('')
  const cols = rows[0] ? Object.keys(rows[0]) : []
  const [map, setMap] = useState<DF.Mapping>(() => DF.guessMapping(DF.LEGACY_COLUMNS))
  const [cmap, setCmap] = useState<Record<string, string>>({})
  const [dup, setDup] = useState<'skip' | 'create'>(o.importDupPolicy); const [upd, setUpd] = useState(o.importUpdateExisting)
  // §94: «all selected records to one class» overrides the per-name class mapping
  const effMap = useMemo(() => allClass ? Object.fromEntries([...new Set(rows.map((r) => (map.class ? r[map.class] : '') ?? ''))].map((k) => [k.trim(), allClass])) : cmap, [allClass, rows, map, cmap])
  const checks = useMemo(() => DF.checkRows(s, rows, map, effMap, sc.all ? 'all' : sc.classes), [s, rows, map, effMap, sc.all, sc.classes])
  const unmapped = [...new Set(rows.map((r) => (map.class ? r[map.class] : '') ?? '').filter((t) => t && !cmap[t] && !DF.classGuess(s, t)))]
  const count = (k: DF.RowCheck['status']) => checks.filter((c) => c.status === k).length
  const classes = s.classes.filter((c) => !c.archived && (sc.all || sc.classes.includes(c.id)))
  const last = s.imports.find((x) => !Object.values(OI.KIND_AR).some((k) => x.source.startsWith(k + ' — ')))
  const STEPS = ['المصدر', 'ربط الحقول', 'ربط الفصول', 'المراجعة والتصحيح', 'التأكيد']
  const KINDS = [{ id: 'members' as const, label: 'المخدومين' }, ...(Object.keys(OI.KIND_AR) as OI.OrgKind[]).map((k) => ({ id: k, label: OI.KIND_AR[k] }))]
  return <><TopBar title="مركز إدارة البيانات" back sub="نقل البيانات للتطبيق بمراجعة قبل الحفظ" /><div className="scroll-area stack">
    <Field label="نوع السجلات" id="dc-kind"><select id="dc-kind" className="input" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select></Field>
    {kind !== 'members' ? <OrgImport kind={kind} /> : <>
    <div className="lv-steps">{STEPS.map((t, i) => <button key={t} className={'lv-step' + (i === step ? ' on' : i < step ? ' done' : '')} onClick={() => setStep(i)}><span>{i + 1}</span>{t}</button>)}</div>
    {step === 0 && <>
      <Seg label="المصدر" value={src} onChange={setSrc} items={([{ id: 'db', label: 'قاعدة البيانات الحالية' }, { id: 'csv', label: 'ملف CSV' }, { id: 'json', label: 'JSON' }] as const).filter((x) => o.importSources.includes(x.id)).map((x) => ({ ...x }))} />
      {src === 'db' ? <Warn tone="info">ده تصدير تجريبي من قاعدة بيانات الكنيسة الحالية ({DF.LEGACY_ROWS.length} سجل خيالي). في التطبيق الحقيقي النقل بيتم من السيرفر مباشرة، مش من إكسيل.</Warn>
        : <Field label={src === 'json' ? 'الصق JSON (مصفوفة سجلات)' : 'الصق محتوى CSV (أول سطر عناوين)'} id="dc-csv"><textarea id="dc-csv" className="input" rows={6} value={csv} onChange={(e) => setCsv(e.target.value)} /></Field>}
      <span className="small">{rows.length} سجل — {cols.length} عمود</span>
      <button className="btn pri block" disabled={!rows.length} onClick={() => { setMap(DF.guessMapping(cols)); setStep(1) }}>التالي</button>
    </>}
    {step === 1 && <>{DF.TARGETS.map((t) => <Field key={t.id} label={t.label + ('required' in t && t.required ? ' *' : '')} id={'dm-' + t.id}><select id={'dm-' + t.id} className="input" value={map[t.id] ?? ''} onChange={(e) => setMap({ ...map, [t.id]: e.target.value || undefined })}><option value="">— مش موجود —</option>{cols.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>)}<button className="btn pri block" onClick={() => setStep(2)}>التالي</button></>}
    {step === 2 && <>
      <Field label="كل السجلات لفصل واحد (اختياري)" id="dk-all"><select id="dk-all" className="input" value={allClass} onChange={(e) => setAllClass(e.target.value)}><option value="">— حسب فصل كل سجل —</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name} — {R.familyName(s, c.familyId)}</option>)}</select></Field>
      {!allClass && (unmapped.length ? unmapped.map((u) => <div key={u} className="stack" style={{ gap: 4 }}><Field label={`الفصل «${u}»`} id={'dk-' + u}><select id={'dk-' + u} className="input" value={cmap[u] ?? ''} onChange={(e) => setCmap({ ...cmap, [u]: e.target.value })}><option value="">— اختار فصل —</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name} — {R.familyName(s, c.familyId)}</option>)}</select></Field>
        {hasPerm(s, 'org.manage') && <button className="btn sm ghost" onClick={() => ui.sheet({ title: `فصل جديد «${u}»`, body: <NewClassForm name={u} onMade={(id) => setCmap({ ...cmap, [u]: id })} /> })}>اعمل فصل جديد بالاسم ده</button>}</div>) : <Warn tone="ok">كل الفصول اتربطت تلقائي بالاسم.</Warn>)}
      <button className="btn pri block" onClick={() => setStep(3)}>التالي</button></>}
    {step === 3 && <>
      <div className="row wrap" style={{ gap: 6 }} aria-label="ملخص الاستيراد"><Badge tone="mute">الإجمالي {checks.length}</Badge><Badge tone="ok">صالح {checks.length - count('error')}</Badge><Badge tone="ok">جديد {count('new')}</Badge><Badge tone="info">تحديث {count('update')}</Badge><Badge tone="warn">مكرر {count('duplicate')}</Badge><Badge tone="err">أخطاء {count('error')}</Badge></div>
      <div className="list">{checks.map((c) => <div key={c.row} className="li stack" style={{ gap: 2, alignItems: 'stretch' }}><div className="row between"><span className="small">{c.row}. {c.data.name || '(من غير اسم)'}</span><Badge tone={c.status === 'new' ? 'ok' : c.status === 'update' ? 'info' : c.status === 'duplicate' ? 'warn' : 'err'}>{{ new: 'جديد', update: 'تحديث', duplicate: 'مكرر', error: 'خطأ' }[c.status]}</Badge></div>{c.msgs.map((x) => <span key={x} className="tiny mute">{x}</span>)}
        {c.status === 'error' && (fixRow === c.row - 1 ? <div className="stack" style={{ gap: 4 }} aria-label={'تصحيح سطر ' + c.row}>{Object.keys(c.raw).map((k) => <Field key={k} label={k} id={`dx-${c.row}-${k}`}><input id={`dx-${c.row}-${k}`} className="input" value={rows[c.row - 1][k] ?? ''} onChange={(e) => setEdits({ ...edits, [c.row - 1]: { ...(edits[c.row - 1] ?? {}), [k]: e.target.value } })} /></Field>)}<button className="btn sm sec" onClick={() => setFixRow(null)}>تمام</button></div> : <button className="btn sm sec" onClick={() => setFixRow(c.row - 1)}>صحّح السطر</button>)}</div>)}</div>
      <Seg label="المكررات" value={dup} onChange={setDup} items={[{ id: 'skip', label: 'تجاهلها' }, { id: 'create', label: 'اعملها برضه' }]} />
      <div className="row between"><span className="small">حدّث بيانات الموجودين (بالكود القديم)</span><Switch label="تحديث الموجودين" on={upd} onChange={setUpd} /></div>
      <button className="btn pri block" onClick={() => setStep(4)}>التالي</button>
    </>}
    {step === 4 && <>
      <Warn tone="info">هيتعمل {count('new') + (dup === 'create' ? count('duplicate') : 0)} مخدوم جديد من غير حسابات، و{upd ? count('update') : 0} تحديث. الأخطاء ({count('error')}) هتفضل للتصحيح وإعادة المحاولة. الحسابات بتتجهز بعد كده من «تجهيز الحسابات».</Warn>
      <AsyncButton className="btn pri block" busy="بننقل البيانات" onRun={() => st.importMembers(checks, { source: src === 'db' ? 'قاعدة البيانات الحالية (تجريبي)' : src === 'json' ? 'ملف JSON' : 'ملف CSV', dupPolicy: dup, updateExisting: upd })} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>أكّد النقل</AsyncButton>
    </>}
    {last && <Section title="آخر عملية نقل"><div className="card stack" style={{ gap: 4 }}>
      <span className="small">{last.at.replace('T', ' ').slice(0, 16)} — {last.source} — {sName(s, last.by)}</span>
      <span className="small">جديد {last.created} — تحديث {last.updated} — اتساب {last.skipped} — أخطاء {last.errors.length}</span>
      {last.errors.map((e) => <span key={e.row} className="tiny errc">سطر {e.row} ({e.name}): {e.msg}</span>)}
      {last.failedRows.length > 0 && <button className="btn sm sec" onClick={() => { setSrc('csv'); setCsv(DF.toCSV(last.failedRows, Object.keys(last.failedRows[0]).map((k) => ({ id: k, label: k }))).replace('﻿', '')); setStep(1) }}>صحّح الأخطاء وأعد المحاولة</button>}
      <button className="btn sm sec" onClick={() => nav.go('k-accounts', 'bulk')}>جهّز حسابات للمنقولين</button>
    </div></Section>}
    </>}
  </div></>
}
/** §94 create a missing class through the normal authorized workflow (org.manage, own families only) */
function NewClassForm({ name, onMade }: { name: string; onMade: (id: string) => void }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const sc = R.scopeOf(s, s.userId)
  const [fam, setFam] = useState(sc.families[0] ?? ''); const [g, setG] = useState<'m' | 'f'>('m'); const [short, setShort] = useState(name.slice(0, 12))
  return <div className="stack">
    <Field label="الأسرة" id="nc-f"><select id="nc-f" className="input" value={fam} onChange={(e) => setFam(e.target.value)}>{sc.families.map((f) => <option key={f} value={f}>{R.familyName(s, f)}</option>)}</select></Field>
    <Seg label="النوع" value={g} onChange={setG} items={[{ id: 'm', label: 'بنين' }, { id: 'f', label: 'بنات' }]} />
    <Field label="الاسم المختصر" id="nc-s"><input id="nc-s" className="input" value={short} onChange={(e) => setShort(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" busy="بنعمل الفصل" onRun={() => { const id = 'c' + Date.now().toString(36); const r = st.saveClass({ id, name, short, gender: g, familyId: fam }); return r.ok ? { ...r, data: id } : r }} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) { onMade(r.data as string); ui.closeSheet() } }}>اعمل الفصل</AsyncButton>
  </div>
}

/* ===================== bulk accounts + invitations ===================== */
export function BulkAccounts() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId)
  const [scope, setScope] = useState<'selected' | 'class' | 'family' | 'all'>('selected'); const [cls, setCls] = useState(''); const [fam, setFam] = useState(sc.families[0] ?? ''); const [sel, setSel] = useState<string[]>([])
  const mine = s.members.filter((m) => m.active && (sc.all || sc.classes.includes(m.classId)))
  const status = (m: Member) => { const i = [...s.invites].reverse().find((x) => x.memberId === m.id); return !m.username ? 'none' : i?.status === 'activated' || (!m.mustChange && m.password) ? 'active' : i && inviteLive(i) ? 'invited' : 'none' }
  const noAcc = mine.filter((m) => status(m) !== 'active').sort((a, b) => Number(!!a.username) - Number(!!b.username))
  const target = scope === 'selected' ? sel : scope === 'class' ? noAcc.filter((m) => m.classId === cls).map((m) => m.id) : scope === 'family' ? noAcc.filter((m) => R.familyOfClass(s, m.classId) === fam).map((m) => m.id) : noAcc.map((m) => m.id)
  // §95: username pattern from the settings centre, previewed before anything is created; duplicates are refused
  const o = OS.opsOf(s.config); const [custom, setCustom] = useState<Record<string, string>>({})
  const preview = useMemo(() => { const used = new Set<string>(); const taken = (u: string) => used.has(u) || s.members.some((x) => x.username === u) || s.staff.some((x) => x.username === u); let seq = 1000 + s.members.length + s.staff.length
    return target.slice(0, 8).map((id) => { const m = s.members.find((x) => x.id === id)!; if (m.username) return { m, u: m.username, kept: true }; const u = OS.usernameFor({ pattern: o.userPattern, prefix: o.userPrefix, first: m.name, memberId: m.id, custom: custom[id] }, taken, seq); if (u) { used.add(u); const k = +(u.match(/(\d+)$/)?.[1] ?? 0); if (k >= seq) seq = k + 1 } return { m, u, kept: false } }) }, [target, s, o.userPattern, o.userPrefix, custom])
  const activeN = mine.filter((m) => status(m) === 'active').length
  return <><TopBar title="تجهيز الحسابات" back sub="حسابات بالجملة بلينك تفعيل لمرة واحدة" /><div className="scroll-area stack">
    <Warn tone="info">كل مخدوم بياخد اسم مستخدم ولينك تفعيل لمرة واحدة (صالح 72 ساعة) يختار بيه كلمة السر بنفسه. مفيش كلمات سر بتتصدّر أو بتتبعت.</Warn>
    <Seg label="النطاق" value={scope} onChange={setScope} items={[{ id: 'selected', label: 'مختارين' }, { id: 'class', label: 'فصل' }, { id: 'family', label: 'أسرة' }, { id: 'all', label: 'الكل' }]} />
    {scope === 'class' && <select className="input" aria-label="الفصل" value={cls} onChange={(e) => setCls(e.target.value)}><option value="">اختار فصل</option>{s.classes.filter((c) => !c.archived && (sc.all || sc.classes.includes(c.id))).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
    {scope === 'family' && <select className="input" aria-label="الأسرة" value={fam} onChange={(e) => setFam(e.target.value)}>{sc.families.map((f) => <option key={f} value={f}>{R.familyName(s, f)}</option>)}</select>}
    {scope === 'selected' && <div className="list">{noAcc.slice(0, 60).map((m) => <label key={m.id} className="li row" style={{ gap: 8 }}><input type="checkbox" aria-label={'اختار ' + m.name} checked={sel.includes(m.id)} onChange={() => setSel(sel.includes(m.id) ? sel.filter((x) => x !== m.id) : [...sel, m.id])} /><span className="grow small">{m.name}</span><span className="tiny mute">{status(m) === 'invited' ? 'عنده لينك شغال' : 'من غير حساب'}</span></label>)}{!noAcc.length && <Empty title="كل المخدومين عندهم حسابات مفعّلة" />}</div>}
    <div className="card stack" style={{ gap: 4 }} aria-label="معاينة أسماء المستخدمين"><b className="small">أسماء المستخدمين — {OS.PATTERN_AR[o.userPattern]}</b>
      <span className="tiny mute">{activeN} مخدوم عندهم حساب مفعّل ومش هيتعاد إنشاؤه. المحفظة والحضور مش بيتأثروا.</span>
      {preview.length ? preview.map(({ m, u, kept }) => <div key={m.id} className="row between" style={{ gap: 6 }}><span className="small">{m.name}</span>{o.userPattern === 'custom' && !kept ? <input className="input" style={{ maxWidth: 150 }} aria-label={'اسم مستخدم ' + m.name} value={custom[m.id] ?? ''} onChange={(e) => setCustom({ ...custom, [m.id]: e.target.value })} /> : <span className="tiny" dir="ltr">{u ?? '—'}{kept ? ' (موجود)' : ''}</span>}</div>) : <span className="tiny mute">اختار مخدومين تشوف المعاينة</span>}
      {target.length > 8 && <span className="tiny mute">و{target.length - 8} كمان</span>}
    </div>
    <AsyncButton className="btn pri block" disabled={!target.length} busy="بنجهّز الحسابات" onRun={() => st.provisionAccounts(target, false, custom)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setSel([]) }}><UserPlus size={15} /> جهّز {target.length} حساب</AsyncButton>
    <button className="btn sec block" onClick={() => nav.go('k-invites')}><Send size={15} /> روح لمركز الدعوات</button>
  </div></>
}
function Invites() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId); const o = OS.opsOf(s.config)
  const templates = s.config.inviteTemplates ?? DEFAULT_TEMPLATES
  const [tpl, setTpl] = useState(templates[0].id); const [tab, setTab] = useState<'ready' | 'sent' | 'failed' | 'done'>('ready'); const [sel, setSel] = useState<string[]>([])
  const [ff, setFf] = useState({ fam: '', cls: '', q: '', acct: '', guardian: '', wa: '', consent: '' })
  const [rcp, setRcp] = useState<Record<string, 'member' | 'guardian'>>({})
  const [prog, setProg] = useState<{ done: number; total: number; queued: string[] } | null>(null)
  const person = (id: string) => { const m = s.members.find((x) => x.id === id); const f = s.staff.find((x) => x.id === id); return { m, f, name: m?.name ?? f?.name ?? '—', classId: m?.classId ?? f?.classId } }
  const mine = s.invites.filter((i) => (i.purpose ?? 'activation') === 'activation' && (sc.all || R.memberInScope(s, s.userId, i.memberId)) && (person(i.memberId).m || person(i.memberId).f))
  // §97 account status tracked separately from invitation status (WhatsApp delivery never means «activated»)
  const acctSt = (id: string) => { const { m, f } = person(id); const a = m ?? f!; if (m ? m.suspended || !m.active : f!.suspended || !f!.active) return 'suspended'; if (a.password && !a.mustChange) return 'active'; return a.username ? 'awaiting' : 'none' }
  const ACCT_AR: Record<string, string> = { none: 'مش متعمل', awaiting: 'مستني التفعيل', active: 'مفعّل', suspended: 'موقوف' }
  const grp = (i: Invite) => i.status === 'created' ? 'ready' : i.status === 'sent' ? 'sent' : i.status === 'failed' ? 'failed' : 'done'
  const filtered = mine.filter((i) => { const p = person(i.memberId); const m = p.m
    if (ff.fam && R.familyOfClass(s, p.classId ?? '') !== ff.fam) return false
    if (ff.cls && p.classId !== ff.cls) return false
    if (ff.q && !p.name.includes(ff.q.trim())) return false
    if (ff.acct && acctSt(i.memberId) !== ff.acct) return false
    if (ff.guardian && (ff.guardian === 'yes') !== !!m?.guardianPhone) return false
    if (ff.wa && (ff.wa === 'yes') !== OS.waValid(m ? (m.phone || m.guardianPhone) : p.f?.phone)) return false
    if (ff.consent) { const k = recipientOf(s, i, rcp[i.id]).kind; const x = CN.consentOf(s, i.memberId, k === 'guardian' ? 'guardian' : 'self', CN.categoryOfPurpose(i.purpose)).state; if ((x === 'granted' ? 'yes' : x === 'not_recorded' ? 'unknown' : x) !== ff.consent) return false }
    return true })
  const list = filtered.filter((i) => grp(i) === tab).slice().reverse()
  const t = templates.find((x) => x.id === tpl)!
  const preview = (i: Invite) => { const { m, f } = person(i.memberId); return fillTemplate(s, t.text, (m ?? { ...f!, guardianName: undefined, guardianPhone: undefined }) as Member, i) }
  const counts = { none: 0, awaiting: 0, active: 0, suspended: 0 } as Record<string, number>
  for (const id of new Set(mine.map((i) => i.memberId))) counts[acctSt(id)]++
  const ist = (k: Invite['status']) => mine.filter((i) => i.status === k).length
  const checkList = sel.map((id) => { const i = s.invites.find((x) => x.id === id)!; return { i, r: recipientOf(s, i, rcp[id]) } })
  const blocked = checkList.filter((x) => x.r.block)
  const runSend = async () => {
    const ok = checkList.filter((x) => !x.r.block).map((x) => x.i.id); if (!ok.length) { ui.toast(blocked[0]?.r.block ?? 'مفيش مستلمين صالحين', 'err'); return }
    setProg({ done: 0, total: ok.length, queued: ok }); let sent = 0, failed = 0
    for (let k = 0; k < ok.length; k++) { await new Promise((r) => setTimeout(r, 350)); const r = st.sendInvites([ok[k]], tpl, rcp); if (r.ok) { sent += r.data?.sent ?? 0; failed += r.data?.failed ?? 0 } setProg({ done: k + 1, total: ok.length, queued: ok.slice(k + 1) }) }
    setProg(null); setSel([]); ui.toast(`محاكاة: ${sent} اتبعت و${failed} فشل${blocked.length ? ` و${blocked.length} اتمنع` : ''} — مفيش رسائل حقيقية بتتبعت`, failed ? 'info' : 'ok')
  }
  const classes = s.classes.filter((c) => !c.archived && (sc.all || sc.classes.includes(c.id)) && (!ff.fam || c.familyId === ff.fam))
  const sel3 = (k: keyof typeof ff, label: string, items: [string, string][]) => <select className="input" aria-label={label} value={ff[k]} onChange={(e) => { setFf({ ...ff, [k]: e.target.value }); setSel([]) }}><option value="">{label}: الكل</option>{items.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  return <><TopBar title="مركز إرسال الدعوات" back sub="دعوات الحسابات والواتساب" /><div className="scroll-area stack">
    <Warn>الإرسال هنا محاكاة: مفيش رسائل حقيقية بتتبعت ومفيش ربط بـ WhatsApp API. «مشاركة» بتفتح واتساب برسالة جاهزة تبعتها بنفسك.</Warn>
    <div className="card stack" style={{ gap: 6 }} aria-label="ملخص الحسابات والدعوات">
      <b className="small">حالة الحسابات</b><div className="row wrap" style={{ gap: 6 }}>{Object.entries(ACCT_AR).map(([k, l]) => <Badge key={k} tone={k === 'active' ? 'ok' : k === 'suspended' ? 'err' : k === 'awaiting' ? 'gold' : 'mute'}>{l} {counts[k]}</Badge>)}</div>
      <b className="small">حالة الدعوات</b><div className="row wrap" style={{ gap: 6 }}><Badge tone="info">جاهزة {ist('created')}</Badge><Badge tone="gold">اتبعتت {ist('sent')}</Badge><Badge tone="err">فشلت {ist('failed')}</Badge><Badge tone="mute">خلصت {ist('expired')}</Badge><Badge tone="ok">اتفعّلت {ist('activated')}</Badge></div>
      <span className="tiny mute">«وصلت» و«اتقرت» بيظهروا بس مع WhatsApp Business API في الإنتاج — ومش دليل إن الحساب اتفعّل. التفعيل بيتحسب لما صاحب الحساب يختار كلمة السر.</span>
    </div>
    <details><summary className="small">فلترة المستلمين</summary><div className="stack" style={{ gap: 6, marginTop: 6 }}>
      {sc.families.length > 1 && sel3('fam', 'الأسرة', sc.families.map((f) => [f, R.familyName(s, f)]))}
      {sel3('cls', 'الفصل', classes.map((c) => [c.id, c.name]))}
      <input className="input" aria-label="ابحث باسم" placeholder="ابحث باسم" value={ff.q} onChange={(e) => setFf({ ...ff, q: e.target.value })} />
      {sel3('acct', 'حالة الحساب', Object.entries(ACCT_AR))}
      {sel3('guardian', 'رقم ولي الأمر', [['yes', 'موجود'], ['no', 'مش موجود']])}
      {sel3('wa', 'رقم واتساب صالح', [['yes', 'صالح'], ['no', 'مش صالح']])}
      {sel3('consent', 'موافقة الواتساب', [['yes', 'موافق'], ['unknown', 'مش متسجلة'], ['declined', 'رافض'], ['withdrawn', 'سحب الموافقة']])}
    </div></details>
    <Field label="القالب" id="iv-t"><select id="iv-t" className="input" value={tpl} onChange={(e) => setTpl(e.target.value)}>{templates.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field>
    {s.role === 'admin' && (!o.templatesGeneralOnly || sc.general) && <button className="chip" onClick={() => ui.sheet({ title: 'تعديل القالب', body: <TemplateForm t={t} /> })}>تعديل القالب</button>}
    <Chips label="الحالة" value={tab} onChange={(v) => { setTab(v); setSel([]) }} items={[{ id: 'ready', label: 'جاهزة', count: filtered.filter((i) => grp(i) === 'ready').length }, { id: 'sent', label: 'اتبعتت', count: filtered.filter((i) => grp(i) === 'sent').length }, { id: 'failed', label: 'فشلت', count: filtered.filter((i) => grp(i) === 'failed').length }, { id: 'done', label: 'اتفعّلت/خلصت' }]} />
    {prog && <div className="card stack" role="status" aria-label="تقدم الإرسال"><span className="small">بنبعت (محاكاة)… {prog.done} من {prog.total} — في الطابور {prog.queued.length}</span><div className="lv-bar"><i style={{ width: (prog.done / prog.total) * 100 + '%' }} /></div></div>}
    {(tab === 'ready' || tab === 'failed') && list.length > 0 && !prog && <div className="row wrap" style={{ gap: 6 }}><button className="chip" onClick={() => setSel(sel.length === list.length ? [] : list.map((i) => i.id))}>{sel.length === list.length ? 'شيل التحديد' : 'حدد الكل'}</button>
      {!sel.length && <span className="tiny mute">اختار مستلم أو أكتر تشوف المعاينة والتأكيد</span>}</div>}
    {sel.length > 0 && !prog && <div className="card stack" style={{ gap: 6 }} aria-label="تأكيد الإرسال">
      <b className="small">معاينة قبل الإرسال — القالب «{t.label}»</b>
      <span className="small" aria-label="التحقق من المستلمين">{sel.length - blocked.length} مستلم صالح{blocked.length ? ` — ${blocked.length} هيتمنع` : ''}</span>
      {blocked.slice(0, 4).map((x) => <span key={x.i.id} className="tiny warnc">{x.r.block}</span>)}
      <span className="tiny mute">مفيش رسائل حقيقية. الإرسال الحقيقي محتاج WhatsApp Business API وموافقة المستلم. الدوس على الزرار ده هو التأكيد.</span>
      <button className="btn sm pri" onClick={() => { void runSend() }}>{tab === 'failed' ? `أعد المحاولة (${sel.length})` : `ابعت تجريبي (${sel.length})`}</button>
    </div>}
    {list.length === 0 ? <Empty icon={<Send size={26} />} title="مفيش دعوات هنا" text="جهّز حسابات من «إدارة الحسابات» والدعوات هتظهر هنا." /> : <div className="stack">{list.map((i) => { const p = person(i.memberId); const m = p.m; const r = recipientOf(s, i, rcp[i.id]); const msg = preview(i)
      return <div key={i.id} className="card stack" style={{ gap: 6 }} aria-label={'دعوة ' + p.name}>
        <div className="row between"><label className="row small" style={{ gap: 6 }}>{(tab === 'ready' || tab === 'failed') && <input type="checkbox" aria-label={'تحديد ' + p.name} checked={sel.includes(i.id)} onChange={() => setSel(sel.includes(i.id) ? sel.filter((x) => x !== i.id) : [...sel, i.id])} />}<b>{p.name}</b></label><Badge tone={INV_TONE[i.status]}>{INV_AR[i.status]}</Badge></div>
        <span className="tiny mute">الحساب: {ACCT_AR[acctSt(i.memberId)]} — اسم المستخدم {(m ?? p.f)?.username} — صالح لحد {i.expiresAt.replace('T', ' ').slice(0, 16)}{i.attempts ? ` — محاولات ${i.attempts}` : ''}{i.lastError ? ` — ${i.lastError}` : ''}</span>
        {m && inviteLive(i) && <div className="row wrap" style={{ gap: 6 }}><Seg label={'المستلم ' + p.name} value={rcp[i.id] ?? (r.kind === 'staff' ? 'member' : r.kind)} onChange={(v) => setRcp({ ...rcp, [i.id]: v })} items={[{ id: 'member', label: 'المخدوم' }, { id: 'guardian', label: 'ولي الأمر' }]} /><span className="tiny">{r.phone ? (OS.waValid(r.phone) ? 'رقم واتساب صالح' : 'الرقم مش صالح للواتساب') : 'مفيش رقم'} · موافقة {r.kind === 'guardian' ? 'ولي الأمر' : 'المخدوم'}: {CN.STATE_AR[CN.consentOf(s, m.id, r.kind === 'guardian' ? 'guardian' : 'self', CN.categoryOfPurpose(i.purpose)).state]}</span>
          {hasPerm(s, 'accounts.bulk.invite', { memberId: m.id }) && <button className="chip" onClick={() => ui.sheet({ title: 'موافقات الواتساب — ' + m.name, body: <ConsentPanel personId={m.id} /> })}>الموافقة</button>}</div>}
        {!m && <div className="row wrap" style={{ gap: 6 }}><span className="tiny">مستلم: {p.f?.role === 'admin' ? 'أمين أسرة' : 'خادم'} — {p.f?.phone ? (OS.waValid(p.f.phone) ? 'رقم واتساب صالح' : 'الرقم مش صالح') : 'مفيش رقم'} · موافقة: {CN.STATE_AR[CN.consentOf(s, i.memberId, 'self', CN.categoryOfPurpose(i.purpose)).state]}</span><button className="chip" onClick={() => ui.sheet({ title: 'موافقات الواتساب — ' + p.name, body: <ConsentPanel personId={i.memberId} /> })}>الموافقة</button></div>}
        {r.block && inviteLive(i) && <span className="tiny warnc">{r.block}</span>}
        {r.block && inviteLive(i) && /موافق|رافض|سحب/.test(r.block) && <span className="tiny mute" aria-label="بديل من غير واتساب">من غير واتساب: انسخ اللينك وسلّمه بنفسك، أو فعّل الحساب معاه في الكنيسة. الحساب والدخول للتطبيق مش بيتأثروا.</span>}
        {inviteLive(i) && <details><summary className="tiny">معاينة الرسالة</summary><pre className="tiny" style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{msg}</pre></details>}
        {inviteLive(i) && <div className="row wrap" style={{ gap: 6 }}>
          <button className="btn sm sec" onClick={async () => ui.toast(await copyText(msg) ? 'الرسالة اتنسخت' : 'النسخ مش متاح — انسخها من المعاينة', 'ok')}><Copy size={13} /> انسخ الرسالة</button>
          <button className="btn sm sec" onClick={async () => ui.toast(await copyText(inviteLink(i)) ? 'اللينك اتنسخ' : 'النسخ مش متاح', 'ok')}><Link2 size={13} /> انسخ اللينك</button>
          {r.phone && !r.block && <a className="btn sm sec" href={`https://wa.me/${o.waCountryCode.replace('+', '')}${r.phone.replace(/^0/, '')}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" onClick={(e) => { const x = st.markShared(i.id, rcp[i.id]); if (!x.ok) { e.preventDefault(); ui.toast(x.msg, 'err') } }}>مشاركة واتساب</a>}
          <button className="btn sm sec" onClick={() => nav.go('x-activate', i.token)}>افتح لينك التفعيل (معاينة)</button>
          <AsyncButton className="btn sm danger" busy="بنلغي" onRun={() => st.revokeInvite(i.id)} onDone={(x) => ui.toast(x.msg, x.ok ? 'ok' : 'err')}>إلغاء اللينك</AsyncButton>
        </div>}
        {m && ['expired', 'revoked', 'failed'].includes(i.status) && <AsyncButton className="btn sm sec" busy="بنجهّز" onRun={() => st.provisionAccounts([i.memberId], true)} onDone={(x) => ui.toast(x.msg, x.ok ? 'ok' : 'err')}>لينك جديد</AsyncButton>}
      </div> })}</div>}
  </div></>
}
function TemplateForm({ t }: { t: { id: string; label: string; text: string } }) {
  const st = useStore(); const ui = useUI(); const [x, setX] = useState(t)
  return <div className="stack"><Field label="اسم القالب" id="tp-l"><input id="tp-l" className="input" value={x.label} onChange={(e) => setX({ ...x, label: e.target.value })} /></Field>
    <Field label="النص" id="tp-t" hint="{name} {link} {username} {expires} {church} {android} {ios}"><textarea id="tp-t" className="input" rows={7} value={x.text} onChange={(e) => setX({ ...x, text: e.target.value })} /></Field>
    <AsyncButton className="btn pri block" busy="بنحفظ" onRun={() => st.saveTemplate(x)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ القالب</AsyncButton></div>
}

/* ===================== exports ===================== */
function Exports() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId)
  const [ds, setDs] = useState<Dataset>('members'); const [fam, setFam] = useState(''); const [cls, setCls] = useState('')
  const defs = DATASETS[ds].fields as readonly { id: string; label: string; sensitive?: boolean }[]
  const [fields, setFields] = useState<string[]>(defs.filter((f) => !f.sensitive).map((f) => f.id))
  const [fmt, setFmt] = useState<'csv' | 'xlsx' | 'json' | 'print'>('csv'); const [printing, setPrinting] = useState(false)
  const [mem, setMem] = useState(''); const [stat, setStat] = useState('')
  const canJson = hasPerm(s, 'data.import') && hasPerm(s, 'export.data') // D61
  const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const ex = buildExport(s, ds, { familyId: fam || undefined, classId: cls || undefined, from: from || undefined, to: to || undefined, memberId: mem || undefined, status: stat || undefined }, fields)
  const memOpts = s.members.filter((m) => m.active !== false && (sc.all || sc.classes.includes(m.classId)) && (!cls || m.classId === cls) && (!fam || R.familyOfClass(s, m.classId) === fam))
  const canSens = hasPerm(s, 'export.sensitive')
  const text = fmt === 'json' ? JSON.stringify(ex.rows.map((r) => Object.fromEntries(ex.cols.map((c) => [c.label, r[c.id] ?? '']))), null, 2) : DF.toCSV(ex.rows, ex.cols)
  const name = `token-${ds}-${R.localISO(new Date()).slice(0, 10)}.${fmt === 'json' ? 'json' : fmt === 'xlsx' ? 'xlsx' : 'csv'}`
  const go = async (how: 'file' | 'copy') => {
    if (fmt === 'json' && !canJson) { ui.toast('JSON للنقل التقني بس — محتاج صلاحية نقل البيانات', 'err'); return }
    const lg = st.logExport(ds, ex.rows.length, ex.sensitive, how === 'copy' ? 'نسخ ' + fmt : fmt); if (!lg.ok) { ui.toast(lg.msg, 'err'); return }
    if (fmt === 'print') { setPrinting(true); setTimeout(() => { try { window.print() } catch { /* */ } }, 300); return }
    if (how === 'copy') { ui.toast(await copyText(text) ? `اتنسخ ${ex.rows.length} سطر — الصقه في أي برنامج` : 'النسخ مش متاح في المتصفح ده', 'ok'); return }
    const data = fmt === 'xlsx' ? new Blob([XL.buildXlsx(DATASETS[ds].label, ex.cols.map((c) => c.label), ex.rows.map((r) => ex.cols.map((c) => r[c.id] ?? '')))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }) : text
    const r = await saveFile(name, data, fmt === 'json' ? 'application/json' : fmt === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv')
    ui.toast(r === 'saved' || r === 'link' ? 'الملف اتحفظ' : r === 'declined' ? 'اتلغى الحفظ' : 'الحفظ مش متاح هنا — استخدم «انسخ»', r === 'failed' ? 'err' : 'ok')
  }
  if (printing) return <div className="print-sheet"><div className="no-print row" style={{ gap: 6, padding: 10 }}><button className="btn sm sec" onClick={() => setPrinting(false)}>رجوع</button><button className="btn sm pri" onClick={() => window.print()}><Printer size={14} /> اطبع / حفظ PDF</button></div>
    <h2>{DATASETS[ds].label}</h2><p className="tiny">{s.org.church.name} — {R.localISO(new Date()).replace('T', ' ').slice(0, 16)} — {sName(s, s.userId)}</p>
    <table><thead><tr>{ex.cols.map((c) => <th key={c.id}>{c.label}</th>)}</tr></thead><tbody>{ex.rows.map((r, i) => <tr key={i}>{ex.cols.map((c) => <td key={c.id}>{String(r[c.id] ?? '')}</td>)}</tr>)}</tbody></table></div>
  return <><TopBar title="التصدير" back sub="أدلة وتقارير" /><div className="scroll-area stack">
    <Field label="البيانات" id="ex-d"><select id="ex-d" className="input" value={ds} onChange={(e) => { const v = e.target.value as Dataset; setDs(v); setFields((DATASETS[v].fields as readonly { id: string; sensitive?: boolean }[]).filter((f) => !f.sensitive).map((f) => f.id)) }}>{(Object.keys(DATASETS) as Dataset[]).filter((k) => !DATASETS[k].perm || hasPerm(s, DATASETS[k].perm!)).map((k) => <option key={k} value={k}>{DATASETS[k].label}</option>)}</select></Field>
    {DATASETS[ds].dated && <div className="row" style={{ gap: 6 }}><Field label="من تاريخ" id="ex-from"><input id="ex-from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="لحد تاريخ" id="ex-to"><input id="ex-to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></Field></div>}
    {ex.denied && <Warn tone="err">البيانات دي محتاجة صلاحية مش عندك.</Warn>}
    <div className="row" style={{ gap: 6 }}><select className="input" aria-label="الأسرة" value={fam} onChange={(e) => { setFam(e.target.value); setCls('') }}><option value="">كل الأسر في نطاقك</option>{sc.families.map((f) => <option key={f} value={f}>{R.familyName(s, f)}</option>)}</select>
      <select className="input" aria-label="الفصل" value={cls} onChange={(e) => setCls(e.target.value)}><option value="">كل الفصول</option>{s.classes.filter((c) => !c.archived && (sc.all || sc.classes.includes(c.id)) && (!fam || c.familyId === fam)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
    <b className="tiny">الحقول</b>
    <div className="row wrap" style={{ gap: 10 }}>{defs.map((f) => <label key={f.id} className="row tiny" style={{ gap: 4 }}><input type="checkbox" aria-label={'حقل ' + f.label} disabled={!!f.sensitive && !canSens} checked={fields.includes(f.id)} onChange={() => setFields(fields.includes(f.id) ? fields.filter((x) => x !== f.id) : [...fields, f.id])} /> {f.label}{f.sensitive ? ' 🔒' : ''}</label>)}</div>
    {ex.sensitive && <Warn>التصدير فيه بيانات حساسة وهيتسجل في سجل التدقيق. احفظ الملف في مكان آمن ومتشاركهوش.</Warn>}
    <div className="row" style={{ gap: 6 }}><select className="input" aria-label="المخدوم" value={mem} onChange={(e) => setMem(e.target.value)}><option value="">كل المخدومين</option>{memOpts.slice(0, 400).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
      {ex.statuses.length > 0 && <select className="input" aria-label="الحالة" value={stat} onChange={(e) => setStat(e.target.value)}><option value="">كل الحالات</option>{ex.statuses.map((x) => <option key={x} value={x}>{x}</option>)}</select>}</div>
    <Seg label="الصيغة" value={fmt} onChange={setFmt} items={[{ id: 'csv', label: 'CSV' }, { id: 'xlsx', label: 'Excel ‎(.xlsx)' }, { id: 'print', label: 'طباعة / PDF من المتصفح' }, ...(canJson ? [{ id: 'json' as const, label: 'JSON (نقل تقني)' }] : [])]} />
    <span className="tiny mute">{fmt === 'csv' ? 'CSV: نص مفصول بفواصل — بيفتح في Excel لكنه مش ملف Excel.' : fmt === 'xlsx' ? 'ملف Excel حقيقي (.xlsx) — كل الخلايا نص أو أرقام، مفيش معادلات.' : fmt === 'print' ? 'مفيش ملف PDF متولد في النموذج: بتفتح صفحة طباعة وتختار «حفظ كـ PDF» من المتصفح. ملف PDF متولد هيبقى من السيرفر في الإنتاج.' : 'JSON للنقل التقني لقاعدة البيانات — للمسؤولين عن نقل البيانات بس.'}</span>
    <Section title={`معاينة (${ex.rows.length} سطر — الملف فيه كل السطور)`}><div className="card" style={{ overflowX: 'auto' }}><table className="ex-tbl"><thead><tr>{ex.cols.map((c) => <th key={c.id}>{c.label}</th>)}</tr></thead><tbody>{ex.rows.slice(0, 8).map((r, i) => <tr key={i}>{ex.cols.map((c) => <td key={c.id}>{String(r[c.id] ?? '')}</td>)}</tr>)}</tbody></table></div></Section>
    <div className="row" style={{ gap: 6 }}>
      <button className="btn pri grow" disabled={!ex.cols.length || !ex.rows.length} onClick={() => go('file')}>{fmt === 'print' ? <><Printer size={15} /> اعرض للطباعة</> : <><Download size={15} /> {fmt === 'json' ? 'حفظ JSON' : fmt === 'xlsx' ? 'حفظ Excel' : 'حفظ CSV'}</>}</button>
      {fmt !== 'print' && fmt !== 'xlsx' && <button className="btn sec grow" disabled={!ex.cols.length || !ex.rows.length} onClick={() => go('copy')}><Copy size={15} /> انسخ</button>}
    </div>
    <p className="tiny mute">{inArtifact() ? 'جوه عارض Claude الحفظ بيطلب تأكيدك؛ لو مش متاح استخدم «انسخ».' : 'الملف بيتحفظ على جهازك مباشرة.'} مفيش كلمات سر في أي تصدير.</p>
  </div></>
}

/* ===================== notifications & devices ===================== */
function Devices() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const mine = s.devices.filter((d) => d.userId === s.userId)
  const cur = mine.find((d) => d.current && !d.loggedOut)
  const p = prefsOf(s, s.userId)
  const [banner, setBanner] = useState<{ lock?: string; text?: string } | null>(null)
  const test = (mode: 'foreground' | 'background') => { const r = st.testNotify('tokens', mode, s.role === 'member' ? 'm-wallet' : 'x-notices'); if (!r.ok) { ui.toast(r.msg, 'err'); return } setBanner(mode === 'foreground' ? { text: 'وصلك إشعار جوه التطبيق' } : { lock: r.data.lock }) }
  return <><TopBar title="الإشعارات والأجهزة" back /><div className="scroll-area stack"><InstallButton className="btn sec" label="ثبّت توكن على الجهاز ده" />
    {!cur ? <div className="card stack"><b className="small">الجهاز ده مش متسجل للإشعارات</b><AsyncButton className="btn pri" busy="بنسجّل" onRun={() => st.registerDevice('الجهاز ده (المعاينة)', 'web')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><Smartphone size={15} /> سجّل الجهاز ده</AsyncButton></div>
      : <div className="card stack" style={{ gap: 6 }}>
        <div className="row between"><b className="small">{cur.name}</b><Badge tone={cur.permission === 'granted' ? 'ok' : cur.permission === 'denied' ? 'err' : 'warn'}>{cur.permission === 'granted' ? 'مسموح' : cur.permission === 'denied' ? 'مرفوض' : 'لسه ما اتسألش'}</Badge></div>
        {cur.permission === 'default' && <div className="card stack" role="dialog" aria-label="طلب إذن الإشعارات"><span className="small">«توكن» عايز يبعتلك إشعارات بالتوكن والحجوزات والمسابقات</span><span className="tiny mute">محاكاة لنافذة الإذن</span><div className="row" style={{ gap: 6 }}><AsyncButton className="btn sm pri" busy="…" onRun={() => st.setPermission(cur.id, 'granted')} onDone={(r) => ui.toast(r.msg, 'ok')}>اسمح</AsyncButton><AsyncButton className="btn sm sec" busy="…" onRun={() => st.setPermission(cur.id, 'denied')} onDone={(r) => ui.toast(r.msg, 'ok')}>متسمحش</AsyncButton></div></div>}
        {cur.permission === 'denied' && <Warn>الإشعارات مقفولة على الجهاز ده. هتلاقي كل حاجة في مركز الإشعارات جوه التطبيق، وتقدر تفتحها من إعدادات الجهاز. <button className="chip" onClick={() => st.setPermission(cur.id, 'granted')}>محاكاة: فتحتها من الإعدادات</button></Warn>}
        <div className="row wrap" style={{ gap: 6 }}><button className="btn sm sec" onClick={() => test('foreground')}>جرّب إشعار والتطبيق مفتوح</button><button className="btn sm sec" onClick={() => test('background')}>جرّب إشعار والتطبيق مقفول</button></div>
        {banner?.text && <div className="notif-banner" role="status" onClick={() => { const r = st.openDeepLink(s.role === 'member' ? 'm-wallet' : 'x-notices'); if (r.ok) nav.go(r.data); else ui.toast(r.msg, 'err') }}><Bell size={14} /> {banner.text} — اضغط تفتح</div>}
        {banner?.lock && <div className="lock-screen" role="status"><span className="tiny">شاشة القفل (محاكاة)</span><b className="small">{banner.lock}</b></div>}
      </div>}
    <Section title="التفضيلات"><div className="card stack" style={{ gap: 8 }}>
      {CATS.map((c) => <div key={c.id} className="row between"><span className="small">{c.label}{c.sensitive ? ' 🔒' : ''}</span><Switch label={'إشعارات ' + c.label} on={catOn(p, c.id)} onChange={(v) => st.setNotifPrefs({ cats: { [c.id]: v } })} /></div>)}
      <div className="row between"><span className="small">صوت الإشعار</span><Switch label="صوت الإشعار" on={p.sound} onChange={(v) => st.setNotifPrefs({ sound: v })} /></div>
      <Seg label="المعاينة على شاشة القفل" value={p.preview} onChange={(v) => st.setNotifPrefs({ preview: v })} items={[{ id: 'hidden', label: 'من غير تفاصيل' }, { id: 'full', label: 'بالتفاصيل' }]} />
      <span className="tiny mute">الدفع والافتقاد بيظهروا على شاشة القفل من غير تفاصيل دايمًا.</span>
    </div></Section>
    <Section title="الأجهزة المتسجلة">{mine.length ? <div className="list">{mine.map((d) => <Row key={d.id} icon={<Smartphone size={16} />} title={d.name + (d.current ? ' (ده)' : '')} sub={`${d.platform} — آخر ظهور ${d.lastSeen.replace('T', ' ').slice(0, 16)}${d.loggedOut ? ' — اتعمل خروج' : ''}`} end={!d.loggedOut ? <AsyncButton className="btn sm sec" busy="…" onRun={() => st.logoutDevice(d.id)} onDone={(r) => ui.toast(r.msg, 'ok')}><LogOut size={13} /> خروج</AsyncButton> : undefined} />)}</div> : <p className="tiny mute">مفيش أجهزة</p>}
      <AsyncButton className="btn sm sec" busy="…" onRun={() => st.registerDevice('موبايل تاني (تجريبي)', 'android', true)} onDone={(r) => ui.toast(r.msg, 'ok')}>محاكاة: دخول من جهاز تاني</AsyncButton>
    </Section>
    <p className="tiny mute">الروابط اللي جوه الإشعارات بتتأكد من صلاحيتك وقت ما تفتحها. في التطبيق الحقيقي الإشعارات بتتبعت من السيرفر (FCM/APNs).</p>
  </div></>
}

/* ===================== app updates ===================== */
function Updates() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const c = s.client; const u = c.update; const rel = s.releases.find((r) => r.id === u.releaseId)
  const timer = useRef<number>(0)
  const download = (fail = false) => { let p = 0; window.clearInterval(timer.current); timer.current = window.setInterval(() => { p += 20; if (fail && p >= 60) { window.clearInterval(timer.current); st.downloadUpdate(p, true); return } st.downloadUpdate(p); if (p >= 100) window.clearInterval(timer.current) }, 350) }
  const history = s.releases.filter((r) => r.status === 'released' || r.status === 'rolling')
  return <><TopBar title="تحديث التطبيق" back /><div className="scroll-area stack">
    <div className="card stack" style={{ gap: 4 }}><span className="small">النسخة على الجهاز (محاكاة): <b>{c.version}</b>{c.patch ? ` + تحديث سريع ${c.patch}` : ''}</span><span className="tiny mute">نسخة المعاينة نفسها {APP_VERSION}</span></div>
    <Blockers />
    {u.state === 'store_required' ? <div className="lv-center"><AlertTriangle size={40} className="warnc" /><b>لازم تحدّث التطبيق من المتجر</b>{u.urgent && <span className="small errc"><b>تحديث أمني مطلوب</b> — مينفعش يتأجل. الحاجات اللي مستنية مزامنة محفوظة على الجهاز.</span>}<span className="small">النسخة دي قديمة ومبقتش مدعومة{rel?.minVersion ? ` (أقل نسخة ${rel.minVersion})` : ''}.</span><button className="btn pri">افتح المتجر (تجريبي)</button><span className="tiny mute">في المعاينة تقدر ترجع من الزرار تحت.</span><button className="chip" onClick={() => st.checkUpdate()}>تحقق تاني</button></div> : <>
      {u.state === 'idle' && <span className="small">اضغط «تحقق» تشوف لو فيه تحديث.</span>}
      {u.state === 'none' && <Warn tone="ok">{u.completed ? <>التحديث اتطبق بنجاح ({u.completed}). إنت على آخر نسخة.</> : 'إنت على آخر نسخة.'}</Warn>}
      {u.state === 'offline' && <Warn><WifiOff size={14} /> مفيش إنترنت — مقدرناش نتحقق من التحديثات. التطبيق شغال عادي والتحقق هيتعاد لما النت يرجع. <button className="chip" onClick={() => st.checkUpdate()}>أعد المحاولة</button></Warn>}
      {u.state === 'available' && rel && <div className="card stack" style={{ gap: 6 }}><b className="small">{rel.kind === 'patch' ? 'تحديث سريع متاح' : `نسخة ${rel.version} في المتجر`}{rel.kind === 'store' && !rel.mandatory ? ' (اختياري)' : ''}</b><span className="tiny">{rel.notes}</span>{rel.kind === 'patch' ? <div className="row" style={{ gap: 6 }}><button className="btn sm pri" onClick={() => download()}>نزّل التحديث</button><button className="btn sm sec" onClick={() => download(true)}>محاكاة: تحميل يفشل</button></div> : <button className="btn sm pri">افتح المتجر (تجريبي)</button>}{!rel.mandatory && rel.urgency !== 'security' && <AsyncButton className="btn sm ghost" busy="…" onRun={() => st.skipUpdate()} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>بعدين</AsyncButton>}</div>}
      {u.state === 'downloading' && <div className="card stack"><span className="small">بننزّل التحديث… {u.progress}%</span><div className="lv-bar"><i style={{ width: u.progress + '%' }} /></div><span className="tiny mute">تقدر تكمّل استخدام التطبيق عادي.</span></div>}
      {u.state === 'ready' && <div className="card stack"><b className="small">التحديث جاهز — محتاج إعادة تشغيل</b><span className="tiny">هيتطبق لما التطبيق يتقفل ويتفتح. مش هنقاطعك وإنت في مسابقة أو حضور أو دفع أو فورم مش محفوظ.</span><AsyncButton className="btn sm pri" busy="بنعيد التشغيل" onRun={() => st.applyUpdate()} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><RefreshCw size={14} /> أعد التشغيل دلوقتي</AsyncButton></div>}
      {u.state === 'deferred' && <div className="card stack"><Warn tone="info">{u.deferredWhy} — التحديث هيتطبق بعد ما تخلص.</Warn><AsyncButton className="btn sm sec" busy="…" onRun={() => { st.setBusy(''); return st.downloadUpdate(100) }} onDone={() => undefined}>محاكاة: خلصت</AsyncButton></div>}
      {u.state === 'failed' && <Warn>{u.error ?? 'التحديث فشل'}. <button className="chip" onClick={() => st.checkUpdate()}>أعد المحاولة</button></Warn>}
      <div className="row wrap" style={{ gap: 6 }}><AsyncButton className="btn sec" busy="بنتحقق" onRun={() => st.checkUpdate()} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><RefreshCw size={15} /> تحقق من التحديثات</AsyncButton><button className="chip" onClick={() => st.checkUpdate(true)}>محاكاة: التحقق يفشل</button><button className="chip" onClick={() => st.checkUpdate(false, true)}>محاكاة: من غير نت</button></div>
      <div className="row wrap" style={{ gap: 6 }}><span className="tiny mute">محاكاة إنك في نص حاجة:</span>{['إنت في نص عملية دفع', 'إنت بتسجل حضور', 'عندك فورم مش محفوظ'].map((w) => <button key={w} className="chip" aria-pressed={s.prefs.busy === w} onClick={() => st.setBusy(s.prefs.busy === w ? '' : w)}>{w}</button>)}</div>
    </>}
    <Section title="سجل الإصدارات"><div className="list">{history.map((r) => <Row key={r.id} icon={<Rocket size={16} />} title={`${r.version}${r.kind === 'patch' ? ' — تحديث سريع' : ''}`} sub={r.notes} end={<span className="tiny mute">{r.at.slice(0, 10)}</span>} />)}</div></Section>
    {hasPerm(s, 'releases.manage') && <button className="btn sec block" onClick={() => nav.go('k-versions')}>إدارة الإصدارات (تقني)</button>}
    <p className="tiny mute">في التطبيق الحقيقي التحديثات السريعة بتوصل بـ Shorebird لكود Dart بس، والتغييرات الكبيرة بتنزل من المتجر.</p>
  </div></>
}
function Decisions() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [f, setF] = useState<'all' | PO.DecisionStatus>('all')
  const me = s.staff.find((x) => x.id === s.userId); const canAnswer = !!me?.general
  const list = PO.DECISIONS.filter((d) => f === 'all' || d.status === f)
  const answered = PO.DECISIONS.filter((d) => s.poDecisions?.[d.id]?.length).length
  const respond = (d: PO.Decision, choice: PO.Choice) => {
    if (choice === 'approve') return ui.confirm({ title: `موافقة تجريبية على «${d.title}»؟`, body: 'هتتسجل كرد تجريبي جوه المعاينة. مش اعتماد نهائي ومش هتغيّر سلوك التطبيق.', ok: 'سجّل الموافقة', onOk: () => { const r = st.decidePO(d.id, 'approve', ''); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })
    ui.sheet({ title: choice === 'reject' ? `رفض «${d.title}»` : `طلب تعديل «${d.title}»`, body: <PoNote onSave={(n) => { const r = st.decidePO(d.id, choice, n); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }} label={choice === 'reject' ? 'سبب الرفض' : 'التعديل المطلوب'} /> })
  }
  return <><TopBar title="مركز قرارات صاحب المنتج" back sub={`${PO.DECISIONS.length} قرار — ${answered} عليه رد تجريبي`} /><div className="scroll-area stack">
    <Warn tone="info"><b>ردود تجريبية بس.</b> أي موافقة هنا بتتسجل جوه المعاينة ومبتغيّرش سلوك التطبيق. الاعتماد النهائي بيكون من صاحب المنتج برا التطبيق، ومفيش حاجة هنا اسمها «معتمد نهائيًا».</Warn>
    <span className="tiny">«اختاره صاحب المنتج للنموذج» معناه إن صاحب المنتج اختار السلوك ده للنموذج في 0.13 — مش موافقة على الشكل النهائي ولا بداية للإنتاج.</span>
    <Chips label="الحالة" value={f} onChange={(v) => setF(v as typeof f)} items={[{ id: 'all', label: 'الكل' }, ...(Object.keys(PO.STATUS_AR) as PO.DecisionStatus[]).map((k) => ({ id: k, label: PO.STATUS_AR[k] }))]} />
    {list.map((d) => { const h = s.poDecisions?.[d.id] ?? []; const last = h[0]
      return <div key={d.id} className="card stack" style={{ gap: 6 }} aria-label={'قرار ' + d.id}>
        <b>{d.title}</b><div className="row" style={{ gap: 6 }}><Badge tone={d.status === 'selected' || d.status === 'approved' ? 'ok' : d.status === 'unresolved' ? 'warn' : d.status === 'production' ? 'info' : 'gold'}>{PO.STATUS_AR[d.status]}</Badge><span className="tiny mute">{d.id}</span></div>
        <span className="small">{d.explain}</span>
        <span className="small"><b>دلوقتي في المعاينة:</b> {d.current}</span>
        <span className="small"><b>البدائل:</b> {d.alternatives.join('، ')}</span>
        <span className="small"><b>المقترح:</b> {d.recommended}</span>
        <span className="tiny mute"><b>التأثير:</b> {d.impact} · مرجع {d.doc}</span>
        {last && <Warn tone={last.choice === 'approve' ? 'ok' : 'info'}>آخر رد: <b>{PO.CHOICE_AR[last.choice]}</b> (تجريبي) — {sName(s, last.by)} {last.at.replace('T', ' ').slice(0, 16)}{last.note ? ` — ${last.note}` : ''}{h.length > 1 ? ` · ${h.length} ردود` : ''}</Warn>}
        {canAnswer && d.status !== 'production' ? <div className="row wrap" style={{ gap: 6 }}>
          <button className="btn sm pri" onClick={() => respond(d, 'approve')}>موافقة تجريبية</button>
          <button className="btn sm sec" onClick={() => respond(d, 'modify')}>طلب تعديل</button>
          <button className="btn sm ghost" onClick={() => respond(d, 'reject')}>رفض</button>
        </div> : <span className="tiny mute">{d.status === 'production' ? 'ده بيتقرر مع فريق التنفيذ بموافقة صاحب المنتج.' : 'الرد متاح لأمين عام الخدمة في المعاينة.'}</span>}
      </div> })}
  </div></>
}
function PoNote({ onSave, label }: { onSave: (n: string) => void; label: string }) {
  const [n, setN] = useState('')
  return <div className="stack"><Field label={label} id="po-n"><textarea id="po-n" className="input" rows={3} value={n} onChange={(e) => setN(e.target.value)} /></Field><button className="btn pri" disabled={n.trim().length < 5} onClick={() => onSave(n)}>سجّل</button></div>
}
function Blockers() {
  const st = useStore(); const [, setN] = useState(0)
  useEffect(() => { const h = setInterval(() => setN((n) => n + 1), 1000); return () => clearInterval(h) }, [])
  const why = st.busyNow().msg
  return why ? <Warn tone="info"><b>التحديث مستني:</b> {why}. مش هنعيد تشغيل التطبيق في النص — الحاجات المحفوظة والمستنية مش هتضيع.</Warn> : <span className="tiny mute">مفيش عملية مهمة شغالة دلوقتي — التحديث يقدر يتطبق.</span>
}
function Versions() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const [v, setV] = useState({ version: APP_VERSION, kind: 'patch' as 'patch' | 'store' | 'config', notes: '', mandatory: false, minVersion: '', platform: 'both' as 'android' | 'ios' | 'both', build: 1, env: 'staging' as 'staging' | 'production', urgency: 'ui' as 'security' | 'feature' | 'ui' })
  const rel = s.releases.filter((r) => r.status === 'released')
  const lastStore = (p: 'android' | 'ios') => rel.filter((r) => r.kind === 'store' && (r.platform ?? 'both') !== (p === 'android' ? 'ios' : 'android')).sort((a, b) => cmpVer(b.version, a.version))[0]
  const latest = rel.filter((r) => r.kind !== 'config').sort((a, b) => cmpVer(b.version, a.version))[0]
  const minV = [OS.opsOf(s.config).minSupportedVersion, ...rel.map((r) => r.minVersion).filter(Boolean) as string[]].sort((a, b) => cmpVer(b, a))[0]
  return <><TopBar title="إدارة إصدارات التطبيق" back sub="صلاحية تقنية منفصلة عن الإدارة" /><div className="scroll-area stack">
    <div className="card stack" style={{ gap: 4 }} aria-label="ملخص الإصدارات">
      <span className="small">Android الحالي: <b>{lastStore('android')?.version ?? '—'}</b>{lastStore('android') ? ` (${lastStore('android')!.at.slice(0, 10)})` : ''} · iOS الحالي: <b>{lastStore('ios')?.version ?? '—'}</b>{lastStore('ios') ? ` (${lastStore('ios')!.at.slice(0, 10)})` : ''}</span>
      <span className="small">النسخة على الجهاز (محاكاة) {s.client.version}{s.client.patch ? ` + تحديث سريع ${s.client.patch}` : ''} · آخر نسخة مدعومة {latest?.version ?? '—'} · أقل نسخة مدعومة {minV}</span>
      <span className="tiny mute">نشر التحديثات الحقيقي وتوقيع المتاجر والأتمتة مؤجلين لمرحلة الإنتاج — كل الإجراءات هنا محاكاة.</span>
    </div>
    <Warn tone="info">الصلاحية دي مش جزء من أي دور — بتتدّى فرديًا لمسؤول تقني. أمناء الخدمة مش بيديروا الإصدارات.</Warn>
    <div className="card stack">
      <div className="row" style={{ gap: 6 }}><Field label="النسخة" id="vr-v"><input id="vr-v" className="input" value={v.version} onChange={(e) => setV({ ...v, version: e.target.value })} /></Field><Seg label="النوع" value={v.kind} onChange={(k) => setV({ ...v, kind: k })} items={[{ id: 'patch', label: 'تحديث سريع' }, { id: 'store', label: 'متجر' }, { id: 'config', label: 'إعدادات السيرفر' }]} /></div>
      <span className="tiny mute">{v.kind === 'patch' ? 'تحديث سريع (Shorebird) لكود Dart بس — مش لأي تغيير native أو محرك Flutter.' : v.kind === 'store' ? 'نسخة جديدة على Google Play / App Store — لازمة للتغييرات الكبيرة.' : 'تغيير إعدادات من السيرفر من غير أي تحديث للتطبيق.'}</span>
      <Field label="ملاحظات" id="vr-n"><input id="vr-n" className="input" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></Field>
      <div className="row wrap" style={{ gap: 6 }}>
        <label className="field"><span className="label">المنصة</span><select id="vr-p" className="input" value={v.platform} onChange={(e) => setV({ ...v, platform: e.target.value as typeof v.platform })}><option value="both">Android + iOS</option><option value="android">Android</option><option value="ios">iOS</option></select></label>
        <Field label="رقم البناء" id="vr-b"><input id="vr-b" type="number" min={1} className="input num" value={v.build} onChange={(e) => setV({ ...v, build: +e.target.value })} /></Field>
        <label className="field"><span className="label">البيئة</span><select id="vr-e" className="input" value={v.env} onChange={(e) => setV({ ...v, env: e.target.value as typeof v.env })}><option value="staging">تجريبي (staging)</option><option value="production">إنتاج</option></select></label>
        <label className="field"><span className="label">النوع</span><select id="vr-u" className="input" value={v.urgency} onChange={(e) => setV({ ...v, urgency: e.target.value as typeof v.urgency })}><option value="ui">شكل/واجهة (اختياري)</option><option value="feature">ميزة (اختياري)</option><option value="security">أمني (أقل نسخة إجبارية)</option></select></label>
      </div>
      {v.kind === 'store' && <><div className="row between"><span className="small">إجباري</span><Switch label="إجباري" on={v.mandatory} onChange={(x) => setV({ ...v, mandatory: x })} /></div><Field label="أقل نسخة مدعومة (اختياري)" id="vr-m"><input id="vr-m" className="input" value={v.minVersion} onChange={(e) => setV({ ...v, minVersion: e.target.value })} placeholder="0.9.0" /></Field></>}
      <AsyncButton className="btn pri" busy="بنحفظ" onRun={() => st.saveRelease(v)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>اعمل الإصدار (مسودة)</AsyncButton>
    </div>
    <div className="list">{s.releases.map((r) => <div key={r.id} className="li stack" style={{ alignItems: 'stretch', gap: 4 }}>
      <div className="row between"><b className="small">{r.version} {r.kind === 'patch' ? '— سريع' : r.kind === 'config' ? '— إعدادات سيرفر' : '— متجر'}{r.mandatory ? ' — إجباري' : ''}{r.minVersion ? ` — أقل نسخة ${r.minVersion}` : ''}</b><Badge tone={r.status === 'released' ? 'ok' : r.status === 'rolling' ? 'gold' : r.status === 'rolled_back' ? 'err' : 'mute'}>{{ draft: 'مسودة', rolling: `تدريجي ${r.rollout}%`, released: 'منشور', rolled_back: 'اتسحب' }[r.status]}</Badge></div>
      <span className="tiny">{r.notes}</span>
      <span className="tiny mute">{({ android: 'Android', ios: 'iOS', both: 'Android + iOS' } as Record<string, string>)[r.platform ?? 'both']} · بناء {r.build ?? '—'} · {r.at.slice(0, 10)} · {r.kind === 'patch' ? 'تحديث سريع ' + (r.id.split('-p')[1] ?? '') : 'متجر'} · {r.env === 'production' ? 'إنتاج' : 'تجريبي'} · {({ security: 'أمني', feature: 'ميزة', ui: 'واجهة' } as Record<string, string>)[r.urgency ?? 'feature']} · توزيع {r.rollout}%</span>
      <div className="row wrap" style={{ gap: 6 }}>{r.status === 'draft' && <AsyncButton className="btn sm sec" busy="…" onRun={() => st.setReleaseStatus(r.id, 'rolling', 25)} onDone={(x) => ui.toast(x.msg, 'ok')}>انشر لـ 25%</AsyncButton>}{r.status !== 'released' && <AsyncButton className="btn sm sec" busy="…" onRun={() => st.setReleaseStatus(r.id, 'released')} onDone={(x) => ui.toast(x.msg, 'ok')}>انشر للكل</AsyncButton>}{r.status !== 'rolled_back' && r.status !== 'draft' && <AsyncButton className="btn sm danger" busy="…" onRun={() => st.setReleaseStatus(r.id, 'rolled_back')} onDone={(x) => ui.toast(x.msg, 'ok')}>اسحب</AsyncButton>}</div>
    </div>)}</div>
    <p className="tiny mute">أي تغيير هنا بيتسجل في سجل التدقيق. {cmpVer(APP_VERSION, '0.0.0') > 0 ? '' : ''}</p>
  </div></>
}

export const OpsScreens = {
  'k-data': () => <DataCenter />, 'k-invites': () => <Invites />, 'k-export': () => <Exports />,
  'k-visit': ({ param }: { param?: string }) => <Visit key={param} param={param} />, 'k-versions': () => <Versions />,
  'k-decisions': () => <Decisions />, 'x-devices': () => <Devices />, 'x-updates': () => <Updates />, 'x-address': () => <MyAddress />,
}
void FileJson; void IconTile; void Database

/* 0.14 design closure screens: settings centre (§100), organisational locations with the map picker (§90),
   organisational bulk import (§93/§94) and WhatsApp consent (§97). Fictional data and a simulated map only. */
import { useEffect, useMemo, useState } from 'react'
import { MapPin, LocateFixed, Search, Settings2, RotateCcw, Building2, CalendarDays, Users, WifiOff, Upload } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as M from '../engine/map'
import * as OS from '../engine/opsset'
import * as OI from '../engine/orgimport'
import * as DF from '../engine/datafix'
import * as CN from '../engine/consent'
import { hasPerm } from '../store-comp'
import { CATS } from '../store-ops'
import { locBlock, LOC_KIND_AR, type LocKind } from '../store-ops2'
import { MapSim } from './ops'
import type { Loc } from '../types'

/* ===================== §100 settings centre ===================== */
function SettingsCenter() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId); const canEdit = sc.general && hasPerm(s, 'rules.configure')
  const cur = OS.opsOf(s.config)
  const [sec, setSec] = useState<OS.SettingsSection>('addr')
  const [draft, setDraft] = useState<OS.OpsSettings>(cur)
  useEffect(() => { setDraft(OS.opsOf(s.config)) }, [sec, s.config])
  const def = OS.SECTIONS.find((x) => x.id === sec)!
  const changed = def.keys.filter((k) => JSON.stringify(cur[k]) !== JSON.stringify(draft[k]))
  const errs = OS.validateOps(draft)
  const set = <K extends keyof OS.OpsSettings>(k: K, v: OS.OpsSettings[K]) => setDraft({ ...draft, [k]: v })
  const hist = s.audit.filter((a) => a.action.startsWith('إعدادات التشغيل')).slice(0, 6)
  const lbl = (k: keyof OS.OpsSettings, title: string) => <div className="row between"><b className="small">{title}</b>{JSON.stringify(draft[k]) !== JSON.stringify(OS.DEFAULT_OPS[k]) ? <span className="tiny mute">الافتراضي: {OS.showVal(k, OS.DEFAULT_OPS[k])}</span> : <Badge tone="mute">افتراضي</Badge>}</div>
  const multi = <T extends string>(k: keyof OS.OpsSettings, items: { id: T; label: string }[]) => { const v = draft[k] as unknown as T[]; return <div className="row wrap" style={{ gap: 6 }}>{items.map((it) => <label key={it.id} className="chip" style={{ gap: 4 }}><input type="checkbox" disabled={!canEdit} aria-label={it.label} checked={v.includes(it.id)} onChange={() => set(k, (v.includes(it.id) ? v.filter((x) => x !== it.id) : [...v, it.id]) as never)} />{it.label}</label>)}</div> }
  const num = (k: keyof OS.OpsSettings, title: string, hint: string) => <div className="stack" style={{ gap: 4 }}>{lbl(k, title)}<input type="number" className="input num" aria-label={title} disabled={!canEdit} value={draft[k] as number} onChange={(e) => set(k, +e.target.value as never)} /><span className="tiny mute">{hint}</span></div>
  const sw = (k: keyof OS.OpsSettings, title: string, hint: string) => <div className="stack" style={{ gap: 4 }}>{lbl(k, title)}<div className="row between"><span className="tiny mute">{hint}</span><Switch label={title} on={draft[k] as boolean} onChange={(v) => canEdit && set(k, v as never)} /></div></div>
  const preview = () => {
    if (sec === 'addr') return `الحقول المطلوبة: ${OS.showVal('addrRequired', draft.addrRequired)}${draft.coordsOptional ? ' — الموقع على الخريطة اختياري' : ' — الموقع على الخريطة مطلوب'}`
    if (sec === 'maps') return `${Object.keys(draft.geo).length} محافظة في القوائم — لصق اللينك ${draft.mapsLinks ? 'مسموح' : 'مقفول'} — الموقع الحالي ${draft.mapsCurrentLocation ? 'بإذن المستخدم' : 'مقفول'}`
    if (sec === 'import') return `المصادر: ${draft.importSources.map((x) => ({ db: 'قاعدة البيانات الحالية', csv: 'CSV', json: 'JSON' }[x])).join('، ')}`
    if (sec === 'accounts') return 'مثال: ' + (OS.usernameFor({ pattern: draft.userPattern, prefix: draft.userPrefix, first: 'مينا جرجس', memberId: 'm-c4-3', custom: 'mina.g' }, () => false, 1042) ?? '—')
    if (sec === 'invites') return `لينك التفعيل بيخلص بعد ${draft.activationHours} ساعة — إعادة الإرسال لحد ${draft.resendMax} مرة وبين كل مرة ${draft.resendCooldownHours} ساعة`
    if (sec === 'whatsapp') return `الرقم هيتبعت كده: ${draft.waCountryCode} 10 1234 5678 — المستلم الافتراضي: ${OS.showVal('waDefaultRecipient', draft.waDefaultRecipient)}' — الموافقة المتسجلة إجبارية (D64)'`
    if (sec === 'templates') return draft.templatesGeneralOnly ? 'أمين عام الخدمة بس اللي بيعتمد ويعدّل القوالب' : 'أمناء الأسر كمان يقدروا يعدّلوا القوالب'
    if (sec === 'push') return draft.pushLockPreview === 'hidden' ? 'على شاشة القفل: «توكن — عندك إشعار جديد»' : 'على شاشة القفل: عنوان الإشعار كامل (البيانات الحساسة بتفضل مخفية دايمًا)'
    if (sec === 'devices') return `لحد ${draft.maxDevices} أجهزة للحساب${draft.logoutRevokesPush ? ' — الخروج بيوقف إشعارات الجهاز' : ''}`
    return `التحديث الاختياري: ${OS.showVal('updateOptionalApply', draft.updateOptionalApply)} — تحقق كل ${draft.updateCheckHours} ساعة — أقل نسخة ${draft.minSupportedVersion}`
  }
  const save = () => ui.confirm({ title: `تحفظ ${changed.length} تعديل في «${def.title}»؟`, body: <ul style={{ margin: 0, paddingInlineStart: 18 }}>{changed.map((k) => <li key={k} className="small">{OS.showVal(k, cur[k])} ← {OS.showVal(k, draft[k])}</li>)}</ul>, ok: 'احفظ', onOk: () => { const r = st.saveOps(sec, Object.fromEntries(changed.map((k) => [k, draft[k]])) as Partial<OS.OpsSettings>); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })
  return <><TopBar title="إعدادات التشغيل والبيانات" back sub="العناوين، الخرائط، البيانات، الحسابات، الدعوات، الإشعارات، الأجهزة، الإصدارات" /><div className="scroll-area stack">
    {!canEdit && <Warn tone="info">الإعدادات دي عامة للكنيسة كلها وبيعدّلها أمين عام الخدمة. إنت شايفها للعلم بس.</Warn>}
    <Warn tone="info">مفيش مفاتيح API ولا أسرار بنية تحتية بتتخزن أو بتظهر هنا. الخريطة تجريبية والإرسال محاكاة.</Warn>
    <Chips label="القسم" value={sec} onChange={setSec} items={OS.SECTIONS.map((x) => ({ id: x.id, label: x.title }))} />
    <div className="card stack" aria-label={'قسم ' + def.title}>
      <b>{def.title}</b><span className="tiny">{def.desc}</span>
      {sec === 'addr' && <>{lbl('addrRequired', 'الحقول المطلوبة')}{multi('addrRequired', (Object.keys(OS.ADDR_LABEL) as OS.AddrField[]).map((f) => ({ id: f, label: OS.ADDR_LABEL[f] })))}
        {sw('coordsOptional', 'الإحداثيات اختيارية', 'العنوان النصي يتحفظ حتى لو مفيش موقع على الخريطة')}
        {lbl('addrAccess', 'مين يشوف عنوان المخدوم')}<Seg label="مين يشوف عنوان المخدوم" value={draft.addrAccess} onChange={(v) => canEdit && set('addrAccess', v)} items={[{ id: 'class_servants', label: 'خدام الفصل المسموح لهم' }, { id: 'family_admin_only', label: 'أمين الأسرة بس' }]} /></>}
      {sec === 'maps' && <>{sw('mapsLinks', 'لصق لينك خريطة', 'يقبل لينك Google Maps أو إحداثيات')}{sw('mapsCurrentLocation', 'الموقع الحالي بإذن', 'بيتطلب مرة واحدة لما المستخدم يدوس — مفيش تتبع')}
        {lbl('geo', 'قوائم المحافظات والأحياء')}<GeoEditor geo={draft.geo} disabled={!canEdit} onChange={(g) => set('geo', g)} /></>}
      {sec === 'import' && <>{lbl('importSources', 'المصادر المسموحة')}{multi('importSources', [{ id: 'db', label: 'قاعدة البيانات الحالية' }, { id: 'csv', label: 'CSV' }, { id: 'json', label: 'JSON' }])}
        {lbl('importDupPolicy', 'المكرر المحتمل')}<Seg label="المكرر المحتمل" value={draft.importDupPolicy} onChange={(v) => canEdit && set('importDupPolicy', v)} items={[{ id: 'skip', label: 'تجاهله' }, { id: 'create', label: 'اعمله برضه' }]} />
        {sw('importUpdateExisting', 'تحديث الموجودين', 'بالكود القديم بس، ومن غير ما يلمس الحساب أو المحفظة')}</>}
      {sec === 'accounts' && <>{lbl('userPattern', 'نمط اسم المستخدم')}<select className="input" aria-label="نمط اسم المستخدم" disabled={!canEdit} value={draft.userPattern} onChange={(e) => set('userPattern', e.target.value as OS.UserPattern)}>{(Object.keys(OS.PATTERN_AR) as OS.UserPattern[]).map((p) => <option key={p} value={p}>{OS.PATTERN_AR[p]}</option>)}</select>
        {lbl('userPrefix', 'البادئة')}<input className="input" aria-label="البادئة" disabled={!canEdit} value={draft.userPrefix} onChange={(e) => set('userPrefix', e.target.value)} /></>}
      {sec === 'invites' && <>{num('activationHours', 'صلاحية لينك التفعيل (ساعة)', 'نفس القيمة اللي في أمان الحسابات')}{num('resendMax', 'أقصى عدد لإعادة الإرسال', 'بعدها لازم لينك جديد')}{num('resendCooldownHours', 'مهلة بين كل إرسال (ساعة)', 'بتمنع تكرار الدعوة لنفس الشخص')}</>}
      {sec === 'whatsapp' && <>{lbl('waCountryCode', 'كود الدولة')}<input className="input" aria-label="كود الدولة" disabled={!canEdit} value={draft.waCountryCode} onChange={(e) => set('waCountryCode', e.target.value)} />
        <Warn tone="info">الموافقة المتسجلة من المستلم نفسه إجبارية لأي رسالة واتساب (D64). مفيش إعداد ولا صلاحية بتتجاوز الرفض أو السحب.</Warn>
        {lbl('waDefaultRecipient', 'المستلم الافتراضي')}<Seg label="المستلم الافتراضي" value={draft.waDefaultRecipient} onChange={(v) => canEdit && set('waDefaultRecipient', v)} items={[{ id: 'guardian', label: 'ولي الأمر' }, { id: 'member', label: 'المخدوم' }]} /></>}
      {sec === 'templates' && <>{sw('templatesGeneralOnly', 'أمين عام الخدمة بس يعدّل القوالب', 'أمناء الأسر والخدام بيبعتوا بالقوالب المعتمدة جوه نطاقهم')}<button className="btn sm sec" onClick={() => nav.go('k-invites')}>افتح القوالب في مركز الدعوات</button></>}
      {sec === 'push' && <>{lbl('pushDefaultCats', 'الأنواع الشغالة افتراضيًا')}{multi('pushDefaultCats', CATS.map((c) => ({ id: c.id, label: c.label })))}
        {lbl('pushLockPreview', 'شاشة القفل')}<Seg label="شاشة القفل" value={draft.pushLockPreview} onChange={(v) => canEdit && set('pushLockPreview', v)} items={[{ id: 'hidden', label: 'من غير تفاصيل' }, { id: 'full', label: 'بالتفاصيل' }]} />
        {sw('pushSound', 'الصوت افتراضيًا', 'كل مستخدم يقدر يغيّره لنفسه')}</>}
      {sec === 'devices' && <>{num('maxDevices', 'أقصى عدد أجهزة للحساب', 'جهاز زيادة لازم خروج من جهاز قديم الأول')}{sw('logoutRevokesPush', 'الخروج بيوقف إشعارات الجهاز', 'ثابت في الإنتاج')}</>}
      {sec === 'updates' && <>{lbl('updateOptionalApply', 'التحديث الاختياري')}<Seg label="التحديث الاختياري" value={draft.updateOptionalApply} onChange={(v) => canEdit && set('updateOptionalApply', v)} items={[{ id: 'safe_moment', label: 'في وقت آمن' }, { id: 'ask', label: 'يسأل المستخدم' }]} />
        {num('updateCheckHours', 'التحقق كل (ساعة)', 'من غير ما يقاطع عملية مهمة')}{lbl('minSupportedVersion', 'أقل نسخة مدعومة')}<input className="input" aria-label="أقل نسخة مدعومة" disabled={!canEdit} value={draft.minSupportedVersion} onChange={(e) => set('minSupportedVersion', e.target.value)} />
        <button className="btn sm sec" onClick={() => nav.go('x-updates')}>شاشة التحديث</button></>}
      <div className="card tint stack" style={{ gap: 2 }} aria-label="معاينة الإعداد"><b className="tiny">معاينة</b><span className="small">{preview()}</span></div>
      {errs.length > 0 && changed.length > 0 && <span className="tiny errc" role="alert">{errs[0]}</span>}
      {canEdit && <div className="row wrap" style={{ gap: 6 }}>
        <button className="btn pri" disabled={!changed.length || errs.length > 0} onClick={save}>احفظ{changed.length ? ` (${changed.length})` : ''}</button>
        <button className="btn sec" disabled={!changed.length} onClick={() => setDraft(cur)}>إلغاء</button>
        <button className="btn ghost" onClick={() => ui.confirm({ title: `ترجّع «${def.title}» للافتراضي؟`, body: 'القيم الافتراضية هتتطبق على العمليات الجاية بس. اللي اتعمل قبل كده مش هيتغير.', ok: 'رجّع', onOk: () => { const r = st.resetOps(sec); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}><RotateCcw size={14} /> رجوع للافتراضي</button>
      </div>}
    </div>
    <Section title="سجل التعديلات">{hist.length ? <div className="card stack" style={{ gap: 4 }}>{hist.map((a) => <span key={a.id} className="tiny">{a.at.replace('T', ' ').slice(0, 16)} — {a.action.replace('إعدادات التشغيل — ', '')}: {a.detail}</span>)}</div> : <p className="tiny mute">مفيش تعديلات لسه</p>}</Section>
  </div></>
}
function GeoEditor({ geo, onChange, disabled }: { geo: Record<string, string[]>; onChange: (g: Record<string, string[]>) => void; disabled: boolean }) {
  const [g, setG] = useState('')
  return <div className="stack" style={{ gap: 6 }}>
    {Object.entries(geo).map(([gov, ds]) => <Field key={gov} label={gov} id={'geo-' + gov} hint="الأحياء مفصولة بفاصلة"><div className="row" style={{ gap: 6 }}><input id={'geo-' + gov} className="input" disabled={disabled} value={ds.join('، ')} onChange={(e) => onChange({ ...geo, [gov]: e.target.value.split(/[,،]/).map((x) => x.trim()).filter(Boolean) })} />{!disabled && <button className="btn sm ghost" aria-label={'شيل ' + gov} onClick={() => { const n = { ...geo }; delete n[gov]; onChange(n) }}>شيل</button>}</div></Field>)}
    {!disabled && <div className="row" style={{ gap: 6 }}><input className="input" aria-label="محافظة جديدة" placeholder="محافظة جديدة" value={g} onChange={(e) => setG(e.target.value)} /><button className="btn sm sec" disabled={g.trim().length < 2 || !!geo[g.trim()]} onClick={() => { onChange({ ...geo, [g.trim()]: ['المركز'] }); setG('') }}>ضيف</button></div>}
  </div>
}

/* ===================== §90 location picker (simulated map, fictional coordinates) ===================== */
type Geo = 'idle' | 'asking' | 'granted' | 'denied' | 'unavailable' | 'gps_off'
export function LocationPicker({ initial, title, onSave }: { initial?: Loc; title: string; onSave: (l: Loc) => { ok: boolean; msg: string } }) {
  const { s } = useStore(); const ui = useUI(); const o = OS.opsOf(s.config)
  const [l, setL] = useState<Loc>(initial ?? { label: '' })
  const [q, setQ] = useState(''); const [link, setLink] = useState(''); const [linkErr, setLinkErr] = useState(''); const [geo, setGeo] = useState<Geo>('idle')
  const [mapState, setMapState] = useState<'loading' | 'ok' | 'error' | 'offline'>('loading')
  useEffect(() => { if (mapState !== 'loading') return; const h = setTimeout(() => setMapState('ok'), 450); return () => clearTimeout(h) }, [mapState])
  const res = M.search(q)
  const at = (lat: number, lng: number, source: Loc['source'], placeId?: string) => { const p = M.nearest(lat, lng); setL({ ...l, lat, lng, source, placeId: placeId ?? p.id, line: l.line || `${p.street}، ${p.district}، ${p.city}، ${p.governorate}` }) }
  const reverse = l.lat !== undefined ? M.nearest(l.lat, l.lng!) : null
  return <div className="stack" aria-label={title}>
    <Field label="اسم المكان" id="lp-l"><input id="lp-l" className="input" value={l.label} onChange={(e) => setL({ ...l, label: e.target.value })} placeholder="مثلًا: قاعة الكنيسة" /></Field>
    <Field label="ابحث عن عنوان" id="lp-q"><div className="row" style={{ gap: 6 }}><Search size={16} className="mute" /><input id="lp-q" className="input" value={q} disabled={mapState === 'offline'} onChange={(e) => setQ(e.target.value)} placeholder="مثلًا: النادي" /></div></Field>
    {q.trim().length >= 2 && (res.length ? <div className="list" aria-label="اقتراحات البحث">{res.map((p) => <Row key={p.id} icon={<MapPin size={16} />} title={p.name} sub={`${p.street}، ${p.district}`} onClick={() => { setL({ ...l, label: l.label || p.name, lat: p.lat, lng: p.lng, placeId: p.id, source: 'search', line: `${p.street}، ${p.district}، ${p.city}، ${p.governorate}` }); setQ('') }} />)}</div> : <span className="tiny warnc" role="status">العنوان ده مش موجود في المعاينة — جرّب اسم تاني أو حرك الدبوس</span>)}
    <div className="row wrap" style={{ gap: 6 }}>
      {o.mapsCurrentLocation && <button className="chip" onClick={() => setGeo('asking')}><LocateFixed size={13} /> موقعي الحالي</button>}
      <button className="chip" aria-pressed={mapState === 'offline'} onClick={() => setMapState(mapState === 'offline' ? 'loading' : 'offline')}><WifiOff size={13} /> محاكاة: من غير نت</button>
      <button className="chip" onClick={() => setMapState('error')}>محاكاة: الخريطة فشلت</button>
    </div>
    {geo === 'asking' && <div className="card stack" role="dialog" aria-label="طلب إذن الموقع"><b className="small">«توكن» عايز يعرف موقعك مرة واحدة</b><span className="tiny mute">محاكاة لنافذة الإذن في الجهاز</span><div className="row wrap" style={{ gap: 6 }}><button className="btn sm pri" onClick={() => { setGeo('granted'); at(+(M.CENTER.lat + 0.001).toFixed(5), +(M.CENTER.lng - 0.002).toFixed(5), 'current') }}>اسمح مرة واحدة</button><button className="btn sm sec" onClick={() => setGeo('denied')}>ارفض</button><button className="btn sm sec" onClick={() => setGeo('gps_off')}>محاكاة: الـGPS مقفول</button><button className="btn sm sec" onClick={() => setGeo('unavailable')}>محاكاة: الموقع مش متاح</button></div></div>}
    {geo === 'granted' && <span className="tiny" role="status">بنحدد موقعك… اتحدد. تقدر تحرك الدبوس.</span>}
    {geo === 'denied' && <Warn>إذن الموقع اترفض. ابحث أو حرك الدبوس بإيدك، أو فعّل الإذن من إعدادات الجهاز.</Warn>}
    {geo === 'gps_off' && <Warn>الـGPS مقفول. افتحه من إعدادات الجهاز أو كمّل بالبحث. <button className="chip" onClick={() => setGeo('asking')}>أعد المحاولة</button></Warn>}
    {geo === 'unavailable' && <Warn>الموقع مش متاح دلوقتي. <button className="chip" onClick={() => setGeo('asking')}>أعد المحاولة</button></Warn>}
    {mapState === 'loading' && <div className="card tiny mute" role="status" style={{ height: 120, display: 'grid', placeItems: 'center' }}>بنحمّل الخريطة…</div>}
    {mapState === 'error' && <Warn>الخريطة ما اتحملتش. <button className="chip" onClick={() => setMapState('loading')}>أعد المحاولة</button></Warn>}
    {mapState === 'offline' && <Warn><WifiOff size={14} /> مفيش إنترنت: الخريطة والبحث مش متاحين. اكتب العنوان نص وضيف الموقع بعدين.</Warn>}
    {mapState === 'ok' && <MapSim lat={l.lat} lng={l.lng} onPick={(lat, lng) => at(lat, lng, 'pin')} />}
    {l.lat !== undefined && <span className="tiny mute" aria-label="الإحداثيات">خط العرض {l.lat} · خط الطول {l.lng}{l.placeId ? ` · معرّف المكان ${l.placeId}` : ''}{reverse ? ` · أقرب مكان: ${reverse.name}` : ''}</span>}
    {o.mapsLinks && <Field label="أو الصق لينك خريطة" id="lp-k" hint="مثلًا https://maps.google.com/?q=29.98,31.14"><div className="row" style={{ gap: 6 }}><input id="lp-k" className="input" value={link} onChange={(e) => { setLink(e.target.value); setLinkErr('') }} /><button className="btn sm sec" onClick={() => { const p = M.parseLink(link); if (!p) setLinkErr('اللينك مش صالح'); else if (!M.inBox(p.lat, p.lng)) setLinkErr('الموقع برا منطقة المعاينة التجريبية'); else { at(p.lat, p.lng, 'link', p.placeId); setLink('') } }}>استخدم</button></div></Field>}
    {linkErr && <span className="tiny errc" role="alert">{linkErr}</span>}
    <Field label="العنوان المكتوب" id="lp-a" hint="بيتملى من أقرب مكان وتقدر تعدّله"><input id="lp-a" className="input" value={l.line ?? ''} onChange={(e) => setL({ ...l, line: e.target.value, source: l.source ?? 'manual' })} /></Field>
    {l.lat !== undefined && <button className="btn sm ghost" onClick={() => setL({ ...l, lat: undefined, lng: undefined, placeId: undefined })}>شيل الموقع من الخريطة</button>}
    <AsyncButton className="btn pri block" busy="بنحفظ" onRun={() => onSave(l)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ المكان</AsyncButton>
  </div>
}
function LocRow({ kind, id, name, loc }: { kind: LocKind; id: string; name: string; loc?: Loc }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const block = locBlock(s, kind, id)
  return <div className="card stack" style={{ gap: 6 }} aria-label={'مكان ' + name}>
    <div className="row between"><b className="small">{name}</b><span className="tiny mute">{LOC_KIND_AR[kind]}</span></div>
    {loc ? <><span className="small"><MapPin size={13} /> {loc.label}{loc.line ? ' — ' + loc.line : ''}</span>{loc.lat !== undefined && <MapSim lat={loc.lat} lng={loc.lng} height={120} />}</> : <span className="tiny mute">مفيش مكان متسجل</span>}
    <div className="row wrap" style={{ gap: 6 }}>
      {loc?.mapsLink && <a className="btn sm sec" href={loc.mapsLink} target="_blank" rel="noreferrer">افتح في الخرائط</a>}
      {!block && <button className="btn sm sec" onClick={() => ui.sheet({ title: LOC_KIND_AR[kind] + ' — ' + name, body: <LocationPicker initial={loc} title={LOC_KIND_AR[kind]} onSave={(l) => st.saveLoc(kind, id, l)} /> })}>{loc ? 'تعديل المكان' : 'حدد المكان'}</button>}
      {!block && loc && <button className="btn sm ghost" onClick={() => ui.confirm({ title: 'تشيل المكان؟', body: name, ok: 'شيل', danger: true, onOk: () => { const r = st.removeLoc(kind, id); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>شيل</button>}
    </div>
    {block && <span className="tiny mute">{block}</span>}
  </div>
}
function Locations() {
  const { s } = useStore(); const sc = R.scopeOf(s, s.userId)
  const today = R.localISO(new Date()).slice(0, 10)
  const fams = s.org.families.filter((f) => !f.archived && (sc.all || sc.families.includes(f.id)))
  const evs = s.events.filter((e) => (e.endDate ?? e.date) >= today).slice(0, 12)
  return <><TopBar title="المواقع" back sub="الكنيسة، أماكن اجتماع الأسر، أماكن الأحداث ووجهات الرحلات" /><div className="scroll-area stack">
    <Warn tone="info">المواقع دي أماكن عامة للخدمة. عناوين بيوت المخدومين مش هنا، ومفيش خريطة بتجمع بيوت المخدومين.</Warn>
    <Section title={<><Building2 size={15} /> الكنيسة</>}><LocRow kind="church" id="church" name={s.org.church.name} loc={s.org.church.loc} /></Section>
    <Section title={<><Users size={15} /> أماكن اجتماع الأسر</>}><div className="stack">{fams.map((f) => <LocRow key={f.id} kind="family" id={f.id} name={f.name} loc={f.loc} />)}</div></Section>
    <Section title={<><CalendarDays size={15} /> الأحداث والرحلات الجاية</>}>{evs.length ? <div className="stack">{evs.map((e) => <LocRow key={e.id} kind="event" id={e.id} name={e.title} loc={e.loc} />)}</div> : <Empty title="مفيش أحداث جاية" />}</Section>
  </div></>
}

/* ===================== §93/§94 organisational import ===================== */
export function OrgImport({ kind }: { kind: OI.OrgKind }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId); const o = OS.opsOf(s.config)
  const [rows, setRows] = useState<Record<string, string>[]>(OI.SAMPLES[kind]); const [csv, setCsv] = useState(''); const [src, setSrc] = useState<'sample' | 'csv' | 'json'>('sample')
  const cols = rows[0] ? Object.keys(rows[0]) : []
  const [map, setMap] = useState<Record<string, string>>(() => OI.guess(kind, Object.keys(OI.SAMPLES[kind][0] ?? {})))
  const [policy, setPolicy] = useState<'insert' | 'upsert'>('insert'); const [step, setStep] = useState(0); const [fix, setFix] = useState<number | null>(null)
  useEffect(() => { setRows(OI.SAMPLES[kind]); setMap(OI.guess(kind, Object.keys(OI.SAMPLES[kind][0] ?? {}))); setStep(0); setSrc('sample') }, [kind])
  const checks = useMemo(() => OI.checkOrg(s, kind, rows, map, sc.general ? 'all' : sc.families), [s, kind, rows, map, sc.general, sc.families])
  const sum = OI.summary(checks); const last = s.imports.find((x) => x.source.startsWith(OI.KIND_AR[kind]))
  const load = () => { try { const r = src === 'json' ? (JSON.parse(csv) as Record<string, unknown>[]).map((x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, String(v ?? '')]))) : DF.parseCSV(csv); if (!r.length) { ui.toast('الملف فاضي أو أول سطر مش عناوين', 'err'); return } setRows(r); setMap(OI.guess(kind, Object.keys(r[0]))); setStep(1) } catch { ui.toast('الملف مش JSON صالح', 'err') } }
  const STEPS = ['المصدر', 'ربط الحقول', 'المراجعة والتصحيح', 'التأكيد']
  return <div className="stack" aria-label={'استيراد ' + OI.KIND_AR[kind]}>
    <div className="lv-steps">{STEPS.map((t, i) => <button key={t} className={'lv-step' + (i === step ? ' on' : i < step ? ' done' : '')} onClick={() => setStep(i)}><span>{i + 1}</span>{t}</button>)}</div>
    {step === 0 && <>
      <Seg label="المصدر" value={src} onChange={setSrc} items={[{ id: 'sample', label: 'بيانات تجريبية' }, ...(o.importSources.includes('csv') ? [{ id: 'csv' as const, label: 'CSV' }] : []), ...(o.importSources.includes('json') ? [{ id: 'json' as const, label: 'JSON' }] : [])]} />
      {src === 'sample' ? <><Warn tone="info">{OI.SAMPLES[kind].length} سجل خيالي للتجربة، فيهم أخطاء ومكرر عن قصد.</Warn><button className="btn pri block" onClick={() => { setRows(OI.SAMPLES[kind]); setMap(OI.guess(kind, Object.keys(OI.SAMPLES[kind][0]))); setStep(1) }}>التالي</button></>
        : <><Field label={src === 'json' ? 'الصق JSON (مصفوفة سجلات)' : 'الصق CSV (أول سطر عناوين)'} id="oi-t"><textarea id="oi-t" className="input" rows={5} value={csv} onChange={(e) => setCsv(e.target.value)} /></Field><button className="btn pri block" disabled={!csv.trim()} onClick={load}>اقرأ الملف</button></>}
    </>}
    {step === 1 && <>{OI.FIELDS[kind].map((f) => <Field key={f.id} label={f.label + (f.required ? ' *' : '')} id={'om-' + f.id}><select id={'om-' + f.id} className="input" value={map[f.id] ?? ''} onChange={(e) => setMap({ ...map, [f.id]: e.target.value })}><option value="">— مش موجود —</option>{cols.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>)}<button className="btn pri block" onClick={() => setStep(2)}>التالي</button></>}
    {step === 2 && <>
      <div className="row wrap" style={{ gap: 6 }} aria-label="ملخص الاستيراد"><Badge tone="mute">الإجمالي {sum.total}</Badge><Badge tone="ok">صالح {sum.valid}</Badge><Badge tone="ok">جديد {sum.new}</Badge><Badge tone="info">موجود {sum.existing}</Badge><Badge tone="warn">مكرر {sum.duplicate}</Badge><Badge tone="err">محتاج تصحيح {sum.errors}</Badge></div>
      <div className="list">{checks.map((c) => <div key={c.row} className="li stack" style={{ gap: 2, alignItems: 'stretch' }}>
        <div className="row between"><span className="small">{c.row}. {c.data.name || c.data.servant || '(فاضي)'}</span><Badge tone={c.status === 'new' ? 'ok' : c.status === 'existing' ? 'info' : c.status === 'duplicate' ? 'warn' : 'err'}>{{ new: 'جديد', existing: 'موجود', duplicate: 'مكرر', error: 'خطأ' }[c.status]}</Badge></div>
        {c.msgs.map((x) => <span key={x} className="tiny mute">{x}</span>)}
        {c.status === 'error' && (fix === c.row - 1 ? <div className="stack" style={{ gap: 4 }}>{Object.keys(c.raw).map((k) => <Field key={k} label={k} id={`ox-${c.row}-${k}`}><input id={`ox-${c.row}-${k}`} className="input" value={rows[c.row - 1][k] ?? ''} onChange={(e) => setRows(rows.map((r, i) => i === c.row - 1 ? { ...r, [k]: e.target.value } : r))} /></Field>)}<button className="btn sm sec" onClick={() => setFix(null)}>تمام</button></div> : <button className="btn sm sec" onClick={() => setFix(c.row - 1)}>صحّح السطر</button>)}
      </div>)}</div>
      <Seg label="الموجود بالفعل" value={policy} onChange={setPolicy} items={[{ id: 'insert', label: 'ضيف الجديد بس' }, { id: 'upsert', label: 'ضيف وحدّث الموجود' }]} />
      <span className="tiny mute">التحديث للخدام بيغيّر الموبايل بس. الأسر والفصول والتكليفات الموجودة مش بتتعاد كتابتها. المكرر مش بيتضاف.</span>
      <button className="btn pri block" onClick={() => setStep(3)}>التالي</button>
    </>}
    {step === 3 && <>
      <Warn tone="info">هيتضاف {sum.new} {OI.KIND_AR[kind]}{policy === 'upsert' && sum.existing ? ` ويتحدّث ${sum.existing}` : ''}. {sum.errors} سطر محتاج تصحيح هيفضل برا. {kind === 'servants' ? 'الخدام بيتضافوا من غير حسابات — الحساب ولينك التفعيل من «إدارة الحسابات».' : ''}</Warn>
      <AsyncButton className="btn pri block" busy="بنستورد" onRun={() => st.importOrg(kind, rows, map, policy, src === 'sample' ? 'بيانات تجريبية' : src.toUpperCase())} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><Upload size={15} /> أكّد الاستيراد</AsyncButton>
    </>}
    {last && <div className="card stack" style={{ gap: 4 }} aria-label="نتيجة آخر استيراد"><b className="small">آخر استيراد: {last.source}</b><span className="small">الإجمالي {last.total} — جديد {last.created} — تحديث {last.updated} — اتساب {last.skipped} — محتاج تصحيح {last.errors.length}</span>{last.errors.map((e) => <span key={e.row} className="tiny errc">سطر {e.row} ({e.name}): {e.msg}</span>)}</div>}
  </div>
}

/* ===================== D64 WhatsApp consent ===================== */
const today = () => R.localISO(new Date()).slice(0, 10)
export function ConsentPanel({ personId, self }: { personId: string; self?: boolean }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const m = s.members.find((x) => x.id === personId); const f = s.staff.find((x) => x.id === personId); const name = m?.name ?? f?.name ?? '—'
  const scopes: CN.ConsentScope[] = !self && m && CN.needsGuardian(m) ? ['self', 'guardian'] : ['self']
  const [scope, setScope] = useState<CN.ConsentScope>('self'); const [cats, setCats] = useState<CN.ConsentCat[]>(['activation'])
  const [state, setState] = useState<'granted' | 'declined' | 'withdrawn'>('granted'); const [source, setSource] = useState<CN.ConsentSource>(self ? 'self_app' : 'in_person')
  const [date, setDate] = useState(today()); const [note, setNote] = useState('')
  const hist = CN.history(s, personId)
  const tone = (x: CN.ConsentState) => x === 'granted' ? 'ok' : x === 'not_recorded' ? 'mute' : 'err'
  return <div className="stack" aria-label={'موافقات واتساب ' + name}>
    <Warn tone="info">مفيش رسالة واتساب بتتبعت من غير موافقة متسجلة من المستلم لنفس نوع الرسائل. الرقم الموجود أو الحساب أو دعوة قديمة مش موافقة. اللي يرفض بيفضل يستخدم التطبيق عادي.</Warn>
    {scopes.map((sc) => <div key={sc} className="card stack" style={{ gap: 4 }} aria-label={'حالة الموافقة — ' + CN.SCOPE_AR[sc]}>
      <b className="small">{CN.SCOPE_AR[sc]}{sc === 'guardian' && m?.guardianName ? ` — ${m.guardianName}` : ''}</b>
      {CN.CATS.map((c) => { const x = CN.consentOf(s, personId, sc, c); return <div key={c} className="row between"><span className="tiny">{CN.CAT_AR[c]}</span><Badge tone={tone(x.state)}>{CN.STATE_AR[x.state]}{x.ev ? ' · ' + x.ev.date : ''}</Badge></div> })}
      {sc === 'self' && m && CN.needsGuardian(m) && <span className="tiny mute">رقم المخدوم محتاج موافقة ولي الأمر كمان.</span>}
    </div>)}
    <div className="card stack" aria-label="تسجيل موافقة">
      {scopes.length > 1 && <Seg label="لمين" value={scope} onChange={setScope} items={scopes.map((x) => ({ id: x, label: CN.SCOPE_AR[x] }))} />}
      <div className="row wrap" style={{ gap: 6 }}>{CN.CATS.map((c) => <label key={c} className="chip" style={{ gap: 4 }}><input type="checkbox" aria-label={CN.CAT_AR[c]} checked={cats.includes(c)} onChange={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])} />{CN.CAT_AR[c]}</label>)}</div>
      <Seg label="القرار" value={state} onChange={setState} items={[{ id: 'granted', label: 'موافق' }, { id: 'declined', label: 'رافض' }, { id: 'withdrawn', label: 'سحب الموافقة' }]} />
      {!self && <Field label="المصدر" id="cn-s"><select id="cn-s" className="input" value={source} onChange={(e) => setSource(e.target.value as CN.ConsentSource)}>{(['in_person', 'paper_form', 'phone_call'] as const).map((x) => <option key={x} value={x}>{CN.SOURCE_AR[x]}</option>)}</select></Field>}
      <Field label="تاريخ الموافقة" id="cn-d"><input id="cn-d" type="date" className="input" max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      {!self && <Field label="تفاصيل المصدر" id="cn-n" hint="مثلًا: ولي الأمر وقّع استمارة في اجتماع الأهالي"><input id="cn-n" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>}
      <AsyncButton className="btn pri block" busy="بنسجّل" onRun={() => st.recordConsent(personId, scope, cats, state, self ? 'self_app' : source, date, note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setNote('') }}>سجّل</AsyncButton>
    </div>
    <Section title="سجل الموافقات">{hist.length ? <div className="card stack" style={{ gap: 4 }} aria-label="سجل الموافقات">{hist.map((e) => <span key={e.id} className="tiny">{e.date} — {CN.SCOPE_AR[e.scope]}: <b>{CN.STATE_AR[e.state]}</b> ({e.cats.map((c) => CN.CAT_AR[c]).join('، ')}) — {CN.SOURCE_AR[e.source]}{e.phone ? ` — ${e.phone}` : ''}{e.note ? ` — ${e.note}` : ''} — سجّلها {s.staff.find((x) => x.id === e.by)?.name ?? s.members.find((x) => x.id === e.by)?.name ?? e.by}</span>)}</div> : <p className="tiny mute">مفيش موافقات متسجلة</p>}</Section>
  </div>
}
function MyConsent() {
  const { s } = useStore()
  return <><TopBar title="موافقات الواتساب" back sub="إنت اللي بتقرر توكن يبعتلك إيه على واتساب" /><div className="scroll-area stack"><ConsentPanel personId={s.userId} self /></div></>
}

export const Ops2Screens = { 'k-settings': () => <SettingsCenter />, 'k-locations': () => <Locations />, 'x-consent': () => <MyConsent /> }
void Settings2

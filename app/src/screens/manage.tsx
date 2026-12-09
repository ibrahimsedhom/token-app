import { useState, useRef } from 'react'
import { Camera, UserPlus, KeyRound, Power, Pencil, ImagePlus, Copy, CircleCheck, CircleX, ShieldCheck, Ticket, Banknote, Smartphone, Lock, Inbox, Receipt, Sparkles, Info } from 'lucide-react'
import { useCritical } from '../critical'
import { useStore, usernameError } from '../store'
import { useMedia } from '../media'
import { EditImage, Cropper, readImage } from '../imaging'
import { AsyncButton, SectionLoader, useWarm } from '../loading'
import { Img } from '../ui'
import { useNav, TopBar, copyText } from '../App'
import { useUI, Avatar, Badge, StatusBadge, Section, Empty, Row, Seg, Chips, Field, Switch, Warn, Stepper } from '../ui'
import * as R from '../engine/rules'
import * as X from '../engine/exc'
import * as O from '../engine/org'
import { PERM_GROUPS, PERM_LABEL, LOCKED, ROLE_LABEL, type Perm, RESP_LABEL } from '../engine/perm'
import type { Booking, Payment, Role, ClassRoom, Staff } from '../types'

const ROLE_AR: Record<Staff['role'], string> = { super: 'مدير النظام', servant: 'خادم الفصل', score: 'خادم التقييم', admin: 'أمين الخدمة' }
const PAY_LABEL: Record<Payment['status'], string> = { submitted: 'مستني المراجعة', verified: 'اتأكد', rejected: 'اترفض' }
const PAY_TONE: Record<Payment['status'], 'warn' | 'ok' | 'err'> = { submitted: 'warn', verified: 'ok', rejected: 'err' }
const phoneOk = (p: string) => !p || /^01[0-9]{9}$/.test(p)

/* ---------- people & classes ---------- */
export function MemberForm({ id, fixedClass, familyId }: { id?: string; fixedClass?: string; familyId?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const md = useMedia()
  const src = id ? s.members.find((m) => m.id === id) : undefined
  const sc = R.scopeOf(s, s.userId)
  // only classes this user is assigned to (servant) or manages (admin); locked when there is only one
  const allowed = s.classes.filter((c) => !c.archived && sc.classes.includes(c.id) && (!familyId || c.familyId === familyId))
  const [name, setName] = useState(src?.name ?? '')
  const [classId, setClassId] = useState(src?.classId ?? fixedClass ?? (allowed.length === 1 ? allowed[0].id : (st.me.classId && allowed.some((c) => c.id === st.me.classId) ? st.me.classId : '')))
  const [phone, setPhone] = useState(src?.guardianPhone ?? '')
  useCritical('member-form-' + (id ?? 'new'), (name !== (src?.name ?? '') || phone !== (src?.guardianPhone ?? '')) ? 'عندك بيانات مخدوم مش محفوظة' : null)
  const [uname, setUname] = useState('')
  const [gname, setGname] = useState(src?.guardianName ?? ''); const [mphone, setMphone] = useState(src?.phone ?? ''); const [addr, setAddr] = useState(src?.address ?? '')
  const [photo, setPhoto] = useState<string>(); const [crop, setCrop] = useState<string | null>(null); const [consent, setConsent] = useState(false); const [perr, setPerr] = useState('')
  const [tried, setTried] = useState(false)
  const unameErr = uname ? usernameError(s, uname) : ''
  const locked = !!fixedClass || (!src && allowed.length === 1)
  const nameErr = name.trim().split(/\s+/).filter(Boolean).length < 2 ? 'اكتب الاسم الأول واسم الأب' : ''
  const dup = !src && s.members.some((m) => m.name === name.trim() && m.classId === classId)
  const errs = { name: nameErr || (dup ? 'فيه مخدوم بنفس الاسم في الفصل ده' : ''), cls: classId ? '' : 'اختار الفصل', phone: phoneOk(phone) ? '' : '11 رقم ويبدأ بـ 01' }
  const needConsent = !!photo && s.config.privacy.guardianConsent
  const cls = s.classes.find((c) => c.id === classId)
  const willRequest = !src && !!classId && st.me.role === 'servant' && O.regRequired(s, classId) && !O.canApproveReg(s, s.userId, classId)
  const route = classId ? O.regApprovers(s, classId) : undefined
  const maybeDup = !src && name.trim().split(/\s+/).length >= 2 && classId ? O.possibleDuplicates(s, { name, gender: 'm', classId, phone: mphone || undefined }) : undefined
  const save = () => {
    setTried(true); if (errs.name || errs.cls || errs.phone || unameErr) return { ok: false, msg: errs.name || errs.cls || errs.phone || unameErr }
    if (mphone && !phoneOk(mphone)) return { ok: false, msg: 'موبايل المخدوم 11 رقم ويبدأ بـ 01' }
    if (needConsent && !consent) return { ok: false, msg: 'أكّد موافقة ولي الأمر على الصورة' }
    const c = s.classes.find((x) => x.id === classId)!
    return src ? st.updateMember(src.id, { name: name.trim(), guardianPhone: phone || undefined, guardianName: gname || undefined, phone: mphone || undefined, address: addr || undefined }) : st.createMember({ name, classId, gender: c.gender, guardianPhone: phone || undefined, guardianName: gname || undefined, phone: mphone || undefined, address: addr || undefined, username: uname || undefined, photo, photoConsent: consent })
  }
  const E = ({ k }: { k: keyof typeof errs }) => (tried || (k === 'phone' && phone.length >= 11)) && errs[k] ? <span className="tiny errc">{errs[k]}</span> : null
  if (crop) return <Cropper src={crop} shape="avatar" onCancel={() => setCrop(null)} onDone={(d) => { if (photo) md.remove(photo); setPhoto(md.put(d)); setCrop(null) }} />
  if (!src && allowed.length === 0) return <Warn>مفيش فصول ضمن تعييناتك. اطلب من أمين الأسرة يعيّنك في فصل.</Warn>
  return (
    <div className="stack">
      {!src && <div className="row" style={{ gap: 12 }}>
        <button type="button" className="icon-btn" style={{ width: 64, height: 64, borderRadius: '50%', padding: 0, overflow: 'hidden' }} aria-label={photo ? 'غيّر الصورة' : 'إضافة صورة (اختياري)'} onClick={() => document.getElementById('mf-ph')?.click()}>{photo ? <Avatar name={name || '؟'} hue={330} src={photo} size={64} /> : <Camera size={22} />}</button>
        <div className="grow"><b className="small">صورة (اختياري)</b><div className="tiny mute">بتتقص دائرية وتتحفظ على الجهاز ده بس</div>{photo && <button className="link tiny" onClick={() => { md.remove(photo); setPhoto(undefined) }}>شيل الصورة</button>}</div>
        <input id="mf-ph" data-testid="member-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; setPerr(''); if (!f) return; try { const r = await readImage(f, 'avatar'); setCrop(r.src) } catch (x) { setPerr((x as Error).message) } }} />
      </div>}
      {perr && <Warn tone="err">{perr}</Warn>}
      {needConsent && <label className="row small card flat" style={{ gap: 8, padding: 10 }}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> ولي الأمر موافق على صورة المخدوم</label>}
      <Field label="الاسم بالكامل" id="mf-n"><input id="mf-n" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلًا: كيرلس مينا" autoFocus aria-invalid={tried && !!errs.name} /><E k="name" /></Field>
      {src ? <div className="small mute">الفصل: <b style={{ color: 'var(--ink)' }}>{cls?.name}</b> — النقل من «التعيينات والنقل»</div>
        : locked ? <div className="card flat row" style={{ gap: 10, padding: 10 }} aria-label="الفصل والأسرة"><Img src={cls?.image} className="thumb" style={{ width: 36, height: 36 }} /><div className="grow small"><b>{cls?.name}</b><div className="tiny mute">{R.familyName(s, cls?.familyId)}</div></div><Lock size={14} className="mute" /></div>
          : <Field label="الفصل" id="mf-c" hint="فصول تعييناتك بس"><select id="mf-c" className="input" value={classId} onChange={(e) => setClassId(e.target.value)} aria-invalid={tried && !!errs.cls}><option value="">اختار</option>{s.org.families.filter((f) => allowed.some((c) => c.familyId === f.id)).map((f) => <optgroup key={f.id} label={f.name}>{allowed.filter((c) => c.familyId === f.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}</select><E k="cls" /></Field>}
      <Field label="موبايل ولي الأمر أو المخدوم (لواتساب)" id="mf-p" hint="اختياري. بيتستخدم في رسالة بيانات الدخول بس."><input id="mf-p" className="input num ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))} placeholder="01xxxxxxxxx" style={{ textAlign: 'right' }} /><E k="phone" /></Field>
      {!src && <Field label="اسم المستخدم (اختياري)" id="mf-u" hint="سيبه فاضي وهيتعمل تلقائي. لازم يكون مش متكرر."><input id="mf-u" className="input ltr" autoCapitalize="none" value={uname} onChange={(e) => setUname(e.target.value.replace(/\s/g, '').toLowerCase())} placeholder="مثلًا kyrillos.m" aria-invalid={!!unameErr} />{unameErr && <span className="tiny errc">{unameErr}</span>}</Field>}
      <Field label="اسم ولي الأمر (اختياري)" id="mf-g"><input id="mf-g" className="input" value={gname} onChange={(e) => setGname(e.target.value)} /></Field>
      <Field label="موبايل المخدوم (اختياري)" id="mf-mp" hint="رقم ولي الأمر المشترك بين إخوات مش بيتحسب تكرار."><input id="mf-mp" className="input num ltr" inputMode="tel" value={mphone} onChange={(e) => setMphone(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))} placeholder="01xxxxxxxxx" /></Field>
      <Field label="العنوان (اختياري)" id="mf-a" hint="تحديد الموقع على الخريطة في نسخة الإنتاج."><input id="mf-a" className="input" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="الشارع والمنطقة" /></Field>
      {maybeDup && (maybeDup.members.length > 0 || maybeDup.regs.length > 0) && <Warn tone="warn">فيه اسم شبهه في الأسرة: {[...maybeDup.members.map((m) => m.name), ...maybeDup.regs.map((r) => r.data.name + ' (طلب)')].slice(0, 3).join('، ')}. اتأكد إنه مش نفس الشخص.</Warn>}
      {!src && (willRequest ? <Warn tone="info">أسرتك بتعتمد المخدومين الجدد. الطلب هيروح لـ{route?.via} ({route?.ids.map((x) => s.staff.find((y) => y.id === x)?.name).join('، ')}) والحساب بيتعمل بعد الاعتماد.</Warn> : <Warn tone="info">هيتعمل حساب تجريبي بكلمة سر مؤقتة، وتقدر تنسخ الدعوة أو تبعتها على واتساب في الخطوة الجاية.</Warn>)}
      <AsyncButton busy={src ? 'بنحفظ' : willRequest ? 'بنبعت الطلب' : 'بنعمل الحساب'} onRun={save} okSound="success" onDone={(r) => { if (!r) return; ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() }}>{src ? 'احفظ' : willRequest ? <><UserPlus size={18} /> ابعت للاعتماد</> : <><UserPlus size={18} /> اعمل الحساب</>}</AsyncButton>
    </div>
  )
}

export function StaffForm({ id, familyId, fixedClass, role: role0 }: { id?: string; familyId?: string; fixedClass?: string; role?: 'servant' | 'score' | 'admin' }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const src = id ? s.staff.find((x) => x.id === id) : undefined
  const sc = R.scopeOf(s, s.userId)
  const allowed = s.classes.filter((c) => !c.archived && sc.classes.includes(c.id) && (!familyId || c.familyId === familyId))
  const [name, setName] = useState(src?.name ?? '')
  const [role, setRole] = useState<Staff['role']>(src?.role ?? role0 ?? 'servant')
  const [classId, setClassId] = useState(src?.classId ?? fixedClass ?? (allowed.length === 1 ? allowed[0].id : ''))
  const [fam, setFam] = useState(familyId ?? '')
  const [phone, setPhone] = useState(src?.phone ?? '')
  const [finance, setFinance] = useState(!!src?.finance)
  const [uname, setUname] = useState('')
  const [tried, setTried] = useState(false)
  const unameErr = uname ? usernameError(s, uname) : ''
  const errs = { name: name.trim().split(/\s+/).filter(Boolean).length < 2 ? 'اكتب الاسم بالكامل' : '', cls: role === 'servant' && !classId ? 'اختار الفصل' : '', phone: phoneOk(phone) ? '' : '11 رقم ويبدأ بـ 01' }
  const save = () => {
    setTried(true); if (errs.name || errs.cls || errs.phone || unameErr) return { ok: false, msg: errs.name || errs.cls || errs.phone || unameErr }
    return src ? st.updateStaff(src.id, { name: name.trim(), role, phone: phone || undefined, finance: role === 'servant' || role === 'admin' ? finance : undefined }) : st.createStaff({ name, role, classId, phone: phone || undefined, finance, username: uname || undefined, familyId: role === 'admin' ? fam || undefined : undefined })
  }
  return (
    <div className="stack">
      <Field label="الاسم" id="sf-n"><input id="sf-n" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلًا: مينا سمير" autoFocus />{tried && errs.name && <span className="tiny errc">{errs.name}</span>}</Field>
      {sc.general && !src && !role0 && <><div className="lbl">الدور</div><Seg label="الدور" value={role} onChange={setRole} items={[{ id: 'servant', label: 'خادم فصل' }, { id: 'score', label: 'خادم تقييم' }, { id: 'admin', label: 'أمين أسرة' }]} /></>}
      {role === 'servant' && !src && (fixedClass ? <div className="small mute">الفصل: <b style={{ color: 'var(--ink)' }}>{s.classes.find((c) => c.id === fixedClass)?.name}</b></div> : <Field label="الفصل الأساسي" id="sf-c" hint="فصول إضافية من «التعيينات والنقل»"><select id="sf-c" className="input" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">اختار</option>{s.org.families.filter((f) => allowed.some((c) => c.familyId === f.id)).map((f) => <optgroup key={f.id} label={f.name}>{allowed.filter((c) => c.familyId === f.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}</select>{tried && errs.cls && <span className="tiny errc">{errs.cls}</span>}</Field>)}
      {role === 'admin' && !src && <Field label="الأسرة" id="sf-f" hint="تقدر تسيبها وتعيّنه بعدين"><select id="sf-f" className="input" value={fam} onChange={(e) => setFam(e.target.value)}><option value="">بعدين</option>{s.org.families.filter((f) => !f.archived).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>}
      {(role === 'servant' || role === 'admin') && <div className="row between card flat" style={{ padding: 12 }}><div><span className="small" style={{ fontWeight: 600 }}>مصرّح له باعتماد المدفوعات</span><div className="tiny mute">{role === 'admin' ? 'أمين الأسرة ما بياخدش الصلاحية دي تلقائي' : 'من غيره مينفعش يتحدد مسؤول اشتراكات ولا يعتمد فلوس'}</div></div><Switch label="مصرّح له باعتماد المدفوعات" on={finance} onChange={setFinance} /></div>}
      {!src && <Field label="اسم المستخدم (اختياري)" id="sf-u" hint="سيبه فاضي وهيتعمل تلقائي"><input id="sf-u" className="input ltr" autoCapitalize="none" value={uname} onChange={(e) => setUname(e.target.value.replace(/\s/g, '').toLowerCase())} aria-invalid={!!unameErr} />{unameErr && <span className="tiny errc">{unameErr}</span>}</Field>}
      <Field label="الموبايل (لواتساب)" id="sf-p" hint="اختياري"><input id="sf-p" className="input num ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))} placeholder="01xxxxxxxxx" style={{ textAlign: 'right' }} />{phone.length >= 11 && errs.phone && <span className="tiny errc">{errs.phone}</span>}</Field>
      <AsyncButton busy={src ? 'بنحفظ' : 'بنعمل الحساب'} onRun={save} onDone={(r) => { if (!r) return; ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() }}>{src ? 'احفظ' : <><UserPlus size={18} /> اعمل الحساب</>}</AsyncButton>
    </div>
  )
}

export function ClassForm({ id, familyId }: { id?: string; familyId?: string }) {
  const st = useStore(); const ui = useUI(); const { s } = st
  const sc = R.scopeOf(s, s.userId)
  const src = id ? s.classes.find((c) => c.id === id) : undefined
  const fams = s.org.families.filter((f) => !f.archived && sc.families.includes(f.id))
  const [c, setC] = useState<ClassRoom>(() => src ? { ...src } : { id: 'c' + Date.now().toString(36), name: '', short: '', gender: 'm', active: true, familyId: familyId ?? (fams.length === 1 ? fams[0].id : '') })
  const count = s.members.filter((m) => m.classId === c.id && m.active).length
  return (
    <div className="stack">
      <Field label="اسم الفصل" id="cf-n"><input id="cf-n" className="input" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="مثلًا: أولى ثانوي بنين" autoFocus /></Field>
      <Field label="اسم مختصر" id="cf-s" hint="بيظهر في الفلاتر والجداول"><input id="cf-s" className="input" value={c.short} onChange={(e) => setC({ ...c, short: e.target.value })} placeholder="1ث بنين" maxLength={14} /></Field>
      {!src && !familyId && fams.length > 1 ? <Field label="الأسرة" id="cf-f"><select id="cf-f" className="input" value={c.familyId} onChange={(e) => setC({ ...c, familyId: e.target.value })}><option value="">اختار</option>{fams.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field> : <div className="small mute">الأسرة: <b style={{ color: 'var(--ink)' }}>{R.familyName(s, c.familyId)}</b>{src ? ' — النقل بين الأسر مش متاح للفصل نفسه' : ''}</div>}
      <Seg label="الفصل" value={c.gender} onChange={(v) => setC({ ...c, gender: v })} items={[{ id: 'm', label: 'بنين' }, { id: 'f', label: 'بنات' }]} />
      <Field label="السنة الدراسية (لترحيل الفصول)" id="cf-g" hint="مثلًا 5 لخامسة ابتدائي، 7 لأولى إعدادي"><input id="cf-g" type="number" min={1} max={14} className="input num" value={c.grade ?? ''} onChange={(e) => setC({ ...c, grade: e.target.value ? Number(e.target.value) : undefined })} /></Field>
      {src && count > 0 && <p className="tiny mute" style={{ margin: 0 }}>الفصل فيه {count} مخدوم. الأرشفة بعد نقلهم.</p>}
      <AsyncButton busy="بنحفظ الفصل" onRun={() => st.saveClass(c)} onDone={(r) => { if (!r) return; ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() }}>{src ? 'احفظ' : 'أضف الفصل'}</AsyncButton>
    </div>
  )
}

/** account card shown on a member or servant profile */
export function AccountPanel({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const m = s.members.find((x) => x.id === id); const f = s.staff.find((x) => x.id === id)
  const a = m ?? f; if (!a) return null
  const manage = m ? (st.can('users.manage') || (st.can('accounts.class') && m.classId === st.me.classId)) : st.can('users.manage')
  if (!manage) return null
  const toggle = () => ui.confirm({
    title: a.active ? `توقّف حساب ${a.name.split(' ')[0]}؟` : `تفعّل حساب ${a.name.split(' ')[0]}؟`,
    body: a.active ? 'مش هيقدر يدخل التطبيق، ورصيده وتاريخه هيفضلوا محفوظين.' : 'هيقدر يدخل تاني بنفس بياناته.', ok: a.active ? 'إيقاف' : 'تفعيل', danger: a.active,
    onOk: () => { const r = m ? st.updateMember(id, { active: !a.active }) : st.updateStaff(id, { active: !a.active }); ui.toast(r.msg, r.ok ? 'ok' : 'err') },
  })
  return (
    <Section title="الحساب">
      <div className="card stack">
        <div className="row" style={{ gap: 12 }}><EditImage imgKey={(m ? 'member:' : 'staff:') + id} title={'صورة ' + a.name} name={a.name} hue={a.hue}><Avatar name={a.name} hue={a.hue} src={a.photo} size={52} /></EditImage><div className="grow"><b>{a.name}</b><div className="tiny mute">{a.photo ? 'فيه صورة' : 'من غير صورة — بيظهر الحروف الأولى'}{m?.photoConsent ? ' — موافقة ولي الأمر متسجلة' : ''}</div></div></div>
        <div className="row between"><span className="small mute">اسم المستخدم</span><b className="num ltr">{a.username}</b></div>
        <div className="row between"><span className="small mute">الحالة</span>{!a.active ? <Badge tone="err">متوقف</Badge> : a.mustChange ? <Badge tone="warn">لسه ما غيّرش كلمة السر</Badge> : <Badge tone="ok">شغال</Badge>}</div>
        {f && <div className="row between"><span className="small mute">الدور</span><span className="small">{ROLE_AR[f.role]}{f.classId ? ` — ${s.classes.find((c) => c.id === f.classId)?.short}` : ''}</span></div>}
        {f?.role === 'servant' && <div className="row between"><span className="small">مصرّح له باعتماد المدفوعات</span><Switch label="مصرّح له باعتماد المدفوعات" on={!!f.finance} onChange={(v) => { const r = st.updateStaff(f.id, { finance: v }); ui.toast(r.msg, r.ok ? 'ok' : 'err') }} /></div>}
        {(f?.role === 'servant' || f?.role === 'score') && <div className="stack" style={{ gap: 6 }} role="group" aria-label="المسؤوليات">
          <span className="small"><b>المسؤوليات</b></span>
          {[...(['exceptions', 'competitions', 'comp_publish', 'comp_host', 'comp_results', 'comp_regrade'] as string[]).map((k) => ({ k, l: RESP_LABEL[k] })), ...(s.config.customResp ?? []).filter((c) => c.active).map((c) => ({ k: c.id, l: c.label + ' (مخصصة)' }))].map(({ k, l }) => <div key={k} className="row between"><span className="small">{l}</span><Switch label={l} on={!!f.resp?.includes(k as never)} onChange={(v) => { const r = st.setResp(f.id, (v ? [...(f.resp ?? []), k] : (f.resp ?? []).filter((x) => x !== k)) as never); ui.toast(r.msg, r.ok ? 'ok' : 'err') }} /></div>)}
        </div>}
        {f?.role === 'servant' && <div className="tiny mute">مسؤول اشتراكات في: {s.events.filter((e) => Object.values(e.collectors ?? {}).some((c) => c.primary === f.id || c.backup === f.id)).map((e) => e.title).join('، ') || 'مفيش'}</div>}
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn sm sec grow" onClick={() => ui.sheet({ title: m ? 'تعديل المخدوم' : 'تعديل الخادم', body: m ? <MemberForm id={id} fixedClass={st.can('users.manage') ? undefined : m.classId} /> : <StaffForm id={id} /> })}><Pencil size={15} /> تعديل</button>
          <button className="btn sm sec grow" onClick={() => ui.confirm({ title: 'تعمل كلمة سر مؤقتة جديدة؟', body: 'الكلمة القديمة هتبطل، وأول دخول هيطلب كلمة سر جديدة.', ok: 'إعادة تعيين', onOk: () => { const r = st.resetPassword(id); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}><KeyRound size={15} /> إعادة تعيين كلمة السر</button>
          <button className={'btn sm grow ' + (a.active ? 'danger' : 'pri')} onClick={toggle}><Power size={15} /> {a.active ? 'إيقاف' : 'تفعيل'}</button>
        </div>
      </div>
    </Section>
  )
}

/* ---------- payments ---------- */
function shrink(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = () => rej(new Error('read'))
    fr.onload = () => { const img = new Image(); img.onerror = () => rej(new Error('img')); img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.72)) }; img.src = String(fr.result) }
    fr.readAsDataURL(file)
  })
}
export function sampleShot(amount: number, ref: string) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="#f4f1f6"/><rect x="20" y="20" width="260" height="380" rx="18" fill="#fff" stroke="#ddd"/><circle cx="150" cy="90" r="30" fill="#37836B"/><path d="M136 90l10 10 18-20" stroke="#fff" stroke-width="6" fill="none"/><text x="150" y="160" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#333">تحويل ناجح (صورة تجريبية)</text><text x="150" y="210" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="#111">${amount} EGP</text><text x="150" y="250" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#666">Ref ${ref || '—'}</text><text x="150" y="380" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#999">نموذج للعرض فقط</text></svg>`)
}
export function ShotPicker({ value, onChange, amount, refNo }: { value?: string; onChange: (v?: string) => void; amount: number; refNo: string }) {
  const ui = useUI(); const md = useMedia(); const inp = useRef<HTMLInputElement>(null); const [busy, setBusy] = useState(false)
  const pick = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) { ui.toast('اختار صورة (سكرين شوت التحويل)', 'err'); return }
    if (f.size > 12 * 1024 * 1024) { ui.toast('الصورة أكبر من 12 ميجا', 'err'); return }
    setBusy(true); try { onChange(md.put(await shrink(f))) } catch { ui.toast('مقدرناش نقرا الصورة. جرّب صورة تانية', 'err') } finally { setBusy(false) }
  }
  return (
    <div className="stack" style={{ gap: 8 }}>
      <input ref={inp} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {value ? <div style={{ position: 'relative' }} className="done-pop"><Img src={value} alt="صورة تحويل InstaPay" className="shot" /><div className="row" style={{ marginTop: 8 }}><button className="btn sm sec grow" onClick={() => inp.current?.click()}>غيّر الصورة</button><button className="btn sm ghost" onClick={() => onChange(undefined)}>شيلها</button></div></div>
        : <button type="button" className="upload" onClick={() => inp.current?.click()} disabled={busy}><ImagePlus size={26} /><span className="small"><b>{busy ? 'بنجهّز الصورة…' : 'ارفع سكرين شوت التحويل'}</b></span><span className="tiny">لازم يبان فيها المبلغ والرقم المرجعي</span></button>}
      {!value && <button type="button" className="link tiny" style={{ justifySelf: 'center' }} onClick={() => onChange(sampleShot(amount, refNo))}>للعرض: استخدم صورة تجريبية</button>}
    </div>
  )
}
export function PaymentList({ b }: { b: Booking }) {
  const { s } = useStore(); const ui = useUI()
  if (!b.payments.length) return null
  return (
    <div className="list">{b.payments.map((p) => (
      <div key={p.id} className="li" style={{ alignItems: 'flex-start' }}>
        {p.shot ? <button style={{ border: 0, padding: 0, background: 'none' }} aria-label="كبّر الصورة" onClick={() => ui.sheet({ title: 'صورة التحويل', body: <Img src={p.shot} alt="صورة التحويل" className="shot" style={{ maxHeight: '70vh' }} /> })}><Img src={p.shot} alt="" className="shot-thumb" /></button> : <span className="q-ic" style={{ width: 40, height: 40, borderRadius: 13, display: 'grid', placeItems: 'center', background: 'var(--surf2)', flex: 'none' }}>{p.method === 'cash' ? <Banknote size={18} /> : <Smartphone size={18} />}</span>}
        <div className="grow"><div className="t">{R.n(p.amount)} جنيه — {p.method === 'cash' ? 'كاش' : 'InstaPay'}</div>
          <div className="s">{R.fmtDateTime(p.at)}{p.ref ? ` — مرجع ${p.ref}` : ''}</div>
          {p.status !== 'submitted' && p.decidedBy && <div className="tiny mute">{p.status === 'verified' ? 'أكّده' : 'رفضه'} {s.staff.find((x) => x.id === p.decidedBy)?.name ?? '—'}{p.reason ? ` — ${p.reason}` : ''}</div>}
        </div>
        <Badge tone={PAY_TONE[p.status]}>{PAY_LABEL[p.status]}</Badge>
      </div>))}
    </div>
  )
}

/** booking with token/cash split, cash or InstaPay; also used by staff to book on behalf of a member */
export function BookFlow({ eventId, memberId, onDone }: { eventId: string; memberId: string; onDone?: () => void }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const e = s.events.find((x) => x.id === eventId)!; const m = s.members.find((x) => x.id === memberId)!
  const onBehalf = memberId !== s.userId
  const w = R.wallet(s.ledger, s.withdrawals, m.id)
  const dec = X.decide(s, m, e, st.today, { onBehalfBy: onBehalf ? s.userId : undefined })
  const otherFamily = !!e.familyId && R.familyOfClass(s, m.classId) !== e.familyId
  const fixedZero = dec.tokenExempt && !dec.voluntary // exempted members pay fully in cash; no automatic token deduction
  const min = dec.effectiveMin; const max = fixedZero ? 0 : Math.min(e.price, w.available)
  const seats = R.seatsInfo(s, e, m.classId); const full = seats.left <= 0
  const [tk, setTk] = useState(() => fixedZero ? 0 : dec.tokenExempt ? 0 : Math.max(min, Math.min(max, Math.round(e.price / 2 / 5) * 5)))
  const methods = (['cash', 'instapay'] as const).filter((k) => e.methods?.[k] !== false && s.config.payMethods[k] !== false)
  const [method, setMethod] = useState<'cash' | 'instapay'>(methods[0] ?? 'cash')
  const cash = e.price - tk
  const [payNow, setPayNow] = useState(0); const [ref, setRef] = useState(''); const [shot, setShot] = useState<string>()
  const [tried, setTried] = useState(false)
  const [tk0] = useState(tk)
  useCritical('book-' + eventId, !otherFamily && (tried || tk !== tk0 || !!ref.trim() || payNow > 0) ? 'إنت في نص حجز' : null)
  useCritical('pay-' + eventId, shot ? 'إنت بترفع إثبات دفع' : null)
  const amount = method === 'instapay' ? (payNow || cash) : payNow
  const dup = ref.trim() ? R.duplicateRef(s, ref) : null
  const dupWho = dup ? s.members.find((x) => x.id === dup.memberId)?.name : ''
  const collector = R.collectorName(s, e, m.classId)
  const approver = onBehalf && R.canApprove(s, { memberId: m.id, eventId } as Booking, s.userId)
  const needInsta = !full && cash > 0 && method === 'instapay' && !onBehalf
  const errs = { shot: needInsta && !shot ? 'ارفع صورة التحويل' : '', ref: needInsta && !ref.trim() ? 'اكتب الرقم المرجعي' : dup ? `الرقم ده اتستخدم قبل كده في حجز ${dupWho}` : '' }
  const submit = () => {
    setTried(true)
    if (errs.shot || errs.ref) { ui.toast(errs.shot || errs.ref, 'err'); return }
    const opts = { memberId: onBehalf ? m.id : undefined, method, payNow: full ? 0 : method === 'instapay' ? (onBehalf ? (shot || ref ? amount : 0) : amount) : payNow, ref, shot }
    ui.confirm({
      title: full ? 'تنضم لقايمة الانتظار؟' : onBehalf ? `تحجز لـ ${m.name.split(' ')[0]}؟` : (tk === 0 ? 'تحجز بالدفع كاش بالكامل؟' : `تحجز بـ ${R.n(tk)} توكن؟`),
      body: full ? `أول ما مكان يفضى هيتأكد ويتخصم ${R.n(tk)} توكن.` : `${R.n(tk)} توكن${cash ? ` + ${R.n(cash)} جنيه ${method === 'instapay' ? 'InstaPay' : 'كاش'}` : ''}.${e.needsApproval && !approver ? ` الحجز هيروح لـ${collector} للاعتماد.` : ''}`,
      ok: full ? 'انضم للانتظار' : 'أكّد الحجز',
      onOk: () => { ui.busy(full ? 'بنضيفك لقايمة الانتظار' : opts.shot ? 'بنرفع إثبات الدفع ونبعت الحجز' : 'بنبعت الحجز', opts.shot ? 650 : 450).then(() => { const r = st.book(e.id, tk, opts); ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok ? 'booking' : 'error' }); if (r.ok) onDone?.() }) },
    })
  }
  if (!dec.attendance.ok) return <Warn>{dec.attendance.text}</Warn>
  if (!fixedZero && w.available < min) return <Warn>{onBehalf ? `رصيد ${m.name.split(' ')[0]}` : 'رصيدك'} {R.n(w.available)} توكن، وأقل حاجة {R.n(min)} ({e.minPct}%).</Warn>
  if (otherFamily) return <Warn tone="info">الحدث ده لأسرة تانية — الحجز لأعضاء {R.familyName(s, e.familyId!)} بس.</Warn>
  return (
    <div className="stack">
      {full && <Warn tone="info">{e.quota.on ? 'أماكن الفصل خلصت.' : 'كل الأماكن اتحجزت.'} الانضمام لقايمة الانتظار{seats.waiting ? ` (قدامك ${seats.waiting})` : ''} والمكان بيتأكد أوتوماتيك.</Warn>}
      {dec.tokenExempt && <div className="scan-result ok" role="status"><CircleCheck size={20} className="okc" /><div className="small"><b>{onBehalf ? `${m.name.split(' ')[0]} يقدر يشترك` : 'تقدر تشترك'} في الرحلة دي بالدفع كاش بالكامل.</b><div className="tiny mute">مش مطلوب توكن{dec.voluntary ? '، وتقدر تدفع جزء بالتوكن لو حبيت' : ''}. الدفع بيتأكد عند المسؤول زي أي حجز.</div></div></div>}
      {!fixedZero && <>
      {dec.tokenExempt && dec.voluntary && <Warn tone="info">اختياري: تقدر تدفع جزء بالتوكن لو حبيت. مفيش أي خصم تلقائي — الافتراضي كاش بالكامل.</Warn>}
      <div className="lbl" style={{ textAlign: 'center' }}>كام بالتوكن؟</div>
      <div style={{ display: 'flex', justifyContent: 'center' }}><Stepper label="التوكن" value={tk} onChange={setTk} min={min} max={max} step={dec.tokenExempt ? 1 : 5} /></div>
      {max > min && <input className="range" type="range" min={min} max={max} step={dec.tokenExempt ? 1 : 5} value={tk} onChange={(ev) => setTk(Number(ev.target.value))} aria-label="عدد التوكن" />}
      <div className="chips" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        <button className="chip" aria-pressed={tk === max} onClick={() => setTk(max)}><Sparkles size={13} style={{ verticalAlign: -2 }} /> أقصى متاح ({R.n(max)})</button>
        {!dec.tokenExempt && <button className="chip" aria-pressed={tk === min} onClick={() => setTk(min)}>أقل نسبة {e.minPct}%</button>}
        {dec.tokenExempt && dec.voluntary ? <>
          <button className="chip" aria-pressed={tk === 0} onClick={() => setTk(0)}>كاش بالكامل</button>
          <label className="row" style={{ gap: 6 }}><span className="tiny">رقم محدد</span><input id="bk-tk" className="input" style={{ width: 96 }} type="number" inputMode="numeric" min={0} max={max} step={1} value={tk} aria-label="عدد التوكن بالظبط" onChange={(ev) => { const v = Math.floor(Number(ev.target.value)); setTk(Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0) }} /></label>
        </>
          : [50, 75].map((p) => { const v = Math.min(max, Math.max(min, Math.ceil(e.price * p / 100 / 5) * 5)); return <button key={p} className="chip" aria-pressed={tk === v} onClick={() => setTk(v)}>{p}%</button> })}
      </div>
      </>}
      <div className="split2"><div><div className="tiny mute">بالتوكن</div><b className="num" style={{ fontSize: 20 }}>{R.n(tk)}</b></div><div><div className="tiny mute">بالفلوس</div><b className="num" style={{ fontSize: 20 }}>{R.n(cash)} <span className="small">جنيه</span></b></div></div>
      <div className="tiny mute" style={{ textAlign: 'center' }}>الرصيد بعد الحجز {R.n(w.available - (full ? 0 : tk))} توكن</div>
      {!full && cash > 0 && <>
        <div className="lbl">طريقة دفع الفلوس</div>
        {methods.length === 0 ? <Warn>مفيش طريقة دفع متاحة دلوقتي. كلّم أمين الخدمة.</Warn> : methods.length > 1 ? <Seg label="طريقة الدفع" value={method} onChange={(v) => { setMethod(v); setPayNow(0) }} items={[{ id: 'cash', label: 'كاش' }, { id: 'instapay', label: 'InstaPay' }]} /> : <div className="small">{method === 'cash' ? 'كاش بس للحدث ده' : 'InstaPay بس للحدث ده'}</div>}
        {method === 'cash' && (onBehalf
          ? <div className="card flat stack"><div className="row between"><span className="small">استلمت فلوس دلوقتي؟</span><Switch label="استلمت فلوس" on={payNow > 0} onChange={(v) => setPayNow(v ? cash : 0)} /></div>{payNow > 0 && <div style={{ display: 'flex', justifyContent: 'center' }}><Stepper label="المبلغ" value={payNow} onChange={setPayNow} min={1} max={cash} step={25} /></div>}{payNow > 0 && !approver && <span className="tiny mute">هيتسجل ويستنى تأكيد {collector}.</span>}</div>
          : <Warn tone="info">ادفع {R.n(cash)} جنيه لـ<b>{collector}</b> خلال {e.payDays} أيام من الحجز. هو اللي هيأكد الاستلام.</Warn>)}
        {method === 'instapay' && <div className="card flat stack">
          <InstaRecipient />
          <div className="row between"><span className="small">المبلغ</span><Stepper label="مبلغ التحويل" value={amount} onChange={setPayNow} min={Math.min(cash, 25)} max={cash} step={25} /></div>
          <Field label="الرقم المرجعي للتحويل" id="bf-ref"><input id="bf-ref" className="input num ltr" inputMode="numeric" value={ref} onChange={(x) => setRef(x.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 20))} placeholder="مثلًا 58731234" aria-invalid={!!errs.ref && (tried || !!dup)} />{(tried || dup) && errs.ref && <span className="tiny errc">{errs.ref}</span>}</Field>
          <ShotPicker value={shot} onChange={setShot} amount={amount} refNo={ref} />
          {tried && errs.shot && <span className="tiny errc">{errs.shot}</span>}
          {onBehalf && <span className="tiny mute">لو المخدوم حوّل خلاص، ارفع الصورة واكتب الرقم. لو لسه، سيبهم فاضيين وهو يبعتهم من التطبيق.</span>}
        </div>}
      </>}
      {e.needsApproval && !approver && !full && <div className="tiny mute row" style={{ gap: 6 }}><ShieldCheck size={14} /> الحجز بيتعتمد من {collector}</div>}
      <button className="btn pri" disabled={!full && cash > 0 && methods.length === 0} onClick={submit}>{full ? 'انضم لقايمة الانتظار' : onBehalf ? `احجز لـ ${m.name.split(' ')[0]}` : tk === 0 ? 'احجز بالكاش بالكامل' : `احجز بـ ${R.n(tk)} توكن`}</button>
    </div>
  )
}

function InstaRecipient() {
  const { s } = useStore(); const ui = useUI(); const c = s.config
  return (
    <div className="stack" style={{ gap: 4 }}>
      <div className="row between"><span className="small">حوّل على</span><button className="row link" style={{ gap: 4 }} onClick={() => ui.toast(copyText(c.instapayHandle) ? 'العنوان اتنسخ' : 'انسخه يدوي', 'ok')}><b className="num ltr">{c.instapayHandle}</b><Copy size={14} /></button></div>
      {(c.instapayName || c.instapayPhone) && <div className="row between tiny mute"><span>{c.instapayName}</span>{c.instapayPhone && <span className="num ltr">{c.instapayPhone}</span>}</div>}
    </div>
  )
}
export function PayInstaForm({ bookingId }: { bookingId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const b = s.bookings.find((x) => x.id === bookingId)!
  const left = b.cashDue - b.cashPaid - R.submittedPaid(b)
  const [amt, setAmt] = useState(left); const [ref, setRef] = useState(''); const [shot, setShot] = useState<string>()
  useCritical('pay-rest-' + bookingId, shot || ref.trim() ? 'إنت بترفع إثبات دفع' : null)
  const dup = ref.trim() ? R.duplicateRef(s, ref, b.id) : null
  if (left <= 0) return <Warn tone="info">كل المبلغ اتبعت ومستني المراجعة.</Warn>
  return (
    <div className="stack">
      <InstaRecipient />
      <div className="row between"><span className="small">المبلغ (باقي {R.n(left)})</span><Stepper label="المبلغ" value={amt} onChange={setAmt} min={Math.min(left, 25)} max={left} step={25} /></div>
      <Field label="الرقم المرجعي" id="pi-ref"><input id="pi-ref" className="input num ltr" value={ref} onChange={(x) => setRef(x.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 20))} placeholder="مثلًا 58731234" />{dup && <span className="tiny errc">الرقم ده اتستخدم قبل كده</span>}</Field>
      <ShotPicker value={shot} onChange={setShot} amount={amt} refNo={ref} />
      <AsyncButton disabled={!!dup} busy="بنرفع الإثبات" delay={600} okSound="booking" onRun={() => st.submitPayment(b.id, { amount: amt, ref, shot })} onDone={(r) => { if (!r) return; ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }); if (r.ok) ui.closeSheet() }}>ابعت للمراجعة</AsyncButton>
    </div>
  )
}

/* ---------- approvals inbox ---------- */
const REASONS = ['الصورة مش واضحة', 'المبلغ مش مطابق', 'الرقم المرجعي مش صحيح', 'التحويل ما وصلش', 'مفيش أماكن لفصلك']
function RejectForm({ onSubmit }: { onSubmit: (reason: string) => void }) {
  const [r, setR] = useState('')
  return (
    <div className="stack">
      <div className="chips" style={{ flexWrap: 'wrap' }}>{REASONS.map((x) => <button key={x} className="chip" aria-pressed={r === x} onClick={() => setR(x)}>{x}</button>)}</div>
      <Field label="السبب (هيوصل للمخدوم)" id="rj"><textarea id="rj" className="input" value={r} onChange={(e) => setR(e.target.value)} /></Field>
      <button className="btn danger" disabled={r.trim().length < 3} onClick={() => onSubmit(r.trim())}>ارفض</button>
    </div>
  )
}
function FlagReview({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [note, setNote] = useState('')
  return <div className="stack"><p className="small" style={{ margin: 0 }}>الاستثناء اللي اتعمل بيه الحجز اتغيّر. قرّر: يكمل بنفس الشروط، أو يتواصل معاه المسؤول.</p><Field label="قرار المراجعة" id="fr-n"><input id="fr-n" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field><AsyncButton disabled={note.trim().length < 3} busy="بنسجّل" onRun={() => st.clearBookingFlag(id, note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>سجّل</AsyncButton></div>
}
function ApprovalCard({ b }: { b: Booking }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const m = s.members.find((x) => x.id === b.memberId)!; const e = s.events.find((x) => x.id === b.eventId)!
  const subs = b.payments.filter((p) => p.status === 'submitted')
  const reject = (fn: (reason: string) => { ok: boolean; msg: string }) => ui.sheet({ title: 'سبب الرفض', body: <RejectForm onSubmit={(reason) => { ui.busy('بنسجّل الرفض', 400).then(() => { const r = fn(reason); ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok ? 'warning' : 'error' }); if (r.ok) ui.closeSheet() }) }} /> })
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 10 }}><span style={{ position: 'relative', flex: 'none' }}><Avatar name={m.name} hue={m.hue} src={m.photo} size={40} /><Img src={e.cover} className="thumb" style={{ position: 'absolute', width: 22, height: 22, bottom: -4, insetInlineEnd: -6, borderRadius: 6, border: '2px solid var(--surf)' }} /></span><div className="grow"><b>{m.name}</b><div className="tiny mute">{s.classes.find((c) => c.id === m.classId)?.short} — {e.title}</div></div><StatusBadge s={b.status} /></div>
      <div className="split2"><div><div className="tiny mute">توكن</div><b className="num">{R.n(b.tokens)}</b></div><div><div className="tiny mute">فلوس ({b.planMethod === 'instapay' ? 'InstaPay' : 'كاش'})</div><b className="num">{R.n(b.cashDue)}</b> <span className="tiny mute">اتأكد {R.n(b.cashPaid)}</span></div></div>
      {b.decision?.tokenExempt && <div className="tiny"><Badge tone="info">اشتراك كاش بالكامل</Badge> <span className="mute">مش خصم ولا مجاني — السعر كله كاش ومحتاج تأكيد دفع عادي</span></div>}
      {b.flag && <div className="card flat stack" style={{ gap: 6 }}><span className="small warnc">{b.flag} — الحجز محتاج مراجعة</span><button className="btn sm sec" onClick={() => ui.sheet({ title: 'مراجعة الحجز', body: <FlagReview id={b.id} /> })}>سجّل المراجعة</button></div>}
      {b.bookedBy && b.bookedBy !== b.memberId && <div className="tiny mute">اتحجز بواسطة {s.staff.find((x) => x.id === b.bookedBy)?.name}</div>}
      {b.approval === 'pending' && <div className="row" style={{ gap: 8 }}><Badge tone="warn">الحجز مستني اعتماد</Badge><span className="grow" />
        <button className="btn sm ghost" onClick={() => reject((reason) => st.decideBooking(b.id, false, reason))}><CircleX size={15} /> ارفض</button>
        <AsyncButton className="btn sm pri" busy="بنعتمد" okSound="approve" onRun={() => st.decideBooking(b.id, true)} onDone={(r) => { if (r) ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }) }}><CircleCheck size={15} /> اعتمد</AsyncButton></div>}
      {subs.map((p) => { const dup = p.ref ? s.bookings.some((x) => x.id !== b.id && x.payments.some((y) => y.ref === p.ref && y.status !== 'rejected')) : false
        return <div key={p.id} className="card flat stack" style={{ gap: 8 }}>
          <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
            {p.shot && <button style={{ border: 0, padding: 0, background: 'none' }} aria-label="كبّر صورة التحويل" onClick={() => ui.sheet({ title: `تحويل ${m.name.split(' ')[0]}`, body: <Img src={p.shot} alt="صورة التحويل" className="shot" style={{ maxHeight: '70vh' }} /> })}><Img src={p.shot} alt="" className="shot-thumb" /></button>}
            <div className="grow"><b className="small">InstaPay {R.n(p.amount)} جنيه</b><div className="tiny mute num">مرجع {p.ref ?? '—'} — {R.fmtDateTime(p.at)}</div>{dup && <div className="tiny errc">الرقم المرجعي ده متسجل في حجز تاني</div>}</div>
          </div>
          <div className="row" style={{ gap: 8 }}><span className="grow" />
            <button className="btn sm ghost" onClick={() => reject((reason) => st.decidePayment(b.id, p.id, false, reason))}><CircleX size={15} /> ارفض التحويل</button>
            <AsyncButton className="btn sm pri" busy="بنأكد" okSound="approve" onRun={() => st.decidePayment(b.id, p.id, true)} onDone={(r) => { if (r) ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: false }) }}><CircleCheck size={15} /> أكّد الاستلام</AsyncButton></div>
        </div> })}
      <button className="link tiny" style={{ justifySelf: 'start' }} onClick={() => nav.go(st.s.role === 'admin' ? 'a-member' : 's-member', m.id)}>ملف المخدوم</button>
    </div>
  )
}
function Approvals() {
  const ready = useWarm()
  const st = useStore(); const { s } = st
  const [tab, setTab] = useState<'all' | 'booking' | 'payment' | 'done'>('all')
  const [ev, setEv] = useState('all')
  const items = R.approvalItems(s, s.userId)
  const ids = [...new Set(items.filter((x) => (tab === 'all' || x.kind === tab) && (ev === 'all' || x.booking.eventId === ev)).map((x) => x.booking.id))]
  s.bookings.filter((b) => b.flag && R.canApprove(s, b, s.userId) && (ev === 'all' || b.eventId === ev) && tab !== 'payment').forEach((b) => { if (!ids.includes(b.id)) ids.push(b.id) })
  const list = ids.map((id) => s.bookings.find((b) => b.id === id)!).sort((a, b) => a.at.localeCompare(b.at))
  const done = s.bookings.flatMap((b) => b.payments.filter((p) => p.decidedBy === s.userId && p.method === 'instapay').map((p) => ({ b, p }))).sort((a, b) => (b.p.decidedAt ?? '').localeCompare(a.p.decidedAt ?? '')).slice(0, 15)
  const myEvents = [...new Set(items.map((x) => x.booking.eventId))]
  return (
    <>
      <TopBar title="الاعتمادات" back sub={s.role === 'admin' ? 'كل الفصول' : `فصل ${s.classes.find((c) => c.id === st.me.classId)?.short ?? ''}`} />
      <div className="scroll-area">
        <Chips label="النوع" value={tab} onChange={setTab} items={[{ id: 'all', label: 'الكل', count: ids.length && tab === 'all' ? ids.length : new Set(items.map((x) => x.booking.id)).size }, { id: 'booking', label: 'حجوزات', count: items.filter((x) => x.kind === 'booking').length }, { id: 'payment', label: 'تحويلات', count: items.filter((x) => x.kind === 'payment').length }, { id: 'done', label: 'اتقرر' }]} />
        {tab !== 'done' && myEvents.length > 1 && <div style={{ marginTop: 6 }}><Chips label="الحدث" value={ev} onChange={setEv} items={[{ id: 'all', label: 'كل الأحداث' }, ...myEvents.map((id) => ({ id, label: s.events.find((e) => e.id === id)!.title.replace('رحلة ', '') }))]} /></div>}
        {tab === 'done' ? (done.length ? <div className="list" style={{ marginTop: 10 }}>{done.map(({ b, p }) => <Row key={p.id} icon={p.shot ? <Img src={p.shot} alt="" className="shot-thumb" style={{ width: 40, height: 52 }} /> : <Receipt size={18} />} title={s.members.find((m) => m.id === b.memberId)?.name} sub={`${R.n(p.amount)} جنيه — ${R.fmtDateTime(p.decidedAt ?? p.at)}${p.reason ? ' — ' + p.reason : ''}`} end={<Badge tone={PAY_TONE[p.status]}>{PAY_LABEL[p.status]}</Badge>} />)}</div> : <Empty icon={<Receipt size={28} />} title="لسه ما قررتش في تحويلات" />)
          : !ready ? <SectionLoader label="بنحمّل الاعتمادات" kind="cards" rows={2} /> : list.length === 0 ? <Empty icon={<Inbox size={28} />} title="مفيش حاجة مستنياك" text="أول ما مخدوم يحجز أو يبعت تحويل InstaPay هيظهر هنا ويوصلك إشعار." />
            : <div className="stack" style={{ marginTop: 10 }}>{list.map((b) => <ApprovalCard key={b.id} b={b} />)}</div>}
        {s.role === 'servant' && <p className="tiny mute" style={{ marginTop: 14 }}>بيظهر هنا بس الأحداث والفصول اللي أمين الخدمة حدّدك فيها مسؤول اشتراكات أو احتياطي، وبشرط تكون مصرّح لك باعتماد المدفوعات.</p>}
        {s.role === 'admin' && <p className="tiny mute" style={{ marginTop: 14 }}>أمين الخدمة بيشوف كل حاجة ويقدر يعتمدها. الحاجات اللي مفيش لها مسؤول مصرّح بتيجي هنا بس.</p>}
      </div>
    </>
  )
}

/* ---------- roles & permissions ---------- */
function Perms() {
  const st = useStore(); const { s } = st; const ui = useUI(); const general = R.scopeOf(s, s.userId).general
  const roles: Role[] = ['member', 'servant', 'score', 'admin']
  return (
    <>
      <TopBar title="الأدوار والصلاحيات" back />
      <div className="scroll-area">
        <Warn tone="info">{general ? 'التغيير بيتطبق فورًا على كل الشاشات. الصلاحيات اللي عليها قفل أساسية للدور ومينفعش تتشال.' : 'صلاحيات الأدوار بيعدّلها أمين عام الخدمة. تقدر تشوفها بس.'}</Warn>
        {PERM_GROUPS.map((g) => (
          <Section key={g.title} title={g.title}>
            <div className="card" style={{ padding: '8px 12px' }}>
              <div className="perm-grid" style={{ paddingBottom: 6, borderBottom: '1px solid var(--line)' }}><span /> {roles.map((r) => <span key={r} className="h">{ROLE_LABEL[r].split(' ')[0] === 'خادم' ? ROLE_LABEL[r].replace('خادم ', '') : ROLE_LABEL[r].split(' ')[0]}</span>)}</div>
              {g.perms.map((p) => (
                <div key={p} className="perm-grid" style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                  <span className="small">{PERM_LABEL[p]}</span>
                  {roles.map((r) => { const on = s.perms[r].includes(p); const locked = LOCKED[r].includes(p as Perm) && on
                    return locked ? <Lock key={r} size={14} className="mute" style={{ justifySelf: 'center' }} aria-label="أساسية" /> : <input key={r} type="checkbox" disabled={!general} checked={on} aria-label={`${PERM_LABEL[p]} — ${ROLE_LABEL[r]}`} onChange={(e) => { const res = st.setRolePerm(r, p, e.target.checked); ui.toast(res.msg, res.ok ? 'ok' : 'err') }} /> })}
                </div>))}
            </div>
          </Section>))}
        <p className="tiny mute">كل تغيير بيتسجل في سجل التدقيق. في التطبيق الحقيقي الصلاحيات بتتحقق على السيرفر مش في الواجهة بس.</p>
      </div>
    </>
  )
}

export { Info, Ticket, ROLE_AR }
export const ManageScreens = { 's-approvals': Approvals, 'a-approvals': Approvals, 'a-perms': Perms }

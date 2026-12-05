/* 0.9.0 screens: attendance correction, member registration approval, family structure settings, class admin, servants coordinator, custom responsibilities */
import { useState } from 'react'
import { UserX, Pencil, Check, X as XIcon, RotateCcw, ClipboardCheck, UserPlus, Users, Settings, KeyRound, Network, Scale, History, Shield } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile, Avatar } from '../ui'
import { AsyncButton, SectionLoader, useWarm } from '../loading'
import * as R from '../engine/rules'
import * as O from '../engine/org'
import { hasPerm } from '../store-comp'
import { structImpact } from '../store-org'
import { PERM_LABEL, PERM_GROUPS, isProtected } from '../engine/perm'
import type { CorrType, FamilyStructure, RegRequest, State, CustomResp } from '../types'

const staffName = (s: State, id?: string) => (id ? s.staff.find((x) => x.id === id)?.name ?? (id === 'system' ? 'النظام' : id) : '—')
const now = () => R.localISO(new Date())

/* ===== تصحيح / إلغاء تسجيل الحضور ===== */
export function CorrectionForm({ attId, type0 = 'cancel' }: { attId: string; type0?: CorrType }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const a = s.attendance.find((x) => x.id === attId)
  const [type, setType] = useState<CorrType>(type0); const [reason, setReason] = useState(''); const [time, setTime] = useState(a?.at.slice(11, 16) ?? ''); const [target, setTarget] = useState('')
  if (!a) return <Empty title="التسجيل مش موجود" />
  const m = s.members.find((x) => x.id === a.memberId)!; const ses = s.sessions.find((x) => x.id === a.sessionId)!
  const mode = O.correctionMode(s, s.userId, a, now())
  const w = R.wallet(s.ledger, s.withdrawals, m.id)
  const tx = s.ledger.find((x) => x.id === a.txId)
  const others = s.sessions.filter((x) => x.classId === ses.classId && x.id !== ses.id && x.status !== 'scheduled' && Math.abs(Date.parse(x.date) - Date.parse(ses.date)) <= 7 * 86400000 && ['vespers', 'meeting', 'liturgy'].includes(x.type))
  const reverse = type === 'time' ? (ses.type === 'meeting' && R.meetingKey(time || '00:00', { ...s.config, meetingCutoff: R.cfgFor(s, ses.classId, 'meetingCutoff') }) !== tx?.item ? a.tokens : 0) : a.tokens
  const add = type === 'time' && reverse ? s.config.values[R.meetingKey(time, { ...s.config, meetingCutoff: R.cfgFor(s, ses.classId, 'meetingCutoff') })] : type === 'activity' && target ? s.config.values[(s.sessions.find((x) => x.id === target)?.type === 'meeting' ? R.meetingKey(a.at.slice(11, 16), s.config) : s.sessions.find((x) => x.id === target)?.type) as keyof typeof s.config.values] ?? 0 : 0
  const short = Math.max(0, reverse - Math.max(0, w.available))
  const isCancel = type === 'cancel' || type === 'wrong'
  if (mode.mode === 'deny') return <Warn tone="err">{mode.why}</Warn>
  return (
    <div className="stack">
      <div className="card flat row" style={{ gap: 10 }}><Avatar name={m.name} hue={m.hue} src={m.photo} size={44} /><div className="small grow"><b>{m.name}</b><div className="tiny mute">{ses.title} — {R.fmtDate(ses.date, true)} {ses.status === 'closed' ? '(اتقفلت)' : ''}</div></div></div>
      <div className="list">
        <Row title={<span className="small">وقت التسجيل</span>} sub={`${a.at.slice(11, 16)}${a.manual ? ' — يدوي' : ''}`} />
        <Row title={<span className="small">سجّله</span>} sub={staffName(s, a.by)} />
        <Row title={<span className="small">التوكن الأصلية</span>} sub={a.tokens ? `${a.tokens} توكن — ${tx ? R.ACTIVITY[tx.item as keyof typeof R.ACTIVITY]?.label ?? tx.item : 'الحركة الأصلية مش متحددة'}` : 'من غير توكن'} />
      </div>
      <Seg label="نوع التصحيح" value={type} onChange={setType} items={[{ id: 'cancel', label: 'إلغاء بالغلط' }, ...(ses.type === 'meeting' ? [{ id: 'time' as CorrType, label: 'الوقت' }] : []), { id: 'activity', label: 'نوع النشاط' }, { id: 'wrong', label: 'تسجيل غلط' }]} />
      <span className="tiny mute">{O.CORR_LABEL[type]}</span>
      {type === 'time' && <Field label="الوقت الصح" id="co-t"><input id="co-t" type="time" className="input" value={time} min={ses.start} max={ses.end} onChange={(e) => setTime(e.target.value)} /></Field>}
      {type === 'activity' && <Field label="الجلسة الصح" id="co-s"><select id="co-s" className="input" value={target} onChange={(e) => setTarget(e.target.value)}><option value="">اختار</option>{others.map((x) => <option key={x.id} value={x.id}>{x.title} — {R.fmtDate(x.date, true)}</option>)}</select></Field>}
      <Field label="السبب (إجباري)" id="co-r"><input id="co-r" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلًا: اتسجل بالغلط مكان أخوه" /></Field>
      <div className="card flat small stack" style={{ gap: 2 }} aria-label="الأثر المالي">
        <b>الأثر على التوكن</b>
        <span>{reverse ? `هيتعكس ${reverse} توكن من الحركة الأصلية` : 'مفيش توكن هتتعكس'}{add ? ` وهيتضاف ${add}` : ''}</span>
        <span className="tiny mute">الرصيد المتاح دلوقتي {R.n(w.available)}. الدفتر مش بيتمسح منه حاجة.</span>
        {short > 0 && <span className="tiny warnc">التوكن اتصرفت أو محجوزة: هيتعكس {R.n(reverse - short)} بس، و{R.n(short)} هيتسجلوا تسوية مفتوحة يراجعها أمين الأسرة. مفيش رصيد هيبقى بالسالب.</span>}
        {isCancel && <span className="tiny mute">السلسلة وشرط حضور الرحلات بيتحسبوا تاني تلقائي.</span>}
      </div>
      <Warn tone={mode.mode === 'direct' ? 'ok' : 'info'}>{mode.mode === 'direct' ? `هيتنفذ على طول (${mode.why}).` : `${mode.why}. هيتبعت طلب لـ${mode.via}: ${mode.approvers.map((x) => staffName(s, x)).join('، ')}.`}</Warn>
      <AsyncButton className={isCancel ? 'btn danger block' : 'btn pri block'} disabled={reason.trim().length < 3 || (type === 'activity' && !target)} busy={mode.mode === 'direct' ? 'بنصحح' : 'بنبعت الطلب'}
        onRun={() => st.correctAttendance(a.id, type, { newTime: type === 'time' ? time : undefined, newSessionId: type === 'activity' ? target : undefined }, reason)}
        onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err', { sound: r.ok ? 'warning' : undefined }); if (r.ok) ui.closeSheet() }}>
        {isCancel ? <UserX size={17} /> : <Pencil size={17} />} {mode.mode === 'direct' ? (isCancel ? 'إلغاء تسجيل الحضور' : 'صحّح الحضور') : 'ابعت طلب التصحيح'}
      </AsyncButton>
    </div>
  )
}

/* member profile: attendance records with correction actions */
export function AttendanceHistory({ memberId }: { memberId: string }) {
  const { s } = useStore(); const ui = useUI()
  if (s.role === 'member' || !hasPerm(s, 'attendance.view')) return null
  const list = s.attendance.filter((a) => a.memberId === memberId).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)
  return <Section title="سجل الحضور">
    {list.length === 0 ? <Empty title="مفيش تسجيلات حضور في الجلسات الأخيرة" /> : <div className="list">{list.map((a) => { const ses = s.sessions.find((x) => x.id === a.sessionId)
      return <Row key={a.id} title={<span className="small" style={{ textDecoration: a.status === 'cancelled' ? 'line-through' : undefined }}>{ses?.title} — {R.fmtDate(ses?.date ?? a.at, true)}</span>} sub={`${a.at.slice(11, 16)} — ${staffName(s, a.by)}${a.corrections?.length ? ' — ' + a.corrections[a.corrections.length - 1].reason : ''}`}
        end={a.status === 'cancelled' ? <Badge tone="mute">اتلغى</Badge> : <span className="row" style={{ gap: 4 }}><span className="num small okc">+{a.tokens}</span><button className="btn sm ghost" aria-label={'تصحيح حضور ' + ses?.title + ' ' + (ses?.date ?? '')} onClick={() => ui.sheet({ title: 'تصحيح الحضور', body: <CorrectionForm attId={a.id} type0="cancel" /> })}><Pencil size={15} /></button></span>} /> })}</div>}
  </Section>
}

/* ===== servant home: class admin card ===== */
export function ClassAdminCard() {
  const { s } = useStore(); const nav = useNav()
  if (s.role !== 'servant') return null
  const mine = O.classesAdministered(s, s.userId); const coord = O.coordinatedFamilies(s, s.userId)
  if (!mine.length && !coord.length) return null
  const regs = s.regRequests.filter((r) => r.status === 'pending' && mine.includes(r.data.classId)).length
  const corr = s.corrections.filter((c) => c.status === 'pending' && O.corrApprovers(s, s.sessions.find((x) => x.id === c.sessionId)?.classId ?? '').ids.includes(s.userId)).length
  return <>
    {mine.map((cid) => { const c = s.classes.find((x) => x.id === cid)!; const sv = s.staff.filter((x) => x.active && x.role === 'servant' && R.staffClasses(s, x.id).includes(cid))
      return <Section key={cid} title={'أمين الفصل — ' + c.name}>
        <div className="card stack" style={{ gap: 8 }}>
          <div className="row" style={{ gap: 6 }}>{sv.map((x) => <Avatar key={x.id} name={x.name} hue={x.hue} src={x.photo} size={26} />)}<span className="tiny mute">{sv.length} خدام — {s.members.filter((m) => m.classId === cid && m.active).length} مخدوم</span></div>
          <div className="chips" style={{ flexWrap: 'wrap' }} role="group" aria-label="إجراءات أمين الفصل">
            <button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('k-reg')}><UserPlus size={14} /> طلبات التسجيل {regs ? <Badge tone="warn">{regs}</Badge> : null}</button>
            <button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('k-att')}><ClipboardCheck size={14} /> تصحيحات الحضور {corr ? <Badge tone="warn">{corr}</Badge> : null}</button>
            <button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('s-class')}><Users size={14} /> تفاصيل وتقارير الفصل</button>
          </div>
          <span className="tiny mute">أمين الفصل مش بيعتمد مدفوعات ولا بيدير صلاحيات إلا لو اتدّاله ده صراحة.</span>
        </div>
      </Section> })}
    {coord.length > 0 && <Section title="أمين الخدام"><Row icon={<IconTile><Network size={16} /></IconTile>} title={coord.map((f) => R.familyName(s, f)).join('، ')} sub="خدام الأسرة وتعييناتهم وطلبات التغيير" onClick={() => nav.go('k-coord')} /></Section>}
  </>
}

/* ===== طلبات تسجيل المخدومين ===== */
export function RegRequests() {
  const st = useStore(); const { s } = st; const ui = useUI(); const ready = useWarm()
  const sc = R.scopeOf(s, s.userId)
  const mineToApprove = s.regRequests.filter((r) => r.status === 'pending' && O.canApproveReg(s, s.userId, r.data.classId))
  const [tab, setTab] = useState<'approve' | 'mine' | 'all'>(mineToApprove.length || s.role === 'admin' ? 'approve' : 'mine')
  const list = tab === 'approve' ? mineToApprove : tab === 'mine' ? s.regRequests.filter((r) => r.by === s.userId) : s.regRequests.filter((r) => sc.all || sc.classes.includes(r.data.classId))
  return (
    <>
      <TopBar title="طلبات تسجيل المخدومين" back sub={`${mineToApprove.length} مستني قرارك`} />
      <div className="scroll-area">
        <Chips label="الطلبات" value={tab} onChange={setTab} items={[{ id: 'approve', label: 'مستني قراري', count: mineToApprove.length }, { id: 'mine', label: 'طلباتي', count: s.regRequests.filter((r) => r.by === s.userId).length }, { id: 'all', label: 'الكل' }]} />
        {!ready ? <SectionLoader kind="list" /> : list.length === 0 ? <Empty icon={<UserPlus size={26} />} title="مفيش طلبات هنا" text={tab === 'approve' ? 'لما خادم يضيف مخدوم في أسرة بتعتمد التسجيل، الطلب بيوصلك هنا.' : undefined} />
          : <div className="stack" style={{ marginTop: 10 }}>{list.map((r) => <RegCard key={r.id} r={r} />)}</div>}
        <p className="tiny mute" style={{ marginTop: 8 }}>المعتمد بيتحدد تلقائي من هيكل الأسرة: أمين الفصل لو موجود، وإلا المسؤول البديل أو أمين الأسرة. لو المعتمد اتغيّر، الطلبات المستنية بتروح للجديد.</p>
      </div>
    </>
  )
  function RegCard({ r }: { r: RegRequest }) {
    const c = s.classes.find((x) => x.id === r.data.classId); const route = O.regApprovers(s, r.data.classId)
    const can = r.status === 'pending' && O.canApproveReg(s, s.userId, r.data.classId)
    const dup = O.possibleDuplicates(s, r.data, r.id)
    return <div className="card stack" style={{ gap: 6 }}>
      <div className="row between"><b>{r.data.name}</b><Badge tone={O.REG_TONE[r.status]}>{O.REG_LABEL[r.status]}</Badge></div>
      <span className="tiny mute">{R.familyName(s, r.familyId)} / {c?.implicit ? 'الأسرة' : c?.short} — أضافه {staffName(s, r.by)} — {R.fmtDateTime(r.at)}</span>
      <span className="tiny">{[r.data.guardianName && 'ولي الأمر: ' + r.data.guardianName, r.data.guardianPhone && 'موبايل ولي الأمر: ' + r.data.guardianPhone, r.data.phone && 'موبايله: ' + r.data.phone, r.data.address && 'العنوان: ' + r.data.address].filter(Boolean).join(' — ') || 'من غير بيانات تواصل'}</span>
      {r.status === 'pending' && <span className="tiny">عند: {route.ids.map((x) => staffName(s, x)).join('، ')} ({route.via})</span>}
      {(dup.members.length > 0 || dup.regs.length > 0) && <Warn tone="warn">ممكن يكون مكرر: {[...dup.members.map((m) => m.name + ' — ' + s.classes.find((k) => k.id === m.classId)?.short), ...dup.regs.map((x) => x.data.name + ' (طلب)')].join('، ')}</Warn>}
      <ol className="tiny" style={{ margin: 0, paddingInlineStart: 16 }} aria-label="الخط الزمني">{r.history.map((h, i) => <li key={i}>{h.what}{h.note ? ': ' + h.note : ''} — {staffName(s, h.by)} — {R.fmtDateTime(h.at)}</li>)}</ol>
      {can && <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <AsyncButton className="btn sm pri" busy="بنعتمد" okSound="approve" onRun={() => st.approveReg(r.id)} onDone={(x) => ui.toast(x.msg, x.ok ? 'ok' : 'err', { sound: false })}><Check size={15} /> اعتماد</AsyncButton>
        <button className="btn sm sec" onClick={() => ui.sheet({ title: 'رجّع الطلب للتصحيح', body: <Decide id={r.id} mode="correction" /> })}><RotateCcw size={15} /> رجّع للتصحيح</button>
        <button className="btn sm ghost" onClick={() => ui.sheet({ title: 'رفض الطلب', body: <Decide id={r.id} mode="reject" /> })}><XIcon size={15} /> رفض</button>
      </div>}
      {r.status === 'correction' && r.by === s.userId && <button className="btn sm pri" onClick={() => ui.sheet({ title: 'تصحيح الطلب', body: <RegEdit r={r} /> })}><Pencil size={15} /> صحّح وابعت تاني</button>}
      {r.creds && ['approved'].includes(r.status) && (r.by === s.userId || can || O.canApproveReg(s, s.userId, r.data.classId)) && <button className="btn sm sec" onClick={() => { const x = st.showRegCreds(r.id); if (!x.ok) ui.toast(x.msg, 'err') }}><KeyRound size={15} /> بيانات الدخول والدعوة</button>}
    </div>
  }
}
function Decide({ id, mode }: { id: string; mode: 'reject' | 'correction' }) {
  const st = useStore(); const ui = useUI(); const [why, setWhy] = useState('')
  return <div className="stack"><Field label={mode === 'reject' ? 'سبب الرفض' : 'المطلوب تصحيحه'} id="dc-w"><input id="dc-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    <AsyncButton className={mode === 'reject' ? 'btn danger block' : 'btn pri block'} disabled={why.trim().length < 3} busy="بنسجّل" onRun={() => st.rejectReg(id, why, mode)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>{mode === 'reject' ? 'ارفض' : 'رجّع للخادم'}</AsyncButton></div>
}
function RegEdit({ r }: { r: RegRequest }) {
  const st = useStore(); const ui = useUI(); const [d, setD] = useState(r.data)
  return <div className="stack">
    <Warn tone="info">{r.history.find((h) => h.note)?.note}</Warn>
    <Field label="الاسم بالكامل" id="re-n"><input id="re-n" className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field>
    <Field label="موبايل ولي الأمر" id="re-p"><input id="re-p" className="input num ltr" value={d.guardianPhone ?? ''} onChange={(e) => setD({ ...d, guardianPhone: e.target.value.replace(/[^0-9]/g, '').slice(0, 11) || undefined })} /></Field>
    <Field label="اسم ولي الأمر" id="re-g"><input id="re-g" className="input" value={d.guardianName ?? ''} onChange={(e) => setD({ ...d, guardianName: e.target.value || undefined })} /></Field>
    <Field label="العنوان" id="re-a"><input id="re-a" className="input" value={d.address ?? ''} onChange={(e) => setD({ ...d, address: e.target.value || undefined })} /></Field>
    <AsyncButton busy="بنبعت" onRun={() => st.resubmitReg(r.id, d)} onDone={(x) => { ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) ui.closeSheet() }}>ابعت تاني للاعتماد</AsyncButton>
  </div>
}

/* ===== تصحيحات الحضور ===== */
export function AttCorrections() {
  const st = useStore(); const { s } = st; const ui = useUI(); const ready = useWarm()
  const sc = R.scopeOf(s, s.userId)
  const classOf = (sid: string) => s.sessions.find((x) => x.id === sid)?.classId ?? ''
  const toMe = s.corrections.filter((c) => c.status === 'pending' && (O.corrApprovers(s, classOf(c.sessionId)).ids.includes(s.userId) || (s.role === 'admin' && (sc.all || sc.classes.includes(classOf(c.sessionId))))))
  const [tab, setTab] = useState<'pending' | 'mine' | 'log' | 'recon'>(toMe.length ? 'pending' : 'log')
  const log = s.attendance.filter((a) => a.corrections?.length && (sc.all || sc.classes.includes(classOf(a.sessionId)))).sort((a, b) => b.corrections![b.corrections!.length - 1].at.localeCompare(a.corrections![a.corrections!.length - 1].at))
  const recon = s.reconciles.filter((r) => R.memberInScope(s, s.userId, r.memberId))
  return (
    <>
      <TopBar title="تصحيحات الحضور" back sub="إلغاء وتصحيح الحضور بحركات توكن مسجلة" />
      <div className="scroll-area">
        <Chips label="القسم" value={tab} onChange={setTab} items={[{ id: 'pending', label: 'مستني قراري', count: toMe.length }, { id: 'mine', label: 'طلباتي', count: s.corrections.filter((c) => c.by === s.userId).length }, { id: 'log', label: 'سجل التصحيحات', count: log.length }, { id: 'recon', label: 'تسويات التوكن', count: recon.filter((r) => r.status === 'open').length }]} />
        {!ready ? <SectionLoader kind="list" /> : <>
          {(tab === 'pending' || tab === 'mine') && ((tab === 'pending' ? toMe : s.corrections.filter((c) => c.by === s.userId)).length === 0 ? <Empty icon={<ClipboardCheck size={26} />} title="مفيش طلبات هنا" /> : <div className="stack" style={{ marginTop: 10 }}>{(tab === 'pending' ? toMe : s.corrections.filter((c) => c.by === s.userId)).map((c) => { const m = s.members.find((x) => x.id === c.memberId)!; const ses = s.sessions.find((x) => x.id === c.sessionId); const a = s.attendance.find((x) => x.id === c.attendanceId)
            return <div key={c.id} className="card stack" style={{ gap: 6 }}>
              <div className="row" style={{ gap: 8 }}><Avatar name={m.name} hue={m.hue} src={m.photo} size={36} /><div className="grow small"><b>{m.name}</b><div className="tiny mute">{ses?.title} {R.fmtDate(ses?.date ?? '', true)} — {a?.at.slice(11, 16)} — {a?.tokens} توكن</div></div><Badge tone={c.status === 'pending' ? 'warn' : c.status === 'applied' ? 'ok' : 'err'}>{c.status === 'pending' ? 'مستني' : c.status === 'applied' ? 'اتنفذ' : 'اترفض'}</Badge></div>
              <span className="small">{O.CORR_LABEL[c.type]}{c.newTime ? ' ← ' + c.newTime : ''}: {c.reason}</span>
              <span className="tiny mute">طلبه {staffName(s, c.by)} — {R.fmtDateTime(c.at)}{c.decidedBy ? ` — قرار ${staffName(s, c.decidedBy)}${c.note ? ': ' + c.note : ''}` : ''}</span>
              {tab === 'pending' && <div className="row" style={{ gap: 6 }}>
                <AsyncButton className="btn sm pri" busy="بننفذ" onRun={() => st.decideCorrection(c.id, true, '')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><Check size={15} /> اعتماد وتنفيذ</AsyncButton>
                <button className="btn sm sec" onClick={() => ui.sheet({ title: 'رفض طلب التصحيح', body: <RejectCorr id={c.id} /> })}><XIcon size={15} /> رفض</button>
              </div>}
            </div> })}</div>)}
          {tab === 'log' && (log.length === 0 ? <Empty icon={<History size={26} />} title="مفيش تصحيحات لسه" /> : <div className="list" style={{ marginTop: 10 }}>{log.map((a) => { const m = s.members.find((x) => x.id === a.memberId)!; const c = a.corrections![a.corrections!.length - 1]
            return <Row key={a.id} icon={<Avatar name={m.name} hue={m.hue} src={m.photo} size={34} />} title={<span className="small">{m.name} — {O.CORR_LABEL[c.type]}</span>} sub={`${c.old} ← ${c.new} — ${c.reason} — ${staffName(s, c.by)}${c.via ? ' (' + c.via + ')' : ''} — ${R.fmtDateTime(c.at)}`} /> })}</div>)}
          {tab === 'recon' && (recon.length === 0 ? <Empty icon={<Scale size={26} />} title="مفيش تسويات" text="لما تصحيح يحتاج يعكس توكن اتصرفت أو اتحجزت، الفرق بيظهر هنا بدل ما الرصيد يبقى بالسالب." /> : <div className="stack" style={{ marginTop: 10 }}>{recon.map((r) => { const m = s.members.find((x) => x.id === r.memberId)!
            return <div key={r.id} className="card stack" style={{ gap: 6 }}>
              <div className="row between"><b className="small">{m.name}</b><Badge tone={r.status === 'open' ? 'warn' : 'ok'}>{r.status === 'open' ? `مفتوحة — فاضل ${r.amount - r.applied}` : 'اتقفلت'}</Badge></div>
              <span className="tiny">{r.why} — المطلوب {r.amount}، اتعكس {r.applied}. الرصيد المتاح دلوقتي {R.n(R.wallet(s.ledger, s.withdrawals, r.memberId).available)}.</span>
              {r.resolution && <span className="tiny mute">{r.resolution} — {staffName(s, r.resolvedBy)}</span>}
              {r.settleRequest && r.status === 'open' && <Badge tone="info">طلب تنازل من {staffName(s, r.settleRequest.by)}: {r.settleRequest.note}</Badge>}
              {r.status === 'open' && s.role === 'admin' && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'تسوية', body: <ResolveRecon id={r.id} /> })}><Scale size={15} /> قرار التسوية</button>}
            </div> })}</div>)}
        </>}
      </div>
    </>
  )
}
function RejectCorr({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [why, setWhy] = useState('')
  return <div className="stack"><Field label="سبب الرفض" id="rc-w"><input id="rc-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field><AsyncButton className="btn danger block" disabled={why.trim().length < 3} busy="بنرفض" onRun={() => st.decideCorrection(id, false, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>ارفض</AsyncButton></div>
}
function ResolveRecon({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const [note, setNote] = useState('')
  return <div className="stack">
    <p className="small" style={{ margin: 0 }}>اختار: اخصم المتاح دلوقتي من رصيده (من غير سالب)، أو اقفلها بتنازل مسجّل بقرارك.</p>
    <Field label="القرار" id="rr-n"><input id="rr-n" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" disabled={note.trim().length < 3} busy="بنخصم" onRun={() => st.resolveReconcile(id, 'apply', note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>اخصم المتاح</AsyncButton>
    {R.scopeOf(st.s, st.s.userId).general || hasPerm(st.s, 'reconcile.waive')
      ? <AsyncButton className="btn sec block" disabled={note.trim().length < 3} busy="بنقفل" onRun={() => st.resolveReconcile(id, 'waive', note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>تنازل نهائي بقرار</AsyncButton>
      : <><p className="tiny mute" style={{ margin: 0 }}>التنازل النهائي عن فرق مالي لأمين عام الخدمة أو لحد معاه صلاحية مالية مفوّضة.</p><AsyncButton className="btn sec block" disabled={note.trim().length < 3} busy="بنبعت" onRun={() => st.requestSettlement(id, note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>اطلب تنازل من أمين عام الخدمة</AsyncButton></>}
  </div>
}

/* ===== إعدادات الهيكل الإداري للأسرة ===== */
export function StructSettings({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId)
  const fams = s.org.families.filter((f) => !f.archived && (sc.general || sc.families.includes(f.id)))
  const [fid, setFid] = useState(param && fams.some((f) => f.id === param) ? param : fams[0]?.id ?? '')
  const f = s.org.families.find((x) => x.id === fid)
  const [c, setC] = useState<FamilyStructure>(() => O.structOf(s, fid))
  const [shownFor, setShownFor] = useState(fid)
  if (shownFor !== fid) { setShownFor(fid); setC(O.structOf(s, fid)) }
  if (!f) return <><TopBar title="هيكل الأسرة" back /><div className="scroll-area"><Empty title="مفيش أسر ضمن نطاقك" /></div></>
  const imp = structImpact(s, fid, c)
  const dirty = JSON.stringify(c) !== JSON.stringify(O.structOf(s, fid))
  const famStaff = s.staff.filter((x) => x.active && x.role === 'servant' && R.staffClasses(s, x.id).some((k) => R.familyOfClass(s, k) === fid))
  const classes = s.classes.filter((k) => k.familyId === fid && !k.archived)
  const sw = (k: keyof FamilyStructure, label: string, hint?: string) => <div className="row between" style={{ gap: 8 }}><span className="small">{label}{hint && <div className="tiny mute">{hint}</div>}</span><Switch label={label} on={!!c[k]} onChange={(v) => setC({ ...c, [k]: v })} /></div>
  const resp = (k: keyof FamilyStructure['responsible'], label: string) => <Field label={label} id={'rs-' + k}><select id={'rs-' + k} className="input" value={c.responsible[k] ?? ''} onChange={(e) => setC({ ...c, responsible: { ...c.responsible, [k]: e.target.value || undefined } })}><option value="">أمين الأسرة (افتراضي)</option>{famStaff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
  const save = () => ui.confirm({ title: 'تحفظ هيكل ' + f.name + '؟', body: imp.lines.length ? imp.lines.map((l) => '• ' + l.t).join('\n') : 'مفيش أثر على التعيينات أو الطلبات.', ok: imp.needsPlan ? 'أكّد خطة النقل واحفظ' : 'احفظ', danger: imp.needsPlan, onOk: () => { const r = st.saveStructure(fid, c, imp.needsPlan); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })
  const history = s.audit.filter((a) => ['إعدادات الهيكل الإداري', 'أمين فصل', 'أمين خدام', 'تغيير هيكل الأسرة', 'إنهاء تعيين أمين فصل', 'إنهاء تعيين أمين خدام'].includes(a.action) && a.detail.includes(f.name.replace('أسرة ', ''))).slice(0, 8)
  return (
    <>
      <TopBar title="إعدادات الهيكل الإداري للأسرة" back sub={O.structureLabel(O.structOf(s, fid))} />
      <div className="scroll-area">
        {fams.length > 1 && <Chips label="الأسرة" value={fid} onChange={setFid} items={fams.map((x) => ({ id: x.id, label: x.name }))} />}
        <Section title="الهيكل">
          <div className="stack">
            {sw('useClasses', 'استخدام نظام الفصول', 'لو مقفول: المخدومين والخدام على الأسرة مباشرة')}
            {c.useClasses && sw('classAdmins', 'تفعيل دور أمين الفصل', 'أمين لكل فصل بيعتمد التسجيل ويراجع الحضور')}
            {sw('coordinator', 'تفعيل دور أمين الخدام', 'اختياري: بينسّق الخدام من غير صلاحيات مالية أو سرية')}
            {sw('multiAssign', 'السماح بتعدد تعيينات الخدام')}
          </div>
        </Section>
        <Section title="الاعتمادات">
          <div className="stack">
            <Seg label="اعتماد المخدومين الجدد" value={c.regApproval} onChange={(v) => setC({ ...c, regApproval: v })} items={[{ id: 'approval', label: 'بطلب واعتماد' }, { id: 'direct', label: 'الخادم يضيف مباشرة' }]} />
            {resp('regBackup', 'المسؤول البديل عن اعتماد المخدومين')}
            <Seg label="تصحيح الحضور" value={c.attCorrection} onChange={(v) => setC({ ...c, attCorrection: v })} items={[{ id: 'direct', label: 'الخادم مباشرة' }, ...(c.classAdmins && c.useClasses ? [{ id: 'class_admin' as const, label: 'باعتماد أمين الفصل' }] : []), { id: 'family_admin', label: 'باعتماد أمين الأسرة' }]} />
            {sw('attOwnOnly', 'الخادم يصحح تسجيلاته هو بس مباشرة')}
            <Field label="مهلة التصحيح المباشر (ساعات)" id="st-w"><input id="st-w" type="number" className="input num" min={1} max={720} value={c.attWindowHours} onChange={(e) => setC({ ...c, attWindowHours: Number(e.target.value) })} /></Field>
            <Seg label="بعد قفل الجلسة" value={c.attAfterClose} onChange={(v) => setC({ ...c, attAfterClose: v })} items={[{ id: 'family_admin', label: 'محتاج أمين الأسرة' }, { id: 'same', label: 'نفس القواعد' }]} />
          </div>
        </Section>
        <Section title="المسؤولين">
          <div className="stack">{resp('attendanceReview', 'مراجعة الحضور')}{resp('followups', 'متابعة الافتقاد')}{resp('bookings', 'الحجوزات والاشتراكات')}{resp('competitions', 'المسابقات')}
            <span className="tiny mute">المسؤولين هنا للتوجيه والإشعارات. اعتماد المدفوعات بيفضل بصلاحية مالية صريحة.</span></div>
        </Section>
        <Section title="معاينة الهيكل">
          <div className="card flat stack" style={{ gap: 4 }} aria-label="معاينة الهيكل">
            <span className="small"><b>{f.name}</b> — أمين الأسرة: {f.adminIds.map((x) => staffName(s, x)).join('، ')}</span>
            {c.coordinator && <span className="small">↳ أمين الخدام: {staffName(s, f.coordinatorId)}{!f.coordinatorId && <span className="warnc"> (مش متعيّن)</span>}</span>}
            {c.useClasses ? classes.filter((k) => !k.implicit).map((k) => <span key={k.id} className="small">↳ {k.name}{c.classAdmins ? ` — أمين الفصل: ${k.adminId ? staffName(s, k.adminId) : 'مش متعيّن'}` : ''} — {s.staff.filter((x) => x.active && x.role === 'servant' && R.staffClasses(s, x.id).includes(k.id)).length} خدام</span>)
              : <span className="small">↳ {famStaff.length} خدام ← {s.members.filter((m) => classes.some((k) => k.id === m.classId) && m.active).length} مخدوم (مباشرة)</span>}
            <span className="tiny mute">التسجيل: {c.regApproval === 'approval' ? (c.classAdmins && c.useClasses ? 'أمين الفصل ← لو مش موجود: ' : '') + (c.responsible.regBackup ? staffName(s, c.responsible.regBackup) : 'أمين الأسرة') : 'مباشر'} — التصحيح: {c.attCorrection === 'direct' ? 'مباشر' : c.attCorrection === 'class_admin' ? 'أمين الفصل' : 'أمين الأسرة'}</span>
          </div>
        </Section>
        {imp.lines.length > 0 && <Section title="أثر التغيير قبل الحفظ"><div className="stack" style={{ gap: 6 }}>{imp.lines.map((l, i) => <Warn key={i} tone={l.tone}>{l.t}</Warn>)}<span className="tiny mute">الحسابات والمحافظ والحضور والحجوزات مش بتتمسح مع أي تغيير في الهيكل.</span></div></Section>}
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button className="btn sec" onClick={() => setC({ ...O.DEFAULT_STRUCTURE })}><RotateCcw size={15} /> الافتراضي</button>
          <button className="btn sec" disabled={!dirty} onClick={() => setC(O.structOf(s, fid))}>إلغاء</button>
          <button className="btn pri grow" disabled={!dirty} onClick={save}>احفظ</button>
        </div>
        {O.structOf(s, fid).useClasses && O.structOf(s, fid).classAdmins && <Section title="أمناء الفصول">
          <div className="list">{classes.filter((k) => !k.implicit).map((k) => { const sv = s.staff.filter((x) => x.active && x.role === 'servant' && R.staffClasses(s, x.id).includes(k.id))
            return <div key={k.id} className="li" style={{ gap: 8 }}><span className="small grow">{k.name}</span><select className="input" style={{ maxWidth: 170 }} aria-label={'أمين ' + k.name} value={k.adminId ?? ''} onChange={(e) => { const v = e.target.value || undefined; const r = st.setClassAdmin(k.id, v, v ? 'تعيين من إعدادات الهيكل' : 'شيل من إعدادات الهيكل'); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}><option value="">من غير</option>{sv.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div> })}</div>
        </Section>}
        {O.structOf(s, fid).coordinator && <Section title="أمين الخدام"><select className="input" aria-label="أمين الخدام" value={f.coordinatorId ?? ''} onChange={(e) => { const r = st.setCoordinator(fid, e.target.value || undefined); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}><option value="">من غير</option>{famStaff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Section>}
        <Section title="سجل التغييرات">{history.length === 0 ? <p className="tiny mute" style={{ margin: 0 }}>مفيش تغييرات لسه.</p> : <div className="list">{history.map((a) => <Row key={a.id} title={<span className="small">{a.action}</span>} sub={`${a.detail} — ${staffName(s, a.by)} — ${R.fmtDateTime(a.at)}`} />)}</div>}</Section>
        <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => nav.go('a-org')}><Network size={15} /> شجرة الأسر والفصول</button>
      </div>
    </>
  )
}

/* ===== أمين الخدام ===== */
export function CoordView() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const fams = s.role === 'admin' ? s.org.families.filter((f) => O.structOf(s, f.id).coordinator && R.scopeOf(s, s.userId).families.concat(R.scopeOf(s, s.userId).general ? s.org.families.map((x) => x.id) : []).includes(f.id)).map((f) => f.id) : O.coordinatedFamilies(s, s.userId)
  return (
    <>
      <TopBar title="أمين الخدام" back sub={fams.map((f) => R.familyName(s, f)).join('، ') || '—'} />
      <div className="scroll-area">
        {fams.length === 0 ? <Empty icon={<Network size={26} />} title="مفيش أسرة بتنسّق خدامها" /> : fams.map((fid) => { const sv = s.staff.filter((x) => x.active && x.role === 'servant' && R.staffClasses(s, x.id).some((k) => R.familyOfClass(s, k) === fid))
          return <Section key={fid} title={R.familyName(s, fid) + ` (${sv.length} خادم)`}>
            <div className="list">{sv.map((x) => { const cls = R.staffClasses(s, x.id); const follow = s.followups.filter((f) => f.by === x.id).length
              return <Row key={x.id} icon={<Avatar name={x.name} hue={x.hue} src={x.photo} size={36} />} title={<span className="small">{x.name}{O.classesAdministered(s, x.id).length ? <Badge tone="gold">أمين فصل</Badge> : null}</span>} sub={`${cls.map((k) => s.classes.find((c) => c.id === k)?.short).join('، ')} — ${follow} افتقاد مسجّل`} end={s.role === 'servant' ? <button className="btn sm sec" onClick={() => ui.sheet({ title: 'طلب تغيير تعيين ' + x.name, body: <AssignReq staffId={x.id} /> })}>اطلب تغيير</button> : undefined} /> })}</div>
          </Section> })}
        <p className="tiny mute" style={{ marginTop: 8 }}>أمين الخدام بيشوف الخدام وتعييناتهم ويطلب تغييرات من أمين الأسرة. مش بيعتمد مدفوعات ولا بيشوف ملاحظات الافتقاد السرية ولا بيغيّر صلاحيات.</p>
      </div>
    </>
  )
}
function AssignReq({ staffId }: { staffId: string }) {
  const st = useStore(); const ui = useUI(); const [note, setNote] = useState('')
  return <div className="stack"><Field label="التغيير المطلوب" id="ar-n"><input id="ar-n" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلًا: ينضم لفصل تانية ثانوي مؤقتًا" /></Field><AsyncButton disabled={note.trim().length < 5} busy="بنبعت" onRun={() => st.requestAssignmentChange(staffId, note)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>ابعت لأمين الأسرة</AsyncButton></div>
}

/* ===== المسؤوليات المخصصة ===== */
export function CustomRoles() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const general = R.scopeOf(s, s.userId).general
  const list = s.config.customResp ?? []
  const open = (x?: CustomResp) => ui.sheet({ title: x ? 'تعديل مسؤولية' : 'مسؤولية جديدة', body: <RespForm x={x} /> })
  return (
    <>
      <TopBar title="المسؤوليات المخصصة" back sub="حزم صلاحيات بتتدّى للخدام" end={general ? <button className="btn sm pri" aria-label="مسؤولية جديدة" onClick={() => open()}><Shield size={15} /> جديدة</button> : undefined} />
      <div className="scroll-area">
        {!general && <Warn tone="info">المسؤوليات المخصصة بيعملها أمين عام الخدمة. تقدر تدّيها لخدام أسرتك من ملف الخادم.</Warn>}
        {list.length === 0 ? <Empty icon={<Shield size={26} />} title="مفيش مسؤوليات مخصصة" text="مثلًا: «مسؤول الافتقاد» بصلاحيات الافتقاد بس." /> : <div className="list" style={{ marginTop: 10 }}>{list.map((x) => <Row key={x.id} icon={<IconTile><Shield size={16} /></IconTile>} title={<span className="small">{x.label} {!x.active && <Badge tone="mute">موقوفة</Badge>}</span>} sub={x.perms.map((p) => PERM_LABEL[p as keyof typeof PERM_LABEL] ?? p).join('، ')} onClick={general ? () => open(x) : undefined} />)}</div>}
        <p className="tiny mute" style={{ marginTop: 8 }}>صلاحيات الإدارة العامة والفلوس محمية ومش بتتحط في مسؤولية مخصصة.</p>
      </div>
    </>
  )
}
function RespForm({ x }: { x?: CustomResp }) {
  const st = useStore(); const ui = useUI()
  const [d, setD] = useState<CustomResp>(x ?? { id: '', label: '', perms: [], active: true })
  return <div className="stack">
    <Field label="اسم المسؤولية" id="cr-l"><input id="cr-l" className="input" value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} placeholder="مثلًا: مسؤول الافتقاد" /></Field>
    {PERM_GROUPS.map((g) => { const ps = g.perms.filter((p) => !isProtected(p)); if (!ps.length) return null
      return <div key={g.title} className="stack" style={{ gap: 4 }}><b className="tiny">{g.title}</b>{ps.map((p) => <label key={p} className="row small" style={{ gap: 8 }}><input type="checkbox" checked={d.perms.includes(p)} onChange={() => setD({ ...d, perms: d.perms.includes(p) ? d.perms.filter((y) => y !== p) : [...d.perms, p] })} /> {PERM_LABEL[p]}</label>)}</div> })}
    <div className="row between"><span className="small">مفعّلة</span><Switch label="مفعّلة" on={d.active} onChange={(v) => setD({ ...d, active: v })} /></div>
    <AsyncButton busy="بنحفظ" onRun={() => st.saveCustomResp(d)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ</AsyncButton>
  </div>
}

export const OrgScreens2 = {
  'k-reg': () => <RegRequests />, 'k-att': () => <AttCorrections />, 'k-struct': ({ param }: { param?: string }) => <StructSettings key={param} param={param} />,
  'k-coord': () => <CoordView />, 'k-roles': () => <CustomRoles />,
}
void Settings

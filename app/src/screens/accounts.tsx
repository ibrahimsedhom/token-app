/* «إدارة الحسابات» (§171–177): accounts, invitations, password reset links, suspension, sessions, recovery requests,
   and the public screens (forgot password, reset, activation, change password, simulated inbox, suspended, session expired).
   Simulation with fictional accounts — NOT real authentication. Existing passwords are never shown. */
import { useState } from 'react'
import { UserCog, KeyRound, Link2, Copy, Send, Ban, RotateCcw, Smartphone, ShieldAlert, Mail, CheckCircle2, AlertTriangle, LogIn, Clock, Inbox } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Field, Avatar, Switch } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import { ROLE_LABEL } from '../engine/perm'
import { scopeLabel } from '../engine/authz'
import { gaRecoveryState, acctOf, accountBlock, checkToken, linkOf, live, isSuspended, privileged, secOf, SEC_LIMITS, PURPOSE_AR, STATUS_AR, deletionSnapshot, waCheck, owedList } from '../store-accounts'
import { BulkAccounts } from './ops'
import { copyText } from '../fileio'
import type { State, Invite } from '../types'

const nowISO = () => R.localISO(new Date())
const sName = (s: State, id?: string) => s.staff.find((x) => x.id === id)?.name ?? s.members.find((x) => x.id === id)?.name ?? '—'
const when = (iso?: string) => (iso ? iso.replace('T', ' ').slice(0, 16) : '—')
function acctStatus(s: State, id: string) {
  const x = acctOf(s, id)!; const inv = [...s.invites].reverse().find((i) => i.memberId === id && (i.purpose ?? 'activation') === 'activation')
  // closure states (§205): account access and financial entitlement are separate — the balance stays recorded
  const dl = s.deletions.find((d) => d.memberId === id && d.status !== 'rejected')
  if (dl?.status === 'closed') return { key: 'closed', label: 'مقفول (الرصيد محفوظ)', tone: 'mute' as const }
  if (dl?.status === 'settling') return { key: 'settling', label: 'الدخول مقفول — التسوية المالية مستنية', tone: 'warn' as const }
  if (dl?.status === 'approved') return { key: 'settlement', label: 'الإغلاق اتوافق عليه — التسوية مستنية (الدخول لسه شغال)', tone: 'warn' as const }
  if (dl?.status === 'requested') return { key: 'closure', label: 'طلب إغلاق', tone: 'warn' as const }
  if (isSuspended(x)) return { key: 'suspended', label: 'موقوف', tone: 'err' as const }
  if (x.a.password && !x.a.mustChange) return { key: 'active', label: 'مفعّل', tone: 'ok' as const }
  if (inv && live(inv)) return { key: 'invited', label: 'دعوة ' + STATUS_AR[inv.status], tone: 'gold' as const }
  if (x.a.username && x.a.password && x.a.mustChange) return { key: 'temp', label: 'كلمة سر مؤقتة', tone: 'warn' as const }
  return { key: 'none', label: 'مش متفعّل', tone: 'mute' as const }
}
function inScopeAccounts(s: State) {
  const sc = R.scopeOf(s, s.userId)
  const ms = s.members.filter((m) => sc.all || sc.classes.includes(m.classId))
  const ss = s.staff.filter((x) => x.id !== s.userId && (x.role !== 'super' || sc.super) && ((sc.general && R.generalOver(s, s.userId, x.id)) || (R.staffInScope(s, s.userId, x.id) && x.role !== 'admin')))
  return [...ss.map((a) => ({ id: a.id, name: a.name, username: a.username, kind: 'staff' as const, role: ROLE_LABEL[a.role] + (a.general ? ' (عام)' : ''), hue: a.hue, photo: a.photo })), ...ms.map((a) => ({ id: a.id, name: a.name, username: a.username, kind: 'member' as const, role: 'مخدوم — ' + (s.classes.find((c) => c.id === a.classId)?.name ?? ''), hue: a.hue, photo: a.photo }))]
}

function AccountsCenter({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav()
  const [tab, setTab] = useState<'list' | 'req' | 'del' | 'bulk' | 'sec'>(param === 'bulk' ? 'bulk' : param === 'del' ? 'del' : param === 'sec' ? 'sec' : 'list')
  const [f, setF] = useState<'all' | 'invited' | 'none' | 'suspended' | 'staff'>('all'); const [q, setQ] = useState('')
  if (param && param !== 'bulk' && param !== 'del' && param !== 'sec') return <AccountDetail id={param} />
  const all = inScopeAccounts(s)
  const rows = all.filter((a) => { const st = acctStatus(s, a.id).key; return (f === 'all' || (f === 'staff' ? a.kind === 'staff' : f === 'none' ? st === 'none' || st === 'temp' : st === f)) && (!q || a.name.includes(q) || (a.username ?? '').includes(q)) })
  const reqs = s.recoveries.filter((r) => r.status === 'requested' && !accountBlock(s, s.userId, r.accountId, 'accounts.password.reset.issue'))
  return <>
    <TopBar title="إدارة الحسابات" back sub="دعوات التفعيل وروابط كلمة السر والإيقاف" />
    <div className="scroll-area">
      <Chips label="القسم" value={tab} onChange={setTab} items={[{ id: 'list', label: 'الحسابات' }, { id: 'req', label: 'طلبات الاسترجاع', count: reqs.length }, { id: 'del', label: 'طلبات الحذف', count: s.deletions.filter((x) => x.status === 'requested').length }, { id: 'bulk', label: 'تجهيز بالجملة' }, { id: 'sec', label: 'إعدادات الأمان' }]} />
      {tab === 'list' && <>
        <Field label="بحث" id="ac-q"><input id="ac-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم أو اسم مستخدم" /></Field>
        <Chips label="الحالة" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل', count: all.length }, { id: 'invited', label: 'مستني تفعيل' }, { id: 'none', label: 'مش متفعّل' }, { id: 'suspended', label: 'موقوف' }, { id: 'staff', label: 'خدام وأمناء' }]} />
        <div className="list" style={{ marginTop: 8 }}>{rows.slice(0, 80).map((a) => { const st = acctStatus(s, a.id)
          return <Row key={a.id} icon={<Avatar name={a.name} hue={a.hue} src={a.photo} size={36} />} title={a.name} sub={`${a.role}${a.username ? ' — ' + a.username : ''}`} end={<Badge tone={st.tone}>{st.label}</Badge>} onClick={() => nav.go('k-accounts', a.id)} /> })}</div>
        {rows.length > 80 && <p className="tiny mute">بيظهر أول 80 — استخدم البحث.</p>}
        {!rows.length && <Empty icon={<UserCog size={26} />} title="مفيش حسابات هنا" />}
      </>}
      {tab === 'req' && <RecoveryRequests />}
      {tab === 'del' && <DeletionRequests />}
      {tab === 'bulk' && <BulkAccounts />}
      {tab === 'sec' && <SecuritySettings />}
    </div>
  </>
}
function RecoveryRequests() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const list = s.recoveries.filter((r) => !accountBlock(s, s.userId, r.accountId, 'accounts.view') || r.by === s.userId)
  if (!list.length) return <Empty icon={<KeyRound size={24} />} title="مفيش طلبات استرجاع" text="الخادم بيطلب رابط إعادة تعيين لمخدوم، والمسؤول عن الحسابات بيصدره." />
  return <div className="stack" style={{ marginTop: 10 }}>{list.map((r) => { const canIssue = !accountBlock(s, s.userId, r.accountId, 'accounts.password.reset.issue')
    return <div key={r.id} className="card stack" style={{ gap: 4 }}>
      <div className="row between"><b className="small">{sName(s, r.accountId)}</b><Badge tone={r.status === 'requested' ? 'warn' : r.status === 'issued' ? 'ok' : 'mute'}>{r.status === 'requested' ? 'مستني' : r.status === 'issued' ? 'اتصدر رابط' : 'اترفض'}</Badge></div>
      <span className="tiny">طلب من {sName(s, r.by)} — {when(r.at)} — {r.note}</span>
      {r.status === 'requested' && canIssue && <div className="row" style={{ gap: 6 }}><AsyncButton className="btn sm pri" busy="بنصدر" onRun={() => st.issueReset(r.accountId)} onDone={(x) => { ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) nav.go('k-accounts', r.accountId) }}>أصدر رابط</AsyncButton><AsyncButton className="btn sm sec" busy="…" onRun={() => st.rejectReset(r.id, 'مرفوض')} onDone={(x) => ui.toast(x.msg, x.ok ? 'ok' : 'err')}>ارفض</AsyncButton></div>}
    </div> })}</div>
}
function DeletionRequests() {
  const st = useStore(); const { s } = st; const ui = useUI(); const [note, setNote] = useState<Record<string, string>>({})
  const list = s.deletions.filter((x) => !accountBlock(s, s.userId, x.memberId, 'accounts.delete.review'))
  if (!list.length) return <Empty icon={<KeyRound size={24} />} title="مفيش طلبات حذف" text="طلب الحذف بيوصل للمسؤول عن أسرة المخدوم. الرصيد مش بيتلغي تلقائي." />
  return <div className="stack" style={{ marginTop: 10 }}>{list.map((x) => { const sn = deletionSnapshot(s, x.memberId)
    return <div key={x.id} className="card stack" style={{ gap: 6 }} aria-label={'طلب حذف ' + sName(s, x.memberId)}>
      <div className="row between"><b className="small">{sName(s, x.memberId)}</b><Badge tone={x.status === 'requested' ? 'warn' : x.status === 'rejected' ? 'mute' : x.status === 'approved' || x.status === 'settling' ? 'warn' : 'ok'}>{{ requested: 'طلب إغلاق', approved: 'التسوية مستنية', rejected: 'اترفض', settling: 'الدخول مقفول — التسوية مستنية', closed: 'اتقفل' }[x.status]}</Badge></div>
      <span className="tiny">{when(x.at)} — {x.reason}</span>
      <div className="stack" style={{ gap: 2 }} aria-label="ملخص التسوية"><b className="tiny">ملخص التسوية</b><span className="tiny">الرصيد المتاح {sn.available} · محجوز {sn.reserved} · تسويات مفتوحة {sn.reconcileOpen} · كاش مطلوب {sn.cashDue}</span><span className="tiny">حجوزات مفتوحة {sn.openBookings} · سحب مستني {sn.pendingWithdrawals}</span></div>
      <span className="tiny mute">الرصيد مش بيتلغي تلقائي — التسوية قرار صاحب المنتج (مقترح، غير معتمد).</span>
      {x.status === 'requested' && <>
        <input className="input" aria-label="ملاحظة القرار" value={note[x.id] ?? ''} onChange={(e) => setNote({ ...note, [x.id]: e.target.value })} />
        <div className="row" style={{ gap: 6 }}>
          <button className="btn sm pri" onClick={() => { const r = st.decideDeletion(x.id, true, note[x.id] ?? ''); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>وافق</button>
          <button className="btn sm" onClick={() => { const r = st.decideDeletion(x.id, false, note[x.id] ?? ''); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>ارفض</button>
        </div></>}
      {x.status === 'approved' && <input className="input" aria-label="ملاحظة التسوية" value={note[x.id] ?? ''} onChange={(e) => setNote({ ...note, [x.id]: e.target.value })} />}
      {x.status === 'approved' && <button className="btn sm danger" onClick={() => ui.confirm({ title: 'تقفل الحساب وتخفي البيانات؟', body: 'البيانات الشخصية هتتخفي، وسجل التوكن هيفضل محفوظ والرصيد مش هيتلغي.', ok: 'اقفل الحساب', danger: true, onOk: () => { const r = st.closeAccount(x.id, 'retain', note[x.id] || 'الرصيد محفوظ مسجّل لحد قرار التسوية'); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>اقفل الحساب (الرصيد يفضل مسجّل)</button>}
      {x.status === 'settling' && <><Warn tone="info">الدخول اتقفل يوم {(x.accessClosedAt ?? '').slice(0, 10)}. البيانات الشخصية لسه موجودة لحد ما التسوية تخلص، والإغلاق النهائي بيخفيها.</Warn>
        {owedList(sn) ? <span className="tiny warnc">الإغلاق النهائي مستني: {owedList(sn)}</span>
          : <button className="btn sm danger" onClick={() => { const r = st.finalizeClosure(x.id, note[x.id] ?? ''); ui.toast(r.msg, r.ok ? 'ok' : 'err') }}>إغلاق نهائي</button>}</>}
      {x.status === 'closed' && <span className="tiny">التسوية: الرصيد محفوظ مسجّل — {x.settlementNote}</span>}
    </div> })}</div>
}
function SecuritySettings() {
  const st = useStore(); const { s } = st; const ui = useUI(); const sec = secOf(s)
  const [v, setV] = useState(sec); const general = R.scopeOf(s, s.userId).general
  const num = (k: keyof typeof SEC_LIMITS, label: string) => <Field label={`${label} (${SEC_LIMITS[k][0]}–${SEC_LIMITS[k][1]})`} id={'sec-' + k}><input id={'sec-' + k} type="number" className="input" disabled={!general} value={v[k]} min={SEC_LIMITS[k][0]} max={SEC_LIMITS[k][1]} onChange={(e) => setV({ ...v, [k]: +e.target.value })} /></Field>
  return <div className="stack" style={{ marginTop: 10 }}>
    {!general && <Warn tone="info">الإعدادات دي بيغيرها أمين عام الخدمة.</Warn>}
    {num('activationHours', 'صلاحية رابط التفعيل بالساعات')}{num('resetMinutes', 'صلاحية رابط تغيير كلمة السر بالدقايق')}{num('maxResetPerHour', 'أقصى طلبات «نسيت كلمة السر» في الساعة')}
    <div className="row between"><span className="small">إنهاء كل الجلسات بعد تغيير كلمة السر برابط</span><Switch label="إنهاء الجلسات" on={v.revokeSessionsOnReset} onChange={(x) => general && setV({ ...v, revokeSessionsOnReset: x })} /></div>
    {general && <AsyncButton className="btn pri block" busy="بنحفظ" onRun={() => st.saveSecurity(v)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>احفظ</AsyncButton>}
    <p className="tiny mute">قيم مقترحة مستنية اعتماد صاحب المنتج: التفعيل 72 ساعة، تغيير كلمة السر 30 دقيقة.</p>
    <GaRecovery />
  </div>
}
/** §204: two recovery paths for the General Admin — a designated backup administrator and an offline emergency procedure */
function GaRecovery() {
  const st = useStore(); const { s } = st; const ui = useUI(); const g = gaRecoveryState(s); const general = R.scopeOf(s, s.userId).general
  const [b, setB] = useState(secOf(s).backupAdminId ?? '')
  const admins = s.staff.filter((x) => x.role === 'admin' && x.active && !x.suspended)
  return <Section title="استرجاع حساب أمين عام الخدمة"><div className="card stack" style={{ gap: 6 }} aria-label="استرجاع أمين عام الخدمة">
    {g.singlePoint ? <Warn tone="err">الاسترجاع معتمد على شخص واحد: مفيش أمين عام تاني ولا مسؤول احتياطي. عيّن مسؤول احتياطي.</Warn> : <Warn tone="ok">مسارات الاسترجاع: {g.generals} أمين عام{g.backup ? ` + المسؤول الاحتياطي ${g.backup}` : ''}.</Warn>}
    <b className="small">المسار 1: مسؤول احتياطي موثوق</b>
    <span className="tiny mute">يقدر يعمل رابط تغيير كلمة سر لأمين عام الخدمة وينهي جلساته بس — من غير ما يشوف كلمة السر، وكل أمين عام بيوصله تنبيه أمني.</span>
    {general && <><select id="ga-b" className="input" aria-label="المسؤول الاحتياطي" value={b} onChange={(e) => setB(e.target.value)}><option value="">— مفيش —</option>{admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <AsyncButton className="btn sm sec" busy="بنحفظ" onRun={() => st.saveSecurity({ backupAdminId: b })} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>احفظ المسؤول الاحتياطي</AsyncButton></>}
    <b className="small">المسار 2: إجراء طوارئ برا التطبيق (موثّق)</b>
    <ol className="tiny" style={{ paddingInlineStart: 18, margin: 0 }}>
      <li>اتنين من مجلس الكنيسة المعتمدين يتأكدوا من هوية الأمين العام شخصيًا.</li>
      <li>المسؤول الفني يفتح أداة الاسترجاع على السيرفر (في الإنتاج بس) بمفتاح طوارئ محفوظ في ظرف مختوم.</li>
      <li>بيتعمل رابط تغيير كلمة سر لمرة واحدة، وكل الجلسات بتتقفل، وبيتسجل محضر بالأسماء والتاريخ.</li>
      <li>بعدها يتغير مفتاح الطوارئ ويتحفظ في ظرف جديد.</li>
    </ol>
    <span className="tiny mute">ده وصف لإجراء مقترح مستني اعتماد صاحب المنتج؛ التحقق من الهوية والمفاتيح والسيرفر للإنتاج بس. مفيش استرجاع برقم موبايل لوحده.</span>
  </div></Section>
}

function AccountDetail({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const x = acctOf(s, id)
  if (!x || accountBlock(s, s.userId, id, 'accounts.view')) return <><TopBar title="حساب" back /><div className="scroll-area"><Empty title={!x ? 'الحساب مش موجود' : 'الحساب ده برا نطاقك'} /></div></>
  const a = x.a; const status = acctStatus(s, id)
  const links = s.invites.filter((i) => i.memberId === id).slice().reverse()
  const liveLinks = links.filter((i) => live(i))
  const devices = s.devices.filter((d) => d.userId === id)
  const can = (p: Parameters<typeof accountBlock>[3]) => !accountBlock(s, s.userId, id, p)
  const t = (r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')
  const reason = (title: string, run: (r: string) => { ok: boolean; msg: string }) => ui.sheet({ title, body: <ReasonForm run={run} /> })
  const roles = x.kind === 'staff' ? [ROLE_LABEL[x.a.role] + (x.a.general ? ' (عام)' : ''), ...(x.a.resp ?? []), ...(x.a.roleAssignments ?? []).map((r) => (s.config.customRoles?.find((c) => c.id === r.roleId)?.label ?? r.roleId) + ' — ' + scopeLabel(s, r))] : ['مخدوم']
  const assign = x.kind === 'staff' ? R.scopeOf(s, id).families.map((f) => R.familyName(s, f)).join('، ') : `${R.familyName(s, R.familyOfClass(s, x.a.classId) ?? '')} — ${s.classes.find((c) => c.id === x.a.classId)?.name}`
  const history = s.audit.filter((e) => /دعوة|رابط|استرجاع|كلمة السر|إيقاف حساب|إعادة تفعيل|جلسات|تفعيل حساب/.test(e.action) && e.detail.includes(a.name)).slice(0, 12)
  return <><TopBar title={a.name} back sub="إدارة الحساب" /><div className="scroll-area">
    <div className="card stack" style={{ gap: 6 }}>
      <div className="acct-head"><Avatar name={a.name} hue={a.hue} src={a.photo} size={48} /><div className="stack" style={{ gap: 2 }}><b>{a.name}</b><span className="tiny">اسم المستخدم: {a.username || '— (لسه ما اتعملش)'}</span></div><span style={{ marginInlineStart: 'auto' }}><Badge tone={status.tone}>{status.label}</Badge></span></div>
      <span className="tiny">الأدوار: {roles.join('، ')}</span>
      <span className="tiny">التعيين: {assign || '—'}</span>
      <span className="tiny">آخر دخول: {when(a.lastLoginAt)}</span>
      <span className="tiny mute">كلمة السر الحالية مش بتظهر لأي حد، ولا بتتبعت ولا بتتصدّر.</span>
      {x.kind === 'staff' && privileged(s, id) && <span className="tiny warnc"><ShieldAlert size={12} /> حساب محمي (أمين أو صلاحيات مالية) — استرجاعه لأمين عام الخدمة.</span>}
    </div>
    <Section title="التفعيل والدعوات">
      <div className="row wrap" style={{ gap: 6 }}>
        {can('accounts.invite.create') && !(a.password && !a.mustChange) && <AsyncButton className="btn sm pri" busy="بنعمل الدعوة" onRun={() => st.createInvite(id)} onDone={t}><Link2 size={13} /> {liveLinks.some((i) => (i.purpose ?? 'activation') === 'activation') ? 'إصدار رابط جديد' : 'إنشاء دعوة تفعيل'}</AsyncButton>}
      </div>
      <LinkList links={links.filter((i) => (i.purpose ?? 'activation') === 'activation')} accountId={id} />
    </Section>
    <Section title="كلمة السر">
      <div className="row wrap" style={{ gap: 6 }}>
        {can('accounts.password.reset.issue') && <AsyncButton className="btn sm sec" busy="بنصدر" onRun={() => st.issueReset(id)} onDone={t}><KeyRound size={13} /> إنشاء رابط إعادة تعيين كلمة السر</AsyncButton>}
        {!can('accounts.password.reset.issue') && can('accounts.password.reset.request') && <button className="btn sm sec" onClick={() => reason('طلب رابط إعادة تعيين', (r) => st.requestReset(id, r))}>اطلب رابط من المسؤول</button>}
      </div>
      <LinkList links={links.filter((i) => i.purpose === 'reset')} accountId={id} />
      <span className="tiny mute">كل طلب بيعمل رابط جديد لمرة واحدة صالح {secOf(s).resetMinutes} دقيقة، وأي رابط قديم بيتلغي.</span>
    </Section>
    {can('accounts.devices.view') && <Section title={`الأجهزة (${devices.length})`}>{devices.length ? <div className="card stack" style={{ gap: 4 }}>{devices.map((d) => <span key={d.id} className="tiny"><Smartphone size={12} /> {d.name} — {d.loggedOut ? 'اتعمل خروج' : 'جلسة شغالة'} — آخر ظهور {when(d.lastSeen)}</span>)}</div> : <p className="tiny mute">مفيش أجهزة متسجلة.</p>}
      {can('accounts.sessions.revoke') && devices.some((d) => !d.loggedOut) && <AsyncButton className="btn sm sec" busy="…" onRun={() => st.revokeSessions(id)} onDone={t}>إنهاء كل الجلسات</AsyncButton>}</Section>}
    <Section title="الحالة">
      {isSuspended(x) ? (can('accounts.reactivate') && <button className="btn sm sec" onClick={() => reason('إعادة تفعيل الحساب', (r) => st.reactivateAccount(id, r))}><RotateCcw size={13} /> إعادة تفعيل</button>)
        : can('accounts.suspend') && <button className="btn sm danger" onClick={() => reason('إيقاف الحساب', (r) => st.suspendAccount(id, r))}><Ban size={13} /> إيقاف الحساب</button>}
      <p className="tiny mute">الإيقاف ما بيمسحش الرصيد ولا السجل. الحذف بيمر بمراجعة من «طلبات حذف الحساب».</p>
    </Section>
    {can('accounts.audit.view') && <Section title="سجل الحساب والاسترجاع"><div className="card stack" style={{ gap: 3 }}>{history.length ? history.map((e) => <span key={e.id} className="tiny">{when(e.at)} — {sName(s, e.by)}: {e.action}</span>) : <span className="tiny mute">مفيش أحداث</span>}</div></Section>}
  </div></>
}
function LinkList({ links, accountId }: { links: Invite[]; accountId: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  if (!links.length) return <p className="tiny mute" style={{ marginTop: 6 }}>مفيش روابط.</p>
  const x = acctOf(s, accountId)!; const ph = (x.a as { phone?: string; guardianPhone?: string }).phone || (x.a as { guardianPhone?: string }).guardianPhone
  return <div className="stack" style={{ gap: 6, marginTop: 6 }}>{links.slice(0, 4).map((i) => { const ok = live(i); const purpose = i.purpose ?? 'activation'
    const msg = purpose === 'reset' ? fillReset(s, accountId, i) : fillActivation(s, accountId, i)
    return <div key={i.id} className="card stack" style={{ gap: 4 }}>
      <div className="row between"><span className="small">{PURPOSE_AR[purpose]} — {when(i.createdAt)}</span><Badge tone={ok ? 'gold' : i.status === 'activated' ? 'ok' : 'mute'}>{ok ? 'صالح لحد ' + i.expiresAt.slice(11, 16) + (i.expiresAt.slice(0, 10) !== nowISO().slice(0, 10) ? ' ' + i.expiresAt.slice(5, 10) : '') : STATUS_AR[i.expiresAt <= nowISO() && i.status !== 'activated' && i.status !== 'revoked' ? 'expired' : i.status]}</Badge></div>
      {i.lastError && <span className="tiny errc">{i.lastError}</span>}
      {ok && <div className="row wrap" style={{ gap: 6 }}>
        <button className="btn sm sec" onClick={async () => { const r = st.shareLink(i.id); if (!r.ok) { ui.toast(r.msg, 'err'); return } ui.toast(await copyText(linkOf(i)) ? 'الرابط اتنسخ' : 'النسخ مش متاح هنا', 'ok') }}><Copy size={13} /> نسخ الرابط</button>
        {ph && waCheck(s, i).ok && <a className="btn sm sec" href={`https://wa.me/2${ph}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" onClick={(e) => { const r = st.shareLink(i.id, 'whatsapp'); if (!r.ok) { e.preventDefault(); ui.toast(r.msg, 'err') } }}><Send size={13} /> واتساب</a>}
        {!waCheck(s, i).ok && <span className="tiny mute" aria-label="واتساب مقفول">{waCheck(s, i).reason} — سلّم الرابط بنفسك أو سجّل الموافقة</span>}
        <AsyncButton className="btn sm sec" busy="…" onRun={() => st.resendInvite(i.id)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>إعادة إرسال (محاكاة)</AsyncButton>
        <AsyncButton className="btn sm danger" busy="…" onRun={() => st.revokeLink(i.id)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>إلغاء</AsyncButton>
        <button className="btn sm ghost" onClick={() => nav.go(purpose === 'reset' ? 'x-reset' : 'x-activate', i.token)}>افتح الرابط (معاينة)</button>
      </div>}
      {ok && <details><summary className="tiny">معاينة الرسالة للمستلم: {x.a.name}{ph ? ` — ${ph}` : ' — مفيش رقم متحقق منه'}</summary><pre className="inbox-msg">{msg}</pre></details>}
    </div> })}</div>
}
export function fillActivation(s: State, id: string, i: Invite) {
  const x = acctOf(s, id)!; const fam = x.kind === 'member' ? R.familyName(s, R.familyOfClass(s, x.a.classId) ?? '') : R.scopeOf(s, id).families.map((f) => R.familyName(s, f)).join('، ')
  const tpl = s.config.inviteTemplates?.find((t) => t.id === 't-act11')?.text ?? 'أهلًا يا {member_name} ❤️\n\nنورت {family_name} في {church_name}.\n\nدلوقتي تقدر تفعّل حسابك على تطبيق TOKEN من الرابط التالي:\n\n{activation_link}\n\nاسم المستخدم: {username}\n\nالرابط صالح لحد {expires} ويُستخدم مرة واحدة.\n\nربنا يباركك.'
  return tpl.replace(/\{member_name\}/g, x.a.name.split(' ')[0]).replace(/\{family_name\}/g, fam).replace(/\{church_name\}/g, s.org.church.name).replace(/\{activation_link\}/g, linkOf(i)).replace(/\{username\}/g, x.a.username || '—').replace(/\{expires\}/g, when(i.expiresAt))
}
export function fillReset(s: State, id: string, i: Invite) {
  const x = acctOf(s, id)!
  const tpl = s.config.inviteTemplates?.find((t) => t.id === 't-reset11')?.text ?? 'أهلًا يا {member_name}.\n\nتم تجهيز رابط لإعادة تعيين كلمة السر الخاصة بحساب TOKEN.\n\n{reset_link}\n\nالرابط صالح لحد {expires} ويُستخدم مرة واحدة.\n\nلو ما طلبتش تغيير كلمة السر، تجاهل الرسالة وتواصل مع مسؤول حسابك.'
  return tpl.replace(/\{member_name\}/g, x.a.name.split(' ')[0]).replace(/\{reset_link\}/g, linkOf(i)).replace(/\{expires\}/g, when(i.expiresAt))
}
function ReasonForm({ run }: { run: (r: string) => { ok: boolean; msg: string } }) {
  const ui = useUI(); const [r, setR] = useState('')
  return <div className="stack"><Field label="السبب" id="ar-r"><input id="ar-r" className="input" value={r} onChange={(e) => setR(e.target.value)} /></Field>
    <button className="btn pri block" disabled={r.trim().length < 3} onClick={() => { const x = run(r); ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) ui.closeSheet() }}>تأكيد</button></div>
}

/* ===================== public & self-service screens ===================== */
function PublicFrame({ title, children }: { title: string; children: React.ReactNode }) {
  const st = useStore(); const nav = useNav()
  return <div className="public-frame"><TopBar title={title} back={false} end={!st.s.prefs.loggedIn ? <button className="btn sm ghost" onClick={() => nav.go('x-login')}><LogIn size={14} /> الدخول</button> : undefined} /><div className="scroll-area stack">{children}<p className="tiny mute">محاكاة بحسابات تجريبية — مش تسجيل دخول حقيقي.</p></div></div>
}
function Forgot() {
  const st = useStore(); const nav = useNav(); const [u, setU] = useState(''); const [done, setDone] = useState('')
  return <PublicFrame title="نسيت كلمة السر">
    {done ? <><div className="lv-center" style={{ minHeight: 180 }}><Mail size={40} className="gold" /><b className="small">{done}</b></div>
      <button className="btn sec block" onClick={() => nav.go('x-inbox')}><Inbox size={15} /> افتح الرسائل التجريبية</button></>
      : <><Field label="اسم المستخدم" id="fg-u"><input id="fg-u" className="input" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></Field>
        <AsyncButton className="btn pri block" disabled={!u.trim()} busy="بنبعت" onRun={() => st.forgotPassword(u)} onDone={(r) => setDone(r.msg)}>ابعت رابط تغيير كلمة السر</AsyncButton>
        <span className="tiny mute">الرسالة بتقول نفس الكلام سواء الحساب موجود أو لأ، علشان محدش يعرف مين عنده حساب.</span></>}
  </PublicFrame>
}
function LinkScreen({ param, purpose }: { param?: string; purpose: 'activation' | 'reset' }) {
  const st = useStore(); const nav = useNav(); const ui = useUI()
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [done, setDone] = useState<{ username: string } | null>(null)
  const c = checkToken(st.s, param ?? '', purpose)
  const title = purpose === 'reset' ? 'تغيير كلمة السر' : 'تفعيل الحساب'
  if (done) return <PublicFrame title={title}><div className="lv-center"><CheckCircle2 size={44} className="okc" /><b>{purpose === 'reset' ? 'كلمة السر اتغيرت' : 'الحساب اتفعّل'}</b><span className="small">ادخل باسم المستخدم <b>{done.username}</b> وكلمة السر الجديدة.</span>{purpose === 'reset' && <span className="tiny mute">لأمانك، مش هندخلك تلقائي، والجلسات القديمة اتقفلت.</span>}</div>
    <button className="btn pri block" onClick={() => { if (st.s.prefs.loggedIn) st.setPrefs({ loggedIn: false }); nav.go('x-login') }}>روح لتسجيل الدخول</button></PublicFrame>
  if (!c.ok) {
    const ic = c.code === 'expired' ? <Clock size={40} className="warnc" /> : <AlertTriangle size={40} className="errc" />
    const head = { invalid: 'رابط غير صالح', purpose: 'الرابط ده لغرض تاني', used: 'الرابط اتستخدم قبل كده', revoked: 'الرابط اتلغى', expired: 'الرابط خلص', suspended: 'الحساب موقوف' }[c.code] ?? 'رابط غير صالح'
    return <PublicFrame title={title}><div className="lv-center" role="alert">{ic}<b>{head}</b><span className="small">{c.msg}</span></div>
      {purpose === 'reset' && c.code !== 'suspended' && <button className="btn sec block" onClick={() => nav.go('x-forgot')}>اطلب رابط جديد</button>}</PublicFrame>
  }
  const a = c.x.a
  return <PublicFrame title={title}>
    <span className="small">أهلًا {a.name.split(' ')[0]} — اسم المستخدم: <b>{a.username}</b></span>
    <span className="tiny mute">الرابط صالح لحد {when(c.i.expiresAt)} ولمرة واحدة.</span>
    <Field label="كلمة السر الجديدة" id="lk-p" hint="8 على الأقل، حروف وأرقام"><input id="lk-p" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
    <Field label="أكّد كلمة السر" id="lk-p2"><input id="lk-p2" type="password" className="input" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
    {pw2 && pw !== pw2 && <span className="tiny errc">كلمتين السر مش زي بعض</span>}
    <AsyncButton className="btn pri block" disabled={pw.length < 8 || pw !== pw2} busy="بنحفظ" onRun={() => st.consumeLink(param!, purpose, pw, pw2)} onDone={(r) => { if (r.ok) setDone(r.data); else ui.toast(r.msg, 'err') }}><KeyRound size={15} /> {purpose === 'reset' ? 'غيّر كلمة السر' : 'فعّل الحساب'}</AsyncButton>
  </PublicFrame>
}
function ChangePassword() {
  const st = useStore(); const ui = useUI(); const [c, setC] = useState(''); const [p, setP] = useState(''); const [p2, setP2] = useState('')
  return <><TopBar title="تغيير كلمة السر" back /><div className="scroll-area stack">
    <Field label="كلمة السر الحالية" id="cp-c"><input id="cp-c" type="password" className="input" value={c} onChange={(e) => setC(e.target.value)} autoComplete="current-password" /></Field>
    <Field label="الجديدة" id="cp-p" hint="8 على الأقل، حروف وأرقام"><input id="cp-p" type="password" className="input" value={p} onChange={(e) => setP(e.target.value)} autoComplete="new-password" /></Field>
    <Field label="أكّد الجديدة" id="cp-p2"><input id="cp-p2" type="password" className="input" value={p2} onChange={(e) => setP2(e.target.value)} autoComplete="new-password" /></Field>
    <AsyncButton className="btn pri block" disabled={!c || p.length < 8 || p !== p2} busy="بنحفظ" onRun={() => st.changeOwnPassword(c, p, p2)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) { setC(''); setP(''); setP2('') } }}>غيّر كلمة السر</AsyncButton>
    <span className="tiny mute">نسيت الحالية؟ اطلع وادخل على «نسيت كلمة السر».</span>
  </div></>
}
/** simulated delivery to verified contacts — stands in for WhatsApp/SMS in the prototype */
function SimInbox() {
  const { s } = useStore(); const nav = useNav()
  const msgs = s.inbox.slice(0, 20)
  return <PublicFrame title="الرسائل التجريبية">
    <Warn tone="info">ده صندوق تجريبي بيعرض الرسايل اللي كانت هتوصل على رقم الحساب المسجل. مفيش رسائل حقيقية بتتبعت.</Warn>
    {msgs.length ? msgs.map((m) => { const a = acctOf(s, m.to)?.a; const tk = m.link?.split('#')[1]
      return <div key={m.id} className="card stack" style={{ gap: 4 }}><span className="tiny mute">إلى: {a?.name ?? '—'} — {when(m.at)}</span><span className="inbox-msg">{m.text}</span>{tk && <button className="btn sm pri" onClick={() => nav.go(m.purpose === 'reset' ? 'x-reset' : 'x-activate', tk)}>افتح الرابط</button>}</div> }) : <Empty icon={<Inbox size={26} />} title="مفيش رسائل" />}
  </PublicFrame>
}
export function SuspendedScreen() {
  const st = useStore()
  return <div className="public-frame"><div className="scroll-area"><div className="lv-center"><Ban size={44} className="errc" /><b>الحساب متوقف</b><span className="small">كلّم المسؤول عن حسابك. الرصيد والسجل محفوظين.</span><button className="btn pri" onClick={() => st.setPrefs({ loggedIn: false })}>رجوع لتسجيل الدخول</button></div></div></div>
}
export function SessionExpired() {
  const st = useStore()
  return <div className="public-frame"><div className="scroll-area"><div className="lv-center"><Clock size={44} className="warnc" /><b>الجلسة انتهت</b><span className="small">اتعمل خروج من الجهاز ده (تغيير كلمة السر أو إنهاء الجلسات). ادخل تاني.</span><button className="btn pri" onClick={() => st.setPrefs({ loggedIn: false })}>ادخل تاني</button></div></div></div>
}
export const PUBLIC_ROUTES = ['x-forgot', 'x-reset', 'x-activate', 'x-inbox']
export const AccountScreens = {
  'k-accounts': ({ param }: { param?: string }) => <AccountsCenter key={param} param={param} />,
  'x-forgot': () => <Forgot />, 'x-reset': ({ param }: { param?: string }) => <LinkScreen key={param} param={param} purpose="reset" />,
  'x-activate': ({ param }: { param?: string }) => <LinkScreen key={param} param={param} purpose="activation" />,
  'x-password': () => <ChangePassword />, 'x-inbox': () => <SimInbox />,
}

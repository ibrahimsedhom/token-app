/* Unified member profile panels (§226): reading plans, practice summary, withdrawals, assignments, account activity,
   audit history and direct actions. Every panel checks the permission for this member's own context, so financial,
   pastoral and location details stay hidden from roles that may not see them. */
import { useState, type ReactNode } from 'react'
import { BellRing, CalendarCheck, HandCoins, MessageSquareText, Pencil, ShieldCheck, Ticket, UserCog } from 'lucide-react'
import { useStore } from '../store'
import { hasPerm } from '../store-comp'
import { useNav } from '../App'
import { Badge, Row, Section, useUI, Warn } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as P from '../engine/plans'
import * as SC from '../engine/smartcomp'
import { PURPOSE_AR, STATUS_AR } from '../store-accounts'
import type { Member } from '../types'
import type { Perm } from '../engine/perm'

export const FIN_PERMS: Perm[] = ['bookings.class', 'bookings.all', 'award.history', 'members.all']
export const PASTORAL_PERMS: Perm[] = ['follow.class', 'follow.escalated', 'care.class', 'care.all']
export function accessOf(s: ReturnType<typeof useStore>['s'], memberId: string) {
  const can = (p: Perm) => hasPerm(s, p, { memberId })
  const any = (ps: Perm[]) => ps.some(can)
  return { can, fin: any(FIN_PERMS), pastoral: any(PASTORAL_PERMS), location: can('members.address'), audit: can('audit.view') || can('accounts.audit.view') }
}
export function useMemberAccess(memberId: string) { const { s } = useStore(); return accessOf(s, memberId) }

/** direct actions at the top of the profile — each one only when the actor may do it for this member */
export function ProfileActions({ m, onEdit, onFollow, onException }: { m: Member; onEdit: () => void; onFollow: () => void; onException: () => void }) {
  const nav = useNav(); const acc = useMemberAccess(m.id)
  const items: [boolean, string, ReactNode, () => void][] = [
    [acc.can('members.class') || acc.can('members.all'), 'تعديل البيانات', <Pencil size={16} key="e" />, onEdit],
    [acc.pastoral, 'سجّل افتقاد', <MessageSquareText size={16} key="f" />, onFollow],
    [acc.can('bookings.onbehalf'), 'احجز بالنيابة', <Ticket size={16} key="b" />, () => nav.go('s-bookings')],
    [acc.can('members.exceptions.view') || acc.can('members.exceptions.request'), 'الاستثناء', <ShieldCheck size={16} key="x" />, onException],
    [acc.can('accounts.view'), 'إدارة الحساب', <UserCog size={16} key="a" />, () => nav.go('k-accounts', m.id)],
  ]
  const shown = items.filter((x) => x[0])
  if (!shown.length) return null
  return <div className="row wrap" style={{ gap: 6, marginTop: 10 }} aria-label="إجراءات سريعة">{shown.map(([, l, ic, fn]) => <button key={l} className="btn sm sec" onClick={fn}>{ic} {l}</button>)}</div>
}

/** reading plans assigned to the member with per-item progress and follow-up actions (§226 reading-plan tab) */
export function ReadingPanel({ m, onFollow }: { m: Member; onFollow: () => void }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const acc = useMemberAccess(m.id)
  const [open, setOpen] = useState<string | null>(null)
  const today = R.localISO(new Date()).slice(0, 10)
  const plans = s.plans.filter((p) => p.status !== 'draft' && P.planEligible(s, p, m))
  return <Section title={`خطط القراءة (${plans.length})`}><div className="stack" style={{ gap: 8 }} aria-label="خطط القراءة">
    {!plans.length && <span className="tiny mute">مفيش خطط قراءة متاحة للمخدوم ده.</span>}
    {plans.map((p) => {
      const done = s.planProgress.filter((x) => x.planId === p.id && x.memberId === m.id)
      const due = p.items.filter((it) => it.date <= today)
      const missed = due.filter((it) => P.itemEnd(p, it) < today && !done.some((d) => d.itemId === it.id))
      const correct = done.filter((d) => d.correct === true).length; const asked = done.filter((d) => d.correct !== undefined).length
      const last = done.map((d) => d.at).sort().pop()
      return <div key={p.id} className="card stack" style={{ gap: 6 }} aria-label={'خطة ' + p.title}>
        <div className="row between" style={{ gap: 6 }}><b className="small">{p.title}</b><Badge tone={p.status === 'active' ? 'ok' : 'mute'}>{p.status === 'active' ? 'شغالة' : 'مؤرشفة'}</Badge></div>
        <span className="tiny">خلص {done.length} من {p.items.length} — اللي جه ميعاده {due.length}{asked ? ` — أسئلة صح ${correct} من ${asked}` : ''}{last ? ` — آخر قراءة ${last.slice(0, 10)}` : ''}</span>
        <div style={{ height: 6, borderRadius: 3, background: 'var(--surf2)' }}><div style={{ height: 6, borderRadius: 3, background: 'var(--pri)', width: `${p.items.length ? Math.round((done.length / p.items.length) * 100) : 0}%` }} /></div>
        {missed.length > 0 && <Warn tone="warn">فاتته {missed.length} قراءة</Warn>}
        <div className="row wrap" style={{ gap: 6 }}>
          <button className="btn sm ghost" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? 'اقفل التفاصيل' : 'تفاصيل القراءات'}</button>
          {p.status === 'active' && (acc.can('follow.class') || acc.can('plans.manage')) && <AsyncButton className="btn sm sec" busy="…" onRun={() => st.remindPlan(m.id, p.id)} onDone={(r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}><BellRing size={14} /> فكّره</AsyncButton>}
          {missed.length > 0 && acc.pastoral && <button className="btn sm sec" onClick={onFollow}><MessageSquareText size={14} /> افتقاد</button>}
          {acc.can('plans.manage') && <button className="btn sm ghost" onClick={() => nav.go('k-plans', p.id)}>الخطة</button>}
        </div>
        {open === p.id && <div className="list" aria-label={'قراءات ' + p.title}>{p.items.map((it) => { const d = done.find((x) => x.itemId === it.id)
          const state = d ? (d.correct === false ? 'اتقرت — إجابة غلط' : 'اتقرت') : it.date > today ? 'لسه' : P.itemEnd(p, it) < today ? 'فاتت' : 'النهارده'
          return <Row key={it.id} icon={<CalendarCheck size={16} className={d ? 'okc' : 'mute'} />} title={<span className="small">{it.ref}</span>} sub={`${it.date} — ${state}${d?.tokens ? ` — ${d.tokens} توكن` : ''}`} /> })}</div>}
      </div> })}
  </div></Section>
}

/** summary only: the questions themselves stay private to the member (§237) */
export function PracticeSummary({ m }: { m: Member }) {
  const { s } = useStore()
  // D63 (approved): staff see the summary only for members inside their own scope; the questions and answers stay private
  if (s.role === 'member' ? s.userId !== m.id : !R.memberInScope(s, s.userId, m.id)) return null
  const P2 = SC.practiceStats(s, m.id)
  return <Section title="التدريب الذاتي"><div className="card stack" style={{ gap: 4 }} aria-label="ملخص التدريب">
    {P2.total ? <><span className="small">{P2.sessions.length} جلسة — {P2.total} سؤال — آخر تدريب {P2.sessions[0].at.slice(0, 10)}</span><span className="tiny">مواضيع: {P2.topics.map((x) => x.topic).join('، ')}</span></> : <span className="tiny mute">مفيش تدريب لسه.</span>}
    <span className="tiny mute">ملخص بس — الأسئلة والإجابات خاصة بالمخدوم. مفيش توكن ولا ترتيب.</span>
  </div></Section>
}

export function WithdrawalsPanel({ m }: { m: Member }) {
  const { s } = useStore(); const list = s.withdrawals.filter((w) => w.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at))
  const ST: Record<string, string> = { pending: 'مستني', approved: 'اتصرف', rejected: 'اترفض', cancelled: 'اتلغى' }
  return <Section title={`السحب (${list.length})`}><div className="list" aria-label="طلبات السحب">{list.map((w) => <Row key={w.id} icon={<HandCoins size={16} />} title={<span className="small num">{R.n(w.amount)} توكن</span>} sub={`${w.at.slice(0, 10)} — ${ST[w.status]}${w.reason ? ' — ' + w.reason : ''}`} />)}{!list.length && <span className="tiny mute">مفيش طلبات سحب.</span>}</div></Section>
}

export function AssignmentsPanel({ m }: { m: Member }) {
  const { s } = useStore(); const cls = s.classes.find((c) => c.id === m.classId)
  const fam = s.org.families.find((f) => f.id === cls?.familyId)
  const servants = s.staff.filter((x) => x.active !== false && x.role !== 'admin' && R.staffClasses(s, x.id).includes(m.classId))
  const transfers = (s.orgHistory ?? []).filter((h) => h.personId === m.id)
  return <Section title="الأسرة والفصل"><div className="card stack" style={{ gap: 3 }} aria-label="التسكين">
    <span className="small">الأسرة: <b>{fam?.name ?? '—'}</b> — الفصل: <b>{cls?.name ?? 'من غير فصل'}</b></span>
    <span className="small">خدام الفصل: {servants.map((x) => x.name).join('، ') || '—'}</span>
    {cls?.adminId && <span className="small">أمين الفصل: {s.staff.find((x) => x.id === cls.adminId)?.name}</span>}
    <span className="tiny mute">{transfers.length ? `${transfers.length} تغيير تنظيمي في السجل` : 'مفيش نقل أو ترقي متسجل'}</span>
  </div></Section>
}

/** invitations (never the link secret) and sessions, with the actions the actor may take */
export function AccountActivity({ m }: { m: Member }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const acc = useMemberAccess(m.id)
  if (!acc.can('accounts.view')) return null
  const inv = s.invites.filter((i) => i.memberId === m.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)
  const dev = s.devices.filter((d) => d.userId === m.id)
  return <Section title="الدعوات والجلسات"><div className="card stack" style={{ gap: 6 }} aria-label="الدعوات والجلسات">
    <span className="small">حالة الحساب: <b>{m.suspended ? 'موقوف' : !m.active ? 'متوقف' : m.username ? 'نشط' : 'لسه ما اتفعّلش'}</b></span>
    {inv.map((i) => <span key={i.id} className="tiny row between"><span>{PURPOSE_AR[i.purpose ?? 'activation']} — {i.createdAt.slice(0, 16).replace('T', ' ')}</span><b>{STATUS_AR[i.status]}{i.status === 'created' || i.status === 'sent' ? ' لحد ' + i.expiresAt.slice(0, 16).replace('T', ' ') : ''}</b></span>)}
    {!inv.length && <span className="tiny mute">مفيش دعوات.</span>}
    <span className="tiny">الأجهزة: {dev.filter((d) => !d.loggedOut).length} شغال من {dev.length}</span>
    <div className="row wrap" style={{ gap: 6 }}>
      {acc.can('accounts.invite.create') && !m.suspended && <AsyncButton className="btn sm sec" busy="…" onRun={() => st.createInvite(m.id)} onDone={(r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>دعوة جديدة للحساب</AsyncButton>}
      {acc.can('accounts.sessions.revoke') && dev.some((d) => !d.loggedOut) && <AsyncButton className="btn sm ghost" busy="…" onRun={() => st.revokeSessions(m.id)} onDone={(r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>اخرج من كل الأجهزة</AsyncButton>}
    </div>
    <span className="tiny mute">الرابط نفسه وكلمة السر عمرهم ما بيظهروا هنا.</span>
  </div></Section>
}

export function MemberAudit({ m }: { m: Member }) {
  const { s } = useStore(); const acc = useMemberAccess(m.id)
  if (!acc.audit) return null
  const list = s.audit.filter((a) => a.detail.includes(m.name)).slice(0, 12)
  return <Section title="سجل التعديلات"><div className="card stack" style={{ gap: 4 }} aria-label="سجل تعديلات المخدوم">{list.map((a) => <span key={a.id} className="tiny">{a.at.slice(0, 16).replace('T', ' ')} — {a.action}: {a.detail}</span>)}{!list.length && <span className="tiny mute">مفيش تعديلات متسجلة.</span>}</div></Section>
}

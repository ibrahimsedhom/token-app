/* Phase B (0.11): account management, activation invitations, password reset links, suspension, sessions.
   Browser-local simulation with fictional accounts — NOT real authentication. Links are shown only to the person who
   created them and never written into audit text, notifications, exports or reports. Production rules: docs/ACCOUNT_SECURITY.md. */
import * as CN from './engine/consent'
import type { State, Notice, Tx, Invite, Member, Staff, InboxMsg } from './types'
import * as R from './engine/rules'
import { may, authorize, type Ctx } from './engine/authz'
import { type Perm } from './engine/perm'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface H {
  cur: () => State; mut: (fn: (d: State) => Result) => Result; today: () => string
  addTx: (d: State, t: Omit<Tx, 'id'>) => Tx; genUser: (d: State) => string
  notify: (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => void
  audit: (d: State, action: string, detail: string, flag?: boolean) => void
}
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())
const plusMin = (m: number) => R.localISO(new Date(Date.now() + m * 60000))
/** prototype token (production: 256-bit random, stored hashed) */
const token = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('') }
export const LINK_BASE = { activation: 'https://token-church.example/activate#', reset: 'https://token-church.example/reset#' }
export const SEC_DEFAULT = { activationHours: 72, resetMinutes: 30, revokeSessionsOnReset: true, maxResetPerHour: 3 }
export const SEC_LIMITS = { activationHours: [1, 168], resetMinutes: [10, 120], maxResetPerHour: [1, 10] } as const
export const secOf = (st: State) => ({ ...SEC_DEFAULT, ...(st.config.security ?? {}) })
export const linkOf = (i: Invite) => LINK_BASE[i.purpose ?? 'activation'] + i.token
export const live = (i: Invite, now = nowISO()) => ['created', 'sent', 'failed'].includes(i.status) && i.expiresAt > now
export type Acct = { kind: 'member'; a: Member } | { kind: 'staff'; a: Staff }
export function acctOf(st: State, id: string): Acct | null { const m = st.members.find((x) => x.id === id); if (m) return { kind: 'member', a: m }; const s = st.staff.find((x) => x.id === id); return s ? { kind: 'staff', a: s } : null }
export const isSuspended = (x: Acct) => (x.kind === 'member' ? x.a.suspended || !x.a.active : !!x.a.suspended || !x.a.active)
/** privileged = an administrator or an account holding financial authority */
export function privileged(st: State, id: string) {
  const s = st.staff.find((x) => x.id === id); if (!s) return false
  if (s.role === 'admin' || s.finance) return true
  return (['withdraw.approve', 'cash.record', 'budget.manage', 'reconcile.waive', 'ledger.reverse'] as Perm[]).some((p) => may(st, id, p))
}
/** a staff account is checked in every family it belongs to (never with the navigation-only "anywhere" answer);
 *  a church-wide account (no family) only by a church-wide actor */
const allowedOnAccount = (st: State, actorId: string, perm: Perm, x: Acct, explicit = false) => {
  if (x.kind === 'member') { const d = authorize(st, actorId, perm, { memberId: x.a.id }); return d.allowed && (!explicit || d.by?.kind === 'allow') }
  const fams = R.scopeOf(st, x.a.id).families
  if (!fams.length) return R.scopeOf(st, actorId).all && authorize(st, actorId, perm).allowed
  return fams.every((f) => { const d = authorize(st, actorId, perm, { familyId: f }); return d.allowed && (!explicit || d.by?.kind === 'allow') })
}
/** one place for "may the actor manage this account with this permission?" */
export function accountBlock(st: State, actorId: string, accountId: string, perm: Perm): string | null {
  const x = acctOf(st, accountId); if (!x) return 'الحساب مش موجود'
  if (accountId === actorId) return 'دي إجراءات حساب تاني — لحسابك استخدم «تغيير كلمة السر»'
  const sc = R.scopeOf(st, actorId)
  if (x.kind === 'member') { const d = authorize(st, actorId, perm, { memberId: x.a.id }); return d.allowed ? null : d.by?.kind === 'scope' ? 'المخدوم ده برا نطاقك' : 'مش من صلاحياتك' }
  // staff accounts
  // 0.15 isolation: a General Admin acts on accounts of their own church only; Super Admin accounts only from the Super Admin security screen
  if (x.kind === 'staff' && x.a.role === 'super' && !sc.super) return 'حساب مدير النظام بيديره مدير نظام تاني بس'
  if (sc.general && !sc.super && !R.generalOver(st, actorId, accountId)) return 'الحساب ده تبع كنيسة تانية'
  // General Admin accounts (§204): never an ordinary servant or family admin; another General Admin, or the designated
  // backup administrator for password/session recovery only. No password is ever shown.
  if (x.kind === 'staff' && x.a.general && /password|invite|suspend|reactivate|sessions/.test(perm)) {
    const backup = secOf(st).backupAdminId
    if (!((sc.general && R.generalOver(st, actorId, accountId)) || (backup === actorId && /password\.reset\.issue|sessions\.revoke/.test(perm)))) return 'حساب أمين عام الخدمة بيسترجعه أمين عام تاني أو المسؤول الاحتياطي المعيّن بس'
    return null
  }
  if (!sc.general && !R.staffInScope(st, actorId, accountId)) return 'الحساب ده برا نطاقك'
  if (privileged(st, accountId) && /password|invite|suspend|reactivate|sessions/.test(perm) && !(sc.general || may(st, actorId, 'accounts.recovery.privileged'))) return 'ده حساب أمين أو حساب مالي — استرجاعه لأمين عام الخدمة أو صلاحية الاسترجاع المحمية'
  const asActor = st.staff.find((y) => y.id === actorId)
  if (!sc.general && asActor?.role !== 'admin') {
    // class admins / coordinators help servants only when explicitly delegated
    if (!allowedOnAccount(st, actorId, perm, x, true)) return 'مساعدة حسابات الخدام محتاجة تفويض صريح'
    return null
  }
  return allowedOnAccount(st, actorId, perm, x) ? null : 'مش من صلاحياتك'
}
export function deletionSnapshot(st: State, memberId: string) {
  const w = R.wallet(st.ledger, st.withdrawals, memberId)
  const reserved = st.bookings.filter((b) => b.memberId === memberId && ['pending_payment', 'partially_paid', 'waitlisted'].includes(b.status)).reduce((a, b) => a + (b.tokens ?? 0), 0)
  const reconcileOpen = st.reconciles.filter((r) => r.memberId === memberId && r.status === 'open').reduce((s, r) => s + (r.amount - r.applied), 0)
  const cashDue = st.bookings.filter((b) => b.memberId === memberId && !['cancelled', 'refunded', 'rejected'].includes(b.status)).reduce((s, b) => s + Math.max(0, (b.cashDue ?? 0) - (b.cashPaid ?? 0)), 0)
  return { reconcileOpen, cashDue, available: w.available, reserved, pendingWithdrawals: st.withdrawals.filter((x) => x.memberId === memberId && x.status === 'pending').length, openBookings: st.bookings.filter((b) => b.memberId === memberId && ['pending_payment', 'partially_paid', 'waitlisted', 'confirmed'].includes(b.status)).length }
}
/** D64: the WhatsApp recipient of an accounts-centre link is the account's own number, or the guardian when the member has no own number */
export function waCheck(st: State, i: Invite) {
  const m = st.members.find((x) => x.id === i.memberId)
  const rcp = m ? (m.phone ? 'member' : 'guardian') : 'staff'
  return CN.waAllowed(st, i.memberId, rcp, CN.categoryOfPurpose(i.purpose))
}
export function owedList(snap: ReturnType<typeof deletionSnapshot>) {
  return [snap.reconcileOpen ? `تسوية مفتوحة ${snap.reconcileOpen} توكن` : '', snap.cashDue ? `كاش مستحق ${snap.cashDue} ج` : '', snap.openBookings ? `${snap.openBookings} حجز مش متقفل` : '', snap.reserved ? `${snap.reserved} توكن محجوزة` : '', snap.pendingWithdrawals ? `${snap.pendingWithdrawals} طلب سحب مستني` : ''].filter(Boolean).join('، ')
}
export const PURPOSE_AR = { activation: 'تفعيل', reset: 'إعادة تعيين كلمة السر' }
export const STATUS_AR: Record<Invite['status'], string> = { created: 'جاهز', sent: 'اتبعت', failed: 'فشل الإرسال', activated: 'اتستخدم', expired: 'خلص', revoked: 'اتلغى' }
/** checks a token for a purpose without consuming it */
export function checkToken(st: State, tk: string, purpose: 'activation' | 'reset') {
  const i = st.invites.find((x) => x.token === tk)
  if (!i) return { ok: false as const, code: 'invalid', msg: 'الرابط ده مش صحيح' }
  if ((i.purpose ?? 'activation') !== purpose) return { ok: false as const, code: 'purpose', msg: purpose === 'reset' ? 'ده رابط تفعيل حساب، مش رابط تغيير كلمة السر' : 'ده رابط تغيير كلمة السر، مش رابط تفعيل', i }
  if (i.status === 'activated') return { ok: false as const, code: 'used', msg: 'الرابط ده اتستخدم قبل كده', i }
  if (i.status === 'revoked') return { ok: false as const, code: 'revoked', msg: 'الرابط ده اتلغى — اطلب رابط جديد', i }
  if (i.status === 'expired' || i.expiresAt <= nowISO()) return { ok: false as const, code: 'expired', msg: 'الرابط خلص — اطلب رابط جديد', i }
  const x = acctOf(st, i.memberId); if (!x) return { ok: false as const, code: 'invalid', msg: 'الحساب مش موجود' }
  if (isSuspended(x)) return { ok: false as const, code: 'suspended', msg: 'الحساب موقوف — كلّم المسؤول عن حسابك', i }
  return { ok: true as const, code: 'ok', msg: '', i, x }
}

export function accountActions({ cur, mut, genUser, notify, audit }: H) {
  const name = (d: State, id: string) => acctOf(d, id)?.a.name ?? id
  /** create a fresh single-use link; previous live links of the same purpose for that account are revoked */
  const issue = (d: State, accountId: string, purpose: 'activation' | 'reset'): Invite => {
    const sec = secOf(d)
    for (const o of d.invites) if (o.memberId === accountId && (o.purpose ?? 'activation') === purpose && live(o)) o.status = 'revoked'
    const i: Invite = { id: nid('iv'), memberId: accountId, purpose, token: token(), createdAt: nowISO(), expiresAt: purpose === 'reset' ? plusMin(sec.resetMinutes) : plusMin(sec.activationHours * 60), status: 'created', attempts: 0, by: d.userId }
    d.invites.push(i); return i
  }
  const deliver = (d: State, to: string, purpose: InboxMsg['purpose'], text: string, link?: string) => d.inbox.unshift({ id: nid('ib'), to, at: nowISO(), channel: 'whatsapp', text, link, purpose })
  return {
    /** individual activation invitation (also used to reissue: the old link stops working) */
    createInvite: (accountId: string): Result => {
      const st = cur(); const x = acctOf(st, accountId); if (!x) return { ok: false, msg: 'الحساب مش موجود' }
      const b = accountBlock(st, st.userId, accountId, 'accounts.invite.create'); if (b) return { ok: false, msg: b }
      if (isSuspended(x)) return { ok: false, msg: 'الحساب موقوف — فعّله الأول' }
      if (x.a.password && !x.a.mustChange) return { ok: false, msg: 'الحساب مفعّل بالفعل — لو نسي كلمة السر استخدم «رابط إعادة تعيين»' }
      return mut((d) => {
        const a = acctOf(d, accountId)!.a; if (!a.username) a.username = genUser(d); a.mustChange = true
        const reissued = d.invites.some((o) => o.memberId === accountId && (o.purpose ?? 'activation') === 'activation' && live(o))
        const i = issue(d, accountId, 'activation')
        audit(d, reissued ? 'إعادة إصدار دعوة تفعيل' : 'دعوة تفعيل', `${a.name} (${a.username}) — صالحة لحد ${i.expiresAt.replace('T', ' ').slice(0, 16)}`)
        return { ok: true, msg: reissued ? 'اتعمل رابط جديد — الرابط القديم مبقاش شغال' : 'الدعوة اتعملت — رابط لمرة واحدة', data: i.id }
      })
    },
    resendInvite: (inviteId: string): Result => {
      const st = cur(); const i = st.invites.find((x) => x.id === inviteId); if (!i) return { ok: false, msg: 'مش موجود' }
      const b = accountBlock(st, st.userId, i.memberId, 'accounts.invite.resend'); if (b) return { ok: false, msg: b }
      if (!live(i)) return { ok: false, msg: 'الرابط مبقاش صالح — اعمل رابط جديد' }
      const w = waCheck(st, i); if (!w.ok) return { ok: false, msg: w.reason! }
      return mut((d) => { const x = d.invites.find((y) => y.id === inviteId)!; const a = acctOf(d, x.memberId)!.a; const ph = (a as Member).phone || (a as Member).guardianPhone || (a as Staff).phone; x.attempts++; if (!ph) { x.status = 'failed'; x.lastError = 'مفيش رقم موبايل متحقق منه'; return { ok: true, msg: 'الإرسال فشل: مفيش رقم موبايل متحقق منه', data: { failed: true } } } x.status = 'sent'; x.lastError = undefined; deliver(d, x.memberId, x.purpose ?? 'activation', `رسالة ${PURPOSE_AR[x.purpose ?? 'activation']} لحساب ${a.username}`, linkOf(x)); audit(d, 'إعادة إرسال دعوة (محاكاة)', a.name); return { ok: true, msg: 'محاكاة: اتبعتت للرقم المسجل — فتح واتساب مش دليل استلام' } })
    },
    revokeLink: (inviteId: string): Result => {
      const st = cur(); const i = st.invites.find((x) => x.id === inviteId); if (!i) return { ok: false, msg: 'مش موجود' }
      const b = accountBlock(st, st.userId, i.memberId, (i.purpose ?? 'activation') === 'reset' ? 'accounts.password.reset.revoke' : 'accounts.invite.revoke'); if (b) return { ok: false, msg: b }
      if (!live(i)) return { ok: false, msg: 'الرابط مش شغال أصلًا' }
      return mut((d) => { d.invites.find((y) => y.id === inviteId)!.status = 'revoked'; audit(d, 'إلغاء رابط', `${name(d, i.memberId)} — ${PURPOSE_AR[i.purpose ?? 'activation']}`); return { ok: true, msg: 'الرابط اتلغى' } })
    },
    /** via 'copy' = hand the link over in person (no WhatsApp); via 'whatsapp' = TOKEN opens WhatsApp → consent required (D64) */
    shareLink: (inviteId: string, via: 'copy' | 'whatsapp' = 'copy'): Result => {
      const st = cur(); const i = st.invites.find((x) => x.id === inviteId); if (!i) return { ok: false, msg: 'مش موجود' }
      const b = accountBlock(st, st.userId, i.memberId, 'accounts.invite.share'); if (b) return { ok: false, msg: b }
      if (!live(i)) return { ok: false, msg: 'الرابط مبقاش صالح' }
      if (via === 'whatsapp') { const w = waCheck(st, i); if (!w.ok) return { ok: false, msg: w.reason! } }
      return mut((d) => { const x = d.invites.find((y) => y.id === inviteId)!; x.attempts++; if (x.status === 'created' || x.status === 'failed') x.status = 'sent'; audit(d, 'مشاركة رابط يدوي', `${name(d, i.memberId)} — ${PURPOSE_AR[i.purpose ?? 'activation']}`); return { ok: true, msg: 'اتعلّم إنه اتشارك يدوي (ده مش تأكيد استلام)', data: linkOf(x) } })
    },
    /** administrator-assisted recovery: issue a fresh reset link */
    issueReset: (accountId: string): Result => {
      const st = cur(); const x = acctOf(st, accountId); if (!x) return { ok: false, msg: 'مش موجود' }
      const b = accountBlock(st, st.userId, accountId, 'accounts.password.reset.issue'); if (b) return { ok: false, msg: b }
      if (isSuspended(x)) return { ok: false, msg: 'الحساب موقوف — مينفعش استرجاعه قبل إعادة التفعيل' }
      if (!x.a.username || (!x.a.password && x.a.mustChange)) return { ok: false, msg: 'الحساب لسه ما اتفعّلش — ابعت دعوة تفعيل' }
      return mut((d) => {
        const i = issue(d, accountId, 'reset')
        for (const r of d.recoveries) if (r.accountId === accountId && r.status === 'requested') { r.status = 'issued'; r.decidedBy = d.userId; r.decidedAt = nowISO(); r.inviteId = i.id }
        audit(d, 'رابط إعادة تعيين كلمة السر', `${x.a.name} — صالح ${secOf(d).resetMinutes} دقيقة`, privileged(d, accountId))
        if (x.kind === 'staff' && x.a.general) { audit(d, 'استرجاع حساب أمين عام الخدمة', `${x.a.name} — بواسطة ${d.staff.find((y) => y.id === d.userId)?.name ?? ''}${secOf(d).backupAdminId === d.userId ? ' (المسؤول الاحتياطي)' : ''}`, true); for (const g of d.staff.filter((y) => y.general && y.active && y.id !== d.userId)) notify(d, g.id, { title: 'تنبيه أمني: استرجاع حساب أمين عام', body: x.a.name, kind: 'system', route: 'k-accounts' }) }
        if (x.kind === 'member' || x.kind === 'staff') notify(d, accountId, { title: 'اتعمل رابط لتغيير كلمة السر', body: 'لو ما طلبتش ده كلّم المسؤول عن حسابك.', kind: 'system', route: 'x-devices' })
        return { ok: true, msg: `رابط جديد صالح ${secOf(d).resetMinutes} دقيقة — أي رابط قديم اتلغى`, data: i.id }
      })
    },
    /** a servant asks the authorized issuer to send a reset link */
    requestReset: (accountId: string, note: string): Result => {
      const st = cur(); const b = accountBlock(st, st.userId, accountId, 'accounts.password.reset.request'); if (b) return { ok: false, msg: b }
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب سبب الطلب' }
      if (st.recoveries.some((r) => r.accountId === accountId && r.status === 'requested')) return { ok: false, msg: 'فيه طلب مستني بالفعل' }
      return mut((d) => {
        d.recoveries.unshift({ id: nid('rq'), accountId, by: d.userId, at: nowISO(), note: note.trim(), status: 'requested' })
        const fam = R.scopeOf(d, accountId).families[0]
        for (const aid of d.org.families.find((f) => f.id === fam)?.adminIds ?? []) notify(d, aid, { title: 'طلب رابط إعادة تعيين كلمة السر', body: `${name(d, accountId)} — ${note.trim()}`, kind: 'system', route: 'k-accounts' })
        audit(d, 'طلب استرجاع حساب', `${name(d, accountId)} — ${note.trim()}`)
        return { ok: true, msg: 'الطلب اتبعت لمسؤول الحسابات' }
      })
    },
    rejectReset: (reqId: string, note: string): Result => {
      const st = cur(); const r = st.recoveries.find((x) => x.id === reqId); if (!r || r.status !== 'requested') return { ok: false, msg: 'مفيش طلب مستني' }
      const b = accountBlock(st, st.userId, r.accountId, 'accounts.password.reset.issue'); if (b) return { ok: false, msg: b }
      return mut((d) => { const x = d.recoveries.find((y) => y.id === reqId)!; x.status = 'rejected'; x.decidedBy = d.userId; x.decidedAt = nowISO(); notify(d, x.by, { title: 'طلب الاسترجاع اترفض', body: note || '—', kind: 'system', route: 'k-accounts' }); return { ok: true, msg: 'الطلب اترفض' } })
    },
    /** public "forgot password": the answer never reveals whether the account exists */
    forgotPassword: (username: string): Result => {
      const generic = 'لو الاسم ده لحساب مفعّل، هيوصل رابط لتغيير كلمة السر على الرقم المسجل. الرابط صالح لفترة قصيرة ولمرة واحدة.'
      const st = cur(); const u = username.trim().toLowerCase(); if (!u) return { ok: false, msg: 'اكتب اسم المستخدم' }
      const x = [...st.members, ...st.staff].find((a) => a.username && a.username.toLowerCase() === u)
      if (!x) return { ok: true, msg: generic }
      const acc = acctOf(st, x.id)!
      const recent = st.invites.filter((i) => i.memberId === x.id && i.purpose === 'reset' && i.createdAt > R.localISO(new Date(Date.now() - 3600000))).length
      if (isSuspended(acc) || !x.password || recent >= secOf(st).maxResetPerHour) return mut((d) => { audit(d, 'طلب نسيت كلمة السر', `${x.username}: ${isSuspended(acc) ? 'حساب موقوف' : !x.password ? 'غير مفعّل' : 'تجاوز الحد'} — اتحجب`); return { ok: true, msg: generic } })
      if (privileged(st, x.id)) return mut((d) => { deliver(d, x.id, 'notice', 'طلب تغيير كلمة سر حساب إداري — الاسترجاع بيتم عن طريق أمين عام الخدمة بعد التحقق من الهوية.'); audit(d, 'طلب نسيت كلمة السر (حساب محمي)', x.username, true); return { ok: true, msg: generic } })
      return mut((d) => { const i = issue(d, x.id, 'reset'); i.status = 'sent'; deliver(d, x.id, 'reset', `أهلًا يا ${x.name.split(' ')[0]}. تم تجهيز رابط لإعادة تعيين كلمة السر الخاصة بحساب TOKEN. الرابط صالح لمدة محددة ويُستخدم مرة واحدة. لو ما طلبتش تغيير كلمة السر، تجاهل الرسالة وتواصل مع مسؤول حسابك.`, linkOf(i)); audit(d, 'طلب نسيت كلمة السر', x.username); return { ok: true, msg: generic } })
    },
    /** consumes an activation or reset link; never signs the user in */
    consumeLink: (tk: string, purpose: 'activation' | 'reset', pw: string, pw2: string): Result => {
      const st = cur(); const c = checkToken(st, tk, purpose); if (!c.ok) return { ok: false, msg: c.msg, data: { code: c.code } }
      if (pw.length < 8) return { ok: false, msg: 'كلمة السر 8 حروف أو أرقام على الأقل' }
      if (!/[0-9]/.test(pw) || !/[^0-9]/.test(pw)) return { ok: false, msg: 'استخدم حروف وأرقام مع بعض' }
      if (pw !== pw2) return { ok: false, msg: 'كلمتين السر مش زي بعض' }
      if (purpose === 'reset' && c.x.a.password === pw) return { ok: false, msg: 'اختار كلمة سر غير القديمة' }
      return mut((d) => {
        const i = d.invites.find((y) => y.id === c.i.id)!; i.status = 'activated'; i.usedAt = nowISO()
        const a = acctOf(d, i.memberId)!.a; a.password = pw; a.mustChange = false
        for (const o of d.invites) if (o.id !== i.id && o.memberId === a.id && (o.purpose ?? 'activation') === purpose && live(o)) o.status = 'revoked'
        let revoked = 0
        if (purpose === 'reset' && secOf(d).revokeSessionsOnReset) for (const dv of d.devices) if (dv.userId === a.id && !dv.loggedOut) { dv.loggedOut = true; revoked++ }
        if (purpose === 'reset') { notify(d, a.id, { title: 'كلمة السر اتغيرت', body: 'لو ما عملتش ده كلّم المسؤول عن حسابك فورًا.', kind: 'system', route: 'x-devices' }); deliver(d, a.id, 'notice', 'كلمة سر حساب TOKEN اتغيرت. لو ما عملتش ده كلّم المسؤول عن حسابك.') }
        if (purpose === 'reset' && d.userId === a.id && d.prefs.loggedIn) d.prefs.loggedIn = false
        audit(d, purpose === 'reset' ? 'تغيير كلمة السر برابط' : 'تفعيل حساب', `${a.name} (${a.username})${revoked ? ` — اتقفلت ${revoked} جلسة` : ''}`)
        return { ok: true, msg: purpose === 'reset' ? 'كلمة السر اتغيرت — ادخل بكلمة السر الجديدة' : `الحساب اتفعّل. ادخل باسم المستخدم ${a.username}`, data: { username: a.username, revoked } }
      })
    },
    /** signed-in change: needs the current password */
    changeOwnPassword: (current: string, pw: string, pw2: string): Result => {
      const st = cur(); const x = acctOf(st, st.userId); if (!x) return { ok: false, msg: 'سجّل دخول الأول' }
      if (x.a.password !== current) return { ok: false, msg: 'كلمة السر الحالية مش صحيحة' }
      if (pw.length < 8 || !/[0-9]/.test(pw) || !/[^0-9]/.test(pw)) return { ok: false, msg: 'كلمة السر 8 على الأقل وفيها حروف وأرقام' }
      if (pw !== pw2) return { ok: false, msg: 'كلمتين السر مش زي بعض' }
      if (pw === current) return { ok: false, msg: 'اختار كلمة سر جديدة' }
      return mut((d) => { const a = acctOf(d, d.userId)!.a; a.password = pw; a.mustChange = false; for (const o of d.invites) if (o.memberId === a.id && o.purpose === 'reset' && live(o)) o.status = 'revoked'; for (const dv of d.devices) if (dv.userId === a.id && !dv.current) dv.loggedOut = true; audit(d, 'تغيير كلمة السر', a.name); return { ok: true, msg: 'كلمة السر اتغيرت — الأجهزة التانية اتعمل لها خروج' } })
    },
    suspendAccount: (accountId: string, reason: string): Result => {
      const st = cur(); const b = accountBlock(st, st.userId, accountId, 'accounts.suspend'); if (b) return { ok: false, msg: b }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب الإيقاف' }
      const x = acctOf(st, accountId)!
      if (x.kind === 'staff' && x.a.role === 'admin' && x.a.general && st.staff.filter((s) => s.general && s.active && !s.suspended && s.id !== accountId).length === 0) return { ok: false, msg: 'ده آخر أمين عام — مينفعش يتوقف' }
      return mut((d) => { const a = acctOf(d, accountId)!.a; a.suspended = true; for (const o of d.invites) if (o.memberId === accountId && live(o)) o.status = 'revoked'; for (const dv of d.devices) if (dv.userId === accountId) dv.loggedOut = true; audit(d, 'إيقاف حساب', `${a.name} — ${reason.trim()}`, x.kind === 'staff'); return { ok: true, msg: 'الحساب اتوقف — الروابط والجلسات اتلغت، والرصيد والسجل محفوظين' } })
    },
    reactivateAccount: (accountId: string, reason: string): Result => {
      const st = cur(); const b = accountBlock(st, st.userId, accountId, 'accounts.reactivate'); if (b) return { ok: false, msg: b }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      return mut((d) => { const a = acctOf(d, accountId)!.a; a.suspended = false; audit(d, 'إعادة تفعيل حساب', `${a.name} — ${reason.trim()}`); return { ok: true, msg: 'الحساب رجع شغال' } })
    },
    revokeSessions: (accountId: string): Result => {
      const st = cur(); const b = accountId === st.userId ? null : accountBlock(st, st.userId, accountId, 'accounts.sessions.revoke'); if (b) return { ok: false, msg: b }
      return mut((d) => { let k = 0; for (const dv of d.devices) if (dv.userId === accountId && !dv.loggedOut) { dv.loggedOut = true; k++ } audit(d, 'إنهاء جلسات', `${name(d, accountId)} — ${k} جهاز`); return { ok: true, msg: `اتقفلت ${k} جلسة` } })
    },
    /** account closure / data deletion review — never forfeits tokens automatically (§182) */
    requestDeletion: (reason: string, memberId?: string): Result => {
      const st = cur(); const id = memberId ?? st.userId; const m = st.members.find((x) => x.id === id)
      if (!m) return { ok: false, msg: 'طلب الحذف للمخدومين' }
      if (id !== st.userId && accountBlock(st, st.userId, id, 'accounts.delete.review')) return { ok: false, msg: 'مش من صلاحياتك' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (st.deletions.some((x) => x.memberId === id && x.status === 'requested')) return { ok: false, msg: 'فيه طلب مستني بالفعل' }
      return mut((d) => {
        const fam = R.familyOfClass(d, m.classId)!
        const reviewers = d.staff.filter((s) => s.active && !s.suspended && d.org.families.find((f) => f.id === fam)?.adminIds.includes(s.id) && may(d, s.id, 'accounts.delete.review', { memberId: id })).map((s) => s.id)
        const rv = reviewers[0] ?? d.staff.find((s) => s.general && s.active)?.id
        d.deletions.unshift({ id: nid('dl'), memberId: id, by: d.userId, at: nowISO(), reason: reason.trim(), status: 'requested', reviewer: rv, settlement: 'pending_owner', snapshot: deletionSnapshot(d, id) })
        const mm = d.members.find((x) => x.id === id)!; mm.deletionRequested = true
        for (const r of reviewers.length ? reviewers : rv ? [rv] : []) notify(d, r, { title: 'طلب حذف حساب', body: `${m.name} — ${reason.trim()}`, kind: 'system', route: 'k-accounts' })
        audit(d, 'طلب حذف حساب', `${m.name} — ${reason.trim()}`)
        return { ok: true, msg: 'طلبك وصل للمسؤول عن أسرتك للمراجعة. رصيدك مش بيتلغي تلقائي.' }
      })
    },
    decideDeletion: (id: string, approve: boolean, note: string): Result => {
      const st = cur(); const x = st.deletions.find((y) => y.id === id); if (!x || x.status !== 'requested') return { ok: false, msg: 'مفيش طلب مستني' }
      const b = accountBlock(st, st.userId, x.memberId, 'accounts.delete.review'); if (b) return { ok: false, msg: b }
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب ملاحظة القرار' }
      return mut((d) => { const y = d.deletions.find((z) => z.id === id)!; y.status = approve ? 'approved' : 'rejected'; y.decidedBy = d.userId; y.decidedAt = nowISO(); y.note = note.trim(); y.snapshot = deletionSnapshot(d, y.memberId); if (!approve) { const m = d.members.find((z) => z.id === y.memberId); if (m) m.deletionRequested = false } notify(d, y.memberId, { title: approve ? 'طلب حذف الحساب اتوافق عليه' : 'طلب حذف الحساب اترفض', body: note.trim(), kind: 'system', route: 'm-profile' }); audit(d, approve ? 'موافقة على حذف حساب' : 'رفض حذف حساب', `${name(d, y.memberId)} — ${note.trim()}`); return { ok: true, msg: approve ? 'اتوافق — قفل الحساب بيحتاج إن مفيش حجوزات أو سحب مستني' : 'اترفض' } })
    },
    /** closes an approved request: anonymizes personal data, keeps the ledger and audit; balance stays recorded until the owner-approved settlement policy */
    closeAccount: (id: string, settlement: 'retain' = 'retain', note = ''): Result => {
      const st = cur(); const x = st.deletions.find((y) => y.id === id); if (!x || x.status !== 'approved') return { ok: false, msg: 'الطلب لازم يتوافق عليه الأول' }
      const b = accountBlock(st, st.userId, x.memberId, 'accounts.delete.review'); if (b) return { ok: false, msg: b }
      const snap = deletionSnapshot(st, x.memberId)
      if (settlement !== 'retain') return { ok: false, msg: 'سياسة التسوية الوحيدة المتاحة دلوقتي: الاحتفاظ بالرصيد مسجّل لحد قرار صاحب المنتج' }
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب ملاحظة ملخص التسوية' }
      // D58 (approved): account access and final financial closure are separate. With open reconciliations or cash still due,
      // the account's access closes now and the request stays «settlement pending»; personal data is anonymized only at final closure.
      // §253: every unresolved obligation (reconciliation, cash due, booking, reserved tokens, pending withdrawal) keeps it settlement-pending
      const owed = owedList(snap)
      return mut((d) => {
        const y = d.deletions.find((z) => z.id === id)!; const m = d.members.find((z) => z.id === y.memberId)!
        for (const o of d.invites) if (o.memberId === m.id && live(o)) o.status = 'revoked'
        for (const dv of d.devices) if (dv.userId === m.id) dv.loggedOut = true
        y.snapshot = snap; y.settlement = 'retain'; y.settlementNote = note.trim()
        if (owed) {
          m.active = false; y.status = 'settling'; y.accessClosedAt = nowISO()
          audit(d, 'قفل دخول حساب — التسوية المالية مستنية', `${m.name} — الرصيد ${snap.available} توكن محفوظ — التزامات فضلت مفتوحة ومتسجلة: ${owed}`, true)
          return { ok: true, msg: `الدخول اتقفل والحساب في «التسوية المالية مستنية». الرصيد (${snap.available}) محفوظ. التزامات فضلت مفتوحة: ${owed}. الإغلاق النهائي بعد التسوية.` }
        }
        const tag = 'حساب مغلق ' + m.id.slice(-4)
        Object.assign(m, { name: tag, username: '', password: '', phone: undefined, guardianName: undefined, guardianPhone: undefined, address: undefined, addr: undefined, photo: undefined, active: false })
        y.status = 'closed'
        audit(d, 'قفل حساب وإخفاء البيانات', `${tag} — الرصيد ${snap.available} توكن محفوظ في الدفتر لحد سياسة التسوية`, true)
        return { ok: true, msg: `الحساب اتقفل والبيانات الشخصية اتخفت. الرصيد (${snap.available}) محفوظ ومش متلغي.` }
      })
    },
    /** D58: final closure once every obligation is settled — anonymizes personal data; the ledger and balance stay */
    finalizeClosure: (id: string, note = ''): Result => {
      const st = cur(); const x = st.deletions.find((y) => y.id === id); if (!x || x.status !== 'settling') return { ok: false, msg: 'الإغلاق النهائي للحسابات اللي تسويتها مستنية بس' }
      const b = accountBlock(st, st.userId, x.memberId, 'accounts.delete.review'); if (b) return { ok: false, msg: b }
      const snap = deletionSnapshot(st, x.memberId)
      if (owedList(snap)) return { ok: false, msg: `لسه فيه التزامات: ${owedList(snap)} — سوّيها الأول` }
      return mut((d) => {
        const y = d.deletions.find((z) => z.id === id)!; const m = d.members.find((z) => z.id === y.memberId)!
        const tag = 'حساب مغلق ' + m.id.slice(-4)
        Object.assign(m, { name: tag, username: '', password: '', phone: undefined, guardianName: undefined, guardianPhone: undefined, address: undefined, addr: undefined, photo: undefined, active: false })
        y.status = 'closed'; y.snapshot = snap; if (note.trim()) y.settlementNote = (y.settlementNote ? y.settlementNote + ' — ' : '') + note.trim()
        audit(d, 'إغلاق نهائي بعد التسوية', `${tag} — الرصيد ${snap.available} توكن محفوظ في الدفتر`, true)
        return { ok: true, msg: 'التسوية خلصت والحساب اتقفل نهائيًا. الرصيد والدفتر محفوظين.' }
      })
    },
    saveSecurity: (p: Partial<ReturnType<typeof secOf>>): Result => {
      const st = cur(); if (!R.globalAdmin(st, st.userId)) return { ok: false, msg: 'إعدادات الأمان لأمين عام الخدمة (أو مدير النظام لما يبقى فيه أكتر من كنيسة)' }
      if (p.backupAdminId !== undefined && p.backupAdminId !== '') { const b = st.staff.find((x) => x.id === p.backupAdminId); if (!b || b.role !== 'admin' || !b.active || b.suspended) return { ok: false, msg: 'المسؤول الاحتياطي لازم يكون أمين نشط' }; if (b.id === st.userId && !st.staff.some((x) => x.general && x.active && x.id !== st.userId)) return { ok: false, msg: 'اختار شخص تاني غيرك — الهدف إن الاسترجاع ما يعتمدش على شخص واحد' } }
      for (const [k, [lo, hi]] of Object.entries(SEC_LIMITS)) { const v = (p as Record<string, number>)[k]; if (v !== undefined && (v < lo || v > hi)) return { ok: false, msg: `القيمة لازم تكون بين ${lo} و ${hi}` } }
      return mut((d) => { d.config.security = { ...secOf(d), ...p }; audit(d, 'إعدادات أمان الحسابات', JSON.stringify(p), true); return { ok: true, msg: 'اتحفظت — بتتطبق على الروابط الجديدة بس' } })
    },
  }
}
/** General Admin recovery state (§204) for the security screen */
export function gaRecoveryState(st: State) {
  const gens = st.staff.filter((x) => x.general && x.active && !x.suspended)
  const backup = st.staff.find((x) => x.id === secOf(st).backupAdminId && x.active && !x.suspended)
  return { generals: gens.length, backup: backup?.name, singlePoint: gens.length < 2 && !backup, drill: secOf(st).emergencyDrill }
}
export type AccountActions = ReturnType<typeof accountActions>
;(globalThis as unknown as { __tokenAcct: unknown }).__tokenAcct = { accountBlock, checkToken, privileged, secOf, live }

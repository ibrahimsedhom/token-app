/* Phase D actions: structured addresses, data migration, bulk accounts, invitations, exports, notifications/devices, app updates.
   Everything stays in this browser with fictional data; no message is sent and no file leaves the device unless the reviewer copies or downloads it. */
import type { Perm } from './engine/perm'
import type { State, Notice, Tx, Address, Invite, Release, NotifCat, NotifPrefs, Member } from './types'
import * as R from './engine/rules'
import * as M from './engine/map'
import * as DF from './engine/datafix'
import { hasPerm } from './store-comp'
import { canOpen } from './engine/perm'
import * as L from './engine/live'
import { mayAll } from './engine/authz'
import * as C from './engine/comp'
import * as PO from './engine/decisions'
import * as OS from './engine/opsset'
import * as CN from './engine/consent'
import { staffMaySeeAddress } from './store-ops2'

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
const hours = (h: number) => R.localISO(new Date(Date.now() + h * 3600000))
const token = () => Array.from({ length: 22 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('')
export const INVITE_HOURS = 72
export const ACTIVATE_BASE = 'https://token-church.example/activate#'
export const APP_LINKS = { android: 'https://token-church.example/android', ios: 'https://token-church.example/ios' }
export const DEFAULT_TEMPLATES = [
  { id: 't-welcome', label: 'ترحيب وتفعيل', text: 'أهلًا {name} 👋\nحسابك على تطبيق توكن بتاع {church} جاهز.\nفعّل حسابك واختار كلمة السر من اللينك ده (صالح لمرة واحدة لحد {expires}):\n{link}\nاسم المستخدم: {username}\nنزّل التطبيق: أندرويد {android} — آيفون {ios}' },
  { id: 't-remind', label: 'تذكير بالتفعيل', text: 'تذكير يا {name}: لينك تفعيل حسابك على توكن هيخلص {expires}.\n{link}' },
]
export const CATS: { id: NotifCat; label: string; sensitive?: boolean }[] = [
  { id: 'tokens', label: 'التوكن والمكافآت' }, { id: 'bookings', label: 'الحجوزات' }, { id: 'payments', label: 'الدفع والاسترداد', sensitive: true }, { id: 'competitions', label: 'المسابقة اليومية' },
  { id: 'live', label: 'المسابقة المباشرة' }, { id: 'plans', label: 'خطط القراءة' }, { id: 'followups', label: 'الافتقاد', sensitive: true }, { id: 'approvals', label: 'الاعتمادات' },
  { id: 'system', label: 'النظام والحساب' }, { id: 'updates', label: 'تحديثات التطبيق' },
]
const PREF0: NotifPrefs = { cats: {}, sound: true, preview: 'hidden' }
/** a user's own choices win; anything not chosen yet follows the settings centre defaults (§100 «الإشعارات الفورية») */
export const prefsOf = (st: State, uid: string): NotifPrefs => {
  const o = OS.opsOf(st.config); const own = st.notifPrefs?.[uid]
  const base: NotifPrefs = { ...PREF0, sound: o.pushSound, preview: o.pushLockPreview, cats: Object.fromEntries(CATS.filter((c) => !o.pushDefaultCats.includes(c.id)).map((c) => [c.id, false])) }
  return { ...base, ...(own ?? {}), cats: { ...base.cats, ...(own?.cats ?? {}) } }
}
export const catOn = (p: NotifPrefs, c: NotifCat) => p.cats[c] !== false
export const inviteLink = (i: Invite) => ACTIVATE_BASE + i.token
export const inviteLive = (i: Invite, now = nowISO()) => (i.status === 'created' || i.status === 'sent' || i.status === 'failed') && i.expiresAt > now
export function fillTemplate(st: State, text: string, m: Member, inv?: Invite) {
  return text.replace(/\{name\}/g, m.name.split(' ')[0]).replace(/\{church\}/g, st.org.church.name).replace(/\{link\}/g, inv ? inviteLink(inv) : '—')
    .replace(/\{username\}/g, m.username || '—').replace(/\{expires\}/g, inv ? inv.expiresAt.replace('T', ' ').slice(0, 16) : '—').replace(/\{android\}/g, APP_LINKS.android).replace(/\{ios\}/g, APP_LINKS.ios)
}
export const cmpVer = (a: string, b: string) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0) } return 0 }

/* ---------- exports (pure, used for preview and for the file) ----------
   No silent row limit: every matching row is exported and the count is shown. Each dataset has its own permission,
   rows are restricted to the actor's scope, and passwords / hashes / activation secrets / recovery links are never fields. */
type F = { id: string; label: string; sensitive?: boolean }
const f = (id: string, label: string, sensitive?: boolean): F => ({ id, label, sensitive })
export const DATASETS: Record<string, { label: string; perm?: Perm; dated?: boolean; fields: F[] }> = {
  members: { label: 'دليل المخدومين', fields: [f('name', 'الاسم'), f('class', 'الفصل'), f('family', 'الأسرة'), f('username', 'اسم المستخدم'), f('balance', 'الرصيد'), f('attendance', 'نسبة الحضور'), f('phone', 'موبايل', true), f('guardian', 'ولي الأمر', true), f('guardianPhone', 'موبايل ولي الأمر', true), f('address', 'العنوان', true)] },
  staff: { label: 'دليل الخدام', fields: [f('name', 'الاسم'), f('role', 'الدور'), f('classes', 'الفصول'), f('username', 'اسم المستخدم')] },
  families: { label: 'الأسر', fields: [f('name', 'الأسرة'), f('classes', 'عدد الفصول'), f('members', 'عدد المخدومين'), f('admins', 'الأمناء')] },
  classes: { label: 'الفصول', fields: [f('name', 'الفصل'), f('family', 'الأسرة'), f('members', 'عدد المخدومين'), f('servants', 'الخدام')] },
  attendance: { label: 'تقرير الحضور', perm: 'attendance.view', dated: true, fields: [f('date', 'التاريخ'), f('session', 'الجلسة'), f('class', 'الفصل'), f('name', 'المخدوم'), f('tokens', 'التوكن'), f('status', 'الحالة')] },
  absence: { label: 'الغياب المتتالي', perm: 'follow.class', fields: [f('name', 'المخدوم'), f('class', 'الفصل'), f('weeks', 'أسابيع غياب متتالية'), f('stage', 'المرحلة')] },
  pastoral: { label: 'سجل الافتقاد', perm: 'follow.class', dated: true, fields: [f('date', 'التاريخ'), f('name', 'المخدوم'), f('class', 'الفصل'), f('channel', 'الطريقة'), f('by', 'الخادم'), f('note', 'الملاحظة', true)] },
  tokens: { label: 'ملخص التوكن', fields: [f('name', 'المخدوم'), f('class', 'الفصل'), f('earned', 'اكتسب'), f('spent', 'صرف'), f('balance', 'الرصيد')] },
  activation: { label: 'حالة تفعيل الحسابات', perm: 'accounts.view', fields: [f('name', 'الاسم'), f('class', 'الفصل'), f('status', 'الحالة'), f('lastLogin', 'آخر دخول')] },
  invitations: { label: 'الدعوات وروابط الاسترجاع', perm: 'accounts.view', dated: true, fields: [f('date', 'التاريخ'), f('name', 'الاسم'), f('purpose', 'الغرض'), f('status', 'الحالة'), f('expires', 'ينتهي')] },
  competitions: { label: 'نتايج المسابقات اليومية', perm: 'comp.results', dated: true, fields: [f('date', 'التاريخ'), f('comp', 'المسابقة'), f('name', 'المخدوم'), f('correct', 'صح'), f('reward', 'التوكن')] },
  live: { label: 'نتايج المسابقات المباشرة', perm: 'comp.results', dated: true, fields: [f('date', 'التاريخ'), f('comp', 'المسابقة'), f('name', 'المخدوم'), f('correct', 'صح'), f('rank', 'المركز في المسابقة دي'), f('reward', 'التوكن')] },
  bookings: { label: 'الحجوزات', perm: 'bookings.class', dated: true, fields: [f('date', 'التاريخ'), f('event', 'الحدث'), f('name', 'المخدوم'), f('status', 'الحالة'), f('tokens', 'توكن'), f('cashDue', 'كاش مطلوب'), f('cashPaid', 'كاش مدفوع')] },
  payments: { label: 'المدفوعات', perm: 'cash.record', dated: true, fields: [f('date', 'التاريخ'), f('event', 'الحدث'), f('name', 'المخدوم'), f('method', 'الطريقة'), f('amount', 'المبلغ'), f('status', 'الحالة'), f('ref', 'رقم العملية', true)] },
  refunds: { label: 'الاستردادات', perm: 'cash.record', dated: true, fields: [f('date', 'التاريخ'), f('event', 'الحدث'), f('name', 'المخدوم'), f('tokens', 'توكن مسترد'), f('cash', 'كاش مسترد')] },
  withdrawals: { label: 'طلبات السحب', perm: 'withdraw.approve', dated: true, fields: [f('date', 'التاريخ'), f('name', 'المخدوم'), f('amount', 'التوكن'), f('status', 'الحالة')] },
  reconciliation: { label: 'التسويات المالية', perm: 'ledger.reverse', dated: true, fields: [f('date', 'التاريخ'), f('name', 'المخدوم'), f('amount', 'المبلغ'), f('applied', 'اتعكس'), f('open', 'الباقي'), f('status', 'الحالة'), f('why', 'السبب')] },
  budget: { label: 'الميزانية والالتزامات', perm: 'budget.manage', fields: [f('item', 'البند'), f('value', 'القيمة')] },
}
export type Dataset = keyof typeof DATASETS
export function buildExport(st: State, ds: Dataset, flt: { familyId?: string; classId?: string; from?: string; to?: string; memberId?: string; status?: string }, fields: string[]) {
  const sc = R.scopeOf(st, st.userId)
  const def = DATASETS[ds]
  const allowed = !def.perm || hasPerm(st, def.perm)
  const okClass = (c: string) => (sc.all || sc.classes.includes(c)) && (!flt.classId || c === flt.classId) && (!flt.familyId || R.familyOfClass(st, c) === flt.familyId)
  const okDate = (d?: string) => !def.dated || ((!flt.from || (d ?? '') >= flt.from) && (!flt.to || (d ?? '').slice(0, 10) <= flt.to))
  const cname = (c?: string) => st.classes.find((k) => k.id === c)?.name ?? ''
  const mem = (id: string) => st.members.find((m) => m.id === id)
  const mOk = (id: string) => { const m = mem(id); return !!m && okClass(m.classId) && (!flt.memberId || id === flt.memberId) }
  const okM = (m: { id: string; classId: string }) => okClass(m.classId) && (!flt.memberId || m.id === flt.memberId)
  const ev = (id: string) => st.events.find((e) => e.id === id)?.title ?? ''
  const sn = (id: string) => st.staff.find((x) => x.id === id)?.name ?? mem(id)?.name ?? ''
  let rows: Record<string, unknown>[] = []
  if (!allowed) return { rows, cols: [] as F[], sensitive: false, denied: true, statuses: [] as string[] }
  if (ds === 'members') rows = st.members.filter((m) => m.active && okM(m)).map((m) => { const w = R.wallet(st.ledger, st.withdrawals, m.id); return { name: m.name, class: cname(m.classId), family: R.familyName(st, R.familyOfClass(st, m.classId) ?? ''), username: m.username, balance: w.available, attendance: Math.round(R.attendancePct(m.weeks, { vespers: true, meeting: true, liturgy: true }, 12)) + '%', phone: m.phone ?? '', guardian: m.guardianName ?? '', guardianPhone: m.guardianPhone ?? '', address: M.addressLine(m.addr) || m.address || '' } })
  if (ds === 'staff') rows = st.staff.filter((x) => x.active && (sc.all || R.staffInScope(st, st.userId, x.id) || x.id === st.userId)).map((x) => ({ name: x.name, role: { super: 'مدير النظام', admin: 'أمين', servant: 'خادم', score: 'خادم تقييم', member: '' }[x.role], classes: R.staffClasses(st, x.id).map(cname).join('، '), username: x.username }))
  if (ds === 'families') rows = st.org.families.filter((x) => !x.archived && (sc.all || sc.families.includes(x.id)) && (!flt.familyId || x.id === flt.familyId)).map((x) => { const cs = st.classes.filter((c) => c.familyId === x.id && !c.archived); return { name: x.name, classes: cs.length, members: st.members.filter((m) => m.active && cs.some((c) => c.id === m.classId)).length, admins: x.adminIds.map(sn).join('، ') } })
  if (ds === 'classes') rows = st.classes.filter((c) => !c.archived && !c.implicit && okClass(c.id)).map((c) => ({ name: c.name, family: R.familyName(st, c.familyId ?? ''), members: st.members.filter((m) => m.active && m.classId === c.id).length, servants: st.staff.filter((x) => x.active && R.staffClasses(st, x.id).includes(c.id)).map((x) => x.name).join('، ') }))
  if (ds === 'attendance') rows = st.attendance.flatMap((a) => { const se = st.sessions.find((x) => x.id === a.sessionId); return se && okClass(se.classId) && okDate(se.date) ? [{ date: se.date, session: se.title, class: cname(se.classId), name: mem(a.memberId)?.name ?? '', tokens: a.tokens ?? '', status: a.manual ? 'يدوي' : a.offline ? 'QR (من غير نت)' : 'QR' }] : [] })
  if (ds === 'absence') rows = st.members.filter((m) => m.active && okM(m) && R.absentWeeks(m.weeks) >= 1).map((m) => { const w = R.absentWeeks(m.weeks); return { name: m.name, class: cname(m.classId), weeks: w, stage: w >= R.cfgFor(st, m.classId, 'followAdminWeeks') ? 'تصعيد للأمين' : w >= R.cfgFor(st, m.classId, 'followServantWeeks') ? 'تنبيه للخادم' : 'متابعة' } })
  if (ds === 'pastoral') rows = st.followups.filter((x) => mOk(x.memberId) && okDate(x.at)).map((x) => ({ date: x.at.slice(0, 10), name: mem(x.memberId)?.name ?? '', class: cname(mem(x.memberId)?.classId), channel: ({ call: 'مكالمة', visit: 'زيارة', message: 'رسالة', church: 'في الكنيسة' } as Record<string, string>)[x.channel ?? ''] ?? '', by: sn(x.by), note: x.note }))
  if (ds === 'tokens') rows = st.members.filter((m) => m.active && okM(m)).map((m) => { const mine = st.ledger.filter((t) => t.memberId === m.id); return { name: m.name, class: cname(m.classId), earned: mine.filter((t) => t.amount > 0 && t.kind === 'earn').reduce((a, t) => a + t.amount, 0), spent: -mine.filter((t) => t.kind === 'spend').reduce((a, t) => a + t.amount, 0), balance: R.wallet(st.ledger, st.withdrawals, m.id).available } })
  if (ds === 'activation') rows = st.members.filter((m) => okM(m)).map((m) => ({ name: m.name, class: cname(m.classId), status: m.suspended ? 'موقوف' : !m.active ? 'متوقف' : m.lastLoginAt || st.invites.some((i) => i.memberId === m.id && i.usedAt && i.purpose !== 'reset') ? 'مفعّل' : st.invites.some((i) => i.memberId === m.id && inviteLive(i)) ? 'مدعو' : 'من غير دعوة', lastLogin: m.lastLoginAt?.replace('T', ' ').slice(0, 16) ?? '' }))
  // links and tokens are never exported — only status metadata
  if (ds === 'invitations') rows = st.invites.filter((i) => (i.memberId ? mOk(i.memberId) : sc.all) && okDate(i.createdAt)).map((i) => ({ date: (i.createdAt ?? '').slice(0, 10), name: sn(i.memberId), purpose: i.purpose === 'reset' ? 'إعادة تعيين' : 'تفعيل', status: i.status, expires: i.expiresAt.replace('T', ' ').slice(0, 16) }))
  if (ds === 'competitions') rows = st.attempts.filter((a) => a.submittedAt && mOk(a.memberId) && okDate(a.submittedAt)).map((a) => ({ date: a.submittedAt!.slice(0, 10), comp: st.competitions.find((c) => c.id === a.compId)?.title ?? '', name: mem(a.memberId)?.name ?? '', correct: a.correct ?? 0, reward: a.reward ?? 0 }))
  if (ds === 'live') rows = st.live.filter((c) => c.status === 'published' && okDate(c.startAt)).flatMap((c) => (c.results ?? []).filter((r) => !r.sim && mOk(r.memberId)).map((r) => ({ date: c.startAt.slice(0, 10), comp: c.title, name: r.name, correct: r.correct, rank: r.rank, reward: r.reward })))
  if (ds === 'bookings') rows = st.bookings.filter((b) => mOk(b.memberId) && okDate(b.at)).map((b) => ({ date: b.at.slice(0, 10), event: ev(b.eventId), name: mem(b.memberId)?.name ?? '', status: b.status, tokens: b.tokens, cashDue: b.cashDue, cashPaid: b.cashPaid }))
  if (ds === 'payments') rows = st.bookings.filter((b) => mOk(b.memberId)).flatMap((b) => b.payments.filter((p) => okDate(p.at)).map((p) => ({ date: p.at.slice(0, 10), event: ev(b.eventId), name: mem(b.memberId)?.name ?? '', method: p.method === 'cash' ? 'كاش' : 'InstaPay', amount: p.amount, status: p.status, ref: p.ref ?? '' })))
  if (ds === 'refunds') rows = st.bookings.filter((b) => mOk(b.memberId) && ((b.refundTokens ?? 0) > 0 || (b.refundCash ?? 0) > 0) && okDate(b.at)).map((b) => ({ date: b.at.slice(0, 10), event: ev(b.eventId), name: mem(b.memberId)?.name ?? '', tokens: b.refundTokens ?? 0, cash: b.refundCash ?? 0 }))
  if (ds === 'withdrawals') rows = st.withdrawals.filter((w) => mOk(w.memberId) && okDate(w.at)).map((w) => ({ date: w.at.slice(0, 10), name: mem(w.memberId)?.name ?? '', amount: w.amount, status: w.status }))
  if (ds === 'reconciliation') rows = st.reconciles.filter((r) => mOk(r.memberId) && okDate(r.at)).map((r) => ({ date: r.at.slice(0, 10), name: mem(r.memberId)?.name ?? '', amount: r.amount, applied: r.applied, open: r.amount - r.applied, status: r.status === 'open' ? 'مفتوحة' : 'اتقفلت', why: r.why }))
  if (ds === 'budget') { const b = st.config.budget; const owed = st.members.reduce((a, m) => a + Math.max(0, R.wallet(st.ledger, st.withdrawals, m.id).available), 0); rows = [{ item: 'الميزانية المتوقعة', value: b.expected }, { item: 'السقف', value: b.ceiling }, { item: 'التوكن المتاحة عند المخدومين (التزام)', value: owed }, { item: 'نسبة الاستخدام من السقف', value: Math.round((owed / Math.max(1, b.ceiling)) * 100) + '%' }] }
  const statuses = [...new Set(rows.map((r) => r.status).filter((x) => x !== undefined && x !== '').map(String))]
  if (flt.status) rows = rows.filter((r) => String(r.status ?? '') === flt.status)
  const cols = def.fields.filter((x) => fields.includes(x.id))
  return { rows, cols, sensitive: cols.some((c) => c.sensitive), denied: false, statuses }
}

export function opsHousekeeping(d: State): number {
  const now = nowISO(); let k = 0
  for (const i of d.invites ?? []) if (['created', 'sent', 'failed'].includes(i.status) && i.expiresAt <= now) { i.status = 'expired'; k++ }
  return k
}

/* ---------- critical operations (§215) ----------
   Screens register what the user is in the middle of (scanning, an unsaved form, a payment upload, a booking, a draft)
   while it lasts; persisted work (an open daily attempt, a joined or hosted live competition, a pending offline queue)
   is read from the saved state. An update is never applied while any of these is active. */
const critical = new Map<string, string>()
export function markCritical(key: string, why: string | null) { if (why) critical.set(key, why); else critical.delete(key) }
export function criticalNow() { return [...critical.values()] }
export function busyReasonOf(st: State) {
  const now = L.clockNow(st)
  const live = (c: State['live'][number]) => c.run && ['live', 'paused'].includes(c.status) && L.project(c, now).phase !== 'done'
  if (st.role === 'member' && st.live.some((c) => live(c) && st.liveJoins.some((j) => j.compId === c.id && j.memberId === st.userId))) return 'إنت في مسابقة مباشرة شغالة'
  if (st.role !== 'member' && st.live.some((c) => live(c) && (c.owner === st.userId || mayAll(st, st.userId, 'comp.host', c.familyIds, c.classIds)) && criticalNow().includes('بتدير مسابقة مباشرة'))) return 'بتدير مسابقة مباشرة'
  if (st.role === 'member' && st.attempts.some((a) => a.memberId === st.userId && !a.submittedAt && (() => { const c = st.competitions.find((x) => x.id === a.compId); return !!c && C.liveStatus(c, C.simNow(st)) === 'active' })())) return 'إنت بتحل المسابقة اليومية'
  if (st.offlineQueue.some((q) => (q.status ?? 'pending') === 'pending')) return 'فيه تسجيلات حضور من غير نت مستنية مزامنة'
  const c = criticalNow(); if (c.length) return c[0]
  return st.prefs.busy ?? ''
}
/** §95 username from the configured pattern (unique across every account) */
function usernameOf(d: State, m: Member, o: OS.OpsSettings, custom?: string) {
  const taken = (u: string) => d.members.some((x) => x.username === u) || d.staff.some((x) => x.username === u)
  return OS.usernameFor({ pattern: o.userPattern, prefix: o.userPrefix, first: m.name, memberId: m.id, custom }, taken, 1000 + d.members.length + d.staff.length)
}
/** §96/§97 recipient resolution. D64: recorded opt-in of the actual recipient for the message category is checked first,
 *  every time (immediately before each send, so a withdrawal after queueing stops the next send); then number and resend policy */
export function recipientOf(st: State, i: Invite, want?: 'member' | 'guardian'): { kind: 'member' | 'guardian' | 'staff'; phone?: string; block?: string } {
  const o = OS.opsOf(st.config); const m = st.members.find((x) => x.id === i.memberId); const f = st.staff.find((x) => x.id === i.memberId)
  const name = m?.name ?? f?.name ?? '—'; const cat = CN.categoryOfPurpose(i.purpose)
  if (!m && !f) return { kind: 'member', block: 'الحساب مش موجود' }
  const kind: 'member' | 'guardian' | 'staff' = f ? 'staff' : (want ?? (o.waDefaultRecipient === 'guardian' && m!.guardianPhone ? 'guardian' : m!.phone ? 'member' : 'guardian'))
  const phone = f ? f.phone : kind === 'guardian' ? m!.guardianPhone : m!.phone
  const c = CN.waAllowed(st, i.memberId, kind, cat); if (!c.ok) return { kind, phone, block: `${name}: ${c.reason}` }
  if (i.lastSentAt && o.resendCooldownHours > 0 && (Date.now() - new Date(i.lastSentAt).getTime()) < o.resendCooldownHours * 3600000 && i.status === 'sent') return { kind, phone, block: `${name}: اتبعتله من شوية — استنى ${o.resendCooldownHours} ساعة قبل الإعادة` }
  if (i.attempts >= o.resendMax + 1) return { kind, phone, block: `${name}: وصل لأقصى عدد محاولات (${o.resendMax + 1}) — اعمل لينك جديد` }
  return { kind, phone }
}
export function opsActions({ cur, mut, genUser, notify, audit }: H) {
  const busyReason = busyReasonOf
  return {
    /* ----- structured address ----- */
    saveAddress: (memberId: string, a: Address, reason?: string): Result => {
      const st = cur(); const m = st.members.find((x) => x.id === memberId); if (!m) return { ok: false, msg: 'مش موجود' }
      const self = st.role === 'member' && st.userId === memberId
      if (!self && !(st.role !== 'member' && staffMaySeeAddress(st, memberId))) return { ok: false, msg: 'العنوان خاص — بيعدّله المخدوم نفسه أو خدام فصله المسموح لهم' }
      // §89/§100: required fields come from the settings centre (nothing is mandatory unless configured)
      const iss = OS.addressIssuesFor(a, OS.opsOf(st.config)); if (iss.length) return { ok: false, msg: 'ناقص: ' + iss.join('، ') }
      if (a.lat !== undefined && !M.inBox(a.lat, a.lng!)) return { ok: false, msg: 'الموقع برا منطقة المعاينة التجريبية' }
      return mut((d) => {
        const x = d.members.find((y) => y.id === memberId)!; x.addr = { ...a, mapsLink: a.lat !== undefined ? M.mapsLink(a.lat, a.lng!) : undefined, updatedBy: d.userId, updatedAt: nowISO() }
        audit(d, 'تعديل عنوان', `${x.name}${reason ? ' — ' + reason : ''}`, true)
        return { ok: true, msg: 'العنوان اتحفظ' }
      })
    },
    /* ----- data migration ----- */
    importMembers: (checks: DF.RowCheck[], opt: { source: string; dupPolicy: 'skip' | 'create'; updateExisting: boolean }): Result => {
      const st = cur(); if (!hasPerm(st, 'data.import')) return { ok: false, msg: 'مش من صلاحياتك' }
      const sc = R.scopeOf(st, st.userId)
      return mut((d) => {
        let created = 0, updated = 0, skipped = 0; const errors: { row: number; name: string; msg: string }[] = []; const failedRows: Record<string, string>[] = []
        for (const c of checks) {
          if (c.status === 'error') { errors.push({ row: c.row, name: c.data.name || '—', msg: c.msgs.join('، ') }); failedRows.push(c.raw); continue }
          if (!sc.all && !sc.classes.includes(c.data.classId!)) { errors.push({ row: c.row, name: c.data.name, msg: 'الفصل برا نطاقك' }); failedRows.push(c.raw); continue }
          if (!hasPerm(st, 'data.import', { classId: c.data.classId! })) { errors.push({ row: c.row, name: c.data.name, msg: 'مش مسموحلك تنقل بيانات للفصل ده' }); failedRows.push(c.raw); continue }
          // the matched existing member must also be in the actor's scope (no updating another family's member by name/code)
          if (c.matchId) { const mm = d.members.find((x) => x.id === c.matchId); if (mm && (!(sc.all || sc.classes.includes(mm.classId)) || !hasPerm(st, 'data.import', { memberId: mm.id }))) { errors.push({ row: c.row, name: c.data.name, msg: 'المخدوم الموجود برا نطاقك — مينفعش يتحدّث من هنا' }); failedRows.push(c.raw); continue } }
          if (c.status === 'update') {
            if (!opt.updateExisting) { skipped++; continue }
            const m = d.members.find((x) => x.id === c.matchId)!
            Object.assign(m, { phone: c.data.phone ?? m.phone, guardianName: c.data.guardianName ?? m.guardianName, guardianPhone: c.data.guardianPhone ?? m.guardianPhone, address: c.data.address ?? m.address }); updated++; continue
          }
          if (c.status === 'duplicate' && opt.dupPolicy === 'skip') { skipped++; continue }
          d.members.push({ id: nid('mi'), name: c.data.name, gender: c.data.gender!, classId: c.data.classId!, hue: Math.floor(Math.random() * 360), weeks: Array(13).fill(0), bibleWeek: 0, username: '', password: '', mustChange: true, active: true, phone: c.data.phone, guardianName: c.data.guardianName, guardianPhone: c.data.guardianPhone, address: c.data.address, legacyCode: c.data.legacyCode, createdAt: nowISO(), addr: c.data.lat !== undefined ? { country: 'مصر', governorate: '', city: '', district: '', street: c.data.address ?? '', lat: c.data.lat, lng: c.data.lng, mapsLink: M.mapsLink(c.data.lat, c.data.lng!), source: 'link', updatedBy: d.userId, updatedAt: nowISO() } : undefined })
          created++
        }
        const run = { id: nid('im'), at: nowISO(), by: d.userId, source: opt.source, total: checks.length, created, updated, skipped, errors, failedRows }
        d.imports.unshift(run)
        audit(d, 'نقل بيانات', `${opt.source}: ${created} جديد، ${updated} تحديث، ${skipped} اتساب، ${errors.length} خطأ`, true)
        return { ok: true, msg: `اتنقل ${created} جديد و${updated} تحديث${errors.length ? ` — ${errors.length} سطر محتاج تصحيح` : ''}`, data: run.id }
      })
    },
    /* ----- bulk account provisioning: usernames + single-use expiring activation links (no plaintext passwords) ----- */
    provisionAccounts: (memberIds: string[], reissue = false, custom: Record<string, string> = {}): Result => {
      const st = cur(); if (!hasPerm(st, 'accounts.bulk.provision')) return { ok: false, msg: 'مش من صلاحياتك' }
      // all-or-nothing (§201/§216): an unauthorized member in the batch refuses the whole batch instead of being dropped silently
      const bad = memberIds.filter((id) => !hasPerm(st, 'accounts.bulk.provision', { memberId: id }))
      if (bad.length) return { ok: false, msg: `${bad.length} من المختارين برا صلاحيتك — شيلهم وكمّل`, data: { refused: bad } }
      const ids = memberIds
      if (!ids.length) return { ok: false, msg: 'اختار مخدومين من نطاقك' }
      // §95: username pattern from the settings centre; a duplicate (in the church or inside this batch) refuses the batch
      const o = OS.opsOf(st.config)
      if (o.userPattern === 'custom') {
        const need = ids.filter((id) => !st.members.find((m) => m.id === id)?.username)
        const miss = need.filter((id) => !custom[id]?.trim()); if (miss.length) return { ok: false, msg: `اكتب اسم مستخدم لـ ${miss.length} مخدوم (النمط: اسم يحدده المسؤول)` }
        const names = need.map((id) => custom[id].trim().toLowerCase())
        const taken = (u: string) => st.members.some((m) => m.username === u) || st.staff.some((x) => x.username === u)
        const bad = names.find((u, i) => !/^[a-z][a-z0-9._-]{2,23}$/.test(u) || taken(u) || names.indexOf(u) !== i)
        if (bad) return { ok: false, msg: `اسم المستخدم «${bad}» مستخدم أو مش صالح — مينفعش يتكرر` }
      }
      return mut((d) => {
        let made = 0, skipped = 0
        for (const id of ids) {
          const m = d.members.find((x) => x.id === id)!
          const live = d.invites.find((i) => i.memberId === id && inviteLive(i))
          if (m.username && m.password && !m.mustChange && !reissue) { skipped++; continue }
          if (live && !reissue) { skipped++; continue }
          if (live) live.status = 'revoked'
          if (!m.username) m.username = usernameOf(d, m, o, custom[id]) ?? genUser(d)
          m.mustChange = true
          d.invites.push({ id: nid('iv'), memberId: id, token: token(), createdAt: nowISO(), expiresAt: hours(o.activationHours), status: 'created', attempts: 0, by: d.userId })
          made++
        }
        audit(d, 'تجهيز حسابات بالجملة', `${made} لينك تفعيل${skipped ? `، ${skipped} عنده حساب أو لينك شغال` : ''}`, true)
        return { ok: true, msg: `اتجهز ${made} حساب بلينك تفعيل لمرة واحدة${skipped ? ` — ${skipped} اتساب` : ''}`, data: made }
      })
    },
    activateInvite: (tk: string, pw: string): Result => {
      const st = cur(); const i = st.invites.find((x) => x.token === tk)
      if (!i) return { ok: false, msg: 'اللينك ده مش صحيح' }
      if (i.status === 'activated') return { ok: false, msg: 'اللينك ده اتستخدم قبل كده' }
      if (i.status === 'revoked') return { ok: false, msg: 'اللينك ده اتلغى — اطلب لينك جديد من خادمك' }
      if (i.status === 'expired' || i.expiresAt <= nowISO()) return { ok: false, msg: 'اللينك خلص — اطلب لينك جديد من خادمك' }
      if (pw.length < 6) return { ok: false, msg: 'كلمة السر 6 حروف أو أرقام على الأقل' }
      return mut((d) => { const x = d.invites.find((y) => y.id === i.id)!; x.status = 'activated'; x.usedAt = nowISO(); const m = d.members.find((y) => y.id === x.memberId)!; m.password = pw; m.mustChange = false; return { ok: true, msg: `الحساب اتفعّل. ادخل باسم المستخدم ${m.username}`, data: m.username } })
    },
    revokeInvite: (id: string): Result => { const st = cur(); const i = st.invites.find((x) => x.id === id); if (!i || !R.memberInScope(st, st.userId, i.memberId)) return { ok: false, msg: 'مش متاح' }; return mut((d) => { d.invites.find((x) => x.id === id)!.status = 'revoked'; audit(d, 'إلغاء لينك تفعيل', d.members.find((m) => m.id === i.memberId)?.name ?? ''); return { ok: true, msg: 'اللينك اتلغى' } }) },
    /** simulated bulk sending: nothing leaves the device; numbers that can't receive are marked failed */
    sendInvites: (ids: string[], template: string, recipients: Record<string, 'member' | 'guardian'> = {}): Result => {
      const st = cur(); if (!hasPerm(st, 'accounts.bulk.invite')) return { ok: false, msg: 'مش من صلاحياتك' }
      // members: the per-member permission in scope; staff recipients (servant / family admin): General Admin or the admin of their family
      const canFor = (id: string) => { const f = st.staff.find((x) => x.id === id); if (!f) return hasPerm(st, 'accounts.bulk.invite', { memberId: id }); const sc = R.scopeOf(st, st.userId); const fam = f.familyId ?? R.familyOfClass(st, f.classId ?? ''); return sc.general || (st.role === 'admin' && !!fam && sc.families.includes(fam)) }
      const list = st.invites.filter((i) => ids.includes(i.id) && inviteLive(i) && canFor(i.memberId))
      if (!list.length) return { ok: false, msg: 'مفيش دعوات صالحة للإرسال' }
      return mut((d) => {
        let sent = 0, failed = 0; const blocked: string[] = []
        for (const i0 of list) {
          const i = d.invites.find((x) => x.id === i0.id)!
          const r = recipientOf(d, i, recipients[i.id]); if (r.block) { blocked.push(r.block); continue }
          i.attempts++; i.template = template; i.recipient = r.kind; i.lastSentAt = nowISO()
          if (!r.phone || !DF.PHONE.test(r.phone)) { i.status = 'failed'; i.lastError = r.phone ? 'رقم غير صالح' : 'مفيش رقم موبايل'; failed++ } else { i.status = 'sent'; i.lastError = undefined; sent++ }
        }
        if (!sent && !failed) return { ok: false, msg: blocked[0] ?? 'مفيش دعوات صالحة للإرسال', data: { blocked } }
        audit(d, 'إرسال دعوات (محاكاة)', `${sent} اتبعت، ${failed} فشل${blocked.length ? `، ${blocked.length} اتمنع` : ''}`)
        return { ok: true, msg: `محاكاة: ${sent} اتبعت و${failed} فشل${blocked.length ? ` و${blocked.length} اتمنع (${blocked[0]})` : ''} — مفيش رسائل حقيقية بتتبعت`, data: { sent, failed, blocked } }
      })
    },
    /** manual WhatsApp sharing initiated by TOKEN (wa.me) — same consent rule as automated sending (D64) */
    markShared: (id: string, want?: 'member' | 'guardian'): Result => mut((d) => { const i = d.invites.find((x) => x.id === id); if (!i || !inviteLive(i)) return { ok: false, msg: 'اللينك مش صالح' }; const r = recipientOf(d, i, want); if (r.block) return { ok: false, msg: r.block }; i.recipient = r.kind; i.lastSentAt = nowISO(); audit(d, 'مشاركة واتساب يدوي', `${i.memberId} — ${r.kind}`); i.status = 'sent'; i.attempts++; i.lastError = undefined; return { ok: true, msg: 'اتعلّم إنه اتبعت يدوي' } }),
    saveTemplate: (t: { id: string; label: string; text: string }): Result => {
      const st = cur(); if (!hasPerm(st, 'accounts.bulk.invite') || st.role !== 'admin') return { ok: false, msg: 'القوالب بيعدّلها أمين الأسرة أو أمين عام الخدمة' }
      // §96: the General Admin manages the approved templates (settings: «قوالب الرسائل»)
      if (OS.opsOf(st.config).templatesGeneralOnly && !R.scopeOf(st, st.userId).general) return { ok: false, msg: 'القوالب المعتمدة بيديرها أمين عام الخدمة' }
      if (!t.text.includes('{link}')) return { ok: false, msg: 'القالب لازم يحتوي {link}' }
      return mut((d) => { const list = d.config.inviteTemplates ?? [...DEFAULT_TEMPLATES]; const i = list.findIndex((x) => x.id === t.id); if (i >= 0) list[i] = t; else list.push({ ...t, id: nid('tp') }); d.config.inviteTemplates = list; audit(d, 'قالب دعوة', t.label); return { ok: true, msg: 'القالب اتحفظ' } })
    },
    /* ----- exports ----- */
    logExport: (ds: Dataset, count: number, sensitive: boolean, format: string): Result => {
      const st = cur(); if (!hasPerm(st, 'export.data')) return { ok: false, msg: 'مش من صلاحياتك' }
      if (sensitive && !hasPerm(st, 'export.sensitive')) return { ok: false, msg: 'تصدير الموبايلات والعناوين محتاج صلاحية «تصدير بيانات حساسة»' }
      // D61 (approved): technical JSON is for migration administrators — data import permission AND export permission
      if (format.includes('json') && !hasPerm(st, 'data.import')) return { ok: false, msg: 'JSON للنقل التقني بس — محتاج صلاحية نقل البيانات مع صلاحية التصدير' }
      return mut((d) => { audit(d, 'تصدير بيانات', `${DATASETS[ds].label} — ${count} سطر — ${format}${sensitive ? ' — فيه بيانات حساسة' : ''}`, sensitive); return { ok: true, msg: 'اتسجل في سجل التدقيق' } })
    },
    /* ----- notifications & devices ----- */
    registerDevice: (name: string, platform: 'android' | 'ios' | 'web', other = false): Result => mut((d) => { if (other) { if (d.devices.filter((x) => x.userId === d.userId && !x.loggedOut).length >= OS.opsOf(d.config).maxDevices) return { ok: false, msg: `وصلت لأقصى عدد أجهزة (${OS.opsOf(d.config).maxDevices}) — اعمل خروج من جهاز الأول` }; d.devices.push({ id: nid('dv'), userId: d.userId, name, platform, permission: 'granted', registeredAt: nowISO(), lastSeen: nowISO() }); return { ok: true, msg: 'محاكاة: جهاز تاني دخل بنفس الحساب' } } const ex = d.devices.find((x) => x.userId === d.userId && x.current); if (ex) { ex.lastSeen = nowISO(); ex.loggedOut = false; return { ok: true, msg: 'الجهاز ده متسجل' } } if (d.devices.filter((x) => x.userId === d.userId && !x.loggedOut).length >= OS.opsOf(d.config).maxDevices) return { ok: false, msg: `وصلت لأقصى عدد أجهزة (${OS.opsOf(d.config).maxDevices}) — اعمل خروج من جهاز الأول` }; d.devices.push({ id: nid('dv'), userId: d.userId, name, platform, permission: 'default', registeredAt: nowISO(), lastSeen: nowISO(), current: true }); return { ok: true, msg: 'الجهاز اتسجل للإشعارات' } }),
    setPermission: (deviceId: string, perm: 'granted' | 'denied'): Result => mut((d) => { const x = d.devices.find((y) => y.id === deviceId && y.userId === d.userId); if (!x) return { ok: false, msg: 'الجهاز مش موجود' }; x.permission = perm; return { ok: true, msg: perm === 'granted' ? 'الإشعارات اتفعّلت على الجهاز ده' : 'الإشعارات مقفولة — تقدر تفتحها من إعدادات الجهاز' } }),
    logoutDevice: (deviceId: string): Result => mut((d) => { const x = d.devices.find((y) => y.id === deviceId && y.userId === d.userId); if (!x) return { ok: false, msg: 'الجهاز مش موجود' }; x.loggedOut = true; audit(d, 'خروج جهاز', x.name); return { ok: true, msg: `اتعمل خروج من «${x.name}» — مش هيوصله إشعارات` } }),
    setNotifPrefs: (p: Partial<NotifPrefs>): Result => mut((d) => { d.notifPrefs = { ...(d.notifPrefs ?? {}), [d.userId]: { ...prefsOf(d, d.userId), ...p, cats: { ...prefsOf(d, d.userId).cats, ...(p.cats ?? {}) } } }; return { ok: true, msg: 'اتحفظت' } }),
    /** simulated delivery; returns how it would show (foreground banner vs lock-screen card) */
    testNotify: (cat: NotifCat, mode: 'foreground' | 'background', route: string): Result => {
      const st = cur(); const p = prefsOf(st, st.userId); const dev = st.devices.find((x) => x.userId === st.userId && x.current && !x.loggedOut)
      if (!catOn(p, cat)) return { ok: false, msg: 'القسم ده مقفول في تفضيلاتك' }
      if (mode === 'background' && dev?.permission !== 'granted') return { ok: false, msg: 'الإشعارات مش مسموحة على الجهاز ده — هتلاقيه في مركز الإشعارات بس' }
      const sens = CATS.find((c) => c.id === cat)?.sensitive || p.preview === 'hidden'
      return mut((d) => {
        notify(d, d.userId, { title: 'إشعار تجريبي — ' + CATS.find((c) => c.id === cat)!.label, body: 'تفاصيل الإشعار جوه التطبيق.', kind: 'system', route })
        return { ok: true, msg: mode === 'foreground' ? 'وصل جوه التطبيق' : 'وصل على شاشة القفل', data: { lock: sens ? 'توكن — عندك إشعار جديد' : 'إشعار تجريبي — ' + CATS.find((c) => c.id === cat)!.label, sound: p.sound } }
      })
    },
    /** deep links re-check permission at open time */
    openDeepLink: (route: string): Result => { const st = cur(); const id = route.split('--')[0]; return canOpen(st.role, id) ? { ok: true, msg: '', data: route } : { ok: false, msg: 'الصفحة دي مش متاحة لحسابك دلوقتي' } },
    /* ----- app updates ----- */
    checkUpdate: (simulateFail = false, offline = false): Result => mut((d) => {
      const c = d.client; const rel = d.releases.filter((r) => r.status === 'released' || r.status === 'rolling').sort((a, b) => cmpVer(b.version, a.version) || b.at.localeCompare(a.at))
      if (offline) { c.update = { state: 'offline', progress: 0, skipped: c.update.skipped }; return { ok: true, msg: 'مفيش إنترنت — هنتحقق لما النت يرجع', data: { offline: true } } }
      if (simulateFail) { c.update = { state: 'failed', progress: 0, error: 'مفيش اتصال بسيرفر التحديثات' }; return { ok: true, msg: 'التحقق فشل — جرّب تاني', data: { failed: true } } }
      const store = rel.find((r) => r.kind === 'store' && cmpVer(r.version, c.version) > 0)
      const min = rel.find((r) => r.minVersion && cmpVer(c.version, r.minVersion) < 0)
      if (min || (store && store.mandatory)) { const r = (min ?? store)!; c.update = { state: 'store_required', progress: 0, releaseId: r.id, urgent: r.urgency === 'security' }; return { ok: true, msg: r.urgency === 'security' ? 'تحديث أمني مطلوب من المتجر' : 'لازم تحديث من المتجر' } }
      const patch = rel.find((r) => r.kind === 'patch' && r.version === c.version && +(r.id.split('-p')[1] ?? 0) > c.patch)
      if (patch) { c.update = { state: 'available', progress: 0, releaseId: patch.id }; return { ok: true, msg: 'فيه تحديث سريع متاح' } }
      if (store && c.update.skipped !== store.id) { c.update = { state: 'available', progress: 0, releaseId: store.id }; return { ok: true, msg: 'فيه نسخة جديدة في المتجر (اختيارية)' } }
      c.update = { state: 'none', progress: 0, skipped: c.update.skipped }; return { ok: true, msg: store ? 'إنت أجّلت النسخة الاختيارية دي' : 'إنت على آخر نسخة' }
    }),
    downloadUpdate: (progress: number, fail = false): Result => mut((d) => { const u = d.client.update; if (fail) { u.state = 'failed'; u.error = 'التحميل اتقطع'; return { ok: true, msg: 'التحميل فشل', data: { failed: true } } } u.state = progress >= 100 ? 'ready' : 'downloading'; u.progress = Math.min(100, progress); return { ok: true, msg: progress >= 100 ? 'التحديث جاهز' : '' } }),
    applyUpdate: (): Result => {
      const st = cur(); const why = busyReason(st)
      if (why) return mut((d) => { d.client.update.state = 'deferred'; d.client.update.deferredWhy = why; return { ok: true, msg: `${why} — هنطبّق التحديث بعد ما تخلص`, data: { deferred: why } } })
      return mut((d) => { const r = d.releases.find((x) => x.id === d.client.update.releaseId); if (r?.kind === 'patch') d.client.patch = +(r.id.split('-p')[1] ?? 0); d.client.update = { state: 'none', progress: 0, completed: r ? `${r.version}${r.kind === 'patch' ? ' + تحديث سريع ' + d.client.patch : ''}` : 'آخر تحديث' }; audit(d, 'تطبيق تحديث', r ? `${r.version}${r.kind === 'patch' ? ' تحديث سريع' : ''}` : ''); return { ok: true, msg: 'التطبيق اتحدّث — اتعمل إعادة تشغيل' } })
    },
    saveRelease: (r: Partial<Release> & { version: string; kind: Release['kind']; notes: string }): Result => {
      const st = cur(); if (!hasPerm(st, 'releases.manage')) return { ok: false, msg: 'إدارة الإصدارات صلاحية تقنية منفصلة' }
      if (!/^\d+\.\d+\.\d+$/.test(r.version)) return { ok: false, msg: 'رقم النسخة لازم يكون زي 1.2.3' }
      if (r.notes.trim().length < 3) return { ok: false, msg: 'اكتب ملاحظات الإصدار' }
      if (r.build !== undefined && (!Number.isInteger(r.build) || r.build < 1)) return { ok: false, msg: 'رقم البناء لازم يكون رقم صحيح' }
      if (r.minVersion && !/^\d+\.\d+\.\d+$/.test(r.minVersion)) return { ok: false, msg: 'أقل نسخة لازم تكون زي 1.2.3' }
      return mut((d) => { const patches = d.releases.filter((x) => x.kind === 'patch' && x.version === r.version).length; const x: Release = { id: r.kind === 'patch' ? `rel-${r.version}-p${patches + 1}` : r.kind === 'config' ? `rel-cfg-${r.version}-${d.releases.filter((y) => y.kind === 'config').length + 1}` : `rel-${r.version}`, version: r.version, kind: r.kind, notes: r.notes.trim(), mandatory: !!r.mandatory, minVersion: r.minVersion || undefined, platform: r.platform ?? 'both', build: r.build, env: r.env ?? 'staging', urgency: r.urgency ?? (r.kind === 'patch' ? 'ui' : 'feature'), status: 'draft', rollout: 0, at: nowISO(), by: d.userId }; d.releases.unshift(x); audit(d, 'إصدار', `${x.version} ${x.kind === 'patch' ? 'تحديث سريع' : 'متجر'}`, true); return { ok: true, msg: 'الإصدار اتعمل كمسودة', data: x.id } })
    },
    setReleaseStatus: (id: string, status: Release['status'], rollout = 100): Result => {
      const st = cur(); if (!hasPerm(st, 'releases.manage')) return { ok: false, msg: 'إدارة الإصدارات صلاحية تقنية منفصلة' }
      return mut((d) => { const x = d.releases.find((y) => y.id === id); if (!x) return { ok: false, msg: 'مش موجود' }; x.status = status; x.rollout = status === 'rolling' ? rollout : status === 'released' ? 100 : 0; audit(d, 'حالة إصدار', `${x.version}: ${status}`, true); return { ok: true, msg: 'اتحدّثت حالة الإصدار' } })
    },
    /** optional (UI/feature) updates can be postponed; security minimum versions cannot */
    /** Product Owner decision centre: records a demo response; it changes no behaviour and is not the final sign-off */
    decidePO: (id: string, choice: 'approve' | 'reject' | 'modify', note: string): Result => {
      const st = cur(); const me = st.staff.find((x) => x.id === st.userId)
      if (!me?.general || me.active === false || me.suspended) return { ok: false, msg: 'الرد على القرارات لأمين عام الخدمة بس في المعاينة' }
      if (!PO.DECISIONS.some((x) => x.id === id)) return { ok: false, msg: 'القرار ده مش موجود' }
      if (!['approve', 'reject', 'modify'].includes(choice)) return { ok: false, msg: 'اختيار مش معروف' }
      if (choice !== 'approve' && note.trim().length < 5) return { ok: false, msg: 'اكتب السبب أو التعديل المطلوب' }
      return mut((d) => { (d.poDecisions ??= {}); (d.poDecisions[id] ??= []).unshift({ choice, note: note.trim(), by: d.userId, at: nowISO() }); audit(d, 'رد تجريبي على قرار منتج', `${id}: ${PO.CHOICE_AR[choice]}${note.trim() ? ' — ' + note.trim() : ''}`); return { ok: true, msg: `اتسجل ${PO.CHOICE_AR[choice]} — ده مش اعتماد نهائي` } })
    },
    skipUpdate: (): Result => { const st = cur(); const u = st.client.update; const r = st.releases.find((x) => x.id === u.releaseId); if (!r || u.state !== 'available' || r.mandatory || r.urgency === 'security') return { ok: false, msg: 'التحديث ده مينفعش يتأجل' }; return mut((d) => { d.client.update = { state: 'none', progress: 0, skipped: r.id }; return { ok: true, msg: 'اتأجل — هيظهر تاني في النسخة الجاية' } }) },
    busyNow: (): Result => { const why = busyReasonOf(cur()); return { ok: true, msg: why, data: why } },
    setBusy: (why: string): Result => mut((d) => { d.prefs.busy = why || undefined; return { ok: true, msg: why ? 'محاكاة: ' + why : 'خلصت' } }),
  }
}
export type OpsActions = ReturnType<typeof opsActions>
;(globalThis as unknown as { __tokenOps: unknown }).__tokenOps = { DATASETS, busyReasonOf, criticalNow, buildExport, toCSV: DF.toCSV, parseLink: M.parseLink, checkRows: DF.checkRows, canOpen, inviteLive, cmpVer }

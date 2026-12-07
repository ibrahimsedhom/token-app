/* D64 (0.14.1, selected policy): recorded recipient opt-in is mandatory for every outbound WhatsApp communication.
   A phone number, an existing account or an earlier invitation never implies consent. A recorded refusal or withdrawal
   cannot be overridden by an administrator. Fictional data only; nothing is sent from the prototype. */
import type { State, Member } from '../types'

export type ConsentCat = 'activation' | 'recovery' | 'trips' | 'competitions' | 'announcements' | 'reminders'
export const CATS: ConsentCat[] = ['activation', 'recovery', 'trips', 'competitions', 'announcements', 'reminders']
export const CAT_AR: Record<ConsentCat, string> = { activation: 'دعوات تفعيل الحساب', recovery: 'استرجاع الحساب', trips: 'الرحلات والحجوزات', competitions: 'المسابقات والأنشطة', announcements: 'إعلانات الكنيسة', reminders: 'التذكيرات العامة' }
export type ConsentState = 'granted' | 'not_recorded' | 'declined' | 'withdrawn'
export const STATE_AR: Record<ConsentState, string> = { granted: 'موافق', not_recorded: 'مش متسجلة', declined: 'رافض', withdrawn: 'سحب الموافقة' }
/** self: the account holder's own number; guardian: the member's guardian number */
export type ConsentScope = 'self' | 'guardian'
export const SCOPE_AR: Record<ConsentScope, string> = { self: 'صاحب الحساب', guardian: 'ولي الأمر' }
export type ConsentSource = 'in_person' | 'paper_form' | 'phone_call' | 'self_app'
export const SOURCE_AR: Record<ConsentSource, string> = { in_person: 'شخصيًا في الكنيسة', paper_form: 'استمارة موقّعة', phone_call: 'مكالمة مسجّلة', self_app: 'من التطبيق بنفسه' }
export interface ConsentEvent { id: string; personId: string; scope: ConsentScope; cats: ConsentCat[]; state: 'granted' | 'declined' | 'withdrawn'; date: string; at: string; source: ConsentSource; by: string; phone?: string; note?: string }

const evs = (st: State) => st.consents ?? []
/** the latest event for (person, scope, category); none → not recorded */
export function consentOf(st: State, personId: string, scope: ConsentScope, cat: ConsentCat): { state: ConsentState; ev?: ConsentEvent } {
  const list = evs(st).filter((e) => e.personId === personId && e.scope === scope && e.cats.includes(cat))
  const ev = list[list.length - 1]
  return ev ? { state: ev.state, ev } : { state: 'not_recorded' }
}
export const history = (st: State, personId: string) => evs(st).filter((e) => e.personId === personId).slice().reverse()
/** a member with a guardian on record is treated as a minor: messages to his own number also need the guardian's consent */
export const needsGuardian = (m?: Member) => !!m && !!(m.guardianName || m.guardianPhone)
export const categoryOfPurpose = (p?: 'activation' | 'reset'): ConsentCat => (p === 'reset' ? 'recovery' : 'activation')

/** may TOKEN initiate a WhatsApp message of this category to this recipient right now? */
export function waAllowed(st: State, personId: string, recipient: 'member' | 'guardian' | 'staff', cat: ConsentCat): { ok: boolean; reason?: string } {
  const why = (who: string, s: ConsentState) => s === 'not_recorded' ? `موافقة ${who} على «${CAT_AR[cat]}» مش متسجلة` : s === 'declined' ? `${who} رافض رسائل «${CAT_AR[cat]}»` : `${who} سحب موافقته على «${CAT_AR[cat]}»`
  if (recipient === 'staff') { const c = consentOf(st, personId, 'self', cat); return c.state === 'granted' ? { ok: true } : { ok: false, reason: why('الخادم', c.state) } }
  const m = st.members.find((x) => x.id === personId)
  if (recipient === 'guardian') { const c = consentOf(st, personId, 'guardian', cat); return c.state === 'granted' ? { ok: true } : { ok: false, reason: why('ولي الأمر', c.state) } }
  const own = consentOf(st, personId, 'self', cat); if (own.state !== 'granted') return { ok: false, reason: why('المخدوم', own.state) }
  if (needsGuardian(m)) { const g = consentOf(st, personId, 'guardian', cat); if (g.state !== 'granted') return { ok: false, reason: why('ولي الأمر', g.state) + ' (مطلوبة لرقم المخدوم كمان)' } }
  return { ok: true }
}
/** a refusal or withdrawal for any of these categories exists in this scope */
export const refusedIn = (st: State, personId: string, scope: ConsentScope, cats: ConsentCat[]) => cats.filter((c) => ['declined', 'withdrawn'].includes(consentOf(st, personId, scope, c).state))

;(globalThis as unknown as { __tokenConsent: unknown }).__tokenConsent = { consentOf, waAllowed, history, needsGuardian, CATS }

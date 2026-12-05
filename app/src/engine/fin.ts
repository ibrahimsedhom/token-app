/* Unified financial correction (§178). Every reward correction — attendance, daily quiz, TOKEN Live, reading plans,
   evaluated activities, streak/monthly bonuses, administrative reversals — goes through reverseExact():
     1. identify the exact original transaction
     2. refuse a second reversal of the same transaction (idempotent)
     3. reverse only what is still available in the wallet (never a negative available balance)
     4. open a reconciliation item for the uncovered part (spent, reserved or withdrawn tokens)
     5. keep the original ledger entry (never deleted) and record actor, reason and time
   The final waiver of an uncovered amount needs the General Admin or explicit financial delegation. */
import type { State, Tx } from '../types'
import * as R from './rules'

let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())
export interface RevResult { reversed: number; open: number; missing: boolean; dup: boolean; reconcileId?: string; reversalTxId?: string }

export function reverseExact(d: State, txId: string | undefined, why: string, actor: string, link: { attendanceId?: string; source?: string } = {}): RevResult {
  const t = txId ? d.ledger.find((x) => x.id === txId) : undefined
  if (!t) return { reversed: 0, open: 0, missing: true, dup: false }
  if (t.reversedBy) return { reversed: 0, open: 0, missing: false, dup: true }
  if (t.amount <= 0) return { reversed: 0, open: 0, missing: false, dup: true }
  const avail = R.wallet(d.ledger, d.withdrawals, t.memberId).available
  const take = Math.min(t.amount, Math.max(0, avail))
  const rcId = nid('rc')
  let revId: string | undefined
  if (take > 0) { const r: Tx = { id: nid('t'), memberId: t.memberId, at: nowISO(), item: 'reversal', amount: -take, kind: 'reversal', by: actor, source: why, ref: t.id }; d.ledger.push(r); t.reversedBy = r.id; revId = r.id } else t.reversedBy = rcId
  if (take < t.amount) d.reconciles.unshift({ id: rcId, memberId: t.memberId, attendanceId: link.attendanceId, txId: t.id, amount: t.amount, applied: take, status: 'open', why: `${link.source ? link.source + ': ' : ''}التوكن اتصرفت أو محجوزة أو اتسحبت — اتعكس ${take} من ${t.amount}`, at: nowISO(), by: actor })
  return { reversed: take, open: t.amount - take, missing: false, dup: false, reconcileId: take < t.amount ? rcId : undefined, reversalTxId: revId }
}
/** wallet invariants used by tests and the audit screen */
export function walletCheck(st: State, memberId: string) {
  const w = R.wallet(st.ledger, st.withdrawals, memberId)
  const doubleRev = st.ledger.filter((t) => t.memberId === memberId && t.kind === 'reversal' && t.ref).map((t) => t.ref).filter((r, i, a) => a.indexOf(r) !== i)
  return { available: w.available, negative: w.available < 0, doubleReversals: doubleRev.length }
}
;(globalThis as unknown as { __tokenFin: unknown }).__tokenFin = { walletCheck, reverseExact }

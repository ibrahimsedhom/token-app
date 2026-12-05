/* Thin adapter kept for the screens: effective permissions now come from the single resolver in engine/authz.ts. */
import type { State, PermOverride } from '../types'
import { effectiveFor, ovKey, type Ctx, type Eff } from './authz'
import type { Perm } from './perm'

export type { Eff }
export const liveOverride = (o: PermOverride, today: string) => !o.until || o.until >= today.slice(0, 10)
export function effective(st: State, staffId: string, _today?: string, overrides?: PermOverride[], ctx?: Ctx): Eff[] { void _today; return effectiveFor(st, staffId, ctx, overrides) }

/** before/after preview of a proposed override in one scope (other scopes are untouched) */
export function previewOverride(st: State, staffId: string, perm: Perm, mode: 'inherit' | 'allow' | 'deny', today: string, until?: string, familyId?: string, classId?: string) {
  const u = st.staff.find((x) => x.id === staffId)!
  const key = ovKey({ perm, familyId, classId })
  const cur = (u.overrides ?? []).filter((o) => ovKey(o) !== key)
  const next = mode === 'inherit' ? cur : [...cur, { perm, mode, until, familyId, classId, by: '', at: today, reason: '' }]
  const ctx = familyId || classId ? { familyId, classId } : undefined
  const before = effectiveFor(st, staffId, ctx).find((e) => e.perm === perm)!
  const after = effectiveFor(st, staffId, ctx, next).find((e) => e.perm === perm)!
  return { before, after, changes: before.on !== after.on }
}
export function generalAdmins(st: State) { return st.staff.filter((s) => s.active && !s.suspended && s.role === 'admin' && s.general) }

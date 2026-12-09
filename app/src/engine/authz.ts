/* Central resource-aware authorization (§167).
   One resolver for navigation, previews, simulators, data filtering and every simulated mutation:
     authorize(state, actorId, permission, { familyId?, classId?, memberId? })
   Order of evaluation (deterministic):
     1. active identity and account status
     2. resource scope: the resource must be inside the actor's organizational scope (or own data for members)
     3. explicit DENY overrides that apply to the resource scope (global, family or class) — DENY wins over every allow,
        except locked role permissions, which define the role and cannot be denied
     4. explicit ALLOW overrides that apply to the resource scope
     5. custom role assignments (scoped to their assignment)
     6. responsibilities (structure-derived ones only inside the classes/families they come from)
     7. role template
   A scoped override never applies church-wide. Without a resource context the question is
   "may the actor do this anywhere?" (used for navigation): true if some source grants it and no global DENY blocks it.
   Front-end checks are a prototype; production repeats the same contract on the server (docs/ACCOUNT_SECURITY.md). */
import type { State, PermOverride, Role } from '../types'
import { LOCKED, respPerms, RESP_LABEL, ROLE_LABEL, PERM_LABEL, isProtected, type Perm } from './perm'
import * as R from './rules'
import { classesAdministered, coordinatedFamilies } from './org'

export interface Ctx { familyId?: string; classId?: string; memberId?: string }
/** 0.15 read permissions on pastoral, personal and financial data that a Super Admin never has by role */
export const SENSITIVE_READ: string[] = ['members.address', 'members.all', 'follow.review', 'follow.escalated', 'care.all', 'reports.view', 'members.exceptions.view', 'attendance.view', 'export.sensitive', 'budget.manage']
export type SrcKind = 'role' | 'locked' | 'resp' | 'custom' | 'allow' | 'deny' | 'own' | 'scope' | 'inactive'
export interface Src { kind: SrcKind; label: string; until?: string; familyId?: string; classId?: string }
export interface Decision { allowed: boolean; reason: string; by: Src | null; sources: Src[]; ctx: Ctx }

const today = () => R.localISO(new Date()).slice(0, 10)
export const liveOv = (o: { until?: string }, d = today()) => !o.until || o.until >= d
export const ovKey = (o: { perm: string; familyId?: string; classId?: string }) => `${o.perm}|${o.familyId ?? ''}|${o.classId ?? ''}`
const famName = (st: State, f?: string) => st.org.families.find((x) => x.id === f)?.name ?? f ?? ''
const clsName = (st: State, c?: string) => st.classes.find((x) => x.id === c)?.name ?? c ?? ''
export const scopeLabel = (st: State, o: { familyId?: string; classId?: string }) => o.classId ? 'فصل ' + clsName(st, o.classId) : o.familyId ? famName(st, o.familyId) : 'كل النطاق'

/** Authoritative resource scope (§201). The member's class and the class's family are always taken from the
 *  application state, never trusted from the caller. Fail closed: a context that was passed but names no resource,
 *  an unknown member/class/family, or identifiers that contradict each other → error (the request is refused).
 *  `undefined` (no context at all) is the only way to ask the navigation question "allowed anywhere?". */
export function checkCtx(st: State, ctx?: Ctx): { ctx: Ctx; error?: string } {
  if (ctx === undefined) return { ctx: {} }
  if (!ctx.memberId && !ctx.classId && !ctx.familyId) return { ctx: {}, error: 'المورد مش محدد' }
  const out: Ctx = {}
  if (ctx.memberId) {
    const m = st.members.find((x) => x.id === ctx.memberId)
    if (!m) return { ctx: {}, error: 'المخدوم مش موجود' }
    if (ctx.classId && ctx.classId !== m.classId) return { ctx: {}, error: 'بيانات متعارضة: المخدوم مش في الفصل ده' }
    out.memberId = m.id; out.classId = m.classId
  }
  const cid = out.classId ?? ctx.classId
  if (cid) {
    const c = st.classes.find((x) => x.id === cid)
    if (!c) return { ctx: {}, error: 'الفصل مش موجود' }
    if (ctx.familyId && c.familyId && ctx.familyId !== c.familyId) return { ctx: {}, error: 'بيانات متعارضة: الفصل مش في الأسرة دي' }
    out.classId = c.id; out.familyId = c.familyId ?? ctx.familyId
  } else if (ctx.familyId) {
    if (!st.org.families.some((f) => f.id === ctx.familyId)) return { ctx: {}, error: 'الأسرة مش موجودة' }
    out.familyId = ctx.familyId
  }
  return { ctx: out }
}
/** kept for callers that only need the derived ids (previews); invalid contexts resolve to an empty object */
export function resolveCtx(st: State, ctx?: Ctx): Ctx { return checkCtx(st, ctx).ctx }
const hasCtx = (c: Ctx) => !!(c.familyId || c.classId || c.memberId)
/** does a scoped record (override / role assignment) apply to the resource? */
function applies(rec: { familyId?: string; classId?: string }, c: Ctx, anywhere: boolean) {
  if (!rec.familyId && !rec.classId) return true
  if (anywhere) return true // for "anywhere" questions a scoped ALLOW counts; a scoped DENY is handled separately
  if (rec.classId) return rec.classId === c.classId
  return rec.familyId === c.familyId
}
function inScope(st: State, actorId: string, c: Ctx) {
  const sc = R.scopeOf(st, actorId)
  if (sc.all) return true
  if (c.classId) return sc.classes.includes(c.classId)
  if (c.familyId) return sc.families.includes(c.familyId)
  return true
}

export function rolePerms(st: State, role: Role): string[] { return (st.perms?.[role] as string[] | undefined) ?? [] }
export function customRolePerms(st: State, roleId: string): string[] { const r = st.config.customRoles?.find((x) => x.id === roleId && x.active); return r ? r.perms : [] }

export function authorize(st: State, actorId: string, perm: Perm | string, ctx0?: Ctx): Decision {
  const chk = checkCtx(st, ctx0); const ctx = chk.ctx; const anywhere = ctx0 === undefined
  const p = perm as Perm; const sources: Src[] = []
  const deny = (reason: string, by: Src | null = null): Decision => ({ allowed: false, reason, by, sources, ctx })
  if (chk.error) return deny(chk.error, { kind: 'scope', label: chk.error })
  const allow = (by: Src): Decision => ({ allowed: true, reason: by.label, by, sources, ctx })
  // members: own data only, role template only
  // ids are unique per kind; the signed-in member is a member, every other actor asked about here is staff
  const m = st.role === 'member' && st.userId === actorId ? st.members.find((x) => x.id === actorId) : !st.staff.some((x) => x.id === actorId) ? st.members.find((x) => x.id === actorId) : undefined
  if (m) {
    if (!m.active || m.suspended) return deny('الحساب موقوف', { kind: 'inactive', label: 'الحساب موقوف' })
    if (ctx.memberId && ctx.memberId !== actorId) return deny('بيانات مخدوم تاني', { kind: 'scope', label: 'بيانات مخدوم تاني' })
    if (rolePerms(st, 'member').includes(p)) { const s = { kind: 'role' as const, label: 'الدور: ' + ROLE_LABEL.member }; sources.push(s); return allow(s) }
    return deny('مش ضمن صلاحيات المخدوم')
  }
  const u = st.staff.find((x) => x.id === actorId)
  if (!u) return deny('الحساب مش موجود')
  if (!u.active || u.suspended) return deny('الحساب موقوف', { kind: 'inactive', label: 'الحساب موقوف' })
  // 0.15 (D67): a Super Admin reads sensitive data only during a temporary grant by another Super Admin (audited)
  if (u.role === 'super' && SENSITIVE_READ.includes(p)) { if (u.sensitive && u.sensitive.until >= today()) { const s = { kind: 'allow' as const, label: 'وصول مؤقت لبيانات حساسة بموافقة ' + (st.staff.find((x) => x.id === u.sensitive!.by)?.name ?? ''), until: u.sensitive.until }; sources.push(s); return allow(s) } return deny('بيانات حساسة — محتاجة وصول مؤقت بموافقة مدير نظام تاني', { kind: 'scope', label: 'بيانات حساسة' }) }
  if (!anywhere && !inScope(st, actorId, ctx)) return deny(`برا نطاق الحساب (${scopeLabel(st, ctx)})`, { kind: 'scope', label: 'برا النطاق' })
  const d = today()
  const roleP = rolePerms(st, u.role)
  const locked = (LOCKED[u.role] as string[]).includes(p) && roleP.includes(p)
  if (roleP.includes(p)) sources.push({ kind: locked ? 'locked' : 'role', label: 'الدور: ' + ROLE_LABEL[u.role] })
  // responsibilities: explicit ones apply in the whole scope; structure-derived ones only where they come from
  for (const r of u.resp ?? []) if (respPerms(r).includes(p)) sources.push({ kind: 'resp', label: 'مسؤولية: ' + (RESP_LABEL[r] ?? st.config.customResp?.find((c) => c.id === r)?.label ?? r) })
  const adm = classesAdministered(st, actorId)
  if (adm.length && respPerms('class_admin').includes(p) && (anywhere || (ctx.classId ? adm.includes(ctx.classId) : adm.some((c) => R.familyOfClass(st, c) === ctx.familyId)))) sources.push({ kind: 'resp', label: 'مسؤولية: ' + RESP_LABEL.class_admin })
  const coo = coordinatedFamilies(st, actorId)
  if (coo.length && respPerms('coordinator').includes(p) && (anywhere || coo.includes(ctx.familyId ?? ''))) sources.push({ kind: 'resp', label: 'مسؤولية: ' + RESP_LABEL.coordinator })
  for (const a of u.roleAssignments ?? []) if (liveOv(a, d) && applies(a, ctx, anywhere) && customRolePerms(st, a.roleId).includes(p)) sources.push({ kind: 'custom', label: 'دور مخصص: ' + (st.config.customRoles?.find((x) => x.id === a.roleId)?.label ?? a.roleId) + (a.familyId || a.classId ? ' — ' + scopeLabel(st, a) : ''), familyId: a.familyId, classId: a.classId, until: a.until })
  const ov = (u.overrides ?? []).filter((o) => o.perm === p && liveOv(o, d))
  for (const o of ov) if (applies(o, ctx, anywhere) || (anywhere && o.mode === 'deny')) sources.push({ kind: o.mode, label: (o.mode === 'allow' ? 'سماح فردي' : 'منع فردي') + (o.familyId || o.classId ? ' — ' + scopeLabel(st, o) : ''), until: o.until, familyId: o.familyId, classId: o.classId })
  // DENY: a global deny blocks everywhere; a scoped deny blocks that scope only
  const denies = ov.filter((o) => o.mode === 'deny' && (anywhere ? !o.familyId && !o.classId : applies(o, ctx, false)))
  if (denies.length && !locked) return deny('منع فردي' + (denies[0].familyId || denies[0].classId ? ' في ' + scopeLabel(st, denies[0]) : ''), sources.find((s) => s.kind === 'deny')!)
  const a1 = sources.find((s) => s.kind === 'allow'); if (a1) return allow(a1)
  const b = sources.find((s) => s.kind === 'locked' || s.kind === 'custom' || s.kind === 'resp' || s.kind === 'role')
  if (b && anywhere) {
    // for navigation: a role grant still counts if at least one scope isn't denied by a scoped deny
    const scoped = ov.filter((o) => o.mode === 'deny' && (o.familyId || o.classId))
    if (scoped.length && b.kind !== 'locked') { const sc = R.scopeOf(st, actorId); const free = sc.all || sc.families.some((f) => !scoped.some((o) => o.familyId === f && !o.classId)); if (!free) return deny('ممنوع في كل أسر النطاق', sources.find((s) => s.kind === 'deny') ?? null) }
  }
  return b ? allow(b) : deny('مش ضمن الدور ولا المسؤوليات')
}
export const may = (st: State, actorId: string, perm: Perm | string, ctx?: Ctx) => authorize(st, actorId, perm, ctx).allowed
/** a resource that spans several families (a live competition for two families): allowed only if allowed in each */
export function mayAll(st: State, actorId: string, perm: Perm | string, families: string[], classes: string[] = []) {
  if (!families.length && !classes.length) return may(st, actorId, perm) && R.scopeOf(st, actorId).all
  return families.every((f) => may(st, actorId, perm, { familyId: f })) && classes.every((c) => may(st, actorId, perm, { classId: c }))
}

/* ---------- effective permissions & explanations ---------- */
export interface Eff { perm: Perm; label: string; on: boolean; d: Decision; protected: boolean; overrides: PermOverride[] }
export function effectiveFor(st: State, staffId: string, ctx?: Ctx, overrides?: PermOverride[]): Eff[] {
  const s2 = overrides ? { ...st, staff: st.staff.map((x) => (x.id === staffId ? { ...x, overrides } : x)) } : st
  const u = s2.staff.find((x) => x.id === staffId); if (!u) return []
  const c = resolveCtx(s2, ctx)
  return (Object.keys(PERM_LABEL) as Perm[]).map((p) => {
    const d = authorize(s2, staffId, p, ctx)
    const ovs = (u.overrides ?? []).filter((o) => o.perm === p && (!hasCtx(c) || applies(o, c, false)))
    return { perm: p, label: PERM_LABEL[p], on: d.allowed, d, protected: isProtected(p), overrides: ovs }
  })
}
export function explain(st: State, d: Decision) { return (d.allowed ? 'مسموح: ' : 'ممنوع: ') + d.reason + (d.ctx.familyId || d.ctx.classId ? ` (${scopeLabel(st, d.ctx)})` : '') }
export const PROTECTED_INVARIANTS = [
  'المنع الفردي أقوى من أي سماح، ماعدا صلاحية أساسية مقفولة للدور.',
  'السماح أو المنع المربوط بأسرة أو فصل ما بيتطبقش على باقي الكنيسة.',
  'الصلاحيات المالية وصلاحيات الصلاحيات والقواعد والهيكل والإصدارات والتصدير الحساس بيمنحها أمين عام الخدمة بس.',
  'محدش يعدّل صلاحياته بنفسه، ومحدش يدّي صلاحية مش عنده في نفس النطاق.',
  'أمين عام الخدمة الأخير بيفضل معاه إدارة الصلاحيات والحسابات.',
  'استرجاع حساب أعلى في الصلاحيات (أمين عام أو حساب مالي) محتاج صلاحية الاسترجاع المحمية.',
]
;(globalThis as unknown as { __tokenAuthz: unknown }).__tokenAuthz = { authorize, may, mayAll, effectiveFor, resolveCtx, ovKey }

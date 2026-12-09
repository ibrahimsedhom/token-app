/* Phase B (0.11): custom roles, role assignments, bulk and copied permissions — every change goes through the same guards as single overrides */
import type { State, Notice, Tx, CustomRole, RoleAssignment, PermOverride } from './types'
import * as R from './engine/rules'
import { isProtected, PERM_LABEL, type Perm } from './engine/perm'
import { authorize, may, ovKey, scopeLabel, customRolePerms, rolePerms, checkCtx } from './engine/authz'
import { overrideBlock } from './store-pa'
import * as O from './engine/org'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface H {
  cur: () => State; mut: (fn: (d: State) => Result) => Result; today: () => string
  addTx: (d: State, t: Omit<Tx, 'id'>) => Tx
  notify: (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => void
  audit: (d: State, action: string, detail: string, flag?: boolean) => void
}
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())
const sname = (d: State, id: string) => d.staff.find((m) => m.id === id)?.name ?? id
export interface Scope { familyId?: string; classId?: string }

/** role template perms: built-in role ids ('servant' …) or custom role ids */
export function permsOfRole(st: State, id: string): string[] { return ['member', 'servant', 'score', 'admin'].includes(id) ? rolePerms(st, id as 'servant') : customRolePerms(st, id) || st.config.customRoles?.find((r) => r.id === id)?.perms || [] }
export function compareRoles(st: State, a: string, b: string) {
  const A = new Set(permsOfRole(st, a)); const B = new Set(permsOfRole(st, b))
  return { onlyA: [...A].filter((p) => !B.has(p)), onlyB: [...B].filter((p) => !A.has(p)), both: [...A].filter((p) => B.has(p)) }
}
/** why the actor may not assign this role to this account in this scope */
export function assignBlock(st: State, actorId: string, targetId: string, roleId: string, sc: Scope): string | null {
  const role = st.config.customRoles?.find((r) => r.id === roleId)
  if (!role || !role.active) return 'الدور مش مفعّل'
  if (!may(st, actorId, 'perms.manage')) return 'تعيين الأدوار لأمين الأسرة أو أمين عام الخدمة'
  if (actorId === targetId) return 'مينفعش تدّي نفسك دور'
  const t = st.staff.find((x) => x.id === targetId); if (!t) return 'الحساب مش موجود'
  // scope identifiers are validated for every actor, General Admin included (§201): unknown or contradictory ids are refused
  if (sc.classId || sc.familyId) { const ck = checkCtx(st, sc); if (ck.error) return ck.error }
  const asc = R.scopeOf(st, actorId)
  if (asc.general && !R.generalOver(st, actorId, targetId)) return `${t.name}: تبع كنيسة تانية`
  if (!asc.general) {
    if (!R.staffInScope(st, actorId, targetId) || t.role === 'admin') return `${t.name}: برا نطاقك`
    if (!sc.familyId && !sc.classId) return 'اختار أسرة أو فصل للدور'
    if (role.perms.some(isProtected)) return 'الدور فيه صلاحيات محمية — بيعيّنه أمين عام الخدمة بس'
    const missing = role.perms.filter((p) => !may(st, actorId, p, sc))
    if (missing.length) return `مينفعش تدّي صلاحيات مش عندك: ${missing.slice(0, 2).map((p) => PERM_LABEL[p as Perm] ?? p).join('، ')}`
  }
  return null
}
/** what a bulk change would do, shown before saving */
export function impactOf(st: State, targets: string[], perms: string[], mode: 'allow' | 'deny' | 'inherit' | 'role', sc: Scope) {
  const ctx = sc.familyId || sc.classId ? sc : undefined
  const rows = targets.map((id) => {
    const u = st.staff.find((x) => x.id === id)!
    const changes = perms.map((p) => {
      const before = authorize(st, id, p, ctx).allowed
      const after = mode === 'allow' || mode === 'role' ? true : mode === 'deny' ? (authorize(st, id, p, ctx).by?.kind === 'locked') : (() => { const ov = (u.overrides ?? []).filter((o) => !(o.perm === p && ovKey(o) === ovKey({ perm: p, ...sc }))); return authorize({ ...st, staff: st.staff.map((x) => (x.id === id ? { ...x, overrides: ov } : x)) }, id, p, ctx).allowed })()
      const blocked = mode === 'role' || mode === 'allow' ? (u.overrides ?? []).some((o) => o.perm === p && o.mode === 'deny' && (!o.familyId || o.familyId === sc.familyId)) : false
      return { p, before, after: blocked ? before : after, blocked }
    })
    const pending = [
      ...st.corrections.filter((c) => c.status === 'pending' && O.corrApprovers(st, st.members.find((m) => m.id === c.memberId)?.classId ?? '').ids.includes(id)).map(() => 'طلب تصحيح حضور مستني قراره'),
      ...st.regRequests.filter((r) => r.status === 'pending' && O.regApprovers(st, r.data.classId).ids.includes(id)).map(() => 'طلب تسجيل مستني قراره'),
    ]
    return { id, name: u.name, granted: changes.filter((c) => !c.before && c.after).map((c) => c.p), removed: changes.filter((c) => c.before && !c.after).map((c) => c.p), conflicts: changes.filter((c) => c.blocked).map((c) => c.p), pending }
  })
  return { rows, protectedPerms: perms.filter(isProtected), where: scopeLabel(st, sc) }
}

export function roleActions({ cur, mut, notify, audit }: H) {
  const canRoles = (st: State) => may(st, st.userId, 'perms.manage')
  const save = (r: Partial<CustomRole> & { label: string; perms: string[] }, note: string): Result => {
      const st = cur(); if (!canRoles(st)) return { ok: false, msg: 'الأدوار المخصصة لأمين الأسرة أو أمين عام الخدمة' }
      const general = R.scopeOf(st, st.userId).general
      if (r.label.trim().length < 3) return { ok: false, msg: 'اكتب اسم الدور' }
      if (!r.perms.length) return { ok: false, msg: 'اختار صلاحية واحدة على الأقل' }
      if (!general && r.perms.some(isProtected)) return { ok: false, msg: 'الصلاحيات المحمية في الأدوار بيحددها أمين عام الخدمة بس' }
      if (!general && r.perms.some((p) => !may(st, st.userId, p))) return { ok: false, msg: 'مينفعش تعمل دور فيه صلاحيات مش عندك' }
      if (st.config.customRoles?.some((x) => x.label.trim() === r.label.trim() && x.id !== r.id)) return { ok: false, msg: 'فيه دور بنفس الاسم' }
      const old = r.id ? st.config.customRoles?.find((x) => x.id === r.id) : undefined
      if (old && !general && old.by !== st.userId) return { ok: false, msg: 'الدور ده عمله حد تاني — عدّله أمين عام الخدمة' }
      return mut((d) => {
        d.config.customRoles = d.config.customRoles ?? []
        const x: CustomRole = { id: old?.id ?? nid('cr'), label: r.label.trim(), desc: r.desc?.trim(), perms: [...new Set(r.perms)], base: r.base, active: r.active ?? old?.active ?? true, by: old?.by ?? d.userId, at: nowISO(), version: (old?.version ?? 0) + 1, history: [{ at: nowISO(), by: d.userId, what: (old ? 'تعديل: ' : 'إنشاء: ') + (note.trim() || '—') }, ...(old?.history ?? [])] }
        if (old) Object.assign(d.config.customRoles.find((y) => y.id === old.id)!, x); else d.config.customRoles.push(x)
        audit(d, 'دور مخصص', `${x.label} — إصدار ${x.version} — ${x.perms.length} صلاحية${note ? ' — ' + note : ''}`, x.perms.some(isProtected))
        return { ok: true, msg: old ? 'الدور اتعدّل — التعديل بيتطبق على كل اللي معاهم الدور' : 'الدور اتعمل', data: x.id }
      })
  }
  return {
    saveCustomRole: save,
    duplicateRole: (fromId: string, label: string): Result => {
      const st = cur(); const perms = permsOfRole(st, fromId)
      const general = R.scopeOf(st, st.userId).general
      const usable = general ? perms : perms.filter((p) => !isProtected(p) && may(st, st.userId, p))
      return save({ label, perms: usable, base: ['servant', 'score', 'admin'].includes(fromId) ? fromId as 'servant' : undefined }, 'نسخة من ' + (st.config.customRoles?.find((r) => r.id === fromId)?.label ?? fromId) + (usable.length < perms.length ? ` (اتشال ${perms.length - usable.length} صلاحية مش من حقك)` : ''))
    },
    setRoleActive: (id: string, active: boolean): Result => {
      const st = cur(); const r = st.config.customRoles?.find((x) => x.id === id); if (!r) return { ok: false, msg: 'مش موجود' }
      if (!R.scopeOf(st, st.userId).general && r.by !== st.userId) return { ok: false, msg: 'مش من صلاحياتك' }
      return mut((d) => { const x = d.config.customRoles!.find((y) => y.id === id)!; x.active = active; x.history.unshift({ at: nowISO(), by: d.userId, what: active ? 'تفعيل' : 'إيقاف' }); audit(d, 'دور مخصص', `${active ? 'تفعيل' : 'إيقاف'} ${x.label}`); return { ok: true, msg: active ? 'الدور اتفعّل' : 'الدور اتوقف — الصلاحيات اللي جاية منه وقفت' } })
    },
    assignRole: (targets: string[], roleId: string, sc: Scope, until: string | undefined, reason: string): Result => {
      const st = cur(); if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      const blocks = targets.map((t) => assignBlock(st, st.userId, t, roleId, sc)).filter(Boolean)
      if (blocks.length) return { ok: false, msg: blocks[0]! }
      if (until && until < nowISO().slice(0, 10)) return { ok: false, msg: 'تاريخ الانتهاء فات' }
      return mut((d) => {
        const role = d.config.customRoles!.find((r) => r.id === roleId)!
        for (const t of targets) {
          const u = d.staff.find((x) => x.id === t)!
          u.roleAssignments = (u.roleAssignments ?? []).filter((a) => !(a.roleId === roleId && (a.familyId ?? '') === (sc.familyId ?? '') && (a.classId ?? '') === (sc.classId ?? '')))
          u.roleAssignments.push({ roleId, familyId: sc.familyId, classId: sc.classId, until, by: d.userId, at: nowISO() } as RoleAssignment)
          notify(d, t, { title: 'اتعيّن لك دور جديد', body: `${role.label} — ${scopeLabel(d, sc)}${until ? ' لحد ' + until : ''}`, kind: 'system', route: 'x-profile' })
        }
        audit(d, 'تعيين دور', `${role.label} (${scopeLabel(d, sc)}) لـ ${targets.map((t) => sname(d, t)).join('، ')}${until ? ' لحد ' + until : ''} — ${reason.trim()}`, role.perms.some(isProtected))
        return { ok: true, msg: `الدور اتعيّن لـ ${targets.length} حساب` }
      })
    },
    unassignRole: (staffId: string, roleId: string, sc: Scope, reason: string): Result => {
      const st = cur(); const b = st.staff.find((x) => x.id === staffId)
      if (!b || !may(st, st.userId, 'perms.manage') || staffId === st.userId || (!R.scopeOf(st, st.userId).general && !R.staffInScope(st, st.userId, staffId)) || (R.scopeOf(st, st.userId).general && !R.generalOver(st, st.userId, staffId))) return { ok: false, msg: 'مش من صلاحياتك' }
      return mut((d) => { const u = d.staff.find((x) => x.id === staffId)!; u.roleAssignments = (u.roleAssignments ?? []).filter((a) => !(a.roleId === roleId && (a.familyId ?? '') === (sc.familyId ?? '') && (a.classId ?? '') === (sc.classId ?? ''))); audit(d, 'شيل دور', `${sname(d, staffId)} — ${d.config.customRoles?.find((r) => r.id === roleId)?.label} (${scopeLabel(d, sc)}) — ${reason || '—'}`); return { ok: true, msg: 'الدور اتشال' } })
    },
    /** apply the same three-state choice to several accounts and permissions; all-or-nothing */
    bulkOverride: (targets: string[], perms: Perm[], mode: 'inherit' | 'allow' | 'deny', sc: Scope, until: string | undefined, reason: string): Result => {
      const st = cur(); if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (!targets.length || !perms.length) return { ok: false, msg: 'اختار حسابات وصلاحيات' }
      for (const t of targets) for (const p of perms) { const b = overrideBlock(st, st.userId, t, p, mode, sc.familyId, sc.classId); if (b) return { ok: false, msg: `${sname(st, t)} — ${PERM_LABEL[p]}: ${b}` } }
      return mut((d) => {
        for (const t of targets) {
          const u = d.staff.find((x) => x.id === t)!
          for (const p of perms) {
            const key = ovKey({ perm: p, ...sc })
            u.overrides = (u.overrides ?? []).filter((o) => ovKey(o) !== key)
            if (mode !== 'inherit') u.overrides.push({ perm: p, mode, until, familyId: sc.familyId, classId: sc.classId, by: d.userId, at: nowISO(), reason: reason.trim() } as PermOverride)
          }
          notify(d, t, { title: 'صلاحياتك اتغيرت', body: `${perms.length} صلاحية — ${scopeLabel(d, sc)}`, kind: 'system', route: 'x-profile' })
        }
        audit(d, 'صلاحيات بالجملة', `${mode === 'inherit' ? 'رجوع للموروث' : mode === 'allow' ? 'سماح' : 'منع'} — ${perms.map((p) => PERM_LABEL[p]).join('، ')} — ${targets.map((t) => sname(d, t)).join('، ')} (${scopeLabel(d, sc)}) — ${reason.trim()}`, perms.some(isProtected))
        return { ok: true, msg: `اتطبق على ${targets.length} حساب × ${perms.length} صلاحية` }
      })
    },
    /** copy the selected permissions' overrides (every scope) from one account to others */
    copyPerms: (fromId: string, targets: string[], perms: Perm[], reason: string): Result => {
      const st = cur(); const src = st.staff.find((x) => x.id === fromId); if (!src) return { ok: false, msg: 'الحساب المصدر مش موجود' }
      const ovs = (src.overrides ?? []).filter((o) => perms.includes(o.perm as Perm))
      if (!ovs.length) return { ok: false, msg: 'الحساب المصدر مالوش تخصيصات في الصلاحيات دي' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      for (const t of targets) for (const o of ovs) { const b = overrideBlock(st, st.userId, t, o.perm as Perm, o.mode, o.familyId, o.classId); if (b) return { ok: false, msg: `${sname(st, t)}: ${b}` } }
      return mut((d) => {
        for (const t of targets) { const u = d.staff.find((x) => x.id === t)!; for (const o of ovs) { u.overrides = (u.overrides ?? []).filter((x) => ovKey(x) !== ovKey(o)); u.overrides.push({ ...o, by: d.userId, at: nowISO(), reason: `منسوخ من ${src.name}: ${reason.trim()}` }) } }
        audit(d, 'نسخ صلاحيات', `من ${src.name} إلى ${targets.map((t) => sname(d, t)).join('، ')} — ${ovs.length} تخصيص — ${reason.trim()}`, ovs.some((o) => isProtected(o.perm)))
        return { ok: true, msg: `اتنسخ ${ovs.length} تخصيص لـ ${targets.length} حساب` }
      })
    },
    /** remove selected overrides (by key) — back to inherited */
    removeOverrides: (staffId: string, keys: string[], reason: string): Result => {
      const st = cur(); const u = st.staff.find((x) => x.id === staffId); if (!u) return { ok: false, msg: 'مش موجود' }
      const sel = (u.overrides ?? []).filter((o) => keys.includes(ovKey(o)))
      for (const o of sel) { const b = overrideBlock(st, st.userId, staffId, o.perm as Perm, 'inherit', o.familyId, o.classId); if (b) return { ok: false, msg: `${PERM_LABEL[o.perm as Perm]}: ${b}` } }
      return mut((d) => { const x = d.staff.find((y) => y.id === staffId)!; x.overrides = (x.overrides ?? []).filter((o) => !keys.includes(ovKey(o))); audit(d, 'رجوع للموروث', `${x.name}: ${sel.length} تخصيص — ${reason || '—'}`); return { ok: true, msg: `اتشال ${sel.length} تخصيص — رجعت موروثة` } })
    },
  }
}
export type RoleActions = ReturnType<typeof roleActions>
;(globalThis as unknown as { __tokenRoles: unknown }).__tokenRoles = { compareRoles, assignBlock, impactOf, permsOfRole }

/* 0.15 Super Admin & organization management actions.
   Every action re-checks the actor (an active Super Admin with the permission), the target scope and the invariants;
   the screens only mirror these rules. Nothing is deleted: entities are suspended or archived, history is kept, and
   attendance, ledger, competitions and consents are never touched by a structural change. */
import type { State, Church, Service, Family, ClassRoom, Staff, Member, FeatureKey, FeatureMap, WizardDraft, Notice, Tx, AuditEntry } from './types'
import * as R from './engine/rules'
import * as OM from './engine/orgmulti'
import { DEFAULT_STRUCTURE } from './engine/org'
import { may, effectiveFor } from './engine/authz'
import { ROLE_LABEL, type Perm } from './engine/perm'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface H {
  cur: () => State; mut: (fn: (d: State) => Result) => Result; today: () => string
  genPw: () => string; genUser: (d: State) => string
  addTx: (d: State, t: Omit<Tx, 'id'>) => Tx
  notify: (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => void
  audit: (d: State, action: string, detail: string, flag?: boolean) => void
}
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())
const PHONE = /^01[0-9]{9}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export type AdminKind = 'general' | 'service' | 'deputy' | 'family' | 'class' | 'servant' | 'comp' | 'attendance' | 'finance' | 'custom'
export const ADMIN_KINDS: { id: AdminKind; label: string; role: Staff['role']; needs: 'church' | 'service' | 'family' | 'class' }[] = [
  { id: 'general', label: 'أمين عام الخدمة', role: 'admin', needs: 'church' },
  { id: 'service', label: 'أمين الخدمة', role: 'admin', needs: 'service' },
  { id: 'deputy', label: 'نائب أمين الخدمة', role: 'admin', needs: 'service' },
  { id: 'family', label: 'أمين الأسرة', role: 'admin', needs: 'family' },
  { id: 'class', label: 'أمين الفصل', role: 'servant', needs: 'class' },
  { id: 'servant', label: 'خادم', role: 'servant', needs: 'class' },
  { id: 'comp', label: 'مسؤول المسابقات', role: 'servant', needs: 'family' },
  { id: 'attendance', label: 'مسؤول الحضور', role: 'servant', needs: 'family' },
  { id: 'finance', label: 'مسؤول مالي', role: 'servant', needs: 'class' },
  { id: 'custom', label: 'دور مخصص', role: 'servant', needs: 'family' },
]
export const KIND_LABEL = Object.fromEntries(ADMIN_KINDS.map((k) => [k.id, k.label])) as Record<AdminKind, string>
export const COMP_RESP = ['competitions', 'comp_publish', 'comp_host', 'comp_results']
export const ATT_PERMS: Perm[] = ['attendance.view', 'attendance.correct.approve', 'attendance.correct.audit']
export interface Target { churchId?: string; serviceId?: string; familyId?: string; classId?: string; roleId?: string; compParts?: string[] }
export interface AssignOpts { since?: string; until?: string; reason: string; mode?: 'primary' | 'additional' | 'temporary' }

const name = (d: State, id?: string) => OM.nameOf(d, id)
const isSuper = (st: State, id = st.userId) => { const u = st.staff.find((x) => x.id === id); return !!u && u.role === 'super' && u.active && !u.suspended }
function gate(st: State, perm: Perm): string { if (!isSuper(st)) return 'العملية دي لمدير النظام بس'; if (!may(st, st.userId, perm)) return 'الصلاحية دي مش متاحة لحسابك'; return '' }
function auditX(d: State, action: string, detail: string, x: Partial<AuditEntry> = {}) { d.audit.unshift({ id: nid('l'), at: nowISO(), by: d.userId, action, detail, ...x }) }
const famChurch = (d: State, familyId: string) => R.churchOfFamily(d, familyId)
const clsFamily = (d: State, classId: string) => d.classes.find((c) => c.id === classId)?.familyId ?? ''
/** where a target lives, for scope checks and the audit «scope» column */
function targetChurch(d: State, t: Target): string | undefined {
  if (t.classId) return famChurch(d, clsFamily(d, t.classId))
  if (t.familyId) return famChurch(d, t.familyId)
  if (t.serviceId) return OM.serviceById(d, t.serviceId)?.churchId
  return t.churchId
}
function scopeText(d: State, t: Target) {
  const c = d.classes.find((x) => x.id === t.classId); const f = d.org.families.find((x) => x.id === (t.familyId ?? c?.familyId)); const s = OM.serviceById(d, t.serviceId ?? f?.serviceId)
  return [OM.churchName(d, targetChurch(d, t)), s?.name, f && !f.implicitSvc ? f.name : undefined, c?.name].filter(Boolean).join(' › ')
}
function usernameIssue(d: State, u: string, taken: Set<string> = new Set()) {
  const x = u.trim().toLowerCase()
  if (!/^[a-z][a-z0-9._]{2,19}$/.test(x)) return 'اسم المستخدم من 3 لـ 20 حرف إنجليزي أو رقم، ويبدأ بحرف'
  if (taken.has(x) || d.members.some((m) => m.username.toLowerCase() === x) || d.staff.some((m) => m.username.toLowerCase() === x)) return `اسم المستخدم «${x}» مستخدم قبل كده`
  return ''
}
function newStaff(d: State, h: H, p: { name: string; role: Staff['role']; username: string; phone?: string; email?: string; churchId?: string; since?: string; until?: string }): Staff {
  const id = nid('st')
  const s: Staff = { id, name: p.name.trim(), role: p.role, hue: Math.floor(Math.random() * 360), username: p.username.trim().toLowerCase(), password: h.genPw(), mustChange: true, active: true, phone: p.phone || undefined, email: p.email || undefined, churchId: p.churchId, since: p.since ?? h.today().slice(0, 10), until: p.until || undefined, photo: `gen:avatar:m:${id}` }
  d.staff.push(s)
  d.orgHistory.unshift({ id: nid('oh'), personId: id, personKind: 'staff', kind: 'create', effective: s.since!, reason: 'حساب مسؤول جديد', by: d.userId, at: nowISO(), status: 'done' })
  return s
}

/* ---------- responsibility core (used by the action, the wizard and the before/after preview) ---------- */
export function applyAssign(d: State, staffId: string, kind: AdminKind, t: Target, o: AssignOpts): string {
  const u = d.staff.find((x) => x.id === staffId)
  if (!u || !u.active || u.suspended) return 'اختار حساب نشط'
  if (u.role === 'super') return 'حساب مدير النظام ما بياخدش تكليفات تشغيل'
  if (staffId === d.userId) return 'محدش يكلّف نفسه'
  const def = ADMIN_KINDS.find((k) => k.id === kind); if (!def) return 'نوع التكليف مش معروف'
  if (def.role === 'admin' && u.role !== 'admin') return `${def.label} لازم يكون حساب أمين (مش ${ROLE_LABEL[u.role]})`
  if (def.role === 'servant' && kind !== 'comp' && kind !== 'attendance' && kind !== 'custom' && u.role !== 'servant') return `${def.label} لازم يكون حساب خادم`
  const ch = targetChurch(d, t)
  if (!ch || !OM.churchById(d, ch)) return 'اختار النطاق'
  if (OM.churchById(d, ch)!.status !== 'active') return 'الكنيسة دي مش نشطة'
  const uc = R.churchOfStaff(d, staffId)
  if (u.churchId && uc !== ch) return 'الحساب ده تبع كنيسة تانية — التكليف بين الكنائس مش مسموح'
  if (o.until && o.until < (o.since ?? R.localISO(new Date()).slice(0, 10))) return 'تاريخ النهاية قبل البداية'
  if (o.reason.trim().length < 3) return 'اكتب سبب التكليف'
  u.churchId = ch; if (o.since) u.since = o.since; if (o.until !== undefined) u.until = o.until || undefined
  const at = nowISO(); const eff = (o.since ?? at).slice(0, 10)
  const hist = (k: 'admin' | 'assign' | 'temporary', x: { toFamily?: string; toClass?: string } = {}) => d.orgHistory.unshift({ id: nid('oh'), personId: staffId, personKind: 'staff', kind: k, ...x, effective: eff, reason: o.reason, by: d.userId, at, status: 'done', payload: o.until ? { to: o.until } : undefined })
  switch (kind) {
    case 'general': u.general = true; hist('admin'); return ''
    case 'service': case 'deputy': {
      const sv = OM.serviceById(d, t.serviceId); if (!sv) return 'اختار الخدمة'
      if (u.general) return 'أمين عام الخدمة مش محتاج تكليف خدمة'
      if (kind === 'deputy') { if (OM.serviceAdmins(d, sv).includes(staffId)) return 'ده أمين الخدمة نفسه'; sv.deputyId = staffId; hist('admin'); return '' }
      if (sv.structure === 'direct') { const f = OM.implicitFamily(d, sv.id); if (!f) return 'الخدمة من غير وحدة تشغيل'; const prev = [...f.adminIds]; d.org.families.forEach((x) => { x.adminIds = x.adminIds.filter((a) => a !== staffId) }); prev.forEach((a) => { const s0 = d.staff.find((x) => x.id === a); if (s0 && s0.id !== staffId) s0.familyId = undefined }); f.adminIds = [staffId]; u.familyId = f.id; hist('admin', { toFamily: f.id }); return '' }
      sv.adminIds = [staffId]; if (sv.deputyId === staffId) sv.deputyId = undefined; hist('admin'); return ''
    }
    case 'family': {
      const f = d.org.families.find((x) => x.id === t.familyId && !x.implicitSvc); if (!f) return 'اختار الأسرة'
      if (u.general) return 'أمين عام الخدمة مش محتاج تكليف أسرة'
      const prev = [...f.adminIds]; d.org.families.forEach((x) => { x.adminIds = x.adminIds.filter((a) => a !== staffId) }); prev.forEach((a) => { const s0 = d.staff.find((x) => x.id === a); if (s0) s0.familyId = undefined })
      f.adminIds = [staffId]; u.familyId = f.id; hist('admin', { toFamily: f.id }); return ''
    }
    case 'servant': case 'class': case 'finance': {
      const c = d.classes.find((x) => x.id === t.classId && !x.archived); if (!c) return 'اختار الفصل'
      const mode = kind === 'servant' ? (o.mode ?? 'additional') : 'additional'
      if (mode === 'temporary' && !o.until) return 'التكليف المؤقت محتاج تاريخ نهاية'
      const asg = u.assignments ?? (u.assignments = [])
      const live = R.activeAssignments(d, staffId)
      if (!live.some((a) => a.classId === c.id)) {
        const kindA = mode === 'primary' || !live.length ? 'primary' : mode
        if (kindA === 'primary') asg.forEach((a) => { if (a.kind === 'primary' && !a.to) a.to = eff })
        asg.push({ id: nid('as'), classId: c.id, kind: kindA, from: eff, to: kindA === 'temporary' ? o.until : undefined })
        if (!u.classId || kindA === 'primary') u.classId = c.id
        hist(kindA === 'temporary' ? 'temporary' : 'assign', { toClass: c.id, toFamily: c.familyId })
      }
      if (kind === 'class') {
        const fam = d.org.families.find((x) => x.id === c.familyId)!
        if (!fam.structure?.classAdmins) fam.structure = { ...DEFAULT_STRUCTURE, ...(fam.structure ?? {}), classAdmins: true }
        c.adminId = staffId; hist('admin', { toClass: c.id })
      }
      if (kind === 'finance') u.finance = true
      return ''
    }
    case 'comp': case 'attendance': case 'custom': {
      const f = d.org.families.find((x) => x.id === t.familyId) ?? d.org.families.find((x) => x.id === OM.implicitFamily(d, t.serviceId ?? '')?.id)
      if (!f) return 'اختار الأسرة أو الخدمة'
      if (kind === 'comp') { const parts = (t.compParts?.length ? t.compParts : COMP_RESP).filter((r) => COMP_RESP.includes(r)); u.resp = [...new Set([...(u.resp ?? []), ...parts])] as Staff['resp']; hist('assign', { toFamily: f.id }); return '' }
      if (kind === 'attendance') { const ov = (u.overrides ?? (u.overrides = [])).filter((x) => !(ATT_PERMS.includes(x.perm as Perm) && x.familyId === f.id)); ATT_PERMS.forEach((p) => ov.push({ perm: p, mode: 'allow', familyId: f.id, until: o.until || undefined, by: d.userId, at, reason: 'مسؤول الحضور — ' + o.reason })); u.overrides = ov; hist('assign', { toFamily: f.id }); return '' }
      const role = d.config.customRoles?.find((r) => r.id === t.roleId && r.active); if (!role) return 'اختار دور مخصص نشط'
      ;(u.roleAssignments ?? (u.roleAssignments = [])).push({ id: nid('ra'), roleId: role.id, familyId: f.id, until: o.until || undefined, by: d.userId, at, reason: o.reason } as never); hist('assign', { toFamily: f.id }); return ''
    }
  }
  return 'نوع التكليف مش معروف'
}
/** what the person can do before and after a change — computed on a copy, nothing is saved */
export interface AccessSummary { scope: string; perms: number; keys: string[] }
export function accessSummary(st: State, staffId: string): AccessSummary {
  const u = st.staff.find((x) => x.id === staffId); if (!u) return { scope: '—', perms: 0, keys: [] }
  const sc = R.scopeOf(st, staffId)
  const fams = sc.families.map((f) => st.org.families.find((x) => x.id === f)).filter(Boolean) as Family[]
  const label = sc.super ? 'كل النظام' : u.general ? `كنيسة ${OM.churchName(st, R.churchOfStaff(st, staffId))} كلها` : fams.length ? fams.map((f) => (f.implicitSvc ? OM.serviceById(st, f.serviceId)?.name ?? f.name : f.name)).join('، ') + (u.role === 'servant' ? ` — ${sc.classes.length} فصل` : '') : 'من غير نطاق'
  const on = effectiveFor(st, staffId).filter((e) => e.on)
  return { scope: label, perms: on.length, keys: on.map((e) => e.label) }
}
export function previewAssign(st: State, staffId: string, kind: AdminKind, t: Target, o: AssignOpts) {
  const before = accessSummary(st, staffId); const d = structuredClone(st)
  const err = applyAssign(d, staffId, kind, t, o)
  const after = err ? before : accessSummary(d, staffId)
  return { err, before, after, gained: after.keys.filter((k) => !before.keys.includes(k)), lost: before.keys.filter((k) => !after.keys.includes(k)) }
}
/* ---------- wizard validation ---------- */
export function wizardIssues(st: State, sv: Service): string[] {
  const w = sv.draft; const out: string[] = []
  if (!w) return ['مفيش مسودة']
  const ch = OM.churchById(st, sv.churchId)
  if (!ch) out.push('اختار الكنيسة'); else if (ch.status !== 'active') out.push('الكنيسة مش نشطة')
  if (sv.name.trim().length < 3) out.push('اكتب اسم الخدمة')
  if (OM.servicesOfChurch(st, sv.churchId).some((x) => x.id !== sv.id && x.status !== 'archived' && x.name.trim() === sv.name.trim())) out.push('فيه خدمة بنفس الاسم في الكنيسة')
  const taken = new Set<string>()
  const chkNew = (p: { name?: string; phone?: string; username?: string } | undefined, who: string) => {
    if (!p) return
    if (!p.name || p.name.trim().split(/\s+/).length < 2) out.push(`${who}: اكتب الاسم بالكامل`)
    if (p.phone && !PHONE.test(p.phone)) out.push(`${who}: رقم الموبايل 11 رقم ويبدأ بـ 01`)
    const e = usernameIssue(st, p.username ?? '', taken); if (e) out.push(`${who}: ${e}`); else taken.add((p.username ?? '').trim().toLowerCase())
  }
  if (!w.admin || (w.admin.mode === 'existing' && !w.admin.staffId)) out.push('اختار أو اعمل حساب أمين الخدمة')
  if (w.admin?.mode === 'existing') { const a = st.staff.find((x) => x.id === w.admin!.staffId); if (a && (a.role !== 'admin' || a.general || !a.active)) out.push('أمين الخدمة لازم يكون حساب أمين نشط مش أمين عام') ; if (a && a.churchId && a.churchId !== sv.churchId) out.push('أمين الخدمة تبع كنيسة تانية') }
  if (w.admin?.mode === 'new') chkNew(w.admin, 'أمين الخدمة')
  if (w.structure === 'families' && !w.families.length) out.push('ضيف أسرة واحدة على الأقل أو اختار «من غير أسر»')
  w.families.forEach((f, i) => { if (f.name.trim().length < 3) out.push(`الأسرة ${i + 1}: اكتب الاسم`); chkNew(f.newAdmin, `أمين ${f.name || 'الأسرة'}`) })
  if (!w.classes.length) out.push('ضيف فصل واحد على الأقل')
  w.classes.forEach((c, i) => { if (c.name.trim().length < 2) out.push(`الفصل ${i + 1}: اكتب الاسم`); if (w.structure === 'families' && !w.families.some((f) => f.key === c.familyKey)) out.push(`${c.name || 'الفصل ' + (i + 1)}: اختار الأسرة`); chkNew(c.newAdmin, `أمين ${c.name || 'الفصل'}`) })
  w.servants.forEach((s, i) => { if (!w.classes.some((c) => c.key === s.classKey)) out.push(`الخادم ${i + 1}: اختار الفصل`); if (!s.staffId && !s.newServant) out.push(`الخادم ${i + 1}: اختار حساب`); chkNew(s.newServant, `الخادم ${s.newServant?.name || i + 1}`) })
  return out
}

export function superActions(h: H) {
  const { cur, mut } = h
  return {
    /* ---------- churches ---------- */
    saveChurch: (p: { id?: string; name: string; place: string; gov?: string; area?: string; phone?: string; email?: string; line?: string; reason?: string }): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      if (p.name.trim().length < 3) return { ok: false, msg: 'اكتب اسم الكنيسة' }
      if (p.place.trim().length < 2) return { ok: false, msg: 'اكتب المنطقة أو المدينة' }
      if (p.phone && !PHONE.test(p.phone)) return { ok: false, msg: 'رقم الموبايل 11 رقم ويبدأ بـ 01' }
      if (p.email && !EMAIL.test(p.email)) return { ok: false, msg: 'البريد الإلكتروني مش صحيح' }
      if (OM.churchesOf(st).some((c) => c.id !== p.id && c.name.trim() === p.name.trim() && c.place.trim() === p.place.trim())) return { ok: false, msg: 'فيه كنيسة بنفس الاسم في نفس المنطقة' }
      return mut((d) => {
        const list = d.churches ?? (d.churches = [])
        const addr = p.line ? { country: 'مصر', governorate: p.gov ?? '', city: p.place.trim(), district: p.area ?? '', street: p.line, source: 'manual' as const } : undefined
        if (p.id) {
          const c = list.find((x) => x.id === p.id); if (!c) return { ok: false, msg: 'الكنيسة مش موجودة' }
          const before = `${c.name} — ${c.place}${c.phone ? ' — ' + c.phone : ''}`
          Object.assign(c, { name: p.name.trim(), place: p.place.trim(), gov: p.gov || undefined, area: p.area || undefined, phone: p.phone || undefined, email: p.email || undefined, addr: addr as never ?? c.addr })
          if (c.id === R.DEFAULT_CHURCH) { d.org.church.name = c.name; d.org.church.place = c.place }
          auditX(d, 'تعديل كنيسة', c.name, { entity: 'church:' + c.id, before, after: `${c.name} — ${c.place}${c.phone ? ' — ' + c.phone : ''}`, reason: p.reason, scope: c.name })
          return { ok: true, msg: 'اتحفظ', data: c.id }
        }
        const id = nid('ch')
        const c: Church = { id, name: p.name.trim(), place: p.place.trim(), gov: p.gov || undefined, area: p.area || undefined, phone: p.phone || undefined, email: p.email || undefined, addr: addr as never, logo: `gen:church-logo:${id}`, cover: `gen:church-cover:${id}`, status: 'active', createdAt: h.today().slice(0, 10), by: d.userId }
        list.push(c)
        auditX(d, 'كنيسة جديدة', `${c.name} — ${c.place}`, { entity: 'church:' + id, after: `${c.name} — ${c.place}`, reason: p.reason ?? 'تأسيس', scope: c.name })
        return { ok: true, msg: 'الكنيسة اتعملت', data: id }
      })
    },
    setChurchStatus: (id: string, status: Church['status'], reason: string): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const c = OM.churchById(st, id); if (!c) return { ok: false, msg: 'الكنيسة مش موجودة' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (status === 'archived' && OM.servicesOfChurch(st, id).some((s) => s.status === 'active')) return { ok: false, msg: 'أوقف أو أرشف خدمات الكنيسة الأول — الأرشفة ما بتمسحش أي سجل' }
      if (status !== 'active' && OM.churchesOf(st).filter((x) => x.status === 'active' && x.id !== id).length === 0) return { ok: false, msg: 'لازم تفضل كنيسة نشطة واحدة على الأقل' }
      return mut((d) => { const x = d.churches!.find((y) => y.id === id)!; const before = x.status; x.status = status; auditX(d, status === 'active' ? 'تفعيل كنيسة' : status === 'suspended' ? 'إيقاف كنيسة' : 'أرشفة كنيسة', x.name, { entity: 'church:' + id, before, after: status, reason, scope: x.name }); return { ok: true, msg: status === 'active' ? 'الكنيسة اتفعّلت' : status === 'suspended' ? 'الكنيسة اتوقفت — حسابات الكنيسة مش هتقدر تدخل لحد ما تتفعّل' : 'الكنيسة اتأرشفت' } })
    },
    /* ---------- services ---------- */
    saveService: (p: { id?: string; churchId: string; name: string; desc?: string; structure: Service['structure']; meetings?: string; reason?: string }): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const ch = OM.churchById(st, p.churchId); if (!ch) return { ok: false, msg: 'اختار الكنيسة' }
      if (ch.status !== 'active') return { ok: false, msg: 'الكنيسة دي مش نشطة' }
      if (p.name.trim().length < 3) return { ok: false, msg: 'اكتب اسم الخدمة' }
      if (OM.servicesOfChurch(st, p.churchId).some((x) => x.id !== p.id && x.status !== 'archived' && x.name.trim() === p.name.trim())) return { ok: false, msg: 'فيه خدمة بنفس الاسم في الكنيسة دي' }
      return mut((d) => {
        const list = d.services ?? (d.services = [])
        if (p.id) {
          const sv = list.find((x) => x.id === p.id); if (!sv) return { ok: false, msg: 'الخدمة مش موجودة' }
          if (sv.churchId !== p.churchId) return { ok: false, msg: 'نقل خدمة لكنيسة تانية مش متاح' }
          if (sv.structure !== p.structure && sv.status !== 'draft') return { ok: false, msg: 'تغيير هيكل خدمة شغالة مش متاح من هنا — اعمل أسرة جديدة أو انقل الفصول' }
          const before = `${sv.name}${sv.desc ? ' — ' + sv.desc : ''}${sv.meetings ? ' — ' + sv.meetings : ''}`
          const fam = OM.implicitFamily(d, sv.id); if (fam && fam.name === sv.name) fam.name = p.name.trim()
          Object.assign(sv, { name: p.name.trim(), desc: p.desc?.trim() || undefined, meetings: p.meetings?.trim() || undefined })
          auditX(d, 'تعديل خدمة', sv.name, { entity: 'service:' + sv.id, before, after: `${sv.name}${sv.desc ? ' — ' + sv.desc : ''}${sv.meetings ? ' — ' + sv.meetings : ''}`, reason: p.reason, scope: OM.churchName(d, sv.churchId) })
          return { ok: true, msg: 'اتحفظ', data: sv.id }
        }
        const id = nid('sv')
        const sv: Service = { id, churchId: p.churchId, name: p.name.trim(), desc: p.desc?.trim() || undefined, meetings: p.meetings?.trim() || undefined, structure: p.structure, adminIds: [], status: 'active', logo: `gen:family-logo:${id}`, cover: `gen:family-cover:${id}`, createdAt: h.today().slice(0, 10), by: d.userId }
        list.push(sv)
        if (p.structure === 'direct') d.org.families.push({ id: 'f' + id, name: sv.name, serviceId: id, implicitSvc: true, adminIds: [], logo: sv.logo, cover: sv.cover, structure: { ...DEFAULT_STRUCTURE, classAdmins: true } })
        auditX(d, 'خدمة جديدة', `${sv.name} — ${OM.churchName(d, sv.churchId)}`, { entity: 'service:' + id, after: `${sv.name} (${p.structure === 'direct' ? 'من غير أسر' : 'بأسر'})`, reason: p.reason ?? 'تأسيس', scope: OM.churchName(d, sv.churchId) })
        return { ok: true, msg: 'الخدمة اتعملت', data: id }
      })
    },
    setServiceStatus: (id: string, status: Service['status'], reason: string): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const sv = OM.serviceById(st, id); if (!sv) return { ok: false, msg: 'الخدمة مش موجودة' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (status === 'draft') return { ok: false, msg: 'مينفعش ترجع خدمة لمسودة' }
      if (sv.status === 'draft' && status === 'active') return { ok: false, msg: 'فعّل المسودة من المعالج بعد المراجعة' }
      const act = st.members.filter((m) => m.active && OM.classesOfService(st, id).some((c) => c.id === m.classId) || (m.active && OM.familiesOfService(st, id).some((f) => f.id === R.familyOfClass(st, m.classId)))).length
      if (status === 'archived' && act) return { ok: false, msg: `انقل الـ${act} مخدوم الأول — الأرشفة ما بتسيبش حساب نشط من غير فصل` }
      return mut((d) => { const x = d.services!.find((y) => y.id === id)!; const before = x.status; x.status = status; if (status === 'archived') OM.familiesOfService(d, id).forEach((f) => { f.archived = true; d.classes.filter((c) => c.familyId === f.id).forEach((c) => { c.archived = true }) }); if (before === 'archived' && status === 'active') OM.familiesOfService(d, id).forEach((f) => { f.archived = false }); auditX(d, status === 'active' ? 'تفعيل خدمة' : status === 'suspended' ? 'إيقاف خدمة' : 'أرشفة خدمة', x.name, { entity: 'service:' + id, before, after: status, reason, scope: OM.churchName(d, x.churchId) }); return { ok: true, msg: 'اتحفظ' } })
    },
    /* ---------- families & classes ---------- */
    saveFamily15: (p: { id?: string; serviceId: string; name: string; adminId?: string; reason?: string }): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const sv = OM.serviceById(st, p.serviceId); if (!sv || sv.status === 'archived') return { ok: false, msg: 'اختار خدمة نشطة' }
      if (sv.structure !== 'families') return { ok: false, msg: 'الخدمة دي شغالة من غير أسر — الفصول بتتعمل فيها مباشرة' }
      if (p.name.trim().length < 3) return { ok: false, msg: 'اكتب اسم الأسرة' }
      if (st.org.families.some((f) => f.id !== p.id && f.serviceId === p.serviceId && !f.archived && f.name.trim() === p.name.trim())) return { ok: false, msg: 'فيه أسرة بنفس الاسم في الخدمة' }
      return mut((d) => {
        if (p.id) { const f = d.org.families.find((x) => x.id === p.id); if (!f) return { ok: false, msg: 'الأسرة مش موجودة' }; const before = f.name; f.name = p.name.trim(); auditX(d, 'تعديل أسرة', f.name, { entity: 'family:' + f.id, before, after: f.name, reason: p.reason, scope: scopeText(d, { familyId: f.id }) }); return { ok: true, msg: 'اتحفظ', data: f.id } }
        const id = nid('f'); const fam: Family = { id, name: p.name.trim(), serviceId: p.serviceId, adminIds: [], logo: `gen:family-logo:${id}`, cover: `gen:family-cover:${id}`, structure: { ...DEFAULT_STRUCTURE, classAdmins: true } }
        d.org.families.push(fam)
        if (p.adminId) { const e = applyAssign(d, p.adminId, 'family', { familyId: id }, { reason: 'أمين الأسرة الجديدة' }); if (e) return { ok: false, msg: e } }
        auditX(d, 'أسرة جديدة', fam.name, { entity: 'family:' + id, after: fam.name + (p.adminId ? ' — ' + name(d, p.adminId) : ''), reason: p.reason ?? 'تأسيس', scope: scopeText(d, { familyId: id }) })
        return { ok: true, msg: 'الأسرة اتعملت', data: id }
      })
    },
    setFamilyStatus15: (id: string, archived: boolean, reason: string): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const f = st.org.families.find((x) => x.id === id && !x.implicitSvc); if (!f) return { ok: false, msg: 'الأسرة مش موجودة' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      const act = st.members.filter((m) => m.active && st.classes.some((c) => c.familyId === id && c.id === m.classId)).length
      if (archived && act) return { ok: false, msg: `انقل الـ${act} مخدوم الأول قبل الأرشفة` }
      return mut((d) => { const x = d.org.families.find((y) => y.id === id)!; x.archived = archived; if (archived) d.classes.filter((c) => c.familyId === id).forEach((c) => { c.archived = true }); auditX(d, archived ? 'أرشفة أسرة' : 'استرجاع أسرة', x.name, { entity: 'family:' + id, before: archived ? 'نشطة' : 'مؤرشفة', after: archived ? 'مؤرشفة' : 'نشطة', reason, scope: scopeText(d, { familyId: id }) }); return { ok: true, msg: 'اتحفظ' } })
    },
    saveClass15: (p: { id?: string; familyId?: string; serviceId?: string; name: string; gender: 'm' | 'f'; stage?: string; year?: string; place?: string; meeting?: string; reason?: string }): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const famId = p.familyId || (p.serviceId ? OM.implicitFamily(st, p.serviceId)?.id : undefined)
      const fam = st.org.families.find((f) => f.id === famId && !f.archived); if (!fam) return { ok: false, msg: 'اختار الخدمة أو الأسرة' }
      const sv = OM.serviceById(st, fam.serviceId); if (sv && sv.status === 'archived') return { ok: false, msg: 'الخدمة مؤرشفة' }
      if (p.name.trim().length < 2) return { ok: false, msg: 'اكتب اسم الفصل' }
      if (st.classes.some((c) => c.id !== p.id && c.familyId === fam.id && !c.archived && c.name.trim() === p.name.trim())) return { ok: false, msg: 'فيه فصل بنفس الاسم هنا' }
      return mut((d) => {
        if (p.id) {
          const c = d.classes.find((x) => x.id === p.id); if (!c) return { ok: false, msg: 'الفصل مش موجود' }
          const before = [c.name, c.stage, c.year, c.place, c.meeting].filter(Boolean).join(' — ')
          if (c.familyId !== fam.id) return { ok: false, msg: 'نقل الفصل بين الأسر من «التكليفات والنقل»' }
          Object.assign(c, { name: p.name.trim(), short: p.name.trim().split(/\s+/).slice(0, 2).join(' '), gender: p.gender, stage: p.stage || undefined, year: p.year || undefined, place: p.place || undefined, meeting: p.meeting || undefined })
          auditX(d, 'تعديل فصل', c.name, { entity: 'class:' + c.id, before, after: [c.name, c.stage, c.year, c.place, c.meeting].filter(Boolean).join(' — '), reason: p.reason, scope: scopeText(d, { classId: c.id }) })
          return { ok: true, msg: 'اتحفظ', data: c.id }
        }
        const id = nid('c')
        const c: ClassRoom = { id, name: p.name.trim(), short: p.name.trim().split(/\s+/).slice(0, 2).join(' '), gender: p.gender, familyId: fam.id, image: `gen:class:${id}`, stage: p.stage || undefined, year: p.year || undefined, place: p.place || undefined, meeting: p.meeting || undefined }
        d.classes.push(c)
        auditX(d, 'فصل جديد', c.name, { entity: 'class:' + id, after: c.name, reason: p.reason ?? 'تأسيس', scope: scopeText(d, { classId: id }) })
        return { ok: true, msg: 'الفصل اتعمل', data: id }
      })
    },
    setClassStatus15: (id: string, archived: boolean, reason: string): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const c = st.classes.find((x) => x.id === id); if (!c) return { ok: false, msg: 'الفصل مش موجود' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      const act = st.members.filter((m) => m.active && m.classId === id).length
      if (archived && act) return { ok: false, msg: `انقل الـ${act} مخدوم الأول قبل الأرشفة` }
      return mut((d) => { const x = d.classes.find((y) => y.id === id)!; x.archived = archived; if (archived) d.staff.forEach((f) => (f.assignments ?? []).forEach((a) => { if (a.classId === id && !a.to) a.to = h.today().slice(0, 10) })); auditX(d, archived ? 'أرشفة فصل' : 'استرجاع فصل', x.name, { entity: 'class:' + id, before: archived ? 'نشط' : 'مؤرشف', after: archived ? 'مؤرشف' : 'نشط', reason, scope: scopeText(d, { classId: id }) }); return { ok: true, msg: archived ? 'الفصل اتأرشف وتعيينات خدامه انتهت' : 'الفصل رجع' } })
    },
    /* ---------- accounts & responsibilities ---------- */
    createAdminAccount: (p: { name: string; phone?: string; email?: string; username: string; kind: AdminKind; target: Target; since?: string; until?: string; reason: string }): Result => {
      const st = cur(); const g = gate(st, 'accounts.create'); if (g) return { ok: false, msg: g }
      if (p.name.trim().split(/\s+/).length < 2) return { ok: false, msg: 'اكتب الاسم بالكامل' }
      if (p.phone && !PHONE.test(p.phone)) return { ok: false, msg: 'رقم الموبايل 11 رقم ويبدأ بـ 01' }
      if (p.email && !EMAIL.test(p.email)) return { ok: false, msg: 'البريد الإلكتروني مش صحيح' }
      const ue = usernameIssue(st, p.username); if (ue) return { ok: false, msg: ue }
      if (st.staff.some((x) => x.phone && x.phone === p.phone && x.name.trim() === p.name.trim())) return { ok: false, msg: 'فيه حساب بنفس الاسم والرقم — استخدم «تعيين مستخدم موجود» بدل حساب مكرر' }
      const def = ADMIN_KINDS.find((k) => k.id === p.kind); if (!def) return { ok: false, msg: 'اختار الدور' }
      const ch = targetChurch(st, p.target); if (!ch) return { ok: false, msg: 'اختار النطاق' }
      return mut((d) => {
        const role: Staff['role'] = p.kind === 'comp' ? 'score' : def.role
        const s = newStaff(d, h, { name: p.name, role, username: p.username, phone: p.phone, email: p.email, churchId: ch, since: p.since, until: p.until })
        const err = applyAssign(d, s.id, p.kind, p.target, { since: p.since, until: p.until, reason: p.reason || 'حساب جديد', mode: 'primary' })
        if (err) return { ok: false, msg: err }
        auditX(d, 'حساب مسؤول جديد', `${s.name} — ${def.label}`, { entity: 'staff:' + s.id, after: `${def.label} — ${scopeText(d, p.target)}${p.until ? ' — لحد ' + p.until : ''}`, reason: p.reason, scope: scopeText(d, p.target) })
        return { ok: true, msg: 'الحساب اتعمل — ابعت رابط التفعيل من الدعوات (كلمة السر ما بتتبعتش في رسالة)', data: s.id }
      })
    },
    assignResponsibility: (staffId: string, kind: AdminKind, target: Target, o: AssignOpts): Result => {
      const st = cur(); const g = gate(st, 'transfer.manage'); if (g) return { ok: false, msg: g }
      const before = accessSummary(st, staffId)
      return mut((d) => {
        const err = applyAssign(d, staffId, kind, target, o); if (err) return { ok: false, msg: err }
        const after = accessSummary(d, staffId)
        auditX(d, 'تكليف: ' + KIND_LABEL[kind], name(d, staffId), { entity: 'staff:' + staffId, before: `${before.scope} — ${before.perms} صلاحية`, after: `${after.scope} — ${after.perms} صلاحية${o.until ? ' — لحد ' + o.until : ''}`, reason: o.reason, scope: scopeText(d, target) })
        return { ok: true, msg: 'التكليف اتسجل' }
      })
    },
    endResponsibility: (staffId: string, what: { kind: 'general' | 'service' | 'deputy' | 'family' | 'class' | 'assignment' | 'comp' | 'finance'; id?: string }, reason: string): Result => {
      const st = cur(); const g = gate(st, 'transfer.manage'); if (g) return { ok: false, msg: g }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      const u = st.staff.find((x) => x.id === staffId); if (!u) return { ok: false, msg: 'الحساب مش موجود' }
      if (what.kind === 'general' && OM.generalAdminsOf(st, R.churchOfStaff(st, staffId) ?? '').filter((x) => x.id !== staffId).length === 0) return { ok: false, msg: 'ده آخر أمين عام في الكنيسة — عيّن أمين عام تاني الأول' }
      const before = accessSummary(st, staffId)
      return mut((d) => {
        const x = d.staff.find((y) => y.id === staffId)!; const at = nowISO()
        if (what.kind === 'general') x.general = false
        else if (what.kind === 'service') { const sv = d.services?.find((s) => s.id === what.id); if (!sv) return { ok: false, msg: 'الخدمة مش موجودة' }; if (sv.structure === 'direct') { const f = OM.implicitFamily(d, sv.id); if (f) f.adminIds = f.adminIds.filter((a) => a !== staffId) } else sv.adminIds = sv.adminIds.filter((a) => a !== staffId); if (x.familyId && OM.familiesOfService(d, sv.id).some((f) => f.id === x.familyId)) x.familyId = undefined }
        else if (what.kind === 'deputy') { const sv = d.services?.find((s) => s.id === what.id); if (sv?.deputyId === staffId) sv.deputyId = undefined }
        else if (what.kind === 'family') { const f = d.org.families.find((y) => y.id === what.id); if (f) f.adminIds = f.adminIds.filter((a) => a !== staffId); if (x.familyId === what.id) x.familyId = undefined }
        else if (what.kind === 'class') { const c = d.classes.find((y) => y.id === what.id); if (c?.adminId === staffId) c.adminId = undefined }
        else if (what.kind === 'assignment') { const a = (x.assignments ?? []).find((y) => y.id === what.id); if (!a) return { ok: false, msg: 'التكليف مش موجود' }; a.to = h.today().slice(0, 10); if (x.classId === a.classId) x.classId = R.staffClasses(d, x.id).find((c) => c !== a.classId) }
        else if (what.kind === 'comp') x.resp = (x.resp ?? []).filter((r) => !COMP_RESP.includes(r)) as Staff['resp']
        else if (what.kind === 'finance') x.finance = false
        d.orgHistory.unshift({ id: nid('oh'), personId: staffId, personKind: 'staff', kind: 'end', effective: at.slice(0, 10), reason, by: d.userId, at, status: 'done' })
        const after = accessSummary(d, staffId)
        auditX(d, 'إنهاء تكليف', `${x.name} — ${what.kind}`, { entity: 'staff:' + staffId, before: `${before.scope} — ${before.perms} صلاحية`, after: `${after.scope} — ${after.perms} صلاحية`, reason, scope: before.scope })
        return { ok: true, msg: 'التكليف انتهى — السجل محفوظ' }
      })
    },
    /** move / add / temporary assignment of a servant to another class (same church); attendance, ledger and competitions stay as they are */
    transferServant: (staffId: string, toClassId: string, mode: 'move' | 'add' | 'temporary', reason: string, until?: string): Result => {
      const st = cur(); const g = gate(st, 'transfer.manage'); if (g) return { ok: false, msg: g }
      const u = st.staff.find((x) => x.id === staffId); if (!u || u.role !== 'servant' || !u.active) return { ok: false, msg: 'اختار خادم نشط' }
      const c = st.classes.find((x) => x.id === toClassId && !x.archived); if (!c) return { ok: false, msg: 'اختار الفصل' }
      if (R.churchOfStaff(st, staffId) !== R.churchOfClass(st, toClassId)) return { ok: false, msg: 'النقل بين الكنائس مش مسموح — كل كنيسة بياناتها منفصلة' }
      if (R.staffClasses(st, staffId).includes(toClassId)) return { ok: false, msg: 'الخادم متعيّن في الفصل ده فعلًا' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (mode === 'temporary' && (!until || until < h.today().slice(0, 10))) return { ok: false, msg: 'اختار تاريخ نهاية التكليف المؤقت' }
      const before = accessSummary(st, staffId)
      return mut((d) => {
        const x = d.staff.find((y) => y.id === staffId)!; const today = h.today().slice(0, 10); const at = nowISO(); const from = R.staffClasses(d, staffId)
        const asg = x.assignments ?? (x.assignments = [])
        if (mode === 'move') { asg.forEach((a) => { if (!a.to || a.to >= today) a.to = today }); d.classes.forEach((k) => { if (k.adminId === staffId && k.id !== toClassId) k.adminId = undefined }) }
        asg.push({ id: nid('as'), classId: toClassId, kind: mode === 'move' ? 'primary' : mode === 'add' ? 'additional' : 'temporary', from: today, to: mode === 'temporary' ? until : undefined })
        if (mode === 'move') x.classId = toClassId
        d.orgHistory.unshift({ id: nid('oh'), personId: staffId, personKind: 'staff', kind: mode === 'temporary' ? 'temporary' : mode === 'move' ? 'transfer' : 'assign', fromClass: mode === 'move' ? from[0] : undefined, toClass: toClassId, fromFamily: mode === 'move' ? R.familyOfClass(d, from[0]) : undefined, toFamily: c.familyId, effective: today, reason, by: d.userId, at, status: 'done', payload: { assignmentKind: mode === 'move' ? 'primary' : mode === 'add' ? 'additional' : 'temporary', to: until, mode: mode === 'move' ? 'move' : 'add' } })
        const after = accessSummary(d, staffId)
        auditX(d, mode === 'move' ? 'نقل خادم' : mode === 'add' ? 'تكليف خادم بفصل إضافي' : 'تكليف مؤقت', `${x.name} → ${c.name}`, { entity: 'staff:' + staffId, before: `${before.scope}`, after: `${after.scope}${until ? ' — لحد ' + until : ''}`, reason, scope: scopeText(d, { classId: toClassId }) })
        return { ok: true, msg: mode === 'move' ? 'الخادم اتنقل — حضوره ومعاملاته القديمة زي ما هي' : 'التكليف اتسجل' }
      })
    },
    /** substitute: the replacement gets temporary assignments to the absent servant's classes until the date */
    assignSubstitute: (absentId: string, substituteId: string, until: string, reason: string): Result => {
      const st = cur(); const g = gate(st, 'transfer.manage'); if (g) return { ok: false, msg: g }
      if (absentId === substituteId) return { ok: false, msg: 'اختار بديل مختلف' }
      const cls = R.staffClasses(st, absentId); if (!cls.length) return { ok: false, msg: 'الخادم ده مالوش فصول نشطة' }
      const sub = st.staff.find((x) => x.id === substituteId && x.active && x.role === 'servant'); if (!sub) return { ok: false, msg: 'البديل لازم يكون خادم نشط' }
      if (R.churchOfStaff(st, absentId) !== R.churchOfStaff(st, substituteId)) return { ok: false, msg: 'البديل لازم يكون من نفس الكنيسة' }
      if (!until || until < h.today().slice(0, 10)) return { ok: false, msg: 'اختار تاريخ نهاية' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      return mut((d) => {
        const x = d.staff.find((y) => y.id === substituteId)!; const have = R.staffClasses(d, substituteId); const today = h.today().slice(0, 10)
        const add = cls.filter((c) => !have.includes(c)); add.forEach((c) => (x.assignments ?? (x.assignments = [])).push({ id: nid('as'), classId: c, kind: 'temporary', from: today, to: until }))
        d.orgHistory.unshift({ id: nid('oh'), personId: substituteId, personKind: 'staff', kind: 'temporary', toClass: add[0], effective: today, reason: `بديل لـ${name(d, absentId)} — ${reason}`, by: d.userId, at: nowISO(), status: 'done', payload: { to: until } })
        auditX(d, 'تعيين بديل', `${x.name} بدل ${name(d, absentId)}`, { entity: 'staff:' + substituteId, after: `${add.length} فصل لحد ${until}`, reason, scope: add.map((c) => d.classes.find((k) => k.id === c)?.name).join('، ') })
        return { ok: true, msg: add.length ? `البديل اتعيّن في ${add.length} فصل لحد ${until}` : 'البديل متعيّن في نفس الفصول فعلًا' }
      })
    },
    /* ---------- members (structure only: no personal or pastoral data) ---------- */
    addMemberToClass: (classId: string, p: { name: string; gender: 'm' | 'f'; guardianPhone?: string }): Result => {
      const st = cur(); const g = gate(st, 'org.manage'); if (g) return { ok: false, msg: g }
      const c = st.classes.find((x) => x.id === classId && !x.archived); if (!c) return { ok: false, msg: 'اختار الفصل' }
      if (p.name.trim().split(/\s+/).length < 2) return { ok: false, msg: 'اكتب الاسم الأول واسم الأب' }
      if (p.guardianPhone && !PHONE.test(p.guardianPhone)) return { ok: false, msg: 'رقم الموبايل 11 رقم ويبدأ بـ 01' }
      if (st.members.some((m) => m.classId === classId && m.name.trim() === p.name.trim())) return { ok: false, msg: 'فيه مخدوم بنفس الاسم في الفصل' }
      return mut((d) => {
        const id = nid('u'); const m: Member = { id, name: p.name.trim(), gender: p.gender, classId, hue: Math.floor(Math.random() * 360), weeks: Array(13).fill(0), bibleWeek: 0, username: h.genUser(d), password: h.genPw(), mustChange: true, active: true, guardianPhone: p.guardianPhone || undefined } as Member
        d.members.push(m)
        d.orgHistory.unshift({ id: nid('oh'), personId: id, personKind: 'member', kind: 'create', toClass: classId, toFamily: c.familyId, effective: h.today().slice(0, 10), reason: 'إضافة من مدير النظام', by: d.userId, at: nowISO(), status: 'done' })
        auditX(d, 'مخدوم جديد', m.name, { entity: 'member:' + id, after: c.name, reason: 'تأسيس الفصل', scope: scopeText(d, { classId }) })
        return { ok: true, msg: 'المخدوم اتضاف — رابط التفعيل من الدعوات', data: id }
      })
    },
    transferMember15: (memberId: string, toClassId: string, reason: string): Result => {
      const st = cur(); const g = gate(st, 'transfer.manage'); if (g) return { ok: false, msg: g }
      const m = st.members.find((x) => x.id === memberId); if (!m) return { ok: false, msg: 'المخدوم مش موجود' }
      const c = st.classes.find((x) => x.id === toClassId && !x.archived); if (!c) return { ok: false, msg: 'اختار الفصل' }
      if (m.classId === toClassId) return { ok: false, msg: 'المخدوم في الفصل ده فعلًا' }
      if (R.churchOfClass(st, m.classId) !== R.churchOfClass(st, toClassId)) return { ok: false, msg: 'النقل بين الكنائس مش مسموح' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      return mut((d) => { const x = d.members.find((y) => y.id === memberId)!; const from = x.classId; x.classId = toClassId; d.orgHistory.unshift({ id: nid('oh'), personId: memberId, personKind: 'member', kind: 'transfer', fromClass: from, toClass: toClassId, fromFamily: R.familyOfClass(d, from), toFamily: c.familyId, effective: h.today().slice(0, 10), reason, by: d.userId, at: nowISO(), status: 'done' }); auditX(d, 'نقل مخدوم', `${x.name} → ${c.name}`, { entity: 'member:' + memberId, before: d.classes.find((k) => k.id === from)?.name, after: c.name, reason, scope: scopeText(d, { classId: toClassId }) }); return { ok: true, msg: 'المخدوم اتنقل — رصيده وحضوره زي ما هم' } })
    },
    /* ---------- features ---------- */
    setFeature: (level: 'church' | 'service' | 'family' | 'class', id: string, key: FeatureKey, value: boolean | null, reason: string): Result => {
      const st = cur(); const g = gate(st, 'features.manage'); if (g) return { ok: false, msg: g }
      if (!OM.FEATURE_LABEL[key]) return { ok: false, msg: 'الميزة مش معروفة' }
      const ent: { features?: FeatureMap; name: string } | undefined = level === 'church' ? OM.churchById(st, id) : level === 'service' ? OM.serviceById(st, id) : level === 'family' ? st.org.families.find((f) => f.id === id) : st.classes.find((c) => c.id === id)
      if (!ent) return { ok: false, msg: 'النطاق مش موجود' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      const ctx = level === 'church' ? { churchId: id } : level === 'service' ? { serviceId: id } : level === 'family' ? { familyId: id } : { classId: id }
      const before = OM.featureSrc(st, key, ctx)
      return mut((d) => {
        const e: { features?: FeatureMap; name: string } = level === 'church' ? d.churches!.find((x) => x.id === id)! : level === 'service' ? d.services!.find((x) => x.id === id)! : level === 'family' ? d.org.families.find((x) => x.id === id)! : d.classes.find((x) => x.id === id)!
        const f = { ...(e.features ?? {}) }; if (value === null) delete f[key]; else f[key] = value; e.features = f
        const after = OM.featureSrc(d, key, ctx)
        auditX(d, 'ميزة: ' + OM.FEATURE_LABEL[key], `${e.name}: ${value === null ? 'وراثة' : value ? 'تشغيل' : 'إيقاف'}`, { entity: `${level}:${id}`, before: `${before.on ? 'شغالة' : 'متوقفة'} (${before.level === 'default' ? 'افتراضي' : before.name})`, after: `${after.on ? 'شغالة' : 'متوقفة'} (${after.level === 'default' ? 'افتراضي' : after.name})`, reason, scope: e.name })
        return { ok: true, msg: value === false ? 'الميزة اتقفلت — بياناتها محفوظة وبترجع لما تتفعّل' : value ? 'الميزة اتفعّلت' : 'رجعت للوراثة' }
      })
    },
    /* ---------- wizard ---------- */
    saveServiceDraft: (p: { id?: string; churchId: string; name: string; desc?: string; meetings?: string; draft: WizardDraft }): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const ch = OM.churchById(st, p.churchId); if (!ch) return { ok: false, msg: 'اختار الكنيسة' }
      return mut((d) => {
        const list = d.services ?? (d.services = [])
        let sv = p.id ? list.find((x) => x.id === p.id) : undefined
        if (sv && sv.status !== 'draft') return { ok: false, msg: 'الخدمة دي اتفعّلت خلاص' }
        if (!sv) { sv = { id: nid('sv'), churchId: p.churchId, name: p.name.trim() || 'خدمة جديدة', adminIds: [], structure: p.draft.structure, status: 'draft', createdAt: h.today().slice(0, 10), by: d.userId }; list.push(sv); auditX(d, 'مسودة خدمة', sv.name, { entity: 'service:' + sv.id, after: 'مسودة', scope: ch.name }) }
        Object.assign(sv, { churchId: p.churchId, name: p.name.trim() || sv.name, desc: p.desc?.trim() || undefined, meetings: p.meetings?.trim() || undefined, structure: p.draft.structure, draft: { ...p.draft, savedAt: nowISO() } })
        if (!sv.logo) { sv.logo = `gen:family-logo:${sv.id}`; sv.cover = `gen:family-cover:${sv.id}` }
        return { ok: true, msg: 'المسودة اتحفظت — تقدر تكمّل بعدين', data: sv.id }
      })
    },
    discardServiceDraft: (id: string): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const sv = OM.serviceById(st, id); if (!sv || sv.status !== 'draft') return { ok: false, msg: 'دي مش مسودة' }
      return mut((d) => { d.services = d.services!.filter((x) => x.id !== id); auditX(d, 'إلغاء مسودة خدمة', sv.name, { entity: 'service:' + id, before: 'مسودة', after: 'اتلغت', scope: OM.churchName(d, sv.churchId) }); return { ok: true, msg: 'المسودة اتلغت' } })
    },
    activateServiceDraft: (id: string): Result => {
      const st = cur(); const g = gate(st, 'org.church.manage'); if (g) return { ok: false, msg: g }
      const sv0 = OM.serviceById(st, id); if (!sv0 || sv0.status !== 'draft' || !sv0.draft) return { ok: false, msg: 'دي مش مسودة' }
      const issues = wizardIssues(st, sv0); if (issues.length) return { ok: false, msg: issues[0], data: issues }
      return mut((d) => {
        const sv = d.services!.find((x) => x.id === id)!; const w = sv.draft!; const ch = sv.churchId; const why = 'تأسيس ' + sv.name
        const mk = (p: { name: string; phone?: string; username: string }, role: Staff['role']) => newStaff(d, h, { name: p.name, role, username: p.username, phone: p.phone, churchId: ch })
        const fail = (e: string) => ({ ok: false, msg: e })
        // service admin
        const adminId = w.admin!.mode === 'new' ? mk(w.admin as never, 'admin').id : w.admin!.staffId!
        sv.status = 'active'; sv.structure = w.structure; sv.features = { ...w.features }
        const famKey: Record<string, string> = {}
        if (w.structure === 'direct') { const fid = 'f' + sv.id; d.org.families.push({ id: fid, name: sv.name, serviceId: sv.id, implicitSvc: true, adminIds: [], logo: sv.logo, cover: sv.cover, structure: { ...DEFAULT_STRUCTURE, classAdmins: true } }) }
        else for (const f of w.families) { const fid = nid('f'); famKey[f.key] = fid; d.org.families.push({ id: fid, name: f.name.trim(), serviceId: sv.id, adminIds: [], logo: `gen:family-logo:${fid}`, cover: `gen:family-cover:${fid}`, structure: { ...DEFAULT_STRUCTURE, classAdmins: true } }) }
        let e = applyAssign(d, adminId, 'service', { serviceId: sv.id }, { reason: why }); if (e) return fail(e)
        for (const f of w.families) { const aid = f.newAdmin ? mk(f.newAdmin, 'admin').id : f.adminId; if (aid) { e = applyAssign(d, aid, 'family', { familyId: famKey[f.key] }, { reason: why }); if (e) return fail(e) } }
        const clsKey: Record<string, string> = {}
        for (const c of w.classes) {
          const fid = w.structure === 'direct' ? 'f' + sv.id : famKey[c.familyKey ?? '']
          const cid = nid('c'); clsKey[c.key] = cid
          d.classes.push({ id: cid, name: c.name.trim(), short: c.name.trim().split(/\s+/).slice(0, 2).join(' '), gender: c.gender, familyId: fid, image: `gen:class:${cid}`, stage: c.stage || undefined })
        }
        for (const s of w.servants) { const sid = s.newServant ? mk(s.newServant, 'servant').id : s.staffId!; e = applyAssign(d, sid, 'servant', { classId: clsKey[s.classKey] }, { reason: why }); if (e) return fail(e) }
        for (const c of w.classes) { const aid = c.newAdmin ? mk(c.newAdmin, 'servant').id : c.adminId; if (aid) { e = applyAssign(d, aid, 'class', { classId: clsKey[c.key] }, { reason: why }); if (e) return fail(e) } }
        sv.draft = undefined
        auditX(d, 'تفعيل خدمة من المعالج', sv.name, { entity: 'service:' + sv.id, before: 'مسودة', after: `${w.families.length} أسرة، ${w.classes.length} فصل، ${w.servants.length} خادم`, reason: why, scope: OM.churchName(d, ch) })
        return { ok: true, msg: 'الخدمة اتفعّلت بكل تكليفاتها — ابعت روابط التفعيل من الدعوات', data: sv.id }
      })
    },
    /* ---------- Super Admin accounts & sensitive access ---------- */
    addSuperAdmin: (p: { name: string; username: string; phone?: string; reason: string }): Result => {
      const st = cur(); const g = gate(st, 'users.manage'); if (g) return { ok: false, msg: g }
      if (p.name.trim().split(/\s+/).length < 2) return { ok: false, msg: 'اكتب الاسم بالكامل' }
      const ue = usernameIssue(st, p.username); if (ue) return { ok: false, msg: ue }
      if (p.phone && !PHONE.test(p.phone)) return { ok: false, msg: 'رقم الموبايل 11 رقم ويبدأ بـ 01' }
      if (p.reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      return mut((d) => { const s = newStaff(d, h, { name: p.name, role: 'super', username: p.username, phone: p.phone }); s.churchId = undefined; auditX(d, 'حساب مدير نظام جديد', s.name, { entity: 'staff:' + s.id, after: 'مدير النظام', reason: p.reason, scope: 'كل النظام' }); return { ok: true, msg: 'حساب مدير النظام اتعمل', data: s.id } })
    },
    setSuperActive: (id: string, active: boolean, reason: string): Result => {
      const st = cur(); const g = gate(st, 'users.manage'); if (g) return { ok: false, msg: g }
      const u = st.staff.find((x) => x.id === id && x.role === 'super'); if (!u) return { ok: false, msg: 'ده مش حساب مدير نظام' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (!active && st.staff.filter((x) => x.role === 'super' && x.active && !x.suspended && x.id !== id).length === 0) return { ok: false, msg: 'ده آخر حساب مدير نظام نشط — مينفعش يتوقف أو يتعطل' }
      return mut((d) => { const x = d.staff.find((y) => y.id === id)!; x.suspended = !active; auditX(d, active ? 'تفعيل مدير نظام' : 'إيقاف مدير نظام', x.name, { entity: 'staff:' + id, before: active ? 'موقوف' : 'نشط', after: active ? 'نشط' : 'موقوف', reason, scope: 'كل النظام' }); return { ok: true, msg: 'اتحفظ' } })
    },
    /** two-person rule: a Super Admin never opens sensitive data for themselves; another Super Admin grants it, for one day at most, with a reason */
    grantSensitive: (superId: string, reason: string): Result => {
      const st = cur(); const g = gate(st, 'users.manage'); if (g) return { ok: false, msg: g }
      if (superId === st.userId) return { ok: false, msg: 'محدش يفتح لنفسه وصول للبيانات الحساسة — مدير نظام تاني لازم يوافق' }
      const u = st.staff.find((x) => x.id === superId && x.role === 'super' && x.active && !x.suspended); if (!u) return { ok: false, msg: 'اختار مدير نظام نشط' }
      if (reason.trim().length < 10) return { ok: false, msg: 'اكتب سبب واضح (10 حروف على الأقل)' }
      return mut((d) => { const x = d.staff.find((y) => y.id === superId)!; const until = h.today().slice(0, 10); x.sensitive = { until, reason: reason.trim(), by: d.userId, at: nowISO() }; auditX(d, 'وصول مؤقت لبيانات حساسة', x.name, { entity: 'staff:' + superId, before: 'مقفول', after: 'مفتوح لحد آخر النهارده', reason, scope: 'قراءة بيانات رعوية وشخصية' }, ); return { ok: true, msg: 'الوصول اتفتح لحد آخر النهارده ومتسجل' } })
    },
    revokeSensitive: (superId: string, reason: string): Result => {
      const st = cur(); const g = gate(st, 'users.manage'); if (g) return { ok: false, msg: g }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      return mut((d) => { const x = d.staff.find((y) => y.id === superId); if (!x?.sensitive) return { ok: false, msg: 'مفيش وصول مفتوح' }; x.sensitive = undefined; auditX(d, 'قفل الوصول للبيانات الحساسة', x.name, { entity: 'staff:' + superId, before: 'مفتوح', after: 'مقفول', reason, scope: 'كل النظام' }); return { ok: true, msg: 'الوصول اتقفل' } })
    },
  }
}
export type SuperActions = ReturnType<typeof superActions>
;(globalThis as unknown as { __tokenSuper: unknown }).__tokenSuper = { applyAssign, previewAssign, accessSummary, wizardIssues, ADMIN_KINDS }

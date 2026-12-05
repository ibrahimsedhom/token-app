/* 0.9.0 actions: family structure, class admin, servants coordinator, member registration approval, attendance correction and reconciliation, custom responsibilities.
   Every action checks permission and scope again; the screens only mirror these rules. */
import type { State, Notice, Tx, FamilyStructure, RegRequest, Attendance, CorrType, Reconcile, CustomResp, ActivityKey, Member, OrgEvent } from './types'
import * as R from './engine/rules'
import * as O from './engine/org'
import * as TR from './engine/tokrules'
import * as F from './engine/fin'
import { hasPerm } from './store-comp'
import { isProtected, type Perm } from './engine/perm'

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
const nm = (d: State, id: string) => d.members.find((m) => m.id === id)?.name ?? d.staff.find((m) => m.id === id)?.name ?? id

/** what changes if a family's structure changes (shown before saving) */
export function structImpact(st: State, familyId: string, next: FamilyStructure) {
  const cur = O.structOf(st, familyId)
  const classes = st.classes.filter((c) => c.familyId === familyId && !c.archived)
  const real = classes.filter((c) => !c.implicit)
  const members = st.members.filter((m) => classes.some((c) => c.id === m.classId) && m.active)
  const servants = st.staff.filter((s) => s.active && s.role === 'servant' && R.staffClasses(st, s.id).some((c) => classes.some((k) => k.id === c)))
  const pendingRegs = st.regRequests.filter((r) => r.familyId === familyId && r.status === 'pending')
  const pendingCorr = st.corrections.filter((c) => c.status === 'pending' && classes.some((k) => k.id === st.sessions.find((x) => x.id === c.sessionId)?.classId))
  const pendingFin = st.bookings.filter((b) => b.approval === 'pending' && classes.some((k) => k.id === st.members.find((m) => m.id === b.memberId)?.classId))
  const lines: { t: string; tone: 'info' | 'warn' | 'err' | 'ok' }[] = []
  const caCount = classes.filter((c) => O.classAdminOf(st, c.id)).length
  if (cur.classAdmins && !next.classAdmins && caCount) lines.push({ t: `${caCount} تعيين أمين فصل هيتقفل، والمسؤوليات بتروح لأمين الأسرة`, tone: 'warn' })
  if (!cur.classAdmins && next.classAdmins) lines.push({ t: 'محتاج تعيّن أمين لكل فصل من شجرة الأسرة. لحد ما يتعيّن، أمين الأسرة بيعتمد', tone: 'info' })
  if (cur.useClasses && !next.useClasses) lines.push({ t: `${real.length} فصل هيتأرشف و${members.length} مخدوم هيتنقلوا للأسرة مباشرة (من غير مسح أي حساب أو محفظة أو حضور)`, tone: real.length > 1 ? 'err' : 'warn' })
  if (!cur.useClasses && next.useClasses) lines.push({ t: 'المخدومين هيفضلوا في «عام» لحد ما تعمل فصول وتنقلهم', tone: 'info' })
  if (cur.coordinator && !next.coordinator) lines.push({ t: 'دور أمين الخدام هيتقفل وتعيينه هينتهي', tone: 'warn' })
  if (cur.regApproval !== next.regApproval) lines.push({ t: next.regApproval === 'approval' ? 'تسجيل الخدام للمخدومين هيبقى طلب محتاج اعتماد' : `الخدام هيضيفوا مخدومين مباشرة${pendingRegs.length ? ` — ${pendingRegs.length} طلب مستني هيفضل محتاج قرار` : ''}`, tone: 'info' })
  if (cur.attCorrection !== next.attCorrection || cur.attWindowHours !== next.attWindowHours || cur.attOwnOnly !== next.attOwnOnly) lines.push({ t: `تصحيح الحضور: ${next.attCorrection === 'direct' ? 'مباشر للخادم' : next.attCorrection === 'class_admin' ? 'باعتماد أمين الفصل' : 'باعتماد أمين الأسرة'}${pendingCorr.length ? ` — ${pendingCorr.length} طلب مستني بيتوجّه تلقائي` : ''}`, tone: 'info' })
  if (pendingRegs.length && (cur.classAdmins !== next.classAdmins)) lines.push({ t: `${pendingRegs.length} طلب تسجيل مستني هيتوجّه تلقائي للمعتمد الجديد`, tone: 'info' })
  return { lines, classes: real.length, members: members.length, servants: servants.length, pendingRegs: pendingRegs.length, pendingCorr: pendingCorr.length, pendingFin: pendingFin.length, needsPlan: cur.useClasses && !next.useClasses && real.length > 0 }
}

export function orgActions(h: H) {
  const { cur, mut, audit, notify, addTx } = h
  const famScope = (st: State, familyId: string) => { const sc = R.scopeOf(st, st.userId); return sc.general || sc.families.includes(familyId) }

  /* ---------- member creation core (one place, used by direct creation and approval) ---------- */
  const createCore = (d: State, data: RegRequest['data'], by: string) => {
    const id = nid('u'); const username = data.username?.trim().toLowerCase() || h.genUser(d); const password = h.genPw()
    const m: Member = { id, name: data.name.trim(), gender: data.gender, classId: data.classId, hue: Math.floor(Math.random() * 360), weeks: Array(13).fill(0), bibleWeek: 0, username, password, mustChange: true, active: true, guardianPhone: data.guardianPhone, guardianName: data.guardianName, phone: data.phone, address: data.address, createdAt: nowISO(), photo: data.photo, photoConsent: data.photoConsent } as Member
    d.members.push(m)
    d.orgHistory.unshift({ id: nid('oh'), personId: id, personKind: 'member', kind: 'create', toClass: data.classId, toFamily: R.familyOfClass(d, data.classId), effective: h.today().slice(0, 10), reason: 'حساب جديد', by, at: nowISO(), status: 'done' } as OrgEvent)
    return { id, username, password }
  }
  const validateData = (st: State, p: RegRequest['data'], exceptRegId?: string): string => {
    if (p.name.trim().split(/\s+/).length < 2) return 'اكتب الاسم الأول واسم الأب'
    if (p.photo && st.config.privacy.guardianConsent && !p.photoConsent) return 'لازم تأكيد موافقة ولي الأمر على الصورة'
    for (const ph of [p.guardianPhone, p.phone]) if (ph && !/^01[0-9]{9}$/.test(ph)) return 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01'
    if (st.members.some((m) => m.name === p.name.trim() && m.classId === p.classId)) return 'فيه مخدوم بنفس الاسم في الفصل ده'
    if (p.username) { const u = p.username.trim().toLowerCase(); if (!/^[a-z0-9._]{3,20}$/.test(u)) return 'اسم المستخدم حروف إنجليزي وأرقام من 3 لـ 20'; if (st.members.some((m) => m.username === u) || st.staff.some((s) => s.username === u) || st.regRequests.some((r) => r.id !== exceptRegId && ['pending', 'correction'].includes(r.status) && r.data.username?.toLowerCase() === u)) return 'اسم المستخدم ده مستخدم قبل كده' }
    return ''
  }
  const notifyApprovers = (d: State, r: RegRequest, title: string) => O.regApprovers(d, r.data.classId).ids.forEach((to) => notify(d, to, { title, body: `${r.data.name} — ${d.classes.find((c) => c.id === r.data.classId)?.name}`, kind: 'system', route: 'k-reg' }))

  return {
    /** decides between direct creation and a registration request, based on the family policy and who is adding */
    registerOrCreate: (p: RegRequest['data']): Result => {
      const st = cur()
      const err = validateData(st, p); if (err) return { ok: false, msg: err }
      const needs = st.role === 'servant' && O.regRequired(st, p.classId) && !O.canApproveReg(st, st.userId, p.classId)
      if (!needs) return mut((d) => { const c = createCore(d, p, d.userId); d.pendingCreds = { name: p.name.trim(), username: c.username, password: c.password, phone: p.guardianPhone ?? p.phone }; audit(d, 'مخدوم جديد', `${p.name} — ${d.classes.find((x) => x.id === p.classId)?.name}`); return { ok: true, msg: 'الحساب اتعمل', data: c.id } })
      return mut((d) => {
        const r: RegRequest = { id: nid('rg'), familyId: R.familyOfClass(d, p.classId)!, status: 'pending', data: { ...p, name: p.name.trim(), username: p.username?.trim().toLowerCase() || undefined }, by: d.userId, at: nowISO(), history: [{ at: nowISO(), by: d.userId, what: 'اتبعت للاعتماد' }] }
        d.regRequests.unshift(r); notifyApprovers(d, r, 'طلب تسجيل مخدوم جديد')
        audit(d, 'طلب تسجيل مخدوم', `${r.data.name} — ${O.regApprovers(d, p.classId).via}`)
        return { ok: true, msg: `الطلب اتبعت لـ${O.regApprovers(d, p.classId).via} للاعتماد`, data: { request: r.id } }
      })
    },
    approveReg: (id: string): Result => {
      const st = cur(); const r = st.regRequests.find((x) => x.id === id); if (!r) return { ok: false, msg: 'الطلب مش موجود' }
      if (r.memberId || ['approved', 'activated'].includes(r.status)) return { ok: false, msg: 'الطلب ده اتعتمد قبل كده — مفيش حساب جديد هيتعمل' }
      if (r.status !== 'pending') return { ok: false, msg: 'الطلب مش مستني اعتماد' }
      if (!O.canApproveReg(st, st.userId, r.data.classId)) return { ok: false, msg: 'الاعتماد للمسؤول عن الفصل أو أمين الأسرة' }
      const err = validateData(st, r.data, r.id); if (err) return { ok: false, msg: err + ' — رجّع الطلب للتصحيح' }
      return mut((d) => {
        const x = d.regRequests.find((y) => y.id === id)!; if (x.memberId) return { ok: false, msg: 'اتعتمد قبل كده' }
        const c = createCore(d, x.data, x.by)
        x.memberId = c.id; x.status = 'approved'; x.creds = { username: c.username, password: c.password }; x.history.unshift({ at: nowISO(), by: d.userId, what: 'اتعتمد والحساب اتعمل' })
        d.pendingCreds = { name: x.data.name, username: c.username, password: c.password, phone: x.data.guardianPhone ?? x.data.phone }
        notify(d, x.by, { title: 'طلب التسجيل اتعتمد', body: `${x.data.name} — تقدر تبعتله بيانات الدخول من الطلب.`, kind: 'system', route: 'k-reg' })
        audit(d, 'اعتماد مخدوم جديد', `${x.data.name} — طلب ${nm(d, x.by)}`)
        return { ok: true, msg: 'اتعتمد والحساب اتعمل', data: c.id }
      })
    },
    rejectReg: (id: string, reason: string, mode: 'reject' | 'correction'): Result => {
      const st = cur(); const r = st.regRequests.find((x) => x.id === id); if (!r) return { ok: false, msg: 'الطلب مش موجود' }
      if (r.status !== 'pending') return { ok: false, msg: 'الطلب مش مستني اعتماد' }
      if (!O.canApproveReg(st, st.userId, r.data.classId)) return { ok: false, msg: 'القرار للمسؤول عن الفصل أو أمين الأسرة' }
      if (reason.trim().length < 3) return { ok: false, msg: mode === 'reject' ? 'اكتب سبب الرفض' : 'اكتب المطلوب تصحيحه' }
      return mut((d) => { const x = d.regRequests.find((y) => y.id === id)!; x.status = mode === 'reject' ? 'rejected' : 'correction'; x.history.unshift({ at: nowISO(), by: d.userId, what: mode === 'reject' ? 'اترفض' : 'رجع للتصحيح', note: reason })
        notify(d, x.by, { title: mode === 'reject' ? 'طلب التسجيل اترفض' : 'طلب التسجيل محتاج تصحيح', body: `${x.data.name}: ${reason}`, kind: 'system', route: 'k-reg' })
        audit(d, mode === 'reject' ? 'رفض تسجيل مخدوم' : 'إرجاع طلب تسجيل', `${x.data.name} — ${reason}`); return { ok: true, msg: mode === 'reject' ? 'اترفض' : 'رجع للخادم للتصحيح' } })
    },
    resubmitReg: (id: string, data: RegRequest['data']): Result => {
      const st = cur(); const r = st.regRequests.find((x) => x.id === id); if (!r) return { ok: false, msg: 'الطلب مش موجود' }
      if (r.by !== st.userId && !O.canApproveReg(st, st.userId, r.data.classId)) return { ok: false, msg: 'التعديل لصاحب الطلب' }
      if (!['correction', 'draft'].includes(r.status)) return { ok: false, msg: 'الطلب مش محتاج تصحيح' }
      if (!R.scopeOf(st, st.userId).classes.includes(data.classId)) return { ok: false, msg: 'الفصل ده مش ضمن تعييناتك' }
      const err = validateData(st, data, id); if (err) return { ok: false, msg: err }
      return mut((d) => { const x = d.regRequests.find((y) => y.id === id)!; x.data = { ...data, name: data.name.trim() }; x.status = 'pending'; x.history.unshift({ at: nowISO(), by: d.userId, what: 'اتعدّل واتبعت تاني' }); notifyApprovers(d, x, 'طلب تسجيل اتعدّل'); return { ok: true, msg: 'اتبعت تاني للاعتماد' } })
    },
    showRegCreds: (id: string): Result => {
      const st = cur(); const r = st.regRequests.find((x) => x.id === id)
      if (!r?.creds) return { ok: false, msg: 'مفيش بيانات دخول للطلب ده' }
      if (r.by !== st.userId && !O.canApproveReg(st, st.userId, r.data.classId)) return { ok: false, msg: 'مش متاح' }
      const m = st.members.find((x) => x.id === r.memberId)
      if (m && !m.mustChange) return { ok: false, msg: 'المخدوم غيّر كلمة السر ودخل. لو نسيها استخدم «إعادة تعيين الدخول»' }
      return mut((d) => { d.pendingCreds = { name: r.data.name, username: r.creds!.username, password: m?.password ?? r.creds!.password, phone: r.data.guardianPhone ?? r.data.phone }; return { ok: true, msg: '' } })
    },
    /* ---------- structure ---------- */
    saveStructure: (familyId: string, next: FamilyStructure, confirmPlan = false): Result => {
      const st = cur()
      if (!hasPerm(st, 'struct.manage', { familyId }) || !famScope(st, familyId)) return { ok: false, msg: 'إعدادات هيكل الأسرة لأمين الأسرة أو أمين عام الخدمة' }
      const imp = structImpact(st, familyId, next)
      if (imp.needsPlan && !confirmPlan) return { ok: false, msg: 'إلغاء الفصول محتاج تأكيد خطة النقل', data: { needsPlan: true } }
      if (next.attWindowHours < 1 || next.attWindowHours > 720) return { ok: false, msg: 'مهلة التصحيح من ساعة لـ 30 يوم' }
      for (const k of Object.keys(next.responsible) as (keyof FamilyStructure['responsible'])[]) { const id = next.responsible[k]; if (id && !st.staff.some((s) => s.id === id && s.active)) return { ok: false, msg: 'المسؤول المختار مش متاح' } }
      return mut((d) => {
        const f = d.org.families.find((x) => x.id === familyId)!; const before = O.structOf(d, familyId)
        // disabling optional roles ends their assignments (history kept in the audit)
        if (before.classAdmins && !next.classAdmins) d.classes.filter((c) => c.familyId === familyId && c.adminId).forEach((c) => { audit(d, 'إنهاء تعيين أمين فصل', `${nm(d, c.adminId!)} — ${c.name} (الدور اتقفل في الأسرة)`); c.adminId = undefined })
        if (before.coordinator && !next.coordinator && f.coordinatorId) { audit(d, 'إنهاء تعيين أمين خدام', `${nm(d, f.coordinatorId)} — ${f.name}`); f.coordinatorId = undefined }
        // classes → family-level: move members and servants to the family unit, archive the classes; nothing is deleted
        if (before.useClasses && !next.useClasses) {
          let unit = d.classes.find((c) => c.familyId === familyId && c.implicit)
          if (!unit) { unit = { id: nid('c'), name: f.name, short: 'الأسرة', gender: 'm', familyId, implicit: true }; d.classes.push(unit) }
          const old = d.classes.filter((c) => c.familyId === familyId && !c.implicit && !c.archived)
          d.members.filter((m) => old.some((c) => c.id === m.classId)).forEach((m) => { d.orgHistory.unshift({ id: nid('oh'), personId: m.id, personKind: 'member', kind: 'transfer', fromClass: m.classId, toClass: unit!.id, fromFamily: familyId, toFamily: familyId, effective: h.today().slice(0, 10), reason: 'الأسرة بقت من غير فصول', by: d.userId, at: nowISO(), status: 'done' } as OrgEvent); m.classId = unit!.id })
          d.staff.filter((s) => s.role === 'servant' && (s.assignments ?? []).some((a) => old.some((c) => c.id === a.classId))).forEach((s) => {
            (s.assignments ?? []).forEach((a) => { if (old.some((c) => c.id === a.classId) && !a.to) a.to = R.addDays(h.today().slice(0, 10) + 'T00:00', -1).slice(0, 10) })
            if (!(s.assignments ?? []).some((a) => a.classId === unit!.id && !a.to)) s.assignments = [...(s.assignments ?? []), { id: nid('as'), classId: unit!.id, kind: 'primary', from: h.today().slice(0, 10) }]
            s.classId = unit!.id
          })
          old.forEach((c) => { c.archived = true; c.adminId = undefined })
          audit(d, 'تغيير هيكل الأسرة', `${f.name}: ${old.length} فصل اتأرشف والمخدومين بقوا على الأسرة مباشرة`)
        }
        f.structure = { ...next, responsible: { ...next.responsible } }
        const after = O.structOf(d, familyId)
        // pending registrations follow the new routing automatically; tell the new approvers
        d.regRequests.filter((r) => r.familyId === familyId && r.status === 'pending').forEach((r) => notifyApprovers(d, r, 'طلب تسجيل اتوجّه ليك بعد تغيير الهيكل'))
        audit(d, 'إعدادات الهيكل الإداري', `${f.name}: ${O.structureLabel(before)} ← ${O.structureLabel(after)}، التسجيل ${after.regApproval === 'approval' ? 'باعتماد' : 'مباشر'}، التصحيح ${after.attCorrection}`)
        return { ok: true, msg: 'هيكل الأسرة اتحفظ' }
      })
    },
    setClassAdmin: (classId: string, staffId: string | undefined, reason: string): Result => {
      const st = cur(); const c = st.classes.find((x) => x.id === classId); if (!c) return { ok: false, msg: 'الفصل مش موجود' }
      if (!hasPerm(st, 'org.manage', { classId: c.id }) || !famScope(st, c.familyId)) return { ok: false, msg: 'التعيين لأمين الأسرة أو أمين عام الخدمة' }
      if (!O.structOf(st, c.familyId).classAdmins) return { ok: false, msg: 'دور أمين الفصل مش مفعّل في الأسرة دي' }
      if (staffId && !R.staffClasses(st, staffId).includes(classId)) return { ok: false, msg: 'أمين الفصل لازم يكون خادم في نفس الفصل' }
      if (staffId && O.classesAdministered(st, staffId).some((x) => x !== classId)) return { ok: false, msg: 'أمين الفصل بيبقى على فصل واحد بس' }
      if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      return mut((d) => { const x = d.classes.find((y) => y.id === classId)!; const old = x.adminId; x.adminId = staffId
        if (staffId) notify(d, staffId, { title: 'اتعيّنت أمين فصل', body: x.name + ' — طلبات التسجيل وتصحيحات الحضور هتوصلك.', kind: 'system', route: 's-home' })
        d.regRequests.filter((r) => r.data.classId === classId && r.status === 'pending').forEach((r) => notifyApprovers(d, r, 'طلب تسجيل اتوجّه ليك'))
        audit(d, 'أمين فصل', `${x.name}: ${old ? nm(d, old) : 'من غير'} ← ${staffId ? nm(d, staffId) : 'من غير'} — ${reason}`); return { ok: true, msg: staffId ? 'أمين الفصل اتعيّن والطلبات المستنية اتوجّهتله' : 'أمين الفصل اتشال والطلبات راحت لأمين الأسرة' } })
    },
    setCoordinator: (familyId: string, staffId: string | undefined): Result => {
      const st = cur(); if (!hasPerm(st, 'org.manage', { familyId }) || !famScope(st, familyId)) return { ok: false, msg: 'التعيين لأمين الأسرة أو أمين عام الخدمة' }
      if (!O.structOf(st, familyId).coordinator) return { ok: false, msg: 'دور أمين الخدام مش مفعّل في الأسرة دي' }
      if (staffId && !R.staffClasses(st, staffId).some((c) => R.familyOfClass(st, c) === familyId)) return { ok: false, msg: 'أمين الخدام لازم يكون خادم في الأسرة' }
      return mut((d) => { const f = d.org.families.find((x) => x.id === familyId)!; const old = f.coordinatorId; f.coordinatorId = staffId; audit(d, 'أمين خدام', `${f.name}: ${old ? nm(d, old) : 'من غير'} ← ${staffId ? nm(d, staffId) : 'من غير'}`); if (staffId) notify(d, staffId, { title: 'اتعيّنت أمين خدام', body: f.name, kind: 'system', route: 'k-coord' }); return { ok: true, msg: 'اتحفظ' } })
    },
    requestAssignmentChange: (staffId: string, note: string): Result => {
      const st = cur(); if (!hasPerm(st, 'servants.coordinate')) return { ok: false, msg: 'للأمين الخدام بس' }
      const fams = O.coordinatedFamilies(st, st.userId); const s = st.staff.find((x) => x.id === staffId)
      if (!s || !R.staffClasses(st, staffId).some((c) => fams.includes(R.familyOfClass(st, c)!))) return { ok: false, msg: 'الخادم ده برّه الأسرة اللي بتنسقها' }
      if (note.trim().length < 5) return { ok: false, msg: 'اكتب التغيير المطلوب' }
      return mut((d) => { fams.forEach((f) => d.org.families.find((x) => x.id === f)!.adminIds.forEach((to) => notify(d, to, { title: 'طلب تغيير تعيين خادم', body: `${nm(d, staffId)}: ${note} — من ${nm(d, d.userId)}`, kind: 'system', route: 'a-transfer' }))); audit(d, 'طلب تغيير تعيين', `${nm(d, staffId)} — ${note}`); return { ok: true, msg: 'الطلب اتبعت لأمين الأسرة' } })
    },
    /* ---------- attendance correction ---------- */
    correctAttendance: (attId: string, type: CorrType, payload: { newTime?: string; newSessionId?: string }, reason: string): Result => {
      const st = cur(); const a = st.attendance.find((x) => x.id === attId); if (!a) return { ok: false, msg: 'التسجيل مش موجود' }
      if (reason.trim().length < 3) return { ok: false, msg: 'السبب إجباري' }
      const mode = O.correctionMode(st, st.userId, a, nowISO())
      if (mode.mode === 'deny') return { ok: false, msg: mode.why }
      const perm: Perm = type === 'cancel' || type === 'wrong' ? 'attendance.cancel' : 'attendance.correct'
      const v = validateCorr(st, a, type, payload); if (v) return { ok: false, msg: v }
      if (st.corrections.some((c) => c.attendanceId === attId && c.status === 'pending')) return { ok: false, msg: 'فيه طلب تصحيح مستني للتسجيل ده' }
      if (mode.mode === 'direct' && hasPerm(st, perm, { memberId: a.memberId })) return mut((d) => applyCorr(d, d.attendance.find((x) => x.id === attId)!, type, payload, reason, d.userId, mode.why))
      if (!hasPerm(st, 'attendance.correct.request', { memberId: a.memberId })) return { ok: false, msg: 'التصحيح مش ضمن صلاحياتك' }
      return mut((d) => {
        const c = { id: nid('cr'), attendanceId: attId, memberId: a.memberId, sessionId: a.sessionId, type, newTime: payload.newTime, newSessionId: payload.newSessionId, reason, by: d.userId, at: nowISO(), status: 'pending' as const }
        d.corrections.unshift(c)
        mode.approvers.forEach((to) => notify(d, to, { title: 'طلب تصحيح حضور', body: `${nm(d, a.memberId)} — ${O.CORR_LABEL[type]}: ${reason}`, kind: 'system', route: 'k-att' }))
        audit(d, 'طلب تصحيح حضور', `${nm(d, a.memberId)} — ${O.CORR_LABEL[type]} — لـ${mode.via}`)
        return { ok: true, msg: `${mode.why}. الطلب اتبعت لـ${mode.via}`, data: { request: c.id } }
      })
    },
    decideCorrection: (id: string, approve: boolean, note: string): Result => {
      const st = cur(); const c = st.corrections.find((x) => x.id === id); if (!c || c.status !== 'pending') return { ok: false, msg: 'الطلب مش مستني' }
      const ses = st.sessions.find((x) => x.id === c.sessionId); const classId = ses?.classId ?? ''
      const appr = O.correctionMode(st, st.userId, st.attendance.find((x) => x.id === c.attendanceId)!, nowISO())
      const allowed = (hasPerm(st, 'attendance.correct.approve') && (O.corrApprovers(st, classId).ids.includes(st.userId) || (st.role === 'admin' && appr.mode === 'direct'))) || R.scopeOf(st, st.userId).general
      if (!allowed) return { ok: false, msg: 'الاعتماد للمسؤول عن مراجعة الحضور' }
      if (c.by === st.userId && st.role !== 'admin') return { ok: false, msg: 'مينفعش تعتمد طلبك' }
      if (!approve && note.trim().length < 3) return { ok: false, msg: 'اكتب سبب الرفض' }
      return mut((d) => {
        const x = d.corrections.find((y) => y.id === id)!; x.decidedBy = d.userId; x.decidedAt = nowISO(); x.note = note
        if (!approve) { x.status = 'rejected'; notify(d, x.by, { title: 'طلب تصحيح الحضور اترفض', body: `${nm(d, x.memberId)}: ${note}`, kind: 'system', route: 'k-att' }); audit(d, 'رفض تصحيح حضور', `${nm(d, x.memberId)} — ${note}`); return { ok: true, msg: 'اترفض' } }
        const a = d.attendance.find((y) => y.id === x.attendanceId)!
        const v = validateCorr(d, a, x.type, { newTime: x.newTime, newSessionId: x.newSessionId }); if (v) return { ok: false, msg: v }
        const r = applyCorr(d, a, x.type, { newTime: x.newTime, newSessionId: x.newSessionId }, x.reason, x.by, 'باعتماد ' + nm(d, d.userId))
        x.status = 'applied'; notify(d, x.by, { title: 'طلب تصحيح الحضور اتنفذ', body: nm(d, x.memberId), kind: 'system', route: 'k-att' })
        return r
      })
    },
    resolveReconcile: (id: string, mode: 'apply' | 'waive', note: string): Result => {
      const st = cur(); const r = st.reconciles.find((x) => x.id === id); if (!r || r.status !== 'open') return { ok: false, msg: 'مفيش تسوية مفتوحة' }
      const classId = st.members.find((m) => m.id === r.memberId)?.classId ?? ''
      if (st.role !== 'admin' || !R.memberInScope(st, st.userId, r.memberId)) return { ok: false, msg: 'التسوية لأمين الأسرة أو أمين عام الخدمة' }
      void classId
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب قرار التسوية' }
      if (mode === 'waive' && !R.scopeOf(st, st.userId).general && !hasPerm(st, 'reconcile.waive', { memberId: st.reconciles.find((x) => x.id === id)?.memberId })) return { ok: false, msg: 'التنازل النهائي عن فرق مالي لأمين عام الخدمة أو لحد معاه صلاحية مالية مفوّضة — ابعت «طلب تنازل»' }
      return mut((d) => {
        const x = d.reconciles.find((y) => y.id === id)!; const left = x.amount - x.applied
        if (mode === 'apply') {
          const avail = R.wallet(d.ledger, d.withdrawals, x.memberId).available; const take = Math.min(left, Math.max(0, avail))
          if (take <= 0) return { ok: false, msg: 'الرصيد المتاح لسه صفر. سيبها مفتوحة أو اعمل تنازل بقرار' }
          addTx(d, { memberId: x.memberId, at: nowISO(), item: 'reversal', amount: -take, kind: 'reversal', by: d.userId, source: 'تسوية تصحيح حضور: ' + note, ref: x.txId }); x.applied += take
          if (x.applied >= x.amount) { x.status = 'resolved'; x.resolution = 'اتخصمت بالكامل'; x.resolvedBy = d.userId; x.resolvedAt = nowISO() }
          audit(d, 'تسوية تصحيح حضور', `${nm(d, x.memberId)} — اتخصم ${take}${x.status === 'open' ? `، فاضل ${x.amount - x.applied}` : ''} — ${note}`)
          return { ok: true, msg: x.status === 'resolved' ? 'التسوية خلصت' : `اتخصم ${take} وفاضل ${x.amount - x.applied}` }
        }
        x.status = 'resolved'; x.resolution = 'تنازل بقرار: ' + note; x.resolvedBy = d.userId; x.resolvedAt = nowISO()
        audit(d, 'تنازل عن فرق تصحيح', `${nm(d, x.memberId)} — ${left} توكن — ${note}`, true)
        return { ok: true, msg: 'اتقفلت التسوية بتنازل مسجّل' }
      })
    },
    /* ---------- custom responsibilities ---------- */
    saveCustomResp: (def: CustomResp): Result => {
      const st = cur(); if (!R.scopeOf(st, st.userId).general) return { ok: false, msg: 'المسؤوليات المخصصة لأمين عام الخدمة' }
      if (def.label.trim().length < 3) return { ok: false, msg: 'اكتب اسم المسؤولية' }
      if (!def.perms.length) return { ok: false, msg: 'اختار صلاحية واحدة على الأقل' }
      const bad = def.perms.filter(isProtected); if (bad.length) return { ok: false, msg: 'فيه صلاحيات محمية مينفعش تتحط في مسؤولية' }
      return mut((d) => { const list = d.config.customResp ?? []; const i = list.findIndex((x) => x.id === def.id); const x = { ...def, label: def.label.trim(), id: def.id || 'cr-' + nid('') }; if (i >= 0) list[i] = x; else list.push(x); d.config.customResp = list; audit(d, 'مسؤولية مخصصة', `${x.label}: ${x.perms.length} صلاحية${x.active ? '' : ' (موقوفة)'}`); return { ok: true, msg: 'اتحفظت', data: x.id } })
    },
  }

  function validateCorr(st: State, a: Attendance, type: CorrType, p: { newTime?: string; newSessionId?: string }): string {
    if (a.status === 'cancelled') return 'التسجيل ده اتلغى قبل كده'
    const ses = st.sessions.find((x) => x.id === a.sessionId)
    if (type === 'time') { if (!p.newTime || !/^\d{2}:\d{2}$/.test(p.newTime)) return 'اختار الوقت الصح'; if (ses && (p.newTime < ses.start || p.newTime > ses.end)) return `الوقت لازم يكون بين ${ses.start} و${ses.end}`; if (p.newTime === a.at.slice(11, 16)) return 'نفس الوقت' }
    if (type === 'activity') { const t = st.sessions.find((x) => x.id === p.newSessionId); if (!t || t.id === a.sessionId) return 'اختار الجلسة الصح'; if (t.classId !== ses?.classId) return 'الجلسة لازم تكون لنفس الفصل'; if (st.attendance.some((x) => x.sessionId === t.id && x.memberId === a.memberId && x.status !== 'cancelled')) return 'المخدوم متسجل في الجلسة دي فعلًا' }
    return ''
  }
  /** reverse one exact transaction without creating a negative available balance; the rest goes to reconciliation */
  /** attendance corrections use the shared financial correction engine (engine/fin.ts) */
  function reverseExact(d: State, a: Attendance, txId: string | undefined, why: string, actor: string): { reversed: number; open: number; missing: boolean; dup: boolean } {
    let id = txId
    if (!id && a.tokens) id = d.ledger.find((x) => x.memberId === a.memberId && x.at === a.at && x.amount === a.tokens && x.kind === 'earn' && !x.reversedBy)?.id
    if (!id) { if (a.tokens) { d.reconciles.unshift({ id: nid('rc'), memberId: a.memberId, attendanceId: a.id, amount: a.tokens, applied: 0, status: 'open', why: 'مش لاقيين حركة التوكن الأصلية — محتاجة مراجعة يدوية', at: nowISO(), by: actor }); return { reversed: 0, open: a.tokens, missing: true, dup: false } } return { reversed: 0, open: 0, missing: true, dup: false } }
    const r = F.reverseExact(d, id, why, actor, { attendanceId: a.id, source: 'تصحيح حضور' })
    return { reversed: r.reversed, open: r.open, missing: r.missing, dup: r.dup }
  }

  function applyCorr(d: State, a: Attendance, type: CorrType, p: { newTime?: string; newSessionId?: string }, reason: string, by: string, via: string): Result {
    const m = d.members.find((x) => x.id === a.memberId)!; const ses = d.sessions.find((x) => x.id === a.sessionId)!
    const today = h.today().slice(0, 10)
    const oldDesc = `${ses.title} ${R.fmtDate(ses.date)} ${a.at.slice(11, 16)} (${a.tokens} توكن)`
    const clearBit = (sessionType: string, date: string) => {
      const bit = R.SESSION_BIT[sessionType]; if (!bit) return
      const idx = O.weekIndex(m.weeks.length, date, today); if (idx < 0 || idx >= m.weeks.length) return
      const other = d.attendance.some((x) => x.id !== a.id && x.status !== 'cancelled' && x.memberId === m.id && d.sessions.find((s) => s.id === x.sessionId)?.type === sessionType && O.weekIndex(m.weeks.length, d.sessions.find((s) => s.id === x.sessionId)!.date, today) === idx)
      if (!other) m.weeks[idx] &= ~bit
    }
    const setBit = (sessionType: string, date: string) => { const bit = R.SESSION_BIT[sessionType]; const idx = O.weekIndex(m.weeks.length, date, today); if (bit && idx >= 0 && idx < m.weeks.length) m.weeks[idx] |= bit }
    let rev = { reversed: 0, open: 0, missing: false, dup: false }; let added = 0; let newDesc = ''
    const why = `تصحيح حضور (${O.CORR_LABEL[type]}): ${reason}`
    if (type === 'cancel' || type === 'wrong') {
      rev = reverseExact(d, a, a.txId, why, d.userId)
      if (rev.dup) return { ok: false, msg: 'التوكن بتاعة التسجيل ده اتعكست قبل كده' }
      a.status = 'cancelled'; clearBit(ses.type, ses.date)
      // the streak bonus earned with this attendance no longer stands if the week stopped counting
      const idx = O.weekIndex(m.weeks.length, ses.date, today)
      if (a.bonusTxIds?.length && idx >= 0 && !R.weekCounted(m.weeks[idx])) a.bonusTxIds.forEach((bid) => { const r2 = reverseExact(d, { ...a, tokens: 0 }, bid, why + ' — بونص السلسلة', d.userId); rev.reversed += r2.reversed; rev.open += r2.open })
      newDesc = 'اتلغى'
    } else if (type === 'time') {
      const key0 = (d.ledger.find((x) => x.id === a.txId)?.item ?? (ses.type === 'meeting' ? R.meetingKey(a.at.slice(11, 16), { ...d.config, meetingCutoff: R.cfgFor(d, ses.classId, 'meetingCutoff') }) : ses.type)) as ActivityKey
      const key1 = (ses.type === 'meeting' ? R.meetingKey(p.newTime!, { ...d.config, meetingCutoff: R.cfgFor(d, ses.classId, 'meetingCutoff') }) : key0) as ActivityKey
      if (key1 !== key0 && a.tokens) {
        rev = reverseExact(d, a, a.txId, why, d.userId); if (rev.dup) return { ok: false, msg: 'التوكن بتاعة التسجيل ده اتعكست قبل كده' }
        added = TR.amountFor(d, key1, m.classId, a.at).amount; a.txId = addTx(d, { memberId: m.id, at: a.at.slice(0, 11) + p.newTime, item: key1, amount: added, kind: 'earn', by: d.userId, source: 'تصحيح وقت — ' + R.ACTIVITY[key1].label, note: reason }).id; a.tokens = added
      }
      a.at = a.at.slice(0, 11) + p.newTime; newDesc = `الوقت ${p.newTime}${key1 !== key0 ? ` (${R.ACTIVITY[key1].label})` : ''}`
    } else {
      const t = d.sessions.find((x) => x.id === p.newSessionId)!
      if (a.tokens) { rev = reverseExact(d, a, a.txId, why, d.userId); if (rev.dup) return { ok: false, msg: 'التوكن بتاعة التسجيل ده اتعكست قبل كده' } }
      clearBit(ses.type, ses.date)
      const key = (t.type === 'meeting' ? R.meetingKey(a.at.slice(11, 16), { ...d.config, meetingCutoff: R.cfgFor(d, t.classId, 'meetingCutoff') }) : t.type === 'event' ? 'conference' : t.type) as ActivityKey
      const dupWeek = d.attendance.some((x) => x.id !== a.id && x.status !== 'cancelled' && x.memberId === m.id && d.sessions.find((s) => s.id === x.sessionId)?.type === t.type && O.weekIndex(m.weeks.length, d.sessions.find((s) => s.id === x.sessionId)!.date, today) === O.weekIndex(m.weeks.length, t.date, today))
      added = dupWeek ? 0 : TR.amountFor(d, key, d.members.find((x) => x.id === a.memberId)?.classId, a.at).amount
      a.sessionId = t.id; a.at = t.date + 'T' + a.at.slice(11, 16); a.tokens = added; a.txId = added ? addTx(d, { memberId: m.id, at: a.at, item: key, amount: added, kind: 'earn', by: d.userId, source: 'تصحيح نوع النشاط — ' + R.ACTIVITY[key].label, note: reason }).id : undefined
      setBit(t.type, t.date); newDesc = `${t.title} ${R.fmtDate(t.date)}`
    }
    a.corrections = [...(a.corrections ?? []), { at: nowISO(), by: d.userId, type, reason, old: oldDesc, new: newDesc, via: by !== d.userId ? `طلب ${nm(d, by)} — ${via}` : via }]
    // attendance-based eligibility of pending bookings may have changed
    let flagged = 0
    d.bookings.filter((b) => b.memberId === m.id && ['pending_payment', 'partially_paid', 'waitlisted'].includes(b.status) && !b.decision?.attendanceExempt).forEach((b) => { const e = d.events.find((x) => x.id === b.eventId); if (e?.cond.on && !R.eligibility(m, e).ok) { b.flag = 'الحضور اتصحح — شرط الحضور محتاج مراجعة'; flagged++ } })
    notify(d, m.id, { title: 'تسجيل حضور اتصحح', body: `${ses.title} ${R.fmtDate(ses.date)}${rev.reversed ? ` — اتعكس ${rev.reversed} توكن` : ''}${added ? ` — اتضاف ${added} توكن` : ''}`, kind: 'token', route: 'm-wallet' })
    if (a.by !== d.userId && d.staff.some((s) => s.id === a.by)) notify(d, a.by, { title: 'تسجيل حضور عملته اتصحح', body: `${m.name} — ${O.CORR_LABEL[type]}`, kind: 'system', route: 'k-att' })
    audit(d, 'تصحيح حضور', `${m.name} — ${O.CORR_LABEL[type]} — ${oldDesc} ← ${newDesc} — ${reason}${rev.open ? ` — ${rev.open} توكن محتاجة تسوية` : ''}${flagged ? ` — ${flagged} حجز محتاج مراجعة` : ''}`, rev.open > 0)
    return { ok: true, msg: `اتصحح${rev.reversed ? ` واتعكس ${rev.reversed} توكن` : ''}${added ? ` واتضاف ${added}` : ''}${rev.open ? ` — ${rev.open} توكن محتاجة تسوية من أمين الأسرة` : ''}`, data: { reversed: rev.reversed, open: rev.open, added } }
  }
}
export type OrgActions = ReturnType<typeof orgActions>

/* Dynamic family structure, registration routing and attendance-correction policy. Pure functions shared by store and screens. */
import type { State, FamilyStructure, Attendance, RegRequest } from '../types'
import * as R from './rules'

export const DEFAULT_STRUCTURE: FamilyStructure = {
  useClasses: true, classAdmins: false, coordinator: false, multiAssign: true,
  regApproval: 'approval', attCorrection: 'direct', attOwnOnly: true, attWindowHours: 48, attAfterClose: 'family_admin',
  responsible: {},
}
export function structOf(st: State, familyId: string | undefined): FamilyStructure {
  const f = st.org.families.find((x) => x.id === familyId)
  return { ...DEFAULT_STRUCTURE, ...(f?.structure ?? {}), responsible: { ...(f?.structure?.responsible ?? {}) } }
}
export const structOfClass = (st: State, classId: string) => structOf(st, R.familyOfClass(st, classId))
export function structureLabel(s: FamilyStructure) {
  if (!s.useClasses) return 'من غير فصول' + (s.coordinator ? ' + أمين خدام' : '')
  return (s.classAdmins ? 'فصول بأمناء فصول' : 'فصول من غير أمناء') + (s.coordinator ? ' + أمين خدام' : '')
}
const active = (st: State, id?: string) => !!id && !!st.staff.find((x) => x.id === id && x.active)

/** أمين الفصل of a class, only when the family enables the role and the person is still active and assigned */
export function classAdminOf(st: State, classId: string): string | undefined {
  const c = st.classes.find((x) => x.id === classId)
  if (!c?.adminId || !structOf(st, c.familyId).classAdmins) return undefined
  return active(st, c.adminId) && R.staffClasses(st, c.adminId).includes(classId) ? c.adminId : undefined
}
export function classesAdministered(st: State, staffId: string) { return st.classes.filter((c) => !c.archived && classAdminOf(st, c.id) === staffId).map((c) => c.id) }
export function coordinatedFamilies(st: State, staffId: string) { return st.org.families.filter((f) => !f.archived && f.coordinatorId === staffId && structOf(st, f.id).coordinator && active(st, staffId)).map((f) => f.id) }
/** responsibilities a staff member holds through the structure (not stored on the account) */
export function derivedResp(st: State, staffId: string): string[] {
  const out: string[] = []
  if (classesAdministered(st, staffId).length) out.push('class_admin')
  if (coordinatedFamilies(st, staffId).length) out.push('coordinator')
  return out
}
const familyAdmins = (st: State, familyId?: string) => {
  const f = st.org.families.find((x) => x.id === familyId)
  const ids = (f?.adminIds ?? []).filter((id) => active(st, id))
  return ids.length ? ids : st.staff.filter((x) => x.active && x.general).map((x) => x.id)
}

/* ---------- member registration ---------- */
export function regRequired(st: State, classId: string) { return structOfClass(st, classId).regApproval === 'approval' }
/** who approves a registration right now (dynamic: changing the class admin reroutes pending requests automatically) */
export function regApprovers(st: State, classId: string): { ids: string[]; via: string } {
  const fam = R.familyOfClass(st, classId); const s = structOf(st, fam)
  const ca = classAdminOf(st, classId)
  if (ca) return { ids: [ca], via: 'أمين الفصل' }
  if (s.responsible.regBackup && active(st, s.responsible.regBackup)) return { ids: [s.responsible.regBackup], via: 'المسؤول البديل' }
  return { ids: familyAdmins(st, fam), via: 'أمين الأسرة' }
}
export function canApproveReg(st: State, userId: string, classId: string) {
  const sc = R.scopeOf(st, userId)
  if (sc.general) return true
  const fam = R.familyOfClass(st, classId)
  if (st.staff.find((x) => x.id === userId)?.role === 'admin' && fam && sc.families.includes(fam)) return true
  return regApprovers(st, classId).ids.includes(userId)
}
const norm = (s: string) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim()
/** possible duplicates: same normalized name in the family, or the same personal mobile. A shared guardian phone is NOT a duplicate. */
export function possibleDuplicates(st: State, data: RegRequest['data'], exceptRegId?: string) {
  const fam = R.familyOfClass(st, data.classId); const n = norm(data.name)
  const members = st.members.filter((m) => R.familyOfClass(st, m.classId) === fam && (norm(m.name) === n || (!!data.phone && m.phone === data.phone)))
  const regs = st.regRequests.filter((r) => r.id !== exceptRegId && ['pending', 'correction'].includes(r.status) && r.familyId === fam && (norm(r.data.name) === n || (!!data.phone && r.data.phone === data.phone)))
  return { members, regs }
}
export const REG_LABEL: Record<RegRequest['status'], string> = { draft: 'مسودة', pending: 'مستني اعتماد', correction: 'محتاج تصحيح', approved: 'اتعتمد', rejected: 'اترفض', activated: 'الحساب اتفعّل' }
export const REG_TONE: Record<RegRequest['status'], 'mute' | 'warn' | 'gold' | 'ok' | 'err' | 'info'> = { draft: 'mute', pending: 'warn', correction: 'gold', approved: 'info', rejected: 'err', activated: 'ok' }

/* ---------- attendance correction ---------- */
export const CORR_LABEL: Record<string, string> = { cancel: 'إلغاء حضور اتسجل بالغلط', time: 'تعديل وقت الحضور', activity: 'تصحيح نوع النشاط', wrong: 'تصحيح تسجيل غير صحيح' }
export function corrApprovers(st: State, classId: string): { ids: string[]; via: string } {
  const s = structOfClass(st, classId)
  if (s.attCorrection === 'class_admin') { const ca = classAdminOf(st, classId); if (ca) return { ids: [ca], via: 'أمين الفصل' } }
  if (s.responsible.attendanceReview && active(st, s.responsible.attendanceReview) && s.attCorrection !== 'family_admin') return { ids: [s.responsible.attendanceReview], via: 'مسؤول مراجعة الحضور' }
  return { ids: familyAdmins(st, R.familyOfClass(st, classId)), via: 'أمين الأسرة' }
}
/** can this person correct directly, only request, or neither — with the reason in plain Arabic */
export function correctionMode(st: State, userId: string, a: Attendance, now: string): { mode: 'direct' | 'request' | 'deny'; why: string; approvers: string[]; via: string } {
  const ses = st.sessions.find((x) => x.id === a.sessionId)
  const classId = ses?.classId ?? st.members.find((m) => m.id === a.memberId)?.classId ?? ''
  const appr = corrApprovers(st, classId)
  const u = st.staff.find((x) => x.id === userId)
  if (!u || st.role === 'member') return { mode: 'deny', why: 'التصحيح للخدام والأمناء', approvers: [], via: '' }
  if (a.status === 'cancelled') return { mode: 'deny', why: 'التسجيل ده اتلغى قبل كده', approvers: [], via: '' }
  const sc = R.scopeOf(st, userId)
  if (!sc.all && !sc.classes.includes(classId)) return { mode: 'deny', why: 'الجلسة دي برّه فصولك', approvers: [], via: '' }
  const s = structOfClass(st, classId)
  const famAdmin = u.role === 'admin'
  if (famAdmin) return { mode: 'direct', why: 'أمين الأسرة', approvers: appr.ids, via: appr.via }
  const closed = ses?.status === 'closed'
  const isCA = classAdminOf(st, classId) === userId
  if (closed && s.attAfterClose === 'family_admin') return { mode: 'request', why: 'الجلسة اتقفلت — التصحيح محتاج اعتماد أمين الأسرة', approvers: familyAdminsPublic(st, classId), via: 'أمين الأسرة' }
  if (isCA && s.attCorrection !== 'family_admin') return { mode: 'direct', why: 'أمين الفصل', approvers: appr.ids, via: appr.via }
  if (s.attCorrection !== 'direct') return { mode: 'request', why: `التصحيح محتاج اعتماد ${appr.via}`, approvers: appr.ids, via: appr.via }
  if (s.attOwnOnly && a.by !== userId) return { mode: 'request', why: 'التسجيل ده عمله خادم تاني — هيتبعت طلب', approvers: appr.ids, via: appr.via }
  const hours = (Date.parse(now) - Date.parse(a.at)) / 3600000
  if (hours > s.attWindowHours) return { mode: 'request', why: `عدّى أكتر من ${s.attWindowHours} ساعة على التسجيل`, approvers: appr.ids, via: appr.via }
  return { mode: 'direct', why: 'خادم الفصل في المهلة المسموحة', approvers: appr.ids, via: appr.via }
}
export function familyAdminsPublic(st: State, classId: string) { return familyAdmins(st, R.familyOfClass(st, classId)) }
export const liveAttendance = (st: State) => st.attendance.filter((a) => a.status !== 'cancelled')
/** index in member.weeks (last = current week, weeks start Saturday) */
export function weekIndex(weeksLen: number, date: string, today: string) {
  const ws = (d: string) => { const x = new Date(d.slice(0, 10) + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 1) % 7)); return x.getTime() }
  const diff = Math.round((ws(today) - ws(date)) / (7 * 86400000))
  return weeksLen - 1 - diff
}

// test hook: lets automated checks run the real routing and correction policy in the browser
;(globalThis as unknown as { __tokenOrg: unknown }).__tokenOrg = { correctionMode, regApprovers, possibleDuplicates, canApproveReg, structOf, classAdminOf, eligibility: R.eligibility }

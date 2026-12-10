/* 0.15 Super Admin & organization management — pure helpers.
   Church → Service → (optional families) → classes. A service that works without families keeps one hidden
   family («implicitSvc») so every existing family-scoped rule, screen and permission keeps working unchanged.
   Feature switches inherit church → service → family → class; switching a feature off hides and blocks it
   but never deletes its data, and switching it on again brings the same data and settings back. */
import type { State, Church, Service, FeatureKey, FeatureMap, Family, Staff } from '../types'
import { PERMS, SUPER_PERMS } from './perm'
import * as R from './rules'

export const FEATURES: { key: FeatureKey; label: string; group: string; needs?: FeatureKey }[] = [
  { key: 'attendance', label: 'الحضور', group: 'الحضور والرعاية' },
  { key: 'qr', label: 'الحضور بالـ QR', group: 'الحضور والرعاية', needs: 'attendance' },
  { key: 'followup', label: 'الافتقاد', group: 'الحضور والرعاية' },
  { key: 'visits', label: 'الزيارات الرعوية', group: 'الحضور والرعاية' },
  { key: 'events', label: 'الرحلات والأحداث', group: 'الأنشطة والتوكن' },
  { key: 'tokens', label: 'نظام TOKEN', group: 'الأنشطة والتوكن' },
  { key: 'wallet', label: 'المحفظة', group: 'الأنشطة والتوكن', needs: 'tokens' },
  { key: 'daily', label: 'المسابقة اليومية', group: 'المسابقات' },
  { key: 'live', label: 'TOKEN Live', group: 'المسابقات' },
  { key: 'teams', label: 'TOKEN Teams', group: 'المسابقات', needs: 'live' },
  { key: 'bank', label: 'بنك الأسئلة', group: 'المسابقات' },
  { key: 'practice', label: 'التدريب والمراجعة', group: 'المسابقات' },
  { key: 'plans', label: 'خطط قراءة الكتاب المقدس', group: 'المحتوى الروحي' },
  { key: 'notifications', label: 'الإشعارات', group: 'التواصل والبيانات' },
  { key: 'invites', label: 'الدعوات والواتساب', group: 'التواصل والبيانات' },
  { key: 'reports', label: 'التقارير', group: 'التواصل والبيانات' },
  { key: 'importExport', label: 'الاستيراد والتصدير', group: 'التواصل والبيانات' },
]
export const FEATURE_LABEL = Object.fromEntries(FEATURES.map((f) => [f.key, f.label])) as Record<FeatureKey, string>
export const COMP_FEATURES: FeatureKey[] = ['daily', 'live', 'teams', 'bank', 'practice']

export const churchesOf = (st: State): Church[] => st.churches ?? []
export const servicesOf = (st: State): Service[] => st.services ?? []
export const churchById = (st: State, id?: string) => churchesOf(st).find((c) => c.id === id)
export const serviceById = (st: State, id?: string) => servicesOf(st).find((s) => s.id === id)
export const familiesOfService = (st: State, serviceId: string) => st.org.families.filter((f) => f.serviceId === serviceId)
export const visibleFamilies = (st: State, serviceId: string) => familiesOfService(st, serviceId).filter((f) => !f.implicitSvc)
export const classesOfService = (st: State, serviceId: string) => { const fs = familiesOfService(st, serviceId).map((f) => f.id); return st.classes.filter((c) => fs.includes(c.familyId) && !c.implicit) }
export const servicesOfChurch = (st: State, churchId: string) => servicesOf(st).filter((s) => s.churchId === churchId)
export const implicitFamily = (st: State, serviceId: string) => st.org.families.find((f) => f.serviceId === serviceId && f.implicitSvc)
/** the service admins: for a service without families they are the admins of its hidden family */
export function serviceAdmins(st: State, sv: Service): string[] { return sv.structure === 'direct' ? implicitFamily(st, sv.id)?.adminIds ?? [] : sv.adminIds }
export const churchName = (st: State, id?: string) => churchById(st, id)?.name ?? (id === R.DEFAULT_CHURCH ? st.org.church.name : '—')
export const nameOf = (st: State, id?: string) => st.staff.find((x) => x.id === id)?.name ?? st.members.find((x) => x.id === id)?.name ?? '—'

/** General Admins of a church (an admin account flagged general, of that church) */
export const generalAdminsOf = (st: State, churchId: string) => st.staff.filter((x) => x.role === 'admin' && x.general && x.active && R.churchOfStaff(st, x.id) === churchId)

/* ---------- features ---------- */
export interface FeatureCtx { classId?: string; familyId?: string; serviceId?: string; churchId?: string }
export interface FeatureSrc { on: boolean; level: 'class' | 'family' | 'service' | 'church' | 'default' | 'needs'; name: string; explicit?: boolean }
const pick = (m: FeatureMap | undefined, k: FeatureKey) => (m && typeof m[k] === 'boolean' ? m[k] : undefined)
function resolveCtx(st: State, ctx: FeatureCtx) {
  const cls = ctx.classId ? st.classes.find((c) => c.id === ctx.classId) : undefined
  const familyId = ctx.familyId ?? cls?.familyId
  const fam = st.org.families.find((f) => f.id === familyId)
  const serviceId = ctx.serviceId ?? fam?.serviceId
  const svc = serviceById(st, serviceId)
  const churchId = ctx.churchId ?? svc?.churchId ?? (fam ? R.churchOfFamily(st, fam.id) : undefined)
  return { cls, fam, svc, church: churchById(st, churchId) }
}
export function featureSrc(st: State, key: FeatureKey, ctx: FeatureCtx): FeatureSrc {
  const { cls, fam, svc, church } = resolveCtx(st, ctx)
  const dep = FEATURES.find((f) => f.key === key)?.needs
  if (dep && !featureSrc(st, dep, ctx).on) return { on: false, level: 'needs', name: FEATURE_LABEL[dep] }
  const levels: [FeatureSrc['level'], boolean | undefined, string][] = [
    ['class', pick(cls?.features, key), cls?.name ?? ''],
    ['family', fam?.implicitSvc ? undefined : pick(fam?.features, key), fam?.name ?? ''],
    ['service', pick(svc?.features, key), svc?.name ?? ''],
    ['church', pick(church?.features, key), church?.name ?? ''],
  ]
  for (const [level, v, name] of levels) if (v !== undefined) return { on: v, level, name, explicit: true }
  return { on: true, level: 'default', name: 'الافتراضي' }
}
export const featureOn = (st: State, key: FeatureKey, ctx: FeatureCtx) => featureSrc(st, key, ctx).on
/** for a signed-in person: is the feature on in at least one place of their scope? (navigation) */
export function featureInScope(st: State, userId: string, key: FeatureKey): boolean {
  const m = st.members.find((x) => x.id === userId)
  if (m && st.role === 'member') return featureOn(st, key, { classId: m.classId })
  const sc = R.scopeOf(st, userId)
  if (sc.super) return true
  if (sc.classes.length) return sc.classes.some((c) => featureOn(st, key, { classId: c }))
  if (sc.families.length) return sc.families.some((f) => featureOn(st, key, { familyId: f }))
  return true
}
/** route → feature (hidden when the feature is off everywhere in the user's scope) */
export const ROUTE_FEATURES: Record<string, FeatureKey> = {
  'm-qr': 'qr', 'm-wallet': 'wallet', 'm-withdraw': 'wallet', 'm-events': 'events', 'm-event': 'events', 'm-plans': 'plans', 'm-practice': 'practice', 'm-practice-history': 'practice', 'm-live': 'live', 'm-live-join': 'live', 'c-live-screen': 'live', 'm-comp': 'daily', 'm-comps': 'daily', 'c-live': 'live', 'c-live-edit': 'live', 'c-live-host': 'live', 'c-live-split': 'live', 'c-edit': 'daily', 'c-cal': 'daily',
  's-attend': 'attendance', 's-follow': 'followup', 's-bookings': 'events', 'k-visit': 'visits', 'k-plans': 'plans', 'k-invites': 'invites', 'k-export': 'importExport', 'k-data': 'importExport',
  'a-events': 'events', 'a-event': 'events', 'a-bookings': 'events', 'a-reports': 'reports', 'c-bank': 'bank', 'c-import': 'bank',
}

/* ---------- administrative completeness & dashboard ---------- */
export function serviceIssues(st: State, sv: Service): string[] {
  const out: string[] = []
  if (sv.status === 'draft') out.push('مسودة لسه ما اتفعّلتش')
  if (!serviceAdmins(st, sv).length) out.push('من غير أمين خدمة')
  if (sv.structure === 'families') { const fs = visibleFamilies(st, sv.id).filter((f) => !f.archived); if (!fs.length) out.push('من غير أسر'); fs.filter((f) => !f.adminIds.length).forEach((f) => out.push(`${f.name} من غير أمين`)) }
  if (sv.status !== 'draft' && !classesOfService(st, sv.id).filter((c) => !c.archived).length) out.push('من غير فصول')
  return out
}
export function dashboardCounts(st: State) {
  const ch = churchesOf(st).filter((c) => c.status !== 'archived')
  const sv = servicesOf(st).filter((s) => s.status !== 'archived')
  const fams = st.org.families.filter((f) => !f.archived && !f.implicitSvc)
  const cls = st.classes.filter((c) => !c.archived && !c.implicit)
  const svcAdmins = new Set(sv.flatMap((s) => [...serviceAdmins(st, s), ...(s.deputyId ? [s.deputyId] : [])]))
  const famAdmins = new Set(fams.flatMap((f) => f.adminIds))
  const clsAdmins = new Set(cls.map((c) => c.adminId).filter(Boolean))
  const staff = st.staff.filter((x) => x.role !== 'super')
  const people = [...staff, ...st.members]
  const notActivated = people.filter((p) => p.active && p.mustChange && !p.lastLoginAt).length
  return {
    churches: ch.length, services: sv.length, families: fams.length, classes: cls.length,
    serviceAdmins: svcAdmins.size, familyAdmins: famAdmins.size, classAdmins: clsAdmins.size,
    servants: staff.filter((x) => x.role === 'servant' && x.active).length, members: st.members.filter((m) => m.active).length,
    active: people.filter((p) => p.active && !p.suspended).length, suspended: people.filter((p) => p.suspended || !p.active).length, notActivated,
    incomplete: sv.filter((s) => serviceIssues(st, s).length),
  }
}

/* ---------- 0.15 migration (and fresh seed) ---------- */
export const SUPER_DEMO_ID = 'z1'
export function superAdminSeed(today: string): Staff { return { id: SUPER_DEMO_ID, name: 'مدير النظام', role: 'super', hue: 330, username: 'superadmin', password: '1234', mustChange: false, active: true, photo: 'gen:avatar:m:z1', since: today } }
/** additive and idempotent: the current church, its families (each becomes a service without families), every account,
 *  wallet, competition, attendance record and consent stay exactly as they were. */
export function applyOrg15(s: State): State {
  const done = new Set(s.migrations ?? [])
  if (done.has('v15-org') && s.churches && s.services) return s
  const today = R.localISO(new Date()).slice(0, 10)
  const churches: Church[] = s.churches?.length ? s.churches : [{ id: R.DEFAULT_CHURCH, name: s.org.church.name, place: s.org.church.place, logo: s.org.church.logo, cover: s.org.church.cover, loc: s.org.church.loc, status: 'active', createdAt: today, by: 'system' }]
  const services: Service[] = [...(s.services ?? [])]
  const families: Family[] = s.org.families.map((f) => {
    if (f.serviceId) return f
    const id = 'sv-' + f.id
    if (!services.some((x) => x.id === id)) services.push({ id, churchId: R.DEFAULT_CHURCH, name: f.name.replace(/^أسرة\s*/, 'خدمة '), logo: f.logo, cover: f.cover, adminIds: [], structure: 'direct', status: f.archived ? 'archived' : 'active', createdAt: today, by: 'system' })
    return { ...f, serviceId: id, implicitSvc: true }
  })
  const staff = s.staff.map((x) => (x.role === 'super' || x.churchId ? x : { ...x, churchId: R.DEFAULT_CHURCH }))
  if (!staff.some((x) => x.role === 'super') && !staff.some((x) => x.username === 'superadmin') && !s.members.some((m) => m.username === 'superadmin')) staff.push(superAdminSeed(today))
  const perms = { ...s.perms, super: (s.perms as Record<string, string[]>).super ?? [...(PERMS.super ?? SUPER_PERMS)] } as State['perms']
  return { ...s, churches, services, staff, perms, org: { ...s.org, families }, migrations: [...new Set([...(s.migrations ?? []), 'v15-org'])] }
}
;(globalThis as unknown as { __tokenOrg15: unknown }).__tokenOrg15 = { featureOn, featureSrc, featureInScope, serviceIssues, dashboardCounts, serviceAdmins, applyOrg15 }

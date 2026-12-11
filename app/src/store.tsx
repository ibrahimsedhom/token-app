import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Attendance, State, Role, ActivityKey, Booking, EventItem, Session, Tx, Config, Notice, Payment, Member, Staff, ClassRoom, ContentItem, OrgEvent, Family, FamilyOverrides, SoundPrefs, BookingDecision, FeatureKey, LiveComp, Competition, ReadingPlan } from './types'
import { extraQuestions } from './data/compseed'
import { createSeed, DEMO } from './data/seed'
import { can, setPerms, setFeatures, setExtra, setCustom, setOverrides, setCanImpl, setRouteFeatureImpl, LOCKED, type Perm } from './engine/perm'
import { may, authorize, type Ctx } from './engine/authz'
import * as R from './engine/rules'
import * as TR from './engine/tokrules'
import * as F from './engine/fin'
import { paActions, type PaActions } from './store-pa'
import { liveActions, liveHousekeeping, type LiveActions } from './store-live'
import { planActions, pastoralHousekeeping, planHousekeeping, type PlanActions } from './store-plans'
import { opsActions, opsHousekeeping, type OpsActions } from './store-ops'
import { ops2Actions, type Ops2Actions } from './store-ops2'
import { roleActions, type RoleActions } from './store-roles'
import { accountActions, type AccountActions } from './store-accounts'
import * as X from './engine/exc'
import * as O from './engine/org'
import { compActions, autoSubmitClosed, type CompActions } from './store-comp'
import { excActions, excHousekeeping, type ExcActions } from './store-exc'
import { orgActions, type OrgActions } from './store-org'
import { superActions, type SuperActions } from './store-super'
import { applyOrg15, featureInScope, featureOn, FEATURE_LABEL, ROUTE_FEATURES } from './engine/orgmulti'

const KEY = 'token-demo-v10'
type Result = { ok: boolean; msg: string; data?: any }
let idn = 0
const nid = (p: string) => p + Date.now().toString(36) + (++idn).toString(36)
/** unique operation id (idempotency key) for an outbox entry: device + time + counter */
const opId = (d: { deviceId?: string }) => `op-${d.deviceId ?? 'D1'}-${Date.now().toString(36)}-${(++idn).toString(36)}`
const nowISO = () => R.localISO(new Date())

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const s = JSON.parse(raw) as State; if (s.version === 10) return applyOrg15(upgrade10(s)) }
    const v9 = localStorage.getItem('token-demo-v9')
    if (v9) { const o = JSON.parse(v9) as State; if (o.version === 9) { const m = applyOrg15(upgrade10(patch9(o))); try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { /* */ } return m } }
    const v8 = localStorage.getItem('token-demo-v8')
    if (v8) { const o = JSON.parse(v8) as State; if (o.version === 8) { const m = applyOrg15(upgrade10(migrate8(o))); try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { /* */ } return m } }
    const v7 = localStorage.getItem('token-demo-v7')
    if (v7) { const o = JSON.parse(v7) as State; if (o.version === 7) { const m = applyOrg15(upgrade10(migrate8(migrate7(o)))); try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { /* */ } return m } }
    // safe migrations: keep everything the reviewer did, add new modules around it
    const v6 = localStorage.getItem('token-demo-v6')
    if (v6) { const o = JSON.parse(v6) as State; if (o.version === 6) { const m = applyOrg15(upgrade10(migrate8(migrate7(migrate6(o))))); try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { /* */ } return m } }
    const v5 = localStorage.getItem('token-demo-v5')
    const v4 = !v5 && localStorage.getItem('token-demo-v4')
    const base = v5 ? JSON.parse(v5) : v4 ? migrate4(JSON.parse(v4)) : null
    if (base && base.version === 5) { const m = applyOrg15(upgrade10(migrate8(migrate7(migrate6(migrate5(base)))))); try { localStorage.setItem(KEY, JSON.stringify(m)) } catch { /* */ } return m }
  } catch { /* storage unavailable */ }
  return applyOrg15(createSeed())
}
const NEW10 = { servant: ['plans.manage', 'members.address', 'accounts.bulk.invite'], admin: ['plans.manage', 'follow.review', 'members.address', 'data.import', 'accounts.bulk.provision', 'accounts.bulk.invite', 'export.data', 'export.sensitive'] }
function opsFields(o: State) { const sd = createSeed(); return { invites: o.invites ?? [], imports: o.imports ?? [], devices: o.devices ?? [], notifPrefs: o.notifPrefs ?? {}, releases: o.releases ?? sd.releases, client: o.client ?? sd.client, staff: o.staff.map((x) => x.id === 'g1' && !x.overrides?.some((v) => v.perm === 'releases.manage') ? { ...x, overrides: [...(x.overrides ?? []), ...(sd.staff.find((y) => y.id === 'g1')?.overrides ?? [])] } : x) } }
/** 0.10 → 0.11 (idempotent, also applied to data saved by earlier 0.11 milestones): renamed account permissions,
 *  new account/recovery permissions, new collections. Nothing is removed and no balance or history changes. */
const RENAME11: Record<string, string> = { 'accounts.provision': 'accounts.bulk.provision', 'invites.send': 'accounts.bulk.invite' }
const NEW11_COMP = ['comp.review', 'comp.approve', 'comp.host', 'comp.start', 'comp.pause', 'comp.resume', 'comp.skip', 'comp.cancel', 'comp.results.publish', 'comp.rewards', 'comp.export']
const NEW11 = {
  servant: ['accounts.view', 'accounts.invite.share', 'accounts.password.reset.request'],
  admin: ['accounts.view', 'accounts.create', 'accounts.invite.create', 'accounts.invite.resend', 'accounts.invite.revoke', 'accounts.invite.share', 'accounts.password.reset.request', 'accounts.password.reset.issue', 'accounts.password.reset.revoke', 'accounts.suspend', 'accounts.reactivate', 'accounts.devices.view', 'accounts.sessions.revoke', 'accounts.audit.view', 'accounts.delete.review'],
}
/** 0.10 data had a graduate member with id 'g1' — the same id as the General Admin. Rename that member to 'gm1'
 *  in every member reference (staff g1 stays). Notices are matched by their member route. */
function fixIdCollision(s: State): State {
  if (!s.members.some((m) => m.id === 'g1') || !s.staff.some((x) => x.id === 'g1')) return s
  const N = 'gm1'; const mk = (v: string) => (v === 'g1' ? N : v)
  const walk = (o: unknown, parentKey = ''): unknown => {
    if (Array.isArray(o)) return parentKey === 'memberIds' ? o.map((v) => (typeof v === 'string' ? mk(v) : walk(v))) : o.map((v) => walk(v))
    if (o && typeof o === 'object') {
      const r: Record<string, unknown> = {}; const src = o as Record<string, unknown>
      for (const [k, v] of Object.entries(src)) {
        if (typeof v === 'string' && v === 'g1' && (k === 'memberId' || k === 'accountId' || (k === 'personId' && src.personKind === 'member'))) r[k] = N
        else r[k] = walk(v, k)
      }
      return r
    }
    return o
  }
  const x = walk({ ...s, members: undefined, staff: undefined, notices: undefined, userId: undefined }) as State
  return { ...s, ...x, members: s.members.map((m) => (m.id === 'g1' ? { ...m, id: N } : m)), staff: s.staff, userId: s.role === 'member' && s.userId === 'g1' ? N : s.userId,
    notices: s.notices.map((n) => (n.to === 'g1' && (n.route ?? '').startsWith('m-') ? { ...n, to: N } : n)) }
}
export function upgrade10(s0: State): State {
  const s = fixIdCollision(s0)
  const ren = (xs: string[]) => [...new Set(xs.map((p) => RENAME11[p] ?? p))]
  // one-time additions: each migration is recorded so a role permission the admin later removes is not re-added on the next load
  const done = new Set(s.migrations ?? [])
  const add: Record<string, string[]> = {}
  if (!done.has('v11-accounts')) for (const [r, ps] of Object.entries(NEW11)) add[r] = [...(add[r] ?? []), ...ps]
  if (!done.has('v11-comp-split')) add.admin = [...(add.admin ?? []), ...NEW11_COMP]
  // 0.12 result privacy (§213): separate own / aggregate / winners permissions
  if (!done.has('v12-result-privacy')) { add.admin = [...(add.admin ?? []), 'comp.results.aggregate', 'comp.winners.publish']; add.member = [...(add.member ?? []), 'comp.results.own'] }
  const perms = Object.fromEntries(Object.entries(s.perms).map(([r, ps]) => [r, ren([...(ps as string[]), ...(add[r] ?? [])])])) as State['perms']
  // custom roles that could publish competitions keep the ability to approve (old comp.publish covered approval); results publishing is NOT implied
  const customRoles = (s.config.customRoles ?? []).map((cr) => done.has('v11-comp-split') || !cr.perms.includes('comp.publish' as never) || cr.perms.includes('comp.approve' as never) ? cr : { ...cr, perms: [...cr.perms, 'comp.approve' as never] })
  // 0.11 competition split, preserving what 0.10 legitimately allowed: hosting needed comp.manage (score role or the
  // competitions responsibility) → comp_host; publishing results through comp.publish (the comp_publish responsibility) → comp_results.
  // The defective path (publishing with comp.results alone) is NOT carried over.
  const compResp = (x: State['staff'][number]) => done.has('v11-comp-split') ? x.resp : [...new Set([...(x.resp ?? []), ...((x.role === 'score' || x.resp?.includes('competitions') || x.resp?.includes('comp_publish')) ? ['comp_host'] : []), ...(x.resp?.includes('comp_publish') ? ['comp_results'] : [])])]
  const staff = s.staff.map((x) => ({ ...x, resp: compResp(x), overrides: x.overrides?.map((o) => ({ ...o, perm: RENAME11[o.perm] ?? o.perm })) }))
  const invites = (s.invites ?? []).map((i) => ({ ...i, purpose: i.purpose ?? 'activation' as const }))
  // 0.12 (§207): add the demo question for each new type to saved banks once
  const questions = done.has('v12-qtypes') ? s.questions : [...s.questions, ...extraQuestions(s.questions[0]?.at ?? R.localISO(new Date()).slice(0, 10)).filter((q) => !s.questions.some((x) => x.id === q.id))]
  // 0.14.1 (D64): the single 0.14.0 «waConsent» flag becomes an explicit consent event for activation invitations only;
  // nothing else is assumed from it (no other category, no consent from phone numbers or earlier invitations)
  const consents = [...(s.consents ?? [])]
  const members = done.has('v141-consent') ? s.members : s.members.map((m) => {
    if (m.waConsent === undefined) return m
    consents.push({ id: 'cs-mig-' + m.id, personId: m.id, scope: m.guardianName || m.guardianPhone ? 'guardian' : 'self', cats: ['activation'], state: m.waConsent ? 'granted' : 'declined', date: R.localISO(new Date()).slice(0, 10), at: R.localISO(new Date()), source: 'in_person', by: 'migration', note: 'نقل من نسخة 0.14.0' })
    const { waConsent: _w, ...rest } = m; void _w; return rest
  })
  return { ...s, members, consents, questions, version: 10, perms, staff, invites, config: { ...s.config, customRoles }, recoveries: s.recoveries ?? [], inbox: s.inbox ?? [], deletions: s.deletions ?? [], migrations: [...new Set([...done, 'v11-accounts', 'v11-comp-split', 'v12-result-privacy', 'v12-qtypes', 'v141-consent'])] }
}
/** additive patch for data saved by earlier 0.10 milestones (same storage version): new modules get empty collections, nothing is removed */
function patch9(s: State): State {
  if (s.live && s.plans && s.invites && s.config.values.live_comp !== undefined && s.tokenRules?.some((r) => r.key === 'live_comp')) return s
  const perms = { ...s.perms, servant: [...new Set([...s.perms.servant, ...NEW10.servant])], admin: [...new Set([...s.perms.admin, ...NEW10.admin])] } as State['perms']
  const values = { ...s.config.values, live_comp: s.config.values.live_comp ?? 50 }
  const rules = s.tokenRules ?? []
  const add = rules.some((r) => r.key === 'live_comp') ? [] : TR.seedRules(values, R.serviceYearStart(R.localISO(new Date())).slice(0, 10)).filter((r) => r.key === 'live_comp')
  return { ...s, perms, config: { ...s.config, values }, tokenRules: [...rules, ...add], live: s.live ?? [], liveJoins: s.liveJoins ?? [], liveAnswers: s.liveAnswers ?? [], plans: s.plans ?? [], planProgress: s.planProgress ?? [], ...opsFields(s) }
}
/** 0.9.0 → 0.10.0: versioned token rules built from the reviewer's current values (nothing reset), individual overrides start empty. */
function migrate8(o: State): State {
  const perms = { ...o.perms, servant: [...new Set([...o.perms.servant, ...NEW10.servant])], admin: [...new Set([...o.perms.admin, 'rules.family', ...NEW10.admin])] } as State['perms']
  return {
    ...o, version: 9, perms, config: { ...o.config, values: { ...o.config.values, live_comp: o.config.values.live_comp ?? 50 } }, live: o.live ?? [], liveJoins: o.liveJoins ?? [], liveAnswers: o.liveAnswers ?? [], plans: o.plans ?? [], planProgress: o.planProgress ?? [], ...opsFields(o),
    tokenRules: o.tokenRules ?? TR.seedRules({ ...o.config.values, live_comp: o.config.values.live_comp ?? 50 }, R.serviceYearStart(R.localISO(new Date())).slice(0, 10)),
    notices: [{ id: 'mig9', to: o.userId, at: R.localISO(new Date()), title: 'اتحدثت لنسخة 0.10', body: 'بياناتك محفوظة. اتضافت صلاحيات الأفراد وجلسات الحضور وقواعد التوكن بإصدارات — القواعد اتبنت من القيم اللي كانت عندك.', kind: 'system', read: false } as State['notices'][number], ...o.notices],
  }
}
/** 0.8.0 → 0.9.0: family structures, class admins, registration and correction workflows. Existing people, wallets and history are untouched. */
function migrate7(o: State): State {
  const seed = createSeed()
  const perms = Object.fromEntries(Object.entries(o.perms).map(([r, ps]) => [r, [...new Set([...ps, ...((seed.perms as Record<string, string[]>)[r] ?? []).filter((p) => p.startsWith('attendance.') || p.startsWith('members.register') || p === 'struct.manage' || p === 'servants.coordinate')])]])) as State['perms']
  const families = o.org.families.map((f) => { const sf = seed.org.families.find((x) => x.id === f.id); return sf ? { ...f, structure: f.structure ?? sf.structure, coordinatorId: f.coordinatorId ?? sf.coordinatorId } : f })
  const classes = o.classes.map((c) => { const sc = seed.classes.find((x) => x.id === c.id); return sc?.adminId && !c.adminId && o.staff.some((s) => s.id === sc.adminId && s.active) ? { ...c, adminId: sc.adminId } : c })
  // link existing attendance to its exact transaction where it can be identified safely (same member, time and amount)
  const used = new Set<string>()
  const attendance = o.attendance.map((a) => { if (a.txId || !a.tokens) return a; const t = o.ledger.find((x) => !used.has(x.id) && x.memberId === a.memberId && x.at === a.at && x.amount === a.tokens && x.kind === 'earn'); if (t) used.add(t.id); return t ? { ...a, txId: t.id } : a })
  return {
    ...o, version: 8, perms, attendance, classes, org: { ...o.org, families }, regRequests: [], corrections: [], reconciles: [],
    config: { ...o.config, customResp: o.config.customResp ?? [] },
    notices: [{ id: 'mig8', to: o.userId, at: R.localISO(new Date()), title: 'اتحدثت لنسخة 0.9.0', body: 'بياناتك محفوظة، واتضاف هيكل الأسر وأمين الفصل واعتماد المخدومين وتصحيح الحضور. أسرة الخريجين التجريبية بتظهر بعد «رجّع البيانات التجريبية».', kind: 'system', read: false } as Notice, ...o.notices],
  }
}
/** 0.7.0 → 0.8.0: add member-level exceptions (policy, reasons, demo records); nothing existing changes */
function migrate6(o: State): State {
  const seed = createSeed()
  const ids = new Set(o.members.map((m) => m.id))
  const perms = Object.fromEntries(Object.entries(o.perms).map(([r, ps]) => [r, [...new Set([...ps, ...((seed.perms as Record<string, string[]>)[r] ?? []).filter((p) => p.startsWith('members.exceptions.'))])]])) as State['perms']
  return {
    ...o, version: 7, perms, excReasons: seed.excReasons, exceptions: seed.exceptions.filter((x) => ids.has(x.memberId)),
    config: { ...o.config, exc: o.config.exc ?? {} },
    notices: [{ id: 'mig7', to: o.userId, at: R.localISO(new Date()), title: 'اتحدثت لنسخة 0.8.0', body: 'بياناتك محفوظة، واتضافت استثناءات المخدوم في شروط الاشتراك.', kind: 'system', read: false } as Notice, ...o.notices],
  }
}
/** 0.6.0 → 0.7.0: add the competition module (question bank and schedule); balances and history untouched */
function migrate5(o: State): State {
  const seed = createSeed()
  const staff = o.staff.map((f) => (f.resp ? f : { ...f, resp: seed.staff.find((x) => x.id === f.id)?.resp }))
  const perms = Object.fromEntries(Object.entries(o.perms).map(([r, ps]) => [r, [...new Set([...ps, ...((seed.perms as Record<string, string[]>)[r] ?? []).filter((p) => p.startsWith('comp.'))])]])) as State['perms']
  return {
    ...o, version: 6, staff, perms, questions: seed.questions, competitions: seed.competitions.map((c) => (c.resultsPublished ? { ...c, resultsPublished: false } : c)), attempts: [], clockOffsetMin: 0,
    config: { ...o.config, comp: o.config.comp ?? {} },
    notices: [{ id: 'mig6', to: o.userId, at: R.localISO(new Date()), title: 'اتحدثت لنسخة 0.7.0', body: 'بياناتك محفوظة، واتضافت المسابقة اليومية وبنك الأسئلة.', kind: 'system', read: false } as Notice, ...o.notices],
  }
}
/* eslint-disable @typescript-eslint/no-explicit-any */
function migrate4(o: any): State | null {
  if (!o || o.version !== 4) return null
  const seed = createSeed()
  const famOf: Record<string, string> = { c1: 'fe', c2: 'fe', c3: 'fe', c4: 'fe', c5: 'fe', c6: 'fe', c7: 'fs', c8: 'fs' }
  const oldFam = o.org?.families?.[0] ?? {}
  const families = seed.org.families.filter((f) => ['fp', 'fe', 'fs'].includes(f.id)).map((f) => f.id === 'fe' ? { ...f, logo: oldFam.logo ?? f.logo, cover: oldFam.cover ?? f.cover } : f)
  const classes = (o.classes as any[]).map((c) => ({ ...c, familyId: famOf[c.id] ?? 'fe', grade: seed.classes.find((x) => x.id === c.id)?.grade })) as State['classes']
  for (const c of seed.classes) if (!classes.some((x) => x.id === c.id)) classes.push(c)
  const ys = seed.staff.find((x) => x.id === 's1a')!.assignments![0].from
  const staff = (o.staff as any[]).map((f) => {
    const x = { ...f }
    if (x.role === 'servant') x.assignments = x.assignments ?? (x.classId ? [{ id: 'as' + x.id, classId: x.classId, kind: 'primary', from: ys }] : [])
    if (x.role === 'admin' && !x.general) { x.familyId = 'fe'; x.finance = x.finance ?? true }
    return x
  }) as State['staff']
  for (const f of seed.staff) if (!staff.some((x) => x.id === f.id) && (f.role === 'admin' || (f.classId && !famOf[f.classId]))) staff.push(f)
  const taken = new Set([...staff.map((x) => x.username), ...(o.members as any[]).map((m) => m.username)])
  for (const [id, u] of [['s3a', 'bola'], ['s7a', 'michael']] as const) { const f = staff.find((x) => x.id === id); const sf = seed.staff.find((x) => x.id === id)!; if (f && !taken.has(u)) { f.username = u; f.password = '1234'; f.mustChange = false; f.assignments = [...(f.assignments ?? []), ...sf.assignments!.filter((a) => a.kind !== 'primary')] } }
  const events = (o.events as any[]).map((e) => ({ ...e, familyId: e.familyId ?? (e.id === 'e1' || e.id === 'e5' ? 'fe' : undefined), quota: { ...e.quota, seats: { ...Object.fromEntries(seed.classes.map((c) => [c.id, 0])), ...e.quota.seats } }, collectors: { ...(seed.events.find((x) => x.id === e.id)?.collectors ?? {}), ...e.collectors } }))
  const { rankings: _r, ...features } = o.config.features ?? {}
  void _r
  const perms = Object.fromEntries(Object.entries(o.perms as Record<string, string[]>).map(([r, ps]) => [r, [...new Set([...ps.filter((p) => !p.startsWith('rankings.')), ...((seed.perms as any)[r] as string[]).filter((p) => !(ps as string[]).includes(p) && !p.startsWith('rankings.'))])]]))
  return {
    ...o, version: 5, classes, staff, events, perms,
    config: { ...seed.config, ...o.config, features: { ...seed.config.features, ...features }, soundDefaults: o.config.soundDefaults ?? seed.config.soundDefaults },
    org: { church: o.org.church, families },
    followups: (o.followups as any[]).map((f) => ({ ...f, classId: f.classId ?? (o.members as any[]).find((m) => m.id === f.memberId)?.classId })),
    orgHistory: seed.orgHistory, soundPrefs: {},
    notices: [{ id: 'mig5', to: o.userId, at: R.localISO(new Date()), title: 'اتحدثت لنسخة 0.6.0', body: 'بياناتك القديمة محفوظة، واتضافت أسرة ابتدائي وأسرة ثانوي. «رجّع البيانات التجريبية» بيجيب العرض الكامل بـ 150 مخدوم.', kind: 'system', route: 'x-docs' }, ...o.notices],
  } as State
}

export interface Store extends SuperActions, CompActions, ExcActions, OrgActions, PaActions, LiveActions, PlanActions, OpsActions, Ops2Actions, RoleActions, AccountActions {
  s: State
  me: { id: string; name: string; role: Role; classId?: string; hue: number; photo?: string; general?: boolean }
  today: string
  can: (p: Perm) => boolean
  setRole: (r: Role) => void
  switchUser: (id: string) => void
  setPrefs: (p: Partial<State['prefs']>) => void
  editFollowUp: (id: string, note: string, why: string) => Result
  reopenEvent: (id: string, why: string) => Result
  reset: () => void
  markRead: (id?: string) => void
  scan: (sessionId: string, code: string, opts?: { time?: string }) => Result
  manual: (sessionId: string, memberId: string, reason: string) => Result
  setOnline: (on: boolean) => void
  sync: (opts?: { failAfter?: number }) => Result
  /** 0.16.1 offline simulation: switch the simulated device of this tab, and move the last-sync time back (stale-data demo) */
  setDevice: (id: string) => void
  setLastSync: (hoursAgo: number) => void
  reviewOffline: (qid: string, accept: boolean, reason: string) => Result
  createSession: (p: Pick<Session, 'type' | 'date' | 'start' | 'end' | 'classId'>) => Result
  setSessionStatus: (id: string, status: Session['status']) => Result
  followUp: (memberId: string, note: string, channel: 'call' | 'visit' | 'message' | 'church') => Result
  award: (memberIds: string[], activity: ActivityKey, sourceRef?: string) => Result
  bible: (correct: boolean) => Result
  book: (eventId: string, tokens: number, opts?: BookOpts) => Result
  submitPayment: (bookingId: string, p: { amount: number; ref: string; shot?: string }) => Result
  decideBooking: (bookingId: string, approve: boolean, reason?: string) => Result
  decidePayment: (bookingId: string, paymentId: string, approve: boolean, reason?: string) => Result
  login: (username: string, password: string) => Result
  changePassword: (pw: string) => Result
  createMember: (p: { name: string; classId: string; gender: 'm' | 'f'; guardianPhone?: string; guardianName?: string; phone?: string; address?: string; username?: string; photo?: string; photoConsent?: boolean }) => Result
  updateMember: (id: string, p: Partial<Pick<Member, 'name' | 'classId' | 'active' | 'guardianPhone' | 'guardianName' | 'phone' | 'address'>>) => Result
  createStaff: (p: { name: string; role: Staff['role']; classId?: string; phone?: string; finance?: boolean; username?: string; familyId?: string }) => Result
  updateStaff: (id: string, p: Partial<Pick<Staff, 'name' | 'role' | 'classId' | 'active' | 'phone' | 'finance'>>) => Result
  resetPassword: (id: string) => Result
  saveClass: (c: ClassRoom) => Result
  setRolePerm: (role: Role, perm: Perm, on: boolean) => Result
  clearCreds: () => void
  switchContext: (classId: string) => Result
  saveFamily: (p: { id?: string; name: string; adminId?: string }) => Result
  archiveFamily: (id: string, archive: boolean) => Result
  archiveClass: (id: string, archive: boolean) => Result
  setFamilyAdmin: (familyId: string, staffId: string, reason: string) => Result
  orgChange: (ev: Omit<OrgEvent, 'id' | 'at' | 'by' | 'status'>) => Result
  promoteClasses: (items: { memberId: string; toClass: string }[], effective: string, reason: string) => Result
  graduateMembers: (memberIds: string[], effective: string, reason: string) => Result
  setFamilyOverrides: (familyId: string, o: FamilyOverrides) => Result
  setSoundPrefs: (p: SoundPrefs | null) => void
  setImage: (key: string, ref: string | null | 'default', opts?: { consent?: boolean }) => Result
  addGallery: (eventId: string, ref: string) => Result
  removeGallery: (eventId: string, ref: string) => Result
  saveContent: (c: ContentItem) => Result
  deleteContent: (id: string) => Result
  saveOrgNames: (p: { church?: string; place?: string; family?: string; familyId?: string }) => Result
  cancelBooking: (bookingId: string) => Result
  recordCash: (bookingId: string, amount: number) => Result
  markEventAttendance: (bookingId: string, attended: boolean) => Result
  requestWithdraw: (amount: number) => Result
  cancelWithdraw: (id: string) => Result
  decideWithdraw: (id: string, approve: boolean, reason?: string) => Result
  reverseTx: (txId: string, reason: string) => Result
  updateConfig: (patch: Partial<Config>, what: string) => Result
  saveEvent: (e: EventItem) => Result
  addException: (eventId: string, memberId: string, reason: string) => Result
  redistribute: (eventId: string) => Result
  promote: (bookingId: string) => Result
}

export interface BookOpts { memberId?: string; method?: 'cash' | 'instapay'; payNow?: number; ref?: string; shot?: string }
/* 0.15 feature management: actions of a switched-off feature are refused for that scope (data is kept, nothing is deleted) */
function withFeatures(cur: () => State, api: Store): Store {
  const off = (st: State, k: FeatureKey, ctx: { classId?: string; familyId?: string }) => !featureOn(st, k, ctx)
  const msg = (k: FeatureKey) => ({ ok: false, msg: `ميزة «${FEATURE_LABEL[k]}» متوقفة في النطاق ده — كلّم مدير النظام` })
  const fams = (ids: string[] = [], cls: string[] = []) => [...ids.map((f) => ({ familyId: f })), ...cls.map((c) => ({ classId: c }))]
  const anyOff = (st: State, k: FeatureKey, ctxs: { classId?: string; familyId?: string }[]) => (ctxs.length ? ctxs.some((c) => off(st, k, c)) : false)
  const guard: Record<string, (st: State, ...a: any[]) => FeatureKey | null> = { // eslint-disable-line @typescript-eslint/no-explicit-any
    saveLive: (st, c: LiveComp) => (anyOff(st, 'live', fams(c.familyIds, c.classIds)) ? 'live' : null),
    startLive: (st, id: string) => { const c = st.live.find((x) => x.id === id); return c && anyOff(st, 'live', fams(c.familyIds, c.classIds)) ? 'live' : null },
    joinByCode: (st) => { const m = st.members.find((x) => x.id === st.userId); return m && off(st, 'live', { classId: m.classId }) ? 'live' : null },
    joinLive: (st, id: string) => { const m = st.members.find((x) => x.id === st.userId); return m && st.live.some((x) => x.id === id) && off(st, 'live', { classId: m.classId }) ? 'live' : null },
    saveTeams: (st, id: string) => { const c = st.live.find((x) => x.id === id); return c && anyOff(st, 'teams', fams(c.familyIds, c.classIds)) ? 'teams' : null },
    saveCompetition: (st, c: Competition) => (anyOff(st, 'daily', fams(c.familyIds, c.classIds)) ? 'daily' : null),
    startAttempt: (st) => { const m = st.members.find((x) => x.id === st.userId); return m && off(st, 'daily', { classId: m.classId }) ? 'daily' : null },
    recordPractice: (st) => { const m = st.members.find((x) => x.id === st.userId); return m && off(st, 'practice', { classId: m.classId }) ? 'practice' : null },
    createSession: (st, p: { classId: string }) => (off(st, 'attendance', { classId: p.classId }) ? 'attendance' : null),
    createSessions: (st, p: { classIds: string[] }) => (anyOff(st, 'attendance', fams([], p.classIds)) ? 'attendance' : null),
    scan: (st, sid: string) => { const c = st.sessions.find((x) => x.id === sid)?.classId; return c && off(st, 'attendance', { classId: c }) ? 'attendance' : c && off(st, 'qr', { classId: c }) ? 'qr' : null },
    manual: (st, sid: string) => { const c = st.sessions.find((x) => x.id === sid)?.classId; return c && off(st, 'attendance', { classId: c }) ? 'attendance' : null },
    book: (st, eid: string, tokens: number, o?: { memberId?: string }) => { const m = st.members.find((x) => x.id === (o?.memberId ?? st.userId)); if (!m) return null; if (off(st, 'events', { classId: m.classId })) return 'events'; return tokens > 0 && off(st, 'tokens', { classId: m.classId }) ? 'tokens' : null },
    requestWithdraw: (st) => { const m = st.members.find((x) => x.id === st.userId); return m && off(st, 'wallet', { classId: m.classId }) ? 'wallet' : null },
    followUp: (st, mid: string) => { const m = st.members.find((x) => x.id === mid); return m && off(st, 'followup', { classId: m.classId }) ? 'followup' : null },
    scheduleVisit: (st, mid: string) => { const m = st.members.find((x) => x.id === mid); return m && off(st, 'visits', { classId: m.classId }) ? 'visits' : null },
    savePlan: (st, p: ReadingPlan) => (anyOff(st, 'plans', fams(p.familyIds, p.classIds)) ? 'plans' : null),
    sendInvites: (st, ids: string[]) => { const cls = ids.map((i) => st.invites.find((x) => x.id === i)?.memberId).map((id) => st.members.find((m) => m.id === id)?.classId).filter(Boolean) as string[]; return anyOff(st, 'invites', fams([], cls)) ? 'invites' : null },
    importMembers: (st) => (R.scopeOf(st, st.userId).super ? null : !featureInScope(st, st.userId, 'importExport') ? 'importExport' : null),
    logExport: (st) => (R.scopeOf(st, st.userId).super ? null : !featureInScope(st, st.userId, 'importExport') ? 'importExport' : null),
  }
  const out = { ...api } as Record<string, unknown>
  for (const [name, g] of Object.entries(guard)) {
    const fn = (api as unknown as Record<string, unknown>)[name] as ((...a: unknown[]) => Result) | undefined; if (typeof fn !== 'function') continue
    out[name] = (...a: unknown[]) => { const k = g(cur(), ...a); return k ? msg(k) : fn(...a) }
  }
  return out as unknown as Store
}
const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!

/* ---------- shared booking helpers (used by actions and by deadline housekeeping) ---------- */
/** notices about an event carry its cover so the notification list shows it */
const noticeImage = (d: State, n: Omit<Notice, 'id' | 'to' | 'at'>) => n.image ?? (n.kind === 'booking' || n.kind === 'event' ? d.events.find((e) => n.body.includes(e.title) || n.title.includes(e.title))?.cover : undefined)
const xNotify = (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => d.notices.unshift({ id: nid('n'), to, at: nowISO(), image: noticeImage(d, n), ...n })
const xAudit = (d: State, action: string, detail: string) => d.audit.unshift({ id: nid('l'), at: nowISO(), by: d.userId, action, detail })
const xTx = (d: State, t: Omit<Tx, 'id'>) => { const x = { id: nid('t'), ...t }; d.ledger.push(x); return x }
const xName = (d: State, id: string) => d.members.find((m) => m.id === id)?.name ?? d.staff.find((m) => m.id === id)?.name ?? id
export function usernameError(st: State, u: string) {
  const x = u.trim().toLowerCase()
  if (!/^[a-z][a-z0-9._]{2,19}$/.test(x)) return 'اسم المستخدم من 3 لـ 20 حرف إنجليزي أو رقم، ويبدأ بحرف'
  if (st.members.some((m) => m.username.toLowerCase() === x) || st.staff.some((m) => m.username.toLowerCase() === x)) return 'اسم المستخدم ده مستخدم قبل كده'
  return ''
}
/* ---------- hierarchy changes ---------- */
const ORG_LABEL: Record<OrgEvent['kind'], string> = { create: 'إنشاء', transfer: 'نقل', assign: 'تعيين إضافي', temporary: 'تعيين مؤقت', end: 'إنهاء تعيين', promotion: 'ترحيل', admin: 'تغيير أمين الأسرة', archive: 'أرشفة', restore: 'استرجاع' , graduate: 'تخرّج' }
export { ORG_LABEL }
function assignAdmin(d: State, familyId: string, staffId: string, reason: string) {
  const f = d.org.families.find((x) => x.id === familyId)!; const prev = [...f.adminIds]
  d.org.families.forEach((x) => { x.adminIds = x.adminIds.filter((a) => a !== staffId) })
  prev.forEach((a) => { const s0 = d.staff.find((x) => x.id === a); if (s0) s0.familyId = undefined })
  f.adminIds = [staffId]; d.staff.find((x) => x.id === staffId)!.familyId = familyId
  const at = nowISO()
  d.orgHistory.unshift({ id: nid('oh'), personId: staffId, personKind: 'staff', kind: 'admin', toFamily: familyId, effective: at.slice(0, 10), reason, by: d.userId, at, status: 'done' })
  prev.filter((a) => a !== staffId).forEach((a) => d.orgHistory.unshift({ id: nid('oh'), personId: a, personKind: 'staff', kind: 'end', fromFamily: familyId, effective: at.slice(0, 10), reason: 'استبدال أمين الأسرة: ' + reason, by: d.userId, at, status: 'done' }))
  return prev
}
/** permission check for every hierarchy change; cross-family moves need the General Service Admin */
function orgCheck(st: State, userId: string, ev: Omit<OrgEvent, 'id' | 'at' | 'by' | 'status'>): string {
  const sc = R.scopeOf(st, userId); const u = st.staff.find((x) => x.id === userId)
  if (!u || u.role !== 'admin' || !can('admin', 'transfer.manage')) return 'العملية دي مش ضمن صلاحيات دورك'
  if (ev.reason.trim().length < 3) return 'اكتب سبب التغيير'
  if (!ev.effective) return 'اختار تاريخ السريان'
  const to = st.classes.find((c) => c.id === ev.toClass)
  if (ev.toClass && (!to || to.archived)) return 'الفصل الجديد مش متاح'
  const fromFam = ev.fromClass ? R.familyOfClass(st, ev.fromClass) : undefined; const toFam = to?.familyId
  if (fromFam && toFam && fromFam !== toFam && !sc.general) return 'النقل بين الأسر محتاج أمين عام الخدمة'
  if (toFam && !sc.families.includes(toFam)) return 'الفصل الجديد مش ضمن نطاقك'
  if (fromFam && !sc.families.includes(fromFam)) return 'الفصل الحالي مش ضمن نطاقك'
  if (ev.personKind === 'member') {
    const m = st.members.find((x) => x.id === ev.personId); if (!m) return 'مش موجود'
    if (ev.fromClass && m.classId !== ev.fromClass) return 'الفصل الحالي اتغير، افتح النقل من جديد'
    if (ev.toClass === m.classId) return 'المخدوم في الفصل ده أصلًا'
    if (st.orgHistory.some((h) => h.personId === m.id && h.status === 'scheduled')) return 'فيه نقل مجدول للمخدوم ده بالفعل'
  } else {
    const f = st.staff.find((x) => x.id === ev.personId); if (!f || f.role !== 'servant') return 'اختار خادم فصل'
    const cls = R.staffClasses(st, f.id)
    if ((ev.kind === 'transfer' || ev.kind === 'end') && ev.fromClass && !cls.includes(ev.fromClass)) return 'الخادم مش معيّن في الفصل الحالي ده'
    if ((ev.kind === 'assign' || ev.kind === 'temporary' || ev.kind === 'transfer') && ev.toClass && cls.includes(ev.toClass)) return 'الخادم معيّن في الفصل ده بالفعل'
    if (ev.kind === 'end' && cls.length <= 1) return 'ده آخر تعيين للخادم. انقله لفصل تاني أو أوقف الحساب'
    if (ev.kind === 'temporary' && (!ev.payload?.to || ev.payload.to <= ev.effective)) return 'اختار تاريخ نهاية بعد تاريخ البداية'
  }
  return ''
}
/** apply a hierarchy change; identity, wallet, attendance, bookings and ledger are never touched */
function applyOrg(d: State, ev: OrgEvent) {
  const eff = ev.effective.slice(0, 10)
  const prevDay = R.addDays(eff + 'T00:00', -1).slice(0, 10)
  if (ev.personKind === 'member') {
    const m = d.members.find((x) => x.id === ev.personId)!
    m.classId = ev.toClass!; if (ev.payload?.shareFollowups !== undefined) m.shareFollowups = ev.payload.shareFollowups
    return
  }
  const f = d.staff.find((x) => x.id === ev.personId)!; f.assignments = f.assignments ?? []
  if (ev.kind === 'transfer' || ev.kind === 'end') {
    f.assignments.forEach((a) => { if (a.classId === ev.fromClass && !a.to) a.to = prevDay < a.from ? a.from : prevDay })
    // responsibilities for the class being left move to the chosen replacement (or fall back by routing)
    for (const e of d.events) { const c = e.collectors?.[ev.fromClass!]; if (!c) continue
      if (c.primary === f.id) c.primary = ev.payload?.replaceCollectors?.[e.id] ?? ''
      if (c.backup === f.id) c.backup = '' }
  }
  if (ev.kind === 'transfer' || ev.kind === 'assign' || ev.kind === 'temporary') {
    f.assignments.push({ id: nid('as'), classId: ev.toClass!, kind: ev.kind === 'transfer' ? 'primary' : ev.kind === 'temporary' ? 'temporary' : 'additional', from: eff, to: ev.kind === 'temporary' ? ev.payload?.to : undefined })
  }
  const live = R.staffClasses(d, f.id)
  if (!f.classId || !live.includes(f.classId)) f.classId = ev.kind === 'transfer' ? ev.toClass : live[0]
}
function applyScheduled(d: State) {
  const t = R.localISO(new Date()).slice(0, 10); let n = 0
  d.orgHistory.filter((h) => h.status === 'scheduled' && h.effective.slice(0, 10) <= t).reverse().forEach((h) => { const prev = d.userId; d.userId = h.by; applyOrg(d, h); d.userId = prev; h.status = 'done'; n++ })
  return n
}

function imgLabel(d: State, key: string) {
  const q = key.split(/[.:]/)
  if (q[0] === 'chx') return (q[2] === 'logo' ? 'شعار ' : 'صورة ') + (d.churches?.find((c) => c.id === q[1])?.name ?? 'الكنيسة')
  if (q[0] === 'svc') return (q[2] === 'logo' ? 'شعار ' : 'صورة ') + (d.services?.find((c) => c.id === q[1])?.name ?? 'الخدمة')
  if (q[0] === 'church') return (q[1] === 'logo' ? 'شعار' : 'غلاف') + ' الكنيسة'
  if (q[0] === 'family') return (q[2] === 'logo' ? 'شعار' : 'غلاف') + ' ' + (d.org.families.find((f) => f.id === q[1])?.name ?? 'الخدمة')
  if (q[0] === 'class') return 'صورة فصل ' + (d.classes.find((c) => c.id === q[1])?.name ?? '')
  if (q[0] === 'event') return 'غلاف ' + (d.events.find((e) => e.id === q[1])?.title ?? '')
  if (q[0] === 'content') return 'صورة ' + (d.content.find((c) => c.id === q[1])?.title ?? '')
  if (q[0] === 'staff') return 'صورة ' + (d.staff.find((x) => x.id === q[1])?.name ?? '')
  return 'صورة ' + (d.members.find((x) => x.id === q[1])?.name ?? '')
}
function promoteCore(d: State, eventId: string, freedBy: string, at: string) {
  const e = d.events.find((x) => x.id === eventId)!; const m = d.members.find((x) => x.id === freedBy)!
  const pool = d.bookings.filter((x) => x.eventId === e.id && x.status === 'waitlisted' && (!e.quota.on || d.members.find((y) => y.id === x.memberId)?.classId === m.classId))
  const next = R.waitOrder(d, e, pool).filter((x) => X.decide(d, d.members.find((y) => y.id === x.memberId)!, e, R.localISO(new Date())).attendance.ok)[0]
  if (!next) return ''
  const bal = R.wallet(d.ledger, d.withdrawals, next.memberId).available
  const tk = Math.min(next.waitTokens ?? R.minTokens(e), bal, e.price)
  const useTk = tk >= R.minTokens(e) ? tk : 0
  next.tokens = useTk; next.cashDue = e.price - useTk; next.cashPaid = 0; next.approval = 'approved'
  next.status = next.cashDue === 0 ? 'confirmed' : 'pending_payment'; next.deadline = R.addDays(at, e.payDays); next.reminded = false
  next.history.push({ at, status: next.status, note: 'ترقية تلقائية من قايمة الانتظار' })
  if (useTk) xTx(d, { memberId: next.memberId, at, item: 'booking', amount: -useTk, kind: 'spend', by: 'system', source: 'حجز (ترقية من الانتظار): ' + e.title, ref: next.id })
  xNotify(d, next.memberId, { title: 'اتفتح لك مكان', body: `${e.title}: اتنقلت من قايمة الانتظار.${next.cashDue ? ` ادفع ${next.cashDue} جنيه قبل ${R.fmtDate(next.deadline)}.` : ''}`, kind: 'booking', route: 'm-events' })
  xAudit(d, 'ترقية من الانتظار', `${xName(d, next.memberId)} في ${e.title} بعد خروج ${xName(d, freedBy)}`)
  return xName(d, next.memberId)
}
/** cancel a booking: pending-approval holds are released in full; approved bookings follow the refund schedule; the seat goes to the waitlist */
function cancelCore(d: State, bookingId: string, note: string, at: string) {
  const bb = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === bb.eventId)!
  const wasActive = bb.status !== 'waitlisted'
  bb.status = 'cancelled'; bb.history.push({ at, status: 'cancelled', note })
  bb.payments.forEach((p) => { if (p.status === 'submitted') { p.status = 'rejected'; p.reason = 'الحجز اتلغى'; p.decidedAt = at } })
  let msg = 'الحجز اتلغى'
  if (!wasActive) return msg
  if (bb.holdTokens) {
    xTx(d, { memberId: bb.memberId, at, item: 'booking_release', amount: bb.holdTokens, kind: 'release', by: d.userId, source: 'فك حجز التوكن (إلغاء قبل الاعتماد): ' + e.title, ref: bb.id })
    msg = `اتلغى ورجعت ${bb.holdTokens} توكن كاملة لأنه ما اتعتمدش`; bb.history.push({ at, status: 'cancelled', note: `فك حجز ${bb.holdTokens} توكن` }); bb.holdTokens = 0
    if (bb.cashPaid > 0) { bb.refundCash = bb.cashPaid; bb.status = 'refunded'; bb.history.push({ at, status: 'refunded', note: `${bb.cashPaid} جنيه مستحقة للمخدوم` }) }
  } else {
    const { pct } = R.refundPctFor(e, at)
    const rt = Math.floor((bb.tokens * pct) / 100); const rc = Math.floor((bb.cashPaid * pct) / 100)
    if (rt > 0) xTx(d, { memberId: bb.memberId, at, item: 'refund', amount: rt, kind: 'refund', by: d.userId, source: `استرداد ${pct}%: ${e.title}`, ref: bb.id })
    if (rt > 0 || rc > 0) { bb.status = 'refunded'; bb.refundTokens = rt; bb.refundCash = rc; bb.history.push({ at, status: 'refunded', note: `استرداد ${pct}%: ${rt} توكن${rc ? ` و${rc} جنيه مستحقة` : ''}` }) }
    msg = pct ? `اتلغى. هيرجع ${rt} توكن${rc ? ` و${rc} جنيه كاش` : ''} (${pct}%)` : 'اتلغى بدون استرداد حسب الجدول'
  }
  const who = promoteCore(d, e.id, bb.memberId, at)
  if (who) msg += `، والمكان راح لـ ${who} من قايمة الانتظار`
  return msg
}
function expireBooking(d: State, bookingId: string, at: string) {
  const b = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === b.eventId)!
  const prev = d.userId; d.userId = 'system'
  cancelCore(d, bookingId, 'انتهاء مهلة الدفع — إلغاء تلقائي', at)
  d.userId = prev
  xNotify(d, b.memberId, { title: 'الحجز اتلغى', body: R.fillTemplate(d.config.templates.expired, { 'الحدث': e.title }), kind: 'booking', route: 'm-events' })
  xAudit(d, 'إلغاء تلقائي لانتهاء المهلة', `${xName(d, b.memberId)} — ${e.title}`)
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(load)
  const ref = useRef(s); ref.current = s
  const timer = useRef<number | undefined>(undefined)
  const lastQ = useRef(s.offlineQueue)
  useEffect(() => {
    window.clearTimeout(timer.current)
    const write = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); if ((window as unknown as { __tokenStorageFull?: boolean }).__tokenStorageFull) { (window as unknown as { __tokenStorageFull?: boolean }).__tokenStorageFull = false; window.dispatchEvent(new Event('token:storage')) } } catch { (window as unknown as { __tokenStorageFull?: boolean }).__tokenStorageFull = true; window.dispatchEvent(new Event('token:storage')) } }
    // 0.16.1 offline-first: a change to the device outbox is written at once (closing the app right after recording must not lose it)
    if (s.offlineQueue !== lastQ.current) { lastQ.current = s.offlineQueue; write(); return }
    timer.current = window.setTimeout(write, 400)
  }, [s])

  setPerms(s.perms); setCustom(s.config.customResp); setOverrides(s.role === 'member' ? [] : s.staff.find((x) => x.id === s.userId)?.overrides, R.localISO(new Date())); setExtra([...(s.staff.find((x) => x.id === s.userId)?.resp ?? []), ...(s.role === 'member' ? [] : O.derivedResp(s, s.userId))]); setFeatures(s.config.features); R.applyConfig(s.config)
  setCanImpl((role, p) => { const x = ref.current; return role === x.role ? may(x, x.userId, p) : ((x.perms[role] ?? []) as string[]).includes(p) })
  setRouteFeatureImpl((id) => { const k = ROUTE_FEATURES[id]; if (!k) return true; const x = ref.current; return featureInScope(x, x.userId, k) })
  useEffect(() => {
    // payment deadline housekeeping: reminders N days before (admin setting) and auto-cancel after the deadline
    const st = ref.current; const now = R.localISO(new Date()); const soon = R.addDays(now, st.config.reminderDays)
    const open = (b: Booking) => ['pending_payment', 'partially_paid'].includes(b.status) && !!b.deadline && b.cashDue > b.cashPaid
    const expired = st.config.booking.autoCancelExpired ? st.bookings.filter((b) => open(b) && b.deadline! < now && b.approval !== 'pending' && !b.payments.some((p) => p.status === 'submitted')) : []
    void soon
    const due = st.bookings.filter((b) => { if (!open(b) || b.deadline! < now || b.reminded) return false; const days = R.cfgFor(st, st.members.find((m) => m.id === b.memberId)?.classId, 'reminderDays'); return b.deadline! <= R.addDays(now, days) })
    const sched = st.orgHistory.some((h) => h.status === 'scheduled' && h.effective.slice(0, 10) <= now.slice(0, 10))
    if (!due.length && !expired.length && !sched) return
    const d = structuredClone(st)
    if (sched) applyScheduled(d)
    due.forEach((b0) => { const b = d.bookings.find((x) => x.id === b0.id)!; b.reminded = true; const e = d.events.find((x) => x.id === b.eventId)!
      d.notices.unshift({ id: 'n' + b.id + 'r', to: b.memberId, at: now, title: 'مهلة الدفع قربت', body: R.fillTemplate(d.config.templates.reminder, { 'الحدث': e.title, 'المبلغ': b.cashDue - b.cashPaid - R.submittedPaid(b), 'المهلة': R.fmtDate(b.deadline!) }), kind: 'booking', route: 'm-events' }) })
    expired.forEach((b0) => expireBooking(d, b0.id, now))
    ref.current = d; setS(d)
  }, [s.config.reminderDays, s.config.booking.autoCancelExpired, s.bookings.length, s.orgHistory.length])

  useEffect(() => {
    // competitions: submit unfinished attempts automatically when the window closes (setting), checked every 20s
    const tick = () => { const st = ref.current; const d = structuredClone(st); if (autoSubmitClosed(d) + excHousekeeping(d) + liveHousekeeping(d) + planHousekeeping(d) + pastoralHousekeeping(d) + opsHousekeeping(d)) { ref.current = d; setS(d) } }
    tick(); const h = setInterval(tick, 20000); return () => clearInterval(h)
  }, [s.clockOffsetMin])

  const store = useMemo<Store>(() => {
    const cur = () => ref.current
    const userOf = (st: State, id: string) => {
      const m = st.members.find((x) => x.id === id)
      if (m) return { id: m.id, name: m.name, role: 'member' as Role, classId: m.classId, hue: m.hue, photo: m.photo }
      const f = st.staff.find((x) => x.id === id)!
      return { id: f.id, name: f.name, role: f.role as Role, classId: f.classId, hue: f.hue, photo: f.photo, general: f.general }
    }
    /** run a mutation on a deep copy; return its result */
    const mut = (fn: (d: State) => Result): Result => {
      const d: State = structuredClone(cur())
      const r = fn(d)
      if (r.ok) { ref.current = d; setS(d) }
      return r
    }
    /** test hook: simulates another device/administrator changing data while a screen is open (prototype only) */
    ;(globalThis as unknown as { __tokenDev: unknown }).__tokenDev = { patch: (f: (d: State) => void) => mut((d) => { f(d); return { ok: true, msg: '' } }) }
    /** every mutation asks the central resolver with the resource it touches */
    const deny = (p: Perm, ctx?: Ctx): Result | null => { const st = cur(); const d = authorize(st, st.userId, p, ctx); return d.allowed ? null : { ok: false, msg: d.by?.kind === 'scope' ? 'ده برا نطاقك' : d.by?.kind === 'deny' ? 'الصلاحية دي ممنوعة على حسابك هنا' : 'العملية دي مش ضمن صلاحيات دورك' } }
    const sesCls = (id: string) => ({ classId: cur().sessions.find((x) => x.id === id)?.classId })
    const bkMem = (id: string) => ({ memberId: cur().bookings.find((x) => x.id === id)?.memberId })
    const notify = (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => d.notices.unshift({ id: nid('n'), to, at: nowISO(), image: noticeImage(d, n), ...n })
    const audit = (d: State, action: string, detail: string, flag = false) => d.audit.unshift({ id: nid('l'), at: nowISO(), by: d.userId, action, detail, flag })
    const addTx = (d: State, t: Omit<Tx, 'id'>) => {
      const x: Tx = { id: nid('t'), ...t }
      if (x.kind === 'earn' && !x.ruleId && R.ACTIVITY[x.item as ActivityKey]) { const r = TR.ruleFor(d, x.item as ActivityKey, d.members.find((m) => m.id === x.memberId)?.classId, x.at); if (r) { x.ruleId = r.id; x.ruleVersion = r.version } }
      d.ledger.push(x); return x
    }
    const name = (d: State, id: string) => d.members.find((m) => m.id === id)?.name ?? d.staff.find((m) => m.id === id)?.name ?? id
    const today = () => R.localISO(new Date())
    const approversOf = (d: State, b: Booking) => { const m = d.members.find((x) => x.id === b.memberId)!; return R.routeFor(d, b.eventId, m.classId).ids }
    const T = (d: State, k: keyof State['config']['templates'], v: Record<string, string | number>) => R.fillTemplate(d.config.templates[k], v)
    const left = (b: Booking) => b.cashDue - b.cashPaid
    /** pending-approval tokens are held; on approval they become a spend, on rejection/cancel they are released — never deducted twice */
    const settleHold = (d: State, b: Booking, approve: boolean, at: string) => {
      const e = d.events.find((x) => x.id === b.eventId)!
      if (!b.holdTokens) return
      addTx(d, { memberId: b.memberId, at, item: 'booking_release', amount: b.holdTokens, kind: 'release', by: d.userId, source: (approve ? 'تحويل التوكن المحجوزة لدفع: ' : 'فك حجز التوكن: ') + e.title, ref: b.id })
      if (approve) addTx(d, { memberId: b.memberId, at, item: 'booking', amount: -b.holdTokens, kind: 'spend', by: d.userId, source: 'حجز: ' + e.title, ref: b.id })
      b.holdTokens = 0
    }
    const promoteNext = (d: State, eventId: string, freed: string, at: string) => promoteCore(d, eventId, freed, at)
    const approveBooking = (d: State, b: Booking, at: string) => { if (b.approval !== 'pending') return; b.approval = 'approved'; b.approvedBy = d.userId; settleHold(d, b, true, at) }
    const sync = (b: Booking) => { b.cashPaid = R.verifiedPaid(b); b.status = R.statusFromPayment(b) }
    const genPw = () => String(100000 + Math.floor(Math.random() * 899999))
    const genUser = (d: State) => { let n = 1000 + d.members.length + d.staff.length; let u = ''; do { u = 'tk' + (++n) } while (d.members.some((m) => m.username === u) || d.staff.some((m) => m.username === u)); return u }

    const streakCheck = (d: State, memberId: string) => {
      const m = d.members.find((x) => x.id === memberId)!
      const sNow = R.streak(m.weeks)
      const cyc = R.streakInCycle(sNow)
      const key = R.milestoneKey(cyc)
      if (!key || !R.weekCounted(m.weeks[m.weeks.length - 1])) return 0
      const weekStartISO = R.addDays(today().slice(0, 10) + 'T00:00', -((new Date().getDay() + 1) % 7))
      if (d.ledger.some((t) => t.memberId === memberId && t.item === key && t.at >= weekStartISO)) return 0
      const amt = TR.amountFor(d, key as ActivityKey, m.classId, today()).amount
      addTx(d, { memberId, at: nowISO(), item: key as ActivityKey, amount: amt, kind: 'earn', by: 'system', source: 'تلقائي — سلسلة الحضور' })
      notify(d, memberId, { title: `كمّلت ${sNow} أسابيع ورا بعض`, body: `${amt} توكن اتضافت لسلسلة الحضور.`, kind: 'streak', route: 'm-progress' })
      return amt
    }

    const registerAttendance = (d: State, ses: Session, memberId: string, time: string, extra: { manual?: boolean; reason?: string; offline?: boolean }) => {
      const m = d.members.find((x) => x.id === memberId)!
      const key: ActivityKey = ses.type === 'meeting' ? R.meetingKey(time, { ...d.config, meetingCutoff: R.cfgFor(d, ses.classId, 'meetingCutoff') }) : ses.type === 'event' ? 'conference' : (ses.type as ActivityKey)
      const bit = R.SESSION_BIT[ses.type] ?? 0
      const last = m.weeks.length - 1
      const already = bit && (m.weeks[last] & bit) && ses.date === today().slice(0, 10) && d.attendance.some((a) => a.status !== 'cancelled' && a.memberId === memberId && d.sessions.find((x) => x.id === a.sessionId)?.type === ses.type && a.sessionId !== ses.id)
      const tokens = already ? 0 : TR.amountFor(d, key, m.classId, today()).amount
      const at = today().slice(0, 10) + 'T' + time
      const rec: Attendance = { id: nid('at'), sessionId: ses.id, memberId, at, by: d.userId, tokens, ...extra }
      d.attendance.push(rec)
      if (bit) m.weeks[last] |= bit
      if (tokens) rec.txId = addTx(d, { memberId, at, item: key, amount: tokens, kind: 'earn', by: d.userId, source: (extra.manual ? 'يدوي — ' : 'QR — ') + R.ACTIVITY[key].label, note: extra.reason }).id
      const before = d.ledger.length
      const bonus = streakCheck(d, memberId)
      if (bonus && d.ledger.length > before) rec.bonusTxIds = [d.ledger[d.ledger.length - 1].id]
      if (tokens) notify(d, memberId, { title: `${tokens} توكن اتضافت`, body: R.ACTIVITY[key].label + (extra.manual ? ' (تسجيل يدوي)' : ''), kind: 'token', route: 'm-wallet' })
      return { tokens, bonus, key, already: !!already }
    }

    return withFeatures(cur, {
      ...compActions(cur, mut),
      ...excActions(cur, mut),
      ...orgActions({ cur, mut, today, genPw, genUser, addTx, notify, audit }),
      ...paActions({ cur, mut, today, addTx, notify, audit }),
      ...liveActions({ cur, mut, today, addTx, notify, audit }),
      ...planActions({ cur, mut, today, addTx, notify, audit }),
      ...opsActions({ cur, mut, today, addTx, genUser, notify, audit }),
      ...ops2Actions({ cur, mut, today, addTx, genUser, genPw, notify, audit }),
      ...roleActions({ cur, mut, today, addTx, notify, audit }),
      ...accountActions({ cur, mut, today, addTx, genUser, notify, audit }),
      ...superActions({ cur, mut, today, genPw, genUser, addTx, notify, audit }),
      s, today: today(), me: userOf(s, s.userId),
      can: (p) => can(s.role, p),
      setRole: (r) => { const d = structuredClone(cur()); d.role = r; d.userId = DEMO[r]; ref.current = d; setS(d) },
      switchUser: (id) => { const d = structuredClone(cur()); const m = d.members.find((x) => x.id === id); const f = d.staff.find((x) => x.id === id); if (!m && !f) return; d.role = m ? 'member' : (f!.role as Role); d.userId = id; d.pendingCreds = null; ref.current = d; setS(d) },
      setPrefs: (p) => { const d = structuredClone(cur()); d.prefs = { ...d.prefs, ...p }; ref.current = d; setS(d) },
      reset: () => { const keep = cur().prefs; const d = applyOrg15(createSeed()); d.prefs = { ...keep }; try { localStorage.removeItem(KEY) } catch { /* */ } ref.current = d; setS(d) },
      markRead: (id) => { mut((d) => { d.notices.forEach((x) => { if (x.to === d.userId && (!id || x.id === id)) x.read = true }); return { ok: true, msg: '' } }) },

      scan: (sessionId, code, opts) => {
        const den = deny('attendance.scan', sesCls(sessionId)); if (den) return den
        const st = cur()
        const ses = st.sessions.find((x) => x.id === sessionId)
        if (!ses || ses.status !== 'open') return { ok: false, msg: 'الجلسة دي مش مفتوحة. التسجيل بيتم في الجلسة المفتوحة بس.', data: { kind: 'closed' } }
        const me = userOf(st, st.userId)
        if (st.role === 'servant' && ses.classId !== me.classId) return { ok: false, msg: 'الجلسة دي لفصل تاني', data: { kind: 'other' } }
        const time = opts?.time ?? R.localISO(new Date()).slice(11)
        if (!st.online) {
          return mut((d) => { d.offlineQueue.push({ id: nid('q'), kind: 'scan', sessionId, code, at: today().slice(0, 10) + 'T' + time, savedAt: R.localISO(new Date()), status: 'pending', tries: 0, by: d.userId, deviceId: d.deviceId ?? 'D1', opId: opId(d) }); return { ok: true, msg: 'اتحفظ على الموبايل وهيتبعت لما النت يرجع', data: { kind: 'queued' } } })
        }
        const p = R.parseQr(code, Date.now(), st.config)
        if (!p.ok) return { ok: false, msg: p.reason === 'expired' ? 'الكود ده قديم. اطلب من المخدوم يفتح الكود من التطبيق تاني.' : 'الكود ده مش كود توكن صالح', data: { kind: p.reason } }
        const m = st.members.find((x) => x.id === p.memberId)
        if (!m) return { ok: false, msg: 'المخدوم ده مش موجود', data: { kind: 'invalid' } }
        if (!m.active) return { ok: false, msg: `حساب ${m.name.split(' ')[0]} متوقف. كلّم أمين الخدمة.`, data: { kind: 'invalid' } }
        if (m.classId !== ses.classId) return { ok: false, msg: `${m.name} مش في الفصل ده`, data: { kind: 'other', member: m.id } }
        if (st.attendance.some((a) => a.sessionId === sessionId && a.memberId === m.id && a.status !== 'cancelled')) return { ok: false, msg: `${m.name} اتسجلت/اتسجل في الجلسة دي قبل كده`, data: { kind: 'dup', member: m.id } }
        return mut((d) => {
          const r = registerAttendance(d, d.sessions.find((x) => x.id === sessionId)!, m.id, time, {})
          return { ok: true, msg: `${m.name} اتسجّل`, data: { kind: 'ok', member: m.id, ...r } }
        })
      },
      manual: (sessionId, memberId, reason) => {
        const den = deny('attendance.manual', { memberId }) ?? deny('attendance.manual', sesCls(sessionId)); if (den) return den
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب التسجيل اليدوي' }
        const st = cur()
        const ses = st.sessions.find((x) => x.id === sessionId)
        if (!ses || ses.status !== 'open') return { ok: false, msg: 'الجلسة مش مفتوحة' }
        if (st.attendance.some((a) => a.sessionId === sessionId && a.memberId === memberId && a.status !== 'cancelled')) return { ok: false, msg: 'متسجل في الجلسة دي قبل كده' }
        if (!st.online) { // offline-first: saved on this device, sent with the next sync; the server decides (one attendance, one reward)
          const dev = st.deviceId ?? 'D1'
          if (st.offlineQueue.some((q) => q.kind === 'manual' && q.sessionId === sessionId && q.memberId === memberId && (q.deviceId ?? 'D1') === dev)) return { ok: false, msg: 'متسجل على الموبايل ده ومستني المزامنة' }
          return mut((d) => { d.offlineQueue.push({ id: nid('q'), kind: 'manual', sessionId, code: '', memberId, note: reason, at: R.localISO(new Date()), savedAt: R.localISO(new Date()), status: 'pending', tries: 0, by: d.userId, deviceId: dev, opId: opId(d) }); return { ok: true, msg: `اتحفظ على الموبايل (من غير نت) — هيتبعت مع المزامنة`, data: { kind: 'queued' } } })
        }
        return mut((d) => {
          const r = registerAttendance(d, d.sessions.find((x) => x.id === sessionId)!, memberId, R.localISO(new Date()).slice(11), { manual: true, reason })
          const since = R.addDays(today(), -30)
          const count = d.attendance.filter((a) => a.manual && a.memberId === memberId && a.by === d.userId && a.at >= since).length
          const flag = count >= d.config.manualFlagThreshold
          audit(d, 'تسجيل يدوي', `حضور يدوي لـ ${name(d, memberId)} — السبب: ${reason}${flag ? ` (المرة رقم ${count} في 30 يوم)` : ''}`, flag)
          if (flag) notify(d, 'a1', { title: 'نمط حضور يدوي متكرر', body: `${name(d, d.userId)} سجّل ${name(d, memberId)} يدوي ${count} مرات في 30 يوم.`, kind: 'system', route: 'a-audit' })
          return { ok: true, msg: `اتسجل يدوي${r.tokens ? ` +${r.tokens}` : ''}`, data: r }
        })
      },
      setOnline: (on) => { mut((d) => { d.online = on; return { ok: true, msg: '' } }) },
      sync: (opts) => {
        const st = cur()
        if (!st.online) return { ok: false, msg: 'لسه مفيش نت' }
        const todo = st.offlineQueue.filter((q) => (q.status ?? 'pending') !== 'review')
        if (!todo.length) { mut((d) => { d.lastSyncAt = nowISO(); return { ok: true, msg: '' } }); return { ok: true, msg: st.offlineQueue.length ? 'المستني محتاج مراجعة يدوية' : 'مفيش حاجة مستنية' } }
        return mut((d) => {
          let ok = 0, rej = 0, retry = 0, review = 0, dup = 0, sent = 0, cut = false
          const keep: State['offlineQueue'] = []
          const done = new Set(d.syncedOps ?? [])
          const res = (q: State['offlineQueue'][number], status: 'synced' | 'duplicate' | 'rejected', reason?: string, memberId?: string) => { (d.syncResults ??= []).unshift({ opId: q.opId ?? q.id, kind: q.kind ?? 'scan', status, reason, at: nowISO(), memberId: memberId ?? q.memberId, deviceId: q.deviceId, by: q.by }); if (q.opId) done.add(q.opId) }
          for (const q of d.offlineQueue) {
            if ((q.status ?? 'pending') === 'review') { keep.push(q); continue }
            // connection lost in the middle of the sync: everything not yet confirmed stays on the device
            if (opts?.failAfter != null && sent >= opts.failAfter) { q.status = 'failed'; q.reason = 'النت فصل أثناء المزامنة — هنكمل المرة الجاية'; q.tries = (q.tries ?? 0) + 1; keep.push(q); cut = true; continue }
            sent++
            // idempotency: an operation the server already confirmed is never applied twice (retry after a lost acknowledgement)
            if (q.opId && done.has(q.opId)) continue
            if (q.kind === 'withdraw') {
              const chk = R.withdrawCheck(d, q.memberId!, q.amount ?? 0, today())
              if (!chk.ok) { rej++; res(q, 'rejected', 'السيرفر رفض الطلب: ' + chk.reason); notify(d, q.memberId!, { title: 'طلب السحب اترفض', body: chk.reason ?? '', kind: 'withdraw', route: 'm-wallet' }); continue }
              const at = nowISO(); const h = addTx(d, { memberId: q.memberId!, at, item: 'withdraw_hold', amount: -(q.amount ?? 0), kind: 'hold', by: q.memberId!, source: 'حجز طلب سحب كاش (اتسجل من غير نت)' })
              d.withdrawals.unshift({ id: nid('w'), memberId: q.memberId!, amount: q.amount ?? 0, at, status: 'pending', holdTx: h.id })
              notify(d, 'a1', { title: 'طلب سحب جديد', body: `${name(d, q.memberId!)} طلب ${R.n(q.amount ?? 0)} توكن (اتبعت بعد رجوع النت).`, kind: 'withdraw', route: 'a-finance' })
              ok++; res(q, 'synced'); continue
            }
            const ses = d.sessions.find((x) => x.id === q.sessionId)
            // transient: session data not available on this device yet → keep and retry (max 5)
            if (!ses) { q.tries = (q.tries ?? 0) + 1; if (q.tries < 5) { q.status = 'failed'; q.reason = 'بيانات الجلسة مش متاحة — هنحاول تاني'; keep.push(q); retry++ } else { rej++; res(q, 'rejected', 'الجلسة مش موجودة بعد 5 محاولات'); audit(d, 'مسح من غير نت اترفض', 'الجلسة مش موجودة بعد 5 محاولات') } continue }
            // server-side re-authorisation: the permission of the person who recorded it is checked again now
            const actor = d.staff.find((x) => x.id === q.by)
            if (q.by && actor && (actor.active === false || actor.suspended)) { rej++; res(q, 'rejected', 'الحساب اللي سجّل العملية اتوقف قبل المزامنة'); audit(d, 'عملية من غير نت اترفضت', `${actor.name} متوقف — العملية ما اتطبقتش`, true); continue }
            if (q.kind === 'manual') {
              const mm = d.members.find((x) => x.id === q.memberId)
              if (!mm || mm.classId !== ses.classId || !mm.active) { rej++; res(q, 'rejected', 'المخدوم مش في الفصل ده أو حسابه متوقف'); continue }
              if (d.attendance.some((x) => x.sessionId === ses.id && x.memberId === mm.id && x.status !== 'cancelled')) { dup++; res(q, 'duplicate', 'اتسجل قبل كده (غالبًا من جهاز تاني) — حضور واحد وتوكن مرة واحدة'); audit(d, 'عملية مكررة بعد المزامنة', `حضور ${mm.name} اتسجل من أكتر من جهاز — اتحسب مرة واحدة (${q.deviceId ?? ''})`); continue }
              const r = registerAttendance(d, ses, mm.id, q.at.slice(11), { manual: true, offline: true, reason: q.note })
              audit(d, 'تسجيل يدوي', `حضور يدوي لـ ${mm.name} — السبب: ${q.note ?? ''} (اتسجل من غير نت)`)
              void r; ok++; res(q, 'synced'); continue
            }
            const p = R.parseQr(q.code, Date.parse(q.at) || Date.now(), d.config)
            const p2 = R.parseQr(q.code, Date.now(), d.config)
            const m = p.ok ? d.members.find((x) => x.id === p.memberId) : p2.ok ? d.members.find((x) => x.id === p2.memberId) : undefined
            // suspicious: code not valid at the recorded scan time, or recorded time far from when it was saved → manual review, never auto-accepted
            const drift = q.savedAt ? Math.abs((Date.parse(q.savedAt) || 0) - (Date.parse(q.at) || 0)) / 60000 : 0
            if (!p.ok && p.reason === 'expired' || drift > 15) { const pm = q.code.split('-')[1]; q.status = 'review'; q.memberId = m?.id ?? d.members.find((x) => x.id === pm)?.id; q.reason = drift > 15 ? 'وقت المسح بعيد عن وقت الحفظ' : 'الكود ماكانش صالح في وقت المسح المسجل'; keep.push(q); review++; continue }
            if (m && d.attendance.some((a) => a.sessionId === ses.id && a.memberId === m.id && a.status !== 'cancelled')) { rej++; dup++; res(q, 'duplicate', 'اتسجل قبل كده (مكرر أو من جهاز تاني) — اتحسب مرة واحدة', m.id); audit(d, 'عملية مكررة بعد المزامنة', `مسح مكرر لـ ${m.name} — اتحسب مرة واحدة`); continue }
            if (!p.ok || !m || m.classId !== ses.classId) { rej++; res(q, 'rejected', 'كود مش صالح أو المخدوم مش في الفصل', m?.id); continue }
            registerAttendance(d, ses, m.id, q.at.slice(11), { offline: true }); ok++; res(q, 'synced', undefined, m.id)
          }
          d.offlineQueue = keep
          d.syncedOps = [...done].slice(-500); d.syncResults = (d.syncResults ?? []).slice(0, 60)
          if (!cut) d.lastSyncAt = nowISO()
          if (review) audit(d, 'مسح من غير نت محتاج مراجعة', `${review} تسجيل متعلّم للمراجعة اليدوية`, true)
          if (cut) return { ok: false, msg: `النت فصل أثناء المزامنة: اتبعت ${ok}، و${keep.filter((x) => x.status === 'failed').length} لسه على الموبايل وهيتبعتوا المرة الجاية`, data: { synced: ok, kept: keep.filter((x) => x.status === 'failed').map((x) => x.opId ?? x.id) } }
          return { ok: true, msg: `اتبعت ${ok}${rej ? `، و${rej} اترفضوا (مكرر أو مش في الفصل)` : ''}${retry ? `، و${retry} هيتعاد إرسالهم` : ''}${review ? `، و${review} محتاجين مراجعة` : ''}` }
        })
      },
      setDevice: (id) => { mut((d) => { d.deviceId = id; return { ok: true, msg: '' } }) },
      setLastSync: (h) => { mut((d) => { d.lastSyncAt = new Date(Date.now() - h * 3600000).toISOString(); return { ok: true, msg: '' } }) },
      /** decision on a suspicious offline scan: accept = manual attendance with the review reason (audited), reject = drop */
      reviewOffline: (qid: string, accept: boolean, reason: string) => {
        const st = cur(); const q = st.offlineQueue.find((x) => x.id === qid)
        if (!q || q.status !== 'review') return { ok: false, msg: 'مفيش تسجيل محتاج مراجعة' }
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب القرار' }
        if (!accept) return mut((d) => { d.offlineQueue = d.offlineQueue.filter((x) => x.id !== qid); audit(d, 'رفض مسح من غير نت', `${q.memberId ? name(d, q.memberId) : ''} — ${reason}`); return { ok: true, msg: 'اترفض' } })
        if (!q.memberId) return { ok: false, msg: 'الكود مش معروف لمخدوم — ارفضه' }
        const den = deny('attendance.manual', { memberId: q.memberId }); if (den) return den
        const ses = st.sessions.find((x) => x.id === q.sessionId)
        if (!ses) return { ok: false, msg: 'الجلسة مش موجودة' }
        if (st.attendance.some((a) => a.sessionId === ses.id && a.memberId === q.memberId && a.status !== 'cancelled')) return mut((d) => { d.offlineQueue = d.offlineQueue.filter((x) => x.id !== qid); return { ok: true, msg: 'متسجل قبل كده — اتشال من القايمة' } })
        return mut((d) => { registerAttendance(d, ses, q.memberId!, q.at.slice(11), { manual: true, offline: true, reason: 'مراجعة مسح من غير نت: ' + reason }); d.offlineQueue = d.offlineQueue.filter((x) => x.id !== qid); audit(d, 'قبول مسح من غير نت بعد المراجعة', `${name(d, q.memberId!)} — ${reason}`, true); return { ok: true, msg: 'اتسجل بعد المراجعة' } })
      },
      createSession: (p) => {
        const den = deny('sessions.manage', { classId: p.classId }); if (den) return den
        if (p.start >= p.end) return { ok: false, msg: 'وقت النهاية لازم يكون بعد البداية' }
        return mut((d) => {
          const isToday = p.date === today().slice(0, 10)
          const ses: Session = { id: nid('ss'), title: p.type === 'vespers' ? 'عشية' : p.type === 'meeting' ? 'الاجتماع الأسبوعي' : p.type === 'liturgy' ? 'القداس' : 'حدث', status: isToday ? 'open' : 'scheduled', createdBy: d.userId, ...p }
          d.sessions.push(ses); audit(d, 'جلسة حضور', `جلسة ${ses.title} ${p.date} ${p.start}–${p.end}`)
          return { ok: true, msg: isToday ? 'الجلسة اتفتحت' : 'الجلسة اتجدولت', data: ses.id }
        })
      },
      setSessionStatus: (id, status) => {
        const den = deny('sessions.manage', sesCls(id)); if (den) return den
        const s0 = cur().sessions.find((y) => y.id === id); if (!s0) return { ok: false, msg: 'الجلسة مش موجودة' }
        // reopening a closed session is allowed only inside the 48-hour attendance window (§227); later fixes go through attendance corrections
        if (status === 'open' && s0.status === 'closed') { const lim = R.localISO(new Date(Date.now() - 2 * 86400000)).slice(0, 10); if (s0.date < lim) return { ok: false, msg: 'عدّى أكتر من 48 ساعة — استخدم تصحيح الحضور بدل إعادة الفتح' } }
        return mut((d) => { const x = d.sessions.find((y) => y.id === id)!; const was = x.status; x.status = status; if (was !== status) audit(d, 'جلسة حضور', `${status === 'closed' ? 'قفل' : was === 'closed' ? 'إعادة فتح' : 'فتح'} ${x.title} ${x.date}`); return { ok: true, msg: status === 'closed' ? 'الجلسة اتقفلت' : was === 'closed' ? 'الجلسة اتفتحت تاني' : 'الجلسة اتفتحت' } })
      },
      /** edit a pastoral note (§227): the author, or a reviewer in scope, may correct the text; earlier text is kept in its history */
      editFollowUp: (id, note, why) => {
        const st = cur(); const f = st.followups.find((x) => x.id === id); if (!f) return { ok: false, msg: 'مش موجود' }
        const reviewer = st.role === 'admin' && R.memberInScope(st, st.userId, f.memberId)
        if (f.by !== st.userId && !reviewer) return { ok: false, msg: 'التعديل لصاحب الملاحظة أو أمين الأسرة' }
        if (deny('follow.class', { memberId: f.memberId }) && !reviewer) return { ok: false, msg: 'المخدوم ده برا نطاقك' }
        if (note.trim().length < 3) return { ok: false, msg: 'اكتب الملاحظة' }
        if (why.trim().length < 3) return { ok: false, msg: 'اكتب سبب التعديل' }
        if (note.trim() === f.note) return { ok: false, msg: 'مفيش تغيير' }
        return mut((d) => { const x = d.followups.find((y) => y.id === id)!; (x.edits ??= []).unshift({ at: nowISO(), by: d.userId, note: x.note, why: why.trim() }); x.note = note.trim(); audit(d, 'تعديل ملاحظة افتقاد', `${d.members.find((m) => m.id === x.memberId)?.name ?? ''} — ${why.trim()}`); return { ok: true, msg: 'الملاحظة اتعدّلت والنص القديم محفوظ في السجل' } })
      },
      /** reopen a closed event for booking (§227) when its date is still ahead; existing bookings are untouched */
      reopenEvent: (id, why) => {
        const st = cur(); const e = st.events.find((x) => x.id === id); if (!e) return { ok: false, msg: 'الحدث مش موجود' }
        const den = deny('events.manage', e.familyId ? { familyId: e.familyId } : undefined); if (den) return den
        if (e.status === 'open') return { ok: false, msg: 'الحدث مفتوح بالفعل' }
        if (e.status !== 'closed') return { ok: false, msg: 'إعادة الفتح للحدث المقفول بس' }
        if (e.date <= today().slice(0, 10)) return { ok: false, msg: 'ميعاد الحدث عدّى — مينفعش يتفتح تاني' }
        if (why.trim().length < 3) return { ok: false, msg: 'اكتب سبب إعادة الفتح' }
        return mut((d) => { const x = d.events.find((y) => y.id === id)!; x.status = 'open'; if (x.deadline && x.deadline < today().slice(0, 10)) x.deadline = x.date; audit(d, 'إعادة فتح حدث', `${x.title} — ${why.trim()}`); return { ok: true, msg: 'الحدث اتفتح للحجز تاني' } })
      },
      followUp: (memberId, note, channel) => {
        const den = deny('follow.class', { memberId }); if (den) return den
        if (note.trim().length < 3) return { ok: false, msg: 'اكتب ملاحظة قصيرة عن الافتقاد' }
        return mut((d) => { d.followups.unshift({ id: nid('f'), memberId, at: nowISO(), by: d.userId, note, channel, classId: d.members.find((m) => m.id === memberId)?.classId }); return { ok: true, msg: 'اتسجل الافتقاد' } })
      },
      award: (memberIds, activity, sourceRef) => {
        const den = deny('award.evaluation') ?? memberIds.map((id) => deny('award.evaluation', { memberId: id })).find(Boolean) ?? null; if (den) return den
        if (!R.SCORE_ACTIVITIES.includes(activity)) return { ok: false, msg: 'النشاط ده مش من البنود التقييمية' }
        if (!memberIds.length) return { ok: false, msg: 'اختار مخدوم على الأقل' }
        return mut((d) => {
          const res: { id: string; ok: boolean; amount: number; reason: string }[] = []
          for (const id of memberIds) {
            const c = R.checkAward(d, id, activity, today(), sourceRef)
            if (!c.ok) { res.push({ id, ok: false, amount: 0, reason: c.reason }); continue }
            const t = addTx(d, { memberId: id, at: nowISO(), item: activity, amount: c.amount, kind: 'earn', by: d.userId, source: 'خادم التقييم — ' + R.ACTIVITY[activity].label, ref: sourceRef })
            d.awards.unshift({ id: nid('aw'), at: t.at, by: d.userId, memberId: id, activity, amount: c.amount, txId: t.id })
            notify(d, id, { title: `${c.amount} توكن اتضافت`, body: R.ACTIVITY[activity].label, kind: 'token', route: 'm-wallet' })
            res.push({ id, ok: true, amount: c.amount, reason: c.reason })
          }
          const okN = res.filter((r) => r.ok).length
          audit(d, 'منح تقييمي', `${R.ACTIVITY[activity].label} لـ ${okN} من ${memberIds.length}`)
          return { ok: okN > 0, msg: okN ? `اتسجل لـ ${okN}` : 'ما اتسجلش لحد', data: res }
        })
      },
      bible: (correct) => {
        if (cur().config.features.bible === false) return { ok: false, msg: 'الخاصية دي مقفولة' }
        const st = cur(); const id = st.userId; const d0 = today().slice(0, 10)
        if (st.bibleAnswered.includes(id + d0)) return { ok: false, msg: 'جاوبتِ سؤال النهارده' }
        return mut((d) => {
          d.bibleAnswered.push(id + d0)
          if (!correct) return { ok: true, msg: 'إجابة مش مظبوطة. سؤال جديد بكرة.', data: 0 }
          const ws = R.addDays(d0 + 'T00:00', -((new Date().getDay() + 1) % 7))
          const got = d.ledger.filter((t) => t.memberId === id && t.item === 'bible' && t.at >= ws).reduce((a, t) => a + t.amount, 0)
          const amt = Math.min(d.config.values.bible, d.config.bibleWeeklyCap - got)
          if (amt <= 0) return { ok: true, msg: `إجابة صح. وصلتِ لسقف الأسبوع (${d.config.bibleWeeklyCap}).`, data: 0 }
          addTx(d, { memberId: id, at: nowISO(), item: 'bible', amount: amt, kind: 'earn', by: 'system', source: 'تلقائي — سؤال الكتاب المقدس' })
          return { ok: true, msg: `إجابة صح. +${amt} توكن`, data: amt }
        })
      },
      book: (eventId, tokens, opts = {}) => {
        if (!Number.isInteger(tokens) || tokens < 0) return { ok: false, msg: 'عدد التوكن لازم يكون رقم صحيح من 0 وطالع' }
        const st = cur(); const e = st.events.find((x) => x.id === eventId)!
        const onBehalf = !!opts.memberId && opts.memberId !== st.userId
        if (onBehalf) { const den = deny('bookings.onbehalf', { memberId: opts.memberId }); if (den) return den } else { const den = deny('events.book'); if (den) return den }
        const m = st.members.find((x) => x.id === (opts.memberId ?? st.userId))!
        if (!m.active) return { ok: false, msg: 'الحساب ده متوقف' }
        const me = userOf(st, st.userId)
        if (onBehalf && st.role === 'servant' && m.classId !== me.classId) return { ok: false, msg: 'المخدوم ده مش في فصلك' }
        if (e.familyId && R.familyOfClass(st, m.classId) !== e.familyId) return { ok: false, msg: 'الحدث ده لأسرة تانية' }
        if (e.status !== 'open') return { ok: false, msg: 'الحجز مش مفتوح دلوقتي' }
        if (today() > e.deadline) return { ok: false, msg: 'آخر موعد للحجز عدّى' }
        if (st.bookings.some((b) => b.eventId === eventId && b.memberId === m.id && [...R.ACTIVE, 'waitlisted'].includes(b.status))) return { ok: false, msg: `${onBehalf ? m.name + ' عنده' : 'عندك'} حجز في الحدث ده` }
        // one eligibility decision: member exceptions bypass only what they exempt; capacity, deadlines, payment and approvals still apply
        const dec = X.decide(st, m, e, today(), { onBehalfBy: onBehalf ? st.userId : undefined })
        if (!dec.attendance.ok) return { ok: false, msg: dec.attendance.text }
        if (dec.tokenExempt && !dec.voluntary) tokens = 0 // never deduct an exempted member's tokens automatically
        if (!Number.isInteger(tokens) || tokens < 0) return { ok: false, msg: 'عدد التوكن لازم يكون رقم صحيح من 0 وطالع' }
        const w = R.wallet(st.ledger, st.withdrawals, m.id)
        const min = dec.effectiveMin
        if (tokens < min) return { ok: false, msg: `أقل حاجة ${min} توكن (${e.minPct}%)` }
        const decision: BookingDecision = { exceptionId: dec.exceptionId, exceptionVersion: dec.exceptionVersion, eventException: dec.attendance.byEvent || undefined, attendanceExempt: dec.attendance.exempt, tokenExempt: dec.tokenExempt, eventMin: dec.eventMin, effectiveMin: dec.effectiveMin, at: nowISO() }
        if (tokens > w.available) return { ok: false, msg: 'الرصيد مش مكفّي' }
        if (tokens > e.price) return { ok: false, msg: 'أكتر من سعر الحدث' }
        const cash = e.price - tokens
        const method = opts.method ?? 'cash'
        if (cash > 0 && (st.config.payMethods[method] === false || e.methods?.[method] === false)) return { ok: false, msg: `الدفع ${method === 'cash' ? 'كاش' : 'InstaPay'} مش متاح للحدث ده` }
        const payNow = Math.max(0, Math.min(cash, Math.round(opts.payNow ?? 0)))
        if (payNow > 0 && opts.method === 'instapay' && opts.ref && R.duplicateRef(st, opts.ref)) return { ok: false, msg: 'الرقم المرجعي ده اتستخدم قبل كده' }
        if (payNow > 0 && opts.method === 'instapay' && !onBehalf) {
          if (!opts.shot) return { ok: false, msg: 'ارفع صورة تحويل InstaPay' }
          if (!(opts.ref ?? '').trim()) return { ok: false, msg: 'اكتب الرقم المرجعي للتحويل' }
        }
        const seats = R.seatsInfo(st, e, m.classId)
        return mut((d) => {
          const at = nowISO()
          const approver = d.role !== 'member' && R.canApprove(d, { memberId: m.id, eventId } as Booking, d.userId)
          if (seats.left <= 0) {
            d.bookings.push({ id: nid('b'), eventId, memberId: m.id, at, decision, tokens: 0, cashDue: 0, cashPaid: 0, waitTokens: tokens, status: 'waitlisted', approval: 'approved', payments: [], planMethod: opts.method, bookedBy: d.userId, history: [{ at, status: 'waitlisted', note: e.quota.on ? 'انضم لقايمة انتظار الفصل' : 'انضم لقايمة الانتظار' }] })
            notify(d, m.id, { title: 'انضميت لقايمة الانتظار', body: `${e.title}. أول ما مكان يفضى ويكون دورك هيتأكد لك ويوصلك إشعار.`, kind: 'booking', route: 'm-events' })
            return { ok: true, msg: onBehalf ? `${m.name} انضم لقايمة الانتظار` : 'انضميت لقايمة الانتظار', data: { waitlisted: true } }
          }
          const needs = e.needsApproval && !approver
          const b: Booking = { id: nid('b'), eventId, memberId: m.id, at, decision, tokens, cashDue: cash, cashPaid: 0, status: 'pending_payment', deadline: R.addDays(at, e.payDays), approval: needs ? 'pending' : 'approved', approvedBy: needs ? undefined : d.userId, payments: [], planMethod: opts.method ?? 'cash', bookedBy: d.userId, history: [] }
          if (payNow > 0) {
            const p: Payment = { id: nid('pay'), amount: payNow, method: opts.method ?? 'cash', ref: opts.ref?.trim() || undefined, shot: opts.shot, at, by: d.userId, status: approver ? 'verified' : 'submitted', decidedBy: approver ? d.userId : undefined, decidedAt: approver ? at : undefined }
            b.payments.push(p)
          }
          sync(b)
          b.history.push({ at, status: b.status, note: (onBehalf ? `حجز بواسطة ${name(d, d.userId)}` : 'حجز من التطبيق') + `: ${tokens} توكن` + (needs ? ' — مستني اعتماد الخادم المسؤول' : '') })
          d.bookings.push(b)
          if (decision.exceptionId && (decision.attendanceExempt || decision.tokenExempt)) { const x = d.exceptions.find((y) => y.id === decision.exceptionId); if (x) x.history.unshift({ at, by: d.userId, what: 'اتطبق على حجز: ' + e.title }); audit(d, 'استثناء اتطبق على حجز', `${m.name} — ${e.title} — ${decision.tokenExempt ? 'من غير توكن، كاش بالكامل' : 'بدون شرط الحضور'}`) }
          if (tokens && needs) { addTx(d, { memberId: m.id, at, item: 'booking_hold', amount: -tokens, kind: 'hold', by: d.userId, source: 'توكن محجوزة لحد اعتماد: ' + e.title, ref: b.id }); b.holdTokens = tokens }
          else if (tokens) addTx(d, { memberId: m.id, at, item: 'booking', amount: -tokens, kind: 'spend', by: d.userId, source: 'حجز: ' + e.title, ref: b.id })
          const coll = R.collectorName(d, e, m.classId)
          notify(d, m.id, { title: needs ? 'حجزك اتسجل ومستني الاعتماد' : b.status === 'confirmed' ? 'حجزك اتأكد' : 'حجزك اتسجل', body: needs ? T(d, 'bookingPending', { 'الحدث': e.title, 'المسؤول': coll }) + (tokens ? ` ${tokens} توكن محجوزة لحد الاعتماد.` : '') : b.cashDue > b.cashPaid ? `ادفع ${b.cashDue - b.cashPaid} جنيه لـ ${coll} قبل ${R.fmtDate(b.deadline!)}.` : 'الحجز مدفوع بالكامل.', kind: 'booking', route: 'm-events' })
          if (needs || b.payments.some((p) => p.status === 'submitted')) approversOf(d, b).forEach((id) => notify(d, id, { title: 'حجز مستني اعتمادك', body: `${m.name} — ${e.title}${payNow && opts.method === 'instapay' ? ` (InstaPay ${payNow} جنيه)` : ''}`, kind: 'booking', route: d.staff.find((x) => x.id === id)?.role === 'admin' ? 'a-approvals' : 's-approvals' }))
          audit(d, onBehalf ? 'حجز نيابة عن مخدوم' : 'حجز', `${m.name} — ${e.title}: ${tokens} توكن${payNow ? ` + ${payNow} ${opts.method === 'instapay' ? 'InstaPay' : 'كاش'}` : ''}`)
          return { ok: true, msg: needs ? 'الحجز اتسجل ومستني اعتماد الخادم' : b.status === 'confirmed' ? 'الحجز اتأكد' : 'الحجز اتسجل', data: { bookingId: b.id } }
        })
      },
      submitPayment: (bookingId, p) => {
        const st = cur(); const b = st.bookings.find((x) => x.id === bookingId)
        if (!b || b.memberId !== st.userId) return { ok: false, msg: 'الحجز ده مش بتاعك' }
        const left = b.cashDue - b.cashPaid - R.submittedPaid(b)
        if (p.amount <= 0 || p.amount > left) return { ok: false, msg: `المبلغ لازم يكون من 1 لـ ${left}` }
        if (!p.shot) return { ok: false, msg: 'ارفع صورة التحويل' }
        if (!p.ref.trim()) return { ok: false, msg: 'اكتب الرقم المرجعي' }
        if (R.duplicateRef(st, p.ref, b.id) || b.payments.some((x) => x.ref === p.ref.trim() && x.status !== 'rejected')) return { ok: false, msg: 'الرقم المرجعي ده اتستخدم قبل كده' }
        if (['cancelled', 'refunded'].includes(b.status)) return { ok: false, msg: 'الحجز ده اتلغى' }
        return mut((d) => {
          const bb = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === bb.eventId)!; const at = nowISO()
          bb.payments.push({ id: nid('pay'), amount: p.amount, method: 'instapay', ref: p.ref.trim(), shot: p.shot, at, by: d.userId, status: 'submitted' })
          bb.history.push({ at, status: bb.status, note: `اتبعت تحويل InstaPay بـ ${p.amount} جنيه — مستني المراجعة` })
          approversOf(d, bb).forEach((id) => notify(d, id, { title: 'تحويل InstaPay مستني مراجعتك', body: `${name(d, bb.memberId)} — ${e.title}: ${p.amount} جنيه`, kind: 'booking', route: d.staff.find((x) => x.id === id)?.role === 'admin' ? 'a-approvals' : 's-approvals' }))
          return { ok: true, msg: 'التحويل اتبعت للمراجعة' }
        })
      },
      decideBooking: (bookingId, approve, reason) => {
        const den = deny('approvals.class', bkMem(bookingId)); if (den) return den
        const st = cur(); const b = st.bookings.find((x) => x.id === bookingId)
        if (!b || !R.canApprove(st, b, st.userId)) return { ok: false, msg: 'الحجز ده مش ضمن اعتماداتك' }
        if (b.approval !== 'pending') return { ok: false, msg: 'الحجز ده اتقرر قبل كده' }
        if (!approve && !(reason ?? '').trim()) return { ok: false, msg: 'اكتب سبب الرفض' }
        return mut((d) => {
          const bb = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === bb.eventId)!; const at = nowISO()
          if (approve) {
            approveBooking(d, bb, at); sync(bb)
            bb.history.push({ at, status: bb.status, note: `اتعتمد من ${name(d, d.userId)}` })
            notify(d, bb.memberId, { title: 'حجزك اتعتمد', body: T(d, 'bookingApproved', { 'الحدث': e.title, 'الباقي': left(bb) > 0 ? `باقي ${left(bb)} جنيه قبل ${R.fmtDate(bb.deadline!)}.` : 'الحجز مؤكد.' }), kind: 'booking', route: 'm-events' })
          } else {
            bb.approval = 'rejected'; bb.status = 'cancelled'
            bb.payments.forEach((p) => { if (p.status === 'submitted') { p.status = 'rejected'; p.reason = reason; p.decidedBy = d.userId; p.decidedAt = at } })
            bb.history.push({ at, status: 'cancelled', note: `اترفض: ${reason}` })
            if (bb.holdTokens) { const h = bb.holdTokens; settleHold(d, bb, false, at); bb.history.push({ at, status: 'cancelled', note: `فك حجز ${h} توكن ورجوعها للرصيد` }) }
            else if (bb.tokens) { addTx(d, { memberId: bb.memberId, at, item: 'refund', amount: bb.tokens, kind: 'refund', by: d.userId, source: 'رجوع توكن حجز مرفوض: ' + e.title, ref: bb.id }); bb.refundTokens = bb.tokens; bb.status = 'refunded'; bb.history.push({ at, status: 'refunded', note: `رجوع ${bb.tokens} توكن` }) }
            if (bb.cashPaid > 0) { bb.refundCash = bb.cashPaid; bb.status = 'refunded'; bb.history.push({ at, status: 'refunded', note: `${bb.cashPaid} جنيه مستحقة للمخدوم` }) }
            notify(d, bb.memberId, { title: 'الحجز اترفض', body: T(d, 'bookingRejected', { 'الحدث': e.title, 'السبب': reason! }), kind: 'booking', route: 'm-events' })
            promoteNext(d, e.id, bb.memberId, at)
          }
          audit(d, approve ? 'اعتماد حجز' : 'رفض حجز', `${name(d, bb.memberId)} — ${e.title}${reason ? ' — ' + reason : ''}`)
          return { ok: true, msg: approve ? 'الحجز اتعتمد' : 'الحجز اترفض ورجعت التوكن' }
        })
      },
      decidePayment: (bookingId, paymentId, approve, reason) => {
        const den = deny('approvals.class', bkMem(bookingId)); if (den) return den
        const st = cur(); const b = st.bookings.find((x) => x.id === bookingId)
        if (!b || !R.canApprove(st, b, st.userId)) return { ok: false, msg: 'الدفعة دي مش ضمن اعتماداتك' }
        if (!approve && !(reason ?? '').trim()) return { ok: false, msg: 'اكتب سبب الرفض' }
        return mut((d) => {
          const bb = d.bookings.find((x) => x.id === bookingId)!; const p = bb.payments.find((x) => x.id === paymentId)!; const e = d.events.find((x) => x.id === bb.eventId)!; const at = nowISO()
          if (p.status !== 'submitted') return { ok: false, msg: 'الدفعة دي اتقررت قبل كده' }
          p.status = approve ? 'verified' : 'rejected'; p.decidedBy = d.userId; p.decidedAt = at; p.reason = reason
          if (approve) approveBooking(d, bb, at)
          sync(bb)
          bb.history.push({ at, status: bb.status, note: approve ? `تأكيد تحويل InstaPay بـ ${p.amount} جنيه` : `رفض تحويل InstaPay: ${reason}` })
          notify(d, bb.memberId, { title: approve ? 'التحويل اتأكد' : 'التحويل اترفض', body: approve ? T(d, 'paymentVerified', { 'الحدث': e.title, 'المبلغ': p.amount, 'الباقي': bb.status === 'confirmed' ? 'الحجز مؤكد.' : `باقي ${left(bb)} جنيه.` }) : T(d, 'paymentRejected', { 'الحدث': e.title, 'السبب': reason!, 'المهلة': R.fmtDate(bb.deadline ?? at) }), kind: 'booking', route: 'm-events' })
          audit(d, approve ? 'تأكيد دفعة' : 'رفض دفعة', `${name(d, bb.memberId)} — InstaPay ${p.amount} — مرجع ${p.ref}${reason ? ' — ' + reason : ''}`)
          return { ok: true, msg: approve ? (bb.status === 'confirmed' ? 'اتأكد والحجز بقى مؤكد' : 'اتأكد التحويل') : 'اترفض التحويل' }
        })
      },
      login: (username, password) => {
        const st = cur(); const u = username.trim().toLowerCase()
        const m = st.members.find((x) => x.username.toLowerCase() === u); const f = st.staff.find((x) => x.username.toLowerCase() === u)
        const acc = m ?? f
        if (!acc || acc.password !== password) return { ok: false, msg: 'اسم المستخدم أو كلمة السر غلط' }
        if (!acc.active || acc.suspended) return { ok: false, msg: 'الحساب ده متوقف — موقوف من المسؤول. كلّم المسؤول عن حسابك.', data: { suspended: true } }
        { const chId = m ? R.churchOfMember(st, m.id) : f!.role === 'super' ? undefined : R.churchOfStaff(st, f!.id); const ch = (st.churches ?? []).find((c) => c.id === chId); if (ch && ch.status !== 'active') return { ok: false, msg: `الكنيسة (${ch.name}) ${ch.status === 'suspended' ? 'موقوفة مؤقتًا' : 'مؤرشفة'} — كلّم مدير النظام.`, data: { suspended: true } } }
        const role: Role = m ? 'member' : (f!.role as Role)
        return mut((d) => { d.role = role; d.userId = acc.id; d.prefs.loggedIn = true; d.pendingCreds = null; const a2 = d.members.find((x) => x.id === acc.id) ?? d.staff.find((x) => x.id === acc.id); if (a2) a2.lastLoginAt = R.localISO(new Date()); for (const dv of d.devices) if (dv.userId === acc.id && dv.current) dv.loggedOut = false; return { ok: true, msg: 'أهلًا ' + acc.name.replace(/^أ\.\s*/, '').split(' ')[0], data: { role, mustChange: acc.mustChange } } })
      },
      changePassword: (pw) => {
        if (pw.length < 6) return { ok: false, msg: 'كلمة السر 6 حروف أو أرقام على الأقل' }
        return mut((d) => { const a = d.members.find((x) => x.id === d.userId) ?? d.staff.find((x) => x.id === d.userId)!; if (a.password === pw) return { ok: false, msg: 'اختار كلمة سر جديدة غير المؤقتة' }; a.password = pw; a.mustChange = false; d.regRequests.filter((r) => r.memberId === d.userId && r.status === 'approved').forEach((r) => { r.status = 'activated'; r.history.unshift({ at: nowISO(), by: d.userId, what: 'المخدوم دخل وفعّل حسابه' }) }); return { ok: true, msg: 'كلمة السر اتغيرت' } })
      },
      createMember: (p) => {
        const st = cur()
        if (!can(st.role, 'users.manage')) { const den = deny('accounts.class'); if (den) return den }
        if (!R.scopeOf(st, st.userId).classes.includes(p.classId)) return { ok: false, msg: 'الفصل ده مش ضمن تعييناتك' }
        // direct creation or a registration request, depending on the family's policy and who is adding
        return orgActions({ cur, mut, today, genPw, genUser, addTx, notify, audit }).registerOrCreate({ name: p.name, gender: p.gender, classId: p.classId, guardianPhone: p.guardianPhone, guardianName: p.guardianName, phone: p.phone, address: p.address, username: p.username, photo: p.photo, photoConsent: p.photoConsent })
      },
      updateMember: (id, p) => {
        const st = cur(); const m0 = st.members.find((x) => x.id === id)!; const me = userOf(st, st.userId)
        void me; const sc = R.scopeOf(st, st.userId)
        if (deny('users.manage', { memberId: id })) { const den = deny('accounts.class', { memberId: id }); if (den) return den }
        if (!sc.classes.includes(m0.classId) || (p.classId && !sc.classes.includes(p.classId))) return { ok: false, msg: 'المخدوم ده مش ضمن نطاقك' }
        if (p.classId && p.classId !== m0.classId) return { ok: false, msg: 'نقل المخدوم بيتم من «التعيينات والنقل» علشان يتسجل في تاريخه' }
        if (p.name !== undefined && p.name.trim().split(/\s+/).length < 2) return { ok: false, msg: 'اكتب الاسم الأول واسم الأب' }
        if (p.guardianPhone && !/^01[0-9]{9}$/.test(p.guardianPhone)) return { ok: false, msg: 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01' }
        return mut((d) => { const m = d.members.find((x) => x.id === id)!; Object.assign(m, p); audit(d, 'تعديل مخدوم', `${m.name}${p.active === false ? ' — اتوقف' : p.active ? ' — اتفعّل' : ''}${p.classId ? ' — فصل ' + d.classes.find((c) => c.id === p.classId)?.short : ''}`); return { ok: true, msg: 'اتحفظ' } })
      },
      createStaff: (p) => {
        const den = deny('users.manage'); if (den) return den
        if (p.name.trim().split(/\s+/).length < 2) return { ok: false, msg: 'اكتب الاسم بالكامل' }
        if (p.role === 'super') return { ok: false, msg: 'حسابات مدير النظام من شاشة الأمان بس' }
        if (p.role === 'servant' && !p.classId) return { ok: false, msg: 'اختار الفصل' }
        if (p.familyId && !R.generalOverFamily(cur(), cur().userId, p.familyId)) return { ok: false, msg: 'الأسرة دي مش ضمن كنيستك' }
        { const sc = R.scopeOf(cur(), cur().userId); if (p.role === 'servant' && !sc.classes.includes(p.classId!)) return { ok: false, msg: 'الفصل ده مش ضمن أسرتك' }; if (p.role !== 'servant' && !sc.general) return { ok: false, msg: 'أمين عام الخدمة بس اللي بيضيف أمناء وخدام تقييم' } }
        if (p.username) { const e = usernameError(cur(), p.username); if (e) return { ok: false, msg: e } }
        return mut((d) => {
          const id = nid('s'); const username = p.username?.trim().toLowerCase() || genUser(d); const password = genPw()
          d.staff.push({ churchId: p.role === 'servant' ? R.churchOfClass(d, p.classId) : p.familyId ? R.churchOfFamily(d, p.familyId) : R.churchOfStaff(d, d.userId), id, name: p.name.trim(), role: p.role, classId: p.role === 'servant' ? p.classId : undefined, hue: Math.floor(Math.random() * 360), username, password, mustChange: true, active: true, phone: p.phone, finance: p.role === 'servant' || p.role === 'admin' ? !!p.finance : undefined, assignments: p.role === 'servant' ? [{ id: nid('as'), classId: p.classId!, kind: 'primary', from: today().slice(0, 10) }] : undefined, familyId: p.role === 'admin' ? p.familyId : undefined })
          if (p.role === 'admin' && p.familyId && d.org.families.some((x) => x.id === p.familyId)) assignAdmin(d, p.familyId, id, 'أمين أسرة جديد')
          if (p.role === 'servant') d.orgHistory.unshift({ id: nid('oh'), personId: id, personKind: 'staff', kind: 'create', toClass: p.classId, toFamily: R.familyOfClass(d, p.classId), effective: today().slice(0, 10), reason: 'خادم جديد', by: d.userId, at: nowISO(), status: 'done' })
          d.pendingCreds = { name: p.name.trim(), username, password, phone: p.phone }
          audit(d, 'خادم جديد', `${p.name} — ${{ super: 'مدير النظام', servant: 'خادم الفصل', score: 'خادم التقييم', admin: 'أمين الخدمة' }[p.role]}`)
          return { ok: true, msg: 'الحساب اتعمل', data: id }
        })
      },
      updateStaff: (id, p0) => {
        const den = deny('users.manage'); if (den) return den
        const st = cur()
        // runtime whitelist (§202): TypeScript types are not enforced at runtime, so only these fields can change here;
        // general, overrides, role assignments and responsibilities have their own guarded actions
        const ALLOWED = ['name', 'role', 'classId', 'active', 'phone', 'finance'] as const
        if (Object.keys(p0).some((k) => !(ALLOWED as readonly string[]).includes(k))) return { ok: false, msg: 'الحقل ده مش بيتعدّل من هنا' }
        const p = p0
        const genActor = R.scopeOf(st, st.userId).general
        const tgt0 = st.staff.find((x) => x.id === id); if (!tgt0) return { ok: false, msg: 'الحساب مش موجود' }
        const changed = (k: string) => (p as Record<string, unknown>)[k] !== undefined && (p as Record<string, unknown>)[k] !== (tgt0 as unknown as Record<string, unknown>)[k] && !(k === 'finance' && !!p.finance === !!tgt0.finance)
        if (id === st.userId && ['role', 'classId', 'active', 'finance'].some(changed)) return { ok: false, msg: 'من حسابك تقدر تعدّل الاسم والموبايل بس' }
        if (!genActor && changed('role')) return { ok: false, msg: 'تغيير الدور بيعمله أمين عام الخدمة بس' }
        // the payment-approval delegation (collector) stays with the family admin for servants of their own family — enforced by the scope check below
        if (id !== st.userId && !R.staffInScope(st, st.userId, id)) return { ok: false, msg: 'الخادم ده برا نطاقك' }
        const admins = st.staff.filter((x) => x.role === 'admin' && x.active)
        const target = st.staff.find((x) => x.id === id)!
        if (!R.staffInScope(st, st.userId, id)) return { ok: false, msg: 'الخادم ده مش ضمن أسرتك' }
        if (target.role === 'admin' && !R.scopeOf(st, st.userId).general && id !== st.userId) return { ok: false, msg: 'أمناء الأسر بيديرهم أمين عام الخدمة' }
        if (p.classId && p.classId !== target.classId && target.role === 'servant') return { ok: false, msg: 'نقل الخادم بيتم من «التعيينات والنقل»' }
        if (target.role === 'admin' && admins.length === 1 && (p.active === false || (p.role && p.role !== 'admin'))) return { ok: false, msg: 'لازم يفضل أمين خدمة واحد على الأقل' }
        if (id === st.userId && (p.active === false || (p.role && p.role !== 'admin'))) return { ok: false, msg: 'مش هتقدر تشيل صلاحياتك بنفسك' }
        if (p.role === 'servant' && !(p.classId ?? target.classId)) return { ok: false, msg: 'اختار الفصل' }
        return mut((d) => {
          const f = d.staff.find((x) => x.id === id)!; const was = !!f.finance; Object.assign(f, p); if (f.role !== 'servant') { f.classId = undefined; f.finance = undefined }
          audit(d, 'تعديل خادم', `${f.name} — ${{ super: 'مدير النظام', servant: 'خادم الفصل', score: 'خادم التقييم', admin: 'أمين الخدمة' }[f.role]}${p.active === false ? ' — اتوقف' : ''}${p.finance !== undefined && p.finance !== was ? (p.finance ? ' — اتصرّح له باعتماد المدفوعات' : ' — اتشال تصريح اعتماد المدفوعات') : ''}`)
          const lost = (p.finance === false && was) || p.active === false || (p.role && p.role !== 'servant')
          const where = lost ? d.events.filter((e) => Object.values(e.collectors ?? {}).some((c) => c.primary === id || c.backup === id)).length : 0
          return { ok: true, msg: where ? `اتحفظ. الاعتمادات في ${where} أحداث هتروح للاحتياطي أو لأمين الخدمة` : 'اتحفظ' }
        })
      },
      resetPassword: (id) => {
        const st = cur(); const isMember = st.members.some((x) => x.id === id)
        if (!can(st.role, 'users.manage') && !(isMember && can(st.role, 'accounts.class'))) return { ok: false, msg: 'العملية دي مش ضمن صلاحيات دورك' }
        return mut((d) => { const a = d.members.find((x) => x.id === id) ?? d.staff.find((x) => x.id === id)!; a.password = genPw(); a.mustChange = true; d.pendingCreds = { name: a.name, username: a.username, password: a.password, phone: 'guardianPhone' in a ? a.guardianPhone : (a as Staff).phone }; audit(d, 'إعادة تعيين كلمة السر', a.name); return { ok: true, msg: 'اتعملت كلمة سر مؤقتة' } })
      },
      saveClass: (c) => {
        const den = deny('org.manage'); if (den) return den
        if (c.name.trim().length < 3 || !c.short.trim()) return { ok: false, msg: 'اكتب اسم الفصل والاسم المختصر' }
        if (!c.familyId || !R.scopeOf(cur(), cur().userId).families.includes(c.familyId)) return { ok: false, msg: 'اختار أسرة ضمن نطاقك' }
        if (cur().classes.some((x) => x.id !== c.id && x.name.trim() === c.name.trim() && !x.archived)) return { ok: false, msg: 'فيه فصل بنفس الاسم' }
        return mut((d) => {
          const i = d.classes.findIndex((x) => x.id === c.id)
          if (i >= 0) d.classes[i] = c; else { d.classes.push({ ...c, image: c.image ?? `gen:class:${c.id}` }); d.events.forEach((e) => { if (e.quota.seats[c.id] == null) e.quota.seats[c.id] = 0 }) }
          audit(d, i >= 0 ? 'تعديل فصل' : 'فصل جديد', c.name)
          return { ok: true, msg: i >= 0 ? 'اتحفظ' : 'الفصل اتضاف' }
        })
      },
      setRolePerm: (role, perm, on) => {
        const den = deny('perms.manage'); if (den) return den
        if (!R.globalAdmin(cur(), cur().userId)) return { ok: false, msg: R.scopeOf(cur(), cur().userId).general ? 'قوالب الأدوار مشتركة بين الكنائس — بيعدّلها مدير النظام' : 'صلاحيات الأدوار لأمين عام الخدمة بس' }
        if (!on && LOCKED[role].includes(perm)) return { ok: false, msg: 'الصلاحية دي أساسية للدور ومينفعش تتقفل' }
        return mut((d) => { const list = new Set(d.perms[role]); if (on) list.add(perm); else list.delete(perm); d.perms[role] = [...list]; audit(d, 'تعديل صلاحية', `${perm} — ${role}: ${on ? 'اتفتحت' : 'اتقفلت'}`); return { ok: true, msg: on ? 'الصلاحية اتفتحت' : 'الصلاحية اتقفلت' } })
      },
      setImage: (key, ref, opts) => {
        const st = cur(); const p = R.canEditImage(st, st.userId, key)
        if (!p.ok) return { ok: false, msg: p.why }
        const isMember = key.startsWith('member:')
        if (isMember && ref && ref !== 'default' && st.config.privacy.guardianConsent && !opts?.consent && st.userId !== key.slice(7)) return { ok: false, msg: 'لازم تأكيد موافقة ولي الأمر قبل رفع صورة مخدوم' }
        const value = ref === 'default' ? R.defaultImage(st, key) : ref ?? undefined
        const old = R.currentImage(st, key)
        return mut((d) => {
          const q = key.split(/[.:]/)
          if (q[0] === 'chx') { const c = d.churches?.find((x) => x.id === q[1]); if (c) c[q[2] as 'logo' | 'cover'] = value }
          else if (q[0] === 'svc') { const sv = d.services?.find((x) => x.id === q[1]); if (sv) { sv[q[2] as 'logo' | 'cover'] = value; const f = d.org.families.find((x) => x.serviceId === sv.id && x.implicitSvc && x.name === sv.name); if (f) f[q[2] as 'logo' | 'cover'] = value } }
          else if (q[0] === 'church') { d.org.church[q[1] as 'logo' | 'cover'] = value; const c1 = d.churches?.find((x) => x.id === 'ch1'); if (c1) c1[q[1] as 'logo' | 'cover'] = value }
          else if (q[0] === 'family') { const f = d.org.families.find((x) => x.id === q[1])!; f[q[2] as 'logo' | 'cover'] = value }
          else if (q[0] === 'class') d.classes.find((c) => c.id === q[1])!.image = value
          else if (q[0] === 'event') d.events.find((e) => e.id === q[1])!.cover = value
          else if (q[0] === 'content') d.content.find((c) => c.id === q[1])!.image = value
          else if (q[0] === 'staff') d.staff.find((x) => x.id === q[1])!.photo = value
          else if (q[0] === 'member') { const m = d.members.find((x) => x.id === q[1])!; m.photo = value; if (opts?.consent) m.photoConsent = true }
          const what = ref === null ? 'إزالة صورة' : ref === 'default' ? 'رجوع للصورة الافتراضية' : old ? 'تغيير صورة' : 'رفع صورة'
          audit(d, what, imgLabel(d, key))
          return { ok: true, msg: ref === null ? 'الصورة اتشالت' : ref === 'default' ? 'رجعت الصورة الافتراضية' : 'الصورة اتحفظت', data: { old } }
        })
      },
      addGallery: (eventId, ref) => {
        const st = cur(); const p = R.canEditImage(st, st.userId, `event:${eventId}:gallery`); if (!p.ok) return { ok: false, msg: p.why }
        const e = st.events.find((x) => x.id === eventId)!; if ((e.gallery ?? []).length >= 12) return { ok: false, msg: 'أقصى حاجة 12 صورة في المعرض' }
        return mut((d) => { const ev = d.events.find((x) => x.id === eventId)!; ev.gallery = [...(ev.gallery ?? []), ref]; audit(d, 'إضافة صورة للمعرض', ev.title); return { ok: true, msg: 'الصورة اتضافت للمعرض' } })
      },
      removeGallery: (eventId, ref) => {
        const st = cur(); const p = R.canEditImage(st, st.userId, `event:${eventId}:gallery`); if (!p.ok) return { ok: false, msg: p.why }
        return mut((d) => { const ev = d.events.find((x) => x.id === eventId)!; ev.gallery = (ev.gallery ?? []).filter((x) => x !== ref); audit(d, 'حذف صورة من المعرض', ev.title); return { ok: true, msg: 'الصورة اتشالت من المعرض' } })
      },
      saveContent: (c) => {
        const den = deny('content.manage'); if (den) return den
        if (c.title.trim().length < 3) return { ok: false, msg: 'اكتب العنوان' }
        return mut((d) => {
          const i = d.content.findIndex((x) => x.id === c.id)
          if (i >= 0) d.content[i] = c; else {
            d.content.unshift(c)
            if (c.active) d.members.filter((m) => m.active).forEach((m) => notify(d, m.id, { title: c.kind === 'announcement' ? 'إعلان جديد' : c.kind === 'reading' ? 'قراءة جديدة' : 'مسابقة جديدة', body: c.title, kind: 'event', route: 'm-home', image: c.image }))
          }
          audit(d, i >= 0 ? 'تعديل محتوى' : 'محتوى جديد', c.title)
          return { ok: true, msg: i >= 0 ? 'اتحفظ' : 'اتنشر' }
        })
      },
      deleteContent: (id) => {
        const den = deny('content.manage'); if (den) return den
        return mut((d) => { const c = d.content.find((x) => x.id === id)!; d.content = d.content.filter((x) => x.id !== id); audit(d, 'حذف محتوى', c.title); return { ok: true, msg: 'اتمسح', data: { old: c.image } } })
      },
      saveOrgNames: (p) => {
        const st = cur()
        if ((p.church !== undefined || p.place !== undefined) && !R.canEditImage(st, st.userId, 'church.logo').ok) return { ok: false, msg: 'اسم الكنيسة بيعدّله الأمين العام بس' }
        if (p.family !== undefined && !R.canEditImage(st, st.userId, `family:${p.familyId}:logo`).ok) return { ok: false, msg: 'العملية دي مش ضمن صلاحيات دورك' }
        if ([p.church, p.family].some((x) => x !== undefined && x.trim().length < 3)) return { ok: false, msg: 'الاسم قصير' }
        return mut((d) => { if (p.church !== undefined) d.org.church.name = p.church.trim(); if (p.place !== undefined) d.org.church.place = p.place.trim(); if (p.family !== undefined) d.org.families.find((f) => f.id === p.familyId)!.name = p.family.trim(); audit(d, 'تعديل اسم', [p.church, p.place, p.family].filter(Boolean).join(' / ')); return { ok: true, msg: 'اتحفظ' } })
      },
      switchContext: (classId) => {
        const st = cur(); const u = st.staff.find((x) => x.id === st.userId)
        if (!u || u.role !== 'servant') return { ok: false, msg: 'مش متاح' }
        if (!R.staffClasses(st, u.id).includes(classId)) return { ok: false, msg: 'الفصل ده مش ضمن تعييناتك' }
        return mut((d) => { d.staff.find((x) => x.id === u.id)!.classId = classId; return { ok: true, msg: 'بقيت على ' + d.classes.find((c) => c.id === classId)!.name } })
      },
      saveFamily: (p) => {
        const st = cur(); if (!R.scopeOf(st, st.userId).general) return { ok: false, msg: 'إنشاء وتعديل الأسر لأمين عام الخدمة بس' }
        if (p.id && !R.generalOverFamily(st, st.userId, p.id)) return { ok: false, msg: 'الأسرة دي مش ضمن كنيستك' }
        if (p.adminId && !R.staffInScope(st, st.userId, p.adminId)) return { ok: false, msg: 'الأمين ده مش ضمن كنيستك' }
        if (p.name.trim().length < 3) return { ok: false, msg: 'اكتب اسم الأسرة' }
        if (st.org.families.some((f) => f.id !== p.id && f.name.trim() === p.name.trim())) return { ok: false, msg: 'فيه أسرة بنفس الاسم' }
        if (p.adminId) { const a = st.staff.find((x) => x.id === p.adminId); if (!a || a.role !== 'admin' || a.general) return { ok: false, msg: 'اختار أمين أسرة صالح' } }
        return mut((d) => {
          if (p.id) { const f = d.org.families.find((x) => x.id === p.id)!; f.name = p.name.trim(); audit(d, 'تعديل أسرة', f.name); return { ok: true, msg: 'اتحفظ', data: f.id } }
          const id = 'f' + Date.now().toString(36)
          const fam: Family = { id, name: p.name.trim(), logo: `gen:family-logo:${id}`, cover: `gen:family-cover:${id}`, adminIds: [] }
          // 0.15: a family created here works as a service without families inside the creator's church
          const chId = R.churchOfStaff(d, d.userId) ?? R.DEFAULT_CHURCH; const svId = 'sv-' + id
          ;(d.services ?? (d.services = [])).push({ id: svId, churchId: chId, name: fam.name.replace(/^أسرة\s*/, 'خدمة '), logo: fam.logo, cover: fam.cover, adminIds: [], structure: 'direct', status: 'active', createdAt: today().slice(0, 10), by: d.userId })
          fam.serviceId = svId; fam.implicitSvc = true
          d.org.families.push(fam)
          if (p.adminId) assignAdmin(d, id, p.adminId, 'أمين الأسرة الجديدة')
          audit(d, 'أسرة جديدة', fam.name)
          return { ok: true, msg: 'الأسرة اتعملت', data: id }
        })
      },
      archiveFamily: (id, archive) => {
        const st = cur(); if (!R.scopeOf(st, st.userId).general) return { ok: false, msg: 'أرشفة الأسر لأمين عام الخدمة بس' }
        if (!R.generalOverFamily(st, st.userId, id)) return { ok: false, msg: 'الأسرة دي مش ضمن كنيستك' }
        const cls = st.classes.filter((c) => c.familyId === id && !c.archived)
        const act = st.members.filter((m) => m.active && cls.some((c) => c.id === m.classId)).length
        if (archive && act) return { ok: false, msg: `انقل الـ${act} مخدوم الأول. الأرشفة الآمنة بتمنع أي حساب نشط يتساب من غير فصل` }
        return mut((d) => { const f = d.org.families.find((x) => x.id === id)!; f.archived = archive; if (archive) d.classes.filter((c) => c.familyId === id).forEach((c) => { c.archived = true }); audit(d, archive ? 'أرشفة أسرة' : 'استرجاع أسرة', f.name); return { ok: true, msg: archive ? 'الأسرة اتأرشفت وتاريخها محفوظ' : 'الأسرة رجعت' } })
      },
      archiveClass: (id, archive) => {
        const st = cur(); const c = st.classes.find((x) => x.id === id)!
        if (!R.scopeOf(st, st.userId).families.includes(c.familyId) || !can(st.role, 'org.manage')) return { ok: false, msg: 'الفصل ده مش ضمن أسرتك' }
        const act = st.members.filter((m) => m.active && m.classId === id).length
        if (archive && act) return { ok: false, msg: `انقل الـ${act} مخدوم الأول قبل الأرشفة` }
        if (!archive && st.org.families.find((f) => f.id === c.familyId)?.archived) return { ok: false, msg: 'رجّع الأسرة الأول' }
        return mut((d) => {
          const cc = d.classes.find((x) => x.id === id)!; cc.archived = archive
          if (archive) d.staff.forEach((f) => { (f.assignments ?? []).forEach((a) => { if (a.classId === id && !a.to) a.to = today().slice(0, 10) }); if (f.classId === id) f.classId = R.staffClasses(d, f.id).find((x) => x !== id) })
          audit(d, archive ? 'أرشفة فصل' : 'استرجاع فصل', cc.name)
          return { ok: true, msg: archive ? 'الفصل اتأرشف وتعيينات خدامه انتهت' : 'الفصل رجع' }
        })
      },
      setFamilyAdmin: (familyId, staffId, reason) => {
        const st = cur(); if (!R.scopeOf(st, st.userId).general) return { ok: false, msg: 'تغيير أمين الأسرة لأمين عام الخدمة بس' }
        if (!R.generalOverFamily(st, st.userId, familyId) || !R.staffInScope(st, st.userId, staffId)) return { ok: false, msg: 'الأسرة أو الأمين مش ضمن كنيستك' }
        const a = st.staff.find((x) => x.id === staffId); if (!a || a.role !== 'admin' || a.general || !a.active) return { ok: false, msg: 'اختار أمين أسرة نشط' }
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
        return mut((d) => { const prev = assignAdmin(d, familyId, staffId, reason); audit(d, 'تغيير أمين الأسرة', `${R.familyName(d, familyId)}: ${prev.map((x) => name(d, x)).join('، ') || '—'} ← ${name(d, staffId)}`); return { ok: true, msg: `${name(d, staffId)} بقى أمين ${R.familyName(d, familyId)}` } })
      },
      orgChange: (ev) => {
        const st = cur(); const err = orgCheck(st, st.userId, ev); if (err) return { ok: false, msg: err }
        return mut((d) => {
          const full: OrgEvent = { ...ev, id: nid('oh'), at: nowISO(), by: d.userId, status: ev.effective.slice(0, 10) > today().slice(0, 10) ? 'scheduled' : 'done' }
          if (full.status === 'done') applyOrg(d, full)
          d.orgHistory.unshift(full)
          audit(d, ORG_LABEL[ev.kind], `${name(d, ev.personId)}${ev.fromClass ? ' — من ' + (d.classes.find((c) => c.id === ev.fromClass)?.name ?? '') : ''}${ev.toClass ? ' ← ' + (d.classes.find((c) => c.id === ev.toClass)?.name ?? '') : ''} — ${ev.reason}${full.status === 'scheduled' ? ' (مجدول ' + R.fmtDate(ev.effective) + ')' : ''}`)
          const targets = ev.personKind === 'member' ? [ev.personId] : [ev.personId]
          targets.forEach((to) => notify(d, to, { title: full.status === 'scheduled' ? 'تغيير مجدول في فصلك' : 'تغيير في فصلك', body: `${ev.toClass ? d.classes.find((c) => c.id === ev.toClass)?.name : ''} — ${R.fmtDate(ev.effective)}`, kind: 'system', route: ev.personKind === 'member' ? 'm-profile' : 's-home' }))
          return { ok: true, msg: full.status === 'scheduled' ? `اتجدول ليوم ${R.fmtDate(ev.effective)}` : 'اتنفذ واتسجل في التاريخ' }
        })
      },
      promoteClasses: (items, effective, reason) => {
        const st = cur(); if (!can(st.role, 'promotion.manage')) return { ok: false, msg: 'العملية دي مش ضمن صلاحيات دورك' }
        if (!items.length) return { ok: false, msg: 'مفيش مخدومين مختارين' }
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
        // record level (§201): the member's current class and the destination class must both be authorized
        for (const it of items) { const den = deny('promotion.manage', { memberId: it.memberId }) ?? deny('promotion.manage', { classId: it.toClass }); if (den) return den }
        for (const it of items) { const m = st.members.find((x) => x.id === it.memberId)!; const e = orgCheck(st, st.userId, { personId: it.memberId, personKind: 'member', kind: 'promotion', fromClass: m.classId, toClass: it.toClass, effective, reason }); if (e) return { ok: false, msg: `${m.name}: ${e}` } }
        return mut((d) => {
          const sched = effective.slice(0, 10) > today().slice(0, 10)
          items.forEach((it) => { const m = d.members.find((x) => x.id === it.memberId)!; const ev: OrgEvent = { id: nid('oh'), personId: m.id, personKind: 'member', kind: 'promotion', fromClass: m.classId, toClass: it.toClass, fromFamily: R.familyOfClass(d, m.classId), toFamily: R.familyOfClass(d, it.toClass), effective, reason, by: d.userId, at: nowISO(), status: sched ? 'scheduled' : 'done' }; if (!sched) applyOrg(d, ev); d.orgHistory.unshift(ev) })
          audit(d, 'ترحيل فصول', `${items.length} مخدوم — ${reason}${sched ? ' (مجدول ' + R.fmtDate(effective) + ')' : ''}`)
          return { ok: true, msg: sched ? `${items.length} مخدوم اتجدولوا للترحيل يوم ${R.fmtDate(effective)}` : `${items.length} مخدوم اترحّلوا. الأرصدة والتاريخ زي ما هي` }
        })
      },
      graduateMembers: (memberIds: string[], effective: string, reason: string) => {
        const st = cur(); if (!can(st.role, 'promotion.manage')) return { ok: false, msg: 'العملية دي مش ضمن صلاحيات دورك' }
        if (!memberIds.length) return { ok: false, msg: 'مفيش مخدومين مختارين' }
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
        if (memberIds.some((id) => !R.memberInScope(st, st.userId, id))) return { ok: false, msg: 'فيه مخدوم برّه نطاقك' }
        for (const id of memberIds) { const den = deny('promotion.manage', { memberId: id }); if (den) return den }
        return mut((d) => {
          memberIds.forEach((id) => { const m = d.members.find((x) => x.id === id)!; m.graduated = effective.slice(0, 10)
            d.orgHistory.unshift({ id: nid('oh'), personId: id, personKind: 'member', kind: 'graduate', fromClass: m.classId, toClass: m.classId, fromFamily: R.familyOfClass(d, m.classId), toFamily: R.familyOfClass(d, m.classId), effective, reason, by: d.userId, at: nowISO(), status: 'done' } as OrgEvent) })
          audit(d, 'تخرّج', `${memberIds.length} مخدوم — ${reason}. الحسابات والتوكن والتاريخ محفوظين، ومفيش صرف تلقائي`)
          return { ok: true, msg: `${memberIds.length} مخدوم اتسجلوا متخرّجين. الأرصدة والتاريخ زي ما هي` }
        })
      },
      setFamilyOverrides: (familyId, o) => {
        const st = cur(); const sc = R.scopeOf(st, st.userId)
        if (!sc.families.includes(familyId) || st.role !== 'admin') return { ok: false, msg: 'الأسرة دي مش ضمن نطاقك' }
        return mut((d) => { const f = d.org.families.find((x) => x.id === familyId)!; f.overrides = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !Number.isNaN(v))) as FamilyOverrides; audit(d, 'إعدادات الأسرة', `${f.name}: ${Object.keys(f.overrides).join('، ') || 'رجوع للإعدادات العامة'}`); return { ok: true, msg: 'اتحفظت إعدادات الأسرة' } })
      },
      setSoundPrefs: (p) => { const d = structuredClone(cur()); if (p) d.soundPrefs[d.userId] = p; else delete d.soundPrefs[d.userId]; ref.current = d; setS(d) },
      clearCreds: () => { mut((d) => { d.pendingCreds = null; return { ok: true, msg: '' } }) },
      cancelBooking: (bookingId) => {
        const st = cur(); const b = st.bookings.find((x) => x.id === bookingId)
        if (!b) return { ok: false, msg: 'الحجز مش موجود' }
        const own = b.memberId === st.userId
        if (!own && !can(st.role, 'bookings.all')) return { ok: false, msg: 'العملية دي مش ضمن صلاحيات دورك' }
        if (!['pending_payment', 'partially_paid', 'confirmed', 'waitlisted'].includes(b.status)) return { ok: false, msg: 'الحجز ده ما ينفعش يتلغي' }
        return mut((d) => {
          const e = d.events.find((x) => x.id === b.eventId)!
          const msg = cancelCore(d, bookingId, own ? 'إلغاء من المخدوم' : `إلغاء بواسطة ${name(d, d.userId)}`, nowISO())
          audit(d, 'إلغاء حجز', `${name(d, b.memberId)} — ${e.title}`)
          return { ok: true, msg }
        })
      },
      recordCash: (bookingId, amount) => {
        const den = deny('cash.record', bkMem(bookingId)); if (den) return den
        const st = cur(); const b = st.bookings.find((x) => x.id === bookingId)!
        const me = userOf(st, st.userId)
        if (st.role === 'servant' && st.members.find((m) => m.id === b.memberId)?.classId !== me.classId) return { ok: false, msg: 'المخدوم ده مش في فصلك' }
        if (!R.canApprove(st, b, st.userId)) return { ok: false, msg: `مش مصرّح لك تستلم فلوس الحجز ده. المسؤول: ${R.collectorName(st, st.events.find((x) => x.id === b.eventId)!, st.members.find((x) => x.id === b.memberId)!.classId)}` }
        const left = b.cashDue - b.cashPaid
        if (amount <= 0 || amount > left) return { ok: false, msg: `المبلغ لازم يكون من 1 لـ ${left}` }
        return mut((d) => {
          const bb = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === bb.eventId)!
          const at = nowISO(); bb.payments.push({ id: nid('pay'), amount, method: 'cash', at, by: d.userId, status: 'verified', decidedBy: d.userId, decidedAt: at }); approveBooking(d, bb, at); sync(bb)
          bb.history.push({ at, status: bb.status, note: `استلام ${amount} جنيه كاش (${name(d, d.userId)})` })
          audit(d, 'استلام كاش', `${amount} جنيه من ${name(d, bb.memberId)} — ${e.title}`)
          notify(d, bb.memberId, { title: bb.status === 'confirmed' ? 'حجزك اتأكد' : 'اتسجل دفع', body: `${e.title}: اتسجل ${amount} جنيه.${bb.status === 'confirmed' ? ' الحجز مؤكد.' : ` باقي ${bb.cashDue - bb.cashPaid}.`}`, kind: 'booking', route: 'm-events' })
          return { ok: true, msg: bb.status === 'confirmed' ? 'اتسجل والحجز بقى مؤكد' : `اتسجل. باقي ${bb.cashDue - bb.cashPaid} جنيه` }
        })
      },
      markEventAttendance: (bookingId, attended) => {
        const den = deny('events.manage'); if (den) return den
        return mut((d) => {
          const bb = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === bb.eventId)!
          if (bb.status !== 'confirmed') return { ok: false, msg: 'الحضور بيتسجل للحجز المؤكد بس' }
          bb.status = attended ? 'attended' : 'no_show'; bb.history.push({ at: nowISO(), status: bb.status, note: attended ? 'QR في الحدث' : 'ما حضرش' })
          if (attended && e.attendTokens) addTx(d, { memberId: bb.memberId, at: nowISO(), item: 'conference', amount: e.attendTokens, kind: 'earn', by: d.userId, source: 'QR — ' + e.title })
          return { ok: true, msg: attended ? 'اتسجل حضور' : 'اتسجل غياب' }
        })
      },
      requestWithdraw: (amount) => {
        if (cur().config.features.withdraw === false) return { ok: false, msg: 'السحب الكاش مقفول حاليًا' }
        const den = deny('withdraw.request'); if (den) return den
        const st = cur(); const c = R.withdrawCheck(st, st.userId, amount, today())
        if (!c.ok) return { ok: false, msg: c.reason }
        if (!st.online) { // never executed offline: saved as a pending request; the server checks the real balance at sync (no double spending)
          if (st.offlineQueue.some((q) => q.kind === 'withdraw' && q.memberId === st.userId)) return { ok: false, msg: 'عندك طلب سحب محفوظ ومستني المزامنة' }
          return mut((d) => { d.offlineQueue.push({ id: nid('q'), kind: 'withdraw', sessionId: '', code: '', memberId: d.userId, amount, at: nowISO(), savedAt: R.localISO(new Date()), status: 'pending', tries: 0, by: d.userId, deviceId: d.deviceId ?? 'D1', opId: opId(d) }); return { ok: true, msg: 'الطلب اتحفظ على الموبايل — هيتراجع لما النت يرجع، ولسه ما اتخصمش' } })
        }
        return mut((d) => {
          const at = nowISO()
          const h = addTx(d, { memberId: d.userId, at, item: 'withdraw_hold', amount: -amount, kind: 'hold', by: d.userId, source: 'حجز طلب سحب كاش' })
          d.withdrawals.unshift({ id: nid('w'), memberId: d.userId, amount, at, status: 'pending', holdTx: h.id })
          notify(d, 'a1', { title: 'طلب سحب جديد', body: `${name(d, d.userId)} طلب ${R.n(amount)} توكن.`, kind: 'withdraw', route: 'a-finance' })
          return { ok: true, msg: 'طلبك وصل لأمين الخدمة' }
        })
      },
      cancelWithdraw: (id) => {
        const st = cur(); const w = st.withdrawals.find((x) => x.id === id)
        if (!w || w.memberId !== st.userId || w.status !== 'pending') return { ok: false, msg: 'ما ينفعش تلغي الطلب ده' }
        return mut((d) => {
          const ww = d.withdrawals.find((x) => x.id === id)!; ww.status = 'cancelled'
          addTx(d, { memberId: ww.memberId, at: nowISO(), item: 'withdraw_release', amount: ww.amount, kind: 'release', by: d.userId, source: 'إلغاء طلب السحب ورجوع التوكن', ref: ww.id })
          return { ok: true, msg: 'الطلب اتلغى والتوكن رجعت' }
        })
      },
      decideWithdraw: (id, approve, reason) => {
        const den = deny('withdraw.approve', { memberId: cur().withdrawals.find((x) => x.id === id)?.memberId }); if (den) return den
        if (!approve && !(reason ?? '').trim()) return { ok: false, msg: 'اكتب سبب الرفض' }
        return mut((d) => {
          const w = d.withdrawals.find((x) => x.id === id)!
          if (w.status !== 'pending') return { ok: false, msg: 'الطلب ده اتقرر قبل كده' }
          w.status = approve ? 'approved' : 'rejected'; w.decidedBy = d.userId; w.decidedAt = nowISO(); w.reason = reason
          if (!approve) addTx(d, { memberId: w.memberId, at: nowISO(), item: 'withdraw_release', amount: w.amount, kind: 'release', by: d.userId, source: 'رفض طلب السحب ورجوع التوكن', ref: w.id })
          notify(d, w.memberId, { title: approve ? 'طلب السحب اتوافق عليه' : 'طلب السحب اترفض', body: approve ? `${R.n(w.amount)} توكن. استلمهم من أمين الخدمة.` : `${reason}. التوكن رجعت لرصيدك.`, kind: 'withdraw', route: 'm-withdraw' })
          audit(d, approve ? 'اعتماد سحب' : 'رفض سحب', `${name(d, w.memberId)} — ${R.n(w.amount)} توكن${reason ? ' — ' + reason : ''}`)
          return { ok: true, msg: approve ? 'اتوافق على الطلب' : 'اترفض الطلب ورجعت التوكن' }
        })
      },
      reverseTx: (txId, reason) => {
        const den = deny('ledger.reverse', { memberId: cur().ledger.find((x) => x.id === txId)?.memberId }); if (den) return den
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب الحركة العكسية' }
        return mut((d) => {
          const t = d.ledger.find((x) => x.id === txId); if (!t) return { ok: false, msg: 'الحركة مش موجودة' }
          if (t.reversedBy) return { ok: false, msg: 'الحركة دي اتعكست قبل كده' }
          if (t.kind !== 'earn') return { ok: false, msg: 'بنعكس حركات الكسب بس من هنا' }
          const r = F.reverseExact(d, t.id, 'تصحيح: ' + reason, d.userId, { source: 'تصحيح إداري' })
          audit(d, 'حركة عكسية', `عكس ${r.reversed} من ${t.amount} توكن لـ ${name(d, t.memberId)}${r.open ? ` — ${r.open} للتسوية` : ''} — ${reason}`)
          return { ok: true, msg: r.open ? `اتعكس ${r.reversed} والباقي ${r.open} اتفتح له تسوية (التوكن اتصرفت أو محجوزة)` : 'اتعملت حركة عكسية والدفتر محفوظ زي ما هو' }
        })
      },
      updateConfig: (patch, what) => {
        const den = deny('rules.configure'); if (den) return den
        if (!R.globalAdmin(cur(), cur().userId)) return { ok: false, msg: R.scopeOf(cur(), cur().userId).general ? 'الإعدادات دي مشتركة بين الكنائس — بيعدّلها مدير النظام' : 'الإعدادات العامة لأمين عام الخدمة. إعدادات أسرتك من «إعدادات الأسرة»' }
        return mut((d) => { d.config = { ...d.config, ...patch }; audit(d, 'تعديل إعداد', what); return { ok: true, msg: 'اتحفظ' } })
      },
      saveEvent: (e) => {
        const den = deny('events.manage'); if (den) return den
        if (!R.canManageEvent(cur(), cur().userId, e)) return { ok: false, msg: 'الحدث ده مش ضمن أسرتك' }
        { const old = cur().events.find((x) => x.id === e.id); if (old && !R.canManageEvent(cur(), cur().userId, old)) return { ok: false, msg: 'الحدث ده مش ضمن أسرتك' } }
        if (!e.title.trim()) return { ok: false, msg: 'اكتب اسم الحدث' }
        if (e.price <= 0 || e.capacity <= 0) return { ok: false, msg: 'السعر والسعة لازم يكونوا أكبر من صفر' }
        if (e.quota.on && R.quotaSum(e) > e.capacity) return { ok: false, msg: `مجموع الحصص ${R.quotaSum(e)} أكبر من السعة ${e.capacity}` }
        if (e.cond.on && !(e.cond.criteria.vespers || e.cond.criteria.meeting || e.cond.criteria.liturgy)) return { ok: false, msg: 'اختار جلسة واحدة على الأقل لشرط الحضور' }
        for (const [cid, c] of Object.entries(e.collectors ?? {})) {
          if (c.primary && c.primary === c.backup) return { ok: false, msg: `المسؤول والاحتياطي لازم يكونوا مختلفين (${cur().classes.find((x) => x.id === cid)?.short})` }
          for (const id of [c.primary, c.backup]) if (id && !R.isFinanceServant(cur(), id)) return { ok: false, msg: `${cur().staff.find((x) => x.id === id)?.name ?? 'الخادم'} مش مصرّح له باعتماد المدفوعات` }
        }
        return mut((d) => {
          const i = d.events.findIndex((x) => x.id === e.id)
          const before = i >= 0 ? d.events[i] : null
          if (i >= 0) d.events[i] = e; else { d.events.unshift(e); d.members.forEach((m) => { if (e.status === 'open' && (!e.familyId || R.familyOfClass(d, m.classId) === e.familyId)) notify(d, m.id, { title: 'حدث جديد', body: e.title, kind: 'event', route: 'm-events' }) }) }
          audit(d, i >= 0 ? 'تعديل حدث' : 'حدث جديد', e.title)
          if (before) for (const c of d.classes) {
            const a = before.collectors?.[c.id]; const b = e.collectors?.[c.id]
            if ((a?.primary ?? '') === (b?.primary ?? '') && (a?.backup ?? '') === (b?.backup ?? '')) continue
            const r = R.routeFor(d, e.id, c.id)
            audit(d, 'تغيير مسؤول الاشتراكات', `${e.title} — ${c.short}: ${R.collectorName(d, e, c.id)}`)
            const pend = d.bookings.filter((x) => x.eventId === e.id && d.members.find((m) => m.id === x.memberId)?.classId === c.id && (x.approval === 'pending' || x.payments.some((p) => p.status === 'submitted')) && !['cancelled', 'refunded'].includes(x.status))
            r.ids.forEach((id) => notify(d, id, { title: 'بقيت مسؤول اشتراكات', body: `${e.title} — ${c.name}${pend.length ? `: ${pend.length} مستنيين اعتمادك` : ''}`, kind: 'booking', route: d.staff.find((x) => x.id === id)?.role === 'admin' ? 'a-approvals' : 's-approvals' }))
          }
          return { ok: true, msg: i >= 0 ? 'اتحفظت التعديلات' : (e.status === 'open' ? 'الحدث اتنشر' : 'اتحفظ كمسودة') }
        })
      },
      addException: (eventId, memberId, reason) => {
        const den = deny('events.manage'); if (den) return den
        if (reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب الاستثناء' }
        return mut((d) => { const e = d.events.find((x) => x.id === eventId)!; e.cond.exceptions.push({ memberId, reason }); audit(d, 'استثناء حضور', `${name(d, memberId)} في ${e.title} — ${reason}`); return { ok: true, msg: 'اتضاف الاستثناء' } })
      },
      redistribute: (eventId) => {
        const den = deny('events.manage'); if (den) return den
        return mut((d) => {
          const e = d.events.find((x) => x.id === eventId)!
          if (!e.quota.on) return { ok: false, msg: 'الحصص مش مفعّلة' }
          const used = (cid: string) => d.bookings.filter((b) => b.eventId === e.id && R.ACTIVE.includes(b.status) && d.members.find((m) => m.id === b.memberId)?.classId === cid).length
          const waiting = (cid: string) => d.bookings.filter((b) => b.eventId === e.id && b.status === 'waitlisted' && d.members.find((m) => m.id === b.memberId)?.classId === cid).length
          let free = e.capacity - R.quotaSum(e)
          d.classes.forEach((c) => { const spare = (e.quota.seats[c.id] ?? 0) - used(c.id); if (spare > 0 && waiting(c.id) === 0) { e.quota.seats[c.id] -= spare; free += spare } })
          let moved = 0
          const needy = d.classes.filter((c) => waiting(c.id) > 0)
          for (const c of needy) { const give = Math.min(waiting(c.id), free); e.quota.seats[c.id] = (e.quota.seats[c.id] ?? 0) + give; free -= give; moved += give }
          audit(d, 'إعادة توزيع الحصص', `${e.title}: ${moved} أماكن لفصول عندها انتظار`)
          return { ok: true, msg: moved ? `اتنقل ${moved} أماكن لفصول عندها انتظار. أكّد الحجوزات من قايمة الانتظار.` : 'مفيش أماكن فاضية تتوزع' }
        })
      },
      promote: (bookingId) => {
        const den = deny('bookings.all'); if (den) return den
        const st0 = cur(); const b0 = st0.bookings.find((x) => x.id === bookingId)
        if (!b0 || b0.status !== 'waitlisted') return { ok: false, msg: 'الحجز ده مش في الانتظار' }
        const e0 = st0.events.find((x) => x.id === b0.eventId)!; const m0 = st0.members.find((x) => x.id === b0.memberId)!
        if (R.seatsInfo(st0, e0, m0.classId).left <= 0) return { ok: false, msg: e0.quota.on ? 'مفيش مكان فاضي في حصة الفصل. أعد توزيع الحصص الأول.' : 'مفيش مكان فاضي' }
        if (!X.decide(st0, m0, e0, today()).attendance.ok) return { ok: false, msg: 'المخدوم ده مش مؤهل بشرط الحضور' }
        return mut((d) => {
          const b = d.bookings.find((x) => x.id === bookingId)!; const e = d.events.find((x) => x.id === b.eventId)!; const at = nowISO()
          const bal = R.wallet(d.ledger, d.withdrawals, b.memberId).available
          const tk = Math.min(b.waitTokens ?? R.minTokens(e), bal, e.price); const useTk = tk >= R.minTokens(e) ? tk : 0
          b.tokens = useTk; b.cashDue = e.price - useTk; b.cashPaid = 0; b.approval = 'approved'; b.status = b.cashDue ? 'pending_payment' : 'confirmed'; b.deadline = R.addDays(at, e.payDays)
          b.history.push({ at, status: b.status, note: 'تأكيد من قايمة الانتظار (أمين الخدمة)' })
          if (useTk) addTx(d, { memberId: b.memberId, at, item: 'booking', amount: -useTk, kind: 'spend', by: d.userId, source: 'حجز (من الانتظار): ' + e.title, ref: b.id })
          notify(d, b.memberId, { title: 'اتفتح لك مكان', body: `${e.title}: ادفع الباقي قبل ${R.fmtDate(b.deadline)}.`, kind: 'booking', route: 'm-events' })
          audit(d, 'تأكيد من الانتظار', `${name(d, b.memberId)} — ${e.title}`)
          return { ok: true, msg: `${name(d, b.memberId)} اتأكد من الانتظار` }
        })
      },
    })
  }, [s])

  ;(globalThis as unknown as { __tokenStore: Store }).__tokenStore = store // test hook: lets tests call the real actions directly (negative tests)
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

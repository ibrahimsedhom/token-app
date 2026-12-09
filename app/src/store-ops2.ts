/* 0.14 design closure (§89–§100): settings centre, structured addresses for servants, organisational locations,
   pastoral visit planning, WhatsApp consent and organisational bulk import. Fictional data only; nothing leaves the device. */
import type { State, Notice, Tx, Address, Loc, VisitPlan, Family, ClassRoom, Staff } from './types'
import * as R from './engine/rules'
import * as M from './engine/map'
import * as OS from './engine/opsset'
import * as OI from './engine/orgimport'
import * as CN from './engine/consent'
import { hasPerm } from './store-comp'
import { SEC_DEFAULT } from './store-accounts'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
interface H {
  cur: () => State; mut: (fn: (d: State) => Result) => Result; today: () => string
  addTx: (d: State, t: Omit<Tx, 'id'>) => Tx; genUser: (d: State) => string; genPw: () => string
  notify: (d: State, to: string, n: Omit<Notice, 'id' | 'to' | 'at'>) => void
  audit: (d: State, action: string, detail: string, flag?: boolean) => void
}
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())
export type LocKind = 'church' | 'family' | 'event'
export const LOC_KIND_AR: Record<LocKind, string> = { church: 'موقع الكنيسة', family: 'مكان اجتماع الأسرة', event: 'مكان الحدث / وجهة الرحلة' }

/** who may change an organisational location: church → General Admin; family → its Family Admin (org.manage in scope); event → events.manage */
export function locBlock(st: State, kind: LocKind, id: string): string | null {
  const sc = R.scopeOf(st, st.userId)
  if (st.role === 'member' || st.role === 'servant' || st.role === 'score') return 'المواقع بيعدّلها الأمناء بس'
  if (kind === 'church') return R.globalAdmin(st, st.userId) ? null : 'موقع الكنيسة لأمين عام الخدمة'
  if (kind === 'family') return hasPerm(st, 'org.manage') && (sc.general || sc.families.includes(id)) ? null : 'مكان اجتماع الأسرة لأمين الأسرة نفسها'
  const ev = st.events.find((e) => e.id === id); if (!ev) return 'الحدث مش موجود'
  return hasPerm(st, 'events.manage') ? null : 'تعديل مكان الحدث محتاج صلاحية إدارة الأحداث'
}
/** address visibility for staff, honouring the «authorized address access» setting (§100) */
export function staffMaySeeAddress(st: State, memberId: string) {
  if (st.role === 'member') return st.userId === memberId
  if (!R.memberInScope(st, st.userId, memberId) || !hasPerm(st, 'members.address', { memberId })) return false
  if (OS.opsOf(st.config).addrAccess === 'family_admin_only' && st.role !== 'admin') return false
  return true
}

export function ops2Actions({ cur, mut, audit }: H) {
  return {
    /* ----- §100 settings centre ----- */
    saveOps: (section: OS.SettingsSection, patch: Partial<OS.OpsSettings>, why = ''): Result => {
      const st = cur(); const sc = R.scopeOf(st, st.userId)
      if (!R.globalAdmin(st, st.userId) || !hasPerm(st, 'rules.configure')) return { ok: false, msg: sc.general ? 'الإعدادات دي مشتركة بين الكنائس — بيعدّلها مدير النظام' : 'إعدادات التشغيل العامة لأمين عام الخدمة' }
      const def = OS.SECTIONS.find((x) => x.id === section); if (!def) return { ok: false, msg: 'قسم مش معروف' }
      const keys = Object.keys(patch) as (keyof OS.OpsSettings)[]
      if (keys.some((k) => !def.keys.includes(k))) return { ok: false, msg: 'الإعداد ده مش في القسم ده' }
      const before = OS.opsOf(st.config); const next = { ...before, ...patch }
      const errs = OS.validateOps(next); if (errs.length) return { ok: false, msg: errs[0] }
      const changed = keys.filter((k) => JSON.stringify(before[k]) !== JSON.stringify(next[k]))
      if (!changed.length) return { ok: false, msg: 'مفيش تغييرات' }
      return mut((d) => {
        const o = { ...(d.config.ops ?? {}) } as Partial<OS.OpsSettings>
        for (const k of changed) (o as Record<string, unknown>)[k] = next[k]
        d.config.ops = o
        if (changed.includes('activationHours')) d.config.security = { ...SEC_DEFAULT, ...(d.config.security ?? {}), activationHours: next.activationHours }
        audit(d, 'إعدادات التشغيل — ' + def.title, changed.map((k) => `${k}: ${OS.showVal(k, before[k])} ← ${OS.showVal(k, next[k])}`).join(' · ') + (why.trim() ? ' — ' + why.trim() : ''))
        return { ok: true, msg: `اتحفظ ${changed.length} إعداد في «${def.title}»` }
      })
    },
    resetOps: (section: OS.SettingsSection): Result => {
      const st = cur(); if (!R.globalAdmin(st, st.userId) || !hasPerm(st, 'rules.configure')) return { ok: false, msg: 'إعدادات التشغيل العامة لأمين عام الخدمة (أو مدير النظام لما يبقى فيه أكتر من كنيسة)' }
      const def = OS.SECTIONS.find((x) => x.id === section)!; const before = OS.opsOf(st.config)
      const changed = def.keys.filter((k) => JSON.stringify(before[k]) !== JSON.stringify(OS.DEFAULT_OPS[k]))
      if (!changed.length) return { ok: false, msg: 'القسم على القيم الافتراضية بالفعل' }
      return mut((d) => {
        const o = { ...(d.config.ops ?? {}) } as Partial<OS.OpsSettings>
        for (const k of def.keys) delete (o as Record<string, unknown>)[k]
        d.config.ops = o
        if (changed.includes('activationHours')) d.config.security = { ...SEC_DEFAULT, ...(d.config.security ?? {}), activationHours: OS.DEFAULT_OPS.activationHours }
        audit(d, 'إعدادات التشغيل — رجوع للافتراضي', `${def.title}: ${changed.join('، ')}`)
        return { ok: true, msg: `«${def.title}» رجع للقيم الافتراضية` }
      })
    },
    /* ----- §89 address removal and servant addresses ----- */
    removeAddress: (personId: string, why = ''): Result => {
      const st = cur(); const m = st.members.find((x) => x.id === personId); const f = st.staff.find((x) => x.id === personId)
      if (m) {
        const self = st.role === 'member' && st.userId === m.id
        if (!self && !(st.role !== 'member' && staffMaySeeAddress(st, m.id))) return { ok: false, msg: 'العنوان خاص — مش مسموح لحسابك' }
        if (!m.addr) return { ok: false, msg: 'مفيش عنوان منظم' }
        return mut((d) => { const x = d.members.find((y) => y.id === personId)!; x.addr = undefined; audit(d, 'حذف عنوان', `${x.name}${why ? ' — ' + why : ''}`, true); return { ok: true, msg: 'العنوان اتشال' } })
      }
      if (f) {
        if (st.userId !== f.id && !R.scopeOf(st, st.userId).general) return { ok: false, msg: 'عنوان الخادم بيعدّله هو أو أمين عام الخدمة' }
        if (!f.addr) return { ok: false, msg: 'مفيش عنوان منظم' }
        return mut((d) => { const x = d.staff.find((y) => y.id === personId)!; x.addr = undefined; audit(d, 'حذف عنوان خادم', x.name, true); return { ok: true, msg: 'العنوان اتشال' } })
      }
      return { ok: false, msg: 'مش موجود' }
    },
    saveStaffAddress: (staffId: string, a: Address): Result => {
      const st = cur(); const f = st.staff.find((x) => x.id === staffId); if (!f) return { ok: false, msg: 'مش موجود' }
      if (st.userId !== f.id && !R.scopeOf(st, st.userId).general) return { ok: false, msg: 'عنوان الخادم بيعدّله هو أو أمين عام الخدمة' }
      const iss = OS.addressIssuesFor(a, OS.opsOf(st.config)); if (iss.length) return { ok: false, msg: 'ناقص: ' + iss.join('، ') }
      if (a.lat !== undefined && !M.inBox(a.lat, a.lng!)) return { ok: false, msg: 'الموقع برا منطقة المعاينة التجريبية' }
      return mut((d) => { const x = d.staff.find((y) => y.id === staffId)!; x.addr = { ...a, mapsLink: a.lat !== undefined ? M.mapsLink(a.lat, a.lng!) : undefined, updatedBy: d.userId, updatedAt: nowISO() }; audit(d, 'تعديل عنوان خادم', x.name, true); return { ok: true, msg: 'العنوان اتحفظ' } })
    },
    /* ----- §90 organisational locations ----- */
    saveLoc: (kind: LocKind, id: string, loc: Loc): Result => {
      const st = cur(); const b = locBlock(st, kind, id); if (b) return { ok: false, msg: b }
      if (loc.label.trim().length < 2) return { ok: false, msg: 'اكتب اسم المكان' }
      if ((loc.lat === undefined) !== (loc.lng === undefined)) return { ok: false, msg: 'الإحداثيات ناقصة' }
      if (loc.lat === undefined && !loc.line?.trim()) return { ok: false, msg: 'اختار مكان على الخريطة أو اكتب العنوان' }
      if (loc.lat !== undefined && !M.inBox(loc.lat, loc.lng!)) return { ok: false, msg: 'الموقع برا منطقة المعاينة التجريبية' }
      return mut((d) => {
        const v: Loc = { ...loc, label: loc.label.trim(), mapsLink: loc.lat !== undefined ? M.mapsLink(loc.lat, loc.lng!) : undefined, updatedBy: d.userId, updatedAt: nowISO() }
        let name = ''
        if (kind === 'church') { d.org.church.loc = v; name = d.org.church.name }
        if (kind === 'family') { const f = d.org.families.find((x) => x.id === id)!; f.loc = v; name = f.name }
        if (kind === 'event') { const e = d.events.find((x) => x.id === id)!; e.loc = v; name = e.title }
        audit(d, LOC_KIND_AR[kind], `${name}: ${v.label}`)
        return { ok: true, msg: 'المكان اتحفظ' }
      })
    },
    removeLoc: (kind: LocKind, id: string): Result => {
      const st = cur(); const b = locBlock(st, kind, id); if (b) return { ok: false, msg: b }
      return mut((d) => {
        if (kind === 'church') d.org.church.loc = undefined
        if (kind === 'family') { const f = d.org.families.find((x) => x.id === id); if (f) f.loc = undefined }
        if (kind === 'event') { const e = d.events.find((x) => x.id === id); if (e) e.loc = undefined }
        audit(d, LOC_KIND_AR[kind] + ' — حذف', id); return { ok: true, msg: 'المكان اتشال' }
      })
    },
    /* ----- §91 pastoral visits: planned and recorded by people; access to the address/location is audited ----- */
    scheduleVisit: (memberId: string, date: string, purpose: string): Result => {
      const st = cur(); if (!staffMaySeeAddress(st, memberId) || st.role === 'member') return { ok: false, msg: 'الزيارات لخدام المخدوم المسموح لهم بالعنوان' }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < R.localISO(new Date()).slice(0, 10)) return { ok: false, msg: 'اختار تاريخ النهارده أو بعد كده' }
      if (purpose.trim().length < 3) return { ok: false, msg: 'اكتب سبب الزيارة' }
      if ((st.visits ?? []).some((v) => v.memberId === memberId && v.status === 'scheduled' && v.date === date)) return { ok: false, msg: 'فيه زيارة متحددة لنفس اليوم' }
      return mut((d) => { d.visits = [...(d.visits ?? []), { id: nid('vs'), memberId, by: d.userId, at: nowISO(), date, purpose: purpose.trim(), status: 'scheduled' }]; audit(d, 'تحديد زيارة رعوية', `${d.members.find((m) => m.id === memberId)?.name} — ${date}`); return { ok: true, msg: 'الزيارة اتحددت' } })
    },
    completeVisit: (id: string, outcome: string, nextFollowUp?: string): Result => {
      const st = cur(); const v = (st.visits ?? []).find((x) => x.id === id); if (!v || v.status !== 'scheduled') return { ok: false, msg: 'الزيارة مش متاحة' }
      if (!staffMaySeeAddress(st, v.memberId)) return { ok: false, msg: 'مش مسموح لحسابك' }
      if (outcome.trim().length < 3) return { ok: false, msg: 'اكتب نتيجة الزيارة' }
      if (nextFollowUp && (!/^\d{4}-\d{2}-\d{2}$/.test(nextFollowUp) || nextFollowUp < v.date)) return { ok: false, msg: 'ميعاد المتابعة الجاية لازم بعد الزيارة' }
      return mut((d) => {
        const x = (d.visits ?? []).find((y) => y.id === id)!; Object.assign(x, { status: 'done', outcome: outcome.trim(), nextFollowUp: nextFollowUp || undefined, doneAt: nowISO() } as Partial<VisitPlan>)
        d.followups.unshift({ id: nid('f'), memberId: x.memberId, at: nowISO(), by: d.userId, note: 'زيارة: ' + outcome.trim() + (nextFollowUp ? ` — المتابعة الجاية ${nextFollowUp}` : ''), channel: 'visit', classId: d.members.find((m) => m.id === x.memberId)?.classId })
        audit(d, 'نتيجة زيارة رعوية', d.members.find((m) => m.id === x.memberId)?.name ?? '')
        return { ok: true, msg: 'نتيجة الزيارة اتسجلت في الافتقاد' }
      })
    },
    cancelVisit: (id: string, why: string): Result => {
      const st = cur(); const v = (st.visits ?? []).find((x) => x.id === id); if (!v || v.status !== 'scheduled') return { ok: false, msg: 'الزيارة مش متاحة' }
      if (v.by !== st.userId && !staffMaySeeAddress(st, v.memberId)) return { ok: false, msg: 'مش مسموح لحسابك' }
      if (why.trim().length < 3) return { ok: false, msg: 'اكتب سبب الإلغاء' }
      return mut((d) => { const x = (d.visits ?? []).find((y) => y.id === id)!; x.status = 'cancelled'; x.cancelWhy = why.trim(); audit(d, 'إلغاء زيارة رعوية', why.trim()); return { ok: true, msg: 'الزيارة اتلغت' } })
    },
    /** opening navigation to a member's home is recorded (§91 sensitive location access) */
    logLocationAccess: (memberId: string, what: string): Result => {
      const st = cur(); if (!staffMaySeeAddress(st, memberId) || st.role === 'member') return { ok: false, msg: 'مش مسموح لحسابك' }
      return mut((d) => { audit(d, 'فتح موقع مخدوم', `${d.members.find((m) => m.id === memberId)?.name} — ${what}`, true); return { ok: true, msg: 'اتسجل في سجل التدقيق' } })
    },
    /* ----- D64 WhatsApp consent: append-only events; refusal/withdrawal cannot be overridden by an administrator ----- */
    recordConsent: (personId: string, scope: CN.ConsentScope, cats: CN.ConsentCat[], state: 'granted' | 'declined' | 'withdrawn', source: CN.ConsentSource, date: string, note = ''): Result => {
      const st = cur(); const m = st.members.find((x) => x.id === personId); const f = st.staff.find((x) => x.id === personId)
      if (!m && !f) return { ok: false, msg: 'الحساب مش موجود' }
      if (!cats.length || cats.some((c) => !CN.CATS.includes(c))) return { ok: false, msg: 'اختار نوع رسائل واحد على الأقل' }
      if (scope === 'guardian' && (!m || !CN.needsGuardian(m))) return { ok: false, msg: 'مفيش ولي أمر متسجل للحساب ده' }
      const self = st.userId === personId && scope === 'self'
      if (!self) {
        if (st.role === 'member') return { ok: false, msg: 'المخدوم بيسجّل موافقته هو بس' }
        if (m && (!R.memberInScope(st, st.userId, m.id) || !hasPerm(st, 'accounts.bulk.invite', { memberId: m.id }))) return { ok: false, msg: 'تسجيل الموافقة للمخدومين اللي في نطاقك بس' }
        if (f) { const sc = R.scopeOf(st, st.userId); const fam = f.familyId ?? R.familyOfClass(st, f.classId ?? ''); if (!sc.general && !(st.role === 'admin' && fam && sc.families.includes(fam))) return { ok: false, msg: 'موافقة الخادم بيسجّلها هو أو أمين أسرته أو أمين عام الخدمة' } }
        if (source === 'self_app') return { ok: false, msg: 'المصدر «من التطبيق بنفسه» لصاحب الحساب بس' }
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > R.localISO(new Date()).slice(0, 10)) return { ok: false, msg: 'تاريخ الموافقة لازم يكون النهارده أو قبل كده' }
      if (!self && note.trim().length < 3) return { ok: false, msg: 'اكتب تفاصيل المصدر (مين وفين)' }
      if (state === 'granted' && !self) { const ref = CN.refusedIn(st, personId, scope, cats); if (ref.length) return { ok: false, msg: `مينفعش تجاوز إداري: فيه رفض أو سحب متسجل لـ «${ref.map((c) => CN.CAT_AR[c]).join('، ')}». الموافقة الجديدة لازم تيجي من صاحب الشأن نفسه` } }
      if (state === 'withdrawn') { const notG = cats.filter((c) => CN.consentOf(st, personId, scope, c).state !== 'granted'); if (notG.length) return { ok: false, msg: 'السحب للموافقات الموجودة بس' } }
      const phone = f ? f.phone : scope === 'guardian' ? m!.guardianPhone : m!.phone
      return mut((d) => {
        const ev: CN.ConsentEvent = { id: nid('cs'), personId, scope, cats: [...cats], state, date, at: nowISO(), source, by: d.userId, phone: phone || undefined, note: note.trim() || undefined }
        d.consents = [...(d.consents ?? []), ev]
        audit(d, 'موافقة واتساب — ' + CN.STATE_AR[state], `${m?.name ?? f?.name} (${CN.SCOPE_AR[scope]}) — ${cats.map((c) => CN.CAT_AR[c]).join('، ')} — ${CN.SOURCE_AR[source]} ${date}${note.trim() ? ' — ' + note.trim() : ''}`)
        return { ok: true, msg: state === 'granted' ? 'الموافقة اتسجلت' : state === 'declined' ? 'الرفض اتسجل — مفيش رسائل واتساب هتتبعت، والدخول للتطبيق عادي' : 'الموافقة اتسحبت — أي إرسال جاي هيتمنع' }
      })
    },
    /* ----- §93/§94 organisational import ----- */
    importOrg: (kind: OI.OrgKind, rows: Record<string, string>[], map: Record<string, string>, policy: 'insert' | 'upsert', source: string): Result => {
      const st = cur(); if (!hasPerm(st, 'data.import')) return { ok: false, msg: 'مش من صلاحياتك' }
      const sc = R.scopeOf(st, st.userId)
      if (kind === 'families' && !sc.general) return { ok: false, msg: 'إنشاء الأسر لأمين عام الخدمة بس' }
      if ((kind === 'classes' || kind === 'assignments') && !hasPerm(st, 'org.manage')) return { ok: false, msg: 'محتاج صلاحية إدارة الأسر والفصول' }
      if (kind === 'servants' && !hasPerm(st, 'users.manage')) return { ok: false, msg: 'محتاج صلاحية إدارة الخدام' }
      if (!rows.length) return { ok: false, msg: 'مفيش سجلات' }
      // the store validates again against the current state and scope — the review screen is never trusted on its own
      const checks = OI.checkOrg(st, kind, rows, map, sc.general ? 'all' : sc.families)
      return mut((d) => {
        let created = 0, updated = 0, skipped = 0; const errors: { row: number; name: string; msg: string }[] = []
        const today = R.localISO(new Date()).slice(0, 10)
        for (const c of checks) {
          const name = c.data.name || c.data.servant || '—'
          if (c.status === 'error') { errors.push({ row: c.row, name, msg: c.msgs.join('، ') }); continue }
          if (c.status === 'duplicate') { skipped++; continue }
          if (c.status === 'existing') {
            if (policy !== 'upsert') { skipped++; continue }
            if (kind === 'servants') { const x = d.staff.find((y) => y.id === c.matchId); if (x && c.data.phone) { x.phone = c.data.phone; updated++ } else skipped++; continue }
            skipped++; continue // families, classes and assignments are never rewritten by an import
          }
          if (kind === 'families') {
            const id = nid('f'); const fam: Family = { id, name: c.data.name, logo: `gen:family-logo:${id}`, cover: `gen:family-cover:${id}`, adminIds: [] }; d.org.families.push(fam); created++
          } else if (kind === 'classes') {
            const id = nid('c'); const g = /^(بنات|إناث|اناث|f)$/i.test(c.data.gender) ? 'f' : 'm'
            const cl: ClassRoom = { id, name: c.data.name, short: c.data.short || c.data.name.slice(0, 10), gender: g, familyId: c.data.familyId, grade: c.data.year ? +c.data.year : undefined, image: `gen:class:${id}` }
            d.classes.push(cl); d.events.forEach((e) => { if (e.quota.seats[id] == null) e.quota.seats[id] = 0 }); created++
          } else if (kind === 'servants') {
            // no account is created here: the account and its activation invitation come from «إدارة الحسابات»
            const id = nid('s'); const sf: Staff = { id, name: c.data.name, role: 'servant', classId: c.data.classId || undefined, familyId: c.data.familyId, hue: Math.floor(Math.random() * 360), username: '', password: '', mustChange: true, active: true, phone: c.data.phone || undefined, assignments: c.data.classId ? [{ id: nid('as'), classId: c.data.classId, kind: 'primary', from: today }] : [] }
            d.staff.push(sf); d.orgHistory.unshift({ id: nid('oh'), personId: id, personKind: 'staff', kind: 'create', toClass: c.data.classId || undefined, toFamily: c.data.familyId, effective: today, reason: 'استيراد خدام', by: d.userId, at: nowISO(), status: 'done' }); created++
          } else {
            const x = d.staff.find((y) => y.id === c.data.staffId)!; const k = /^(أساسي|اساسي|primary)$/i.test(c.data.kind) ? 'primary' : 'additional'
            x.assignments = [...(x.assignments ?? []), { id: nid('as'), classId: c.data.classId, kind: k, from: c.data.from || today }]
            d.orgHistory.unshift({ id: nid('oh'), personId: x.id, personKind: 'staff', kind: 'assign', toClass: c.data.classId, toFamily: R.familyOfClass(d, c.data.classId), effective: c.data.from || today, reason: 'استيراد تكليفات', by: d.userId, at: nowISO(), status: 'done', payload: { assignmentKind: k, mode: 'add' } }); created++
          }
        }
        d.imports.unshift({ id: nid('im'), at: nowISO(), by: d.userId, source: `${OI.KIND_AR[kind]} — ${source}`, total: checks.length, created, updated, skipped, errors, failedRows: checks.filter((c) => c.status === 'error').map((c) => c.raw) })
        audit(d, 'استيراد ' + OI.KIND_AR[kind], `${source}: ${created} جديد، ${updated} تحديث، ${skipped} اتساب، ${errors.length} محتاج تصحيح`, true)
        return { ok: true, msg: `${OI.KIND_AR[kind]}: ${created} جديد و${updated} تحديث و${skipped} اتساب${errors.length ? ` — ${errors.length} محتاج تصحيح` : ''}`, data: { created, updated, skipped, errors: errors.length } }
      })
    },
  }
}
export type Ops2Actions = ReturnType<typeof ops2Actions>

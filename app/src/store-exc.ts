/* Member-exception actions. Each one checks permission and organizational scope again (not only the screen). */
import type { State, MemberException, ExcConfig, ExcReason, Notice } from './types'
import * as R from './engine/rules'
import * as X from './engine/exc'
import { hasPerm } from './store-comp'
import type { Perm } from './engine/perm'

type Result = { ok: boolean; msg: string; data?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
let n = 0
const nid = (p: string) => p + Date.now().toString(36) + (++n).toString(36)
const nowISO = () => R.localISO(new Date())
const memberName = (st: State, id: string) => st.members.find((m) => m.id === id)?.name ?? ''
const summary = (x: Pick<MemberException, 'attendance' | 'tokens' | 'fullCash' | 'duration' | 'from' | 'to' | 'reasonId'>) => `حضور:${x.attendance ? 'نعم' : 'لا'}، توكن:${x.tokens ? 'نعم' : 'لا'}، كاش كامل:${x.fullCash ? 'نعم' : 'لا'}، ${X.DURATION_LABEL[x.duration]}${x.to ? ' لحد ' + x.to : ''}`

/** who may act on a member's exceptions: organizational scope first, then the specific permission */
export function excScope(st: State, memberId: string) { return R.memberInScope(st, st.userId, memberId) }
export function canExc(st: State, memberId: string, p: Perm) { return st.role !== 'member' && hasPerm(st, p, { memberId }) && excScope(st, memberId) }
export function canSeeSensitive(st: State, memberId: string) { return st.role === 'admin' && hasPerm(st, 'members.exceptions.view_audit', { memberId }) && excScope(st, memberId) }

export type ExcInput = Omit<MemberException, 'id' | 'version' | 'status' | 'by' | 'at' | 'updatedBy' | 'updatedAt' | 'history'> & { id?: string }

export function excActions(cur: () => State, mut: (fn: (d: State) => Result) => Result) {
  const audit = (d: State, action: string, detail: string) => d.audit.unshift({ id: nid('l'), at: nowISO(), by: d.userId, action, detail })
  const notifyMember = (d: State, memberId: string) => d.notices.unshift({ id: nid('n'), to: memberId, at: nowISO(), kind: 'booking', title: 'شروط الاشتراك في الرحلات اتحدثت', body: 'افتح الرحلة علشان تشوف طريقة الاشتراك المتاحة ليك.', route: 'm-events', read: false } as Notice) // never includes the reason
  /** pending (unpaid) bookings that relied on an exception get flagged for review; confirmed bookings stay untouched */
  const flagPending = (d: State, excId: string, why: string) => {
    let k = 0
    d.bookings.filter((b) => b.decision?.exceptionId === excId && ['pending_payment', 'partially_paid', 'waitlisted'].includes(b.status)).forEach((b) => { b.flag = why; b.history.push({ at: nowISO(), status: b.status, note: 'محتاج مراجعة: ' + why }); k++
      R.routeFor(d, b.eventId, d.members.find((m) => m.id === b.memberId)!.classId).ids.forEach((to) => d.notices.unshift({ id: nid('n'), to, at: nowISO(), kind: 'system', title: 'حجز محتاج مراجعة', body: `${memberName(d, b.memberId)} — ${d.events.find((e) => e.id === b.eventId)?.title}: ${why}`, route: 's-approvals', read: false } as Notice)) })
    return k
  }
  const validate = (st: State, p: ExcInput): string => {
    const cfg = X.excCfg(st)
    if (!cfg.enabled) return 'استثناءات المخدوم مقفولة من الإعدادات'
    const m = st.members.find((x) => x.id === p.memberId); if (!m) return 'المخدوم مش موجود'
    if (!p.attendance && !p.tokens) return 'اختار استثناء واحد على الأقل'
    if (p.attendance && !cfg.allowAttendance) return 'استثناء شرط الحضور مش مسموح في الإعدادات'
    if (p.tokens && !cfg.allowTokens) return 'استثناء أقل توكن مش مسموح في الإعدادات'
    if (p.fullCash && !cfg.allowFullCash) return 'الدفع كاش بالكامل مش مسموح في الإعدادات'
    if (cfg.requireReason && !st.excReasons.some((r) => r.id === p.reasonId && r.active)) return 'اختار سبب الاستثناء'
    if (!p.from) return 'اختار تاريخ البداية'
    if (p.duration === 'range' && (!p.to || p.to < p.from)) return 'تاريخ النهاية لازم يكون بعد البداية'
    if (p.duration === 'event' && !st.events.some((e) => e.id === p.eventId)) return 'اختار الحدث'
    if (p.duration === 'event' && !cfg.eventSpecific) return 'الاستثناء لحدث معيّن مقفول من الإعدادات'
    return ''
  }
  return {
    /** create (or request) and edit a member exception */
    saveException: (p: ExcInput, reasonNote = ''): Result => {
      const st = cur(); const existing = p.id ? st.exceptions.find((x) => x.id === p.id) : undefined
      if (!excScope(st, p.memberId) || st.role === 'member') return { ok: false, msg: st.role === 'member' ? 'المخدوم مينفعش يفعّل استثناء لنفسه' : 'المخدوم ده برّه نطاقك' }
      const direct = hasPerm(st, existing ? 'members.exceptions.edit' : 'members.exceptions.create')
      const request = !existing && hasPerm(st, 'members.exceptions.request') && X.excCfg(st).servantRequests
      if (!direct && !request) return { ok: false, msg: 'العملية دي مش ضمن صلاحياتك' }
      const err = validate(st, p); if (err) return { ok: false, msg: err }
      if (existing && ['revoked', 'rejected'].includes(existing.status)) return { ok: false, msg: 'الاستثناء ده اتقفل. اعمل استثناء جديد' }
      const fam = R.familyOfClass(st, st.members.find((m) => m.id === p.memberId)!.classId)
      const approvalNeeded = !existing && (!direct || (X.needsApproval(st, fam) && !hasPerm(st, 'members.exceptions.approve')))
      const dup = !existing && st.exceptions.find((x) => x.memberId === p.memberId && ['active', 'expiring', 'scheduled', 'pending'].includes(X.excLive(st, x, nowISO())) && x.duration !== 'event' && p.duration !== 'event')
      if (dup) return { ok: false, msg: 'المخدوم عنده استثناء شغال أو مستني. عدّله بدل ما تعمل واحد جديد' }
      return mut((d) => {
        const at = nowISO()
        if (existing) {
          const x = d.exceptions.find((y) => y.id === existing.id)!
          const old = summary(x)
          Object.assign(x, { attendance: p.attendance, tokens: p.tokens, fullCash: p.fullCash, reasonId: p.reasonId, note: p.note, duration: p.duration, from: p.from, to: p.duration === 'range' ? p.to : undefined, eventId: p.duration === 'event' ? p.eventId : undefined })
          x.version += 1; x.updatedBy = d.userId; x.updatedAt = at; x.reminded = false; x.expiredLogged = false
          x.history.unshift({ at, by: d.userId, what: 'اتعدّل' + (reasonNote ? ': ' + reasonNote : ''), old, new: summary(x) })
          const k = (!x.tokens || !x.attendance) ? flagPending(d, x.id, 'الاستثناء اتغيّر') : 0
          audit(d, 'تعديل استثناء', `${memberName(d, x.memberId)} — نسخة ${x.version} — ${old} ← ${summary(x)}`)
          notifyMember(d, x.memberId)
          return { ok: true, msg: 'الاستثناء اتحدث' + (k ? ` — ${k} حجز مستني اتعلّم للمراجعة` : ''), data: x.id }
        }
        const x: MemberException = { ...p, id: nid('x'), version: 1, to: p.duration === 'range' ? p.to : undefined, eventId: p.duration === 'event' ? p.eventId : undefined, status: approvalNeeded ? 'pending' : 'active', by: d.userId, at, updatedBy: d.userId, updatedAt: at, approvedBy: approvalNeeded ? undefined : d.userId, history: [{ at, by: d.userId, what: approvalNeeded ? 'طلب استثناء' : 'اتفعّل' }] }
        d.exceptions.unshift(x)
        audit(d, approvalNeeded ? 'طلب استثناء' : 'إنشاء استثناء', `${memberName(d, x.memberId)} — ${summary(x)}`)
        if (approvalNeeded) d.staff.filter((s) => s.active && s.role === 'admin' && (s.general || s.familyId === fam)).forEach((s) => d.notices.unshift({ id: nid('n'), to: s.id, at, kind: 'system', title: 'طلب استثناء مستني اعتماد', body: memberName(d, x.memberId), route: 'k-exc', read: false } as Notice))
        else notifyMember(d, x.memberId)
        return { ok: true, msg: approvalNeeded ? 'الطلب اتبعت لأمين الأسرة للاعتماد' : 'الاستثناء اتفعّل وهيتطبق تلقائي على الحجوزات الجاية', data: x.id }
      })
    },
    decideException: (id: string, approve: boolean, why = ''): Result => {
      const st = cur(); const x = st.exceptions.find((y) => y.id === id); if (!x) return { ok: false, msg: 'مش موجود' }
      if (!canExc(st, x.memberId, 'members.exceptions.approve')) return { ok: false, msg: 'الاعتماد من أمين الأسرة أو أمين عام الخدمة' }
      if (x.status !== 'pending') return { ok: false, msg: 'الطلب ده مش مستني' }
      if (x.by === st.userId && st.role !== 'admin') return { ok: false, msg: 'مينفعش تعتمد طلبك' }
      if (!approve && why.trim().length < 3) return { ok: false, msg: 'اكتب سبب الرفض' }
      return mut((d) => { const y = d.exceptions.find((v) => v.id === id)!; const at = nowISO(); y.status = approve ? 'active' : 'rejected'; y.approvedBy = approve ? d.userId : undefined; y.updatedAt = at; y.updatedBy = d.userId; y.history.unshift({ at, by: d.userId, what: approve ? 'اتعتمد' : 'اترفض: ' + why })
        audit(d, approve ? 'اعتماد استثناء' : 'رفض استثناء', memberName(d, y.memberId) + (why ? ' — ' + why : ''))
        d.notices.unshift({ id: nid('n'), to: y.by, at, kind: 'system', title: approve ? 'طلب الاستثناء اتعتمد' : 'طلب الاستثناء اترفض', body: memberName(d, y.memberId) + (why ? ' — ' + why : ''), route: 'k-exc', read: false } as Notice)
        if (approve) notifyMember(d, y.memberId)
        return { ok: true, msg: approve ? 'اتعتمد واتفعّل' : 'اترفض' } })
    },
    extendException: (id: string, to: string): Result => {
      const st = cur(); const x = st.exceptions.find((y) => y.id === id); if (!x) return { ok: false, msg: 'مش موجود' }
      if (!canExc(st, x.memberId, 'members.exceptions.edit')) return { ok: false, msg: 'العملية دي مش ضمن صلاحياتك' }
      if (['revoked', 'rejected', 'pending'].includes(x.status)) return { ok: false, msg: 'مينفعش يتمدّ' }
      const old = X.lastDay(st, x)
      if (old && to <= old) return { ok: false, msg: 'التاريخ الجديد لازم يكون بعد ' + R.fmtDate(old) }
      if (to < nowISO().slice(0, 10)) return { ok: false, msg: 'التاريخ عدّى' }
      return mut((d) => { const y = d.exceptions.find((v) => v.id === id)!; const at = nowISO(); y.duration = 'range'; y.to = to; y.version += 1; y.updatedAt = at; y.updatedBy = d.userId; y.reminded = false; y.expiredLogged = false; y.history.unshift({ at, by: d.userId, what: 'اتمدّ', old: old ?? 'من غير نهاية', new: to }); audit(d, 'تمديد استثناء', `${memberName(d, y.memberId)} — ${old ?? '—'} ← ${to}`); return { ok: true, msg: 'اتمدّ لحد ' + R.fmtDate(to) } })
    },
    revokeException: (id: string, why: string): Result => {
      const st = cur(); const x = st.exceptions.find((y) => y.id === id); if (!x) return { ok: false, msg: 'مش موجود' }
      if (!canExc(st, x.memberId, 'members.exceptions.revoke')) return { ok: false, msg: 'العملية دي مش ضمن صلاحياتك' }
      if (['revoked', 'rejected'].includes(x.status)) return { ok: false, msg: 'اتقفل قبل كده' }
      if (why.trim().length < 3) return { ok: false, msg: 'اكتب سبب الإلغاء' }
      return mut((d) => { const y = d.exceptions.find((v) => v.id === id)!; const at = nowISO(); y.status = 'revoked'; y.revokedAt = at; y.revokedBy = d.userId; y.updatedAt = at; y.updatedBy = d.userId; y.history.unshift({ at, by: d.userId, what: 'اتلغى: ' + why })
        const k = flagPending(d, y.id, 'الاستثناء اتلغى')
        audit(d, 'إلغاء استثناء', `${memberName(d, y.memberId)} — ${why}${k ? ` — ${k} حجز مستني اتعلّم للمراجعة` : ''}`)
        notifyMember(d, y.memberId)
        return { ok: true, msg: 'الاستثناء اتلغى. الحجوزات الجاية هترجع للشروط العادية' + (k ? ` — ${k} حجز مستني محتاج مراجعة` : '') } })
    },
    /** restore a revoked exception (§227): a new version of the same record, active from today, routed through approval
        exactly like a new exception; the revoked period and its history stay as they were. Past bookings are not rewritten. */
    restoreException: (id: string, why: string, to?: string): Result => {
      const st = cur(); const x = st.exceptions.find((y) => y.id === id); if (!x) return { ok: false, msg: 'مش موجود' }
      if (!canExc(st, x.memberId, 'members.exceptions.edit') && !canExc(st, x.memberId, 'members.exceptions.create')) return { ok: false, msg: 'العملية دي مش ضمن صلاحياتك' }
      if (x.status !== 'revoked') return { ok: false, msg: 'الاسترجاع للاستثناء الملغي بس' }
      if (why.trim().length < 3) return { ok: false, msg: 'اكتب سبب الاسترجاع' }
      const today = nowISO().slice(0, 10); if (to && to < today) return { ok: false, msg: 'التاريخ عدّى' }
      if (st.exceptions.some((y) => y.id !== id && y.memberId === x.memberId && ['active', 'expiring', 'scheduled', 'pending'].includes(X.excLive(st, y, nowISO())))) return { ok: false, msg: 'المخدوم عنده استثناء تاني شغال' }
      const fam = R.familyOfClass(st, st.members.find((m) => m.id === x.memberId)!.classId)
      const approvalNeeded = X.needsApproval(st, fam) && !hasPerm(st, 'members.exceptions.approve')
      return mut((d) => { const y = d.exceptions.find((v) => v.id === id)!; const at = nowISO()
        y.status = approvalNeeded ? 'pending' : 'active'; y.from = today; y.duration = to ? 'range' : 'manual'; y.to = to; y.eventId = undefined; y.revokedAt = undefined; y.revokedBy = undefined
        y.version += 1; y.updatedAt = at; y.updatedBy = d.userId; y.by = d.userId; y.reminded = false; y.expiredLogged = false
        y.history.unshift({ at, by: d.userId, what: 'اترجع (نسخة جديدة): ' + why.trim() })
        audit(d, 'استرجاع استثناء', `${memberName(d, y.memberId)} — نسخة ${y.version} — ${why.trim()}${approvalNeeded ? ' — مستني اعتماد' : ''}`)
        if (!approvalNeeded) notifyMember(d, y.memberId)
        return { ok: true, msg: approvalNeeded ? 'الاسترجاع اتبعت لأمين الأسرة للاعتماد' : 'الاستثناء رجع كنسخة جديدة من النهارده' } })
    },
    bulkExceptions: (memberIds: string[], p: Omit<ExcInput, 'memberId'>): Result => {
      const st = cur()
      if (!hasPerm(st, 'members.exceptions.bulk_manage') || !X.excCfg(st).bulk) return { ok: false, msg: 'الاستثناءات بالجملة مش متاحة لك' }
      const ok = memberIds.filter((id) => excScope(st, id) && !st.exceptions.some((x) => x.memberId === id && ['active', 'expiring', 'pending', 'scheduled'].includes(X.excLive(st, x, nowISO())) && x.duration !== 'event'))
      if (!ok.length) return { ok: false, msg: 'مفيش مخدومين مناسبين (برّه النطاق أو عندهم استثناء)' }
      const err = validate(st, { ...p, memberId: ok[0] }); if (err) return { ok: false, msg: err }
      return mut((d) => { const at = nowISO(); ok.forEach((mid) => d.exceptions.unshift({ ...p, memberId: mid, id: nid('x'), version: 1, status: 'active', by: d.userId, at, updatedBy: d.userId, updatedAt: at, approvedBy: d.userId, history: [{ at, by: d.userId, what: 'اتفعّل (بالجملة)' }] })); audit(d, 'استثناءات بالجملة', `${ok.length} مخدوم — ${summary(p)}`); return { ok: true, msg: `${ok.length} استثناء اتفعّل${memberIds.length - ok.length ? ` و${memberIds.length - ok.length} اتسابوا` : ''}`, data: ok.length } })
    },
    saveReason: (r: ExcReason): Result => {
      const st = cur(); if (!hasPerm(st, 'members.exceptions.manage_reasons') || !R.scopeOf(st, st.userId).general) return { ok: false, msg: 'أسباب الاستثناء بيديرها أمين عام الخدمة' }
      if (r.label.trim().length < 3) return { ok: false, msg: 'اكتب السبب' }
      if (st.excReasons.some((x) => x.id !== r.id && x.label.trim() === r.label.trim())) return { ok: false, msg: 'السبب ده موجود' }
      return mut((d) => { const i = d.excReasons.findIndex((x) => x.id === r.id); if (i >= 0) d.excReasons[i] = { ...r, label: r.label.trim() }; else d.excReasons.push({ ...r, id: nid('r'), label: r.label.trim() }); audit(d, 'أسباب الاستثناء', `${i >= 0 ? 'تعديل' : 'إضافة'}: ${r.label}${r.active ? '' : ' (موقوف)'}`); return { ok: true, msg: 'اتحفظ' } })
    },
    updateExcConfig: (p: Partial<ExcConfig>): Result => {
      const st = cur(); const sc = R.scopeOf(st, st.userId)
      if (!sc.general) {
        // a family admin may only add an approval requirement for own family; never relax church-wide policy
        const keys = Object.keys(p); if (keys.some((k) => k !== 'familyApproval') || !hasPerm(st, 'members.exceptions.approve')) return { ok: false, msg: 'إعدادات الكنيسة من أمين عام الخدمة' }
        const fa = p.familyApproval ?? {}; if (Object.keys(fa).some((f) => !sc.families.includes(f))) return { ok: false, msg: 'برّه أسرتك' }
        return mut((d) => { const c = X.excCfg(d); d.config.exc = { ...c, familyApproval: { ...c.familyApproval, ...fa } }; audit(d, 'إعدادات الاستثناءات', 'اعتماد على مستوى الأسرة: ' + Object.entries(fa).map(([f, v]) => `${R.familyName(d, f)} ${v ? 'مطلوب' : 'حسب الكنيسة'}`).join('، ')); return { ok: true, msg: 'اتحفظ لأسرتك' } })
      }
      const next = { ...X.excCfg(st), ...p }
      if (next.reminderDays < 0 || next.reminderDays > 90) return { ok: false, msg: 'التذكير من 0 لـ 90 يوم' }
      return mut((d) => { const before = X.excCfg(d); d.config.exc = next; const diff = (Object.keys(p) as (keyof ExcConfig)[]).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(next[k])); audit(d, 'إعدادات الاستثناءات', diff.join('، ') || 'مفيش تغيير'); return { ok: true, msg: 'الإعدادات اتحفظت وبتتطبق على الحجوزات الجاية' } })
    },
    clearBookingFlag: (bookingId: string, note: string): Result => {
      const st = cur(); const b = st.bookings.find((x) => x.id === bookingId); if (!b?.flag) return { ok: false, msg: 'مفيش علامة مراجعة' }
      if (!R.canApprove(st, b, st.userId)) return { ok: false, msg: 'المراجعة للمسؤول عن الاشتراكات' }
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب قرار المراجعة' }
      return mut((d) => { const x = d.bookings.find((y) => y.id === bookingId)!; x.history.push({ at: nowISO(), status: x.status, note: 'اتراجع: ' + note }); x.flag = undefined; audit(d, 'مراجعة حجز بعد تغيير استثناء', note); return { ok: true, msg: 'اتسجلت المراجعة' } })
    },
  }
}
/** housekeeping: log expiry once and remind admins before an exception ends (no automatic renewal) */
export function excHousekeeping(d: State): number {
  const today = nowISO(); let k = 0
  d.exceptions.forEach((x) => {
    const live = X.excLive(d, x, today)
    if (live === 'expired' && !x.expiredLogged) { x.expiredLogged = true; x.history.unshift({ at: today, by: 'system', what: 'خلص' }); d.audit.unshift({ id: nid('l'), at: today, by: 'system', action: 'انتهاء استثناء', detail: memberName(d, x.memberId) }); k++ }
    if (live === 'expiring' && !x.reminded) {
      x.reminded = true; k++
      const fam = R.familyOfClass(d, d.members.find((m) => m.id === x.memberId)?.classId ?? '')
      d.staff.filter((s) => s.active && s.role === 'admin' && !s.general && s.familyId === fam).forEach((s) => d.notices.unshift({ id: nid('n'), to: s.id, at: today, kind: 'system', title: 'استثناء بيخلص قريب', body: `${memberName(d, x.memberId)} — لحد ${R.fmtDate(X.lastDay(d, x)!)}. مش بيتجدد لوحده.`, route: 'k-exc', read: false } as Notice))
    }
  })
  return k
}
export type ExcActions = ReturnType<typeof excActions>

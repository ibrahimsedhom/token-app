/* 0.10 Phase A actions: individual permission overrides, attendance sessions for several classes, versioned token rules, settlement requests.
   Every action re-checks permission and scope; the screens only mirror these rules. */
import type { State, Notice, Tx, PermOverride, TokenRule, SessionType, Session, ActivityKey } from './types'
import * as R from './engine/rules'
import * as TR from './engine/tokrules'
import { hasPerm } from './store-comp'
import { isProtected, PERM_LABEL, LOCKED, type Perm, PRESETS } from './engine/perm'
import { generalAdmins } from './engine/eff'
import { authorize, may, ovKey, scopeLabel, effectiveFor, type Ctx, checkCtx } from './engine/authz'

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

/** why an actor may not change a given override (null = allowed). Same rules for single, copied and bulk changes. */
export function overrideBlock(st: State, actorId: string, targetId: string, perm: Perm, mode: 'inherit' | 'allow' | 'deny', familyId?: string, classId?: string): string | null {
  const actor = st.staff.find((x) => x.id === actorId); const target = st.staff.find((x) => x.id === targetId)
  if (!actor || !may(st, actorId, 'perms.manage') && !may(st, actorId, 'users.manage')) return 'الصلاحيات الفردية بيعدّلها أمين الأسرة أو أمين عام الخدمة'
  if (!target) return 'الحساب مش موجود'
  if (actorId === targetId) return 'مينفعش تعدّل صلاحياتك بنفسك — اطلب من أمين عام الخدمة'
  const sc = R.scopeOf(st, actorId)
  const fam = familyId ?? (classId ? R.familyOfClass(st, classId) : undefined)
  if (classId && familyId && R.familyOfClass(st, classId) !== familyId) return 'الفصل مش تبع الأسرة دي'
  if (classId || familyId) { const ck = checkCtx(st, { familyId, classId }); if (ck.error) return ck.error }
  if (target.role === 'super') return 'صلاحيات مدير النظام ثابتة — الوصول المؤقت للبيانات الحساسة من شاشة الأمان بس'
  if (sc.general && !sc.super && (!R.generalOver(st, actorId, targetId) || (fam && !R.generalOverFamily(st, actorId, fam)))) return 'الحساب أو النطاق تبع كنيسة تانية'
  if (!sc.general) {
    if (!R.staffInScope(st, actorId, targetId)) return 'الخادم ده مش ضمن أسرتك'
    if (target.role === 'admin') return 'أمناء الأسر بيديرهم أمين عام الخدمة'
    if (isProtected(perm)) return 'دي صلاحية مالية أو إدارية محمية — بيمنحها أو يمنعها أمين عام الخدمة بس'
    if (!fam && !classId) return 'اختار أسرة أو فصل — أمين الأسرة ما بيدّيش صلاحية على مستوى الكنيسة'
    if (fam && !sc.families.includes(fam)) return 'النطاق ده برا أسرتك'
    if (classId && !sc.classes.includes(classId)) return 'الفصل ده برا نطاقك'
    if (mode === 'allow' && !may(st, actorId, perm, { familyId: fam, classId })) return 'مينفعش تدّي صلاحية إنت نفسك مش عندك في نفس النطاق'
  }
  if (mode === 'deny' && LOCKED[target.role]?.includes(perm) && (st.perms[target.role] as string[]).includes(perm)) return 'دي صلاحية أساسية للدور — غيّر الدور بدل المنع'
  if (mode === 'deny' && target.general && (perm === 'perms.manage' || perm === 'users.manage') && !familyId && !classId && generalAdmins(st).filter((g) => g.id !== targetId && may(st, g.id, perm)).length === 0) return 'ده آخر أمين عام — لازم يفضل حد يقدر يدير الصلاحيات'
  return null
}

export function paActions({ cur, mut, today, addTx, notify, audit }: H) {
  void addTx
  return {
    /** one override per (permission, family, class): changing one scope never touches another */
    setOverride: (staffId: string, perm: Perm, mode: 'inherit' | 'allow' | 'deny', opt: { until?: string; familyId?: string; classId?: string; reason: string }): Result => {
      const st = cur()
      const b = overrideBlock(st, st.userId, staffId, perm, mode, opt.familyId, opt.classId); if (b) return { ok: false, msg: b }
      if (!opt.reason || opt.reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب التغيير' }
      if (opt.until && opt.until < today().slice(0, 10)) return { ok: false, msg: 'تاريخ الانتهاء لازم يكون بعد النهارده' }
      return mut((d) => {
        const t = d.staff.find((x) => x.id === staffId)!
        const ctx = opt.familyId || opt.classId ? { familyId: opt.familyId, classId: opt.classId } : undefined
        const before = authorize(d, staffId, perm, ctx).allowed
        const key = ovKey({ perm, familyId: opt.familyId, classId: opt.classId })
        t.overrides = (t.overrides ?? []).filter((o) => ovKey(o) !== key)
        if (mode !== 'inherit') t.overrides.push({ perm, mode, until: opt.until, familyId: opt.familyId, classId: opt.classId, by: d.userId, at: nowISO(), reason: opt.reason.trim() } as PermOverride)
        const after = authorize(d, staffId, perm, ctx).allowed
        const modeAr = mode === 'inherit' ? 'موروثة من الدور' : mode === 'allow' ? 'سماح' : 'منع'
        const where = scopeLabel(d, { familyId: opt.familyId, classId: opt.classId })
        audit(d, 'صلاحية فردية', `${sname(d, staffId)} — ${PERM_LABEL[perm]} (${where}): ${modeAr}${opt.until ? ' لحد ' + opt.until : ''} (قبل: ${before ? 'مسموح' : 'ممنوع'}، بعد: ${after ? 'مسموح' : 'ممنوع'}) — ${opt.reason.trim()}`, isProtected(perm))
        notify(d, staffId, { title: 'صلاحياتك اتغيرت', body: `${PERM_LABEL[perm]} (${where}): ${after ? 'مسموحة' : 'ممنوعة'}${opt.until ? ' لحد ' + opt.until : ''}`, kind: 'system', route: 'x-profile' })
        return { ok: true, msg: before === after ? 'اتسجل — الصلاحية الفعلية ما اتغيرتش' : `اتغيرت: ${after ? 'مسموحة' : 'ممنوعة'} (${where})` }
      })
    },

    /** apply a ready-made bundle as scoped individual grants — all or nothing (§203) */
    applyPreset: (staffId: string, presetId: string, opt: { until?: string; familyId?: string; classId?: string; reason: string }): Result => {
      const st = cur(); const p = PRESETS.find((x) => x.id === presetId); if (!p) return { ok: false, msg: 'القالب مش موجود' }
      if (!opt.familyId && !opt.classId) return { ok: false, msg: 'اختار أسرة أو فصل — القوالب مبتتطبقش على الكنيسة كلها' }
      if (!opt.reason || opt.reason.trim().length < 3) return { ok: false, msg: 'اكتب سبب التغيير' }
      if (opt.until && opt.until < today().slice(0, 10)) return { ok: false, msg: 'تاريخ الانتهاء لازم يكون بعد النهارده' }
      const blocked = p.perms.map((perm) => [perm, overrideBlock(st, st.userId, staffId, perm, 'allow', opt.familyId, opt.classId)] as const).filter((x) => x[1])
      if (blocked.length) return { ok: false, msg: `مينفعش: ${PERM_LABEL[blocked[0][0]]} — ${blocked[0][1]}`, data: { blocked: blocked.map((x) => x[0]) } }
      return mut((d) => {
        const t = d.staff.find((x) => x.id === staffId)!; const where = scopeLabel(d, { familyId: opt.familyId, classId: opt.classId })
        for (const perm of p.perms) { const key = ovKey({ perm, familyId: opt.familyId, classId: opt.classId }); t.overrides = (t.overrides ?? []).filter((o) => ovKey(o) !== key); t.overrides.push({ perm, mode: 'allow', until: opt.until, familyId: opt.familyId, classId: opt.classId, by: d.userId, at: nowISO(), reason: opt.reason.trim() } as PermOverride) }
        audit(d, 'صلاحية فردية', `${sname(d, staffId)} — قالب «${p.label}» (${where})${opt.until ? ' لحد ' + opt.until : ''}: ${p.perms.map((x) => PERM_LABEL[x]).join('، ')} — ${opt.reason.trim()}`, p.perms.some(isProtected))
        notify(d, staffId, { title: 'صلاحياتك اتغيرت', body: `${p.label} (${where})${opt.until ? ' لحد ' + opt.until : ''}`, kind: 'system', route: 'x-profile' })
        return { ok: true, msg: `اتطبق «${p.label}» على ${where}` }
      })
    },

    /** create one attendance session per selected class (one group), optionally bound to a token rule */
    createSessions: (p: { type: SessionType; classIds: string[]; date: string; start: string; end: string; title?: string; ruleId?: string; openNow?: boolean }): Result => {
      const st = cur()
      if (!hasPerm(st, 'sessions.manage') || p.classIds.some((c) => !hasPerm(st, 'sessions.manage', { classId: c }))) return { ok: false, msg: 'مش من صلاحياتك في كل الفصول المختارة' }
      if (!p.classIds.length) return { ok: false, msg: 'اختار فصل أو أسرة على الأقل' }
      if (p.start >= p.end) return { ok: false, msg: 'وقت النهاية لازم يكون بعد البداية' }
      const sc = R.scopeOf(st, st.userId)
      const out = p.classIds.filter((c) => !sc.all && !sc.classes.includes(c)); if (out.length) return { ok: false, msg: 'فيه فصل برا نطاقك' }
      const dup = p.classIds.filter((c) => st.sessions.some((x) => x.classId === c && x.date === p.date && x.type === p.type))
      if (dup.length) return { ok: false, msg: `فيه جلسة ${p.type === 'meeting' ? 'اجتماع' : ''} لنفس اليوم في: ${dup.map((c) => st.classes.find((k) => k.id === c)?.name).join('، ')}` }
      if (p.ruleId) { const r = st.tokenRules.find((x) => x.id === p.ruleId); if (!r || r.status !== 'active') return { ok: false, msg: 'القاعدة دي مش مفعّلة' } }
      return mut((d) => {
        const g = nid('sg'); const isToday = p.date === today().slice(0, 10)
        const title = p.title?.trim() || (p.type === 'vespers' ? 'عشية' : p.type === 'meeting' ? 'الاجتماع الأسبوعي' : p.type === 'liturgy' ? 'القداس' : 'حدث')
        for (const c of p.classIds) d.sessions.push({ id: nid('ss'), type: p.type, classId: c, title, date: p.date, start: p.start, end: p.end, status: isToday && p.openNow !== false ? 'open' : 'scheduled', createdBy: d.userId, groupId: g, ruleId: p.ruleId } as Session)
        audit(d, 'جلسة حضور', `${title} ${p.date} ${p.start}–${p.end} لـ ${p.classIds.length} فصل`)
        return { ok: true, msg: `اتعملت ${p.classIds.length} جلسة${isToday && p.openNow !== false ? ' ومفتوحة' : ' ومجدولة'}`, data: g }
      })
    },
    setGroupStatus: (groupId: string, status: 'open' | 'closed'): Result => {
      const st = cur(); if (!hasPerm(st, 'sessions.manage')) return { ok: false, msg: 'مش من صلاحياتك' }
      return mut((d) => { const xs = d.sessions.filter((s) => s.groupId === groupId); xs.forEach((s) => { s.status = status }); audit(d, 'جلسة حضور', `${status === 'open' ? 'فتح' : 'قفل'} ${xs.length} جلسة`); return { ok: true, msg: status === 'open' ? 'الجلسات اتفتحت' : 'الجلسات اتقفلت' } })
    },

    /** create or edit (new version) a token rule. Edits are prospective: past transactions keep the version they were computed with. */
    saveRule: (p: Partial<TokenRule> & { key: ActivityKey; amount: number; from: string }, note: string): Result => {
      const st = cur(); const sc = R.scopeOf(st, st.userId)
      const churchWide = !(p.families?.length) && !(p.classes?.length)
      if (!sc.general) {
        if ([...(p.families ?? []), ...(p.classes ?? []).map((c) => R.familyOfClass(st, c)!)].some((f) => !hasPerm(st, 'rules.family', { familyId: f }))) return { ok: false, msg: 'مش من صلاحياتك في النطاق ده' }
        if (churchWide) return { ok: false, msg: 'القاعدة العامة للكنيسة بيعدّلها أمين عام الخدمة — اختار أسرتك أو فصل' }
        const fams = [...(p.families ?? []), ...(p.classes ?? []).map((c) => R.familyOfClass(st, c)!)]
        if (fams.some((f) => !sc.families.includes(f))) return { ok: false, msg: 'القاعدة فيها أسرة أو فصل برا نطاقك' }
      }
      if (!(p.amount >= 0) || p.amount > 500 || !Number.isInteger(+p.amount)) return { ok: false, msg: 'القيمة لازم تكون رقم صحيح بين 0 و 500 توكن' }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p.from) || (p.to && !/^\d{4}-\d{2}-\d{2}$/.test(p.to))) return { ok: false, msg: 'تاريخ غير صحيح' }
      if (p.to && p.to < p.from) return { ok: false, msg: 'تاريخ النهاية قبل البداية' }
      const old = p.id ? st.tokenRules.find((r) => r.id === p.id) : undefined
      const td = today().slice(0, 10)
      // a value change on a rule that already applied in the past becomes a new version record from today; the old one is closed yesterday
      const split = !!old && old.status !== 'draft' && old.from < td && (old.amount !== Math.round(p.amount) || !!old.disabled !== !!p.disabled || JSON.stringify(old.limits) !== JSON.stringify(p.limits ?? old.limits) || JSON.stringify(old.families) !== JSON.stringify(p.families ?? old.families) || JSON.stringify(old.classes) !== JSON.stringify(p.classes ?? old.classes))
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب سبب أو وصف التغيير' }
      const draft: TokenRule = {
        id: split ? old!.id.replace(/-v\d+$/, '') + '-v' + (old!.version + 1) : old?.id ?? nid('tr'), prev: split ? old!.id : old?.prev, key: p.key, name: p.name?.trim() || R.ACTIVITY[p.key].label, families: p.families ?? [], classes: p.classes ?? [], amount: Math.round(p.amount),
        method: p.method ?? 'fixed', conditions: p.conditions, disabled: !!p.disabled, maxAmount: p.maxAmount && Object.values(p.maxAmount).some((v) => v !== undefined) ? p.maxAmount : undefined, from: split && p.from < td ? td : p.from, to: p.to || undefined, limits: p.limits ?? {}, approval: !!p.approval,
        version: old ? old.version + 1 : 1, status: p.status ?? old?.status ?? 'active', history: old?.history ?? [],
      }
      if (draft.to && draft.to < draft.from) return { ok: false, msg: `الإصدار الجديد بيبدأ ${draft.from} — تاريخ النهاية لازم يكون بعده` }
      // a second edit on the same day updates today's version in place (valid range, no zero-length or inverted version)
      const yday = R.addDays(td + 'T12:00', -1).slice(0, 10)
      const probe = split ? { ...st, tokenRules: st.tokenRules.map((r) => r.id === old!.id ? { ...r, to: yday } : r) } : st
      if (draft.status === 'active') { const c = TR.conflicts(probe, draft); if (c.length) return { ok: false, msg: `فيه قاعدة مفعّلة لنفس البند ونطاقها متداخل (كليًا أو جزئيًا) في نفس الفترة: «${c[0].name}» — عدّلها أو اقفلها الأول` } }
      return mut((d) => {
        draft.history = [...draft.history, { at: nowISO(), by: d.userId, what: (old ? 'تعديل: ' : 'إنشاء: ') + note.trim(), version: draft.version, amount: draft.amount }]
        if (split) { const o = d.tokenRules.find((r) => r.id === old!.id)!; o.to = yday; o.history.push({ at: nowISO(), by: d.userId, what: `اتقفلت — إصدار ${draft.version} بيبدأ ${draft.from}`, version: o.version, amount: o.amount }); d.tokenRules.push(draft) }
        else if (old) Object.assign(d.tokenRules.find((r) => r.id === old.id)!, draft); else d.tokenRules.push(draft)
        audit(d, 'قاعدة توكن', `${draft.name} — إصدار ${draft.version}: ${draft.amount} توكن من ${draft.from}${draft.to ? ' لحد ' + draft.to : ''} — ${note.trim()}`, churchWide)
        return { ok: true, msg: old ? `اتحفظ الإصدار ${draft.version}${split ? ' — بيسري من ' + draft.from + ' والمعاملات القديمة زي ما هي' : ''}` : 'القاعدة اتعملت', data: draft.id }
      })
    },
    duplicateRule: (id: string): Result => {
      const st = cur(); const r = st.tokenRules.find((x) => x.id === id); if (!r) return { ok: false, msg: 'مش موجودة' }
      if (!(R.scopeOf(st, st.userId).general || hasPerm(st, 'rules.family'))) return { ok: false, msg: 'مش من صلاحياتك' }
      return mut((d) => { const c: TokenRule = { ...JSON.parse(JSON.stringify(r)), id: nid('tr'), name: r.name + ' (نسخة)', status: 'draft', version: 1, history: [{ at: nowISO(), by: d.userId, what: 'نسخة من ' + r.name, version: 1, amount: r.amount }] }; d.tokenRules.push(c); audit(d, 'قاعدة توكن', 'نسخ ' + r.name); return { ok: true, msg: 'اتعملت نسخة كمسودة', data: c.id } })
    },
    setRuleStatus: (id: string, status: 'active' | 'inactive'): Result => {
      const st = cur(); const r = st.tokenRules.find((x) => x.id === id); if (!r) return { ok: false, msg: 'مش موجودة' }
      const churchWide = !r.families.length && !r.classes.length; const sc = R.scopeOf(st, st.userId)
      if (churchWide ? !sc.general : !(sc.general || (hasPerm(st, 'rules.family') && [...r.families, ...r.classes.map((c) => R.familyOfClass(st, c)!)].every((f) => sc.families.includes(f))))) return { ok: false, msg: 'مش من صلاحياتك' }
      if (status === 'active') { const c = TR.conflicts(st, { ...r, status: 'active' }); if (c.length) return { ok: false, msg: `بتتعارض مع «${c[0].name}»` } }
      return mut((d) => { const x = d.tokenRules.find((y) => y.id === id)!; x.status = status; x.history.push({ at: nowISO(), by: d.userId, what: status === 'active' ? 'تفعيل' : 'إيقاف', version: x.version, amount: x.amount }); audit(d, 'قاعدة توكن', `${status === 'active' ? 'تفعيل' : 'إيقاف'} ${x.name}`, churchWide); return { ok: true, msg: status === 'active' ? 'القاعدة اتفعّلت' : 'القاعدة اتوقفت — المعاملات القديمة زي ما هي' } })
    },

    /** a family admin asks for final settlement of an open reconciliation; the final waiver needs the protected financial authority */
    requestSettlement: (id: string, note: string): Result => {
      const st = cur(); const r = st.reconciles.find((x) => x.id === id); if (!r || r.status !== 'open') return { ok: false, msg: 'مفيش تسوية مفتوحة' }
      if (st.role !== 'admin' || !R.memberInScope(st, st.userId, r.memberId)) return { ok: false, msg: 'التسوية لأمين الأسرة أو أمين عام الخدمة' }
      if (note.trim().length < 3) return { ok: false, msg: 'اكتب سبب طلب التنازل' }
      return mut((d) => {
        const x = d.reconciles.find((y) => y.id === id)!; x.settleRequest = { by: d.userId, at: nowISO(), note: note.trim() }
        for (const g of generalAdmins(d)) notify(d, g.id, { title: 'طلب تنازل عن فرق مالي', body: `${x.amount - x.applied} توكن — ${note.trim()}`, kind: 'system', route: 'k-att' })
        audit(d, 'طلب تسوية', `${x.amount - x.applied} توكن — ${note.trim()}`, true)
        return { ok: true, msg: 'الطلب اتبعت لأمين عام الخدمة' }
      })
    },
  }
}
export type PaActions = ReturnType<typeof paActions>
;(globalThis as unknown as { __tokenPA: unknown }).__tokenPA = { effective: (s: State, id: string, _t?: string, ov?: PermOverride[], ctx?: Ctx) => effectiveFor(s, id, ctx, ov).map((e) => ({ ...e, by: e.d.by, sources: e.d.sources, override: e.overrides[0] })), overrideBlock, simulate: TR.simulate, ruleFor: TR.ruleFor, amountFor: TR.amountFor, conflicts: TR.conflicts, limitCheck: TR.limitCheck }

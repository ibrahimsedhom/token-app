/* 0.10 Phase A screens: individual permissions center, attendance sessions center, versioned token rules with simulator */
import { useState } from 'react'
import { KeyRound, Lock, CalendarPlus, Coins, Copy, Power, History, FlaskConical, Pencil, Users } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile, Avatar } from '../ui'
import { AutoSelect, personItem } from '../ds'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as TR from '../engine/tokrules'
import { effective, previewOverride, type Eff } from '../engine/eff'
import { PERM_GROUPS, ROLE_LABEL, type Perm } from '../engine/perm'
import { overrideBlock } from '../store-pa'
import { hasPerm } from '../store-comp'
import type { State, TokenRule, ActivityKey, SessionType } from '../types'

const today = () => R.localISO(new Date())
const sName = (s: State, id?: string) => (id ? s.staff.find((x) => x.id === id)?.name ?? (id === 'system' ? 'النظام' : id) : '—')
const famName = (s: State, id?: string) => s.org.families.find((f) => f.id === id)?.name ?? '—'

/* ===== جلسات الحضور ===== */
const TYPE_AR: Record<SessionType, string> = { vespers: 'عشية', meeting: 'اجتماع', liturgy: 'قداس', event: 'حدث' }
function SessionsCenter() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId)
  const [tab, setTab] = useState<'open' | 'scheduled' | 'closed'>('open')
  const mine = s.sessions.filter((x) => sc.all || sc.classes.includes(x.classId))
  const groups = new Map<string, typeof mine>()
  for (const x of mine.filter((y) => y.status === tab)) { const k = x.groupId ?? x.id; groups.set(k, [...(groups.get(k) ?? []), x]) }
  const list = [...groups.entries()].sort((a, b) => (b[1][0].date + b[1][0].start).localeCompare(a[1][0].date + a[1][0].start)).slice(0, 40)
  return (
    <>
      <TopBar title="جلسات الحضور" back end={hasPerm(s, 'sessions.manage') ? <button className="btn sm pri" aria-label="جلسة جديدة" onClick={() => ui.sheet({ title: 'جلسة حضور جديدة', body: <SessionForm /> })}><CalendarPlus size={15} /> جديدة</button> : undefined} />
      <div className="scroll-area">
        <Chips label="الحالة" value={tab} onChange={setTab} items={[{ id: 'open', label: 'مفتوحة', count: mine.filter((x) => x.status === 'open').length }, { id: 'scheduled', label: 'مجدولة', count: mine.filter((x) => x.status === 'scheduled').length }, { id: 'closed', label: 'اتقفلت' }]} />
        {list.length === 0 ? <Empty icon={<CalendarPlus size={26} />} title="مفيش جلسات هنا" text="اعمل جلسة لفصل أو أكتر — الحضور بيتسجل بالـQR أو يدوي من شاشة الخادم." /> : <div className="stack" style={{ marginTop: 10 }}>{list.map(([k, xs]) => { const x = xs[0]; const att = s.attendance.filter((a) => xs.some((y) => y.id === a.sessionId) && a.status !== 'cancelled').length; const rule = s.tokenRules.find((r) => r.id === x.ruleId)
          return <div key={k} className="card stack" style={{ gap: 6 }}>
            <div className="row between"><b className="small">{x.title} — {TYPE_AR[x.type]}</b><Badge tone={x.status === 'open' ? 'ok' : x.status === 'scheduled' ? 'info' : 'mute'}>{x.status === 'open' ? 'مفتوحة' : x.status === 'scheduled' ? 'مجدولة' : 'مقفولة'}</Badge></div>
            <span className="tiny">{x.date} من {x.start} لـ {x.end} — {xs.length === 1 ? s.classes.find((c) => c.id === x.classId)?.name : xs.length + ' فصول'} — حضور {att}{rule ? ` — قاعدة: ${rule.name} (${rule.amount})` : ''}</span>
            {hasPerm(s, 'sessions.manage') && x.status !== 'closed' && <div className="row" style={{ gap: 6 }}>
              {x.status === 'scheduled' && <AsyncButton className="btn sm sec" busy="بنفتح" onRun={() => x.groupId ? st.setGroupStatus(x.groupId, 'open') : st.setSessionStatus(x.id, 'open')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>افتح</AsyncButton>}
              <AsyncButton className="btn sm sec" busy="بنقفل" onRun={() => x.groupId ? st.setGroupStatus(x.groupId, 'closed') : st.setSessionStatus(x.id, 'closed')} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>اقفل</AsyncButton>
            </div>}
          </div> })}</div>}
        <p className="tiny mute" style={{ marginTop: 8 }}>التصحيح مسموح لحد {R.n(48)} ساعة والجلسة مفتوحة حسب إعداد الأسرة؛ بعد القفل أو المهلة بيحتاج اعتماد — من «تصحيحات الحضور».</p>
      </div>
    </>
  )
}
function SessionForm() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId)
  const classes = s.classes.filter((c) => !c.archived && (sc.all || sc.classes.includes(c.id)))
  const fams = s.org.families.filter((f) => !f.archived && classes.some((c) => c.familyId === f.id))
  const [type, setType] = useState<SessionType>('meeting'); const [date, setDate] = useState(today().slice(0, 10))
  const [start, setStart] = useState('18:00'); const [end, setEnd] = useState('20:00'); const [title, setTitle] = useState('')
  const [sel, setSel] = useState<string[]>([]); const [ruleId, setRuleId] = useState(''); const [openNow, setOpenNow] = useState(true)
  const key: ActivityKey = type === 'event' ? 'conference' : type === 'meeting' ? 'meeting' : type
  const rules = s.tokenRules.filter((r) => r.status === 'active' && (r.key === key || (type === 'meeting' && r.key === 'meeting_late')))
  const toggle = (ids: string[]) => setSel(ids.every((i) => sel.includes(i)) ? sel.filter((x) => !ids.includes(x)) : [...new Set([...sel, ...ids])])
  return <div className="stack">
    <Seg label="النوع" value={type} onChange={setType} items={[{ id: 'meeting', label: 'اجتماع' }, { id: 'vespers', label: 'عشية' }, { id: 'liturgy', label: 'قداس' }, { id: 'event', label: 'حدث' }]} />
    <Field label="العنوان (اختياري)" id="sf-t"><input id="sf-t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
    <div className="row" style={{ gap: 8 }}><Field label="التاريخ" id="sf-d"><input id="sf-d" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
    <div className="row" style={{ gap: 8 }}><Field label="من" id="sf-s"><input id="sf-s" type="time" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field><Field label="لحد" id="sf-e"><input id="sf-e" type="time" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field></div>
    <b className="tiny">الأسر والفصول المسموح لها</b>
    {fams.map((f) => { const cs = classes.filter((c) => c.familyId === f.id)
      return <div key={f.id} className="card stack" style={{ gap: 4, padding: 10 }}>
        <label className="row small" style={{ gap: 8 }}><input type="checkbox" aria-label={`كل ${f.name}`} checked={cs.every((c) => sel.includes(c.id))} onChange={() => toggle(cs.map((c) => c.id))} /> <b>{f.name}</b></label>
        {cs.length > 1 && <div className="row wrap" style={{ gap: 10, paddingInlineStart: 22 }}>{cs.map((c) => <label key={c.id} className="row tiny" style={{ gap: 4 }}><input type="checkbox" aria-label={c.name} checked={sel.includes(c.id)} onChange={() => toggle([c.id])} /> {c.implicit ? 'كل الأسرة' : c.name}</label>)}</div>}
      </div> })}
    <Field label="قاعدة التوكن" id="sf-r" hint="القاعدة المفعّلة للبند بتتطبق تلقائي؛ اختار واحدة لو عايز تثبّتها على الجلسة."><select id="sf-r" className="input" value={ruleId} onChange={(e) => setRuleId(e.target.value)}><option value="">تلقائي حسب القواعد</option>{rules.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.amount} توكن (إصدار {r.version})</option>)}</select></Field>
    {date === today().slice(0, 10) && <div className="row between"><span className="small">افتحها دلوقتي</span><Switch label="افتحها دلوقتي" on={openNow} onChange={setOpenNow} /></div>}
    <AsyncButton className="btn pri block" disabled={!sel.length} busy="بنعمل الجلسات" onRun={() => st.createSessions({ type, classIds: sel, date, start, end, title, ruleId: ruleId || undefined, openNow })} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>اعمل {sel.length || ''} جلسة</AsyncButton>
  </div>
}

/* ===== قواعد اكتساب التوكن ===== */
function RulesCenter({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const [tab, setTab] = useState<'active' | 'inactive' | 'draft'>('active')
  if (param) return <RuleDetail id={param} />
  const sc = R.scopeOf(s, s.userId)
  const vis = s.tokenRules.filter((r) => sc.general || !r.families.length && !r.classes.length || r.families.some((f) => sc.families.includes(f)) || r.classes.some((c) => sc.classes.includes(c)))
  const old = (r: TokenRule) => !!r.to && r.to < today().slice(0, 10)
  const stOf = (r: TokenRule) => r.status === 'draft' ? 'draft' : r.status === 'inactive' || old(r) ? 'inactive' : 'active'
  const list = vis.filter((r) => stOf(r) === tab)
  const canEdit = sc.general || hasPerm(s, 'rules.family')
  return (
    <>
      <TopBar title="قواعد اكتساب التوكن" back sub="1 توكن = 1 جنيه — من غير انتهاء ومن غير تحويل" end={canEdit ? <button className="btn sm pri" aria-label="قاعدة جديدة" onClick={() => ui.sheet({ title: 'قاعدة جديدة', body: <RuleForm /> })}><Coins size={15} /> جديدة</button> : undefined} />
      <div className="scroll-area">
        <Warn tone="info">كل منحة توكن بتتحسب من القاعدة المفعّلة وبيتسجل عليها رقم الإصدار. التعديل بيسري من تاريخه لقدام، والمعاملات القديمة ما بتتغيرش. السقف السنوي {R.n(s.config.annualCap)} توكن.</Warn>
        <Chips label="الحالة" value={tab} onChange={setTab} items={[{ id: 'active', label: 'مفعّلة', count: vis.filter((r) => stOf(r) === 'active').length }, { id: 'inactive', label: 'موقوفة وقديمة', count: vis.filter((r) => stOf(r) === 'inactive').length }, { id: 'draft', label: 'مسودات', count: vis.filter((r) => stOf(r) === 'draft').length }]} />
        {list.length === 0 ? <Empty icon={<Coins size={26} />} title="مفيش قواعد هنا" /> : <div className="list" style={{ marginTop: 10 }}>{list.map((r) =>
          <Row key={r.id} icon={<IconTile tone={r.families.length || r.classes.length ? 'gold' : 'pri'}><Coins size={17} /></IconTile>} title={r.name} sub={`${r.amount} توكن — ${r.families.length || r.classes.length ? [...r.families.map((f) => famName(s, f)), ...r.classes.map((c) => s.classes.find((k) => k.id === c)?.name)].join('، ') : 'كل الكنيسة'} — إصدار ${r.version}`} end={<span className="tiny mute">{r.to ? 'لحد ' + r.to : 'من ' + r.from}</span>} onClick={() => nav.go('k-rules', r.id)} />)}</div>}
      </div>
    </>
  )
}
function RuleDetail({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const r = s.tokenRules.find((x) => x.id === id)
  if (!r) return <><TopBar title="قاعدة" back /><div className="scroll-area"><Empty title="القاعدة مش موجودة" /></div></>
  const used = s.ledger.filter((t) => t.ruleId === r.id); const chain = s.tokenRules.filter((x) => x.id !== r.id && (x.prev === r.id || r.prev === x.id))
  const lim = Object.entries(r.limits).filter(([, v]) => v !== undefined).map(([k, v]) => `${v} في ${({ day: 'اليوم', week: 'الأسبوع', month: 'الشهر', quarter: 'الربع', year: 'السنة' } as Record<string, string>)[k]}`).join('، ')
  return (
    <>
      <TopBar title={r.name} back sub={`إصدار ${r.version} — ${r.status === 'active' ? 'مفعّلة' : r.status === 'draft' ? 'مسودة' : 'موقوفة'}`} />
      <div className="scroll-area">
        <div className="card stack" style={{ gap: 4 }}>
          <span className="small">القيمة: <b>{r.amount} توكن</b> — {r.method === 'time' ? 'حسب وقت التسجيل' : 'ثابتة'}</span>
          <span className="small">النطاق: {r.families.length || r.classes.length ? [...r.families.map((f) => famName(s, f)), ...r.classes.map((c) => s.classes.find((k) => k.id === c)?.name)].join('، ') : 'كل الكنيسة'}</span>
          <span className="small">الفترة: من {r.from}{r.to ? ' لحد ' + r.to : ' (مفتوحة)'}</span>
          <span className="small">الحدود: {lim || 'حسب حدود البند الأصلية'}</span>
          {r.conditions && <span className="small">الشروط: {r.conditions}</span>}
          <span className="small">اعتماد قبل الإضافة: {r.approval ? 'أيوه' : 'لأ'}</span>
          {chain.map((x) => <button key={x.id} className="chip" onClick={() => nav.go('k-rules', x.id)}>{x.prev === r.id ? 'الإصدار الأحدث' : 'الإصدار السابق'}: {x.version} — {x.amount} توكن</button>)}
          <span className="tiny mute">اتطبقت على {used.length} معاملة ({used.reduce((a, t) => a + t.amount, 0)} توكن)</span>
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          {!(r.to && r.to < today().slice(0, 10)) && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'تعديل القاعدة', body: <RuleForm r={r} /> })}><Pencil size={14} /> تعديل (إصدار جديد)</button>}
          <AsyncButton className="btn sm sec" busy="بننسخ" onRun={() => st.duplicateRule(r.id)} onDone={(x) => { ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) nav.go('k-rules', x.data) }}><Copy size={14} /> نسخة</AsyncButton>
          <AsyncButton className="btn sm sec" busy="بنغيّر" onRun={() => st.setRuleStatus(r.id, r.status === 'active' ? 'inactive' : 'active')} onDone={(x) => ui.toast(x.msg, x.ok ? 'ok' : 'err')}><Power size={14} /> {r.status === 'active' ? 'أوقف' : 'فعّل'}</AsyncButton>
        </div>
        <Section title="المحاكي"><RuleSim r={r} /></Section>
        <Section title="الإصدارات"><div className="card stack" style={{ gap: 4 }}>{[...r.history].reverse().map((h, i) => <span key={i} className="tiny"><History size={11} /> إصدار {h.version} — {h.amount} توكن — {h.what} — {sName(s, h.by)} {h.at.slice(0, 10)}</span>)}</div></Section>
      </div>
    </>
  )
}
function RuleSim({ r }: { r: TokenRule }) {
  const { s } = useStore()
  const sc = R.scopeOf(s, s.userId)
  const ms = s.members.filter((m) => m.active && (sc.all || sc.classes.includes(m.classId)))
  const [mid, setMid] = useState(ms[0]?.id ?? ''); const [at, setAt] = useState(today().slice(0, 10))
  if (!mid) return <span className="tiny mute">مفيش مخدومين في نطاقك</span>
  const x = TR.simulate(s, r, mid, at + 'T19:00')
  return <div className="card stack" style={{ gap: 6 }}>
    <Field label="مخدوم" id="rs-m"><AutoSelect people id="rs-m" value={mid} onChange={setMid} title="اختار المخدوم" options={ms.map((m) => personItem(m, s.classes.find((c) => c.id === m.classId)?.short))} /></Field>
    <Field label="التاريخ" id="rs-d"><input id="rs-d" type="date" className="input" value={at} onChange={(e) => setAt(e.target.value)} /></Field>
    <div className="row between"><span className="small"><FlaskConical size={13} /> هياخد</span><b aria-label="نتيجة المحاكي">{x.amount} توكن</b></div>
    <span className="tiny mute">{!x.scoped ? 'المخدوم برا نطاق القاعدة' : !x.inDate ? 'التاريخ برا فترة القاعدة' : !x.limit.ok ? x.limit.reason : x.capped ? `محدود بالسقف السنوي (فاضل ${x.room})` : `اكتسب السنة دي ${x.yearEarned} من ${s.config.annualCap}`}</span>
  </div>
}
function RuleForm({ r }: { r?: TokenRule }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const sc = R.scopeOf(s, s.userId); const general = sc.general
  const [d, setD] = useState<Partial<TokenRule> & { key: ActivityKey; amount: number; from: string }>(r ? JSON.parse(JSON.stringify(r)) : { key: 'meeting', amount: s.config.values.meeting, from: today().slice(0, 10), families: general ? [] : sc.families.slice(0, 1), classes: [], limits: {}, status: 'active' })
  const [note, setNote] = useState('')
  const lim = (k: keyof TokenRule['limits'], l: string) => <Field label={l} id={'rl-' + k}><input id={'rl-' + k} type="number" min={0} className="input" value={d.limits?.[k] ?? ''} onChange={(e) => setD({ ...d, limits: { ...d.limits, [k]: e.target.value === '' ? undefined : +e.target.value } })} /></Field>
  return <div className="stack">
    <Field label="البند" id="rf-k"><select id="rf-k" className="input" value={d.key} disabled={!!r} onChange={(e) => setD({ ...d, key: e.target.value as ActivityKey })}>{(Object.keys(R.ACTIVITY) as ActivityKey[]).map((k) => <option key={k} value={k}>{R.ACTIVITY[k].label}</option>)}</select></Field>
    <Field label="اسم القاعدة" id="rf-n"><input id="rf-n" className="input" value={d.name ?? ''} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder={R.ACTIVITY[d.key].label} /></Field>
    <Field label="القيمة (توكن)" id="rf-a" hint="0 مسموح كمكافأة صفر"><input id="rf-a" type="number" min={0} className="input" value={d.amount} onChange={(e) => setD({ ...d, amount: +e.target.value })} /></Field>
    <Field label="الأسرة" id="rf-f" hint={general ? 'سيبها فاضية للقاعدة العامة للكنيسة' : 'قاعدة خاصة بأسرتك'}><select id="rf-f" className="input" value={d.families?.[0] ?? ''} onChange={(e) => setD({ ...d, families: e.target.value ? [e.target.value] : [], classes: [] })}>{general && <option value="">كل الكنيسة</option>}{s.org.families.filter((f) => !f.archived && (general || sc.families.includes(f.id))).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>
    <div className="row" style={{ gap: 8 }}><Field label="من" id="rf-from" hint={r ? 'تغيير القيمة بيعمل إصدار جديد من النهارده' : undefined}><input id="rf-from" type="date" className="input" value={d.from} onChange={(e) => setD({ ...d, from: e.target.value })} /></Field><Field label="لحد (اختياري)" id="rf-to"><input id="rf-to" type="date" className="input" value={d.to ?? ''} onChange={(e) => setD({ ...d, to: e.target.value || undefined })} /></Field></div>
    <b className="tiny">حدود التكرار (فاضي = من غير حد إضافي)</b>
    <div className="row" style={{ gap: 6 }}>{lim('day', 'يوم')}{lim('week', 'أسبوع')}{lim('month', 'شهر')}{lim('year', 'سنة')}</div>
    <b className="tiny">سقف التوكن (مختلف عن عدد المرات)</b>
    <div className="row" style={{ gap: 6 }}>{(['week', 'month', 'year'] as const).map((k) => <Field key={k} label={{ week: 'أسبوع', month: 'شهر', year: 'سنة' }[k]} id={'rm-' + k}><input id={'rm-' + k} type="number" min={0} className="input" value={d.maxAmount?.[k] ?? ''} onChange={(e) => setD({ ...d, maxAmount: { ...d.maxAmount, [k]: e.target.value === '' ? undefined : +e.target.value } })} /></Field>)}</div>
    <div className="row between"><span className="small">النشاط موقوف (من غير مكافأة)</span><Switch label="النشاط موقوف" on={!!d.disabled} onChange={(v) => setD({ ...d, disabled: v })} /></div>
    <Field label="الشروط" id="rf-c"><input id="rf-c" className="input" value={d.conditions ?? ''} onChange={(e) => setD({ ...d, conditions: e.target.value })} /></Field>
    <div className="row between"><span className="small">تحتاج اعتماد قبل الإضافة</span><Switch label="تحتاج اعتماد" on={!!d.approval} onChange={(v) => setD({ ...d, approval: v })} /></div>
    {!r && <Seg label="الحالة" value={(d.status ?? 'active') as 'active' | 'draft'} onChange={(v) => setD({ ...d, status: v })} items={[{ id: 'active', label: 'مفعّلة' }, { id: 'draft', label: 'مسودة' }]} />}
    <Field label="سبب / وصف التغيير" id="rf-why"><input id="rf-why" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    <AsyncButton className="btn pri block" busy="بنحفظ" disabled={note.trim().length < 3} onRun={() => st.saveRule(d, note)} onDone={(x) => { ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) ui.closeSheet() }}>{r ? 'احفظ إصدار جديد' : 'احفظ القاعدة'}</AsyncButton>
  </div>
}

export const PaScreens = {
  'k-sessions': () => <SessionsCenter />,
  'k-rules': ({ param }: { param?: string }) => <RulesCenter key={param} param={param} />,
}
void KeyRound

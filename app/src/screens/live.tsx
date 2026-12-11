/* TOKEN Live — host screens (list, 6-step wizard, control centre, family settings) and participant screens (details → waiting room → countdown → question → feedback → result/celebration) */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Radio, Plus, Play, Pause, SkipForward, StepForward, Ban, Flag, Send, Users, Trophy, Star, Sparkles, Heart, Timer, WifiOff, RotateCcw, Copy, Archive, Settings, Check, Clock } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, Chips, Seg, Switch, Field, IconTile } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'
import * as L from '../engine/live'
import * as SC from '../engine/smartcomp'
import * as QT from '../engine/qtypes'
import { useCritical } from '../critical'
import { AnswerInput } from './qtypes'
import * as C from '../engine/comp'
import { hasPerm } from '../store-comp'
import { famCompOf } from '../store-live'
import { sound } from '../sound'
import type { LiveComp, State, Question } from '../types'
import { HostLobby, HostControl, ParticipantLobby, JoinByCode, Projector, RoomCode } from './live2'
import { KeyRound, Monitor } from 'lucide-react'

function useTick(ms = 250) { const [, setN] = useState(0); useEffect(() => { const h = setInterval(() => setN((x) => x + 1), ms); return () => clearInterval(h) }, [ms]) }
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }
const sec = (ms: number) => Math.max(0, Math.ceil(ms / 1000))
const mmss = (ms: number) => { const s = sec(ms); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const scopeLive = (s: State) => { const sc = R.scopeOf(s, s.userId); return s.live.filter((c) => sc.all || [...c.familyIds, ...c.classIds.map((x) => R.familyOfClass(s, x)!)].some((f) => sc.families.includes(f))) }
const audience = (s: State, c: LiveComp) => c.classIds.length ? c.classIds.map((x) => s.classes.find((k) => k.id === x)?.name).join('، ') : c.familyIds.map((f) => R.familyName(s, f)).join('، ')

function Shape({ k }: { k: number }) {
  const sh = L.SHAPES[k % 4]
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="lv-shape">{sh === 'triangle' ? <polygon points="12,3 22,20 2,20" /> : sh === 'diamond' ? <polygon points="12,2 22,12 12,22 2,12" /> : sh === 'circle' ? <circle cx="12" cy="12" r="9.5" /> : <rect x="3.5" y="3.5" width="17" height="17" rx="2" />}</svg>
}

/* ===================== HOST ===================== */
function LiveList() {
  const { s } = useStore(); const nav = useNav(); useTick(1000)
  const now = L.clockNow(s); const all = scopeLive(s)
  const [tab, setTab] = useState<'now' | 'up' | 'review' | 'draft' | 'done'>('now')
  const grp = (c: LiveComp) => { const st = L.shownStatus(c, now); return ['waiting', 'countdown', 'live', 'paused', 'grading'].includes(st) ? 'now' : ['scheduled', 'approved'].includes(st) ? 'up' : st === 'review' ? 'review' : st === 'draft' ? 'draft' : 'done' }
  const list = all.filter((c) => grp(c) === tab)
  const cnt = (k: string) => all.filter((c) => grp(c) === k).length
  return (
    <>
      <TopBar title="المسابقة المباشرة" back sub="TOKEN Live — الكل على نفس السؤال في نفس اللحظة" end={hasPerm(s, 'comp.manage') ? <button className="btn sm pri" aria-label="مسابقة مباشرة جديدة" onClick={() => nav.go('c-live-edit', 'new')}><Plus size={15} /> جديدة</button> : undefined} />
      <div className="scroll-area">
        <div className="chips" style={{ flexWrap: 'wrap' }}><button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('c-fam')}><Settings size={14} /> إعدادات المسابقات للأسر</button><button className="chip row" style={{ gap: 4 }} onClick={() => nav.go('c-bank')}>بنك الأسئلة المشترك</button></div>
        <Chips label="الحالة" value={tab} onChange={setTab} items={[{ id: 'now', label: 'دلوقتي', count: cnt('now') }, { id: 'up', label: 'الجاية', count: cnt('up') }, { id: 'review', label: 'مراجعة', count: cnt('review') }, { id: 'draft', label: 'مسودات', count: cnt('draft') }, { id: 'done', label: 'خلصت' }]} />
        {list.length === 0 ? <Empty icon={<Radio size={26} />} title="مفيش مسابقات هنا" text="اعمل مسابقة مباشرة من بنك الأسئلة، وحدد الميعاد ووقت كل سؤال." /> : <div className="list" style={{ marginTop: 10 }}>{list.map((c) => { const st = L.shownStatus(c, now)
          return <Row key={c.id} icon={<IconTile tone={st === 'live' ? 'ok' : 'gold'}><Radio size={17} /></IconTile>} title={c.title} sub={`${R.fmtDate(c.startAt.slice(0, 10))} ${c.startAt.slice(11, 16)} — ${c.questions.length} سؤال × ${c.timeSec}ث — ${audience(s, c)}`} end={<Badge tone={L.STATUS_TONE[st]}>{L.STATUS_AR[st]}</Badge>} onClick={() => nav.go(['draft', 'review'].includes(c.status) ? 'c-live-edit' : 'c-live-host', c.id)} /> })}</div>}
      </div>
    </>
  )
}

const STEPS = ['البيانات', 'الميعاد', 'الأسئلة', 'التوقيت', 'التقدم والجوايز', 'المراجعة والنشر']
function LiveWizard({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId)
  const fams = s.org.families.filter((f) => !f.archived && (sc.all || sc.families.includes(f.id)))
  const old = param && param !== 'new' ? s.live.find((x) => x.id === param) : undefined
  const fd = famCompOf(s, fams[0]?.id ?? '')
  const startDefault = (() => { const d = new Date(L.clockNow(s) + 60 * 60000); return R.localISO(d).slice(0, 14) + '00' })()
  const [c, setC] = useState<LiveComp>(() => old ? structuredClone(old) : { ...L.newLive(s.userId, startDefault, fams.length === 1 ? [fams[0].id] : []), timeSec: fd.liveTime, reward: { first: fd.liveReward, second: Math.round(fd.liveReward * 0.66), third: Math.round(fd.liveReward * 0.33), participation: fd.liveParticipation }, celebrate: fd.celebrate })
  const [c0] = useState(() => JSON.stringify(c))
  useCritical('live-draft-' + (param ?? 'new'), JSON.stringify(c) !== c0 ? 'عندك مسودة مسابقة مش محفوظة' : null)
  const [step, setStep] = useState(0); const [q, setQ] = useState(''); const [custom, setCustom] = useState(!L.TIME_CHOICES.includes(c.timeSec))
  if (param && param !== 'new' && !old) return <><TopBar title="مسابقة مباشرة" back /><div className="scroll-area"><Empty title="المسابقة مش موجودة" /></div></>
  const bank = s.questions.filter((x) => x.bank && !x.archived && (!q || x.text.includes(q) || x.category?.includes(q)))
  const has = (id: string) => c.questions.some((x) => x.id === id)
  const toggleQ = (x: Question) => setC({ ...c, questions: has(x.id) ? c.questions.filter((y) => y.id !== x.id) : [...c.questions, structuredClone(x)] })
  const issues = L.liveIssues(s, c, L.clockNow(s))
  const canPublish = hasPerm(s, 'comp.publish')
  const done = (r: { ok: boolean; msg: string; data?: string }) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go('c-live-host', r.data) }
  const total = c.questions.reduce((a, _x, i) => a + L.qTime(c, i) + (c.revealSec + c.transitionSec) * 1000, c.countdownSec * 1000)
  return (
    <>
      <TopBar title={old ? 'تعديل مسابقة مباشرة' : 'مسابقة مباشرة جديدة'} back sub={`الخطوة ${step + 1} من 6 — ${STEPS[step]}`} />
      <div className="scroll-area">
        <div className="lv-steps" role="list" aria-label="خطوات المعالج">{STEPS.map((t, i) => <button key={t} role="listitem" className={'lv-step' + (i === step ? ' on' : i < step ? ' done' : '')} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}><span>{i + 1}</span>{t}</button>)}</div>
        {step === 0 && <div className="stack">
          <Field label="اسم المسابقة" id="lw-t"><input id="lw-t" className="input" value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} placeholder="مثلًا: تحدي سفر الأعمال" /></Field>
          <Field label="وصف قصير" id="lw-d"><input id="lw-d" className="input" value={c.desc ?? ''} onChange={(e) => setC({ ...c, desc: e.target.value })} /></Field>
          <span className="tiny">صورة الغلاف</span>
          <Seg label="صورة الغلاف" value={c.cover?.startsWith('gen:church') ? 'church' : c.cover ? 'family' : 'none'} onChange={(v) => setC({ ...c, cover: v === 'none' ? undefined : v === 'church' ? 'gen:church-cover:lv' : 'gen:family-cover:' + (c.familyIds[0] ?? 'lv') })} items={[{ id: 'none', label: 'من غير غلاف' }, { id: 'family', label: 'غلاف الأسرة' }, { id: 'church', label: 'غلاف الكنيسة' }]} />
          <b className="tiny">الأسر المشاركة</b>
          {fams.map((f) => <label key={f.id} className="row small" style={{ gap: 8 }}><input type="checkbox" aria-label={f.name} checked={c.familyIds.includes(f.id)} onChange={() => setC({ ...c, classIds: [], familyIds: c.familyIds.includes(f.id) ? c.familyIds.filter((x) => x !== f.id) : [...c.familyIds, f.id] })} /> {f.name}{famCompOf(s, f.id).live ? '' : ' — المباشرة مقفولة في إعدادات الأسرة'}</label>)}
        </div>}
        {step === 1 && <div className="stack">
          <Field label="ميعاد البداية" id="lw-s"><input id="lw-s" type="datetime-local" className="input" value={c.startAt} onChange={(e) => setC({ ...c, startAt: e.target.value })} /></Field>
          <Seg label="غرفة الانتظار بتفتح قبلها" value={String(c.waitMin) as '5' | '10' | '15' | '30'} onChange={(v) => setC({ ...c, waitMin: +v })} items={[{ id: '5', label: '5 د' }, { id: '10', label: '10 د' }, { id: '15', label: '15 د' }, { id: '30', label: '30 د' }]} />
          <div className="row between"><span className="small">السماح بالانضمام بعد البداية</span><Switch label="الانضمام المتأخر" on={c.lateJoin} onChange={(v) => setC({ ...c, lateJoin: v })} /></div>
          <p className="tiny mute">اللي بينضم متأخر بيبدأ من السؤال الحالي، والأسئلة اللي فاتته بتتحسب من غير إجابة.</p>
          <b className="tiny">طريقة التشغيل</b>
          <Seg label="طريقة التشغيل" value={c.runMode ?? 'online'} onChange={(v) => setC({ ...c, runMode: v })} items={[{ id: 'online', label: 'جماعي بالنت' }, { id: 'lan', label: 'جماعي بشبكة محلية' }, { id: 'offline', label: 'فردي من غير نت' }]} />
          <p className="tiny mute">{(c.runMode ?? 'online') === 'offline' ? 'كل مخدوم بيحمّل المسابقة على موبايله قبل الكنيسة ويحلها لوحده من غير نت، والنتيجة بتتبعت مع المزامنة. مفيش ترتيب لحظي بين الأجهزة.' : (c.runMode ?? 'online') === 'lan' ? 'محتاجة راوتر أو شبكة محلية مشتركة جوه الكنيسة (من غير إنترنت) وجهاز المضيف يشتغل كسيرفر الغرفة — للتصميم بس، مش متنفذة في النموذج.' : 'محتاجة نت على كل الموبايلات. من غير أي وسيلة اتصال مشتركة مفيش مزامنة لحظية بين الأجهزة.'}</p>
          <b className="tiny">الغرفة</b>
          <Field label="أقصى عدد مشاركين (فاضي = من غير حد)" id="lw-cap"><input id="lw-cap" className="input num" inputMode="numeric" value={c.room?.capacity ?? ''} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, '')) || undefined; setC({ ...c, room: { ...(c.room ?? { code: '' }), capacity: n && n <= 500 ? n : c.room?.capacity } }) }} /></Field>
          <span className="tiny">المشاركين بيشوفوا مين في الغرفة</span>
          <Seg label="المشاركين بيشوفوا" value={c.room?.showNames ?? 'first'} onChange={(v) => setC({ ...c, room: { ...(c.room ?? { code: '' }), showNames: v } })} items={[{ id: 'first', label: 'الاسم الأول' }, { id: 'count', label: 'العدد بس' }]} />
          <p className="tiny mute">كود الغرفة (6 أرقام) والـQR ورابط الانضمام بيتعملوا أول ما غرفة الانتظار تتفتح. الكود بيوصّل للغرفة بس — الدخول بعد التحقق من الحساب والفصل والخدمة.</p>
        </div>}
        {step === 2 && <div className="stack">
          <Warn tone="info">الأسئلة من بنك الأسئلة المشترك مع المسابقة اليومية — كل سؤال لازم يكون له إجابة نموذجية. تقدر ترفع ملف أسئلة من «رفع ملف أسئلة».</Warn>
          <div className="row" style={{ gap: 6 }}><button className="chip" onClick={() => nav.go('c-import')}>رفع ملف أسئلة</button><span className="tiny mute">اتختار {c.questions.length}</span></div>
          <Field label="بحث في البنك" id="lw-q"><input id="lw-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          <div className="list">{bank.slice(0, 40).map((x) => { const iss = C.questionIssues(x)
            return <label key={x.id} className="li row" style={{ gap: 8, alignItems: 'flex-start' }}><input type="checkbox" aria-label={'سؤال: ' + x.text} checked={has(x.id)} onChange={() => toggleQ(x)} /><span className="stack grow" style={{ gap: 2 }}><span className="small">{x.text}</span><span className="tiny mute">{x.options.length} اختيارات{iss.length ? ' — ' + iss[0] : ''}</span></span></label> })}</div>
          <SmartBuilder onAdd={(qs) => setC({ ...c, questions: [...c.questions, ...qs.filter((x) => !c.questions.some((y) => y.id === x.id))] })} />
          <QualityCard questions={c.questions} timeSec={c.timeSec} />
          {c.questions.length > 0 && <Section title="ترتيب الأسئلة"><div className="stack" style={{ gap: 4 }}>{c.questions.map((x, i) => <div key={x.id} className="row between small"><span>{i + 1}. {x.text.slice(0, 50)}</span>{C.questionIssues(x).length ? <Badge tone="err">ناقص</Badge> : <Badge tone="ok">جاهز</Badge>}</div>)}</div></Section>}
        </div>}
        {step === 3 && <div className="stack">
          <b className="tiny">وقت كل سؤال</b>
          <div className="chips" style={{ flexWrap: 'wrap' }}>{L.TIME_CHOICES.map((t) => <button key={t} className="chip" aria-pressed={!custom && c.timeSec === t} onClick={() => { setCustom(false); setC({ ...c, timeSec: t }) }}>{t} ثانية</button>)}<button className="chip" aria-pressed={custom} onClick={() => setCustom(true)}>مخصص</button></div>
          {custom && <Field label="ثواني" id="lw-ct"><input id="lw-ct" type="number" min={5} max={300} className="input" value={c.timeSec} onChange={(e) => setC({ ...c, timeSec: +e.target.value })} /></Field>}
          <div className="row" style={{ gap: 8 }}>
            <Field label="العد التنازلي" id="lw-cd"><input id="lw-cd" type="number" min={3} max={10} className="input" value={c.countdownSec} onChange={(e) => setC({ ...c, countdownSec: +e.target.value })} /></Field>
            <Field label="عرض الإجابة" id="lw-rv"><input id="lw-rv" type="number" min={2} max={15} className="input" value={c.revealSec} onChange={(e) => setC({ ...c, revealSec: +e.target.value })} /></Field>
            <Field label="الانتقال" id="lw-tr"><input id="lw-tr" type="number" min={1} max={10} className="input" value={c.transitionSec} onChange={(e) => setC({ ...c, transitionSec: +e.target.value })} /></Field>
          </div>
          <p className="tiny mute">المدة الكلية تقريبًا {mmss(total)}. الإجابة الصح ما بتظهرش وأي سؤال لسه بيستقبل إجابات.</p>
        </div>}
        {step === 4 && <div className="stack">
          <Seg label="التقدم بين الأسئلة" value={c.mode} onChange={(v) => setC({ ...c, mode: v })} items={[{ id: 'auto', label: 'تلقائي' }, { id: 'host', label: 'بإيد المضيف' }]} />
          <p className="tiny mute">{c.mode === 'auto' ? 'المسابقة بتبدأ لوحدها في ميعادها وبتكمّل سؤال ورا سؤال.' : 'المضيف بيبدأ المسابقة وبيفتح كل سؤال بعد عرض الإجابة.'}</p>
          <b className="tiny">الجوايز بالتوكن (بتتحسب من قاعدة «جايزة المسابقة المباشرة» والسقف)</b>
          <div className="row" style={{ gap: 6 }}>
            {(['first', 'second', 'third', 'participation'] as const).map((k) => <Field key={k} label={{ first: 'الأول', second: 'التاني', third: 'التالت', participation: 'المشاركة' }[k]} id={'lw-r' + k}><input id={'lw-r' + k} type="number" min={0} className="input" value={c.reward[k]} onChange={(e) => setC({ ...c, reward: { ...c.reward, [k]: +e.target.value } })} /></Field>)}
          </div>
          <Warn tone="info">الفايز: أكتر إجابات صح، ولو اتعادلوا الأقل في مجموع وقت الإجابات الصح، ولو اتعادلوا تاني المركز بيبقى مشترك. النقط للعرض بس ومش توكن.</Warn>
          <label className="field"><span className="label">طريقة الترتيب (بتتثبت لما المسابقة تبدأ)</span><select id="lv-sc" className="input" value={c.scoring ?? 'accuracy_speed'} onChange={(e) => setC({ ...c, scoring: e.target.value as LiveComp['scoring'] })}>{(Object.keys(L.SCORING_AR) as (keyof typeof L.SCORING_AR)[]).map((k) => <option key={k} value={k}>{L.SCORING_AR[k]}</option>)}</select></label>
          <div className="row between"><span className="small">احتفال الفايز (كونفيتي وصوت)</span><Switch label="احتفال الفايز" on={c.celebrate} onChange={(v) => setC({ ...c, celebrate: v })} /></div>
          <div className="row between"><span className="small">أصوات المسابقة (الدخول والعد والإجابة)</span><Switch label="أصوات المسابقة" on={c.sound !== false} onChange={(v) => setC({ ...c, sound: v })} /></div>
          <p className="tiny mute">كل مشارك يقدر يقفل الصوت عنده أو يوطيه من «الأصوات». نتيجة كل واحد ليه هو بس، وأسماء الفايزين بتظهر بعد «إعلان الفايزين» وبموافقتهم.</p>
        </div>}
        {step === 5 && <div className="stack">
          <div className="card stack" style={{ gap: 4 }}>
            <b>{c.title || 'من غير اسم'}</b><span className="tiny">{audience(s, c) || '—'}</span>
            <span className="tiny">{c.startAt.replace('T', ' ')} — {c.questions.length} سؤال × {c.timeSec} ثانية — {c.mode === 'auto' ? 'تلقائي' : 'بإيد المضيف'}</span>
            <span className="tiny">الجوايز: {c.reward.first} / {c.reward.second} / {c.reward.third} — مشاركة {c.reward.participation}</span>
          </div>
          <QualityCard questions={c.questions} timeSec={c.timeSec} />
          {issues.length ? <Warn tone="err"><b>مينفعش تتنشر لسه:</b>{issues.map((x) => <div key={x}>• {x}</div>)}</Warn> : <Warn tone="ok">كله جاهز للنشر.</Warn>}
          <AsyncButton className="btn sec block" busy="بنحفظ" onRun={() => st.saveLive(c, 'draft')} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) setC({ ...c, id: r.data }) }}>احفظ مسودة</AsyncButton>
          <AsyncButton className="btn pri block" disabled={issues.length > 0} busy="بنجدول" onRun={() => st.saveLive(c, canPublish ? 'schedule' : 'review')} onDone={done}><Send size={15} /> {canPublish ? 'انشر وجدول' : 'ابعت للمراجعة'}</AsyncButton>
          {old?.status === 'review' && hasPerm(s, 'comp.approve') && <AsyncButton className="btn sec block" busy="بنعتمد" onRun={() => st.approveLive(old.id)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go('c-live-host', old.id) }}><Check size={15} /> اعتمد زي ما هي</AsyncButton>}
        </div>}
        <div className="row between" style={{ marginTop: 14 }}>
          <button className="btn sec" disabled={step === 0} onClick={() => setStep(step - 1)}>السابق</button>
          {step < 5 && <button className="btn pri" onClick={() => setStep(step + 1)}>التالي</button>}
        </div>
      </div>
    </>
  )
}

function LiveHost({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); useTick(300)
  const c = s.live.find((x) => x.id === param)
  useEffect(() => { sound.setRoom(c?.sound !== false); return () => sound.setRoom(true) }, [c?.sound])
  const ticked = useRef('')
  const now = L.clockNow(s); const p = c ? L.project(c, now) : null
  useEffect(() => { if (c && p && p.phase === 'done' && ['live'].includes(c.status) && ticked.current !== c.id) { ticked.current = c.id; st.liveTick() } })
  useCritical('live-host-' + (param ?? ''), c && c.run && ['live', 'paused'].includes(c.status) && p?.phase !== 'done' ? 'بتدير مسابقة مباشرة' : null)
  if (!c || !p) return <><TopBar title="المسابقة المباشرة" back /><div className="scroll-area"><Empty title="المسابقة مش موجودة" /></div></>
  const shown = L.shownStatus(c, now)
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const q = p.idx >= 0 ? c.questions[p.idx] : undefined
  const reason = (title: string, run: (r: string) => { ok: boolean; msg: string }) => ui.sheet({ title, body: <ReasonForm onRun={run} /> })
  const t = (r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')
  const pre = ['scheduled', 'approved', 'waiting'].includes(c.status) && !c.run
  return (
    <>
      <TopBar title="إدارة المسابقة المباشرة" back sub={c.title} end={<Badge tone={L.STATUS_TONE[shown]}>{L.STATUS_AR[shown]}</Badge>} />
      <div className="scroll-area">
        {pre && <HostLobby c={c} />}
        <div className="card lv-host">
          {pre && <span className="tiny mute">البداية {c.startAt.replace('T', ' ')}{p.phase === 'before' ? ` — الغرفة بتفتح بعد ${mmss(p.left - c.waitMin * 60000)}` : ''}{c.room?.code ? ` — كود الغرفة ${c.room.code}` : ''}</span>}
          {c.run && !['finished', 'published', 'cancelled'].includes(c.status) && <>
            <div className="row between"><b>{p.phase === 'countdown' ? 'العد التنازلي' : p.phase === 'done' ? 'بنصحح' : `سؤال ${p.idx + 1} من ${c.questions.length}`}</b><span className="lv-clock" aria-label="الوقت الباقي"><Timer size={14} /> {c.status === 'paused' ? 'متوقف' : p.phase === 'host' ? 'مستني المضيف' : sec(p.left) + ' ث'}</span></div>
            {q && <><p className="small" style={{ margin: '6px 0' }}>{q.text}</p><span className="tiny">الإجابة الصح (للمضيف بس): {q.options.filter((o) => q.correct.includes(o.id)).map((o) => o.text).join('، ')}</span>
              <span className="tiny mute">{p.phase === 'question' ? `جاوب ${L.answeredNow(s, c, p.idx, p.qElapsed)} من ${joins.length}` : p.phase === 'transition' && p.skipped ? 'السؤال ده اتلغى' : 'الإجابات اتقفلت'}</span></>}
            {p.idx >= 0 && <HostControl c={c} p={p} />}
          </>}
          {['finished', 'published'].includes(c.status) && <span className="small">{c.status === 'finished' ? 'المسابقة خلصت — راجع النتايج وبعدين انشرها.' : `النتايج اتنشرت${c.publishedAt ? ' ' + c.publishedAt.replace('T', ' ').slice(0, 16) : ''}`}</span>}
          {c.status === 'cancelled' && <span className="small">المسابقة اتلغت.</span>}
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          {['scheduled', 'approved'].includes(c.status) && <AsyncButton className="btn sm sec" busy="بنفتح" onRun={() => st.openWaiting(c.id)} onDone={t}><Users size={14} /> افتح غرفة الانتظار</AsyncButton>}
          {pre && <AsyncButton className="btn sm sec" busy="بنضيف" onRun={() => st.addSims(c.id, 4)} onDone={t}><Plus size={14} /> ضيف 4 مشاركين تجريبيين</AsyncButton>}
          {pre && hasPerm(s, 'comp.start') && <AsyncButton className="btn sm pri" busy="بنبدأ" onRun={() => st.startLive(c.id)} onDone={t}><Play size={14} /> ابدأ دلوقتي</AsyncButton>}
          {c.status === 'live' && p.phase !== 'done' && hasPerm(s, 'comp.pause') && <AsyncButton className="btn sm sec" busy="بنوقف" onRun={() => st.pauseLive(c.id)} onDone={t}><Pause size={14} /> إيقاف مؤقت</AsyncButton>}
          {c.status === 'paused' && hasPerm(s, 'comp.resume') && <AsyncButton className="btn sm pri" busy="بنكمّل" onRun={() => st.resumeLive(c.id)} onDone={t}><Play size={14} /> كمّل</AsyncButton>}
          {c.status === 'live' && p.phase === 'question' && hasPerm(s, 'comp.skip') && <button className="btn sm sec" onClick={() => reason('تخطي السؤال', (r) => st.skipLive(c.id, r))}><SkipForward size={14} /> تخطي السؤال</button>}
          {c.status === 'live' && p.phase === 'host' && <AsyncButton className="btn sm pri" busy="بنفتح" onRun={() => st.nextLive(c.id)} onDone={t}><StepForward size={14} /> السؤال التالي</AsyncButton>}
          {['live', 'paused'].includes(c.status) && <button className="btn sm sec" onClick={() => p.phase === 'done' ? t(st.finishLive(c.id)) : reason('إنهاء بدري', (r) => st.finishLive(c.id, r))}><Flag size={14} /> إنهاء</button>}
          {c.status === 'finished' && hasPerm(s, 'comp.results.publish') && <AsyncButton className="btn sm pri" busy="بننشر" onRun={() => st.publishLive(c.id)} onDone={t}><Send size={14} /> انشر النتايج</AsyncButton>}
          {!['finished', 'published', 'cancelled', 'archived'].includes(c.status) && hasPerm(s, 'comp.cancel') && <button className="btn sm danger" onClick={() => reason('إلغاء المسابقة', (r) => st.cancelLive(c.id, r))}><Ban size={14} /> إلغاء</button>}
          {['published', 'cancelled', 'finished'].includes(c.status) && hasPerm(s, 'comp.manage') && <AsyncButton className="btn sm sec" busy="بنأرشف" onRun={() => st.archiveLive(c.id)} onDone={t}><Archive size={14} /> أرشفة</AsyncButton>}
          {hasPerm(s, 'comp.manage') && <AsyncButton className="btn sm sec" busy="بننسخ" onRun={() => st.duplicateLive(c.id)} onDone={(r) => { t(r); if (r.ok) nav.go('c-live-edit', r.data) }}><Copy size={14} /> نسخة</AsyncButton>}
        </div>
        {c.results && !hasPerm(s, 'comp.results') && hasPerm(s, 'comp.results.aggregate') && <Section title="النتايج مجمّعة (من غير أسماء)"><div className="card stack" style={{ gap: 4 }} aria-label="نتايج مجمعة">{(() => { const real = c.results!.filter((r) => !r.sim); const avg = real.length ? (real.reduce((a, r) => a + r.correct, 0) / real.length).toFixed(1) : '0'; return <><span className="small">مشاركين حقيقيين: {real.length}</span><span className="small">متوسط الإجابات الصح: {avg} من {c.questions.length}</span><span className="small">عدد الفايزين: {real.filter((r) => r.winner).length}</span></> })()}</div></Section>}
        {c.results && hasPerm(s, 'comp.results') && <Section title="النتايج (للمسابقة دي بس — مفيش ترتيب دائم)"><div className="card" style={{ padding: '4px 10px' }}>
          <div className="lv-res h"><span>#</span><span>الاسم</span><span>صح</span><span>الوقت</span><span>نقط</span><span>توكن</span></div>
          {!c.results.some((r) => !r.sim && r.rank === 1 && r.correct > 0) && <Warn tone="info">مفيش فايز: محدش من المشاركين الحقيقيين جاوب إجابة صح.</Warn>}
          {c.results.map((r) => <div key={r.memberId} className="lv-res"><span>{r.sim ? 'ت' + r.rank : r.rank}</span><span>{r.name}{r.sim && <Badge tone="mute">تجريبي</Badge>}</span><span>{r.correct}/{c.questions.length - (c.invalid?.length ?? 0) - Object.keys(c.run?.skips ?? {}).length}</span><span>{(r.totalMs / 1000).toFixed(1)}ث</span><span>{r.points}</span><span>{r.sim ? '—' : r.reward}</span></div>)}
        </div>
          {c.status === 'published' && !c.winnersPublic && hasPerm(s, 'comp.winners.publish') && <AsyncButton className="btn sm pri" busy="بنعلن" onRun={() => st.publishWinners(c.id)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>اعلن الفايزين (بموافقتهم)</AsyncButton>}
          {c.winnersPublic && <Badge tone="ok">الفايزين اتعلنوا</Badge>}
          {hasPerm(s, 'comp.regrade') && <button className="btn sm sec" style={{ marginTop: 8 }} onClick={() => ui.sheet({ title: 'إعادة التصحيح', body: <LiveRegrade id={c.id} /> })}><RotateCcw size={14} /> إعادة تصحيح سؤال</button>}
        </Section>}
        <TeamsPanel c={c} />
        {c.results && <QuestionAnalytics c={c} />}
        <div className="btn-group" style={{ marginTop: 10 }}>{!pre && <button className="btn sm sec" onClick={() => nav.go('c-live-screen', c.id)}><Monitor size={16} /> شاشة العرض</button>}<button className="btn sm sec" onClick={() => nav.go('c-live-split', c.id)}>عرض مقسوم: المضيف ومشاركين (محاكاة)</button></div>
        {pre ? null : !(hasPerm(s, 'comp.results') || hasPerm(s, 'comp.host') || hasPerm(s, 'comp.manage')) ? <Section title={`المشاركين (${joins.length})`}><span className="tiny mute">الأسماء مخفية — صلاحيتك على النتايج المجمّعة بس.</span></Section> :         <Section title={`المشاركين (${joins.length})`}><div className="card stack" style={{ gap: 4 }}>{joins.length ? joins.map((j) => <span key={j.memberId} className="small row" style={{ gap: 6 }}>{j.sim ? j.name : s.members.find((m) => m.id === j.memberId)?.name}{j.sim && <Badge tone="mute">تجريبي</Badge>}</span>) : <span className="tiny mute">لسه محدش دخل</span>}</div></Section>}
        <Section title="السجل"><div className="card stack" style={{ gap: 3 }}>{c.log.slice(0, 12).map((l, i) => <span key={i} className="tiny">{l.at.replace('T', ' ').slice(0, 16)} — {l.what}</span>)}</div></Section>
        <p className="tiny mute">العرض ده محاكاة على نفس الجهاز بساعة مشتركة. في التطبيق الحقيقي السيرفر هو اللي بيملك الوقت وحالة المسابقة، وكل الأجهزة بتتزامن معاه.</p>
      </div>
    </>
  )
}
function ReasonForm({ onRun }: { onRun: (r: string) => { ok: boolean; msg: string } }) {
  const ui = useUI(); const [r, setR] = useState('')
  return <div className="stack"><Field label="السبب" id="lv-why"><input id="lv-why" className="input" value={r} onChange={(e) => setR(e.target.value)} /></Field>
    <button className="btn pri block" disabled={r.trim().length < 3} onClick={() => { const x = onRun(r); ui.toast(x.msg, x.ok ? 'ok' : 'err'); if (x.ok) ui.closeSheet() }}>تأكيد</button></div>
}
function LiveRegrade({ id }: { id: string }) {
  const st = useStore(); const ui = useUI(); const c = st.s.live.find((x) => x.id === id)!
  const [qid, setQid] = useState(c.questions[0]?.id ?? ''); const q = c.questions.find((x) => x.id === qid)!
  const [mode, setMode] = useState<'invalid' | 'answer'>('invalid'); const [cor, setCor] = useState<string[]>(q?.correct ?? []); const [why, setWhy] = useState('')
  return <div className="stack">
    <Field label="السؤال" id="lr-q"><select id="lr-q" className="input" value={qid} onChange={(e) => { setQid(e.target.value); setCor(c.questions.find((x) => x.id === e.target.value)!.correct) }}>{c.questions.map((x, i) => <option key={x.id} value={x.id}>{i + 1}. {x.text.slice(0, 40)}{c.invalid?.includes(x.id) ? ' (ملغي)' : ''}</option>)}</select></Field>
    <Seg label="التصحيح" value={mode} onChange={setMode} items={[{ id: 'invalid', label: c.invalid?.includes(qid) ? 'رجّع السؤال' : 'إلغاء السؤال' }, { id: 'answer', label: 'تغيير الإجابة الصح' }]} />
    {mode === 'answer' && q.options.map((o) => <label key={o.id} className="row small" style={{ gap: 8 }}><input type="checkbox" checked={cor.includes(o.id)} onChange={() => setCor(cor.includes(o.id) ? cor.filter((x) => x !== o.id) : q.type === 'multi' ? [...cor, o.id] : [o.id])} /> {o.text}</label>)}
    <Field label="السبب" id="lr-w"><input id="lr-w" className="input" value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
    {c.status === 'published' && <Warn>النتايج منشورة: أي جايزة هتتغير هيتعمل لها عكس للحركة الأصلية وحركة جديدة، والمخدوم هيتبلّغ.</Warn>}
    <AsyncButton className="btn pri block" disabled={why.trim().length < 3 || (mode === 'answer' && !cor.length)} busy="بنصحح" onRun={() => st.regradeLive(id, qid, mode === 'invalid' ? { invalid: !c.invalid?.includes(qid) } : { correct: cor }, why)} onDone={(r) => { ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>صحّح وأعد الحساب</AsyncButton>
  </div>
}
function FamCompSettings({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const sc = R.scopeOf(s, s.userId); const fams = s.org.families.filter((f) => !f.archived && (sc.all || sc.families.includes(f.id)))
  const fid = param ?? (fams.length === 1 ? fams[0].id : '')
  const canEdit = s.role === 'admin' && (sc.general || sc.families.includes(fid))
  const [d, setD] = useState(() => famCompOf(s, fid))
  if (!fid) return <><TopBar title="إعدادات المسابقات للأسر" back /><div className="scroll-area"><div className="list">{fams.map((f) => { const x = famCompOf(s, f.id); return <Row key={f.id} title={f.name} sub={`اليومية ${x.daily ? 'شغالة' : 'مقفولة'} — المباشرة ${x.live ? 'شغالة' : 'مقفولة'}`} onClick={() => nav.go('c-fam', f.id)} /> })}</div></div></>
  return (
    <>
      <TopBar title="إعدادات المسابقات" back sub={R.familyName(s, fid)} />
      <div className="scroll-area">
        {!canEdit && <Warn tone="info">الإعدادات دي بيغيرها أمين الأسرة أو أمين عام الخدمة.</Warn>}
        <Section title="المسابقة اليومية"><div className="card stack">
          <div className="row between"><span className="small">شغالة للأسرة</span><Switch label="المسابقة اليومية للأسرة" on={d.daily} onChange={(v) => setD({ ...d, daily: v })} /></div>
          <div className="row" style={{ gap: 8 }}><Field label="بتفتح" id="fc-o"><input id="fc-o" type="time" className="input" value={d.dailyOpen ?? C.cfgOf(s).open} onChange={(e) => setD({ ...d, dailyOpen: e.target.value })} /></Field><Field label="بتقفل" id="fc-c"><input id="fc-c" type="time" className="input" value={d.dailyClose ?? C.cfgOf(s).close} onChange={(e) => setD({ ...d, dailyClose: e.target.value })} /></Field></div>
          <span className="tiny mute">الميعاد ده بيتطبق على المسابقات اليومية الجديدة اللي بتتعمل للأسرة دي بس.</span>
        </div></Section>
        <Section title="المسابقة المباشرة"><div className="card stack">
          <div className="row between"><span className="small">شغالة للأسرة</span><Switch label="المسابقة المباشرة للأسرة" on={d.live} onChange={(v) => setD({ ...d, live: v })} /></div>
          <Field label="وقت السؤال الافتراضي (ثانية)" id="fc-t"><input id="fc-t" type="number" min={5} max={300} className="input" value={d.liveTime} onChange={(e) => setD({ ...d, liveTime: +e.target.value })} /></Field>
          <div className="row" style={{ gap: 8 }}><Field label="جايزة الفايز" id="fc-r"><input id="fc-r" type="number" min={0} className="input" value={d.liveReward} onChange={(e) => setD({ ...d, liveReward: +e.target.value })} /></Field><Field label="جايزة المشاركة" id="fc-p"><input id="fc-p" type="number" min={0} className="input" value={d.liveParticipation} onChange={(e) => setD({ ...d, liveParticipation: +e.target.value })} /></Field></div>
          <div className="row between"><span className="small">احتفال الفايز</span><Switch label="احتفال الفايز للأسرة" on={d.celebrate} onChange={(v) => setD({ ...d, celebrate: v })} /></div>
          <div className="row between"><span className="small">السماح بمشاركين تجريبيين للعرض</span><Switch label="مشاركين تجريبيين" on={d.sims} onChange={(v) => setD({ ...d, sims: v })} /></div>
        </div></Section>
        {canEdit && <AsyncButton className="btn pri block" busy="بنحفظ" onRun={() => st.saveFamComp(fid, d)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>احفظ إعدادات الأسرة</AsyncButton>}
      </div>
    </>
  )
}

/* ===================== PARTICIPANT ===================== */
export function LiveCard() {
  const { s } = useStore(); const nav = useNav(); useTick(5000)
  const now = L.clockNow(s); const me = s.members.find((m) => m.id === s.userId)
  const mine = s.live.filter((c) => L.liveEligible(s, c, me) && ['waiting', 'countdown', 'live', 'paused', 'scheduled'].includes(L.shownStatus(c, now)) && L.epochOf(c.startAt) - now < 24 * 3600000)
  if (!mine.length) return null
  const c = mine[0]; const stt = L.shownStatus(c, now)
  return <button className="card lv-card row" style={{ gap: 10, width: '100%', textAlign: 'start' }} onClick={() => nav.go('m-live', c.id)} aria-label={'المسابقة المباشرة: ' + c.title}>
    <IconTile tone="gold"><Radio size={18} /></IconTile>
    <span className="stack grow" style={{ gap: 2 }}><b className="small">{c.title}</b><span className="tiny">{stt === 'scheduled' ? `النهارده ${c.startAt.slice(11, 16)} — غرفة الانتظار بتفتح قبلها بـ ${c.waitMin} د` : L.STATUS_AR[stt]}</span></span>
    <Badge tone={L.STATUS_TONE[stt]}>{stt === 'waiting' ? 'ادخل' : stt === 'live' || stt === 'countdown' ? 'شغالة' : 'قريب'}</Badge>
  </button>
}
function MemberLive({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav(); useTick(2000)
  if (param) return <LivePlay id={param} />
  const now = L.clockNow(s); const me = s.members.find((m) => m.id === s.userId)
  const mine = s.live.filter((c) => L.liveEligible(s, c, me) && !['draft', 'review', 'archived'].includes(c.status))
  const up = mine.filter((c) => !['finished', 'published', 'cancelled'].includes(c.status))
  const past = mine.filter((c) => ['finished', 'published'].includes(c.status) && s.liveJoins.some((j) => j.compId === c.id && j.memberId === s.userId))
  return (
    <>
      <TopBar title="المسابقات المباشرة" back />
      <div className="scroll-area">
        <button className="btn pri block" style={{ marginTop: 6 }} onClick={() => nav.go('m-live-join')}><KeyRound size={18} /> ادخل بكود الغرفة</button>
        <Section title="الجاية ودلوقتي">{up.length ? <div className="list">{up.map((c) => { const stt = L.shownStatus(c, now); return <Row key={c.id} icon={<IconTile tone="gold"><Radio size={17} /></IconTile>} title={c.title} sub={`${R.fmtDate(c.startAt.slice(0, 10))} ${c.startAt.slice(11, 16)} — ${c.questions.length} سؤال`} end={<Badge tone={L.STATUS_TONE[stt]}>{L.STATUS_AR[stt]}</Badge>} onClick={() => nav.go('m-live', c.id)} /> })}</div> : <Empty icon={<Radio size={24} />} title="مفيش مسابقات مباشرة جاية" text="أول ما تتجدول مسابقة لفصلك هتظهر هنا ويوصلك إشعار." />}</Section>
        <Section title="مشاركاتي">{past.length ? <div className="list">{past.map((c) => { const r = c.results?.find((x) => x.memberId === s.userId); return <Row key={c.id} title={c.title} sub={`${r?.correct ?? 0} إجابة صح${c.status === 'published' && r?.reward ? ` — ${r.reward} توكن` : ''}`} end={c.status === 'published' && r?.rank === 1 && r.correct > 0 ? <Badge tone="gold">فايز</Badge> : <span className="tiny mute">{c.status === 'published' ? 'اتنشرت' : 'بتتراجع'}</span>} onClick={() => nav.go('m-live', c.id)} /> })}</div> : <p className="tiny mute">لسه ما شاركتش في مسابقة مباشرة.</p>}</Section>
        <p className="tiny mute">نتيجتك ليك إنت. الترتيب بيظهر للفايزين في المسابقة نفسها بس، ومفيش ترتيب دائم.</p>
      </div>
    </>
  )
}
function LivePlay({ id }: { id: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); useTick(200)
  const c = s.live.find((x) => x.id === id)
  useEffect(() => { sound.setRoom(c?.sound !== false); return () => sound.setRoom(true) }, [c?.sound])
  const [off, setOff] = useState(false); const [pick, setPick] = useState<string[]>([])
  const lastCount = useRef(-1); const ticked = useRef(false)
  const now = L.clockNow(s); const p = c ? L.project(c, now) : null
  const joined = !!c && s.liveJoins.some((j) => j.compId === c.id && j.memberId === s.userId)
  useEffect(() => { if (p?.phase === 'countdown') { const n = sec(p.left); if (n !== lastCount.current) { lastCount.current = n; sound.play('live_tick') } } })
  useEffect(() => { setPick([]) }, [p?.idx])
  const phaseRef = useRef('')
  useEffect(() => { // 0.16 sounds for each step (own switch and volume in the sound settings)
    if (!c || !p) return; const k = `${p.phase}:${p.idx}:${c.status}`; if (k === phaseRef.current) return; const prev = phaseRef.current; phaseRef.current = k; if (!prev) return
    if (p.phase === 'countdown' && !prev.startsWith('countdown')) sound.play('live_start')
    else if (p.phase === 'question' && p.idx > 0 && !prev.startsWith('question')) sound.play('live_next')
    else if (p.phase === 'reveal' && prev.startsWith('question')) { const q0 = c.questions[p.idx]; const a0 = s.liveAnswers.find((x) => x.compId === c.id && x.memberId === s.userId && x.idx === p.idx); if (q0?.type !== 'poll') sound.play(!a0 ? 'live_timeup' : QT.isRight(q0, a0.choice) ? 'live_correct' : 'live_wrong') }
    else if (['finished', 'published'].includes(c.status) && !/finished|published/.test(prev)) sound.play('live_end')
  })
  useEffect(() => { if (c && p?.phase === 'done' && c.status === 'live' && !ticked.current) { ticked.current = true; st.liveTick() } })
  if (!c || !p) return <><TopBar title="المسابقة المباشرة" back /><div className="scroll-area"><Empty title="المسابقة مش موجودة" /></div></>
  const me = s.members.find((m) => m.id === s.userId)
  if (me && L.kickedFrom(c, me.id)) return <><TopBar title={c.title} back /><div className="scroll-area"><Warn>المضيف شالك من الغرفة دي. كلّم الخادم لو فيه لبس.</Warn></div></>
  if (!L.liveEligible(s, c, me)) return <><TopBar title={c.title} back /><div className="scroll-area"><Warn>المسابقة دي مش لفصلك.</Warn></div></>
  const myAns = (i: number) => s.liveAnswers.find((a) => a.compId === c.id && a.memberId === s.userId && a.idx === i)
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const send = (choice: string[]) => { const r = st.answerLive(c.id, p.idx, choice); if (!r.ok) ui.toast(r.msg, 'err'); else navigator.vibrate?.(20) }
  const body = (() => {
    if (c.status === 'cancelled') return <Warn>المسابقة دي اتلغت. هيوصلك إشعار لو اتعمل لها ميعاد تاني.</Warn>
    if (off) return <div className="lv-center" role="status"><WifiOff size={40} className="mute" /><b>بنحاول نرجع الاتصال…</b><span className="tiny mute">أول ما يرجع هتكمّل من السؤال الحالي. الأسئلة اللي فاتت ما بتتعوضش.</span><button className="btn pri" onClick={() => setOff(false)}>رجّع الاتصال</button></div>
    if (c.status === 'published' || c.status === 'finished') return <LiveResultView c={c} />
    if (c.status === 'paused') return <div className="lv-center" role="status"><Pause size={40} /><b>المسابقة متوقفة مؤقتًا</b><span className="tiny mute">الوقت متجمد عند الكل. هنكمّل من نفس النقطة.</span></div>
    if (p.phase === 'before') return <div className="stack">
      <div className="card stack" style={{ gap: 6 }}><b>{c.title}</b>{c.desc && <span className="small">{c.desc}</span>}<span className="tiny"><Clock size={12} /> {R.fmtDate(c.startAt.slice(0, 10))} الساعة {c.startAt.slice(11, 16)}</span><span className="tiny">{c.questions.length} سؤال — {c.timeSec} ثانية لكل سؤال</span><span className="tiny">الجوايز: الأول {c.reward.first} توكن{c.reward.participation ? ` — المشاركة ${c.reward.participation}` : ''}</span></div>
      <Warn tone="info">غرفة الانتظار بتفتح قبل البداية بـ {c.waitMin} دقيقة — باقي {mmss(p.left - c.waitMin * 60000)}.</Warn></div>
    if (!joined) {
      if (p.phase === 'done') return <Warn>المسابقة خلصت.</Warn>
      if (c.run && !c.lateJoin) return <Warn>المسابقة بدأت والانضمام المتأخر مقفول.</Warn>
      return <div className="lv-center"><Radio size={40} className="gold" /><b>{c.title}</b><span className="small">{joins.length} في الغرفة دلوقتي</span>
        <AsyncButton className="btn pri" busy="بندخّلك" onRun={() => st.joinLive(c.id)} onDone={(r) => ui.toast(r.msg, r.ok ? 'ok' : 'err')}>{c.run ? 'انضم دلوقتي' : 'ادخل غرفة الانتظار'}</AsyncButton></div>
    }
    if (p.phase === 'waiting') return <ParticipantLobby c={c} p={p} />
    if (p.phase === 'countdown') return <div className="lv-center"><span className="lv-count" aria-live="assertive">{sec(p.left)}</span><b>استعد!</b></div>
    if (p.phase === 'done') return <div className="lv-center" role="status"><b>بنصحح…</b></div>
    const q = c.questions[p.idx]; const mine = myAns(p.idx)
    const head = <div className="stack" style={{ gap: 6 }}><div className="row between"><span className="small">سؤال {p.idx + 1} من {c.questions.length}</span>{p.phase === 'question' && <span className={'lv-timer' + (p.left <= 5000 ? ' hot' : '')} aria-label="الوقت الباقي" style={{ ['--pct' as string]: `${Math.round((p.left / L.qTime(c, p.idx)) * 100)}` }}><span className="num">{sec(p.left)}</span></span>}</div><div className="lv-progress" aria-hidden="true">{c.questions.map((_, i) => <i key={i} className={i < p.idx ? 'done' : i === p.idx ? 'now' : ''} />)}</div></div>
    if (p.phase === 'question') {
      if (mine) return <div className="stack">{head}<div className="lv-center"><Check size={40} className="okc" /><b>اتسجلت إجابتك</b><span className="tiny mute">مستنيين باقي المشاركين — الإجابة الصح هتظهر لما الوقت يخلص.</span></div></div>
      return <div className="stack">{head}
        <div className="lv-bar" aria-hidden="true"><i style={{ width: `${(p.left / L.qTime(c, p.idx)) * 100}%` }} /></div>
        <p className="lv-q">{q.text}</p>
        {!['single', 'multi', 'tf', 'poll'].includes(q.type) ? <><AnswerInput q={q} value={pick} onChange={setPick} seed={s.userId} /><button className="btn pri block" disabled={!pick.length} onClick={() => send(pick)}>ابعت الإجابة</button></> :
        <div className={'lv-grid' + (q.options.length <= 2 ? ' two' : '')}>{q.options.map((o, k) => { const on = pick.includes(o.id)
          return <button key={o.id} className={`lv-ans a${k % 4}` + (on ? ' on' : '')} aria-pressed={q.type === 'multi' ? on : undefined} aria-label={`${L.SHAPE_AR[k % 4]}: ${o.text}`} onClick={() => { sound.play('live_select'); if (q.type === 'multi') setPick(on ? pick.filter((x) => x !== o.id) : [...pick, o.id]); else send([o.id]) }}><Shape k={k} /><span>{o.text}</span></button> })}</div>}
        {q.type === 'multi' && <button className="btn pri block" disabled={!pick.length} onClick={() => send(pick)}>ابعت الإجابة ({pick.length})</button>}
      </div>
    }
    // locked: reveal / host / transition
    if (p.phase === 'transition' && (p.skipped || c.run?.skips[p.idx])) return <div className="stack">{head}<div className="lv-center"><SkipForward size={36} /><b>السؤال ده اتلغى من الحساب</b><span className="tiny mute">{c.run?.skips[p.idx]?.reason}</span></div></div>
    const right = mine && QT.isRight(q, mine.choice)
    return <div className="stack">{head}
      <div className={'lv-feedback ' + (q.type === 'poll' ? 'none' : mine ? (right ? 'ok' : 'bad') : 'none')} role="status">
        <b>{q.type === 'poll' ? (mine ? 'اتسجل رأيك — استطلاع من غير درجة' : 'استطلاع') : mine ? (right ? 'إجابة صح!' : 'إجابة غلط') : 'الوقت خلص — ما لحقتش تجاوب'}</b>
        {mine && right && <span className="small">+{L.pointsFor(c, p.idx, mine.ms)} نقطة في {(mine.ms / 1000).toFixed(1)} ثانية</span>}
        {q.type !== 'poll' && <span className="small">الإجابة الصح: {QT.modelAnswer(q)}</span>}
        {q.explanation && <span className="tiny">{q.explanation}</span>}
      </div>
      {['single', 'multi', 'tf'].includes(q.type) && <div className="lv-grid lv-reveal" aria-label="الإجابات بعد قفل السؤال">{q.options.map((o, k) => <div key={o.id} className={`lv-ans a${k % 4}` + (q.correct.includes(o.id) ? ' right' : ' dim') + (mine?.choice.includes(o.id) ? ' mine' : '')}><Shape k={k} /><span>{o.text}</span>{mine?.choice.includes(o.id) && <span className="lv-mine-tag">إجابتك</span>}{q.correct.includes(o.id) && <Check size={20} />}</div>)}</div>}
      <span className="tiny mute" style={{ textAlign: 'center' }}>{p.phase === 'host' ? 'مستنيين المضيف يفتح السؤال الجاي' : p.phase === 'transition' ? (p.idx + 1 < c.questions.length ? 'السؤال الجاي…' : 'النتيجة جاية…') : ''}</span>
    </div>
  })()
  return (
    <>
      <TopBar title="المسابقة المباشرة" back sub={c.title} />
      <div className="scroll-area lv-play">
        {body}
        {joined && c.run && !['finished', 'published', 'cancelled'].includes(c.status) && <button className="chip" style={{ marginTop: 14 }} onClick={() => setOff(!off)}><WifiOff size={13} /> {off ? 'رجّع الاتصال' : 'جرّب انقطاع الاتصال (محاكاة)'}</button>}
      </div>
    </>
  )
}
function LiveResultView({ c }: { c: LiveComp }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const r = c.results?.find((x) => x.memberId === s.userId)
  const [k, setK] = useState(0)
  if (!r) return <Warn tone="info">ما شاركتش في المسابقة دي.</Warn>
  const total = c.questions.filter((q, i) => QT.isScored(q) && !(c.invalid ?? []).includes(q.id) && !c.run?.skips?.[i]).length
  if (c.status === 'finished') return <div className="lv-center"><Trophy size={36} className="gold" /><b>خلصت!</b><span className="small">جاوبت صح {r.correct} من {total} — {r.points} نقطة</span><span className="tiny mute">النتايج النهائية والجوايز بتتنشر بعد مراجعة المسؤول.</span></div>
  const winner = !r.sim && r.rank === 1 && r.correct > 0
  const winners = c.results!.filter((x) => !x.sim && x.rank === 1 && x.correct > 0)
  return <div className="stack">
    {winner && c.celebrate ? <Celebration key={k} c={c} reward={r.reward} shared={winners.length > 1} onReplay={() => setK(k + 1)} />
      : winner ? <div className="lv-center"><Trophy size={44} className="gold" /><b>مبروك! إنت الفايز</b>{r.reward > 0 && <span className="small">{r.reward} توكن اتضافت لمحفظتك</span>}</div>
      : <div className="lv-center"><Heart size={38} className="gold" /><b>{L.ENCOURAGE}</b>{r.reward > 0 && <span className="small">{r.reward} توكن للمشاركة اتضافت لمحفظتك</span>}</div>}
    <div className="card stack" style={{ gap: 4 }}><span className="small">إجاباتك الصح: <b>{r.correct} من {total}</b></span><span className="small">نقطك: {r.points} (النقط للعرض بس، مش توكن)</span>{r.rank <= 3 && r.correct > 0 && <span className="small">المركز: {r.rank}{winners.length > 1 && r.rank === 1 ? ' (مشترك)' : ''}</span>}</div>
    {winner && <div className="row between card"><span className="small">اظهر اسمي في إعلان الفايزين</span><Switch label="اظهر اسمي في إعلان الفايزين" on={!!c.winnerConsent?.[s.userId]} onChange={(v) => { const x = st.setWinnerConsent(c.id, v); ui.toast(x.msg, x.ok ? 'ok' : 'err') }} /></div>}
    {c.winnersPublic && winners.length > 0 && <div className="card stack" style={{ gap: 4 }} aria-label="إعلان الفايزين"><b className="small">الفايزين</b>{winners.map((w) => <span key={w.memberId} className="small">{w.memberId === s.userId || c.winnerConsent?.[w.memberId] ? w.name : 'فايز (الاسم مخفي)'}</span>)}</div>}
    {!c.winnersPublic && <span className="tiny mute">نتيجتك ليك إنت بس. أسماء الفايزين بتظهر لو اتعلنت وبموافقتهم.</span>}
  </div>
}
function Celebration({ c, reward, shared, onReplay }: { c: LiveComp; reward: number; shared: boolean; onReplay: () => void }) {
  const calm = reduced(); const [n, setN] = useState(calm ? reward : 0)
  const msg = L.WIN_MSGS[0]
  useEffect(() => { sound.play('live_win'); navigator.vibrate?.([40, 40, 40, 40, 120]) }, [])
  useEffect(() => { if (calm || !reward) return; const t0 = performance.now(); let raf = 0; const step = (t: number) => { const f = Math.min(1, (t - t0) / 1200); setN(Math.round(reward * f)); if (f < 1) raf = requestAnimationFrame(step) }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf) }, [reward, calm])
  const bits = useMemo(() => Array.from({ length: calm ? 0 : 36 }, (_, i) => ({ l: (i * 37) % 100, d: (i % 6) * 0.15, c: i % 4, r: (i * 53) % 360 })), [calm])
  return <div className="lv-win" role="status" aria-live="polite">
    {bits.map((b, i) => <i key={i} className={'cf c' + b.c} style={{ insetInlineStart: b.l + '%', animationDelay: b.d + 's', transform: `rotate(${b.r}deg)` }} aria-hidden="true" />)}
    <div className="lv-trophy"><Star size={18} className="st s1" aria-hidden="true" /><Trophy size={64} /><Sparkles size={18} className="st s2" aria-hidden="true" /><Heart size={16} className="st s3" aria-hidden="true" /></div>
    <b className="lv-win-t">{msg}</b>
    {shared && <span className="small">المركز الأول مشترك</span>}
    {reward > 0 && <span className="lv-win-n" aria-label={`${reward} توكن`}>+{n} <small>توكن</small></span>}
    <button className="chip" onClick={onReplay}><RotateCcw size={13} /> شوف الاحتفال تاني</button>
  </div>
}

export function QualityCard({ questions, timeSec }: { questions: LiveComp['questions']; timeSec?: number }) {
  const r = SC.qualityCheck(questions, timeSec)
  return <div className="card stack" style={{ gap: 4 }} aria-label="فحص جودة المسابقة">
    <div className="row between"><b className="small">فحص جودة المسابقة</b><Badge tone={r.errors ? 'err' : r.warns ? 'warn' : 'ok'}>{r.score}/100</Badge></div>
    {r.items.length ? r.items.slice(0, 8).map((x, i) => <span key={i} className={'tiny ' + (x.level === 'error' ? 'errc' : 'mute')}>{x.level === 'error' ? '✗' : '!'} {x.q !== undefined ? `سؤال ${x.q + 1}: ` : ''}{x.text}</span>) : <span className="tiny okc">مفيش ملاحظات.</span>}
    {r.items.length > 8 && <span className="tiny mute">و{r.items.length - 8} ملاحظة تانية</span>}
  </div>
}
function SmartBuilder({ onAdd }: { onAdd: (qs: LiveComp['questions']) => void }) {
  const { s } = useStore(); const ui = useUI()
  const [topic, setTopic] = useState('bible_books'); const [n, setN] = useState(3); const [diff, setDiff] = useState<1 | 2 | 3>(2)
  const [draft, setDraft] = useState<LiveComp['questions']>([]); const [ok, setOk] = useState<Record<string, boolean>>({})
  return <details className="card" aria-label="مساعد إعداد المسابقات الذكي"><summary className="small"><b>مساعد إعداد المسابقات الذكي</b> <Badge tone="mute">محاكاة</Badge></summary>
    <div className="stack" style={{ gap: 6, marginTop: 8 }}>
      <Warn tone="info">محاكاة ثابتة من أسئلة مراجَعة مسبقًا — مش متوصل بأي ذكاء اصطناعي حقيقي. مبيولّدش آيات، ومبينشرش حاجة: لازم تراجع كل سؤال وتعلّم عليه قبل ما يتضاف.</Warn>
      <label className="field"><span className="label">الموضوع</span><select id="sb-t" className="input" value={topic} onChange={(e) => setTopic(e.target.value)}>{Object.entries(SC.BUILDER_TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <div className="row" style={{ gap: 6 }}>
        <label className="field grow"><span className="label">العدد</span><input id="sb-n" type="number" min={1} max={5} className="input" value={n} onChange={(e) => setN(Math.max(1, Math.min(5, +e.target.value || 1)))} /></label>
        <label className="field grow"><span className="label">الصعوبة لحد</span><select id="sb-d" className="input" value={diff} onChange={(e) => setDiff(+e.target.value as 1 | 2 | 3)}><option value={1}>سهل</option><option value={2}>متوسط</option><option value={3}>صعب</option></select></label>
      </div>
      <button className="btn sm sec" onClick={() => { const r = SC.builderDraft(topic, n, diff, s.userId, R.localISO(new Date())); setDraft(r.questions); setOk({}); if (r.note) ui.toast(r.note) }}>اقترح أسئلة (محاكاة)</button>
      {draft.map((q) => <label key={q.id} className="li row" style={{ gap: 8, alignItems: 'flex-start' }}><input type="checkbox" aria-label={'راجعت: ' + q.text} checked={!!ok[q.id]} onChange={(e) => setOk({ ...ok, [q.id]: e.target.checked })} />
        <span className="stack grow" style={{ gap: 2 }}><span className="small">{q.text}</span><span className="tiny okc">الإجابة النموذجية: {q.options.find((o) => o.id === q.correct[0])?.text}</span><span className="tiny mute">{q.explanation}{q.ref ? ' — ' + q.ref : ''}</span></span></label>)}
      {draft.length > 0 && <button className="btn sm pri" disabled={!draft.some((q) => ok[q.id])} onClick={() => { onAdd(draft.filter((q) => ok[q.id]).map((q) => ({ ...q, id: q.id + '-' + Date.now().toString(36) }))); ui.toast('اتضافت الأسئلة اللي راجعتها كمسودة'); setDraft([]) }}>ضيف اللي راجعته بس</button>}
    </div>
  </details>
}
function TeamsPanel({ c }: { c: LiveComp }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const teams = c.run?.teams ?? c.teams
  const t = (r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')
  const scores = teams && c.results ? SC.teamScores(teams, c.results) : null
  return <Section title="TOKEN Teams"><div className="card stack" style={{ gap: 6 }} aria-label="الفرق">
    {!c.run && hasPerm(s, 'comp.manage') && <button className="btn sm sec" onClick={() => ui.sheet({ title: 'توزيع الفرق يدوي', body: <ManualTeams c={c} /> })}>توزيع يدوي (أسماء وألوان وأعضاء)</button>}
    {!c.run && hasPerm(s, 'comp.manage') && <div className="row wrap" style={{ gap: 6 }}>{[0, 2, 3, 4].map((k) => <button key={k} className="chip" aria-pressed={(teams?.length ?? 0) === k} onClick={() => t(st.setTeams(c.id, k))}>{k ? `${k} فرق` : 'من غير فرق'}</button>)}</div>}
    {teams?.length ? teams.map((tm) => { const sc = scores?.find((x) => x.id === tm.id); return <div key={tm.id} className="row between small"><span><i aria-hidden="true" style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 5, background: tm.color ?? 'var(--mute)', marginInlineEnd: 6 }} />{tm.name} ({tm.memberIds.length})</span><span>{sc ? <>{sc.score} متوسط صح{sc.winner && <Badge tone="ok">كسب</Badge>}</> : c.run ? 'متثبت' : 'قابل للتعديل'}</span></div> }) : <span className="tiny mute">المسابقة دي فردي.</span>}
    {teams?.length ? <span className="tiny mute">الدرجة = مجموع الإجابات الصح ÷ عدد أعضاء الفريق المتوزعين (الغايب بيتحسب صفر)، فالفريق الكبير مالوش ميزة. التوزيع بيتقفل لما المسابقة تبدأ. المشاركين التجريبيين مش بيتحسبوا.</span> : null}
    {scores && c.status === 'published' && hasPerm(s, 'comp.rewards') && <AsyncButton className="btn sm pri" busy="بنضيف" onRun={() => st.awardTeams(c.id)} onDone={t}>وزّع جايزة الفريق الفايز (قاعدة «فوز في مسابقة»)</AsyncButton>}
  </div></Section>
}
function ManualTeams({ c }: { c: LiveComp }) {
  const st = useStore(); const { s } = st; const ui = useUI()
  const elig = s.members.filter((m) => L.liveEligible(s, c, m))
  const [teams, setTeams] = useState<SC.Team[]>(() => structuredClone(c.teams?.length ? c.teams : SC.autoTeams(elig.map((m) => ({ id: m.id, name: m.name })), 2)))
  const [absent, setAbsent] = useState(!!c.teamRewardAbsent)
  const v = SC.teamPlanIssues(teams, elig.map((m) => m.id))
  const teamOf = (mid: string) => teams.find((t) => t.memberIds.includes(mid))?.id ?? ''
  const move = (mid: string, tid: string) => setTeams(teams.map((t) => ({ ...t, memberIds: t.id === tid ? [...t.memberIds.filter((x) => x !== mid), mid] : t.memberIds.filter((x) => x !== mid) })))
  return <div className="stack" style={{ gap: 8 }} aria-label="توزيع الفرق يدوي">
    {teams.map((tm, i) => <div key={tm.id} className="row" style={{ gap: 6 }}>
      <input className="input grow" aria-label={'اسم الفريق ' + (i + 1)} value={tm.name} onChange={(e) => setTeams(teams.map((x) => (x.id === tm.id ? { ...x, name: e.target.value } : x)))} />
      <span className="row" style={{ gap: 4 }}>{SC.TEAM_COLORS.map((col) => <button key={col} className="btn sm ghost" aria-label={'لون ' + (i + 1) + ' ' + col} aria-pressed={tm.color === col} style={{ width: 32, height: 32, padding: 0, borderRadius: 16, background: col, outline: tm.color === col ? '2px solid var(--ink)' : 'none' }} onClick={() => setTeams(teams.map((x) => (x.id === tm.id ? { ...x, color: col } : x)))} />)}</span>
      {teams.length > 2 && <button className="btn sm ghost" aria-label={'شيل الفريق ' + (i + 1)} onClick={() => setTeams(teams.filter((x) => x.id !== tm.id))}>×</button>}
    </div>)}
    {teams.length < 4 && <button className="link tiny" style={{ justifySelf: 'start' }} onClick={() => setTeams([...teams, { id: 't' + Date.now().toString(36), name: 'فريق ' + (teams.length + 1), memberIds: [], color: SC.TEAM_COLORS[teams.length % 4] }])}>+ فريق</button>}
    <div className="list" aria-label="الأعضاء">{elig.map((m) => <label key={m.id} className="li row between" style={{ gap: 8 }}><span className="small">{m.name}</span>
      <select className="input" style={{ maxWidth: '45%' }} aria-label={'فريق ' + m.name} value={teamOf(m.id)} onChange={(e) => move(m.id, e.target.value)}><option value="">— من غير فريق —</option>{teams.map((tm) => <option key={tm.id} value={tm.id}>{tm.name}</option>)}</select></label>)}</div>
    <div className="card stack" style={{ gap: 4 }} aria-label="معاينة الفرق"><b className="small">معاينة</b>{teams.map((tm) => <span key={tm.id} className="small">{tm.name}: {tm.memberIds.length} عضو</span>)}
      <span className="tiny mute">الدرجة = مجموع الإجابات الصح ÷ عدد أعضاء الفريق. الغايب بيتحسب صفر. الجايزة: 5 توكن لكل عضو في الفريق الفايز من قاعدة «فوز في مسابقة».</span>
      {v.warn && <Warn tone="info">{v.warn}</Warn>}{v.errors.map((e) => <span key={e} className="tiny errc">✗ {e}</span>)}</div>
    <div className="row between"><span className="small">ادّي الجايزة كمان للأعضاء الغايبين (مقترح: لأ)</span><Switch label="جايزة للغايبين" on={absent} onChange={setAbsent} /></div>
    <button className="btn pri" disabled={v.errors.length > 0} onClick={() => { const r = st.saveTeams(c.id, teams, absent); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) ui.closeSheet() }}>احفظ التوزيع</button>
  </div>
}
function QuestionAnalytics({ c }: { c: LiveComp }) {
  const { s } = useStore()
  const real = new Set((c.results ?? []).filter((r) => !r.sim).map((r) => r.memberId))
  return <Section title="تحليل الأسئلة (المشاركين الحقيقيين بس)"><div className="card stack" style={{ gap: 4 }}>{c.questions.map((q, i) => {
    const as = s.liveAnswers.filter((a) => a.compId === c.id && a.idx === i && real.has(a.memberId)); const ok = as.filter((a) => QT.isRight(q, a.choice)).length
    if (q.type === 'poll') return <div key={q.id} className="stack" style={{ gap: 2 }}><span className="tiny">{i + 1}. {q.text.slice(0, 60)} <Badge tone="mute">استطلاع</Badge></span><span className="tiny mute">{q.options.map((o) => `${o.text}: ${as.filter((a) => a.choice.includes(o.id)).length}`).join(' · ')}</span></div>
    const pct = as.length ? Math.round((ok / as.length) * 100) : 0
    return <div key={q.id} className="stack" style={{ gap: 2 }}><span className="tiny">{i + 1}. {q.text.slice(0, 60)}</span><div className="row" style={{ gap: 6 }}><div className="grow" style={{ height: 6, background: 'var(--line)', borderRadius: 3 }}><div style={{ width: pct + '%', height: 6, background: 'var(--ok)', borderRadius: 3 }} /></div><span className="tiny num">{as.length ? pct + '%' : '—'}</span></div></div> })}
    <span className="tiny mute">نسب للتحسين بس — مفيش ترتيب عام ولا لوحة صدارة دائمة.</span>
  </div></Section>
}
/** split-view demonstration: one host pane and two participant panes rendered from the SAME run record and clock.
 *  It shows what three devices would see; it is NOT a real multi-device session. */
function LiveSplit({ param }: { param?: string }) {
  const { s } = useStore(); useTick(250)
  const c = s.live.find((x) => x.id === param)
  if (!c) return <><TopBar title="عرض مقسوم" back /><div className="scroll-area"><Empty title="المسابقة مش موجودة" /></div></>
  const now = L.clockNow(s); const p = L.project(c, now); const q = p.idx >= 0 ? c.questions[p.idx] : undefined
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const pa = joins[0], pb = joins[1]
  const pane = (title: string, body: React.ReactNode) => <div className="card stack" style={{ gap: 4, minWidth: 0 }}><b className="tiny">{title}</b>{body}</div>
  const who = (j?: typeof pa) => j ? (j.sim ? (j.name ?? 'تجريبي') + ' (تجريبي)' : s.members.find((m) => m.id === j.memberId)?.name ?? '') : '—'
  const ansOf = (j?: typeof pa) => { if (!j || p.idx < 0) return '—'; const a = L.answersOf(s, c, j.memberId, !!j.sim)[p.idx]; return a ? (a.choice.map((id) => q?.options.find((o) => o.id === id)?.text).join('، ')) : 'لسه' }
  return <>
    <TopBar title="عرض مقسوم (محاكاة)" back sub={c.title} />
    <div className="scroll-area">
      <Warn tone="info">ده عرض على جهاز واحد من نفس سجل المسابقة ونفس الساعة — بيوضح اللي هيظهر على 3 أجهزة. مش جلسة حقيقية متعددة الأجهزة؛ المزامنة الحقيقية محتاجة سيرفر في الإنتاج.</Warn>
      <div className="card row between small" aria-label="الساعة المشتركة"><span>الساعة المشتركة</span><b className="num">{new Date(now).toLocaleTimeString('ar-EG')}</b><span>{p.phase} {p.idx >= 0 ? `س${p.idx + 1}` : ''} — {Math.ceil(p.left / 1000)}ث</span></div>
      <div className="split3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
        {pane('المضيف', <><span className="small">{L.shownStatus(c, now)}</span><span className="tiny">{q ? q.text : 'مفيش سؤال دلوقتي'}</span><span className="tiny mute">مشاركين: {joins.length}</span></>)}
        {pane('مشارك أ — ' + who(pa), <><span className="tiny">{q ? q.text : 'مستني'}</span><span className="tiny">إجابته: {ansOf(pa)}</span></>)}
        {pane('مشارك ب — ' + who(pb), <><span className="tiny">{q ? q.text : 'مستني'}</span><span className="tiny">إجابته: {ansOf(pb)}</span></>)}
      </div>
    </div>
  </>
}
export const LiveScreens = {
  'c-live': () => <LiveList />, 'c-live-edit': ({ param }: { param?: string }) => <LiveWizard key={param} param={param} />,
  'c-live-host': ({ param }: { param?: string }) => <LiveHost key={param} param={param} />, 'c-fam': ({ param }: { param?: string }) => <FamCompSettings key={param} param={param} />,
  'm-live': ({ param }: { param?: string }) => <MemberLive key={param} param={param} />,
  'm-live-join': ({ param }: { param?: string }) => <JoinByCode key={param} param={param} />,
  'c-live-screen': ({ param }: { param?: string }) => <Projector key={param} param={param} />,
  'c-live-split': ({ param }: { param?: string }) => <LiveSplit key={param} param={param} />,
}

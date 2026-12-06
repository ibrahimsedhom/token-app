/* المسابقة اليومية — member side */
import { useEffect, useMemo, useState } from 'react'
import { Trophy, Clock, ChevronLeft, ChevronRight, CircleCheck, CircleX, CircleDashed, Send, History } from 'lucide-react'
import * as QT from '../engine/qtypes'
import { AnswerInput } from './qtypes'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Empty, Warn, Row, Badge, IconTile, Img } from '../ui'
import { AsyncButton, ProgressBar, SectionLoader, useWarm } from '../loading'
import { sound } from '../sound'
import * as R from '../engine/rules'
import * as C from '../engine/comp'
import type { Competition, State } from '../types'

function useTick(ms = 15000) { const [, f] = useState(0); useEffect(() => { const h = setInterval(() => f((x) => x + 1), ms); return () => clearInterval(h) }, [ms]) }
const fmtLeft = (m: number) => m >= 60 ? `${Math.floor(m / 60)} س ${m % 60} د` : `${Math.max(0, m)} دقيقة`
export function todayComp(s: State): Competition | undefined {
  const now = C.simNow(s); const d = C.dateOf(now)
  return s.competitions.filter((c) => c.date === d && ['scheduled'].includes(c.status) && C.eligible(s, c, s.userId)).sort((a, b) => a.open.localeCompare(b.open))[0]
}

/** prominent home card «مسابقة النهاردة» */
export function TodayCompCard() {
  const { s } = useStore(); const nav = useNav(); useTick()
  const cfg = C.cfgOf(s)
  if (!cfg.enabled) return null
  const c = todayComp(s)
  const now = C.simNow(s)
  if (!c) return <div className="card row" style={{ gap: 10 }}><IconTile tone="gold"><Trophy size={18} /></IconTile><div className="grow small">مفيش مسابقة النهارده. <button className="link" onClick={() => nav.go('m-comps')}>مسابقاتي</button></div></div>
  const ls = C.liveStatus(c, now); const a = C.attemptOf(s, c.id, s.userId)
  const left = C.minutesUntil(now, c.date, ls === 'scheduled' ? c.open : c.close)
  return (
    <button className="card comp-card" style={{ textAlign: 'start', width: '100%', padding: 0, overflow: 'hidden', border: 0 }} aria-label={'مسابقة النهارده: ' + c.title} onClick={() => nav.go('m-comp', c.id)}>
      <div style={{ position: 'relative' }}><Img src={c.cover} className="cover" style={{ aspectRatio: '16/6', width: '100%', objectFit: 'cover', display: 'block' }} /><span className="badge gold" style={{ position: 'absolute', top: 8, insetInlineStart: 8 }}>مسابقة النهارده</span></div>
      <div className="stack" style={{ padding: 12, gap: 4 }}>
        <b>{c.title}</b>
        <span className="tiny mute">{c.book ? `${c.book} ${c.chapter ?? ''} — ` : ''}{c.questions.length} أسئلة — لحد {C.cfgOf(s).rewardMode === 'proportional' ? C.cfgOf(s).maxReward : C.cfgOf(s).rewardMode === 'fixed' ? C.cfgOf(s).fixedReward : C.cfgOf(s).completionReward} توكن</span>
        {ls === 'scheduled' && <span className="small"><Clock size={14} style={{ verticalAlign: -2 }} /> بتفتح {R.hm(c.open)} — فاضل {fmtLeft(left)}</span>}
        {ls === 'active' && !a?.submittedAt && <span className="small" style={{ color: 'var(--ok)' }}>شغالة دلوقتي — فاضل {fmtLeft(left)}. {a ? 'كمّل من مكانك' : 'ابدأ المسابقة'}</span>}
        {a?.submittedAt && <span className="small"><CircleCheck size={14} style={{ verticalAlign: -2, color: 'var(--ok)' }} /> سلّمت{cfg.showScore === 'immediate' || ls !== 'active' ? ` — ${a.score} من ${a.max}${a.reward ? ` (+${a.reward} توكن)` : ''}` : ' — النتيجة بعد القفل'}</span>}
        {!a && ['closed', 'published'].includes(ls) && <span className="small mute">اتقفلت {R.hm(c.close)}. استنى مسابقة بكرة.</span>}
      </div>
    </button>
  )
}

/* ===== the competition screen ===== */
export function MemberComp({ param }: { param?: string }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); useTick(10000)
  const c = param ? s.competitions.find((x) => x.id === param) : todayComp(s)
  const cfg = C.cfgOf(s)
  const a = c ? C.attemptOf(s, c.id, s.userId) : undefined
  const [i, setI] = useState(0)
  const [result, setResult] = useState<{ score: number; max: number; pct: number; reward: number; why?: string } | null>(null)
  if (!c || !C.eligible(s, c, s.userId) || ['draft', 'review', 'cancelled'].includes(c.status)) return <><TopBar title="المسابقة" back /><div className="scroll-area"><Empty icon={<Trophy size={28} />} title="مفيش مسابقة متاحة" text="أول ما المسابقة الجاية تتجدول هتلاقيها هنا." action={<button className="btn sm sec" onClick={() => nav.go('m-comps')}>مسابقاتي</button>} /></div></>
  const now = C.simNow(s); const ls = C.liveStatus(c, now)
  const inProgress = a && !a.submittedAt && ls === 'active'
  const order = a?.order?.length ? a.order : c.questions.map((q) => q.id)
  const qs = order.map((id) => c.questions.find((q) => q.id === id)!).filter(Boolean)
  const maxR = cfg.rewardMode === 'proportional' ? cfg.maxReward : cfg.rewardMode === 'fixed' ? cfg.fixedReward : cfg.completionReward
  const used = s.attempts.filter((x) => x.compId === c.id && x.memberId === s.userId).length

  if (inProgress) {
    const q = qs[Math.min(i, qs.length - 1)]
    const opts = cfg.shuffleOpts ? C.shuffled(q.options, s.userId + q.id) : q.options
    const mine = a!.answers[q.id] ?? []
    const unanswered = qs.filter((x) => !(a!.answers[x.id]?.length)).length
    const left = C.minutesUntil(now, c.date, c.close)
    const pick = (oid: string) => { const next = q.type === 'multi' ? (mine.includes(oid) ? mine.filter((x) => x !== oid) : [...mine, oid]) : [oid]; const r = st.saveAnswer(a!.id, q.id, next); if (!r.ok) ui.toast(r.msg, 'err') }
    return (
      <>
        <TopBar title={c.title} back sub={<span><Clock size={13} style={{ verticalAlign: -2 }} /> فاضل {fmtLeft(left)} — بتقفل {R.hm(c.close)}</span>} />
        <div className="scroll-area">
          <ProgressBar value={((qs.length - unanswered) / qs.length) * 100} label={`سؤال ${i + 1} من ${qs.length} — جاوبت ${qs.length - unanswered}`} />
          <div className="card stack" style={{ gap: 10, marginTop: 10 }}>
            <b style={{ fontSize: 17, lineHeight: 1.6 }}>{q.text}</b>
            {q.image && <Img src={q.image} style={{ width: '100%', borderRadius: 12 }} />}
            {q.type === 'multi' && <span className="tiny mute">اختار كل الإجابات الصح</span>}
            {['single', 'multi', 'tf', 'poll'].includes(q.type) ? <div className="stack" role={q.type === 'multi' ? 'group' : 'radiogroup'} aria-label={'اختيارات السؤال ' + (i + 1)} style={{ gap: 8 }}>
              {q.type === 'poll' && <span className="tiny mute">استطلاع — مفيش إجابة صح ومش بيتحسب في الدرجة</span>}
              {opts.map((o) => <button key={o.id} role={q.type === 'multi' ? 'checkbox' : 'radio'} aria-checked={mine.includes(o.id)} className={'opt' + (mine.includes(o.id) ? ' on' : '')} onClick={() => pick(o.id)}>{o.text}</button>)}
            </div> : <AnswerInput q={q} value={mine} seed={s.userId} onChange={(v) => { const r = st.saveAnswer(a!.id, q.id, v); if (!r.ok) ui.toast(r.msg, 'err') }} />}
            {a!.savedAt && <span className="tiny mute">إجاباتك بتتحفظ أول بأول — لو خرجت هتلاقيها.</span>}
          </div>
          {cfg.navigate && <div className="chips" style={{ marginTop: 10, flexWrap: 'wrap' }} role="group" aria-label="الأسئلة">{qs.map((x, j) => <button key={x.id} className="chip num" aria-pressed={j === i} aria-label={`السؤال ${j + 1}${a!.answers[x.id]?.length ? '' : ' — من غير إجابة'}`} style={{ minWidth: 38, opacity: a!.answers[x.id]?.length ? 1 : 0.6 }} onClick={() => setI(j)}>{j + 1}</button>)}</div>}
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <button className="btn sec" disabled={i === 0 || !cfg.navigate} onClick={() => setI(i - 1)}><ChevronRight size={17} /> السابق</button>
            {i < qs.length - 1 ? <button className="btn pri grow" onClick={() => setI(i + 1)}>التالي <ChevronLeft size={17} /></button>
              : <button className="btn pri grow" onClick={() => ui.confirm({ title: 'تسلّم إجاباتك؟', body: unanswered ? `فيه ${unanswered} سؤال من غير إجابة وهيتحسبوا صفر. بعد التسليم مفيش تعديل.` : 'بعد التسليم مفيش تعديل.', ok: 'سلّم', onOk: () => { ui.busy('بنصحح إجاباتك', 700).then(() => { const r = st.submitAttempt(a!.id); if (r.ok) { sound.play(r.data.reward ? 'token' : 'success'); setResult(r.data) } else ui.toast(r.msg, 'err') }) } })}><Send size={17} /> سلّم</button>}
          </div>
          {unanswered > 0 && i === qs.length - 1 && <p className="tiny errc center" style={{ marginTop: 6 }}>{unanswered} سؤال من غير إجابة</p>}
        </div>
      </>
    )
  }

  const reveal = C.revealAllowed(c, cfg, now)
  const showScore = cfg.showScore === 'immediate' || !['active', 'scheduled'].includes(ls)
  return (
    <>
      <TopBar title={c.title} back sub={`${R.fmtDate(c.date, true)} ${R.hm(c.open)}–${R.hm(c.close)}`} />
      <div className="scroll-area">
        <Img src={c.cover} style={{ width: '100%', aspectRatio: '16/7', objectFit: 'cover', borderRadius: 14, display: 'block' }} />
        {result && <div className="card center stack" style={{ marginTop: 10, gap: 4 }} role="status" aria-live="polite">
          <CircleCheck size={30} style={{ color: 'var(--ok)', margin: '0 auto' }} />
          <b>إجاباتك اتسلمت</b>
          {showScore ? <><span className="num" style={{ fontSize: 26 }}>{result.score}/{result.max}</span><span className="small">{result.pct}%{result.reward ? ` — كسبت ${result.reward} توكن` : ''}</span>{result.why && <span className="tiny mute">{result.why}</span>}</> : <span className="small">النتيجة والإجابات الصح هتظهر للكل بعد القفل ({R.hm(c.close)}).</span>}
        </div>}
        {!result && ls === 'scheduled' && <div className="card stack center" style={{ marginTop: 10, gap: 4 }}><Clock size={26} style={{ margin: '0 auto' }} /><b>بتفتح {R.hm(c.open)}</b><span className="small">فاضل {fmtLeft(C.minutesUntil(now, c.date, c.open))}</span></div>}
        {!result && ls === 'active' && !a?.submittedAt && <div className="card stack" style={{ marginTop: 10, gap: 6 }}>
          <b>جاهز؟</b>
          <span className="small">{qs.length} أسئلة — فاضل {fmtLeft(C.minutesUntil(now, c.date, c.close))} — لحد {maxR} توكن</span>
          <ul className="small" style={{ margin: 0, paddingInlineStart: 18 }}>
            <li>إجاباتك بتتحفظ أول بأول{cfg.resume ? ' وتقدر تكمّل لو خرجت' : ''}.</li>
            {cfg.autoSubmit && <li>لو الوقت خلص قبل ما تسلّم، الإجابات اللي اخترتها هتتسلم تلقائي مع القفل.</li>}
            <li>{c.attempts > 1 ? `عندك ${c.attempts - used} محاولة.` : 'محاولة واحدة بس.'}</li>
            <li>الإجابات الصح بتظهر {cfg.reveal === 'after_close' ? 'بعد ما المسابقة تقفل للكل' : cfg.reveal === 'published' ? 'بعد نشر النتايج' : 'مش هتظهر'}.</li>
          </ul>
          {used >= c.attempts ? <Warn>خلصت المحاولات.</Warn> : <AsyncButton busy="بنجهّز الأسئلة" onRun={() => st.startAttempt(c.id)} onDone={(r) => { if (!r.ok) ui.toast(r.msg, 'err'); else setI(0) }}><Trophy size={17} /> ابدأ المسابقة</AsyncButton>}
        </div>}
        {!result && a?.submittedAt && <div className="card stack center" style={{ marginTop: 10, gap: 4 }}>
          <b>سلّمت {R.hm(C.hmOf(a.submittedAt))}{a.auto ? ' (تلقائي مع القفل)' : ''}</b>
          {showScore ? <><span className="num" style={{ fontSize: 24 }}>{a.score}/{a.max}</span><span className="small">{a.pct}%{a.reward ? ` — ${a.reward} توكن` : ' — من غير مكافأة'}</span>{a.rewardNote && <span className="tiny mute">{a.rewardNote}</span>}</> : <span className="small">النتيجة بعد القفل.</span>}
        </div>}
        {!a && ['closed', 'published'].includes(ls) && <Warn tone="info">المسابقة دي اتقفلت من غير ما تشارك.</Warn>}
        {a?.submittedAt && showScore && <Section title="إجاباتك">
          {!reveal && <p className="tiny mute" style={{ margin: '0 0 6px' }}>الإجابات الصح هتظهر {cfg.reveal === 'never' ? 'لا' : 'بعد القفل'} — علشان لسه فيه ناس بتحل.</p>}
          <div className="list">{c.questions.map((q, j) => { const g = C.gradeQuestion(q, a.answers[q.id], cfg)
            return <div key={q.id} className="li" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
              <span className="small row" style={{ gap: 6 }}>{cfg.perQuestion && reveal ? (g.correct ? <CircleCheck size={16} style={{ color: 'var(--ok)' }} /> : g.answered ? <CircleX size={16} className="errc" /> : <CircleDashed size={16} className="mute" />) : null}<b>{j + 1}.</b> {q.text}</span>
              <span className="tiny">إجابتك: {QT.answerText(q, a.answers[q.id])}</span>
              {reveal && <span className="tiny" style={{ color: 'var(--ok)' }}>الصح: {QT.modelAnswer(q)}{cfg.explanations && q.explanation ? ` — ${q.explanation}` : ''}</span>}
            </div> })}</div>
        </Section>}
        <button className="btn sec block" style={{ marginTop: 12 }} onClick={() => nav.go('m-comps')}><History size={16} /> مسابقاتي</button>
      </div>
    </>
  )
}

export function MemberComps() {
  const { s } = useStore(); const nav = useNav(); const ready = useWarm()
  const cfg = C.cfgOf(s); const now = C.simNow(s)
  const mine = useMemo(() => s.competitions.filter((c) => C.eligible(s, c, s.userId) && c.status === 'scheduled' && c.date <= C.dateOf(now)).sort((a, b) => b.date.localeCompare(a.date)), [s, now])
  const atts = s.attempts.filter((a) => a.memberId === s.userId && a.submittedAt)
  const total = atts.reduce((a, x) => a + (x.reward ?? 0), 0)
  return (
    <>
      <TopBar title="مسابقاتي" back sub={`${atts.length} مشاركة — ${R.n(total)} توكن من المسابقات`} />
      <div className="scroll-area">
        <p className="tiny mute" style={{ marginTop: 0 }}>نتايجك ليك إنت بس. مفيش ترتيب ولا مقارنة بحد.</p>
        {!ready ? <SectionLoader /> : mine.length === 0 ? <Empty icon={<Trophy size={26} />} title="لسه مفيش مسابقات" /> : <div className="list">{mine.slice(0, 30).map((c) => { const a = C.attemptOf(s, c.id, s.userId); const ls = C.liveStatus(c, now)
          return <Row key={c.id} icon={<IconTile tone={a?.submittedAt ? 'ok' : 'mute'}><Trophy size={16} /></IconTile>} title={<span className="small">{c.title}</span>} sub={R.fmtDate(c.date, true) + (ls === 'active' ? ' — شغالة دلوقتي' : '')} end={a?.submittedAt ? (cfg.showScore === 'immediate' || ls !== 'active' ? <span className="small num">{a.score}/{a.max}{a.reward ? <Badge tone="gold">+{a.reward}</Badge> : null}</span> : <Badge tone="info">اتسلمت</Badge>) : ls === 'active' ? <Badge tone="ok">ادخل</Badge> : <Badge tone="mute">ما شاركتش</Badge>} onClick={() => nav.go('m-comp', c.id)} /> })}</div>}
      </div>
    </>
  )
}

export const MemberCompScreens = { 'm-comp': ({ param }: { param?: string }) => <MemberComp key={param} param={param} />, 'm-comps': () => <MemberComps /> }

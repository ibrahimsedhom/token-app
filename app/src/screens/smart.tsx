// Smart competition screens: question-type contracts + bank statistics (staff) and Smart Practice (members).
import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { hasPerm } from '../store-comp'
import * as R from '../engine/rules'
import { TopBar, useNav } from '../App'
import { Badge, Section, Empty, Warn, Row } from '../ui'
import * as SC from '../engine/smartcomp'
import * as C from '../engine/comp'
import * as QT from '../engine/qtypes'
import { AnswerInput } from './qtypes'
import type { Question } from '../types'

const STATUS_AR: Record<SC.ContractStatus, [string, 'ok' | 'warn' | 'mute' | 'err']> = {
  implemented: ['الواجهة والتصحيح شغالين', 'ok'], simulated: ['محاكاة في النموذج', 'warn'], policy: ['شغال — النشر مستني قرار الكنيسة', 'warn'],
}
function QTypes() {
  const { s } = useStore()
  const stats = useMemo(() => SC.bankStats(s), [s])
  const [sort, setSort] = useState<'usage' | 'rate'>('usage')
  const rows = [...stats].sort((a, b) => sort === 'usage' ? b.usage - a.usage : (a.correctRate ?? 101) - (b.correctRate ?? 101))
  return <>
    <TopBar title="أنواع الأسئلة وإحصائيات البنك" back />
    <div className="scroll-area">
      <Section title="أنواع الأسئلة وعقود التصحيح"><div className="list">{SC.QTYPES.map((q) => <div key={q.kind} className="li stack" style={{ gap: 2 }} aria-label={'نوع ' + q.label}>
        <div className="row between"><b className="small">{q.label}</b><Badge tone={STATUS_AR[q.status][1]}>{STATUS_AR[q.status][0]}</Badge></div>
        <span className="tiny mute">{q.grading}</span></div>)}</div></Section>
      <Section title="إحصائيات بنك الأسئلة">
        <div className="chips"><button className="chip" aria-pressed={sort === 'usage'} onClick={() => setSort('usage')}>الأكثر استخدامًا</button><button className="chip" aria-pressed={sort === 'rate'} onClick={() => setSort('rate')}>الأصعب (أقل نسبة صح)</button></div>
        {rows.length ? <div className="list">{rows.slice(0, 40).map((r) => <div key={r.id} className="li stack" style={{ gap: 2 }}>
          <span className="small">{r.text}</span>
          <span className="tiny mute">{r.category ?? 'من غير تصنيف'} · إصدار {r.version} · استخدام {r.usage} · محاولات {r.attempts} · نسبة الصح {r.correctRate === null ? '—' : r.correctRate + '%'}{r.duplicate ? ' · ' : ''}{r.duplicate && <Badge tone="warn">مكرر في البنك</Badge>}</span>
        </div>)}</div> : <Empty title="البنك فاضي" />}
        <p className="tiny mute">النسب من المشاركين الحقيقيين بس (المشاركين التجريبيين مستبعدين).</p>
      </Section>
    </div>
  </>
}

/** Smart Practice: separate from competitions — no tokens, no ranking, nothing written to the ledger. */
function Practice() {
  const st = useStore(); const { s } = st; const nav = useNav()
  const [session] = useState(() => 'ps' + Date.now().toString(36))
  const PS = useMemo(() => SC.practiceStats(s, s.userId), [s.practice, s.questions, s.userId])
  const pool = useMemo(() => s.questions.filter((q) => !q.archived && q.type !== 'poll' && !C.questionIssues(q).length), [s.questions])
  const cats = [...new Set(pool.map((q) => q.category ?? 'عام'))]
  const [cat, setCat] = useState<string>('')
  const [i, setI] = useState(0); const [pick, setPick] = useState<string[]>([]); const [shown, setShown] = useState(false); const [ok, setOk] = useState(0); const [done, setDone] = useState(0)
  const list: Question[] = cat === '__revise' ? PS.revise.filter((q) => pool.includes(q)).slice(0, 10) : pool.filter((q) => !cat || (q.category ?? 'عام') === cat).slice(0, 10)
  const q = list[i]
  const correct = q && QT.isRight(q, pick)
  return <>
    <TopBar title="تدريب ومراجعة" back sub="من غير توكن ومن غير ترتيب" />
    <div className="scroll-area">
      <Warn tone="info">التدريب منفصل عن المسابقات: مفيش توكن ولا ترتيب، ونتيجتك مش بتتسجل في المحفظة. أي مكافأة للتدريب محتاجة قاعدة توكن منفصلة يعتمدها المسؤول.</Warn>
      <div className="chips" style={{ flexWrap: 'wrap' }}><button className="chip" aria-pressed={!cat} onClick={() => { setCat(''); setI(0); setPick([]); setShown(false) }}>الكل</button>{cats.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => { setCat(c); setI(0); setPick([]); setShown(false) }}>{c}</button>)}</div>
      {!q ? <Empty title={done ? `خلصت التدريب — ${ok} من ${done} صح` : 'مفيش أسئلة تدريب دلوقتي'} text={done ? 'تقدر تعيد أو تختار تصنيف تاني.' : undefined} /> : <div className="card stack" style={{ gap: 8 }} aria-label="سؤال التدريب">
        <span className="tiny mute">سؤال {i + 1} من {list.length}</span>
        <b>{q.text}</b>
        <AnswerInput key={q.id} q={q} value={pick} onChange={setPick} disabled={shown} seed={s.userId} />
        {!shown ? <button className="btn pri" disabled={!pick.length} onClick={() => { setShown(true); setDone(done + 1); if (correct) setOk(ok + 1); st.recordPractice(q.id, pick, session) }}>شوف الإجابة</button> : <>
          <div className={'scan-result ' + (correct ? 'ok' : 'err')} role="status"><span className="small">{correct ? 'صح! برافو' : 'مش المرة دي — الإجابة: ' + QT.modelAnswer(q)}</span></div>
          {q.explanation && <span className="tiny">{q.explanation}{q.ref ? ' — ' + q.ref : ''}</span>}
          <button className="btn sec" onClick={() => { setI(i + 1); setPick([]); setShown(false) }}>السؤال اللي بعده</button>
        </>}
      </div>}
      <div className="row wrap" style={{ gap: 6 }}>{PS.revise.length > 0 && <button className="btn sm sec" onClick={() => { setCat('__revise'); setI(0); setPick([]); setShown(false) }}>راجع الأسئلة اللي غلطت فيها ({PS.revise.length})</button>}<button className="btn sm ghost" onClick={() => nav.go('m-practice-history')}>سجل تدريبي</button></div>
      {done > 0 && <p className="tiny mute" style={{ textAlign: 'center' }}>في الجلسة دي: {ok} صح من {done} — للمراجعة الشخصية بس.</p>}
    </div>
  </>
}
/** private personal practice history (§237) */
function PracticeHistory() {
  const { s } = useStore(); const nav = useNav(); const P = useMemo(() => SC.practiceStats(s, s.userId), [s.practice, s.questions, s.userId])
  if (s.role !== 'member') return <><TopBar title="سجل التدريب" back /><div className="scroll-area"><Empty title="السجل ده للمخدوم نفسه" /></div></>
  return <><TopBar title="سجل تدريبي" back sub="ليك إنت بس — مش ترتيب ولا تقييم" /><div className="scroll-area stack">
    <Warn tone="info">السجل ده خاص بيك. مفيش توكن ولا ترتيب ولا مقارنة بحد، وخدام فصلك بيشوفوا ملخص بس من غير الأسئلة.</Warn>
    {!P.total ? <Empty title="لسه ما اتدربتش" text="ابدأ تدريب من «تدريب ومراجعة»." /> : <>
      <div className="kpis"><div className="kpi"><div className="v">{P.sessions.length}</div><div className="l">جلسة تدريب</div></div><div className="kpi"><div className="v">{P.total}</div><div className="l">سؤال جاوبته</div></div><div className="kpi"><div className="v">{P.correct}</div><div className="l">إجابة صح</div></div></div>
      <Warn tone="ok"><b>اقتراح:</b> {P.suggest}</Warn>
      <Section title="التقدم حسب الموضوع"><div className="card stack" style={{ gap: 4 }} aria-label="التقدم حسب الموضوع">{P.topics.map((x) => <span key={x.topic} className="tiny row between"><span>{x.topic}</span><b>{x.pct}% صح من {x.n}</b></span>)}</div></Section>
      <Section title={`محتاجة مراجعة (${P.revise.length})`}><div className="list" aria-label="أسئلة للمراجعة">{P.revise.map((q) => <Row key={q.id} title={<span className="small">{q.text}</span>} sub={q.category ?? 'عام'} />)}{!P.revise.length && <span className="tiny mute">مفيش — كل آخر إجاباتك صح.</span>}</div></Section>
      <Section title="الجلسات"><div className="list" aria-label="جلسات التدريب">{P.sessions.map((x) => <Row key={x.id} title={<span className="small">{x.at.replace('T', ' ').slice(0, 16)}</span>} sub={`${x.topics.join('، ')} — ${x.correct} صح و${x.attempted - x.correct} غلط من ${x.attempted}`} />)}</div></Section>
    </>}
    <button className="btn sec block" onClick={() => nav.go('m-practice')}>تدريب جديد</button>
  </div></>
}
/** staff learning analytics + simulated assistant review (§209–210); aggregated, no names, no ranking */
function Analytics() {
  const st = useStore(); const { s } = st
  const allowed = hasPerm(s, 'comp.results.aggregate') || hasPerm(s, 'comp.results')
  const L = useMemo(() => SC.learningStats(s), [s])
  const adv = useMemo(() => SC.assistantReview(s.questions.filter((q) => !q.archived)), [s.questions])
  const gaps = useMemo(() => SC.coverageGaps(s), [s.questions])
  const [plan, setPlan] = useState<ReturnType<typeof SC.scheduleDraft>>([])
  if (!allowed) return <><TopBar title="تحليلات التعلّم" back /><div className="scroll-area"><Empty title="مش متاحة لحسابك" text="محتاجة صلاحية عرض النتايج المجمّعة." /></div></>
  return <>
    <TopBar title="تحليلات التعلّم" back sub="أرقام مجمّعة — من غير أسماء ولا ترتيب" />
    <div className="scroll-area">
      <Section title="أكتر أسئلة اتجاوبت غلط"><div className="list" aria-label="أصعب الأسئلة">{L.hardest.map((r) => <div key={r.qid} className="li stack" style={{ gap: 2 }}><span className="small">{r.text}</span><span className="tiny mute">{r.category} · نسبة الصح {r.rate}% · {r.level} · {r.n} محاولة</span></div>)}{!L.hardest.length && <span className="tiny mute">مفيش بيانات كفاية.</span>}</div></Section>
      <Section title="أسئلة اتسابت من غير إجابة"><div className="list">{L.unanswered.map((r) => <div key={r.qid} className="li small">{r.text} <span className="tiny mute">({r.blank} مرة)</span></div>)}{!L.unanswered.length && <span className="tiny mute">مفيش.</span>}</div></Section>
      <Section title="المواضيع (متوسط الدقة)"><div className="list" aria-label="دقة المواضيع">{L.topics.map((x) => <div key={x.cat} className="li row between small"><span>{x.cat}</span><span className="num">{x.n ? x.rate + '%' : '—'}</span></div>)}</div>
        {L.revision.length > 0 && <Warn tone="info">مقترح جلسة مراجعة: {L.revision.join('، ')}</Warn>}</Section>
      <Section title="المشاركة بالشهر"><div className="list">{L.trend.map(([m, n]) => <div key={m} className="li row between small"><span>{m}</span><span className="num">{n} محاولة</span></div>)}</div></Section>
      <Section title="مراجعة المساعد الذكي (محاكاة)"><Warn tone="info">اقتراحات ثابتة من قواعد مكتوبة — مش ذكاء اصطناعي حقيقي، ومبتعدّلش أي سؤال لوحدها. كل اقتراح محتاج مراجعة.</Warn>
        <div className="list" aria-label="اقتراحات المساعد">{adv.slice(0, 20).map((a, i) => <div key={a.qid + i} className="li stack" style={{ gap: 2 }}><span className="small">{a.text.slice(0, 70)}</span><span className="tiny"><Badge tone={a.kind === 'missing' || a.kind === 'duplicate' ? 'err' : 'warn'}>{({ duplicate: 'مكرر', ambiguous: 'ملتبس', missing: 'ناقص', alternatives: 'صيغ تانية', difficulty: 'صعوبة' } as Record<string, string>)[a.kind]}</Badge> {a.why}{a.suggestion ? ' — ' + a.suggestion : ''}</span></div>)}{!adv.length && <span className="tiny mute">مفيش ملاحظات.</span>}</div></Section>
      <Section title="مواضيع محتاجة أسئلة أكتر"><div className="list">{gaps.map((g) => <div key={g.cat} className="li row between small"><span>{g.cat}</span><span className="num">{g.n} سؤال</span></div>)}{!gaps.length && <span className="tiny mute">التغطية كويسة.</span>}</div></Section>
      <Section title="اقتراح جدول المسابقات اليومية (محاكاة)"><button className="btn sm sec" onClick={() => setPlan(SC.scheduleDraft(s, R.localISO(new Date()).slice(0, 10), 5, 3))}>اقترح جدول 5 أيام</button>
        {plan.length > 0 && <div className="list" aria-label="جدول مقترح">{plan.map((d) => <div key={d.date} className="li stack" style={{ gap: 2 }}><b className="small">{d.date}</b><span className="tiny">{d.qids.map((id) => s.questions.find((q) => q.id === id)?.text.slice(0, 40)).join(' · ')}</span></div>)}</div>}
        <span className="tiny mute">الجدول مسودة بس — مبينشرش ولا بيعمل مسابقات لوحده.</span></Section>
    </div>
  </>
}
/** a member's own learning progress (§210): private, no ranking, no spiritual score */
function MyLearning() {
  const { s } = useStore(); const L = useMemo(() => SC.learningStats(s, s.userId), [s])
  const total = L.questions.reduce((a, r) => a + r.n, 0), ok = L.questions.reduce((a, r) => a + r.ok, 0)
  return <>
    <TopBar title="تقدّمي في التعلّم" back sub="ليك إنت بس" />
    <div className="scroll-area">
      <div className="card stack" style={{ gap: 4 }} aria-label="ملخص تقدّمي"><span className="small">جاوبت {total} سؤال في المسابقات، منهم {ok} صح.</span><span className="tiny mute">ده مش تقييم لإيمانك ولا لقيمتك — ده بس بيساعدك تعرف تراجع إيه.</span></div>
      <Section title="المواضيع"><div className="list">{L.topics.map((x) => <div key={x.cat} className="li row between small"><span>{x.cat}</span><span className="num">{x.n ? x.rate + '%' : '—'}</span></div>)}{!L.topics.length && <span className="tiny mute">لسه مفيش مشاركات.</span>}</div></Section>
      {L.revision.length > 0 && <Warn tone="info">ممكن تراجع: {L.revision.join('، ')} — من «تدريب ومراجعة».</Warn>}
    </div>
  </>
}
export const SmartScreens = { 'c-qtypes': () => <QTypes />, 'm-practice': () => <Practice />, 'm-practice-history': () => <PracticeHistory />, 'c-analytics': () => <Analytics />, 'm-learning': () => <MyLearning /> }

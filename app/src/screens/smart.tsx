// Smart competition screens: question-type contracts + bank statistics (staff) and Smart Practice (members).
import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { TopBar } from '../App'
import { Badge, Section, Empty, Warn } from '../ui'
import * as SC from '../engine/smartcomp'
import * as C from '../engine/comp'
import type { Question } from '../types'

const STATUS_AR: Record<SC.ContractStatus, [string, 'ok' | 'warn' | 'mute' | 'err']> = {
  implemented: ['منفذ في الواجهة والتصحيح', 'ok'], engine_only: ['عقد التصحيح منفذ ومختبر — الواجهة مؤجلة', 'warn'], proposed: ['مقترح — محتاج قرار', 'mute'], deferred: ['مؤجل للإنتاج', 'mute'],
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
  const { s } = useStore()
  const pool = useMemo(() => s.questions.filter((q) => !q.archived && !C.questionIssues(q).length), [s.questions])
  const cats = [...new Set(pool.map((q) => q.category ?? 'عام'))]
  const [cat, setCat] = useState<string>('')
  const [i, setI] = useState(0); const [pick, setPick] = useState<string[]>([]); const [shown, setShown] = useState(false); const [ok, setOk] = useState(0); const [done, setDone] = useState(0)
  const list: Question[] = pool.filter((q) => !cat || (q.category ?? 'عام') === cat).slice(0, 10)
  const q = list[i]
  const correct = q && SC.gradeAnswer({ kind: q.type === 'multi' ? 'multi' : q.type === 'tf' ? 'tf' : 'single', correct: q.correct }, { choice: pick })
  return <>
    <TopBar title="تدريب ومراجعة" back sub="من غير توكن ومن غير ترتيب" />
    <div className="scroll-area">
      <Warn tone="info">التدريب منفصل عن المسابقات: مفيش توكن ولا ترتيب، ونتيجتك مش بتتسجل في المحفظة. أي مكافأة للتدريب محتاجة قاعدة توكن منفصلة يعتمدها المسؤول.</Warn>
      <div className="chips" style={{ flexWrap: 'wrap' }}><button className="chip" aria-pressed={!cat} onClick={() => { setCat(''); setI(0); setPick([]); setShown(false) }}>الكل</button>{cats.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => { setCat(c); setI(0); setPick([]); setShown(false) }}>{c}</button>)}</div>
      {!q ? <Empty title={done ? `خلصت التدريب — ${ok} من ${done} صح` : 'مفيش أسئلة تدريب دلوقتي'} text={done ? 'تقدر تعيد أو تختار تصنيف تاني.' : undefined} /> : <div className="card stack" style={{ gap: 8 }} aria-label="سؤال التدريب">
        <span className="tiny mute">سؤال {i + 1} من {list.length}</span>
        <b>{q.text}</b>
        {q.options.map((o) => <button key={o.id} className="chip" style={{ justifyContent: 'flex-start' }} aria-pressed={pick.includes(o.id)} disabled={shown} onClick={() => setPick(q.type === 'multi' ? (pick.includes(o.id) ? pick.filter((x) => x !== o.id) : [...pick, o.id]) : [o.id])}>{o.text}</button>)}
        {!shown ? <button className="btn pri" disabled={!pick.length} onClick={() => { setShown(true); setDone(done + 1); if (correct) setOk(ok + 1) }}>شوف الإجابة</button> : <>
          <div className={'scan-result ' + (correct ? 'ok' : 'err')} role="status"><span className="small">{correct ? 'صح! برافو' : 'مش المرة دي — الإجابة: ' + q.options.filter((o) => q.correct.includes(o.id)).map((o) => o.text).join('، ')}</span></div>
          {q.explanation && <span className="tiny">{q.explanation}{q.ref ? ' — ' + q.ref : ''}</span>}
          <button className="btn sec" onClick={() => { setI(i + 1); setPick([]); setShown(false) }}>السؤال اللي بعده</button>
        </>}
      </div>}
      {done > 0 && <p className="tiny mute" style={{ textAlign: 'center' }}>في الجلسة دي: {ok} صح من {done} — للمراجعة الشخصية بس.</p>}
    </div>
  </>
}
export const SmartScreens = { 'c-qtypes': () => <QTypes />, 'm-practice': () => <Practice /> }

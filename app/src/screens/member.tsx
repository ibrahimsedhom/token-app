import { TodayCompCard } from './compm'
import { LiveCard } from './live'
import { PlanCard } from './plans'
import type React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { KeyRound, Radio, RefreshCw, QrCode, HandCoins, CalendarDays, BookOpen, Flame, Ticket, ChevronLeft, Wifi, WifiOff, Info, CircleCheck, CircleX, Clock3, MapPin, Award, Trophy, Star, Lock, Bell, Languages, Palette, ShieldCheck, Trash2, LogOut, Sparkles, Users, Church } from 'lucide-react'
import { useStore } from '../store'
import { useNav, TopBar } from '../App'
import { useUI, Avatar, Badge, StatusBadge, Bar, Section, Empty, Row, IconTile, Seg, Chips, Stepper, QRGraphic, Switch, Warn, ButtonGroup } from '../ui'
import { OfflineIndicator } from './sync'
import { LogoMark } from '../logo'
import * as R from '../engine/rules'
import * as X from '../engine/exc'
import type { Booking, EventItem, Tx } from '../types'
import { BookFlow, PaymentList, PayInstaForm } from './manage'
import { feature, canOpen } from '../engine/perm'
import { EditImage, GalleryView } from '../imaging'
import { useMedia } from '../media'
import { OrgChip } from '../brand'
import { Img } from '../ui'
import { SectionLoader, useWarm, Spinner } from '../loading'

export function useMember() {
  const { s, today } = useStore()
  const m = s.members.find((x) => x.id === s.userId) ?? s.members[0]
  const w = R.wallet(s.ledger, s.withdrawals, m.id)
  const year = R.yearEarned(s.ledger, m.id, R.serviceYearStart(today))
  const streak = R.streak(m.weeks)
  const cls = s.classes.find((c) => c.id === m.classId)!
  return { m, w, year, streak, cls }
}
export const txLabel = (t: Tx) => t.label ?? (R.ACTIVITY[t.item as keyof typeof R.ACTIVITY]?.label ?? ({ opening: 'رصيد منقول', booking: 'حجز حدث', refund: 'استرداد', withdraw_hold: 'حجز طلب سحب', withdraw_release: 'رجوع توكن طلب السحب', booking_hold: 'توكن محجوزة لحد الاعتماد', booking_release: 'فك حجز التوكن', reversal: 'حركة تصحيح', bible_q: 'الكتاب المقدس' } as Record<string, string>)[t.item] ?? t.item)
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : 'مساء الخير' }

/* ===== Home ===== */
function Home() {
  const { s, today } = useStore(); const nav = useNav()
  const { m, w, streak, cls } = useMember()
  const cyc = R.streakInCycle(streak)
  const cur = m.weeks[m.weeks.length - 1]
  const recent = s.ledger.filter((t) => t.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4)
  const upcomingSessions = s.sessions.filter((x) => x.classId === m.classId && x.status !== 'closed').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 3)
  const evs = s.events.filter((e) => (e.status === 'open' || e.status === 'soon') && (!e.familyId || e.familyId === R.familyOfClass(s, m.classId))).slice(0, 3)
  const weekStart = R.addDays(today.slice(0, 10) + 'T00:00', -((new Date().getDay() + 1) % 7))
  const bibleWeek = s.ledger.filter((t) => t.memberId === m.id && t.item === 'bible' && t.at >= weekStart).reduce((a, t) => a + t.amount, 0)
  const unread = s.notices.filter((x) => x.to === s.userId && !x.read).length
  return (
    <>
      <header className="topbar app-header">
        <button className="row" style={{ border: 0, background: 'none', padding: 0, gap: 10 }} onClick={() => nav.go('m-profile')} aria-label="حسابي">
          <Avatar name={m.name} hue={m.hue} src={m.photo} size={44} />
          <div style={{ textAlign: 'start' }}><div className="tiny mute">{greet()}</div><b style={{ fontSize: 17 }}>{m.name.split(' ')[0]}</b></div>
        </button>
        <span className="grow" />
        <button className="icon-btn" aria-label={`الإشعارات${unread ? `، ${unread} جديدة` : ''}`} onClick={() => nav.go('x-notices')}><Bell size={20} />{unread > 0 && <span className="badge-dot" style={{ top: -4, insetInlineEnd: -4 }}>{unread}</span>}</button>
        <OfflineIndicator />
      </header>
      <div className="scroll-area">
        <div className="wallet">
          <div className="row between" style={{ position: 'relative' }}>
            <span className="sub">رصيدك المتاح</span>
            {streak >= 2 ? <span className="pill"><Flame size={14} /> {streak} أسابيع ورا بعض</span> : null}
          </div>
          <div className="row" style={{ alignItems: 'baseline', gap: 8, marginTop: 6, position: 'relative' }}>
            <span className="amt">{R.n(w.available)}</span><span style={{ fontSize: 15 }}>توكن</span>
          </div>
          <div className="sub" style={{ position: 'relative' }}>تساوي {R.n(w.available)} جنيه</div>
          <div className="split" style={{ position: 'relative' }}>
            <div><b>{R.n(w.reserved)}</b><span>محجوز</span></div>
            <div><b>{R.n(w.spent)}</b><span>مصروف</span></div>
            <div><b>{streak}</b><span>أسابيع ورا بعض</span></div>
          </div>
        </div>

        <div className="row" style={{ gap: 8, marginTop: 14 }}>
          {[{ i: <QrCode size={22} />, t: 'كودي', r: 'm-qr' }, { i: <Ticket size={22} />, t: 'الأحداث', r: 'm-events' }, { i: <HandCoins size={22} />, t: 'سحب', r: 'm-withdraw' }, { i: <Flame size={22} />, t: 'تقدمي', r: 'm-progress' }].filter((q) => canOpen('member', q.r)).map((q) => (
            <button key={q.r} className="card flat grow" style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: '12px 4px', borderRadius: 18 }} onClick={() => nav.go(q.r)}>
              <span style={{ color: 'var(--pri-ink)' }}>{q.i}</span><span className="small" style={{ fontWeight: 600 }}>{q.t}</span>
            </button>
          ))}
        </div>

        {canOpen('member', 'm-live') && <div style={{ marginTop: 12 }}><LiveCard /></div>}
        {canOpen('member', 'm-plans') && <div style={{ marginTop: 12 }}><PlanCard /></div>}
        {canOpen('member', 'm-comp') && <div style={{ marginTop: 12 }}><TodayCompCard /></div>}
        <Section title="سلسلة الحضور" action={<span className="small mute">الأسبوع {Math.min(R.cycleLen(), cyc + (R.weekCounted(cur) ? 0 : 1))} من {R.cycleLen()}</span>}>
          <div className="card">
            <StreakTrack streak={streak} currentCounted={R.weekCounted(cur)} />
            <p className="small mute" style={{ marginTop: 8 }}>{R.weekCounted(cur) ? `الأسبوع ده اتحسب. ${R.cycleLen() - cyc ? `باقي ${R.milestones().find((x) => x > cyc)! - cyc} أسابيع على المكافأة الجاية.` : 'كمّلت الدورة!'}` : `محتاج حضور ${R.weekRequired() - (cur & 1) - ((cur >> 1) & 1) - ((cur >> 2) & 1)} كمان الأسبوع ده علشان يتحسب في السلسلة.`}</p>
          </div>
        </Section>

        <Section title="الأسبوع ده">
          <div className="grid3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
            {[{ k: 1, t: 'العشية' }, { k: 2, t: 'الاجتماع' }, { k: 4, t: 'القداس' }].map((x) => (
              <div key={x.k} className="card flat" style={{ padding: 12, borderRadius: 16, background: cur & x.k ? 'var(--pri-l)' : 'var(--surf)', borderStyle: cur & x.k ? 'solid' : 'dashed' }}>
                {cur & x.k ? <CircleCheck size={18} className="pri" /> : <Clock3 size={18} className="mute" />}
                <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>{x.t}</div>
                <div className="tiny mute">{cur & x.k ? 'حضرت' : 'لسه'}</div>
              </div>
            ))}
          </div>
          {feature('bible') && <BibleCard week={bibleWeek} />}
        </Section>

        <ContentStrip />
        <Section title="أنشطة الكنيسة الجاية">
          <div className="list">
            {upcomingSessions.map((x) => (
              <Row key={x.id} icon={<IconTile tone={x.status === 'open' ? 'gold' : 'pri'}><Church size={20} /></IconTile>} title={x.title} sub={`${R.fmtDate(x.date + 'T00:00', true)}، ${x.start}`} end={x.status === 'open' ? <Badge tone="gold">مفتوحة دلوقتي</Badge> : undefined} />
            ))}
          </div>
        </Section>

        <Section title="رحلات ومؤتمرات" action={<button className="link" onClick={() => nav.go('m-events')}>الكل</button>}>
          <div className="stack">{evs.map((e) => <EventCard key={e.id} e={e} />)}</div>
        </Section>

        <Section title="آخر الحركات" action={<button className="link" onClick={() => nav.go('m-wallet')}>المحفظة</button>}>
          <div className="list">{recent.map((t) => <TxRow key={t.id} t={t} />)}</div>
        </Section>
        <p className="tiny mute" style={{ textAlign: 'center', marginTop: 16 }}>{cls.name} — كنيسة القديسة دميانة بالهرم</p>
      </div>
    </>
  )
}

export function StreakTrack({ streak, currentCounted }: { streak: number; currentCounted: boolean }) {
  const { s } = useStore()
  const cyc = R.streakInCycle(streak); const L = R.cycleLen(); const ms = R.milestones()
  const rewards: Record<number, string> = { [ms[0]]: '+' + s.config.values.streak4, [ms[1]]: '+' + s.config.values.streak8, [ms[2]]: '+' + s.config.values.streak12 }
  const cols = { gridTemplateColumns: `repeat(${L},minmax(0,1fr))` }
  return (
    <div>
      <div className="weeks" style={cols} aria-label={`سلسلة ${streak} أسابيع`}>
        {Array.from({ length: L }, (_, i) => {
          const k = i + 1; const on = k <= cyc; const next = !on && k === cyc + 1 && !currentCounted
          return <div key={k} className={'wk' + (ms.includes(k) ? ' ms' : '') + (on ? ' on' : '') + (next ? ' next' : '')} />
        })}
      </div>
      <div className="weeks" style={{ ...cols, marginTop: 4 }}>{Array.from({ length: L }, (_, i) => <div key={i} className="wkl">{rewards[i + 1] ?? ''}</div>)}</div>
    </div>
  )
}

const BIBLE_QS = [
  { q: 'مين اللي قال «تكلم يا رب لأن عبدك سامع»؟', a: ['صموئيل', 'داود', 'إيليا'], c: 0, ref: '1 صموئيل 3: 10' },
  { q: 'في معجزة الخمس خبزات والسمكتين، كام قفة فضلت من الكسر؟', a: ['7 قفف', '12 قفة', '5 قفف'], c: 1, ref: 'يوحنا 6: 13' },
  { q: 'أول معجزة للرب يسوع كانت فين؟', a: ['كفرناحوم', 'بيت عنيا', 'قانا الجليل'], c: 2, ref: 'يوحنا 2: 11' },
  { q: 'مين اللي طلع على شجرة جميزة علشان يشوف يسوع؟', a: ['زكا', 'نيقوديموس', 'برتيماوس'], c: 0, ref: 'لوقا 19: 4' },
]
function BibleCard({ week }: { week: number }) {
  const st = useStore(); const ui = useUI()
  const d = new Date(); const q = BIBLE_QS[(d.getDate() + d.getMonth()) % BIBLE_QS.length]
  const done = st.s.bibleAnswered.includes(st.s.userId + st.today.slice(0, 10))
  const reading = st.s.content.find((c) => c.kind === 'reading' && c.active)
  const [pick, setPick] = useState<number | null>(null)
  return (
    <div className="card" style={{ marginTop: 10, overflow: 'hidden' }}>
      {reading && <div className="row" style={{ gap: 10, margin: '-16px -16px 12px', padding: 10, background: 'var(--surf2)', borderBottom: '1px solid var(--line)' }}><Img src={reading.image} className="thumb" style={{ width: 64, height: 36 }} /><div className="grow"><div className="tiny mute">قراءة الأسبوع</div><b className="small">{reading.ref ?? reading.title}</b></div></div>}
      <div className="row between"><div className="row"><IconTile tone="gold"><BookOpen size={20} /></IconTile><div><b>سؤال الكتاب المقدس</b><div className="tiny mute">{week} من {st.s.config.bibleWeeklyCap} توكن الأسبوع ده</div></div></div></div>
      <p style={{ marginTop: 12, fontWeight: 600 }}>{q.q}</p>
      <div className="stack" style={{ gap: 8, marginTop: 10 }}>
        {q.a.map((a, i) => {
          const show = done || pick !== null
          const tone = show && i === q.c ? 'var(--ok-l)' : show && pick === i ? 'var(--err-l)' : 'var(--surf)'
          return <button key={i} className="btn sec" disabled={show} style={{ justifyContent: 'flex-start', background: tone, opacity: 1 }} onClick={() => { setPick(i); const r = st.bible(i === q.c); ui.toast(r.msg, r.ok && i === q.c ? 'ok' : 'info') }}>{a}</button>
        })}
      </div>
      {(done || pick !== null) && <p className="tiny mute" style={{ marginTop: 8 }}>{q.ref}. سؤال جديد بكرة.</p>}
    </div>
  )
}

export function TxRow({ t, onClick }: { t: Tx; onClick?: () => void }) {
  const pos = t.amount > 0
  const tone = t.kind === 'hold' ? 'warn' : pos ? 'ok' : 'pri'
  return (
    <Row onClick={onClick} icon={<IconTile tone={tone}>{t.kind === 'hold' ? <Clock3 size={19} /> : pos ? <Sparkles size={19} /> : <Ticket size={19} />}</IconTile>}
      title={<span>{txLabel(t)}{t.reversedBy && <Badge tone="mute">اتعكست</Badge>}</span>} sub={R.fmtDateTime(t.at)}
      end={<span className="num" style={{ fontWeight: 700, color: t.kind === 'hold' ? 'var(--warn)' : pos ? 'var(--ok)' : 'var(--pri-ink)', textDecoration: t.reversedBy ? 'line-through' : undefined }}>{pos ? '+' : '−'}{R.n(Math.abs(t.amount))}</span>} />
  )
}

/* ===== Wallet ===== */
function WalletScreen() {
  const { s } = useStore(); const nav = useNav(); const ui = useUI()
  const { m, w } = useMember()
  const [f, setF] = useState<'all' | 'earn' | 'spend' | 'hold' | 'fix'>('all')
  const all = s.ledger.filter((t) => t.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at))
  const list = all.filter((t) => f === 'all' || (f === 'earn' && (t.kind === 'earn' || t.kind === 'opening')) || (f === 'spend' && (t.kind === 'spend' || t.kind === 'refund')) || (f === 'hold' && (t.kind === 'hold' || t.kind === 'release')) || (f === 'fix' && (t.kind === 'reversal' || !!t.reversedBy)))
  const groups = useMemo(() => { const g: { d: string; items: Tx[] }[] = []; list.slice(0, 60).forEach((t) => { const d = t.at.slice(0, 10); const last = g[g.length - 1]; if (last && last.d === d) last.items.push(t); else g.push({ d, items: [t] }) }); return g }, [list])
  const detail = (t: Tx) => ui.sheet({ title: 'تفاصيل الحركة', body: (
    <div className="stack">
      <div style={{ textAlign: 'center' }}><div className="num" style={{ fontSize: 36, fontWeight: 800, color: t.amount > 0 ? 'var(--ok)' : 'var(--pri-ink)' }}>{t.amount > 0 ? '+' : '−'}{R.n(Math.abs(t.amount))}</div><div className="mute">{txLabel(t)}</div></div>
      <div className="list">
        <Row title="التاريخ" end={<span className="small">{R.fmtDateTime(t.at)}</span>} />
        <Row title="المصدر" end={<span className="small" style={{ maxWidth: 200, textAlign: 'end' }}>{t.source}</span>} />
        <Row title="سجّلها" end={<span className="small">{t.by === 'system' ? 'تلقائي' : s.staff.find((x) => x.id === t.by)?.name ?? (t.by === m.id ? 'إنت' : t.by)}</span>} />
        <Row title="الحالة" end={t.reversedBy ? <Badge tone="mute">اتعكست بحركة تصحيح</Badge> : t.kind === 'hold' ? <Badge tone="warn">محجوزة</Badge> : <Badge tone="ok">مسجلة</Badge>} />
        {t.note && <Row title="ملاحظة" end={<span className="small">{t.note}</span>} />}
      </div>
      <p className="tiny mute">الدفتر ما بيتعدلش. أي تصحيح بيتعمل بحركة عكسية جديدة.</p>
    </div>) })
  return (
    <>
      <TopBar title="المحفظة" />
      <div className="scroll-area">
        <div className="wallet">
          <span className="sub">المتاح</span>
          <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><span className="amt">{R.n(w.available)}</span><span>توكن</span></div>
          <div className="split"><div><b>{R.n(w.reserved)}</b><span>محجوز لطلبات</span></div><div><b>{R.n(w.spent)}</b><span>مصروف</span></div><div><b>{R.n(w.earned)}</b><span>إجمالي اللي كسبته</span></div></div>
        </div>
        {(() => { const pend = s.offlineQueue.filter((q) => q.kind === 'withdraw' && q.memberId === m.id); const pAmt = pend.reduce((a, q) => a + (q.amount ?? 0), 0)
          if (s.online && !pend.length) return null
          return <div className="bal-split" role="group" aria-label="حالة الرصيد">
            <div><b className="num">{R.n(w.available)}</b>{s.online ? 'رصيد مؤكد من السيرفر' : `آخر رصيد مؤكد${s.lastSyncAt ? ' — ' + R.fmtTime(s.lastSyncAt) : ''}`}</div>
            <div><b className="num">{R.n(pAmt)}</b>{pend.length ? `طلبات معلّقة (${pend.length}) — لسه ما اتخصمتش` : 'مفيش طلبات معلّقة'}</div>
            {!s.online && <p className="tiny mute" style={{ gridColumn: '1/-1', margin: 0 }}>من غير نت: التوكن الجديدة اللي اتسجلت ليك بتوصل بعد مزامنة الخادم، والصرف والسحب بيستنوا تأكيد السيرفر.</p>}
          </div> })()}
        <ButtonGroup style={{ marginTop: 12 }} label="إجراءات المحفظة">
          <button className="btn pri" onClick={() => nav.go('m-events')}><Ticket size={18} /> اصرف في رحلة</button>
          {feature('withdraw') && <button className="btn sec" onClick={() => nav.go('m-withdraw')}><HandCoins size={18} /> سحب كاش</button>}
        </ButtonGroup>
        <div className="card tint small" style={{ marginTop: 12, display: 'flex', gap: 10 }}><Info size={18} style={{ flex: 'none' }} className="pri" /><span>التوكن الواحد بجنيه. رصيدك تراكمي، ما بينتهيش ولا بيتصفّر آخر السنة، وما بيتحولش لحد تاني.</span></div>
        <Section title="الحركات">
          <Chips label="فلتر الحركات" value={f} onChange={setF} items={[{ id: 'all', label: 'الكل' }, { id: 'earn', label: 'كسب' }, { id: 'spend', label: 'صرف' }, { id: 'hold', label: 'محجوز' }, { id: 'fix', label: 'تصحيحات' }]} />
          {groups.length === 0 ? <Empty title="مفيش حركات هنا" text="جرّب فلتر تاني" /> : groups.map((g) => (
            <div key={g.d} style={{ marginTop: 10 }}>
              <div className="tiny mute" style={{ margin: '0 4px 6px', fontWeight: 600 }}>{R.fmtDate(g.d + 'T00:00', true)}</div>
              <div className="list">{g.items.map((t) => <TxRow key={t.id} t={t} onClick={() => detail(t)} />)}</div>
            </div>
          ))}
        </Section>
      </div>
    </>
  )
}

/* ===== Withdraw ===== */
function Withdraw() {
  const st = useStore(); const { s, today } = st; const ui = useUI(); const nav = useNav()
  const { m, w } = useMember()
  const [amount, setAmount] = useState(Math.max(s.config.withdrawMin, Math.min(w.available, s.config.withdrawMin)))
  const c = R.withdrawCheck(s, m.id, amount, today)
  const mine = s.withdrawals.filter((x) => x.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at))
  const trips = s.events.filter((e) => e.status === 'open' && (!e.familyId || e.familyId === R.familyOfClass(s, m.classId)))
  const W = { pending: ['warn', 'مستني موافقة الأمين'], approved: ['ok', 'اتوافق عليه'], rejected: ['err', 'اترفض'], cancelled: ['mute', 'اتلغى'] } as const
  const checks = [
    { ok: w.available >= s.config.withdrawMin, t: `رصيدك ${R.n(w.available)} والحد الأدنى ${R.n(s.config.withdrawMin)}` },
    { ok: !c.usedThisQuarter, t: c.usedThisQuarter ? 'استخدمت سحب الربع ده' : 'مرة واحدة كل ربع سنة، ولسه ما سحبتش الربع ده' },
    { ok: !s.config.cashoutPaused, t: s.config.cashoutPaused ? 'السحب الكاش واقف مؤقتًا من الأمين' : 'السحب الكاش متاح' },
  ]
  return (
    <>
      <TopBar title="طلب سحب كاش" back />
      <div className="scroll-area">
        <Section title="الأول: الرحلات المفتوحة">
          <div className="stack">{trips.slice(0, 2).map((e) => <EventCard key={e.id} e={e} compact />)}</div>
        </Section>
        <Section title="شروط السحب">
          <div className="list">{checks.map((x, i) => <Row key={i} icon={x.ok ? <CircleCheck size={20} className="okc" /> : <CircleX size={20} className="errc" />} title={<span className="small" style={{ fontWeight: 500 }}>{x.t}</span>} />)}<Row icon={<Info size={20} className="pri" />} title={<span className="small" style={{ fontWeight: 500 }}>بموافقة أمين الخدمة. التوكن بتتحجز لحد الرد، وبترجع لو الطلب اترفض.</span>} /></div>
        </Section>
        <Section title="المبلغ">
          <div className="card stack" style={{ alignItems: 'center' }}>
            <Stepper label="المبلغ" value={amount} onChange={setAmount} min={s.config.withdrawMin} max={Math.max(s.config.withdrawMin, w.available)} step={50} />
            <div className="small mute">{R.n(amount)} توكن = {R.n(amount)} جنيه</div>
            {!c.ok && <Warn tone="err">{c.reason}</Warn>}
            <button className="btn pri block" disabled={!c.ok} onClick={() => ui.confirm({ title: `تطلب سحب ${R.n(amount)} توكن؟`, body: 'التوكن هتتحجز من رصيدك لحد ما الأمين يرد.', ok: 'ابعت الطلب', onOk: () => { const r = st.requestWithdraw(amount); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>ابعت الطلب</button>
          </div>
        </Section>
        <Section title="طلباتي">
          {mine.length === 0 ? <Empty icon={<HandCoins size={26} />} title="مفيش طلبات لسه" /> : <div className="list">{mine.map((x) => (
            <Row key={x.id} title={<span className="num">{R.n(x.amount)} توكن</span>} sub={R.fmtDateTime(x.at) + (x.reason ? ` — ${x.reason}` : '')}
              end={<div className="row"><Badge tone={W[x.status][0]}>{W[x.status][1]}</Badge>{x.status === 'pending' && <button className="btn sm sec" onClick={() => ui.confirm({ title: 'تلغي الطلب؟', body: 'التوكن هترجع لرصيدك.', ok: 'إلغاء الطلب', danger: true, onOk: () => { const r = st.cancelWithdraw(x.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>إلغاء</button>}</div>} />
          ))}</div>}
        </Section>
        <button className="btn ghost block" onClick={() => nav.go('m-wallet')} style={{ marginTop: 10 }}>ارجع للمحفظة</button>
      </div>
    </>
  )
}

/* ===== QR ===== */
function QRScreen() {
  const { s } = useStore(); const { m, cls } = useMember()
  const [t, setT] = useState(Date.now())
  useEffect(() => { const i = window.setInterval(() => setT(Date.now()), 1000); return () => window.clearInterval(i) }, [])
  const win = R.qrWindow(t, s.config); const code = R.qrCode(m.id, win)
  const left = s.config.qrSeconds - Math.floor((t / 1000) % s.config.qrSeconds)
  const open = s.sessions.find((x) => x.classId === m.classId && x.status === 'open')
  return (
    <div style={{ flex: 1, background: 'linear-gradient(170deg,#5A2139,#2A0F1C)', color: '#fff', minHeight: '100%', paddingBottom: 'calc(var(--nav-h) + 40px)' }}>
      <header className="topbar" style={{ background: 'transparent' }}><h1 style={{ color: '#fff', textAlign: 'center' }}>كود الحضور</h1></header>
      <div style={{ display: 'grid', justifyItems: 'center', gap: 16, padding: '0 20px' }}>
        <div style={{ textAlign: 'center' }}><div style={{ fontSize: 24, fontWeight: 700 }}>{m.name}</div><div style={{ color: '#E9D3DC', fontSize: 14 }}>{cls.name}</div></div>
        <div className="qrbox" style={{ position: 'relative' }}><QRGraphic code={code} size={230} center={<div style={{ background: '#fff', borderRadius: 14, padding: 4 }}><LogoMark size={46} flat /></div>} />{left >= s.config.qrSeconds - 1 && <div role="status" aria-label="بنجدد الكود" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.75)', borderRadius: 'inherit' }}><Spinner size={34} /></div>}</div>
        <div style={{ width: '100%', maxWidth: 270 }}>
          <div className="row between small" style={{ color: '#E9D3DC' }}><span>الكود بيتجدد كل {s.config.qrSeconds} ثانية</span><b className="num" style={{ color: '#F1D49A' }}>0:{String(left).padStart(2, '0')}</b></div>
          <div className="wbar" style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,.15)', marginTop: 6 }}><i style={{ display: 'block', height: '100%', borderRadius: 2, background: '#E3B95C', width: (left / s.config.qrSeconds) * 100 + '%', transition: 'width 1s linear' }} /></div>
        </div>
        <div className="row small" style={{ color: s.online ? '#9FE0C6' : '#F1D49A' }}>{s.online ? <Wifi size={16} /> : <WifiOff size={16} />}{s.online ? 'متصل' : 'من غير نت: الكود شغال، والخادم هيبعت التسجيل بعدين'}</div>
        <div style={{ width: '100%', background: 'rgba(255,255,255,.07)', borderRadius: 18, padding: 14, fontSize: 14, lineHeight: 1.75 }}>
          {open ? <div className="row" style={{ marginBottom: 6, color: '#F1D49A', fontWeight: 600 }}><Clock3 size={16} /> {open.title} مفتوح دلوقتي لحد {open.end}</div> : null}
          ورّي الكود لخادم فصلك وهو هيمسحه. صورة الشاشة مش هتنفع لأن الكود بيتغير.
        </div>
        <p className="tiny" style={{ color: '#C9AFBB', textAlign: 'center' }}>الكود هنا محاكاة للعرض، مش كود حماية حقيقي.</p>
      </div>
    </div>
  )
}

/* ===== Events ===== */
function HeroBg({ refId }: { refId?: string }) {
  const u = useMedia().resolve(refId); if (!u) return null
  return <><img src={u} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /><div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(42,14,27,.95) 10%, rgba(42,14,27,.35))' }} /></>
}
/** readings, competitions and announcements from the service, with images */
function ContentStrip() {
  const { s } = useStore(); const ui = useUI(); const md = useMedia()
  const items = s.content.filter((c) => c.active)
  if (!items.length) return null
  const L = { reading: 'قراءة', competition: 'مسابقة', announcement: 'إعلان' }
  return (
    <Section title="من الخدمة" action={<OrgChipMini />}>
      <div className="h-scroll">{items.map((c) => (
        <button key={c.id} className="card content-card" onClick={() => ui.sheet({ title: c.title, body: <div className="stack">{md.resolve(c.image) && <img src={md.resolve(c.image)} alt="" className="slot-prev cover" style={{ width: '100%' }} />}<Badge tone="gold">{L[c.kind]}</Badge><p className="small" style={{ margin: 0, lineHeight: 1.8 }}>{c.body}</p>{c.ref && <p className="small"><b>{c.ref}</b></p>}{c.date && <p className="tiny mute">لحد {R.fmtDate(c.date)}</p>}</div> })}>
          <Img src={c.image} className="cc-img" fallback={<div className="cc-img" />} />
          <div style={{ padding: '8px 10px' }}><span className="tiny" style={{ color: 'var(--gold-ink)', fontWeight: 600 }}>{L[c.kind]}</span><div className="small" style={{ fontWeight: 600, lineHeight: 1.4 }}>{c.title}</div></div>
        </button>))}
      </div>
    </Section>
  )
}
function OrgChipMini() { const { s } = useStore(); const md = useMedia(); const { m } = useMember(); const f = s.org.families.find((x) => x.id === R.familyOfClass(s, m.classId)); if (!f) return null; const u = md.resolve(f.logo); return u ? <img src={u} alt={f.name} title={f.name} style={{ width: 24, height: 24, borderRadius: '50%' }} /> : null }
export { OrgChip }
export function EventCard({ e, compact }: { e: EventItem; compact?: boolean }) {
  const { s, today } = useStore(); const nav = useNav(); const { m } = useMember()
  const my = s.bookings.find((b) => b.eventId === e.id && b.memberId === m.id && b.status !== 'cancelled')
  const seats = R.seatsInfo(s, e, m.classId)
  const el = X.decide(s, m, e, today).attendance
  const d = R.parseLocal(e.date)
  return (
    <button className="card ev-card" style={{ display: 'block', textAlign: 'start', width: '100%', padding: 0, overflow: 'hidden' }} onClick={() => nav.go('m-event', e.id)}>
      {!compact && <Img src={e.cover} className="ev-cover" style={{ borderRadius: 0, aspectRatio: '21/9' }} />}
      <div style={{ display: 'flex', gap: 12, padding: 14 }}>
      <div style={{ width: 54, height: 60, borderRadius: 16, flex: 'none', display: 'grid', placeItems: 'center', alignContent: 'center', background: my ? 'var(--pri)' : 'var(--pri-l)', color: my ? '#fff' : 'var(--pri-ink)' }}>
        <b className="num" style={{ fontSize: 22, lineHeight: 1 }}>{d.getDate()}</b><span style={{ fontSize: 11 }}>{R.monthName(d.getMonth())}</span>
      </div>
      <div className="grow">
        <div className="row between"><span className="tiny mute">{R.EVENT_TYPE[e.type]}</span>{my ? <StatusBadge s={my.status} /> : e.status === 'soon' ? <Badge tone="mute">الحجز يفتح {R.fmtDate(e.opensAt!)}</Badge> : seats.left === 0 ? <Badge tone="warn">العدد كمل</Badge> : <Badge tone="ok">فاضل {seats.left}</Badge>}</div>
        <div style={{ fontWeight: 700, fontSize: 15.5, marginTop: 2 }}>{e.title}</div>
        {!compact && <div className="small mute">{R.n(e.price)} جنيه — {e.cond.on ? (el.ok ? <span className="okc">مؤهل: {el.text}</span> : <span className="warnc">{el.text}</span>) : 'من غير شرط حضور'}</div>}
      </div>
      </div>
    </button>
  )
}
function Events() {
  const ready = useWarm()
  const { s } = useStore(); const [tab, setTab] = useState<'events' | 'mine' | 'att'>('events'); const [cat, setCat] = useState<'all' | 'trip' | 'conference' | 'summer'>('all')
  const { m } = useMember()
  const evs = s.events.filter((e) => e.status !== 'draft' && e.status !== 'closed' && (cat === 'all' || e.type === cat) && (!e.familyId || e.familyId === R.familyOfClass(s, m.classId)))
  const mine = s.bookings.filter((b) => b.memberId === m.id).sort((a, b) => b.at.localeCompare(a.at))
  return (
    <>
      <TopBar title="الأنشطة" />
      <div className="scroll-area">
        <Seg label="الأنشطة" value={tab} onChange={setTab} items={[{ id: 'events', label: 'الأحداث' }, { id: 'mine', label: 'حجوزاتي' }, { id: 'att', label: 'حضوري' }]} />
        {tab === 'events' && <>
          <div style={{ marginTop: 12 }}><Chips label="نوع الحدث" value={cat} onChange={setCat} items={[{ id: 'all', label: 'الكل' }, { id: 'trip', label: 'رحلات' }, { id: 'conference', label: 'مؤتمرات' }, { id: 'summer', label: 'مصايف' }]} /></div>
          {!ready ? <SectionLoader label="بنحمّل الأحداث" kind="events" rows={2} /> : <div className="stack" style={{ marginTop: 8 }}>{evs.length ? evs.map((e) => <EventCard key={e.id} e={e} />) : <Empty icon={<CalendarDays size={26} />} title="مفيش أحداث من النوع ده دلوقتي" />}</div>}
        </>}
        {tab === 'mine' && <div className="stack" style={{ marginTop: 12 }}>{mine.length ? mine.map((b) => <MyBooking key={b.id} b={b} />) : <Empty icon={<Ticket size={26} />} title="مفيش حجوزات لسه" text="اختار رحلة أو مؤتمر من الأحداث" />}</div>}
        {tab === 'att' && <Progress embedded />}
      </div>
    </>
  )
}
function MyBooking({ b }: { b: Booking }) {
  const { s } = useStore(); const nav = useNav()
  const e = s.events.find((x) => x.id === b.eventId)!
  return (
    <button className="card" style={{ textAlign: 'start', width: '100%' }} onClick={() => nav.go('m-event', e.id)}>
      <div className="row" style={{ gap: 10 }}><Img src={e.cover} className="thumb" /><b className="grow">{e.title}</b><StatusBadge s={b.status} /></div>
      <div className="small mute" style={{ marginTop: 4 }}>
        {b.status === 'waitlisted' ? 'مستني مكان يفضى' : `${R.n(b.tokens)} توكن${b.cashDue ? ` + ${R.n(b.cashDue)} جنيه كاش (اتدفع ${R.n(b.cashPaid)})` : ''}`}
      </div>
      {b.approval === 'pending' && <div className="small" style={{ marginTop: 4, color: 'var(--info)' }}>مستني اعتماد {R.collectorName(s, e, s.members.find((x) => x.id === b.memberId)!.classId)}</div>}
      {b.payments.some((p) => p.status === 'submitted') && <div className="small" style={{ marginTop: 4, color: 'var(--info)' }}>تحويل InstaPay مستني المراجعة</div>}
      {b.payments.some((p) => p.status === 'rejected') && b.cashDue > b.cashPaid && <div className="small errc" style={{ marginTop: 4 }}>تحويل اترفض — افتح الحجز وابعت تاني</div>}
      {(b.status === 'pending_payment' || b.status === 'partially_paid') && b.deadline && b.cashDue - b.cashPaid - R.submittedPaid(b) > 0 && <div className="small warnc" style={{ marginTop: 4 }}>ادفع الباقي {R.n(b.cashDue - b.cashPaid - R.submittedPaid(b))} جنيه قبل {R.fmtDate(b.deadline)}</div>}
    </button>
  )
}
function EventDetail({ param }: { param?: string }) {
  const st = useStore(); const { s, today } = st; const ui = useUI(); const nav = useNav()
  const { m, w } = useMember()
  const e = s.events.find((x) => x.id === param)
  const mine = e ? s.bookings.filter((b) => b.eventId === e.id && b.memberId === m.id) : []
  const my = mine.find((b) => !['cancelled', 'refunded'].includes(b.status)) ?? mine[mine.length - 1]
  const dec = e ? X.decide(s, m, e, today) : undefined
  const min = dec ? dec.effectiveMin : 0
  if (!e || !dec) return <><TopBar title="الحدث" back /><Empty title="الحدث ده مش موجود" /></>
  const seats = R.seatsInfo(s, e, m.classId)
  const el = dec.attendance
  const active = my && my.status !== 'cancelled' && my.status !== 'refunded'
  const full = seats.left <= 0
  const rf = R.refundPctFor(e, today)
  return (
    <>
      <div className="ev-hero" style={{ background: 'linear-gradient(160deg,#86385A,#42162B)', color: '#fff', borderRadius: '0 0 28px 28px', paddingBottom: 22, position: 'relative', overflow: 'hidden' }}>
        <HeroBg refId={e.cover} />
        <header className="topbar" style={{ background: 'transparent' }}><button className="icon-btn plain" style={{ color: '#fff' }} aria-label="رجوع" onClick={nav.back}><ChevronLeft size={22} style={{ transform: 'scaleX(-1)' }} /></button><span className="grow" /></header>
        <div style={{ padding: '0 20px' }}>
          <Badge tone="gold">{R.EVENT_TYPE[e.type]}</Badge>
          <h1 style={{ fontSize: 26, marginTop: 8, color: '#fff' }}>{e.title}</h1>
          <div className="row wrap small" style={{ color: '#E9D3DC', marginTop: 8, gap: 14 }}><span className="row" style={{ gap: 4 }}><CalendarDays size={15} />{R.fmtDate(e.date, true)}{e.endDate ? ` لـ ${R.fmtDate(e.endDate)}` : ''}</span><span className="row" style={{ gap: 4 }}><MapPin size={15} />{e.place}</span>{e.loc?.mapsLink && <a href={e.loc.mapsLink} target="_blank" rel="noreferrer" style={{ color: '#fff', textDecoration: 'underline' }}>افتح المكان في الخرائط</a>}</div>
        </div>
      </div>
      <div className="scroll-area" style={{ paddingTop: 14 }}>
        <p className="small" style={{ lineHeight: 1.8 }}>{e.desc}</p>
        {(e.gallery ?? []).length > 0 && <Section title="صور"><GalleryView refs={e.gallery!} /></Section>}
        <div className="kpis" style={{ marginTop: 12, gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
          <div className="kpi"><div className="v">{R.n(e.price)}</div><div className="l">جنيه للفرد</div></div>
          <div className="kpi"><div className="v">{seats.left}</div><div className="l">{e.quota.on ? `أماكن فاضلة لفصلك (من ${seats.classSeats})` : `أماكن فاضلة من ${e.capacity}`}</div></div>
          <div className="kpi"><div className="v">{R.n(min)}</div><div className="l">{dec.tokenExempt ? 'توكن مطلوب منك (كاش بالكامل)' : `أقل توكن (${e.minPct}%)`}</div></div>
          <div className="kpi"><div className="v" style={{ fontSize: 17 }}>{R.fmtDate(e.deadline)}</div><div className="l">آخر موعد للحجز</div></div>
        </div>
        {dec.tokenExempt && !active && <div className="scan-result ok" style={{ marginTop: 12 }} role="status"><CircleCheck size={20} className="okc" /><div className="small"><b>تقدر تشترك في الرحلة دي بالدفع كاش بالكامل.</b><div className="tiny mute">{R.n(e.price)} جنيه كاش ومن غير توكن.</div></div></div>}
        <Section title="شرط الحضور">
          <div className={'scan-result ' + (el.ok ? 'ok' : 'warn')}>
            {el.ok ? <CircleCheck size={20} className="okc" /> : <Info size={20} className="warnc" />}
            <div className="small">{e.cond.on ? <><b>{el.ok ? 'مؤهل' : 'لسه مش مؤهل'}</b><div>{el.text}</div><div className="tiny mute">بيتحسب من {R.criteriaText(e)} في آخر {e.cond.period === 'custom' ? `${e.cond.customWeeks} أسابيع` : R.PERIOD_LABEL[e.cond.period]}</div></> : el.text}</div>
          </div>
        </Section>
        {active ? (
          <Section title="حجزك">
            <div className="card stack">
              <div className="row between"><StatusBadge s={my.status} />{my.status === 'waitlisted' && <span className="small mute">الترتيب حسب {R.PRIORITY_LABEL[e.priority]}</span>}</div>
              {my.status !== 'waitlisted' && <div className="list">
                <Row title="دفعت بالتوكن" end={<b className="num">{R.n(my.tokens)}</b>} />
                <Row title="المطلوب كاش" end={<b className="num">{R.n(my.cashDue)} جنيه</b>} />
                <Row title="اتدفع كاش" end={<b className="num">{R.n(my.cashPaid)} جنيه</b>} />
                {my.cashDue > my.cashPaid && my.deadline && <Row title="مهلة الدفع" end={<span className="small warnc">{R.fmtDate(my.deadline)}</span>} />}
                <Row title="المسؤول عن الاشتراكات" end={<span className="small">{R.collectorName(s, e, m.classId)}</span>} />
              </div>}
              {my.approval === 'pending' && <Warn tone="info">الحجز مستني اعتماد {R.collectorName(s, e, m.classId)}. هيوصلك إشعار أول ما يتعتمد.</Warn>}
              {my.payments.length > 0 && <><div className="tiny mute" style={{ fontWeight: 600 }}>الدفعات</div><PaymentList b={my} /></>}
              {['pending_payment', 'partially_paid'].includes(my.status) && my.cashDue - my.cashPaid - R.submittedPaid(my) > 0 && e.methods?.instapay !== false && <button className="btn sec" onClick={() => ui.sheet({ title: 'دفع بـ InstaPay', body: <PayInstaForm bookingId={my.id} /> })}>ادفع الباقي بـ InstaPay</button>}
              {['pending_payment', 'partially_paid'].includes(my.status) && my.cashDue - my.cashPaid - R.submittedPaid(my) > 0 && e.methods?.cash !== false && <p className="tiny mute" style={{ margin: 0 }}>أو ادفع كاش لـ{R.collectorName(s, e, m.classId)} وهو يأكّد الاستلام.</p>}
              <div className="tiny mute" style={{ fontWeight: 600 }}>مراحل الحجز</div>
              <ol style={{ margin: 0, paddingInlineStart: 18 }} className="small">{my.history.map((h, i) => <li key={i} style={{ marginBottom: 4 }}><b>{R.STATUS_LABEL[h.status]}</b> — {h.note} <span className="tiny mute">({R.fmtDateTime(h.at)})</span></li>)}</ol>
              {['pending_payment', 'partially_paid', 'confirmed', 'waitlisted'].includes(my.status) && <button className="btn danger" onClick={() => ui.confirm({ title: 'تلغي الحجز؟', danger: true, ok: 'إلغاء الحجز', body: my.status === 'waitlisted' ? 'هتخرج من قايمة الانتظار.' : `فاضل ${rf.days} يوم على الحدث، فحسب الجدول هيرجع ${rf.pct}%: ${R.n(Math.floor(my.tokens * rf.pct / 100))} توكن${my.cashPaid ? ` و${R.n(Math.floor(my.cashPaid * rf.pct / 100))} جنيه` : ''}.`, onOk: () => { const r = st.cancelBooking(my.id); ui.toast(r.msg, r.ok ? 'ok' : 'err') } })}>إلغاء الحجز</button>}
            </div>
          </Section>
        ) : (
          <Section title={full ? 'العدد كمل' : 'احجز'}>
            <div className="card stack" style={{ alignItems: 'stretch' }}>
              {e.status === 'soon' ? <Warn tone="info">الحجز بيفتح {R.fmtDate(e.opensAt!)}.</Warn> : e.status !== 'open' || today > e.deadline ? <Warn tone="info">الحجز مقفول.</Warn> : !el.ok ? <Warn>{el.text}. الحجز هيتفتح لك أول ما توصل للنسبة.</Warn> : <BookFlow key={e.id + (my?.id ?? '')} eventId={e.id} memberId={m.id} />}
            </div>
          </Section>
        )}
        <Section title="جدول الإلغاء والاسترداد">
          <div className="list">{[...e.refund].sort((a, b) => b.daysBefore - a.daysBefore).map((r, i) => <Row key={i} title={<span className="small" style={{ fontWeight: 500 }}>{r.daysBefore ? `قبل الحدث بـ ${r.daysBefore} يوم أو أكتر` : 'أقل من كده'}</span>} end={<b className="small">{r.refundPct ? `يرجع ${r.refundPct}%` : 'مفيش استرداد'}</b>} />)}</div>
          <p className="tiny mute" style={{ marginTop: 6 }}>الجدول بيتطبق على التوكن والكاش مع بعض.</p>
        </Section>
      </div>
    </>
  )
}

/* ===== Progress ===== */
function Progress({ embedded }: { embedded?: boolean }) {
  const { s, today } = useStore(); const { m, streak } = useMember()
  const now = R.parseLocal(today)
  const first = new Date(now.getFullYear(), now.getMonth(), 1)
  const daysIn = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const attDays = new Set(s.ledger.filter((t) => t.memberId === m.id && ['vespers', 'meeting', 'meeting_late', 'liturgy'].includes(t.item) && !t.reversedBy).map((t) => t.at.slice(0, 10)))
  const pct = R.attendancePct(m.weeks, { vespers: true, meeting: true, liturgy: true }, 12)
  const mine = s.ledger.filter((t) => t.memberId === m.id)
  const badges = [
    { t: 'أول حضور بالكود', ok: mine.some((t) => t.item === 'vespers' || t.item === 'liturgy'), i: <QrCode size={22} /> },
    { t: R.ACTIVITY.streak4.label, ok: mine.some((t) => t.item === 'streak4'), i: <Flame size={22} /> },
    { t: R.ACTIVITY.streak8.label, ok: mine.some((t) => t.item === 'streak8'), i: <Flame size={22} /> },
    { t: 'شهر حضور كامل', ok: mine.some((t) => t.item === 'monthly'), i: <Award size={22} /> },
    { t: 'قارئ الكتاب', ok: mine.filter((t) => t.item === 'bible').length >= 8, i: <BookOpen size={22} /> },
    { t: 'مبادرة في الاجتماع', ok: mine.some((t) => t.item === 'initiative'), i: <Sparkles size={22} /> },
    { t: 'خلوة', ok: mine.some((t) => t.item === 'retreat'), i: <Church size={22} /> },
    { t: 'أول رحلة', ok: s.bookings.some((b) => b.memberId === m.id && b.status !== 'waitlisted'), i: <Ticket size={22} /> },
  ]
  const body = (
    <>
      <Section title="رحلتك السنة دي">
        <div className="card stack" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 12 }}><span style={{ width: 46, height: 46, borderRadius: 15, display: 'grid', placeItems: 'center', background: 'color-mix(in srgb,var(--gold) 22%,transparent)', color: 'var(--gold-ink)', flex: 'none' }}><Flame size={22} /></span>
            <div className="grow"><b>{streak ? `${streak} ${streak > 2 && streak < 11 ? 'أسابيع' : 'أسبوع'} ورا بعض` : 'ابدأ سلسلة جديدة الأسبوع ده'}</b><div className="tiny mute">{R.streakInCycle(streak) < R.cycleLen() ? `باقي ${R.milestones().find((x) => x > R.streakInCycle(streak))! - R.streakInCycle(streak)} أسابيع على مكافأة السلسلة الجاية` : 'كمّلت دورة كاملة!'}</div></div></div>
          {feature('badges') && <div className="row wrap" style={{ gap: 6 }}>{badges.filter((b) => b.ok).slice(-3).map((b) => <span key={b.t} className="status-pill" style={{ color: 'var(--gold-ink)' }}>{b.t}</span>)}{!badges.some((b) => b.ok) && <span className="tiny mute">أول شارة مستنياك.</span>}</div>}
          <p className="tiny mute" style={{ margin: 0 }}>كل حضور ليه قيمة. إحنا مش بنقارن حد بحد.</p>
        </div>
      </Section>
      <Section title="السلسلة"><div className="card"><StreakTrack streak={streak} currentCounted={R.weekCounted(m.weeks[m.weeks.length - 1])} /><p className="small mute" style={{ marginTop: 8 }}>الأسبوع بيتحسب لو حضرت {R.weekRequired()} من تلاتة: العشية والاجتماع والقداس. لو السلسلة اتقطعت بتبدأ من الأول، ومفيش توكن بيتخصم.</p></div></Section>
      <Section title={`${R.monthName(now.getMonth())}`} action={<span className="small mute">حضور آخر 12 أسبوع {pct}%</span>}>
        <div className="card">
          <div className="cal">{['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map((d) => <div key={d} className="h">{d}</div>)}
            {Array.from({ length: first.getDay() }, (_, i) => <div key={'e' + i} />)}
            {Array.from({ length: daysIn }, (_, i) => { const ds = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`; return <div key={i} className={'d' + (attDays.has(ds) ? ' att' : '') + (i + 1 === now.getDate() ? ' today' : '')}>{i + 1}</div> })}
          </div>
          <div className="row tiny mute" style={{ marginTop: 10, gap: 14 }}><span className="row" style={{ gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--pri-l)', display: 'inline-block' }} /> يوم حضور</span></div>
        </div>
      </Section>
      <Section title="آخر 12 أسبوع">
        <div className="card"><div className="vbars">{m.weeks.slice(-12).map((b, i) => { const c = (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1); return <div key={i} className="c"><i className={R.weekCounted(b) ? '' : 'g'} style={{ height: Math.max(6, (c / 3) * 120), opacity: c ? 1 : 0.25 }} /><span className="num">{c}/3</span></div> })}</div></div>
      </Section>
      {feature('badges') && <Section title="الشارات">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}>
          {badges.map((b) => <div key={b.t} className="card flat" style={{ padding: 10, textAlign: 'center', opacity: b.ok ? 1 : 0.55 }}><div style={{ width: 44, height: 44, margin: '0 auto', borderRadius: 14, display: 'grid', placeItems: 'center', background: b.ok ? 'color-mix(in srgb,var(--gold) 22%,transparent)' : 'var(--surf2)', color: b.ok ? 'var(--gold-ink)' : 'var(--mute)' }}>{b.ok ? b.i : <Lock size={18} />}</div><div className="tiny" style={{ marginTop: 6, lineHeight: 1.4 }}>{b.t}</div></div>)}
        </div>
      </Section>}
    </>
  )
  if (embedded) return body
  return <><TopBar title="حضوري وتقدمي" back /><div className="scroll-area">{body}</div></>
}

/* ===== Profile ===== */
function Profile() {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav()
  const { m, cls } = useMember()
  const servants = s.staff.filter((x) => x.classId === m.classId)
  const [del, setDel] = useState(false); const [why, setWhy] = useState('')
  return (
    <>
      <TopBar title="حسابي" />
      <div className="scroll-area">
        <div className="card row" style={{ gap: 14 }}><EditImage imgKey={'member:' + m.id} title="صورتي" name={m.name} hue={m.hue}><Avatar name={m.name} hue={m.hue} src={m.photo} size={64} /></EditImage><div><b style={{ fontSize: 18 }}>{m.name}</b><div className="small mute">{cls.name}</div><div className="tiny mute">خدام الفصل: {servants.map((x) => x.name).join(' و')}</div></div></div>
        {!s.config.privacy.memberSelfPhoto && <p className="tiny mute" style={{ marginTop: 8 }}>تغيير الصورة الشخصية من خادم فصلك حسب سياسة الخصوصية.</p>}
        <Section title="البيانات"><div className="list"><Row title="الاسم" end={<span className="small">{m.name}</span>} /><Row title="الفصل" end={<span className="small">{cls.name}</span>} /><Row title="الموبايل" end={<span className="small num ltr">010•••••482</span>} /></div><p className="tiny mute" style={{ marginTop: 6 }}>بنجمع أقل بيانات ممكنة. تعديل البيانات بيتم عن طريق خادم الفصل.</p></Section>
        <Section title="الإشعارات"><div className="list">
          {[['token', 'توكن اتضافت'], ['event', 'حدث جديد'], ['booking', 'حجوزاتي ومواعيد الدفع'], ['withdraw', 'رد على طلب السحب'], ['streak', 'تذكير لطيف بالسلسلة']].map(([k, l]) => <Row key={k} icon={<IconTile><Bell size={18} /></IconTile>} title={l} end={<Switch label={l} on={s.prefs.notify[k] !== false} onChange={(v) => st.setPrefs({ notify: { ...s.prefs.notify, [k]: v } })} />} />)}
        </div><p className="tiny mute" style={{ marginTop: 6 }}>مفيش رسايل غياب أوتوماتيك. الافتقاد بيكون من خادم فصلك بنفسه.</p></Section>
        <Section title="اللغة والمظهر"><div className="list">
          <Row icon={<IconTile><Languages size={18} /></IconTile>} title="اللغة" sub="الإنجليزي جاي في نسخة بعد كده" end={<Badge tone="pri">العربية</Badge>} />
          <div className="li" style={{ display: 'block' }}><div className="row" style={{ marginBottom: 10 }}><IconTile><Palette size={18} /></IconTile><div className="t">المظهر</div></div><Seg label="المظهر" value={s.prefs.theme} onChange={(v) => st.setPrefs({ theme: v })} items={[{ id: 'light', label: 'فاتح' }, { id: 'dark', label: 'غامق' }, { id: 'system', label: 'زي الجهاز' }]} /></div>
        </div></Section>
        <Section title="الخصوصية"><div className="list">
          <Row icon={<IconTile tone="ok"><ShieldCheck size={18} /></IconTile>} title="مين بيشوف بياناتي؟" sub="خدام فصلك وأمين الخدمة بس. رصيدك وترتيبك مش ظاهرين لحد من المخدومين." />
          <Row icon={<IconTile tone="err"><Trash2 size={18} /></IconTile>} title="طلب حذف الحساب" sub={m.deletionRequested ? 'الطلب عند المسؤول عن أسرتك للمراجعة' : 'بيتراجع من المسؤول — رصيدك مش بيتلغي تلقائي'} onClick={m.deletionRequested ? undefined : () => setDel(!del)} />
          {del && !m.deletionRequested && <div className="card stack" style={{ margin: 8 }}>
            <p className="small">طلب الحذف بيروح للمسؤول عن أسرتك. لو اتوافق عليه، بياناتك الشخصية بتتخفي وسجل التوكن بيفضل محفوظ. رصيدك مش بيتلغي تلقائي — التسوية حسب سياسة الكنيسة.</p>
            <label className="field"><span className="label">السبب</span><textarea id="dl-r" className="input" rows={2} value={why} onChange={(e) => setWhy(e.target.value)} /></label>
            <button className="btn danger" onClick={() => { const r = st.requestDeletion(why); ui.toast(r.msg); if (r.ok) setDel(false) }}>ابعت طلب الحذف</button>
          </div>}
        </div></Section>
        <div className="stack" style={{ marginTop: 18 }}>
          <button className="btn sec" onClick={() => nav.go('m-plans')}><BookOpen size={18} /> خطط القراءة</button>
          <button className="btn sec" onClick={() => nav.go('m-live')}><Radio size={18} /> المسابقات المباشرة</button>
          <button className="btn sec" onClick={() => nav.go('m-practice')}><BookOpen size={18} /> تدريب ومراجعة (من غير توكن)</button>
          <button className="btn sec" onClick={() => nav.go('m-learning')}><BookOpen size={18} /> تقدّمي في التعلّم</button>
          <button className="btn sec" onClick={() => nav.go('x-address')}><MapPin size={18} /> عنواني</button>
          <button className="btn sec" onClick={() => nav.go('x-consent')}>موافقات الواتساب</button>
          <button className="btn sec" onClick={() => nav.go('x-devices')}><Bell size={18} /> الإشعارات والأجهزة</button>
          <button className="btn sec" onClick={() => nav.go('x-updates')}><RefreshCw size={18} /> تحديث التطبيق</button>
          <button className="btn sec" onClick={() => nav.go('x-password')}><KeyRound size={18} /> تغيير كلمة السر</button>
          <button className="btn sec" onClick={() => nav.go('x-docs')}><Info size={18} /> عن النموذج</button>
          <button className="btn danger" onClick={() => ui.confirm({ title: 'تخرج من الحساب؟', ok: 'خروج', danger: true, onOk: () => { st.setPrefs({ loggedIn: false }) } })}><LogOut size={18} /> تسجيل خروج</button>
        </div>
      </div>
    </>
  )
}

export const MemberScreens = {
  'm-home': () => <Home />, 'm-wallet': () => <WalletScreen />, 'm-withdraw': () => <Withdraw />, 'm-qr': () => <QRScreen />,
  'm-events': () => <Events />, 'm-event': ({ param }: { param?: string }) => <EventDetail param={param} />, 'm-progress': () => <Progress />, 'm-profile': () => <Profile />,
}
export { Trophy, Users }

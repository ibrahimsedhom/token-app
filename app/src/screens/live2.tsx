/* 0.16 TOKEN Live rooms: room code + QR + join link, host lobby and control centre, participant lobby,
   join by code, and the projector / big-screen mode. Everything runs on the existing engine (engine/live.ts)
   and the existing run lifecycle; multi-device participation is a local simulation in the prototype. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Users, Copy, Lock, Unlock, Monitor, Maximize2, X, UserMinus, Wifi, WifiOff, CheckCircle2, Circle, Volume2, VolumeX, LogOut, QrCode, KeyRound, AlertTriangle, Timer, Radio, Hash } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Warn, Badge, Seg, Switch, Field, Avatar, Empty } from '../ui'
import { AsyncButton } from '../loading'
import * as L from '../engine/live'
import * as QT from '../engine/qtypes'
import { qrMatrix, qrPath } from '../engine/qr'
import { hasPerm } from '../store-comp'
import { sound } from '../sound'
import { useMedia } from '../media'
import type { LiveComp, State } from '../types'

export function useTick(ms = 250) { const [, setN] = useState(0); useEffect(() => { const h = setInterval(() => setN((x) => x + 1), ms); return () => clearInterval(h) }, [ms]) }
const sec = (ms: number) => Math.max(0, Math.ceil(ms / 1000))
const mmss = (ms: number) => { const s = sec(ms); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }
export const ShapeIc = ({ k, size = 22 }: { k: number; size?: number }) => { const sh = L.SHAPES[k % 4]; return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="lv-shape">{sh === 'triangle' ? <polygon points="12,3 22,20 2,20" /> : sh === 'diamond' ? <polygon points="12,2 22,12 12,22 2,12" /> : sh === 'circle' ? <circle cx="12" cy="12" r="10" /> : <rect x="3" y="3" width="18" height="18" rx="2" />}</svg> }

/* ---------- room code, QR and link ---------- */
export function RoomQR({ text, size = 168, label = 'QR للانضمام للغرفة' }: { text: string; size?: number; label?: string }) {
  const m = useMemo(() => qrMatrix(text), [text]); const n = m.length + 8
  return <svg className="lv-qr" width={size} height={size} viewBox={`0 0 ${n} ${n}`} role="img" aria-label={label} shapeRendering="crispEdges"><rect width={n} height={n} fill="#fff" /><path d={qrPath(m)} fill="#1F0E16" /></svg>
}
export function RoomCode({ code, big }: { code: string; big?: boolean }) {
  return <div className={'lv-code' + (big ? ' big' : '')} aria-label={'كود الغرفة ' + code.split('').join(' ')} dir="ltr"><span>{code.slice(0, 3)}</span><span>{code.slice(3)}</span></div>
}
function copyText(t: string) { try { void navigator.clipboard?.writeText(t); return true } catch { return false } }

/* ---------- host lobby (waiting room for the host) ---------- */
export function HostLobby({ c }: { c: LiveComp }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const cover = useCover(c)
  const canHost = hasPerm(s, 'comp.host')
  const seeNames = canHost || hasPerm(s, 'comp.results') || hasPerm(s, 'comp.manage')
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const code = c.room?.code
  const real = joins.filter((j) => !j.sim)
  const ready = joins.filter((j) => j.sim || j.ready).length
  const offline = real.filter((j) => j.offline).length
  const t = (r: { ok: boolean; msg: string }) => ui.toast(r.msg, r.ok ? 'ok' : 'err')
  const kick = (memberId: string, name: string) => { let why = ''; ui.sheet({ title: 'استبعاد ' + name, body: <div className="stack"><p className="small">المشارك هيخرج من الغرفة ومش هيقدر يرجع للمسابقة دي. السبب بيتسجل.</p><Field label="السبب" id="lv-kick-why"><input id="lv-kick-why" className="input" onChange={(e) => { why = e.target.value }} /></Field><button className="btn danger block" onClick={() => { const r = st.kickLive(c.id, memberId, why); t(r); if (r.ok) ui.closeSheet() }}><UserMinus size={18} /> استبعد</button></div> }) }
  const [cap, setCap] = useState(String(c.room?.capacity ?? ''))
  return (
    <div className="stack lv-lobby">
      {!s.online && (c.runMode ?? 'online') !== 'offline' && <div className="card warn-card small" role="alert">من غير نت: المسابقة الجماعية محتاجة نت أو شبكة محلية مشتركة. في النموذج الغرفة شغالة على نفس الجهاز بس (محاكاة).</div>}
      <div className="lv-hero" style={cover}><div className="grow"><span className="tiny">غرفة الانتظار</span><b>{c.title}</b><span className="tiny">{c.questions.length} سؤال · {c.timeSec} ثانية · {c.mode === 'host' ? 'بالمضيف' : 'تلقائي'}</span></div><Radio size={28} /></div>
      {code ? <div className="card lv-join-card">
        <div className="stack" style={{ gap: 6, alignItems: 'center' }}><span className="tiny mute">كود الغرفة</span><RoomCode code={code} big /><span className="tiny mute">من «المسابقات المباشرة» ← «ادخل بكود الغرفة»</span></div>
        <RoomQR text={L.joinLink(code)} />
        <div className="btn-group" style={{ width: '100%' }}>
          <button className="btn sec" onClick={() => ui.toast(copyText(L.joinLink(code)) ? 'رابط المشاركة اتنسخ' : L.joinLink(code), 'ok')}><Copy size={18} /> انسخ رابط المشاركة</button>
          <button className="btn sec" onClick={() => nav.go('c-live-screen', c.id)}><Monitor size={18} /> شاشة العرض</button>
        </div>
        <p className="tiny mute" style={{ margin: 0 }}>الكود بيوصّل للغرفة بس — الدخول بعد التحقق من الحساب والفصل والخدمة.</p>
      </div> : <Warn tone="info">الكود بيظهر أول ما غرفة الانتظار تتفتح أو المسابقة تتجدول.</Warn>}
      <div className="lv-stats" aria-label="حالة الغرفة">
        <div><b className="num">{joins.length}</b><span>في الغرفة</span></div>
        <div><b className="num">{ready}</b><span>جاهزين</span></div>
        <div><b className="num">{offline}</b><span>من غير اتصال</span></div>
        <div><b className="num">{c.room?.capacity ?? '∞'}</b><span>أقصى عدد</span></div>
      </div>
      {canHost && <Section title="إعدادات الغرفة"><div className="list">
        <div className="li"><div className="grow"><div className="t">{c.room?.locked ? 'الغرفة مقفولة' : 'الغرفة مفتوحة'}</div><div className="s">المقفولة مبتقبلش دخول جديد</div></div><Switch label="قفل الغرفة" on={!!c.room?.locked} onChange={(v) => t(st.setRoom(c.id, { locked: v }))} /></div>
        <div className="li"><div className="grow"><div className="t">الدخول المتأخر</div><div className="s">بعد البداية من السؤال الحالي</div></div><Switch label="السماح بالدخول المتأخر" on={c.lateJoin} onChange={(v) => t(st.setRoom(c.id, { lateJoin: v }))} /></div>
        <div className="li"><div className="grow"><div className="t">أقصى عدد مشاركين</div><div className="s">فاضي = من غير حد</div></div><input className="input num" style={{ width: 84 }} inputMode="numeric" aria-label="أقصى عدد مشاركين" value={cap} onChange={(e) => setCap(e.target.value.replace(/\D/g, ''))} onBlur={() => t(st.setRoom(c.id, { capacity: Number(cap || 0) }))} /></div>
        <div className="li" style={{ flexWrap: 'wrap' }}><div className="grow"><div className="t">المشاركين بيشوفوا</div><div className="s">خصوصية المخدومين على الشاشات</div></div><Seg label="المشاركين بيشوفوا" value={c.room?.showNames ?? 'first'} onChange={(v) => t(st.setRoom(c.id, { showNames: v }))} items={[{ id: 'first', label: 'الاسم الأول' }, { id: 'count', label: 'العدد بس' }]} /></div>
      </div></Section>}
      <Section title={`المشاركين (${joins.length})`}>
        {!seeNames ? <span className="tiny mute">الأسماء مخفية — صلاحيتك على النتايج المجمّعة بس.</span> : joins.length ? <div className="lv-people">{joins.map((j) => { const m = s.members.find((x) => x.id === j.memberId); const name = j.sim ? j.name ?? 'مشارك تجريبي' : m?.name ?? j.memberId
          return <div key={j.memberId} className="lv-person">
            <Avatar name={name} hue={m?.hue ?? 30} src={j.sim ? undefined : m?.photo} size={40} />
            <div className="grow" style={{ minWidth: 0 }}><b className="small">{name}</b><span className="tiny" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{j.sim ? <Badge tone="mute">تجريبي</Badge> : j.offline ? <><WifiOff size={12} className="errc" /> من غير اتصال</> : <><Wifi size={12} className="okc" /> متصل</>} · {j.sim || j.ready ? <><CheckCircle2 size={12} className="okc" /> جاهز</> : <><Circle size={12} /> مش جاهز</>}</span></div>
            {canHost && <button className="icon-btn plain" aria-label={'استبعاد ' + name} onClick={() => kick(j.memberId, name)}><UserMinus size={18} /></button>}
          </div> })}</div> : <Empty icon={<Users size={26} />} title="مفيش حد في الغرفة لسه" text="شارك الكود أو الرابط، أو ضيف مشاركين تجريبيين للمراجعة" />}
      </Section>
      {(c.room?.kicked ?? []).length > 0 && <Section title="اللي اتشالوا"><div className="list">{c.room!.kicked!.map((k) => <div key={k.memberId} className="li"><div className="grow"><div className="t">{s.members.find((m) => m.id === k.memberId)?.name ?? k.memberId}</div><div className="s">{k.reason} · {k.at.replace('T', ' ').slice(0, 16)}</div></div></div>)}</div></Section>}
    </div>
  )
}

/** competition cover behind the room header (built-in art only in the prototype) */
function useCover(c: LiveComp) { const md = useMedia(); const src = md.resolve(c.cover); return src ? { backgroundImage: `linear-gradient(90deg, rgba(58,20,38,.92), rgba(58,20,38,.55)), url("${src}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined }

/* ---------- host control centre while running ---------- */
export function HostControl({ c, p }: { c: LiveComp; p: L.Proj }) {
  const { s } = useStore()
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const q = p.idx >= 0 ? c.questions[p.idx] : undefined
  const answered = q && p.phase === 'question' ? L.answeredNow(s, c, p.idx, p.qElapsed) : q ? L.distribution(s, c, p.idx).reduce((a, x) => a + x.n, 0) : 0
  const closed = ['reveal', 'host', 'transition'].includes(p.phase)
  const offline = joins.filter((j) => !j.sim && j.offline).length
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="lv-progress" aria-label={`سؤال ${p.idx + 1} من ${c.questions.length}`}>{c.questions.map((_, i) => <i key={i} className={i < p.idx ? 'done' : i === p.idx ? 'now' : ''} />)}</div>
      <div className="lv-stats" aria-label="لوحة المضيف">
        <div><b className="num">{p.phase === 'question' ? sec(p.left) : '—'}</b><span>ثانية باقية</span></div>
        <div><b className="num">{joins.length}</b><span>مشارك</span></div>
        <div><b className="num">{answered}</b><span>جاوبوا</span></div>
        <div><b className="num">{Math.max(0, joins.length - answered)}</b><span>لسه</span></div>
      </div>
      {offline > 0 && <Warn tone="info">{offline} مشارك من غير اتصال (محاكاة) — هيكمّلوا من السؤال الحالي لما يرجعوا.</Warn>}
      {q && closed && QT.isScored(q) && <Distribution c={c} idx={p.idx} />}
    </div>
  )
}
export function Distribution({ c, idx, big }: { c: LiveComp; idx: number; big?: boolean }) {
  const { s } = useStore(); const d = L.distribution(s, c, idx); const max = Math.max(1, ...d.map((x) => x.n))
  return <div className={'lv-dist' + (big ? ' big' : '')} aria-label="توزيع الإجابات بعد قفل السؤال">{d.map((x, k) => <div key={x.id} className={`lv-dcol a${k % 4}` + (x.correct ? ' ok' : '')}><span className="num">{x.n}</span><i style={{ height: `${Math.round((x.n / max) * 100)}%` }} /><span className="lab"><ShapeIc k={k} size={14} />{x.correct && <CheckCircle2 size={14} />}</span></div>)}</div>
}

/* ---------- participant lobby ---------- */
export function ParticipantLobby({ c, p }: { c: LiveComp; p: L.Proj }) {
  const st = useStore(); const { s } = st; const ui = useUI(); const nav = useNav(); const cover = useCover(c)
  const me = s.members.find((m) => m.id === s.userId)
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const mine = joins.find((j) => j.memberId === s.userId)
  const others = joins.filter((j) => j.memberId !== s.userId)
  const hostName = s.staff.find((x) => x.id === c.owner)?.name ?? '—'
  const prefs = s.soundPrefs[s.userId] ?? s.config.soundDefaults
  const lastN = useRef(joins.length)
  useEffect(() => { if (joins.length > lastN.current) sound.play('live_join'); lastN.current = joins.length })
  const msgs = ['جهّز نفسك — ركّز واقرا السؤال للآخر', 'المهم المشاركة والفرحة مع أصحابك', 'كل إجابة صح بتقرّبك أكتر', 'افتكر: السرعة مهمة بس الصح أهم']
  const msg = msgs[Math.floor(Date.now() / 6000) % msgs.length]
  const ready = joins.filter((j) => j.ready).length
  const showNames = (c.room?.showNames ?? 'first') === 'first'
  const soon = p.left > 0 && p.left <= 10_000
  return (
    <div className="stack lv-plobby lv-premium">
      <div className="lvp-hero" style={cover}>
        <div className="lvp-top"><span className="lvp-live"><i aria-hidden="true" />غرفة الانتظار مفتوحة</span>{c.room?.code && <span className="lvp-code" dir="ltr" aria-label={'كود الغرفة ' + c.room.code}>{c.room.code.slice(0, 3)} {c.room.code.slice(3)}</span>}</div>
        <b className="lvp-title">{c.title}</b>
        <span className="lvp-meta">{c.questions.length} سؤال · {c.timeSec} ثانية لكل سؤال{c.teams?.length ? ' · فرق' : ''}</span>
        <div className="lvp-host"><Avatar name={hostName} hue={s.staff.find((x) => x.id === c.owner)?.hue ?? 20} size={28} /><span>المضيف: {hostName}</span></div>
      </div>
      <div className="lvp-stage" aria-live="polite">
        <div className={'lvp-orbit' + (soon ? ' soon' : '')} aria-hidden="true"><i /><i /><i /></div>
        <div className="lvp-center">{soon ? <><b className="lvp-count num">{Math.ceil(p.left / 1000)}</b><span>إنت في غرفة الانتظار — استعد!</span></> : <><Users size={28} /><b>إنت في غرفة الانتظار</b></>}</div>
        <span className="lvp-when">{p.left > 0 ? `البداية بعد ${mmss(p.left)}` : c.mode === 'host' ? 'مستنيين المضيف يبدأ' : 'هنبدأ حالًا'}</span>
      </div>
      <div className="lvp-stats" role="group" aria-label="إحصائيات الغرفة"><span><b className="num">{joins.length}</b> مشارك</span><span><b className="num">{ready}</b> جاهز</span><span><b className="num">{joins.filter((j) => j.offline).length}</b> من غير اتصال</span></div>
      <div className={'lvp-me' + (mine?.ready ? ' is-ready' : '')}>
        <Avatar name={me?.name ?? ''} hue={me?.hue ?? 0} src={me?.photo} size={48} />
        <div className="grow" style={{ minWidth: 0 }}><b>{me?.name}</b><div className="tiny">{mine?.ready ? 'إنت جاهز — استنى البداية' : 'دوس «أنا جاهز» لما تكون مستعد'}</div></div>
        <AsyncButton className={'btn ' + (mine?.ready ? 'sec' : 'pri')} busy="لحظة" delay={150} okSound={false} onRun={() => st.setLiveReady(c.id, !mine?.ready)}>{mine?.ready ? <><CheckCircle2 size={18} /> جاهز</> : 'أنا جاهز'}</AsyncButton>
      </div>
      {showNames ? <div className="lvp-people" aria-label="المشاركين">{others.slice(0, 24).map((j) => { const nm = j.sim ? (j.name ?? 'مشارك تجريبي') : L.firstName(s.members.find((m) => m.id === j.memberId)?.name ?? ''); const hue = j.sim ? 40 : s.members.find((m) => m.id === j.memberId)?.hue ?? 200
          return <div key={j.memberId} className={'lvp-p' + (j.sim ? ' sim' : '') + (j.ready ? ' ready' : '')}><span className="lvp-av"><Avatar name={nm} hue={hue} size={40} />{j.ready && <CheckCircle2 size={16} className="lvp-tick" aria-label="جاهز" />}<i className={'lvp-dot' + (j.offline ? ' off' : '')} aria-label={j.offline ? 'من غير اتصال' : 'متصل'} /></span><span className="lvp-n">{nm}</span>{j.sim && <span className="lvp-sim">تجريبي</span>}</div> })}
          {others.length > 24 && <div className="lvp-p more"><b>+{others.length - 24}</b></div>}
          {others.length === 0 && <p className="small mute" style={{ gridColumn: '1/-1', textAlign: 'center' }}>إنت أول واحد هنا — أصحابك جايين</p>}</div>
        : <p className="small mute" style={{ textAlign: 'center' }}>{others.length} مشارك تاني في الغرفة (الأسماء مخفية)</p>}
      <div className="lvp-msg" key={msg}>{msg}</div>
      <div className="btn-group">
        <button className="btn sec" onClick={() => st.setSoundPrefs({ ...prefs, live: prefs.live === false })} aria-pressed={prefs.live !== false}>{prefs.live !== false ? <><Volume2 size={18} /> الصوت شغال</> : <><VolumeX size={18} /> الصوت مقفول</>}</button>
        <button className="btn sec" onClick={() => ui.confirm({ title: 'تخرج من الغرفة؟', body: 'تقدر ترجع تاني قبل البداية.', ok: 'اخرج', danger: true, onOk: () => { const r = st.leaveLive(c.id); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go('m-live') } })}><LogOut size={18} /> اخرج من الغرفة</button>
      </div>
      <p className="tiny mute" style={{ textAlign: 'center' }}>المشاركين اللي عليهم «تجريبي» بيانات محاكاة. في النموذج، المشاركة من أكتر من جهاز محاكاة محلية على نفس الجهاز — مفيش اتصال حقيقي بين الأجهزة.</p>
    </div>
  )
}

/* ---------- join by code / link / QR ---------- */
const REASON_IC: Record<string, ReactNode> = { invalid: <Hash size={22} />, notfound: <AlertTriangle size={22} />, full: <Users size={22} />, locked: <Lock size={22} />, closed: <X size={22} />, ended: <Timer size={22} />, started: <Timer size={22} />, ineligible: <AlertTriangle size={22} />, kicked: <UserMinus size={22} />, notopen: <Timer size={22} /> }
export function JoinByCode({ param }: { param?: string }) {
  const st = useStore(); const nav = useNav(); const ui = useUI()
  const [code, setCode] = useState((param ?? '').replace(/\D/g, '').slice(0, 6))
  const [err, setErr] = useState<{ msg: string; reason?: string } | null>(null)
  const go = () => { const r = st.joinByCode(code); if (r.ok) { sound.play('live_join'); ui.toast(r.msg, 'ok'); nav.go('m-live', r.data.id) } else { setErr({ msg: r.msg, reason: r.data?.reason }); sound.play('error') } }
  return (<><TopBar title="الدخول بكود الغرفة" back />
    <div className="scroll-area stack">
      <div className="lv-center" style={{ minHeight: 0 }}><KeyRound size={36} className="gold" /><b>اكتب كود الغرفة</b><span className="tiny mute">6 أرقام ظاهرين على شاشة المضيف أو شاشة العرض</span></div>
      <input className="input lv-code-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={7} aria-label="كود الغرفة" placeholder="000 000" value={code.length > 3 ? code.slice(0, 3) + ' ' + code.slice(3) : code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setErr(null) }} onKeyDown={(e) => { if (e.key === 'Enter' && code.length === 6) go() }} />
      {err && <div className="lv-joinerr" role="alert">{REASON_IC[err.reason ?? 'notfound']}<span>{err.msg}</span></div>}
      <button className="btn pri block" disabled={code.length !== 6} onClick={go}>ادخل الغرفة</button>
      <button className="btn sec block" onClick={() => ui.sheet({ title: 'امسح QR الغرفة', body: <div className="stack"><div className="lv-scan" aria-hidden="true"><QrCode size={64} /></div><p className="small">في النموذج الكاميرا مش متاحة. على الموبايل الحقيقي بتوجّه الكاميرا لـ QR الغرفة فيفتح الرابط ويملأ الكود لوحده.</p><p className="tiny mute">لو معاك الرابط افتحه، أو اكتب الأرقام اللي تحت الـ QR.</p></div> })}><QrCode size={18} /> امسح QR الغرفة (محاكاة)</button>
      <p className="tiny mute" style={{ textAlign: 'center' }}>الكود بيوصّلك للغرفة بس — بنتأكد إنك مخدوم في الفصل أو الخدمة المشاركة قبل ما تدخل.</p>
    </div></>)
}

/* ---------- projector / big screen ---------- */
export function Projector({ param }: { param?: string }) {
  const { s } = useStore(); const nav = useNav(); useTick(250)
  const c = s.live.find((x) => x.id === param)
  useEffect(() => { sound.setRoom(c?.sound !== false); return () => sound.setRoom(true) }, [c?.sound])
  const last = useRef('')
  const now = L.clockNow(s); const p = c ? L.project(c, now) : null
  useEffect(() => { if (!c || !p) return; const k = p.phase + p.idx; if (k !== last.current) { if (p.phase === 'countdown') sound.play('live_start'); if (p.phase === 'question' && p.idx > 0) sound.play('live_next'); if (p.phase === 'reveal') sound.play('live_timeup'); if (['finished', 'published'].includes(c.status) && last.current) sound.play('live_end'); last.current = k } })
  if (!c || !p) return <div className="proj"><div className="proj-mid"><b>المسابقة مش موجودة</b><button className="btn sec" onClick={() => nav.back()}>رجوع</button></div></div>
  const joins = s.liveJoins.filter((j) => j.compId === c.id)
  const code = c.room?.code
  const names = (c.room?.showNames ?? 'first') === 'first'
  const q = p.idx >= 0 ? c.questions[p.idx] : undefined
  const fs = () => { try { const el = document.documentElement; if (document.fullscreenElement) void document.exitFullscreen(); else void el.requestFullscreen?.() } catch { /* not supported */ } }
  let body: ReactNode
  if (c.status === 'cancelled') body = <div className="proj-mid"><b>المسابقة اتلغت</b></div>
  else if (c.status === 'published' || c.status === 'finished') {
    const winners = (c.results ?? []).filter((r) => !r.sim && r.winner)
    body = <div className="proj-mid"><span className="proj-trophy" aria-hidden="true">🏆</span><b>{c.status === 'finished' ? 'المسابقة خلصت — النتايج بتتراجع' : 'النتايج اتعلنت'}</b>
      {c.status === 'published' && c.winnersPublic && winners.length ? <div className="proj-names">{winners.map((w) => <span key={w.memberId}>{L.firstName(w.name)}</span>)}</div> : <span className="small">كل واحد شاف نتيجته على موبايله. شكرًا لكل المشاركين!</span>}
      {!reduced() && c.status === 'published' && <div className="proj-cf" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} className={'c' + (i % 4)} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.25}s` }} />)}</div>}</div>
  }
  else if (p.phase === 'before' || p.phase === 'waiting') { const ready = joins.filter((j) => j.ready).length
    body = <div className="proj-lobby">
    <div className="proj-join">{code ? <><span className="lvp-live"><i aria-hidden="true" />الغرفة مفتوحة</span><span>ادخل بالكود</span><RoomCode code={code} big /><RoomQR text={L.joinLink(code)} size={220} /></> : <span>الكود بيظهر لما الغرفة تتفتح</span>}</div>
    <div className="proj-people"><div className="proj-stats"><span><b className="num">{joins.length}</b> مشارك</span><span><b className="num">{ready}</b> جاهز</span></div>
      {names && <div className="proj-names">{joins.slice(0, 40).map((j) => <span key={j.memberId} className={(j.sim ? 'sim' : '') + (j.ready ? ' ready' : '')}>{j.sim ? (j.name ?? 'مشارك تجريبي') : L.firstName(s.members.find((m) => m.id === j.memberId)?.name ?? '')}{j.sim ? ' · تجريبي' : ''}</span>)}</div>}
      <div className="proj-wait"><span className="lv-wait" aria-hidden="true"><i /><i /><i /></span><span className="small">{p.phase === 'before' ? `الغرفة بتفتح بعد ${mmss(p.left - c.waitMin * 60000)}` : p.left > 0 ? `البداية بعد ${mmss(p.left)}` : 'مستنيين المضيف يبدأ'}</span></div></div></div> }
  else if (p.phase === 'countdown') body = <div className="proj-mid"><span className="proj-count" aria-live="assertive">{sec(p.left)}</span><b>استعدوا!</b></div>
  else if (p.phase === 'done') body = <div className="proj-mid"><b>بنصحح…</b></div>
  else if (q) {
    const closed = p.phase !== 'question'
    body = <div className="proj-q">
      <div className="proj-top"><span>سؤال {p.idx + 1} من {c.questions.length}</span>{p.phase === 'question' ? <span className="proj-timer num">{sec(p.left)}</span> : <span>{c.run?.skips[p.idx] ? 'السؤال اتلغى' : 'الإجابات اتقفلت'}</span>}<span>جاوب {p.phase === 'question' ? L.answeredNow(s, c, p.idx, p.qElapsed) : L.distribution(s, c, p.idx).reduce((a, x) => a + x.n, 0)} من {joins.length}</span></div>
      <p className="proj-text">{q.text}</p>
      {['single', 'multi', 'tf', 'poll'].includes(q.type) ? <div className="proj-grid">{q.options.map((o, k) => <div key={o.id} className={`lv-ans a${k % 4}` + (closed && q.type !== 'poll' ? (q.correct.includes(o.id) ? ' right' : ' dim') : '')}><ShapeIc k={k} size={30} /><span>{o.text}</span>{closed && q.type !== 'poll' && q.correct.includes(o.id) && <CheckCircle2 size={26} />}</div>)}</div>
        : <p className="proj-sub">{closed && q.type !== 'poll' ? 'الإجابة: ' + QT.modelAnswer(q) : 'جاوبوا على موبايلاتكم'}</p>}
      {closed && QT.isScored(q) && ['single', 'multi', 'tf'].includes(q.type) && <Distribution c={c} idx={p.idx} big />}
    </div>
  }
  return (
    <div className="proj" aria-label="شاشة العرض">
      <div className="proj-head"><b>{c.title}</b>{code && (p.phase === 'question' || p.phase === 'countdown') && <span className="proj-mini">الكود {code}</span>}<span className="grow" /><button className="proj-btn" aria-label="ملء الشاشة" onClick={fs}><Maximize2 size={20} /></button><button className="proj-btn" aria-label="خروج من وضع العرض" onClick={() => nav.back()}><X size={20} /></button></div>
      {body}
      <span className="proj-foot">وضع العرض — من غير أدوات إدارة أو بيانات خاصة · محاكاة على نفس الجهاز</span>
    </div>
  )
}
void Unlock; void Badge
export const live2Hooks = (s: State) => s

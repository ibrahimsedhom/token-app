/* 0.16.1 Offline-first (prototype simulation): status indicator + Sync Center.
   In the prototype the "server" and the device share this browser's Local Storage; the outbox, idempotency keys,
   duplicate detection and server re-checks are simulated in store.sync(). Production design: docs/OFFLINE_FIRST_ARCHITECTURE.md */
import { useEffect, useRef, useState } from 'react'
import { Wifi, WifiOff, RefreshCw, CloudUpload, CircleCheck, CircleAlert, Copy, Clock3, ShieldCheck, Smartphone, Ban } from 'lucide-react'
import { useStore } from '../store'
import { TopBar, useNav } from '../App'
import { useUI, Section, Badge, Empty, Row, IconTile } from '../ui'
import { AsyncButton } from '../loading'
import * as R from '../engine/rules'

export type SyncState = 'online' | 'offline' | 'syncing' | 'synced' | 'pending' | 'conflict' | 'rejected' | 'failed'
const STATE_AR: Record<SyncState, string> = { online: 'متصل', offline: 'من غير نت', syncing: 'بنزامن', synced: 'كله اتزامن', pending: 'فيه عمليات مستنية', conflict: 'محتاج مراجعة', rejected: 'فيه عمليات اترفضت', failed: 'المزامنة فشلت — هنحاول تاني' }
const KIND_AR: Record<string, string> = { scan: 'حضور بالـ QR', manual: 'حضور يدوي', withdraw: 'طلب سحب كاش' }
const STALE_H = 24

export function syncStateOf(s: ReturnType<typeof useStore>['s']): SyncState {
  const q = s.offlineQueue
  if (!s.online) return 'offline'
  if (q.some((x) => x.status === 'review')) return 'conflict'
  if (q.some((x) => x.status === 'failed')) return 'failed'
  if (q.length) return 'pending'
  if ((s.syncResults ?? []).slice(0, 5).some((x) => x.status === 'rejected')) return 'rejected'
  return s.lastSyncAt ? 'synced' : 'online'
}
const hoursSince = (iso?: string) => (iso ? (Date.now() - Date.parse(iso)) / 3600000 : Infinity)
const ago = (iso?: string) => { if (!iso) return 'لسه ما حصلتش'; const h = hoursSince(iso); if (h < 1 / 60) return 'دلوقتي'; if (h < 1) return `من ${Math.round(h * 60)} دقيقة`; if (h < 48) return `من ${Math.round(h)} ساعة`; return `من ${Math.round(h / 24)} يوم` }

/** compact status shown under the header on every screen when it matters (offline, pending, conflict, failed) */
export function OfflineIndicator() {
  const st0 = useStore(); const { s } = st0; const nav = useNav(); const ui = useUI()
  // automatic sync: when the connection comes back, and when the app opens with operations saved offline
  const was = useRef<boolean | null>(null)
  useEffect(() => {
    const prev = was.current; was.current = s.online
    const mine = s.offlineQueue.some((q) => q.opId && (q.status ?? 'pending') !== 'review')
    if (!s.online || !mine || prev === true) return
    const t = window.setTimeout(() => { const r = st0.sync(); if (r.msg) ui.toast((prev === false ? 'النت رجع — ' : 'كمّلنا المزامنة — ') + r.msg, r.ok ? 'ok' : 'warn') }, 700)
    return () => window.clearTimeout(t)
  }, [s.online]) // eslint-disable-line react-hooks/exhaustive-deps
  const [full, setFull] = useState(false)
  useEffect(() => { const f = () => setFull(!!(window as unknown as { __tokenStorageFull?: boolean }).__tokenStorageFull); window.addEventListener('token:storage', f); f(); return () => window.removeEventListener('token:storage', f) }, [])
  const st = syncStateOf(s); const n = s.offlineQueue.length
  if (full) return <button type="button" className="offline-bar sync-ind st-failed" role="alert" onClick={() => nav.go('x-sync')}><CircleAlert size={16} /><span>مساحة التخزين على الموبايل مليانة — آخر تعديل ما اتحفظش. زامن وفضّي مساحة.</span></button>
  if (st === 'online' || st === 'synced') return null
  const ic = st === 'offline' ? <WifiOff size={16} /> : st === 'conflict' || st === 'rejected' || st === 'failed' ? <CircleAlert size={16} /> : <CloudUpload size={16} />
  const txt = st === 'offline' ? `مفيش إنترنت — التطبيق شغال عادي من غير نت${n ? `، و${n} عملية محفوظة على الموبايل` : ''}` : st === 'pending' ? `${n} عملية مستنية المزامنة — دوس للمزامنة` : STATE_AR[st]
  return <button type="button" className={'offline-bar sync-ind st-' + st} onClick={() => nav.go('x-sync')} aria-label={'مركز المزامنة: ' + txt}>{ic}<span>{txt}</span></button>
}

export function SyncCenter() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const state = syncStateOf(s); const q = s.offlineQueue; const results = s.syncResults ?? []
  const stale = hoursSince(s.lastSyncAt) > STALE_H
  const mine = (x: { by?: string }) => !x.by || x.by === s.userId || s.role === 'admin' || s.role === 'super'
  const who = (id?: string) => (id ? (s.members.find((m) => m.id === id)?.name ?? s.staff.find((f) => f.id === id)?.name ?? '') : '')
  const readiness = [
    { ok: true, t: 'الدخول محفوظ على الموبايل (بيشتغل من غير نت)' },
    { ok: s.role !== 'servant' || s.sessions.some((x) => x.status === 'open' || x.status === 'scheduled'), t: 'جلسات الحضور متحملة' },
    { ok: true, t: `بيانات نطاقك بس (${s.role === 'member' ? 'حسابك ومحفظتك' : 'فصولك ومخدوميك'}) — مش بيانات الكنيسة كلها` },
    { ok: !stale, t: stale ? `آخر تحميل للبيانات ${ago(s.lastSyncAt)} — زامن قبل ما تدخل الكنيسة` : 'البيانات محدّثة' },
  ]
  return (<>
    <TopBar title="مركز المزامنة" back sub={STATE_AR[state]} />
    <div className="scroll-area stack">
      <div className={'sync-hero st-' + state} role="status">
        {s.online ? <Wifi size={28} /> : <WifiOff size={28} />}
        <div className="grow"><b>{STATE_AR[state]}</b><div className="small">آخر مزامنة: {ago(s.lastSyncAt)} · الجهاز: {s.deviceId ?? 'D1'}</div></div>
        <Badge tone={q.length ? 'warn' : 'ok'}>{q.length} معلّقة</Badge>
      </div>
      {stale && <div className="card warn-card small" role="alert"><Clock3 size={16} /> البيانات المعروضة ممكن تكون قديمة (آخر مزامنة {ago(s.lastSyncAt)}). الأرصدة النهائية بيأكدها السيرفر بعد المزامنة.</div>}
      <AsyncButton className="btn pri block" busy="بنزامن…" disabled={!s.online || !q.length} okSound={false} onRun={() => st.sync()} onDone={(r) => ui.toast(r.msg || 'مفيش حاجة مستنية', r.ok ? 'ok' : 'warn')}><RefreshCw size={18} /> زامن دلوقتي</AsyncButton>
      {!s.online && <p className="tiny mute" style={{ textAlign: 'center' }}>كل الوظايف اللي بتشتغل من غير نت متاحة. المزامنة هتبدأ لوحدها لما النت يرجع والتطبيق مفتوح.</p>}
      <Section title={`العمليات المعلّقة (${q.length})`}>
        {q.length === 0 ? <Empty icon={<CircleCheck size={24} />} title="مفيش عمليات مستنية" text="كل اللي اتسجل وصل للسيرفر واتأكد" /> :
          <div className="list">{q.filter(mine).map((x) => <Row key={x.id} icon={<IconTile tone={x.status === 'review' ? 'warn' : x.status === 'failed' ? 'err' : 'info'}>{x.status === 'failed' ? <CircleAlert size={18} /> : <CloudUpload size={18} />}</IconTile>}
            title={`${KIND_AR[x.kind ?? 'scan']}${x.memberId ? ' — ' + who(x.memberId) : ''}${x.amount ? ` — ${R.n(x.amount)} توكن` : ''}`}
            sub={`${x.status === 'review' ? 'محتاج مراجعة: ' + (x.reason ?? '') : x.status === 'failed' ? (x.reason ?? 'هيتعاد إرسالها') : 'مستنية المزامنة'} · ${R.fmtTime(x.savedAt ?? x.at)} · ${x.deviceId ?? 'D1'}`}
            end={<Badge tone={x.status === 'review' ? 'warn' : x.status === 'failed' ? 'err' : 'info'}>{x.status === 'review' ? 'مراجعة' : x.status === 'failed' ? 'فشلت' : 'معلّقة'}</Badge>} />)}</div>}
      </Section>
      {results.length > 0 && <Section title="آخر نتايج المزامنة"><div className="list">{results.filter(mine).slice(0, 20).map((x) => <Row key={x.opId + x.at} icon={<IconTile tone={x.status === 'synced' ? 'ok' : x.status === 'duplicate' ? 'gold' : 'err'}>{x.status === 'synced' ? <CircleCheck size={18} /> : x.status === 'duplicate' ? <Copy size={18} /> : <Ban size={18} />}</IconTile>}
        title={`${KIND_AR[x.kind] ?? x.kind}${x.memberId ? ' — ' + who(x.memberId) : ''}`} sub={`${x.status === 'synced' ? 'اتأكدت من السيرفر' : x.reason ?? ''} · ${R.fmtTime(x.at)}`}
        end={<Badge tone={x.status === 'synced' ? 'ok' : x.status === 'duplicate' ? 'gold' : 'err'}>{x.status === 'synced' ? 'اتزامنت' : x.status === 'duplicate' ? 'مكررة' : 'اترفضت'}</Badge>} />)}</div></Section>}
      <Section title="جاهزية الشغل من غير نت"><div className="card stack" style={{ gap: 8 }}>{readiness.map((r) => <div key={r.t} className="row small" style={{ gap: 8 }}>{r.ok ? <ShieldCheck size={18} className="okc" /> : <CircleAlert size={18} className="warnc" />}<span>{r.t}</span></div>)}</div></Section>
      <div className="demo-note"><Smartphone size={14} style={{ verticalAlign: -2 }} /> محاكاة: في النموذج الموبايل والسيرفر بيشاركوا نفس تخزين المتصفح. التطبيق الحقيقي هيحفظ العمليات في قاعدة بيانات مشفّرة على الموبايل ويبعتها للسيرفر اللي بيقرر — التفاصيل في وثائق Offline-First.</div>
    </div>
  </>)
}

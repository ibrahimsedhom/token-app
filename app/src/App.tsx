import type React from 'react'
import { useEffect, useRef, useState, createContext, useContext, type ReactNode } from 'react'
import { Network, UserCog, ToggleRight, Settings2 } from 'lucide-react'
import { RefreshCw, House, Wallet, QrCode, CalendarDays, User, Users, ScanLine, HeartHandshake, Ellipsis, Sparkles, History, Landmark, Bell, FlaskConical, ChevronRight, Moon, Sun, Smartphone, RotateCcw, LogIn, BookOpen, ListChecks, ArrowLeft, KeyRound, Copy, MessageCircle, Eye, EyeOff, X, ShieldCheck } from 'lucide-react'
import { useStore } from './store'
import { useUI, Denied, Seg, Avatar, Badge, Warn, Switch } from './ui'
import { LogoMark, Wordmark } from './logo'
import { ROLE_LABEL, HOME, canOpen, routeById } from './engine/perm'
import { OrgChip, useOrg } from './brand'
import { InstallBanner } from './install'
import { useMedia } from './media'
import { approvalItems, fillTemplate } from './engine/rules'
import type { Role } from './types'
import { MemberScreens } from './screens/member'
import { SuperScreens } from './screens/super'
import { ServantScreens } from './screens/servant'
import { ScoreScreens } from './screens/score'
import { AdminScreens } from './screens/admin'
import { SharedScreens } from './screens/shared'
import { ManageScreens } from './screens/manage'
import { DemoScreens, APP_VERSION, DEMO_ACCOUNTS } from './screens/demo'
import { SystemScreens } from './screens/system'
import { SyncCenter, OfflineIndicator } from './screens/sync'
import { CompScreens } from './screens/comp'
import { ExcScreens } from './screens/exc'
import { OrgScreens2 } from './screens/org2'
import { PaScreens } from './screens/pa'
import { LiveScreens } from './screens/live'
import { PlanScreens } from './screens/plans'
import { OpsScreens } from './screens/ops'
import { waAllowed } from './engine/consent'
import { Ops2Screens } from './screens/ops2'
import { RolesScreens } from './screens/roles'
import { SmartScreens } from './screens/smart'
import { AccountScreens, PUBLIC_ROUTES, SuspendedScreen, SessionExpired } from './screens/accounts'
import { MemberCompScreens } from './screens/compm'
import { sound } from './sound'
import { FullPageLoader, PageBar, Spinner, wait } from './loading'

const SCREENS: Record<string, (p: { param?: string }) => ReactNode> = { ...MemberScreens, ...ServantScreens, ...ScoreScreens, ...AdminScreens, ...SharedScreens, ...ManageScreens, ...DemoScreens, ...SystemScreens, ...CompScreens, ...MemberCompScreens, ...ExcScreens, ...OrgScreens2, ...PaScreens, ...LiveScreens, ...PlanScreens, ...OpsScreens, ...Ops2Screens, ...RolesScreens, ...AccountScreens , ...SmartScreens, ...SuperScreens, 'x-sync': () => <SyncCenter /> }

/* ---------- navigation ---------- */
interface Nav { route: string; param?: string; go: (route: string, param?: string) => void; back: () => void }
const NavCtx = createContext<Nav | null>(null)
export const useNav = () => useContext(NavCtx)!
export function NavProvider({ children }: { children: ReactNode }) {
  const { s } = useStore()
  const [nav, setNav] = useState(() => parseHash())
  useEffect(() => { const f = () => setNav(parseHash()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const route = nav.route || HOME[s.role]
  const go = (r: string, p?: string) => { const h = '#' + r + (p ? '--' + p : ''); if (location.hash !== h) { try { history.pushState(null, '', h) } catch { /* sandbox */ } } setNav({ route: r, param: p }); window.scrollTo({ top: 0 }) }
  const back = () => { if (history.length > 1) { try { history.back(); return } catch { /* */ } } go(HOME[s.role]) }
  return <NavCtx.Provider value={{ route, param: nav.param, go, back }}>{children}</NavCtx.Provider>
}
const parseHash = (): { route: string; param?: string } => { const h = decodeURIComponent(location.hash.slice(1)); const [r, p] = h.split('--'); return { route: r || '', param: p || undefined } }

const NAVS: Record<Role, { id: string; label: string; icon: ReactNode; center?: boolean }[]> = {
  super: [
    { id: 'z-home', label: 'لوحة التحكم', icon: <House size={21} /> }, { id: 'z-org', label: 'الهيكل', icon: <Network size={21} /> },
    { id: 'z-people', label: 'المسؤولين', icon: <UserCog size={26} />, center: true }, { id: 'z-features', label: 'المميزات', icon: <ToggleRight size={21} /> }, { id: 'z-more', label: 'النظام', icon: <Settings2 size={21} /> }],
  member: [
    { id: 'm-home', label: 'الرئيسية', icon: <House size={21} /> }, { id: 'm-wallet', label: 'المحفظة', icon: <Wallet size={21} /> },
    { id: 'm-qr', label: 'QR', icon: <QrCode size={26} />, center: true }, { id: 'm-events', label: 'الأنشطة', icon: <CalendarDays size={21} /> }, { id: 'm-profile', label: 'حسابي', icon: <User size={21} /> }],
  servant: [
    { id: 's-home', label: 'الرئيسية', icon: <House size={21} /> }, { id: 's-members', label: 'أولادي', icon: <Users size={21} /> },
    { id: 's-attend', label: 'تسجيل الحضور', icon: <ScanLine size={26} />, center: true }, { id: 's-follow', label: 'الافتقاد', icon: <HeartHandshake size={21} /> }, { id: 's-more', label: 'المزيد', icon: <Ellipsis size={21} /> }],
  score: [
    { id: 'p-home', label: 'الرئيسية', icon: <House size={21} /> }, { id: 'p-award', label: 'تسجيل نشاط', icon: <Sparkles size={21} /> },
    { id: 'p-history', label: 'السجل', icon: <History size={21} /> }, { id: 'p-more', label: 'المزيد', icon: <Ellipsis size={21} /> }],
  admin: [
    { id: 'a-home', label: 'الرئيسية', icon: <House size={21} /> }, { id: 'a-service', label: 'الخدمة', icon: <Users size={21} /> },
    { id: 'a-events', label: 'الأحداث', icon: <CalendarDays size={21} /> }, { id: 'a-finance', label: 'المالية', icon: <Landmark size={21} /> }, { id: 'a-more', label: 'المزيد', icon: <Ellipsis size={21} /> }],
}

export function useWide() {
  const [w, setW] = useState(() => window.innerWidth)
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return w
}

export default function App() {
  const st = useStore()
  const { s } = st
  const [splash, setSplash] = useState(true)
  const nav = useNav(); const { go, route } = nav
  const width = useWide()

  // theme
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const viewer = document.documentElement.getAttribute('data-theme')
      const dark = s.prefs.theme === 'dark' || (s.prefs.theme === 'system' && (viewer ? viewer === 'dark' : mq.matches))
      document.documentElement.setAttribute('data-tk', dark ? 'dark' : 'light')
    }
    apply(); mq.addEventListener('change', apply)
    const ob = new MutationObserver(apply); ob.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mq.removeEventListener('change', apply); ob.disconnect() }
  }, [s.prefs.theme])
  useEffect(() => { const t = window.setTimeout(() => setSplash(false), 1300); return () => window.clearTimeout(t) }, [])
  // personal sound settings follow the signed-in user
  useEffect(() => { sound.setPrefs(s.soundPrefs?.[s.userId] ?? s.config.soundDefaults) }, [s.soundPrefs, s.userId, s.config.soundDefaults])
  // a new notification for the same user plays its sound (with a visible badge/notice as the equivalent)
  const seen = useRef<{ u: string; n: number; ids: Set<string> }>({ u: '', n: 0, ids: new Set() })
  useEffect(() => {
    const mine = s.notices.filter((x) => x.to === s.userId)
    if (seen.current.u !== s.userId) { seen.current = { u: s.userId, n: mine.length, ids: new Set(mine.map((x) => x.id)) }; return }
    const fresh = mine.filter((x) => !seen.current.ids.has(x.id))
    if (fresh.length && s.prefs.loggedIn) { const k = fresh[0].kind; sound.play(k === 'token' ? 'token' : k === 'streak' ? 'achievement' : fresh[0].title.includes('اتعتمد') || fresh[0].title.includes('اتأكد') ? 'approve' : 'notify') }
    seen.current = { u: s.userId, n: mine.length, ids: new Set(mine.map((x) => x.id)) }
  }, [s.notices, s.userId])

  if (splash) return <div className="splash"><div className="mk" style={{ display: 'grid', justifyItems: 'center', gap: 18 }}><LogoMark size={112} /><Wordmark light size={0.9} /><div style={{ marginTop: 18 }}><OrgChip light /></div></div></div>
  // account links (activation / reset), forgot password and the simulated inbox work signed in or not
  if (PUBLIC_ROUTES.includes(route) && SCREENS[route]) { const P = SCREENS[route]; return <P param={nav.param} /> }
  if (!s.prefs.onboarded) return <Onboarding />
  if (!s.prefs.loggedIn) return <Login />
  const acct = s.members.find((m) => m.id === s.userId) ?? s.staff.find((f) => f.id === s.userId)
  if (acct && (acct.suspended || !acct.active)) return <SuspendedScreen />
  if (s.devices.some((d) => d.userId === s.userId && d.current && d.loggedOut)) return <SessionExpired />
  if (acct?.mustChange) return <ForceChange />

  const allowed = canOpen(s.role, route)
  const Screen = SCREENS[route]
  const body = !routeById(route) || !Screen ? <Denied onHome={() => go(HOME[s.role])} /> : allowed ? <Screen param={nav.param} /> : <Denied onHome={() => go(HOME[s.role])} />
  const tabOf = routeById(route)?.tab ?? route
  // 0.16 projector / big-screen mode: full screen, no navigation, no admin tools
  if (route === 'c-live-screen') return <div className="projector-shell">{body}</div>
  const wide = (s.role === 'admin' || s.role === 'super') && width >= 960
  const unread = s.notices.filter((x) => x.to === s.userId && !x.read).length
  const pendingApprovals = s.role === 'servant' || s.role === 'admin' ? new Set(approvalItems(s, s.userId).map((x) => x.booking.id)).size : 0
  const badgeTab = s.role === 'servant' ? 's-more' : 'a-events'

  if (wide) return (
    <>
      <div className="wide">
        <aside className="side" aria-label={s.role === 'super' ? 'أقسام مدير النظام' : 'أقسام أمين الخدمة'}>
          <div className="brand"><LogoMark size={40} /><div><b style={{ fontSize: 18 }}>توكن</b><div className="tiny" style={{ color: '#E9D3DC' }}>{s.role === 'super' ? 'مدير النظام' : 'أمين الخدمة'}</div></div></div>
          {NAVS[s.role].filter((n) => canOpen(s.role, n.id)).map((n) => <button key={n.id} aria-current={tabOf === n.id ? 'page' : undefined} onClick={() => go(n.id)}>{n.icon}{n.label}{n.id === badgeTab && pendingApprovals ? <Badge tone="gold">{pendingApprovals}</Badge> : null}</button>)}
          {s.role === 'admin' && <button onClick={() => go('a-approvals')} aria-current={route === 'a-approvals' ? 'page' : undefined}><ShieldCheck size={21} />الاعتمادات {pendingApprovals ? <Badge tone="gold">{pendingApprovals}</Badge> : null}</button>}
          <button onClick={() => go('x-notices')} aria-current={route === 'x-notices' ? 'page' : undefined}><Bell size={21} />الإشعارات {unread ? <Badge tone="gold">{unread}</Badge> : null}</button>
          <div style={{ marginTop: 'auto' }} className="stack"><OrgChip light /><div className="row tiny" style={{ gap: 8, color: '#E9D3DC' }}><Avatar name={st.me.name} hue={st.me.hue} src={st.me.photo} size={28} />{st.me.name}</div></div>
        </aside>
        <main className="wide-main"><PageBar k={route + (nav.param ?? '')} /><div className="content">{body}</div></main>
        <DemoFab />
      </div>
      <CredsDialog />
    </>
  )

  const items = NAVS[s.role].filter((n) => canOpen(s.role, n.id))
  return (
    <>
      <div className="stage">
        <div className="phone">
          <PullToRefresh />
          <PageBar k={route + (nav.param ?? '')} />
          <div key={route + (nav.param ?? '')} style={{ display: 'flex', flexDirection: 'column', flex: 1, animation: 'fade .2s' }}>{body}</div>
          <nav className={'bnav' + (items.length === 4 ? ' four' : '')} aria-label="التنقل الرئيسي">
            {items.map((n) => (
              <button key={n.id} className={n.center ? 'qr' : ''} aria-current={tabOf === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
                <span className="ic">{n.icon}{n.id === badgeTab && pendingApprovals > 0 && <span className="badge-dot" aria-label={`${pendingApprovals} مستني اعتماد`}>{pendingApprovals}</span>}</span>{n.label}
              </button>
            ))}
          </nav>
          <DemoFab />
          {route === HOME[s.role] && <InstallBanner floating />}
        </div>
      </div>
      <CredsDialog />
    </>
  )
}

/* ---------- credentials hand-off (copy / WhatsApp link) ---------- */
export function copyText(text: string) {
  try { if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(text).catch(() => fallbackCopy(text)); return true } } catch { /* */ }
  return fallbackCopy(text)
}
function fallbackCopy(text: string) {
  try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok } catch { return false }
}
export function credsMessage(c: { name: string; username: string; password: string }, url: string, tpl: string) {
  return fillTemplate(tpl, { 'الاسم': c.name.replace(/^أ\.\s*/, '').split(' ')[0], 'الرابط': url, 'المستخدم': c.username, 'كلمة_السر': c.password })
}
export const waLink = (phone: string | undefined, text: string) => `https://wa.me/${phone && /^01[0-9]{9}$/.test(phone) ? '2' + phone : ''}?text=${encodeURIComponent(text)}`
function CredsDialog() {
  const st = useStore(); const ui = useUI(); const c = st.s.pendingCreds
  const [show, setShow] = useState(true)
  if (!c) return null
  const msg = credsMessage(c, st.s.config.appUrl, st.s.config.templates.invite)
  return (
    <div className="scrim" style={{ alignItems: 'center' }} onClick={() => st.clearCreds()}>
      <div className="dialog creds" role="dialog" aria-modal="true" aria-label="بيانات الدخول" onClick={(e) => e.stopPropagation()} style={{ animation: 'pop .28s' }}>
        <div className="row between"><h2>بيانات الدخول</h2><button className="icon-btn plain" aria-label="إغلاق" onClick={() => st.clearCreds()}><X size={20} /></button></div>
        <p className="small mute" style={{ margin: '4px 0 14px' }}>حساب <b style={{ color: 'var(--ink)' }}>{c.name}</b> اتعمل. ابعت البيانات دي له، وأول دخول هيطلب كلمة سر جديدة.</p>
        <div className="cred-box">
          <div className="row between"><span className="tiny mute">اسم المستخدم</span><b className="num ltr">{c.username}</b></div>
          <div className="row between"><span className="tiny mute">كلمة السر المؤقتة</span><span className="row" style={{ gap: 6 }}><b className="num ltr" style={{ letterSpacing: 2 }}>{show ? c.password : '••••••'}</b><button className="icon-btn plain" style={{ width: 32, height: 32 }} aria-label={show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'} onClick={() => setShow(!show)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></div>
        </div>
        <div className="stack" style={{ marginTop: 14 }}>
          <button className="btn sec" onClick={() => ui.toast(copyText(msg) ? 'الرسالة اتنسخت' : 'مقدرناش ننسخ. انسخ البيانات يدوي', copyText(msg) ? 'ok' : 'err')}><Copy size={18} /> نسخ الرسالة</button>
          {(() => { const acc = st.s.members.find((x) => x.username === c.username) ?? st.s.staff.find((x) => x.username === c.username)
            const rcp = !acc ? 'member' : 'guardianPhone' in acc && acc.guardianPhone && acc.guardianPhone === c.phone ? 'guardian' : st.s.members.some((x) => x.id === acc.id) ? 'member' : 'staff'
            const w = acc ? waAllowed(st.s, acc.id, rcp, 'activation') : { ok: false, reason: 'الحساب مش موجود' }
            // D64: TOKEN opens WhatsApp only with the recipient's recorded opt-in; otherwise the details are handed over in person
            return w.ok ? <a className="btn pri" style={{ background: '#1F7A4D', textDecoration: 'none' }} href={waLink(c.phone, msg)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /> ابعت على واتساب</a>
              : <p className="tiny warnc" style={{ margin: 0 }} aria-label="واتساب مقفول">{w.reason}. سلّم البيانات بنفسك، أو سجّل الموافقة من «موافقات الواتساب» الأول.</p> })()}
          <p className="tiny mute" style={{ margin: 0 }}>واتساب هيفتح برسالة جاهزة{c.phone ? ` لرقم ${c.phone}` : ''} وانت اللي بتدوس إرسال. الإرسال الأوتوماتيك من غير تدخل محتاج WhatsApp Business API في مرحلة التطوير.</p>
        </div>
      </div>
    </div>
  )
}

function ForceChange() {
  const st = useStore(); const ui = useUI(); const nav = useNav()
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [show, setShow] = useState(false)
  const weak = a.length > 0 && a.length < 6; const mismatch = b.length > 0 && a !== b
  const submit = () => {
    if (a !== b) { ui.toast('كلمتين السر مش زي بعض', 'err'); return }
    const r = st.changePassword(a); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) nav.go(HOME[st.s.role])
  }
  return (
    <div className="stage"><div className="phone"><div className="onb" style={{ gap: 18 }}>
      <div style={{ display: 'grid', justifyItems: 'center', gap: 12, marginTop: 30 }}><div className="tile-ic" style={{ width: 64, height: 64, borderRadius: 20, display: 'grid', placeItems: 'center', background: 'var(--pri-l)', color: 'var(--pri-ink)' }}><KeyRound size={30} /></div><h1 style={{ fontSize: 24 }}>اختار كلمة سر جديدة</h1><p className="mute small" style={{ textAlign: 'center', maxWidth: 300, margin: 0 }}>أهلًا {st.me.name.split(' ')[0]}. دي أول مرة تدخل، فلازم تغيّر كلمة السر المؤقتة اللي وصلتلك.</p></div>
      <div className="card stack" style={{ marginTop: 'auto' }}>
        <div className="field"><label htmlFor="np">كلمة السر الجديدة</label><input id="np" className="input ltr" type={show ? 'text' : 'password'} value={a} onChange={(e) => setA(e.target.value)} aria-invalid={weak} />{weak && <span className="tiny" style={{ color: 'var(--err)' }}>6 حروف أو أرقام على الأقل</span>}</div>
        <div className="field"><label htmlFor="np2">اكتبها تاني</label><input id="np2" className="input ltr" type={show ? 'text' : 'password'} value={b} onChange={(e) => setB(e.target.value)} aria-invalid={mismatch} />{mismatch && <span className="tiny" style={{ color: 'var(--err)' }}>مش زي الأولى</span>}</div>
        <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> إظهار كلمة السر</label>
        <button className="btn pri" disabled={a.length < 6 || a !== b} onClick={submit}><ShieldCheck size={18} /> احفظ وادخل</button>
        <button className="link" onClick={() => st.setPrefs({ loggedIn: false })}>خروج</button>
      </div>
    </div></div></div>
  )
}

/* ---------- shared top bar ---------- */
/** GlobalAppHeader (0.16.1): one header for every screen and role. Solid background (no backdrop blur — WebKit rasterises
 *  text inside blurred sticky layers softly), safe area from the single --safe-t token, lead / title block / actions on one
 *  centred row; actions become 44 px icon buttons on phones and wrap to a second row instead of squeezing the title. */
export function TopBar({ title, back, end, sub }: { title: ReactNode; back?: boolean; end?: ReactNode; sub?: ReactNode }) {
  const { s } = useStore(); const nav = useNav(); const { fam } = useOrg(); const famLogo = useMedia().resolve(fam?.logo)
  const unread = s.notices.filter((x) => x.to === s.userId && !x.read).length
  return (
    <header className="topbar app-header">
      {back && <button className="icon-btn plain tb-lead" aria-label="رجوع" onClick={nav.back}><ChevronRight size={22} /></button>}
      {!back && famLogo && <img src={famLogo} alt={fam!.name} title={fam!.name} className="org-mini tb-lead" />}
      <div className="grow tb-title"><h1>{title}</h1>{sub && <div className="tb-sub tiny mute">{sub}</div>}</div>
      {(end || !back) && <div className="tb-end">{end}
        {!back && <button className="icon-btn" aria-label={`الإشعارات${unread ? `، ${unread} جديدة` : ''}`} onClick={() => nav.go('x-notices')}><Bell size={20} />{unread > 0 && <span className="badge-dot" style={{ top: -4, insetInlineEnd: -4 }}>{unread}</span>}</button>}
      </div>}
      <OfflineIndicator />
    </header>
  )
}

/* ---------- demo controls ---------- */
const SCENARIOS: { n: number; t: string; role: Role; route: string; param?: string }[] = [
  { n: 1, t: 'الدخول كمخدوم', role: 'member', route: 'm-home' },
  { n: 2, t: 'عرض المحفظة', role: 'member', route: 'm-wallet' },
  { n: 3, t: 'عرض الكود الشخصي', role: 'member', route: 'm-qr' },
  { n: 4, t: 'التحويل لخادم الفصل', role: 'servant', route: 's-home' },
  { n: 5, t: 'مسح مخدوم وتسجيل حضور', role: 'servant', route: 's-attend' },
  { n: 6, t: 'منع المسح المكرر', role: 'servant', route: 's-attend' },
  { n: 7, t: 'تحديث رصيد المخدوم', role: 'member', route: 'm-wallet' },
  { n: 8, t: 'تسجيل حضور يدوي بسبب', role: 'servant', route: 's-attend' },
  { n: 9, t: 'تسجيل افتقاد', role: 'servant', route: 's-follow' },
  { n: 10, t: 'منح توكن تقييمي', role: 'score', route: 'p-award' },
  { n: 11, t: 'حجز حدث بالتوكن', role: 'member', route: 'm-event', param: 'e1' },
  { n: 12, t: 'تسجيل المبلغ الكاش الباقي', role: 'servant', route: 's-bookings' },
  { n: 13, t: 'الانضمام لقايمة انتظار', role: 'member', route: 'm-event', param: 'e3' },
  { n: 14, t: 'طلب سحب كاش', role: 'member', route: 'm-withdraw' },
  { n: 15, t: 'اعتماد أو رفض السحب', role: 'admin', route: 'a-finance' },
  { n: 16, t: 'ضبط قاعدة توكن', role: 'admin', route: 'a-rules' },
  { n: 17, t: 'مراجعة استهلاك الميزانية', role: 'admin', route: 'a-finance' },
  { n: 18, t: 'التأكد إن الصلاحيات بتمنع', role: 'member', route: 'a-finance' },
  { n: 19, t: 'الوضع الفاتح والغامق', role: 'member', route: 'm-profile' },
  { n: 20, t: 'إعادة البيانات التجريبية', role: 'member', route: 'm-home' },
  { n: 21, t: 'إضافة مخدوم وإرسال بيانات الدخول', role: 'admin', route: 'a-service' },
  { n: 22, t: 'إضافة خادم وتحديد دوره', role: 'admin', route: 'a-service', param: 'staff' },
  { n: 23, t: 'رحلة جديدة وتحديد مسؤول الاشتراكات', role: 'admin', route: 'a-event', param: 'new' },
  { n: 24, t: 'حجز بتحويل InstaPay وصورة', role: 'member', route: 'm-event', param: 'e1' },
  { n: 25, t: 'اعتماد حجز ومراجعة تحويل', role: 'servant', route: 's-approvals' },
  { n: 26, t: 'الحجز نيابة عن مخدوم', role: 'servant', route: 's-members' },
  { n: 27, t: 'تعديل صلاحيات دور', role: 'admin', route: 'a-perms' },
]
function DemoFab() {
  const ui = useUI()
  return <button className="demo-fab" onClick={() => ui.sheet({ title: 'وضع العرض', body: <DemoPanel /> })} aria-label="فتح أدوات العرض التجريبي"><FlaskConical size={16} /><span className="demo-fab-t">وضع العرض</span></button>
}
function DemoPanel() {
  const st = useStore(); const ui = useUI(); const nav = useNav(); const media = useMedia()
  const switchTo = (r: Role, route?: string, param?: string) => { st.setRole(r); ui.closeSheet(); nav.go(route ?? HOME[r], param); ui.toast('بقيت ' + ROLE_LABEL[r]) }
  return (
    <div className="stack">
      <div className="demo-note">ده مفتاح للمراجعة بس، مش طريقة صلاحيات حقيقية. في التطبيق الفعلي الدور بيتحدد من حسابك على السيرفر. نسخة {APP_VERSION}.</div>
      <button className="btn pri" onClick={() => { ui.closeSheet(); nav.go('x-demo') }}><ListChecks size={18} /> مركز السيناريوهات وحالات الواجهة</button>
      <button className="btn sec" onClick={() => { ui.closeSheet(); nav.go('x-review') }}><ListChecks size={18} /> مركز المراجعة على الموبايل</button>
      <div className="lbl">جرّب كحساب (نفس البيانات المشتركة)</div>
      <div className="list">{DEMO_ACCOUNTS.map((x) => { const u = st.s.members.find((m) => m.id === x.id) ?? st.s.staff.find((f) => f.id === x.id); if (!u) return null
        return <button key={x.id} className="li" aria-pressed={st.s.userId === x.id} style={{ minHeight: 52, background: st.s.userId === x.id ? 'var(--pri-l)' : undefined }} onClick={() => { st.switchUser(x.id); ui.closeSheet(); nav.go(HOME[x.role]); ui.toast('بقيت ' + u.name, 'info', { sound: false }) }}><Avatar name={u.name} hue={u.hue} src={u.photo} size={36} /><div className="grow" style={{ textAlign: 'start' }}><b className="small">{u.name}</b><div className="tiny mute">{x.t} · {x.u}</div></div></button> })}</div>
      <div className="lbl">الشغل من غير نت (محاكاة)</div>
      <div className="card stack" style={{ gap: 10 }}>
        <div className="row between"><span className="small">{st.s.online ? 'متصل بالنت' : 'من غير نت (زي جوه الكنيسة)'}</span><Switch label="محاكاة انقطاع النت" on={!st.s.online} onChange={(v) => st.setOnline(!v)} /></div>
        <Seg label="الجهاز" value={st.s.deviceId ?? 'D1'} onChange={(v) => { st.setDevice(v); ui.toast('بقيت على ' + (v === 'D1' ? 'جهاز 1' : 'جهاز 2'), 'info', { sound: false }) }} items={[{ id: 'D1', label: 'جهاز 1' }, { id: 'D2', label: 'جهاز 2' }]} />
        <div className="btn-group"><button className="btn sm sec" onClick={() => { ui.closeSheet(); nav.go('x-sync') }}>مركز المزامنة</button><button className="btn sm sec" onClick={() => location.reload()}>اقفل التطبيق وافتحه</button></div>
        <div className="btn-group"><button className="btn sm sec" disabled={!st.s.online || !st.s.offlineQueue.length} onClick={() => { const r = st.sync({ failAfter: 1 }); ui.toast(r.msg, r.ok ? 'ok' : 'warn') }}>النت يفصل أثناء المزامنة</button><button className="btn sm sec" onClick={() => { st.setLastSync(24 * 7); ui.toast('آخر مزامنة بقت من أسبوع', 'info', { sound: false }) }}>آخر مزامنة من أسبوع</button></div>
        <p className="tiny mute">جهاز 1 وجهاز 2 محاكاة لموبايلين لخادمين جوه الكنيسة من غير نت. اللي بيتسجل من غير نت بيتحفظ على «الجهاز» ويتبعت مع المزامنة، والسيرفر بيقبل حضور واحد وتوكن مرة واحدة.</p>
      </div>
      <div className="lbl">المظهر</div>
      <Seg label="المظهر" value={st.s.prefs.theme} onChange={(v) => st.setPrefs({ theme: v })} items={[{ id: 'light', label: 'فاتح' }, { id: 'dark', label: 'غامق' }, { id: 'system', label: 'زي الجهاز' }]} />
      <details><summary className="lbl" style={{ cursor: 'pointer' }}>سيناريوهات المستند الأصلي (27)</summary>
      <div className="list">
        {SCENARIOS.map((x) => (
          <button key={x.n} className="li" style={{ minHeight: 48, padding: '8px 12px' }} onClick={() => {
            if (x.n === 20) { ui.confirm({ title: 'ترجّع البيانات التجريبية؟', body: 'كل اللي عملته في العرض هيتمسح ويرجع زي الأول.', ok: 'رجّع البيانات', danger: true, onOk: () => { st.reset(); media.clear(); ui.closeSheet(); nav.go('m-home'); ui.toast('البيانات رجعت زي الأول') } }); return }
            switchTo(x.role, x.route, x.param)
          }}>
            <span className="num" style={{ width: 24, color: 'var(--gold-ink)', fontWeight: 700 }}>{x.n}</span><span className="grow small">{x.t}</span><span className="tiny mute">{ROLE_LABEL[x.role]}</span>
          </button>
        ))}
      </div></details>
      <button className="btn sec" onClick={() => { ui.closeSheet(); nav.go('x-docs') }}><BookOpen size={18} /> مصفوفة الصلاحيات والشاشات والافتراضات</button>
      <button className="btn danger" onClick={() => ui.confirm({ title: 'ترجّع البيانات التجريبية؟', body: 'كل اللي عملته في العرض هيتمسح.', ok: 'رجّع البيانات', danger: true, onOk: () => { st.reset(); media.clear(); ui.closeSheet(); nav.go(HOME[st.s.role]); ui.toast('البيانات رجعت زي الأول') } })}><RotateCcw size={18} /> رجّع البيانات التجريبية</button>
    </div>
  )
}

/* ---------- onboarding & login ---------- */
function Onboarding() {
  const st = useStore(); const [i, setI] = useState(0)
  const slides = [
    { art: <LogoMark size={150} />, t: 'أهلًا بيك في توكن', d: 'تطبيق خدمة كنيسة القديسة دميانة بالهرم. كل خطوة ليها معنى.' },
    { art: <div className="qrbox"><div style={{ width: 150, height: 150, display: 'grid', placeItems: 'center' }}><QrCode size={120} color="#722B45" /></div></div>, t: 'حضورك بكود واحد', d: 'خادم فصلك بيمسح الكود في العشية والاجتماع والقداس، والتوكن بتنزل لوحدها.' },
    { art: <div className="wallet" style={{ width: 260 }}><div className="sub">رصيدك</div><div className="amt">1,240</div><div className="sub">توكن. التوكن الواحد بجنيه.</div></div>, t: 'وفّر واصرف في الرحلات', d: 'التوكن تراكمية وما بتنتهيش. اصرفها في الرحلات والمؤتمرات، أو اطلب سحب كاش بشروط.' },
  ]
  const sl = slides[i]
  return (
    <div className="stage"><div className="phone"><div className="onb">
      <div className="row between"><span /><button className="link" onClick={() => st.setPrefs({ onboarded: true })}>تخطي</button></div>
      <div className="onb-art">{sl.art}</div>
      <div style={{ textAlign: 'center' }} className="stack">
        <h1 style={{ fontSize: 26 }}>{sl.t}</h1>
        <p className="mute" style={{ maxWidth: 320, margin: '0 auto' }}>{sl.d}</p>
        {i === 0 && <OrgChip />}
        <div className="dots" aria-hidden="true">{slides.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        <button className="btn pri block" onClick={() => (i < slides.length - 1 ? setI(i + 1) : st.setPrefs({ onboarded: true }))}>{i < slides.length - 1 ? 'التالي' : 'يلا نبدأ'} <ArrowLeft size={18} /></button>
      </div>
    </div></div></div>
  )
}
function Login() {
  const st = useStore(); const ui = useUI(); const nav = useNav()
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  // simulated sign-in: short wait for the "server", then the organizational context loads
  const doLogin = async (un = u, pw = p) => {
    if (busy) return
    if (!un.trim() || !pw) { setErr('اكتب اسم المستخدم وكلمة السر'); sound.play('warning'); return }
    setBusy('بنتأكد من الحساب'); await wait(450)
    const r = st.login(un, pw)
    if (!r.ok) { setBusy(null); setErr(r.msg); sound.play('error'); return }
    const d = r.data as { role: Role; mustChange: boolean }
    sound.play('login')
    setBusy('بنجهّز بيانات خدمتك'); await wait(550)
    ui.toast(r.msg, 'ok', { sound: false }); nav.go(HOME[d.role])
  }
  if (busy === 'بنجهّز بيانات خدمتك') return <div className="stage"><div className="phone" style={{ position: 'relative' }}><FullPageLoader label="بنجهّز بيانات خدمتك" sub="الأسرة والفصول والصلاحيات" /></div></div>
  const groups: [string, string[]][] = [['الإدارة', ['superadmin', 'general', 'primary', 'admin', 'secondary']], ['الخدام', ['mariam', 'bola', 'michael', 'marian', 'peter']], ['المخدومين', ['marina']]]
  return (
    <div className="stage"><div className="phone"><div className="onb" style={{ gap: 18 }}>
      <InstallBanner />
      <div style={{ display: 'grid', justifyItems: 'center', gap: 14, marginTop: 24 }}><LogoMark size={84} /><Wordmark size={0.72} /><OrgChip /></div>
      <form className="card stack" style={{ marginTop: 'auto' }} onSubmit={(e) => { e.preventDefault(); doLogin() }}>
        <div className="demo-note" style={{ margin: 0 }}>نموذج تجريبي للعرض — الدخول هنا محاكاة. التطبيق الحقيقي هيبقى فيه دخول آمن على سيرفر وكلمات سر متشفّرة.</div>
        <div className="field"><label htmlFor="un">اسم المستخدم</label><input id="un" className="input ltr" autoCapitalize="none" autoComplete="username" value={u} disabled={!!busy} onChange={(e) => { setU(e.target.value); setErr('') }} placeholder="tk1024" /></div>
        <div className="field"><label htmlFor="pw">كلمة السر</label>
          <div style={{ position: 'relative' }}><input id="pw" className="input ltr" type={show ? 'text' : 'password'} autoComplete="current-password" value={p} disabled={!!busy} onChange={(e) => { setP(e.target.value); setErr('') }} style={{ paddingInlineStart: 44 }} />
            <button type="button" className="icon-btn plain" style={{ position: 'absolute', insetInlineStart: 4, top: 4, width: 40, height: 40 }} aria-label={show ? 'إخفاء' : 'إظهار'} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
        {err && <div role="alert"><Warn tone="err">{err}</Warn></div>}
        <button className={'btn pri' + (busy ? ' is-busy' : '')} type="submit" aria-busy={!!busy} disabled={!!busy}>{busy ? <><Spinner light /> {busy}</> : <><LogIn size={18} /> دخول</>}</button>
        <div className="row between"><button className="link" onClick={() => nav.go('x-forgot')}>نسيت كلمة السر؟</button><button className="link" onClick={() => nav.go('x-inbox')}>الرسائل التجريبية</button></div>
        <p className="tiny mute" style={{ margin: 0 }}>حسابك بيعمله خادم فصلك أو أمين الأسرة وبيوصلك رابط تفعيل على واتساب.</p>
      </form>
      <div className="stack" style={{ gap: 8 }}>
        <div className="tiny mute" style={{ textAlign: 'center' }}>حسابات تجريبية خيالية — كلمة السر 1234</div>
        {groups.map(([g, us]) => <div key={g} className="stack" style={{ gap: 4 }}><div className="tiny mute" style={{ textAlign: 'center' }}>{g}</div><div className="chips" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>{us.map((x) => { const d = DEMO_ACCOUNTS.find((a) => a.u === x)!; return <button key={x} type="button" className="chip" disabled={!!busy} title={d.t} onClick={() => { setU(x); setP('1234'); doLogin(x, '1234') }}>{d.t.split(' — ')[0]}</button> })}</div></div>)}
        <button className="btn ghost" disabled={!!busy} onClick={() => { st.setPrefs({ loggedIn: true }); nav.go(HOME[st.s.role]) }}><Smartphone size={18} /> كمّل بآخر حساب تجريبي</button>
      </div>
    </div></div></div>
  )
}
export { Moon, Sun, ListChecks }

/** §86 pull-to-refresh (0.14): a downward pull at the top of a screen shows the native-style indicator and refreshes
 *  the screen's data from saved state. In the prototype there is no server, so «refresh» re-reads the local state. */
function PullToRefresh() {
  const [d, setD] = useState(0); const [busy, setBusy] = useState(false); const ui = useUI()
  useEffect(() => {
    let y0: number | null = null; let cur = 0
    const top = () => (document.scrollingElement?.scrollTop ?? 0) <= 0
    const run = () => { setBusy(true); setD(56); window.setTimeout(() => { setBusy(false); setD(0); try { window.dispatchEvent(new Event('token-refresh')) } catch { /* */ } ui.toast('اتحدّث', 'ok') }, 700) }
    const ts = (e: TouchEvent) => { y0 = top() && !(e.target as HTMLElement)?.closest?.('.sheet,.dialog,[role=application]') ? e.touches[0].clientY : null; cur = 0 }
    const tm = (e: TouchEvent) => { if (y0 === null) return; cur = Math.max(0, Math.min(90, (e.touches[0].clientY - y0) * 0.5)); setD(cur) }
    const te = () => { if (y0 !== null && cur >= 56) run(); else setD(0); y0 = null; cur = 0 }
    window.addEventListener('touchstart', ts, { passive: true }); window.addEventListener('touchmove', tm, { passive: true }); window.addEventListener('touchend', te)
    ;(window as unknown as { __tokenPull?: () => void }).__tokenPull = run
    return () => { window.removeEventListener('touchstart', ts); window.removeEventListener('touchmove', tm); window.removeEventListener('touchend', te) }
  }, [ui])
  if (!d && !busy) return null
  return <div className="ptr" role="status" aria-label="السحب للتحديث" style={{ height: d }}><RefreshCw size={18} className={busy ? 'spin-ic' : ''} style={{ transform: busy ? undefined : `rotate(${d * 4}deg)` }} />{busy ? 'بنحدّث…' : d >= 56 ? 'سيب للتحديث' : 'اسحب للتحديث'}</div>
}

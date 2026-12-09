/* PWA install prompt: one button «ثبّت التطبيق» that does the right thing per platform.
   Android / desktop Chrome & Edge → the browser's own install dialog (beforeinstallprompt).
   iPhone / iPad (Safari, Chrome, …) → a short sheet with the Share → «إضافة إلى الشاشة الرئيسية» steps.
   Shown only when TOKEN runs as a real web app (https or localhost, top-level window) and is not already installed.
   Never in file:// test runs or inside the embedded artifact frame. */
import { useEffect, useState } from 'react'
import { Download, X, Share, SquarePlus, EllipsisVertical, Smartphone } from 'lucide-react'
import { useUI, Warn } from './ui'
import { LogoMark } from './logo'

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
type W = Window & { __tkBIP?: BIP | null; __tkInstalled?: boolean }
const w = window as W
const KEY = 'token-install-dismissed'
const LATER_DAYS = 14

export function pwaContext() {
  try { return (location.protocol === 'https:' || location.hostname === 'localhost') && window.self === window.top } catch { return false }
}
export function platform(): 'ios' | 'android' | 'other' {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'other'
}
export function isStandalone() {
  try { return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true } catch { return false }
}
const iosBrowser = () => { const ua = navigator.userAgent; return /CriOS/.test(ua) ? 'Chrome' : /FxiOS/.test(ua) ? 'Firefox' : /EdgiOS/.test(ua) ? 'Edge' : /Safari/.test(ua) ? 'Safari' : 'other' }
const iPad = () => /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Captured as early as possible (main.tsx) — Chrome fires the event once, often before React renders. */
export function captureInstallPrompt() {
  if (!pwaContext()) return
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); w.__tkBIP = e as BIP; window.dispatchEvent(new Event('tk-install-ready')) })
  window.addEventListener('appinstalled', () => { w.__tkBIP = null; w.__tkInstalled = true; window.dispatchEvent(new Event('tk-install-ready')) })
}

function dismissedRecently() {
  try { const t = Number(localStorage.getItem(KEY) || 0); return t > 0 && Date.now() - t < LATER_DAYS * 864e5 } catch { return false }
}

export function useInstall() {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick((n) => n + 1)
    window.addEventListener('tk-install-ready', f)
    const mq = window.matchMedia?.('(display-mode: standalone)'); mq?.addEventListener?.('change', f)
    return () => { window.removeEventListener('tk-install-ready', f); mq?.removeEventListener?.('change', f) }
  }, [])
  const p = platform()
  const can = pwaContext() && !isStandalone() && !w.__tkInstalled
  return { can, platform: p, native: !!w.__tkBIP, prompt: async () => { const e = w.__tkBIP; if (!e) return false; await e.prompt(); const r = await e.userChoice; w.__tkBIP = null; if (r.outcome === 'accepted') w.__tkInstalled = true; tick((n) => n + 1); return r.outcome === 'accepted' } }
}

function Step({ n, icon, children }: { n: number; icon: React.ReactNode; children: React.ReactNode }) {
  return <div className="inst-step"><span className="inst-n num">{n}</span><span className="inst-ic">{icon}</span><span className="grow">{children}</span></div>
}

export function IosSteps() {
  const b = iosBrowser(); const pad = iPad()
  return (
    <div className="stack" style={{ gap: 12 }}>
      <p className="small mute">التطبيق بيتثبّت من المتصفح نفسه، من غير App Store. خطوتين بس:</p>
      {b !== 'Safari' && b !== 'Chrome' && b !== 'Edge' && <Warn>افتح الرابط في <b>Safari</b> الأول، وبعدين كمّل الخطوات.</Warn>}
      <Step n={1} icon={<Share size={20} />}>اضغط زرار <b>المشاركة</b> {b === 'Safari' ? (pad ? 'فوق جنب شريط العنوان' : 'في الشريط اللي تحت') : 'جنب شريط العنوان'}</Step>
      <Step n={2} icon={<SquarePlus size={20} />}>انزل في القايمة واختار <b>«إضافة إلى الشاشة الرئيسية»</b> (Add to Home Screen)</Step>
      <Step n={3} icon={<Smartphone size={20} />}>اضغط <b>«إضافة»</b> — أيقونة توكن هتظهر على الشاشة وتفتح زي أي تطبيق</Step>
      {b === 'Safari' && !pad && <div className="inst-arrow" aria-hidden="true">↓</div>}
    </div>
  )
}

function AndroidSteps() {
  return (
    <div className="stack" style={{ gap: 12 }}>
      <p className="small mute">المتصفح ما عرضش زرار التثبيت لسه. تقدر تثبّته من القايمة:</p>
      <Step n={1} icon={<EllipsisVertical size={20} />}>اضغط <b>⋮</b> فوق في Chrome</Step>
      <Step n={2} icon={<Download size={20} />}>اختار <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b></Step>
      <Step n={3} icon={<Smartphone size={20} />}>أكّد — أيقونة توكن هتظهر مع باقي التطبيقات</Step>
    </div>
  )
}

/** The install button itself; usable anywhere. */
export function InstallButton({ className = 'btn pri', label = 'ثبّت التطبيق' }: { className?: string; label?: string }) {
  const ins = useInstall(); const ui = useUI()
  if (!ins.can) return null
  const go = async () => {
    if (ins.native) { if (await ins.prompt()) ui.toast('تم تثبيت توكن على جهازك', 'ok'); return }
    ui.sheet({ title: 'تثبيت توكن على موبايلك', body: ins.platform === 'ios' ? <IosSteps /> : <AndroidSteps /> })
  }
  return <button className={className} onClick={go}><Download size={18} /> {label}</button>
}

/** Card prompt: inline on the sign-in screen, floating above the bottom bar on home screens. Dismiss = hide for 14 days. */
export function InstallBanner({ floating = false }: { floating?: boolean }) {
  const ins = useInstall(); const [hidden, setHidden] = useState(dismissedRecently)
  if (!ins.can || hidden) return null
  if (ins.platform === 'other' && !ins.native) return null
  const later = () => { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* private mode */ } setHidden(true) }
  return (
    <div className={'inst-banner' + (floating ? ' floating' : '')} role="region" aria-label="تثبيت التطبيق">
      <LogoMark size={44} />
      <div className="grow" style={{ lineHeight: 1.4 }}>
        <b style={{ fontSize: 14 }}>ثبّت توكن على موبايلك</b>
        <div className="tiny mute">{ins.platform === 'ios' ? 'من Safari: مشاركة ← إضافة إلى الشاشة الرئيسية' : 'يفتح بملء الشاشة ويشتغل من غير نت'}</div>
      </div>
      <InstallButton className="btn pri sm" label="ثبّت" />
      <button className="icon-btn plain" aria-label="مش دلوقتي" onClick={later} style={{ width: 36, height: 36 }}><X size={18} /></button>
    </div>
  )
}

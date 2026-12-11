import { MediaProvider } from './media'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App, { NavProvider } from './App'
import { StoreProvider } from './store'
import { UIProvider } from './ui'
import { captureInstallPrompt } from './install'

captureInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <MediaProvider><StoreProvider><NavProvider><UIProvider><App /></UIProvider></NavProvider></StoreProvider></MediaProvider>,
)

/* §217 keyboard: keep the focused field visible when the on-screen keyboard shrinks the viewport */
const keepFocusedVisible = () => {
  const el = document.activeElement as HTMLElement | null
  if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
  const r = el.getBoundingClientRect(); const h = window.visualViewport?.height ?? window.innerHeight
  if (r.bottom > h - 8 || r.top < 0) el.scrollIntoView({ block: 'center' })
}
/* 0.16: keyboard open = the visual viewport is clearly shorter than the layout viewport while a text field has focus.
   The bottom bar and floating buttons step aside (html.kb-open) so the field and the form's actions stay reachable. */
let baseH = window.innerHeight
const kbState = () => {
  const vv = window.visualViewport; const el = document.activeElement as HTMLElement | null
  const typing = !!el && (/^(TEXTAREA|SELECT)$/.test(el.tagName) || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|file|button|submit)$/.test((el as HTMLInputElement).type)))
  const h = vv?.height ?? window.innerHeight
  if (!typing) baseH = Math.max(window.innerHeight, h)
  document.documentElement.classList.toggle('kb-open', typing && h < baseH * 0.78)
}
window.visualViewport?.addEventListener('resize', () => { kbState(); keepFocusedVisible() })
document.addEventListener('focusout', () => setTimeout(kbState, 100))
window.addEventListener('resize', () => { kbState(); keepFocusedVisible() })
document.addEventListener('focusin', () => setTimeout(() => { kbState(); keepFocusedVisible() }, 250))

/* PWA: manifest + service worker only when served as a real web app (https or localhost, top-level window).
   Not in file:// test runs or inside the embedded artifact frame. */
try {
  const real = (location.protocol === 'https:' || location.hostname === 'localhost') && window.self === window.top
  if (real) {
    if (!document.querySelector('link[rel="manifest"]')) {
      const l = document.createElement('link'); l.rel = 'manifest'; l.href = './manifest.webmanifest'; document.head.appendChild(l)
    }
    if ('serviceWorker' in navigator) window.addEventListener('load', () => {
      // 0.16.1: an installed iPhone app can stay on an old build for hours. Check for a new build whenever the app comes
      // back to the foreground, and offer a one-tap refresh when a new version has taken over (data in Local Storage is kept).
      const hadController = !!navigator.serviceWorker.controller
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        const check = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}) }
        document.addEventListener('visibilitychange', check); window.addEventListener('focus', check); setInterval(check, 30 * 60 * 1000)
      }).catch(() => {})
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) showUpdateBanner() })
    })
  }
} catch { /* PWA is optional */ }

// 0.16: floating elements (review button, messages, install banner) sit above the real bottom bar height — the bar grows
// with the home indicator, larger text and the raised QR button, so a fixed number is not enough
{
  let ro: ResizeObserver | null = null; let cur: Element | null = null
  const setH = () => { const n = document.querySelector('nav.bnav'); const h = n && getComputedStyle(n).display !== 'none' ? Math.ceil(n.getBoundingClientRect().height) : 0; document.documentElement.style.setProperty('--bnav-h', h + 'px') }
  const watch = () => { const n = document.querySelector('nav.bnav'); if (n !== cur) { ro?.disconnect(); cur = n; if (n && 'ResizeObserver' in window) { ro = new ResizeObserver(setH); ro.observe(n) } } setH() }
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true }); window.addEventListener('resize', setH); watch()
}

// 0.16.1: hairline under the header once the page scrolls (keeps the header readable without a blur layer)
{
  const onScroll = () => document.documentElement.classList.toggle('scrolled', window.scrollY > 4)
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
}

/** banner shown when a new build is ready (see service worker registration above) */
export function showUpdateBanner() {
  if (document.querySelector('.upd-banner')) return
  const d = document.createElement('div'); d.className = 'upd-banner'; d.setAttribute('role', 'status')
  d.innerHTML = '<span>فيه نسخة جديدة من توكن. بياناتك محفوظة.</span><button type="button" class="btn sm pri">حدّث دلوقتي</button><button type="button" class="icon-btn plain" aria-label="بعدين">✕</button>'
  d.querySelector('.btn')!.addEventListener('click', () => location.reload())
  d.querySelector('.icon-btn')!.addEventListener('click', () => d.remove())
  document.body.appendChild(d)
}
;(window as unknown as { __tokenShowUpdate: () => void }).__tokenShowUpdate = showUpdateBanner // test hook

// 0.16.1: visible viewport height (shrinks when the iOS/Android keyboard opens) for sheets with a search field
{
  const vv = window.visualViewport
  const set = () => document.documentElement.style.setProperty('--vvh', Math.round(vv ? vv.height : window.innerHeight) + 'px')
  vv?.addEventListener('resize', set); window.addEventListener('resize', set); set()
}

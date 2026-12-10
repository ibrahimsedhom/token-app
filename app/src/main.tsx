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
    if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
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

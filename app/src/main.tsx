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
window.visualViewport?.addEventListener('resize', keepFocusedVisible)
window.addEventListener('resize', keepFocusedVisible)
document.addEventListener('focusin', () => setTimeout(keepFocusedVisible, 250))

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

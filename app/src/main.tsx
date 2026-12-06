import { MediaProvider } from './media'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App, { NavProvider } from './App'
import { StoreProvider } from './store'
import { UIProvider } from './ui'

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

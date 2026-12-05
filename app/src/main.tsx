import { MediaProvider } from './media'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App, { NavProvider } from './App'
import { StoreProvider } from './store'
import { UIProvider } from './ui'

createRoot(document.getElementById('root')!).render(
  <MediaProvider><StoreProvider><NavProvider><UIProvider><App /></UIProvider></NavProvider></StoreProvider></MediaProvider>,
)

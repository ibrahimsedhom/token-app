import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { genImage } from './art'

/* Local media store for the prototype: uploaded images stay in this browser's IndexedDB
   (never in the repository or the published page). Falls back to memory if storage is blocked. */
const DB = 'token-media-v1', STORE = 'img'
const mem = new Map<string, string>()
let db: IDBDatabase | null = null
function open(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const rq = indexedDB.open(DB, 1)
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE)
      rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); rq.onblocked = () => res(null)
    } catch { res(null) }
  })
}
const tx = (mode: IDBTransactionMode) => db!.transaction(STORE, mode).objectStore(STORE)

interface Media { ready: boolean; persistent: boolean; rev: number; resolve: (ref?: string) => string | undefined; put: (dataUrl: string) => string; remove: (ref?: string) => void; clear: () => void; stats: () => { count: number; kb: number } }
const Ctx = createContext<Media | null>(null)
export const useMedia = () => useContext(Ctx)!
let idn = 0

export function MediaProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false); const [persistent, setPersistent] = useState(false); const [rev, setRev] = useState(0)
  useEffect(() => {
    let alive = true
    open().then((d) => {
      db = d; if (!d) { if (alive) { setReady(true) } return }
      try {
        const keys = tx('readonly').getAllKeys(); const vals = tx('readonly').getAll()
        let done = 0; const fin = () => { if (++done < 2) return; (keys.result as string[]).forEach((k, i) => mem.set(k, (vals.result as string[])[i])); if (alive) { setPersistent(true); setReady(true); setRev((r) => r + 1) } }
        keys.onsuccess = fin; vals.onsuccess = fin; keys.onerror = vals.onerror = () => alive && setReady(true)
      } catch { if (alive) setReady(true) }
    })
    return () => { alive = false }
  }, [])
  const api = useMemo<Media>(() => ({
    ready, persistent, rev,
    resolve: (ref) => { if (!ref) return undefined; if (ref.startsWith('gen:')) return genImage(ref); if (ref.startsWith('media:')) return mem.get(ref.slice(6)); if (ref.startsWith('data:')) return ref; return undefined },
    put: (dataUrl) => { const id = 'm' + Date.now().toString(36) + (++idn).toString(36); mem.set(id, dataUrl); try { if (db) tx('readwrite').put(dataUrl, id) } catch { /* memory only */ } setRev((r) => r + 1); return 'media:' + id },
    remove: (ref) => { if (!ref?.startsWith('media:')) return; const id = ref.slice(6); mem.delete(id); try { if (db) tx('readwrite').delete(id) } catch { /* */ } setRev((r) => r + 1) },
    clear: () => { mem.clear(); try { if (db) tx('readwrite').clear() } catch { /* */ } setRev((r) => r + 1) },
    stats: () => { let kb = 0; mem.forEach((v) => { kb += v.length * 0.75 / 1024 }); return { count: mem.size, kb: Math.round(kb) } },
  }), [ready, persistent, rev])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

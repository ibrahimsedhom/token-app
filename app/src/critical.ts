/* React hook: register a critical operation while a screen is in it (§215). Updates are deferred until it ends. */
import { useEffect } from 'react'
import { markCritical } from './store-ops'
export function useCritical(key: string, why: string | null | false) {
  useEffect(() => { markCritical(key, why || null); return () => markCritical(key, null) }, [key, why])
}

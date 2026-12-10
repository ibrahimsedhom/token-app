import { useEffect, useRef, useState, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { LogoMark } from './logo'
import { sound, type SoundEvent } from './sound'

/* One loading system for the whole prototype: spinner, branded loader, skeletons, progress, button and refresh states.
   Delays are short and only used where an operation would really wait on a server. */
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function Spinner({ size = 18, light }: { size?: number; light?: boolean }) {
  return <span className={'tk-spin' + (light ? ' light' : '')} style={{ width: size, height: size }} role="presentation" />
}
export function BrandLoader({ label = 'جاري التحميل', sub }: { label?: string; sub?: string }) {
  return (
    <div className="brand-loader" role="status" aria-live="polite">
      <div className="bl-mark"><span className="bl-ring" /><LogoMark size={64} /></div>
      <b>{label}</b>{sub && <span className="tiny mute">{sub}</span>}
    </div>
  )
}
export function FullPageLoader({ label, sub }: { label?: string; sub?: string }) {
  return <div className="full-loader"><BrandLoader label={label} sub={sub} /></div>
}
export function Skel({ h = 14, w = '100%', r = 8 }: { h?: number; w?: number | string; r?: number }) { return <span className="skel" style={{ display: 'block', height: h, width: w, borderRadius: r }} /> }
export function SkelList({ n = 5 }: { n?: number }) {
  return <div className="list" aria-hidden="true">{Array.from({ length: n }, (_, i) => <div key={i} className="li"><span className="skel" style={{ width: 36, height: 36, borderRadius: '50%', flex: 'none' }} /><div className="grow stack" style={{ gap: 6 }}><Skel h={12} w={`${60 - (i % 3) * 10}%`} /><Skel h={10} w="40%" /></div></div>)}</div>
}
export function SkelCards({ n = 3 }: { n?: number }) {
  return <div className="stack" aria-hidden="true">{Array.from({ length: n }, (_, i) => <div key={i} className="card stack" style={{ gap: 8 }}><Skel h={14} w="50%" /><Skel h={10} /><Skel h={10} w="70%" /></div>)}</div>
}
export function SkelEvents({ n = 2 }: { n?: number }) {
  return <div className="stack" aria-hidden="true">{Array.from({ length: n }, (_, i) => <div key={i} className="card" style={{ padding: 0, overflow: 'hidden' }}><span className="skel" style={{ display: 'block', aspectRatio: '21/9', borderRadius: 0 }} /><div className="stack" style={{ padding: 14, gap: 8 }}><Skel h={14} w="60%" /><Skel h={10} w="40%" /></div></div>)}</div>
}
export function SkelTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return <div className="card" aria-hidden="true" style={{ padding: 10 }}>{Array.from({ length: rows }, (_, r) => <div key={r} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols},1fr)`, gap: 10, padding: '8px 0', borderBottom: r < rows - 1 ? '1px solid var(--line)' : 0 }}>{Array.from({ length: cols }, (_, c) => <Skel key={c} h={r === 0 ? 10 : 12} w={c === 0 ? '80%' : '50%'} />)}</div>)}</div>
}
export function SectionLoader({ label = 'جاري التحميل', rows = 3, kind = 'list' }: { label?: string; rows?: number; kind?: 'list' | 'cards' | 'events' | 'table' }) {
  return <div role="status" aria-live="polite" aria-label={label} style={{ marginTop: 10 }}><div className="row tiny mute" style={{ gap: 8, marginBottom: 8 }}><Spinner size={14} /> {label}</div>{kind === 'cards' ? <SkelCards n={rows} /> : kind === 'events' ? <SkelEvents n={rows} /> : kind === 'table' ? <SkelTable rows={rows} /> : <SkelList n={rows} />}</div>
}
export function ProgressBar({ value, label, indeterminate }: { value?: number; label?: string; indeterminate?: boolean }) {
  return (
    <div className="stack" style={{ gap: 4 }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={indeterminate ? undefined : Math.round(value ?? 0)} aria-label={label}>
      {label && <div className="row between tiny"><span>{label}</span>{!indeterminate && <span className="num">{Math.round(value ?? 0)}%</span>}</div>}
      <div className={'tk-progress' + (indeterminate ? ' ind' : '')}><i style={{ width: indeterminate ? undefined : `${Math.min(100, Math.max(0, value ?? 0))}%` }} /></div>
    </div>
  )
}
/** short warm-up so heavy screens show skeletons instead of popping; skipped for reduced motion */
export function useWarm(ms = 260) {
  const [ready, setReady] = useState(() => reduced())
  useEffect(() => { if (ready) return; const t = window.setTimeout(() => setReady(true), ms); return () => window.clearTimeout(t) }, [])
  return ready
}

type Res = { ok: boolean; msg: string; data?: unknown } | void
/** button that shows a spinner, blocks duplicate submissions and plays the matching sound */
export function AsyncButton<T extends Res = Res>({ onRun, children, className = 'btn pri', busy: busyLabel, delay = 420, disabled, style, ariaLabel, okSound, onDone }: {
  onRun: () => T | Promise<T>; children: ReactNode; className?: string; busy?: string; delay?: number; disabled?: boolean; style?: React.CSSProperties; ariaLabel?: string; okSound?: SoundEvent | false; onDone?: (r: T) => void
}) {
  const [busy, setBusy] = useState(false); const lock = useRef(false); const alive = useRef(true)
  useEffect(() => () => { alive.current = false }, [])
  const run = async () => {
    if (lock.current) return
    lock.current = true; setBusy(true)
    try {
      await wait(reduced() ? Math.min(delay, 120) : delay)
      const r = await onRun()
      if (r && typeof r === 'object' && 'ok' in r) { if (r.ok) { if (okSound !== false) sound.play(okSound ?? 'success') } else sound.play('error') }
      onDone?.(r)
    } finally { lock.current = false; if (alive.current) setBusy(false) }
  }
  return <button type="button" className={className + (busy ? ' is-busy' : '')} style={style} aria-label={ariaLabel} aria-busy={busy} aria-disabled={busy || disabled} disabled={disabled} onClick={() => { if (!busy) run() }}><span className="btn-lbl">{children}</span>{busy && <span className="btn-busy" role="status"><Spinner light={className.includes('pri') || className.includes('danger')} /> {busyLabel ?? 'جاري التنفيذ'}</span>}</button>
}
export function RefreshButton({ onRefresh, label = 'تحديث' }: { onRefresh: () => void | Promise<void>; label?: string }) {
  const [busy, setBusy] = useState(false)
  return <button className="btn sm ghost" aria-busy={busy} disabled={busy} onClick={async () => { setBusy(true); await wait(500); await onRefresh(); setBusy(false) }}><RefreshCw size={15} className={busy ? 'spin-ic' : ''} /> {busy ? 'بنحدّث…' : label}</button>
}
/** thin progress line shown on each screen change */
export function PageBar({ k }: { k: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => { setOn(true); const t = window.setTimeout(() => setOn(false), 380); return () => window.clearTimeout(t) }, [k])
  return on ? <div className="page-bar" aria-hidden="true" /> : null
}

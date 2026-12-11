import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useMedia } from './media'
import type React from 'react'
import { CircleCheck, CircleAlert, X, Search, Lock, ChevronRight, Inbox, WifiOff, TriangleAlert } from 'lucide-react'
import type { BookingStatus } from './types'
import { STATUS_LABEL, STATUS_TONE } from './engine/rules'
import { sound, type SoundEvent } from './sound'
import { LogoMark } from './logo'

/* ---------- overlays ---------- */
type Toast = { id: number; kind: 'ok' | 'err' | 'info' | 'warn'; text: string }
type Sheet = { title?: string; body: ReactNode } | null
type Confirm = { title: string; body?: ReactNode; ok: string; danger?: boolean; onOk: () => void; onCancel?: () => void } | null
/** every toast also plays its sound (success / warning / error) unless a specific sound was already played */
interface UICtx { toast: (text: string, kind?: Toast['kind'], opts?: { sound?: SoundEvent | false }) => void; sheet: (s: Sheet) => void; confirm: (c: Confirm) => void; closeSheet: () => void; busy: (label: string, ms?: number) => Promise<void> }
const C = createContext<UICtx | null>(null)
export const useUI = () => useContext(C)!

export function UIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [sheet, setSheet] = useState<Sheet>(null)
  const [conf, setConf] = useState<Confirm>(null)
  const [busyL, setBusyL] = useState<string | null>(null)
  const busy = useCallback((label: string, ms = 500) => new Promise<void>((res) => { setBusyL(label); window.setTimeout(() => { setBusyL(null); res() }, ms) }), [])
  const toast = useCallback((text: string, kind: Toast['kind'] = 'ok', opts?: { sound?: SoundEvent | false }) => {
    if (opts?.sound !== false) sound.play(opts?.sound ?? (kind === 'err' ? 'error' : kind === 'warn' ? 'warning' : kind === 'ok' ? 'success' : 'notify'))
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-2), { id, kind, text }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSheet(null); setConf((c) => { c?.onCancel?.(); return null }) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  return (
    <C.Provider value={{ toast, sheet: setSheet, confirm: setConf, closeSheet: () => setSheet(null), busy }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={'toast ' + t.kind}>
            {t.kind === 'err' || t.kind === 'warn' ? <CircleAlert size={20} /> : <CircleCheck size={20} />}
            <span className="grow">{t.text}</span>
          </div>
        ))}
      </div>
      {busyL && <div className="scrim dialog-wrap" style={{ zIndex: 80 }} role="status" aria-live="polite"><div className="dialog" style={{ maxWidth: 260, padding: 8 }}><BrandLoaderInline label={busyL} /></div></div>}
      {sheet && (
        <div className="scrim" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={sheet.title} onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            {sheet.title && <div className="row between" style={{ marginBottom: 12 }}><h2>{sheet.title}</h2><button className="icon-btn plain" aria-label="إغلاق" onClick={() => setSheet(null)}><X size={20} /></button></div>}
            {sheet.body}
          </div>
        </div>
      )}
      {conf && (
        <div className="scrim dialog-wrap" onClick={() => { conf.onCancel?.(); setConf(null) }}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-label={conf.title} onClick={(e) => e.stopPropagation()}>
            <h2>{conf.title}</h2>
            {conf.body && <div className="mute small" style={{ marginTop: 8 }}>{conf.body}</div>}
            <div className="row" style={{ marginTop: 18 }}>
              <button className="btn sec grow" onClick={() => { conf.onCancel?.(); setConf(null) }}>رجوع</button>
              <button className={'btn grow ' + (conf.danger ? 'danger' : 'pri')} onClick={() => { const f = conf.onOk; setConf(null); f() }}>{conf.ok}</button>
            </div>
          </div>
        </div>
      )}
    </C.Provider>
  )
}

/* ---------- primitives ---------- */
export function Avatar({ name, hue, size = 40, src }: { name: string; hue: number; size?: number; src?: string }) {
  const url = useMedia()?.resolve(src)
  if (url) return <img className="av av-img" src={url} alt="" aria-hidden="true" style={{ width: size, height: size }} />
  const parts = name.replace('أ. ', '').split(' ')
  const init = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')
  return <span className="av" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(150deg, hsl(${hue} 42% 52%), hsl(${(hue + 30) % 360} 45% 36%))` }}>{init}</span>
}
/** resolved image with graceful fallback (illustration, initials or nothing) */
export function Img({ src, alt = '', className, style, fallback }: { src?: string; alt?: string; className?: string; style?: React.CSSProperties; fallback?: ReactNode }) {
  const url = useMedia()?.resolve(src)
  const [st, setSt] = useState<'load' | 'ok' | 'err'>('load'); const [n, setN] = useState(0)
  useEffect(() => { setSt('load') }, [url])
  if (!url) return <>{fallback ?? null}</>
  if (st === 'err') return <button type="button" className={className + ' img-err'} style={{ ...style, display: 'grid', placeItems: 'center', border: '1px dashed var(--line)', background: 'var(--surf2)', color: 'var(--mute)', fontSize: 11 }} onClick={() => { setSt('load'); setN(n + 1) }} aria-label="الصورة ما اتحملتش، اضغط علشان تحاول تاني">↻</button>
  return <img key={n} src={url} alt={alt} className={(className ?? '') + (st === 'load' ? ' img-ph' : '')} style={style} loading="lazy" onLoad={() => setSt('ok')} onError={() => setSt('err')} />
}
export function Badge({ tone = 'mute', children }: { tone?: 'ok' | 'warn' | 'err' | 'info' | 'mute' | 'gold' | 'pri'; children: ReactNode }) { return <span className={'badge ' + tone}>{children}</span> }
export function StatusBadge({ s }: { s: BookingStatus }) { return <Badge tone={STATUS_TONE[s]}>{STATUS_LABEL[s]}</Badge> }
export function Bar({ value, tone = '' }: { value: number; tone?: string }) { return <div className={'bar ' + tone} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: Math.max(0, Math.min(100, value)) + '%' }} /></div> }
export function Section({ title, action, children }: { title?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return <section className="section">{(title || action) && <div className="sec-h">{typeof title === 'string' ? <h2>{title}</h2> : title}{action}</div>}{children}</section>
}
export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return <div className="empty"><div className="em-ic">{icon ?? <Inbox size={26} />}</div><b style={{ color: 'var(--ink)' }}>{title}</b>{text && <span className="small">{text}</span>}{action}</div>
}
export function Denied({ onHome }: { onHome: () => void }) {
  return (
    <div className="denied">
      <div className="em-ic" style={{ width: 72, height: 72, borderRadius: 24, display: 'grid', placeItems: 'center', background: 'var(--err-l)', color: 'var(--err)' }}><Lock size={32} /></div>
      <h2>الصفحة دي مش متاحة لدورك</h2>
      <p className="mute small" style={{ maxWidth: 300 }}>كل دور ليه شاشاته بس. لو محتاج الصلاحية دي كلّم أمين الخدمة.</p>
      <p className="tiny mute">الحماية هنا في النموذج من ناحية الواجهة بس، والتطبيق الحقيقي لازم يتحقق من الصلاحيات على السيرفر.</p>
      <button className="btn pri" onClick={onHome}>ارجع للرئيسية</button>
    </div>
  )
}
export function Offline({ queued }: { queued: number }) { return <div className="offline-bar"><WifiOff size={16} /> مفيش إنترنت{queued ? ` — ${queued} مستنيين يتبعتوا` : ''}</div> }
export function Warn({ children, tone = 'warn' }: { children: ReactNode; tone?: 'warn' | 'err' | 'info' | 'ok' }) {
  return <div className={'scan-result ' + tone} style={{ alignItems: 'center' }}><TriangleAlert size={18} style={{ flex: 'none', color: `var(--${tone === 'ok' ? 'ok' : tone})` }} /><div className="small grow">{children}</div></div>
}
export function Skeleton({ h = 16, w = '100%' }: { h?: number; w?: number | string }) { return <div className="skel" style={{ height: h, width: w }} /> }
export function SearchBox({ value, onChange, placeholder, id }: { value: string; onChange: (v: string) => void; placeholder: string; id: string }) {
  return <div className="search"><Search size={18} /><label htmlFor={id} className="sr" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{placeholder}</label><input id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} type="search" /></div>
}
export function Chips<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
  return <div className="chips" role="group" aria-label={label}>{items.map((i) => <button key={i.id} className="chip" aria-pressed={value === i.id} onClick={() => onChange(i.id)}>{i.label}{i.count != null ? ` (${i.count})` : ''}</button>)}</div>
}
export function Seg<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{items.map((i) => <button key={i.id} aria-pressed={value === i.id} onClick={() => onChange(i.id)}>{i.label}</button>)}</div>
}
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
}
export function Row({ icon, title, sub, end, onClick, 'aria-label': al }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; end?: ReactNode; onClick?: () => void; 'aria-label'?: string }) {
  const inner = <>{icon}<div className="grow"><div className="t">{title}</div>{sub && <div className="s">{sub}</div>}</div>{end ?? (onClick ? <ChevronRight size={18} className="mute" style={{ transform: 'scaleX(-1)' }} /> : null)}</>
  return onClick ? <button className="li" aria-label={al} onClick={onClick}>{inner}</button> : <div className="li" aria-label={al}>{inner}</div>
}
export function IconTile({ children, tone = 'pri' }: { children: ReactNode; tone?: string }) {
  const bg: Record<string, string> = { pri: 'var(--pri-l)', ok: 'var(--ok-l)', warn: 'var(--warn-l)', err: 'var(--err-l)', info: 'var(--info-l)', gold: 'color-mix(in srgb,var(--gold) 20%,transparent)' }
  const fg: Record<string, string> = { pri: 'var(--pri-ink)', ok: 'var(--ok)', warn: 'var(--warn)', err: 'var(--err)', info: 'var(--info)', gold: 'var(--gold-ink)' }
  return <span style={{ width: 40, height: 40, borderRadius: 13, display: 'grid', placeItems: 'center', background: bg[tone], color: fg[tone], flex: 'none' }}>{children}</span>
}
export function Field({ label, id, children, hint }: { label: string; id: string; children: ReactNode; hint?: string }) {
  return <div className="field"><label htmlFor={id}>{label}</label>{children}{hint && <span className="tiny mute">{hint}</span>}</div>
}
export function Stepper({ value, onChange, min, max, step = 1, label, suffix }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label: string; suffix?: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button aria-label={'قلّل ' + label} onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min}>−</button>
      <span className="num" style={{ minWidth: 70, textAlign: 'center', fontWeight: 700, fontSize: 20 }}>{value.toLocaleString('en-US')}{suffix}</span>
      <button aria-label={'زوّد ' + label} onClick={() => onChange(Math.min(max, value + step))} disabled={value >= max}>+</button>
    </div>
  )
}

/* ---------- 0.16 button group: equal height and width; a button moves to its own row when the labels don't fit ---------- */
export function ButtonGroup({ children, style, label, className = '' }: { children: ReactNode; style?: React.CSSProperties; label?: string; className?: string }) {
  return <div className={'btn-group ' + className} role="group" aria-label={label} style={style}>{children}</div>
}
/* ---------- QR drawing (simulation) ---------- */
export function QRGraphic({ code, size = 220, center }: { code: string; size?: number; center?: ReactNode }) {
  const N = 29
  let h = 0
  for (let i = 0; i < code.length; i++) h = (Math.imul(h, 31) + code.charCodeAt(i)) | 0
  const rnd = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5) | 0; return ((h >>> 0) % 1000) / 1000 }
  const cells: string[] = []
  const finder = (r: number, c: number) => {
    for (const [br, bc] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
      const y = r - br, x = c - bc
      if (y >= -1 && y <= 7 && x >= -1 && x <= 7) return y >= 0 && y <= 6 && x >= 0 && x <= 6 && (y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4)) ? 1 : 0
    }
    return -1
  }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    let on = finder(r, c)
    if (on === -1) on = rnd() > 0.52 ? 1 : 0
    if (Math.abs(r - N / 2 + 0.5) < 4 && Math.abs(c - N / 2 + 0.5) < 4) on = 0
    if (on) cells.push(`M${c} ${r}h1v1h-1z`)
  }
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} role="img" aria-label="كود الحضور الشخصي" shapeRendering="crispEdges"><path d={cells.join('')} fill="#242124" /></svg>
      {center && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{center}</div>}
    </div>
  )
}

/* ---------- charts ---------- */
export function LineChart({ data, labels, suffix = '%', tone = 'var(--pri)' }: { data: number[]; labels: string[]; suffix?: string; tone?: string }) {
  const max = Math.max(...data, 1), min = Math.min(...data, 0)
  const W = 100, H = 60
  const pts = data.map((v, i) => [(i / Math.max(1, data.length - 1)) * W, H - ((v - min) / (max - min || 1)) * (H - 8) - 4])
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' ')
  return (
    <div>
      <div className="chart" style={{ height: 150 }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }} aria-hidden="true">
          <path d={d + ` L${W} ${H} L0 ${H} Z`} fill={tone} opacity="0.1" />
          <path d={d} fill="none" stroke={tone} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        <div className="num" style={{ position: 'absolute', insetInlineEnd: 0, top: -4, fontSize: 13, fontWeight: 700, color: tone }}>{Math.round(data[data.length - 1])}{suffix}</div>
      </div>
      <div className="row between tiny mute" style={{ marginTop: 6, direction: 'ltr' }}>{labels.filter((_, i) => i % Math.ceil(labels.length / 6) === 0 || i === labels.length - 1).map((l, i) => <span key={i}>{l}</span>)}</div>
    </div>
  )
}
export function HBars({ rows, fmt = (v: number) => String(v), max }: { rows: { label: string; value: number; tone?: string; mark?: boolean }[]; fmt?: (v: number) => string; max?: number }) {
  const m = max ?? Math.max(...rows.map((r) => r.value), 1)
  return <div>{rows.map((r, i) => <div className="hbar" key={i}><span style={{ fontWeight: r.mark ? 700 : 400, color: r.mark ? 'var(--pri-ink)' : undefined }}>{r.label}</span><div className="b"><i style={{ width: (r.value / m) * 100 + '%', background: r.tone }} /></div><span className="num" style={{ fontWeight: 600 }}>{fmt(r.value)}</span></div>)}</div>
}

function BrandLoaderInline({ label }: { label: string }) {
  return <div className="brand-loader" style={{ padding: 14 }}><div className="bl-mark" style={{ width: 72, height: 72 }}><span className="bl-ring" /><LogoMark size={46} /></div><b className="small">{label}</b></div>
}

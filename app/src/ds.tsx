/* TOKEN design system 0.16.1 — shared components for the issues reported from real iPhones:
   InputActionGroup, SmartSelect + SearchableBottomSheet (Arabic smart search, virtualised), ResponsiveChipGroup,
   FormField, LoadingButton, EmptyState, ErrorState, FloatingAction. Existing primitives stay in ui.tsx. */
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type React from 'react'
import { Check, ChevronDown, Search, X, CircleAlert, RefreshCw } from 'lucide-react'
import { Avatar, Empty, Field } from './ui'
import { AsyncButton } from './loading'

/* ---------- Arabic smart search ---------- */
const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g
/** search key only — the stored name is never changed. Removes diacritics and tatweel, unifies alef forms (أ إ آ ٱ → ا),
 *  ى → ي, ة → ه, ؤ → و, ئ → ي, Arabic-Indic digits → 0-9, lower-cases Latin letters. */
export function normalizeAr(s: string): string {
  return (s || '').replace(TASHKEEL, '').replace(/ـ/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .toLowerCase().replace(/\s+/g, ' ').trim()
}
/** every word of the query must appear in the item (any order, any part of a word) */
export function smartMatch(query: string, haystack: string): boolean {
  const q = normalizeAr(query); if (!q) return true
  const h = normalizeAr(haystack)
  return q.split(' ').every((w) => h.includes(w))
}
/** ranking: whole-name start > word start > anywhere */
function rank(query: string, label: string): number {
  const q = normalizeAr(query), l = normalizeAr(label)
  if (!q) return 0
  if (l.startsWith(q)) return 0
  if (l.split(' ').some((w) => w.startsWith(q.split(' ')[0]))) return 1
  return 2
}
;(globalThis as unknown as { __tokenSearch: unknown }).__tokenSearch = { normalizeAr, smartMatch } // test hook

/* ---------- InputActionGroup ---------- */
/** a field and its action buttons on one line: same height, same top and bottom, centred icons, nothing moves on focus,
 *  loading or disabled. Children: one <input> (or SmartSelect trigger) and one or more buttons. */
export function InputActionGroup({ children, label, style }: { children: ReactNode; label?: string; style?: React.CSSProperties }) {
  return <div className="iag" role="group" aria-label={label} style={style}>{children}</div>
}

/* ---------- FormField / LoadingButton / EmptyState / ErrorState ---------- */
export function FormField({ label, id, children, hint, error }: { label: string; id: string; children: ReactNode; hint?: string; error?: string }) {
  return <Field label={label} id={id} hint={hint}>{children}{error && <span className="field-err tiny" role="alert"><CircleAlert size={14} /> {error}</span>}</Field>
}
export const LoadingButton = AsyncButton
export const EmptyState = Empty
export function ErrorState({ title, text, onRetry }: { title: string; text?: string; onRetry?: () => void }) {
  return <div className="empty err-state" role="alert"><CircleAlert size={26} className="errc" /><b>{title}</b>{text && <span className="small mute">{text}</span>}{onRetry && <button className="btn sm sec" onClick={onRetry}><RefreshCw size={16} /> حاول تاني</button>}</div>
}

/* ---------- ResponsiveChipGroup ---------- */
/** single-choice chips that wrap onto as many rows as needed (never cut off at the screen edge) */
export function ResponsiveChipGroup<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return <div className="chips wrap rcg" role="radiogroup" aria-label={label}>{items.map((i) => <button key={i.id} type="button" role="radio" className="chip" aria-checked={value === i.id} aria-pressed={value === i.id} onClick={() => onChange(i.id)}>{i.label}</button>)}</div>
}

/* ---------- SmartSelect + SearchableBottomSheet ---------- */
export type SmartItem = { id: string; label: string; sub?: string; avatar?: { name: string; hue: number; src?: string }; /** extra search words (e.g. username when permitted) — not shown */ keys?: string; disabled?: boolean }
const ROW_H = 60
function useWide() { const [w, setW] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 700); useEffect(() => { const f = () => setW(window.innerWidth >= 700); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, []); return w }

export function SearchableBottomSheet({ title, items, value, onPick, onClose, searchLabel = 'دوّر بالاسم', emptyText = 'مفيش نتايج بالاسم ده', loading }: { title: string; items: SmartItem[]; value?: string; onPick: (id: string) => void; onClose: () => void; searchLabel?: string; emptyText?: string; loading?: boolean }) {
  const [q, setQ] = useState(''); const dq = useDeferredValue(q)
  const wide = useWide()
  const listRef = useRef<HTMLDivElement>(null); const inRef = useRef<HTMLInputElement>(null)
  const [top, setTop] = useState(0); const [vh, setVh] = useState(420)
  const res = useMemo(() => {
    if (!dq.trim()) return items
    const out = items.filter((i) => smartMatch(dq, i.label + ' ' + (i.sub ?? '') + ' ' + (i.keys ?? '')))
    return out.map((i, n) => ({ i, n, r: rank(dq, i.label) })).sort((a, b) => a.r - b.r || a.n - b.n).map((x) => x.i)
  }, [items, dq])
  useEffect(() => { if (wide) inRef.current?.focus() }, [wide])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [onClose])
  useEffect(() => { const el = listRef.current; if (!el) return; const f = () => setVh(el.clientHeight || 420); f(); const ro = 'ResizeObserver' in window ? new ResizeObserver(f) : null; ro?.observe(el); return () => ro?.disconnect() }, [])
  useEffect(() => { // start with the chosen item in view
    if (!value || dq) return; const at = res.findIndex((i) => i.id === value); if (at > 3 && listRef.current) listRef.current.scrollTop = (at - 2) * ROW_H
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = 0; setTop(0) }, [dq])
  const first = Math.max(0, Math.floor(top / ROW_H) - 6); const last = Math.min(res.length, Math.ceil((top + vh) / ROW_H) + 6)
  const stale = q !== dq
  return createPortal(
    <div className={'scrim ss-scrim' + (wide ? ' wide-dlg' : '')} onClick={onClose}>
      <div className="ss-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        {!wide && <div className="grab" />}
        <div className="ss-head"><h2>{title}</h2><button type="button" className="icon-btn plain" aria-label="إغلاق" onClick={onClose}><X size={20} /></button></div>
        <div className="ss-search search">
          <Search size={18} />
          <input ref={inRef} className="input" type="search" inputMode="search" enterKeyHint="search" autoComplete="off" aria-label={searchLabel} placeholder={searchLabel} value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button type="button" className="ss-clear" aria-label="امسح البحث" onClick={() => { setQ(''); inRef.current?.focus() }}><X size={16} /></button>}
        </div>
        <div className="ss-count tiny mute" aria-live="polite">{loading ? 'بنحمّل…' : stale ? 'بندوّر…' : res.length === items.length ? `${items.length} اختيار` : `${res.length} نتيجة من ${items.length}`}</div>
        <div ref={listRef} className="ss-list" role="listbox" aria-label={title} onScroll={(e) => setTop((e.target as HTMLDivElement).scrollTop)}>
          {loading ? <div className="ss-skel">{[0, 1, 2, 3, 4].map((n) => <div key={n} className="skel" style={{ height: ROW_H - 12 }} />)}</div>
            : res.length === 0 ? <Empty icon={<Search size={24} />} title={emptyText} text="جرّب جزء من الاسم أو الاسم الأول بس" />
            : <div style={{ height: res.length * ROW_H, position: 'relative' }}>
              {res.slice(first, last).map((it, k) => { const idx = first + k; const sel = it.id === value
                return <button key={it.id} type="button" role="option" data-id={it.id} aria-selected={sel} disabled={it.disabled} className={'ss-row' + (sel ? ' sel' : '')} style={{ top: idx * ROW_H, height: ROW_H }} onClick={() => onPick(it.id)}>
                  {it.avatar && <Avatar name={it.avatar.name} hue={it.avatar.hue} src={it.avatar.src} size={38} />}
                  <span className="ss-txt"><span className="ss-l">{it.label}</span>{it.sub && <span className="ss-s">{it.sub}</span>}</span>
                  {sel && <Check size={20} className="pri" aria-label="مختار" />}
                </button> })}
            </div>}
        </div>
      </div>
    </div>, document.body)
}

/** SmartSelect: a field that opens a searchable list (bottom sheet on phones, dialog on large screens). The caller passes
 *  only the items the user may see — scope and permissions are applied before searching, never after. */
export function SmartSelect({ id, label, value, onChange, items, title, placeholder = 'اختار…', searchLabel, emptyText, loading, disabled, ariaLabel }: { id: string; label?: string; value: string; onChange: (id: string) => void; items: SmartItem[]; title?: string; placeholder?: string; searchLabel?: string; emptyText?: string; loading?: boolean; disabled?: boolean; ariaLabel?: string }) {
  const [open, setOpen] = useState(false)
  const cur = items.find((i) => i.id === value)
  const trigger = <button id={id} type="button" className="input ss-trigger" aria-label={ariaLabel ? `${ariaLabel}: ${cur ? cur.label : placeholder}` : undefined} aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={() => setOpen(true)} data-value={value}>
    {cur?.avatar && <Avatar name={cur.avatar.name} hue={cur.avatar.hue} src={cur.avatar.src} size={28} />}
    <span className={'ss-val' + (cur ? '' : ' mute')}>{cur ? cur.label : placeholder}</span>
    <ChevronDown size={18} className="ss-chev" aria-hidden="true" />
  </button>
  return <>
    {label ? <Field label={label} id={id}>{trigger}</Field> : trigger}
    {open && <SearchableBottomSheet title={title ?? label ?? 'اختار'} items={items} value={value} loading={loading} searchLabel={searchLabel} emptyText={emptyText} onClose={() => setOpen(false)} onPick={(v) => { onChange(v); setOpen(false); window.setTimeout(() => document.getElementById(id)?.focus(), 0) }} />}
  </>
}

/** AutoSelect: a native select while the list is short, SmartSelect (search, photos, virtualised list) once it grows:
 *  people pickers switch above 8 people, other lists (church, service, family, class, event) above 20 options —
 *  small fixed lists are not made more complex. Manual attendance always uses SmartSelect. */
export function AutoSelect({ id, label, value, onChange, options, empty, people, threshold = 20, title, hint, disabled, ariaLabel, style }: { id?: string; label?: string; value: string; onChange: (v: string) => void; options: SmartItem[]; empty?: string; people?: boolean; threshold?: number; title?: string; hint?: string; disabled?: boolean; ariaLabel?: string; style?: React.CSSProperties }) {
  const fid = id ?? 'as-' + (ariaLabel ?? label ?? 'x').replace(/\s+/g, '-')
  if (options.length > (people ? Math.min(threshold, 8) : threshold)) {
    const items = empty !== undefined ? [{ id: '', label: empty }, ...options] : options
    const ss = <SmartSelect id={fid} value={value} onChange={onChange} items={items} title={title ?? label ?? ariaLabel} placeholder={empty ?? 'اختار…'} disabled={disabled} ariaLabel={label ? undefined : ariaLabel} />
    return label ? <Field label={label} id={fid} hint={hint}>{ss}</Field> : <div className="as-wrap" style={style} data-label={ariaLabel}>{ss}</div>
  }
  const sel = <select id={fid} className="input" value={value} disabled={disabled} aria-label={label ? undefined : ariaLabel} style={style} onChange={(e) => onChange(e.target.value)}>{empty !== undefined && <option value="">{empty}</option>}{options.map((o) => <option key={o.id} value={o.id} disabled={o.disabled}>{o.label}{o.sub ? ` — ${o.sub}` : ''}</option>)}</select>
  return label ? <Field label={label} id={fid} hint={hint}>{sel}</Field> : sel
}

/* ---------- FloatingAction ---------- */
export function FloatingAction({ label, icon, onClick, className = '' }: { label: string; icon: ReactNode; onClick: () => void; className?: string }) {
  return <button type="button" className={'fab ' + className} aria-label={label} title={label} onClick={onClick}>{icon}</button>
}

/** list items for people pickers (photo + name + one line of context) */
export const personItem = (x: { id: string; name: string; hue: number; photo?: string; username?: string }, sub?: string, withUsername = false): SmartItem => ({ id: x.id, label: x.name, sub, avatar: { name: x.name, hue: x.hue, src: x.photo }, keys: withUsername ? x.username : undefined })

/** test hook: mount a SearchableBottomSheet with n fictional items and report timings (performance check 10…10,000) */
;(globalThis as unknown as { __tokenSSBench: unknown }).__tokenSSBench = (n: number) => {
  const names = ['مارينا', 'كيرلس', 'مريم', 'بيشوي', 'يوستينا', 'أبانوب', 'دميانة', 'مينا', 'كاترين', 'إيريني']
  const fam = ['عادل', 'جرجس', 'فايز', 'سمير', 'نبيل', 'رزق', 'حنا', 'صبحي']
  const items: SmartItem[] = Array.from({ length: n }, (_, i) => ({ id: 'b' + i, label: `${names[i % names.length]} ${fam[Math.floor(i / names.length) % fam.length]} ${i}`, sub: 'فصل ' + (i % 30), avatar: { name: names[i % names.length], hue: (i * 37) % 360 } }))
  const host = document.createElement('div'); host.id = 'ss-bench'; document.body.appendChild(host)
  const root = createRoot(host); const t0 = performance.now()
  root.render(<SearchableBottomSheet title="اختبار الأداء" items={items} onPick={() => {}} onClose={() => {}} />)
  return new Promise<{ open: number }>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res({ open: Math.round(performance.now() - t0) }))))
    .then((r) => ({ ...r, close: () => { root.unmount(); host.remove() } }))
}

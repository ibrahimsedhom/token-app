import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, Crop, Trash2, RotateCcw, ZoomIn, Move, Camera, Lock, Plus, X } from 'lucide-react'
import { useStore } from './store'
import { useMedia } from './media'
import { useUI, Avatar, Warn } from './ui'
import * as R from './engine/rules'
import { ProgressBar, wait } from './loading'
import { sound } from './sound'

export type Shape = 'avatar' | 'logo' | 'cover'
const SPEC: Record<Shape, { ratio: number; outW: number; outH: number; minW: number; minH: number; label: string }> = {
  avatar: { ratio: 1, outW: 320, outH: 320, minW: 160, minH: 160, label: 'صورة دائرية' },
  logo: { ratio: 1, outW: 512, outH: 512, minW: 160, minH: 160, label: 'شعار مربع' },
  cover: { ratio: 16 / 9, outW: 1280, outH: 720, minW: 640, minH: 360, label: 'غلاف 16:9' },
}
export const MAX_MB = 10
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const kb = (n: number) => (n >= 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' ميجا' : Math.max(1, Math.round(n / 1024)) + ' ك.ب')
const dataBytes = (d: string) => Math.round((d.length - d.indexOf(',') - 1) * 0.75)

/** validate a picked file; resolves with an object URL + natural size, or an Arabic error */
export function readImage(file: File, shape: Shape, onProgress?: (pct: number, stage: string) => void): Promise<{ src: string; w: number; h: number; bytes: number; png: boolean }> {
  return new Promise((res, rej) => {
    if (!TYPES.includes(file.type)) return rej(new Error('النوع ده مش مدعوم. اختار صورة JPG أو PNG أو WebP'))
    if (file.size > MAX_MB * 1024 * 1024) return rej(new Error(`الصورة أكبر من ${MAX_MB} ميجا`))
    const fr = new FileReader(); fr.onerror = () => rej(new Error('مقدرناش نقرا الملف'))
    fr.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 80), 'بنقرا الصورة') }
    fr.onload = () => { const img = new Image(); img.onerror = () => rej(new Error('الملف مش صورة سليمة')); img.onload = () => {
      const s = SPEC[shape]
      if (img.naturalWidth < s.minW || img.naturalHeight < s.minH) return rej(new Error(`الصورة صغيرة (${img.naturalWidth}×${img.naturalHeight}). أقل مقاس ${s.minW}×${s.minH}`))
      onProgress?.(100, 'جاهزة للقص')
      res({ src: String(fr.result), w: img.naturalWidth, h: img.naturalHeight, bytes: file.size, png: file.type === 'image/png' }) }; onProgress?.(90, 'بنتأكد من المقاس'); img.src = String(fr.result) }
    fr.readAsDataURL(file)
  })
}

/** drag to reposition, slider/keys to zoom; returns a compressed data URL of the framed area */
export function Cropper({ src, shape, png, onCancel, onDone }: { src: string; shape: Shape; png?: boolean; onCancel: () => void; onDone: (dataUrl: string) => void }) {
  const s = SPEC[shape]; const box = useRef<HTMLDivElement>(null)
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null)
  const [fw, setFw] = useState(320); const fh = fw / s.ratio
  const [zoom, setZoom] = useState(1); const [off, setOff] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  useEffect(() => { const img = new Image(); img.onload = () => setNat({ w: img.naturalWidth || 1040, h: img.naturalHeight || 585 }); img.src = src }, [src])
  useEffect(() => { const el = box.current; if (!el) return; const f = () => setFw(Math.min(360, el.parentElement!.clientWidth)); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const base = nat ? Math.max(fw / nat.w, fh / nat.h) : 1
  const dw = nat ? nat.w * base * zoom : fw; const dh = nat ? nat.h * base * zoom : fh
  const clamp = (o: { x: number; y: number }) => ({ x: Math.min((dw - fw) / 2, Math.max(-(dw - fw) / 2, o.x)), y: Math.min((dh - fh) / 2, Math.max(-(dh - fh) / 2, o.y)) })
  const o = clamp(off)
  const save = () => {
    if (!nat) return
    const c = document.createElement('canvas'); c.width = s.outW; c.height = s.outH
    const k = s.outW / fw; const ctx = c.getContext('2d')!
    if (!png) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height) }
    const img = new Image(); img.onload = () => {
      ctx.drawImage(img, ((fw - dw) / 2 + o.x) * k, ((fh - dh) / 2 + o.y) * k, dw * k, dh * k)
      onDone(png && shape !== 'cover' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', shape === 'cover' ? 0.8 : 0.85))
    }; img.src = src
  }
  const key = (e: React.KeyboardEvent) => {
    const st = 12; const m: Record<string, () => void> = { ArrowLeft: () => setOff({ ...o, x: o.x - st }), ArrowRight: () => setOff({ ...o, x: o.x + st }), ArrowUp: () => setOff({ ...o, y: o.y - st }), ArrowDown: () => setOff({ ...o, y: o.y + st }), '+': () => setZoom(Math.min(3, zoom + 0.1)), '=': () => setZoom(Math.min(3, zoom + 0.1)), '-': () => setZoom(Math.max(1, zoom - 0.1)) }
    if (m[e.key]) { e.preventDefault(); m[e.key]() }
  }
  return (
    <div className="stack" style={{ alignItems: 'center' }}>
      <div ref={box} className={'crop-frame ' + shape} tabIndex={0} role="application" aria-label="اسحب الصورة لتحريكها، والأسهم للتحريك، و+ و- للتكبير" onKeyDown={key}
        style={{ width: fw, height: fh }}
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: o.x, oy: o.y } }}
        onPointerMove={(e) => { if (drag.current) setOff({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }) }}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
        {nat && <img src={src} alt="" draggable={false} style={{ position: 'absolute', width: dw, height: dh, left: (fw - dw) / 2 + o.x, top: (fh - dh) / 2 + o.y, maxWidth: 'none', userSelect: 'none', pointerEvents: 'none' }} />}
        {shape === 'avatar' && <div className="crop-mask" />}
        <div className="crop-grid" />
      </div>
      <div className="row" style={{ gap: 10, width: fw }}><ZoomIn size={18} className="mute" /><input type="range" className="range grow" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="تكبير" /></div>
      <div className="tiny mute row" style={{ gap: 6 }}><Move size={14} /> اسحب الصورة علشان تظبط مكانها — {s.label}</div>
      <div className="row" style={{ gap: 8, width: '100%' }}><button className="btn sec grow" onClick={onCancel}>إلغاء</button><button className="btn ghost" onClick={() => { setZoom(1); setOff({ x: 0, y: 0 }) }}>توسيط</button><button className="btn pri grow" onClick={save} disabled={!nat}>احفظ الصورة</button></div>
    </div>
  )
}

/** preview of an image slot in its final shape */
export function SlotPreview({ refId, shape, name, hue, size = 120 }: { refId?: string; shape: Shape; name?: string; hue?: number; size?: number }) {
  const url = useMedia().resolve(refId)
  if (shape === 'avatar') return <Avatar name={name ?? '؟'} hue={hue ?? 340} size={size} src={refId} />
  const w = shape === 'cover' ? '100%' : size; const h = shape === 'cover' ? undefined : size
  return url ? <img src={url} alt="" className={'slot-prev ' + shape} style={{ width: w, height: h }} /> : <div className={'slot-prev empty ' + shape} style={{ width: w, height: h }}><ImagePlus size={26} /><span className="tiny">مفيش صورة</span></div>
}

const DEVICE_PERM: { camera?: 'granted' | 'denied'; gallery?: 'granted' | 'denied' } = {}
/** full image manager for one target: upload / crop / replace / remove / restore default, with permissions */
export function ImageManager({ imgKey, name, hue, onClose }: { imgKey: string; name?: string; hue?: number; onClose?: () => void }) {
  const st = useStore(); const { s } = st; const media = useMedia(); const ui = useUI()
  const shape = R.IMG_SHAPE(imgKey); const cur = R.currentImage(s, imgKey); const def = R.defaultImage(s, imgKey)
  const perm = R.canEditImage(s, s.userId, imgKey)
  const [crop, setCrop] = useState<{ src: string; png: boolean; bytes: number } | null>(null)
  const [err, setErr] = useState(''); const [consent, setConsent] = useState(false); const [report, setReport] = useState('')
  const [prog, setProg] = useState<{ p: number; t: string } | null>(null); const [saving, setSaving] = useState(false)
  const inp = useRef<HTMLInputElement>(null); const cam = useRef<HTMLInputElement>(null)
  // §86 camera / gallery permission experience (simulated device prompt; remembered for this session)
  const [ask, setAsk] = useState<null | 'choose' | 'camera' | 'gallery'>(null); const [, force] = useState(0)
  const openSrc = (k: 'camera' | 'gallery') => { if (DEVICE_PERM[k] === 'granted') { setAsk(null); (k === 'camera' ? cam : inp).current?.click() } else setAsk(k) }
  const needConsent = imgKey.startsWith('member:') && s.config.privacy.guardianConsent && s.userId !== imgKey.slice(7)
  const pick = async (f?: File) => { setErr(''); setReport(''); if (!f) return; if (needConsent && !consent) { setErr('أكّد موافقة ولي الأمر الأول'); return } try { setProg({ p: 2, t: 'بنقرا الصورة' }); const r = await readImage(f, shape, (p, t) => setProg({ p, t })); await wait(180); setCrop({ src: r.src, png: r.png, bytes: r.bytes }) } catch (e) { setErr((e as Error).message); sound.play('error') } finally { setProg(null) } }
  const apply = (ref: string | null | 'default') => {
    if (needConsent && ref && ref !== 'default' && !consent) { setErr('أكّد موافقة ولي الأمر الأول'); return false }
    const r = st.setImage(imgKey, ref, { consent })
    if (!r.ok) { setErr(r.msg); return false }
    const old = (r.data as { old?: string }).old; if (old && old !== ref) media.remove(old)
    ui.toast(r.msg, 'ok', { sound: false }); return true
  }
  if (!perm.ok) return <div className="stack"><div className="slot-wrap">{<SlotPreview refId={cur} shape={shape} name={name} hue={hue} />}</div><Warn tone="info"><Lock size={14} style={{ verticalAlign: -2 }} /> {perm.why}</Warn></div>
  if (prog) return <div className="stack" style={{ padding: '20px 0' }}><ProgressBar value={prog.p} label={prog.t} /></div>
  if (saving) return <div className="stack" style={{ padding: '20px 0' }}><ProgressBar indeterminate label="بنضغط ونحفظ الصورة" /></div>
  if (crop) return <Cropper src={crop.src} shape={shape} png={crop.png} onCancel={() => setCrop(null)} onDone={async (d) => {
    setSaving(true); await wait(350); setSaving(false)
    const ref = media.put(d)
    if (apply(ref)) { setReport(`اتضغطت من ${kb(crop.bytes)} لـ ${kb(dataBytes(d))}`); sound.play('success') } else media.remove(ref)
    setCrop(null)
  }} />
  return (
    <div className="stack">
      <input ref={inp} type="file" accept={TYPES.join(',')} hidden data-testid="img-input" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden data-testid="img-camera" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      <div className="slot-wrap"><SlotPreview refId={cur} shape={shape} name={name} hue={hue} /></div>
      {report && <div className="tiny" style={{ textAlign: 'center', color: 'var(--ok)' }} role="status">{report}</div>}
      {err && <div role="alert"><Warn tone="err">{err}</Warn></div>}
      {needConsent && <label className="row small card flat" style={{ gap: 8, padding: 10 }}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> ولي الأمر موافق على رفع صورة المخدوم</label>}
      <button className="btn pri" onClick={() => setAsk(ask ? null : 'choose')}><ImagePlus size={18} /> {cur ? 'تغيير الصورة' : 'رفع صورة'}</button>
      {ask === 'choose' && <div className="row" style={{ gap: 8 }} aria-label="مصدر الصورة"><button className="btn sm sec grow" onClick={() => openSrc('camera')}>صوّر بالكاميرا</button><button className="btn sm sec grow" onClick={() => openSrc('gallery')}>اختار من المعرض</button></div>}
      {(ask === 'camera' || ask === 'gallery') && (DEVICE_PERM[ask] === 'denied'
        ? <Warn>{ask === 'camera' ? 'إذن الكاميرا مرفوض' : 'إذن الصور مرفوض'}. فعّله من إعدادات الجهاز{ask === 'camera' ? '، أو اختار صورة من المعرض' : ''}. <button className="chip" onClick={() => { DEVICE_PERM[ask] = undefined; force((n) => n + 1) }}>أعد المحاولة</button></Warn>
        : <div className="card stack" role="dialog" aria-label={ask === 'camera' ? 'طلب إذن الكاميرا' : 'طلب إذن الصور'}><b className="small">«توكن» عايز يوصل {ask === 'camera' ? 'للكاميرا' : 'لصورك'} علشان ترفع الصورة</b><span className="tiny mute">محاكاة لنافذة الإذن في الجهاز — الصورة بتفضل على الجهاز ده</span>
          <div className="row" style={{ gap: 6 }}><button className="btn sm pri" onClick={() => { DEVICE_PERM[ask] = 'granted'; const k = ask; setAsk(null); (k === 'camera' ? cam : inp).current?.click() }}>اسمح</button><button className="btn sm sec" onClick={() => { DEVICE_PERM[ask] = 'denied'; force((n) => n + 1) }}>ارفض</button></div></div>)}
      <div className="row wrap" style={{ gap: 8 }}>
        {cur && <button className="btn sm sec grow" onClick={() => { const u = media.resolve(cur); if (u) setCrop({ src: u, png: false, bytes: u.startsWith('data:image/svg') ? u.length : dataBytes(u) }) }}><Crop size={15} /> قص وتحريك</button>}
        {cur && <button className="btn sm ghost grow" onClick={() => ui.confirm({ title: 'تشيل الصورة؟', body: shape === 'avatar' ? 'هيظهر مكانها الحروف الأولى من الاسم.' : 'هيظهر مكانها شكل فاضي.', ok: 'إزالة', danger: true, onOk: () => apply(null) })}><Trash2 size={15} /> إزالة</button>}
        {def && cur !== def && <button className="btn sm ghost grow" onClick={() => apply('default')}><RotateCcw size={15} /> الصورة الافتراضية</button>}
      </div>
      <p className="tiny mute" style={{ margin: 0 }}>JPG أو PNG أو WebP، لحد {MAX_MB} ميجا، وأقل مقاس {SPEC[shape].minW}×{SPEC[shape].minH}. الصورة بتتقص وتتضغط هنا، وبتتحفظ على الجهاز ده بس في النموذج.</p>
      {onClose && <button className="link" onClick={onClose}>تم</button>}
    </div>
  )
}

/** small camera button over an image; opens the manager in a sheet. Hidden when the user may not edit. */
export function EditImage({ imgKey, title, name, hue, children, className }: { imgKey: string; title: string; name?: string; hue?: number; children?: ReactNode; className?: string }) {
  const { s } = useStore(); const ui = useUI()
  if (!R.canEditImage(s, s.userId, imgKey).ok) return <>{children}</>
  return (
    <span className={'edit-img ' + (className ?? '')}>
      {children}
      <button className="edit-img-btn" aria-label={'تعديل ' + title} onClick={(e) => { e.stopPropagation(); ui.sheet({ title, body: <ImageManager imgKey={imgKey} name={name} hue={hue} /> }) }}><Camera size={15} /></button>
    </span>
  )
}

/** event gallery: add (cropped 16:9) and remove */
export function GalleryManager({ eventId }: { eventId: string }) {
  const st = useStore(); const media = useMedia(); const ui = useUI()
  const e = st.s.events.find((x) => x.id === eventId)!
  const can = R.canEditImage(st.s, st.s.userId, `event:${eventId}:gallery`).ok
  const [crop, setCrop] = useState<{ src: string } | null>(null); const [err, setErr] = useState('')
  const inp = useRef<HTMLInputElement>(null)
  if (crop) return <Cropper src={crop.src} shape="cover" onCancel={() => setCrop(null)} onDone={(d) => { const ref = media.put(d); const r = st.addGallery(eventId, ref); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (!r.ok) media.remove(ref); setCrop(null) }} />
  return (
    <div className="stack">
      <input ref={inp} type="file" accept={TYPES.join(',')} hidden data-testid="gallery-input" onChange={async (ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; setErr(''); if (!f) return; try { const r = await readImage(f, 'cover'); setCrop({ src: r.src }) } catch (x) { setErr((x as Error).message) } }} />
      {err && <Warn tone="err">{err}</Warn>}
      <div className="gallery">{(e.gallery ?? []).map((g) => <div key={g} className="g-item"><GalleryImg refId={g} />{can && <button className="g-del" aria-label="شيل الصورة من المعرض" onClick={() => ui.confirm({ title: 'تشيل الصورة من المعرض؟', ok: 'إزالة', danger: true, onOk: () => { const r = st.removeGallery(eventId, g); ui.toast(r.msg, r.ok ? 'ok' : 'err'); if (r.ok) media.remove(g) } })}><X size={14} /></button>}</div>)}
        {can && <button className="g-item g-add" onClick={() => inp.current?.click()}><Plus size={22} /><span className="tiny">إضافة</span></button>}
      </div>
      {!(e.gallery ?? []).length && !can && <p className="tiny mute">مفيش صور لسه.</p>}
    </div>
  )
}
function GalleryImg({ refId }: { refId: string }) { const u = useMedia().resolve(refId); return u ? <img src={u} alt="" /> : <div className="slot-prev empty cover" /> }

/** read-only gallery with tap to enlarge */
export function GalleryView({ refs }: { refs: string[] }) {
  const ui = useUI(); const md = useMedia()
  return <div className="gallery">{refs.map((g, i) => <button key={g} className="g-item" style={{ padding: 0 }} aria-label={`صورة ${i + 1}`} onClick={() => ui.sheet({ title: `صورة ${i + 1} من ${refs.length}`, body: <img src={md.resolve(g)} alt="" className="slot-prev cover" style={{ width: '100%' }} /> })}><GalleryImg refId={g} /></button>)}</div>
}

/* Lightweight sound service: short synthesized tones (no audio files, no music).
   Plays only after the browser allows audio (first tap/click), respects each user's settings, and every sound has a visual equivalent. */
import type { SoundPrefs } from './types'

export type SoundEvent = 'login' | 'scan_ok' | 'scan_fail' | 'notify' | 'token' | 'booking' | 'approve' | 'warning' | 'error' | 'success' | 'achievement' | 'live_tick' | 'live_win' | 'live_join' | 'live_start' | 'live_select' | 'live_timeup' | 'live_correct' | 'live_wrong' | 'live_next' | 'live_end'
export const SOUND_LABEL: Record<SoundEvent, string> = {
  login: 'دخول ناجح', scan_ok: 'مسح كود ناجح', scan_fail: 'كود غلط أو مكرر', notify: 'إشعار جديد', token: 'توكن اتضافت', booking: 'حجز اتبعت',
  approve: 'اعتماد حجز', warning: 'تنبيه', error: 'خطأ', success: 'حفظ ناجح', achievement: 'إنجاز جديد', live_tick: 'عدّ تنازلي في المسابقة المباشرة', live_win: 'احتفال الفوز', live_join: 'دخول مشارك', live_start: 'بداية المسابقة', live_select: 'اختيار إجابة', live_timeup: 'الوقت خلص', live_correct: 'إجابة صح', live_wrong: 'إجابة غلط', live_next: 'السؤال التالي', live_end: 'نهاية المسابقة',
}
const GROUP: Record<SoundEvent, keyof Omit<SoundPrefs, 'enabled' | 'volume' | 'vibrate'>> = {
  login: 'success', scan_ok: 'scanner', scan_fail: 'scanner', notify: 'notification', token: 'notification', booking: 'success', approve: 'success', warning: 'alerts', error: 'alerts', success: 'success', achievement: 'notification', live_tick: 'live', live_win: 'live', live_join: 'live', live_start: 'live', live_select: 'live', live_timeup: 'live', live_correct: 'live', live_wrong: 'live', live_next: 'live', live_end: 'live'
}
// [frequency Hz, start s, duration s, type]
type Note = [number, number, number, OscillatorType?]
const TONES: Record<SoundEvent, Note[]> = {
  live_join: [[740, 0, 0.07, 'triangle'], [988, 0.06, 0.08, 'triangle']],
  live_start: [[392, 0, 0.12, 'triangle'], [523, 0.12, 0.12, 'triangle'], [659, 0.24, 0.2, 'triangle']],
  live_select: [[880, 0, 0.05, 'sine']],
  live_timeup: [[330, 0, 0.16, 'triangle'], [262, 0.16, 0.22, 'triangle']],
  live_correct: [[659, 0, 0.09, 'triangle'], [880, 0.09, 0.16, 'triangle']],
  live_wrong: [[294, 0, 0.14, 'sine'], [247, 0.13, 0.18, 'sine']],
  live_next: [[587, 0, 0.06, 'sine'], [784, 0.06, 0.08, 'sine']],
  live_end: [[523, 0, 0.12, 'triangle'], [392, 0.12, 0.12, 'triangle'], [523, 0.26, 0.24, 'triangle']],
  login: [[523, 0, 0.09], [784, 0.08, 0.14]],
  scan_ok: [[880, 0, 0.07, 'triangle'], [1175, 0.06, 0.09, 'triangle']],
  scan_fail: [[220, 0, 0.12, 'square'], [196, 0.13, 0.16, 'square']],
  notify: [[988, 0, 0.08], [1319, 0.09, 0.12]],
  token: [[784, 0, 0.06, 'triangle'], [988, 0.06, 0.06, 'triangle'], [1319, 0.12, 0.12, 'triangle']],
  booking: [[659, 0, 0.08], [880, 0.08, 0.12]],
  approve: [[587, 0, 0.08], [740, 0.07, 0.08], [880, 0.14, 0.14]],
  warning: [[440, 0, 0.12, 'triangle'], [440, 0.18, 0.12, 'triangle']],
  error: [[247, 0, 0.18, 'sawtooth']],
  success: [[698, 0, 0.1]],
  live_tick: [[660, 0, 0.06, 'triangle']],
  live_win: [[523, 0, 0.1, 'triangle'], [659, 0.1, 0.1, 'triangle'], [784, 0.2, 0.1, 'triangle'], [1047, 0.3, 0.14, 'triangle'], [1319, 0.46, 0.3, 'triangle']],
  achievement: [[523, 0, 0.09, 'triangle'], [659, 0.09, 0.09, 'triangle'], [784, 0.18, 0.09, 'triangle'], [1047, 0.27, 0.2, 'triangle']],
}
const VIBE: Partial<Record<SoundEvent, number | number[]>> = { scan_ok: 30, scan_fail: [60, 40, 60], error: [80, 40, 80], warning: 50, approve: 30, token: 30, achievement: [30, 30, 30], live_win: [40, 40, 40, 40, 120] }

let ctx: AudioContext | null = null
let unlocked = false
let lastAt = 0
let prefs: SoundPrefs = { enabled: true, notification: true, scanner: true, success: true, alerts: true, volume: 0.6, vibrate: true }
const log: { e: SoundEvent; at: number; played: boolean; allowed?: boolean }[] = []
// test hook: lets automated checks confirm which sounds were requested and actually played
;(globalThis as unknown as { __tokenSound: typeof log }).__tokenSound = log

function unlock() {
  if (unlocked) return
  try { const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; ctx = ctx ?? new AC(); ctx.resume?.(); unlocked = true } catch { /* audio unavailable */ }
}
if (typeof window !== 'undefined') ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, unlock, { once: false, passive: true }))

let roomOn = true
export const sound = {
  setPrefs(p: SoundPrefs) { prefs = p },
  /** 0.16: the competition's own «أصوات المسابقة» switch (set by the live screens while a room is open) */
  setRoom(on: boolean) { roomOn = on },
  get prefs() { return prefs },
  get unlocked() { return unlocked },
  /** returns true when a sound was actually scheduled */
  play(e: SoundEvent, opts: { force?: boolean } = {}) {
    // a notification right after an action sound would be noise: the action already gave feedback
    const quiet = !opts.force && e === 'notify' && Date.now() - lastAt < 900
    const g = GROUP[e]; const allowed = !quiet && (opts.force ? true : prefs.enabled && (g === 'live' ? prefs.live !== false && roomOn : !!prefs[g]))
    const vol = g === 'live' ? (prefs.liveVolume ?? prefs.volume) : prefs.volume
    let played = false
    if (allowed && unlocked && ctx && vol > 0) {
      try {
        const t0 = ctx.currentTime + 0.01; const master = ctx.createGain(); master.gain.value = 0.18 * vol; master.connect(ctx.destination)
        for (const [f, st, d, type] of TONES[e]) {
          const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type ?? 'sine'; o.frequency.value = f
          g.gain.setValueAtTime(0.0001, t0 + st); g.gain.exponentialRampToValueAtTime(1, t0 + st + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + st + d)
          o.connect(g); g.connect(master); o.start(t0 + st); o.stop(t0 + st + d + 0.02)
        }
        played = true
      } catch { /* ignore */ }
    }
    if (allowed && prefs.vibrate && VIBE[e] && 'vibrate' in navigator) { try { navigator.vibrate(VIBE[e]!) } catch { /* */ } }
    if (played) lastAt = Date.now()
    log.push({ e, at: Date.now(), played, allowed }); if (log.length > 60) log.shift()
    return played
  },
}
;(globalThis as unknown as { __tokenSoundCtl: typeof sound }).__tokenSoundCtl = sound // test hook

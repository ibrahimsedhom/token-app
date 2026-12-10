import { useState } from 'react'
import { Volume2, VolumeX, Play, RotateCcw, Vibrate, Bell, ScanLine, CircleCheck, TriangleAlert, WifiOff, Lock, Inbox, RefreshCw, CloudUpload } from 'lucide-react'
import { useStore } from '../store'
import { TopBar } from '../App'
import { useUI, Section, Switch, Empty, Warn, Row, IconTile } from '../ui'
import { sound, SOUND_LABEL, type SoundEvent } from '../sound'
import { AsyncButton, BrandLoader, ProgressBar, SectionLoader, SkelCards, SkelEvents, SkelList, SkelTable, Spinner, RefreshButton, wait } from '../loading'
import type { SoundPrefs } from '../types'

/* ===== «الأصوات والتنبيهات» — personal settings, saved per user in the local prototype ===== */
export function SoundSettings() {
  const st = useStore(); const { s } = st; const ui = useUI()
  const p: SoundPrefs = s.soundPrefs[s.userId] ?? s.config.soundDefaults
  const set = (patch: Partial<SoundPrefs>) => st.setSoundPrefs({ ...p, ...patch })
  const vib = typeof navigator !== 'undefined' && 'vibrate' in navigator
  const groups: { k: keyof SoundPrefs; t: string; d: string; icon: React.ReactElement; prev: SoundEvent }[] = [
    { k: 'notification', t: 'أصوات الإشعارات', d: 'إشعار جديد، توكن اتضافت، إنجاز', icon: <Bell size={18} />, prev: 'notify' },
    { k: 'scanner', t: 'أصوات ماسح الكود', d: 'مسح ناجح أو كود غلط أو مكرر', icon: <ScanLine size={18} />, prev: 'scan_ok' },
    { k: 'success', t: 'أصوات النجاح', d: 'دخول، حجز، اعتماد، حفظ', icon: <CircleCheck size={18} />, prev: 'success' },
    { k: 'alerts', t: 'أصوات التنبيه والخطأ', d: 'تحذير أو عملية ما نجحتش', icon: <TriangleAlert size={18} />, prev: 'error' },
    { k: 'live', t: 'أصوات المسابقة المباشرة', d: 'دخول، بداية، عدّ، اختيار، الوقت خلص، صح وغلط، احتفال', icon: <Bell size={18} />, prev: 'live_start' },
  ]
  const preview = (e: SoundEvent) => { const ok = sound.play(e, { force: true }); ui.toast(ok ? 'بنسمّعك: ' + SOUND_LABEL[e] : 'المتصفح لسه ما سمحش بالصوت أو الصوت مقفول على الجهاز. اضغط أي مكان وجرّب تاني', ok ? 'info' : 'warn', { sound: false }) }
  return (
    <>
      <TopBar title="الأصوات والتنبيهات" back />
      <div className="scroll-area">
        <div className="card row between"><div className="row" style={{ gap: 10 }}>{p.enabled ? <Volume2 size={22} className="pri" /> : <VolumeX size={22} className="mute" />}<div><b>كل الأصوات</b><div className="tiny mute">كل صوت ليه تنبيه مكتوب على الشاشة كمان</div></div></div><Switch label="كل الأصوات" on={p.enabled} onChange={(v) => set({ enabled: v })} /></div>
        <Section title="مستوى الصوت">
          <div className="card row" style={{ gap: 10 }}><VolumeX size={18} className="mute" /><input type="range" className="range grow" min={0} max={1} step={0.05} value={p.volume} onChange={(e) => set({ volume: Number(e.target.value) })} aria-label="مستوى الصوت" disabled={!p.enabled} /><Volume2 size={18} className="mute" /><span className="num small" style={{ width: 36 }}>{Math.round(p.volume * 100)}%</span></div>
        </Section>
        <Section title="مستوى صوت المسابقة المباشرة">
          <div className="card row" style={{ gap: 10 }}><VolumeX size={18} className="mute" /><input type="range" className="range grow" min={0} max={1} step={0.05} value={p.liveVolume ?? p.volume} onChange={(e) => set({ liveVolume: Number(e.target.value) })} aria-label="مستوى صوت المسابقة المباشرة" /><Volume2 size={18} className="pri" /></div>
        </Section>
        <Section title="الأنواع">
          <div className="list">{groups.map((g) => <div key={g.k} className="li"><IconTile>{g.icon}</IconTile><div className="grow"><div className="t">{g.t}</div><div className="s">{g.d}</div></div><button className="icon-btn plain" aria-label={'تجربة ' + g.t} onClick={() => preview(g.prev)}><Play size={16} /></button><Switch label={g.t} on={g.k === 'live' ? p.live !== false : !!p[g.k]} onChange={(v) => set({ [g.k]: v } as Partial<SoundPrefs>)} /></div>)}</div>
        </Section>
        <Section title="الاهتزاز">
          <div className="card row between"><div className="row" style={{ gap: 10 }}><Vibrate size={20} /><div><b className="small">اهتزاز مع الأصوات المهمة</b><div className="tiny mute">{vib ? 'الجهاز ده بيدعم الاهتزاز' : 'الجهاز أو المتصفح ده مش بيدعم الاهتزاز'}</div></div></div><Switch label="الاهتزاز" on={p.vibrate} onChange={(v) => set({ vibrate: v })} /></div>
        </Section>
        <Section title="سمّع كل صوت">
          <div className="chips" style={{ flexWrap: 'wrap' }}>{(Object.keys(SOUND_LABEL) as SoundEvent[]).map((e) => <button key={e} className="chip" onClick={() => preview(e)}><Play size={12} style={{ verticalAlign: -1 }} /> {SOUND_LABEL[e]}</button>)}</div>
          <p className="tiny mute" style={{ marginTop: 6 }}>أصوات قصيرة وهادية متولدة على الجهاز، من غير موسيقى. الصوت مش بيشتغل غير بعد أول لمسة على الصفحة زي ما المتصفحات بتطلب.</p>
        </Section>
        <button className="btn sec block" style={{ marginTop: 14 }} onClick={() => { st.setSoundPrefs(null); ui.toast('رجعت الإعدادات الافتراضية', 'ok', { sound: false }) }}><RotateCcw size={16} /> الإعدادات الافتراضية</button>
        <p className="tiny mute" style={{ marginTop: 8 }}>الإعدادات دي ليك إنت بس ومحفوظة على الجهاز ده. أمين عام الخدمة بيحدد الافتراضي، بس مش بيقدر يفرض صوت عليك.</p>
      </div>
    </>
  )
}

/* ===== «حالات واجهة المستخدم» — preview without causing real failures ===== */
export function UIStates() {
  const ui = useUI(); const [up, setUp] = useState<number | null>(null); const [sync, setSync] = useState<number | null>(null)
  const [retry, setRetry] = useState<'err' | 'load' | 'ok'>('err')
  const run = async (set: (n: number | null) => void) => { for (let i = 0; i <= 100; i += 10) { set(i); await wait(90) } await wait(300); set(null) }
  const tile = (t: string, body: React.ReactNode) => <div className="state-tile stack" style={{ gap: 8 }}><b className="small">{t}</b>{body}</div>
  return (
    <>
      <TopBar title="حالات واجهة المستخدم" back sub="معاينة من غير أعطال حقيقية" />
      <div className="scroll-area stack">
        {tile('شاشة البداية والتحميل', <BrandLoader label="جاري التحميل" sub="بنجهّز بيانات خدمتك" />)}
        {tile('تحميل صفحة كاملة', <button className="btn sec" onClick={() => ui.busy('بنجهّز الصفحة', 1200)}>اعرض التحميل الكامل</button>)}
        {tile('تحميل قسم', <SectionLoader label="بنحمّل المخدومين" rows={2} />)}
        {tile('هياكل الكروت والقوايم', <><SkelCards n={1} /><SkelList n={2} /></>)}
        {tile('هيكل كروت الأحداث', <SkelEvents n={1} />)}
        {tile('تحميل جدول', <SkelTable rows={3} cols={3} />)}
        {tile('مكان صورة لسه بتتحمّل', <div className="img-ph" style={{ aspectRatio: '16/9', borderRadius: 12 }} />)}
        {tile('زرار بيشتغل (ومش بيقبل ضغطتين)', <AsyncButton delay={1200} busy="بنحفظ" onRun={() => ({ ok: true, msg: 'اتحفظ' })} onDone={() => ui.toast('اتحفظ مرة واحدة بس', 'ok', { sound: false })}>جرّب الحفظ</AsyncButton>)}
        {tile('مؤشر تقدّم محدد وغير محدد', <><ProgressBar value={64} label="بنجهّز التقرير" /><ProgressBar indeterminate label="بنتصل" /></>)}
        {tile('رفع صورة', up === null ? <button className="btn sec" onClick={() => run(setUp)}><CloudUpload size={16} /> جرّب الرفع</button> : <ProgressBar value={up} label={up < 70 ? 'بنقرا الصورة' : 'بنضغط الصورة'} />)}
        {tile('تحديث', <RefreshButton onRefresh={() => ui.toast('اتحدث', 'info', { sound: false })} />)}
        {tile('مزامنة بعد رجوع النت', sync === null ? <><div className="offline-bar" style={{ position: 'static', borderRadius: 10 }}><WifiOff size={16} /> مفيش إنترنت — 3 مستنيين يتبعتوا</div><button className="btn sec" onClick={() => run(setSync)}><RefreshCw size={16} /> رجّع النت وزامن</button></> : <ProgressBar value={sync} label={`بنبعت ${Math.ceil(sync / 34)} من 3`} />)}
        {tile('فاضي', <Empty icon={<Inbox size={28} />} title="مفيش حاجة هنا لسه" text="أول ما يحصل جديد هيظهر هنا" />)}
        {tile('خطأ وإعادة محاولة', retry === 'err' ? <div className="stack" style={{ gap: 8 }}><Warn tone="err">مقدرناش نحمّل البيانات. اتأكد من النت وحاول تاني.</Warn><button className="btn sec" onClick={async () => { setRetry('load'); await wait(900); setRetry('ok') }}><RefreshCw size={16} /> حاول تاني</button></div> : retry === 'load' ? <div className="row small" style={{ gap: 8 }}><Spinner /> بنحاول تاني…</div> : <div className="stack" style={{ gap: 6 }}><Warn tone="ok">اتحمّلت</Warn><button className="link tiny" onClick={() => setRetry('err')}>رجّع حالة الخطأ</button></div>)}
        {tile('مش مسموح', <div className="denied" style={{ padding: 10 }}><Lock size={28} className="errc" /><b>الصفحة دي مش متاحة لدورك</b></div>)}
        {tile('نجاح', <Row icon={<IconTile tone="ok"><CircleCheck size={18} /></IconTile>} title="الحجز اتسجل" sub="هيوصلك إشعار لما يتعتمد" />)}
        {tile('زرار مقفول', <div className="stack" style={{ gap: 4 }}><button className="btn pri" disabled>احجز</button><span className="tiny mute">مقفول لحد ما تكمّل الحقول المطلوبة — والسبب مكتوب جنبه دايمًا.</span></div>)}
        {tile('تغييرات مش محفوظة', <div className="stack" style={{ gap: 6 }}><Warn tone="info">عندك تغييرات مش محفوظة. لو خرجت هتضيع، والتحديثات بتستنى لحد ما تحفظ.</Warn><button className="btn sec" onClick={() => ui.confirm({ title: 'تخرج من غير حفظ؟', body: 'التغييرات اللي عملتها هتضيع.', ok: 'اخرج من غير حفظ', danger: true, onOk: () => ui.toast('محصلش حفظ', 'info') })}>جرّب الخروج</button></div>)}
        {tile('صوت', <div className="stack" style={{ gap: 6 }}><span className="tiny">أصوات قصيرة للنجاح والخطأ والمسابقة — بتتكتم من إعدادات الأصوات أو وضع الصامت.</span><button className="btn sm sec" onClick={() => ui.toast('نجاح بصوت', 'ok')}>جرّب صوت النجاح</button></div>)}
        {tile('تأكيد', <button className="btn sec" onClick={() => ui.confirm({ title: 'تأكيد قبل التنفيذ', body: 'العمليات اللي ليها أثر بتطلب تأكيد.', ok: 'تمام', onOk: () => ui.toast('اتأكد', 'ok') })}>اعرض نافذة تأكيد</button>)}
        {tile('إشعار وتنبيه', <div className="row wrap" style={{ gap: 6 }}><button className="btn sm sec" onClick={() => ui.toast('اتحفظ', 'ok')}>نجاح</button><button className="btn sm sec" onClick={() => ui.toast('خلي بالك: المهلة قربت', 'warn')}>تنبيه</button><button className="btn sm sec" onClick={() => ui.toast('العملية ما نجحتش', 'err')}>خطأ</button></div>)}
        <p className="tiny mute">الحركة بتقل تلقائي لو مفعّل «تقليل الحركة» على الجهاز، وكل حالة ليها نص مقروء لقارئ الشاشة.</p>
      </div>
    </>
  )
}
export const SystemScreens = { 'x-sound': () => <SoundSettings />, 'x-states': () => <UIStates /> }

import { Users, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useStore } from './store'
import { useMedia } from './media'
import { Avatar } from './ui'
import { EditImage } from './imaging'
import * as R from './engine/rules'

/** current church + family identity; the TOKEN brand stays the app's main mark */
export function useOrg() {
  const { s, me } = useStore()
  const u = s.staff.find((x) => x.id === s.userId)
  const famId = u?.role === 'admin' ? u.familyId : s.classes.find((c) => c.id === (me.classId ?? s.members.find((m) => m.id === s.userId)?.classId))?.familyId
  const fam = s.org.families.find((f) => f.id === famId)
  const chId = u?.role === 'super' ? undefined : u ? R.churchOfStaff(s, u.id) : R.churchOfMember(s, s.userId)
  const c = (s.churches ?? []).find((x) => x.id === chId && x.id !== R.DEFAULT_CHURCH)
  const church = c ? { name: c.name, place: c.place, logo: c.logo, cover: c.cover, loc: c.loc } : s.org.church
  return { church, fam, general: !!u?.general }
}

let famCount = 0
const s0Families = () => famCount
export function OrgChip({ light }: { light?: boolean }) {
  const { church, fam } = useOrg(); const md = useMedia(); famCount = useStore().s.org.families.filter((f) => !f.archived).length
  const cl = md.resolve(church.logo); const fl = md.resolve(fam?.logo)
  return (
    <div className="row" style={{ gap: 8, justifyContent: 'center', color: light ? '#F3E6EB' : 'var(--mute)' }} aria-label={`${church.name} ${church.place}${fam ? ' — ' + fam.name : ''}`}>
      <span className="row" style={{ gap: -6 }}>{cl && <img src={cl} alt="" className="org-mini" />}{fl && <img src={fl} alt="" className="org-mini" style={{ marginInlineStart: -8 }} />}</span>
      <span className="tiny" style={{ lineHeight: 1.35, textAlign: 'start' }}><b style={{ color: light ? '#fff' : 'var(--ink)' }}>{church.name} — {church.place}</b><br />{fam?.name ?? `${s0Families()} أسر`}</span>
    </div>
  )
}

/** family dashboard banner: family cover + church and family logos, editable in place by authorized admins */
export function OrgBanner({ sub, edit = true }: { sub?: string; edit?: boolean }) {
  const { church, fam } = useOrg(); const md = useMedia()
  const cover = (fam && md.resolve(fam.cover)) ?? md.resolve(church.cover)
  if (!fam) return (
    <EditImage imgKey="church.cover" title="غلاف الكنيسة" className="block banner-edit"><div className="org-banner">{cover && <img className="bg" src={cover} alt="" />}<div className="in"><Logo refId={church.logo} k="church.logo" title="شعار الكنيسة" edit={edit} /><div className="grow" style={{ minWidth: 0 }}><b style={{ fontSize: 16, display: 'block' }}>{church.name} — {church.place}</b><span className="tiny" style={{ color: '#F3E6EB' }}>{sub ?? 'أمين عام الخدمة'}</span></div></div></div></EditImage>
  )
  const body = (
    <div className="org-banner">
      {cover && <img className="bg" src={cover} alt="" />}
      <div className="in">
        <Logo refId={church.logo} k="church.logo" title="شعار الكنيسة" edit={edit} />
        <Logo refId={fam.logo} k={`family:${fam.id}:logo`} title={'شعار ' + fam.name} edit={edit} />
        <div className="grow" style={{ minWidth: 0 }}><b style={{ fontSize: 16, display: 'block' }}>{fam.name}</b><span className="tiny" style={{ color: '#F3E6EB' }}>{church.name} — {church.place}{sub ? ` · ${sub}` : ''}</span></div>
      </div>
    </div>
  )
  return edit ? <EditImage imgKey={`family:${fam.id}:cover`} title={'غلاف ' + fam.name} className="block banner-edit">{body}</EditImage> : body
}
function Logo({ refId, k, title, edit }: { refId?: string; k: string; title: string; edit: boolean }) {
  const u = useMedia().resolve(refId)
  const img = u ? <img className="lg" src={u} alt={title} /> : <span className="lg" style={{ display: 'grid', placeItems: 'center', color: 'var(--pri)' }}>؟</span>
  return edit ? <EditImage imgKey={k} title={title}>{img}</EditImage> : img
}

/** Church → Family/Service → Classes → servants and members */
export function OrgTree() {
  const { s } = useStore(); const md = useMedia(); const { church } = useOrg()
  const [open, setOpen] = useState<string | null>(null)
  const sc = R.scopeOf(s, s.userId)
  return (
    <div>
      <div className="tree-node"><EditImage imgKey="church.logo" title="شعار الكنيسة"><img className="thumb" src={md.resolve(church.logo)} alt="" /></EditImage><div><b>{church.name}</b><div className="tiny mute">{church.place} — الكنيسة</div></div></div>
      {s.org.families.filter((f) => !f.archived && sc.families.includes(f.id)).map((f) => (
        <div key={f.id} className="tree">
          <div className="tree-node"><EditImage imgKey={`family:${f.id}:logo`} title={'شعار ' + f.name}><img className="thumb" src={md.resolve(f.logo)} alt="" /></EditImage><div><b>{f.name}</b><div className="tiny mute">الأسرة — أمينها: {s.staff.filter((x) => f.adminIds.includes(x.id)).map((x) => x.name).join('، ') || '—'}</div></div></div>
          <div className="tree">{s.classes.filter((c) => c.familyId === f.id && !c.archived && sc.classes.includes(c.id)).map((c) => { const sv = s.staff.filter((x) => x.role === 'servant' && x.active && R.staffClasses(s, x.id).includes(c.id)); const ms = s.members.filter((m) => m.classId === c.id && m.active)
            return <div key={c.id}>
              <button className="tree-node" style={{ width: '100%', border: 0, background: 'none', textAlign: 'start' }} aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
                <EditImage imgKey={`class:${c.id}`} title={'صورة ' + c.name}><img className="thumb" src={md.resolve(c.image) ?? md.resolve('gen:class:' + c.id)} alt="" /></EditImage>
                <div className="grow"><b className="small">{c.name}</b><div className="row" style={{ gap: 4, marginTop: 2 }}>{sv.map((x) => <Avatar key={x.id} name={x.name} hue={x.hue} src={x.photo} size={22} />)}<span className="tiny mute" style={{ marginInlineStart: 4 }}><Users size={12} style={{ verticalAlign: -2 }} /> {ms.length}</span></div></div>
                <ChevronDown size={16} className="mute" style={{ transform: open === c.id ? 'rotate(180deg)' : undefined }} />
              </button>
              {open === c.id && <div className="tree" style={{ paddingBottom: 8 }}>
                {sv.map((x) => <div key={x.id} className="tree-node"><EditImage imgKey={`staff:${x.id}`} title={'صورة ' + x.name} name={x.name} hue={x.hue}><Avatar name={x.name} hue={x.hue} src={x.photo} size={34} /></EditImage><span className="small">{x.name} <span className="tiny mute">— خادم{x.finance ? '، مسؤول اشتراكات' : ''}</span></span></div>)}
                <div className="row wrap" style={{ gap: 4, paddingTop: 4 }}>{ms.slice(0, 24).map((m) => <Avatar key={m.id} name={m.name} hue={m.hue} src={m.photo} size={28} />)}{ms.length > 24 && <span className="tiny mute">+{ms.length - 24}</span>}</div>
              </div>}
            </div> })}</div>
        </div>
      ))}
    </div>
  )
}

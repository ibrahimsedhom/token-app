/* Generated, fictional illustrations used as defaults. Nothing here is a real photo or a real church mark. */
const h = (s: string) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) } return x >>> 0 }
const rng = (seed: string) => { let a = h(seed) || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 10000) / 10000 } }
const url = (svg: string) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
const W = 'xmlns="http://www.w3.org/2000/svg"'
const cross = (x: number, y: number, s: number, fill: string) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><rect x="-3" y="-14" width="6" height="28" rx="1.5"/><rect x="-14" y="-3" width="28" height="6" rx="1.5"/><circle cx="0" cy="-14" r="3.2"/><circle cx="0" cy="14" r="3.2"/><circle cx="-14" cy="0" r="3.2"/><circle cx="14" cy="0" r="3.2"/></g>`

function churchCover(seed: string) {
  const r = rng(seed); let pat = ''
  for (let i = 0; i < 14; i++) pat += cross(40 + (i % 7) * 140 + (i > 6 ? 70 : 0), 70 + Math.floor(i / 7) * 120, 0.9, 'rgba(212,166,78,.13)')
  const domes = [[300, 320, 90], [520, 300, 120], [740, 320, 90]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y}a${w / 2} ${w * 0.55} 0 0 1 ${w} 0z" fill="#3A1426"/>${cross(x, y - w * 0.62, 0.55, '#D4A64E')}`).join('')
  void r
  return url(`<svg ${W} viewBox="0 0 1040 585"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E3A5A"/><stop offset=".6" stop-color="#5A1F38"/><stop offset="1" stop-color="#2E0F1D"/></linearGradient></defs><rect width="1040" height="585" fill="url(#g)"/>${pat}<circle cx="860" cy="120" r="54" fill="#D4A64E" opacity=".25"/>${domes}<rect x="0" y="318" width="1040" height="267" fill="#2A0E1B"/><rect x="180" y="318" width="680" height="150" fill="#3A1426"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${230 + i * 92} 468v-90a26 30 0 0 1 52 0v90z" fill="#D4A64E" opacity=".55"/>`).join('')}</svg>`)
}
function emblem(seed: string, kind: 'church' | 'family') {
  const r = rng(seed); const ring = kind === 'church' ? '#D4A64E' : '#F3E6EB'
  const inner = kind === 'church' ? cross(100, 100, 2.6, '#D4A64E') : `<path d="M58 120q42-22 84 0v-46q-42-22-84 0z" fill="#F3E6EB"/><path d="M100 74v46" stroke="#722B45" stroke-width="3"/>${cross(100, 52, 1.1, '#D4A64E')}`
  return url(`<svg ${W} viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#722B45"/><circle cx="100" cy="100" r="84" fill="none" stroke="${ring}" stroke-width="3" stroke-dasharray="${2 + Math.round(r() * 4)} 5"/>${inner}</svg>`)
}
function familyCover(seed: string) {
  const r = rng(seed); let dots = ''
  for (let i = 0; i < 40; i++) dots += `<circle cx="${Math.round(r() * 1040)}" cy="${Math.round(r() * 585)}" r="${(r() * 3 + 1).toFixed(1)}" fill="#D4A64E" opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`
  return url(`<svg ${W} viewBox="0 0 1040 585"><defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#42162B"/><stop offset="1" stop-color="#9A4A6A"/></linearGradient></defs><rect width="1040" height="585" fill="url(#g)"/>${dots}<path d="M0 470q260-90 520-20t520-30v165H0z" fill="#2E0F1D" opacity=".7"/><path d="M380 300q140-60 280 0v140q-140-60-280 0z" fill="#F3E6EB" opacity=".9"/><path d="M520 270v170" stroke="#722B45" stroke-width="6"/>${cross(520, 220, 1.6, '#D4A64E')}</svg>`)
}
function eventScene(type: string, seed: string) {
  const r = rng(seed + type)
  const sky = type === 'summer' ? ['#F6D9A8', '#E9A86B'] : type === 'conference' ? ['#5A1F38', '#8E3A5A'] : type === 'season' ? ['#2E0F1D', '#5A1F38'] : ['#F3D9B1', '#D9A066']
  let fg = ''
  if (type === 'summer') fg = `<circle cx="${700 + r() * 200}" cy="140" r="70" fill="#FFF3D6"/><path d="M0 380q130-40 260 0t260 0 260 0 260 0v205H0z" fill="#2F6F8F"/><path d="M0 430q130-40 260 0t260 0 260 0 260 0v155H0z" fill="#3F8FB0"/><path d="M0 500h1040v85H0z" fill="#E8D2A6"/>`
  else if (type === 'conference') fg = `${[0, 1, 2, 3, 4].map((i) => `<path d="M${120 + i * 180} 470v-170a70 80 0 0 1 140 0v170z" fill="#2E0F1D" opacity=".75"/>`).join('')}<rect y="470" width="1040" height="115" fill="#2A0E1B"/>${cross(520, 140, 2, '#D4A64E')}`
  else if (type === 'season') { let st = ''; for (let i = 0; i < 60; i++) st += `<circle cx="${Math.round(r() * 1040)}" cy="${Math.round(r() * 380)}" r="${(r() * 2.4 + 0.6).toFixed(1)}" fill="#FFF3D6" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`; fg = st + `<path d="M0 470q520-120 1040 0v115H0z" fill="#1E0A13"/>${cross(520, 330, 1.4, '#D4A64E')}` }
  else { const x = 250 + Math.round(r() * 500); fg = `<circle cx="${180 + r() * 680}" cy="${110 + r() * 60}" r="46" fill="#FFF3D6" opacity=".9"/><path d="M0 420q200-70 420-10t620-40v215H0z" fill="#C98A4E"/><path d="M0 470q300-60 600 0t440-10v125H0z" fill="#B0743F"/><rect x="${x - 70}" y="300" width="140" height="120" fill="#F1E3C8"/><path d="M${x - 50} 300a50 55 0 0 1 100 0z" fill="#E9D6B0"/>${cross(x, 232, 0.8, '#722B45')}<rect x="${x - 14}" y="370" width="28" height="50" rx="14" fill="#722B45"/><rect x="${x + 90}" y="270" width="30" height="150" fill="#F1E3C8"/>${cross(x + 105, 250, 0.5, '#722B45')}` }
  return url(`<svg ${W} viewBox="0 0 1040 585"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="1040" height="585" fill="url(#g)"/>${fg}</svg>`)
}
function classTile(seed: string) {
  const r = rng(seed); const hue = Math.round(r() * 360); let shapes = ''
  for (let i = 0; i < 6; i++) shapes += `<circle cx="${Math.round(r() * 200)}" cy="${Math.round(r() * 200)}" r="${Math.round(20 + r() * 40)}" fill="#fff" opacity="${(0.06 + r() * 0.1).toFixed(2)}"/>`
  return url(`<svg ${W} viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 40% 48%)"/><stop offset="1" stop-color="#722B45"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>${shapes}<path d="M50 132q50-26 100 0v-54q-50-26-100 0z" fill="#fff" opacity=".9"/><path d="M100 78v54" stroke="#722B45" stroke-width="4"/></svg>`)
}
function avatar(gender: string, seed: string) {
  const r = rng(seed)
  const skin = ['#F1C9A5', '#E3B08A', '#C98E68', '#A86F4C'][Math.floor(r() * 4)]
  const hair = ['#2B1B14', '#3D2716', '#1A1210', '#5A3A22'][Math.floor(r() * 4)]
  const bg = `hsl(${Math.round(r() * 360)} 35% 82%)`
  const shirt = ['#722B45', '#4E5D8A', '#37836B', '#A67B2C'][Math.floor(r() * 4)]
  const f = gender === 'f'
  const hairBack = f ? `<path d="M52 92c0-34 20-54 48-54s48 20 48 54v58H52z" fill="${hair}"/>` : ''
  const hairTop = f ? `<path d="M60 86c4-26 22-40 40-40s38 14 40 40c-14-14-30-20-40-20s-26 6-40 20z" fill="${hair}"/>` : `<path d="M62 84c0-24 16-38 38-38s38 14 38 38c-8-10-22-16-38-16s-30 6-38 16z" fill="${hair}"/>`
  return url(`<svg ${W} viewBox="0 0 200 200"><rect width="200" height="200" fill="${bg}"/>${hairBack}<path d="M40 200c4-40 30-58 60-58s56 18 60 58z" fill="${shirt}"/><rect x="88" y="120" width="24" height="26" rx="10" fill="${skin}"/><ellipse cx="100" cy="94" rx="36" ry="40" fill="${skin}"/>${hairTop}<circle cx="87" cy="96" r="3.5" fill="#2B1B14"/><circle cx="113" cy="96" r="3.5" fill="#2B1B14"/><path d="M90 113q10 7 20 0" stroke="#8A4B3A" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`)
}
function contentArt(kind: string, seed: string) {
  const r = rng(seed)
  const icon = kind === 'reading' ? `<path d="M360 360q160-70 320 0v-170q-160-70-320 0z" fill="#FFF7E8"/><path d="M520 190v170" stroke="#722B45" stroke-width="8"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M520 160l${-200 + i * 80} -120" stroke="#D4A64E" stroke-width="4" opacity=".5"/>`).join('')}`
    : kind === 'competition' ? `<path d="M440 170h160v60a80 80 0 0 1-160 0z" fill="#D4A64E"/><path d="M440 190h-40a40 40 0 0 0 40 50M600 190h40a40 40 0 0 1-40 50" stroke="#D4A64E" stroke-width="12" fill="none"/><rect x="505" y="300" width="30" height="50" fill="#D4A64E"/><rect x="460" y="350" width="120" height="26" rx="6" fill="#A67B2C"/>`
      : `<path d="M400 250l200-80v240l-200-80z" fill="#FFF7E8"/><rect x="360" y="240" width="50" height="60" rx="8" fill="#D4A64E"/><path d="M640 240q30 30 0 60M670 220q50 50 0 100" stroke="#D4A64E" stroke-width="8" fill="none"/>`
  let dots = ''; for (let i = 0; i < 24; i++) dots += `<circle cx="${Math.round(r() * 1040)}" cy="${Math.round(r() * 585)}" r="${(r() * 4 + 1).toFixed(1)}" fill="#D4A64E" opacity=".35"/>`
  return url(`<svg ${W} viewBox="0 0 1040 585"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#86385A"/><stop offset="1" stop-color="#3A1426"/></linearGradient></defs><rect width="1040" height="585" fill="url(#g)"/>${dots}${icon}</svg>`)
}

const cache = new Map<string, string>()
/** resolve a 'gen:<kind>:<a>:<b>' reference to an SVG data URL */
export function genImage(ref: string) {
  const hit = cache.get(ref); if (hit) return hit
  const [, kind, a = '', b = ''] = ref.split(':')
  const out = kind === 'church-cover' ? churchCover(a) : kind === 'church-logo' ? emblem(a, 'church') : kind === 'family-logo' ? emblem(a, 'family') : kind === 'family-cover' ? familyCover(a)
    : kind === 'event' ? eventScene(a, b) : kind === 'class' ? classTile(a) : kind === 'avatar' ? avatar(a, b) : contentArt(kind, a)
  cache.set(ref, out); return out
}

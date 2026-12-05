// Approved TOKEN logo, redrawn as vector in the burgundy & gold identity.
export function LogoMark({ size = 48, flat = false, title = 'توكن' }: { size?: number; flat?: boolean; title?: string }) {
  const id = 'lg' + size + (flat ? 'f' : '')
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={title} style={{ display: 'block', flexShrink: 0 }}>
      <defs>
        <radialGradient id={id + 'b'} cx="0.22" cy="0.18" r="1"><stop offset="0" stopColor={flat ? '#722B45' : '#8E3A5A'} /><stop offset="0.55" stopColor="#722B45" /><stop offset="1" stopColor={flat ? '#722B45' : '#42162B'} /></radialGradient>
        <linearGradient id={id + 'g'} x1="0" y1="1" x2="0.9" y2="0"><stop offset="0" stopColor="#E9BF62" /><stop offset="1" stopColor="#D4A64E" /></linearGradient>
        <linearGradient id={id + 'f'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EDC56B" /><stop offset="1" stopColor="#C9973D" /></linearGradient>
      </defs>
      <rect width="100" height="100" rx="26" fill={`url(#${id}b)`} />
      <path d="M22.6 21.5 H60.6 Q63.4 21.5 64.6 23.8 L74.6 37.2 Q75.8 39.8 72.8 39.8 H13.6 Q10.6 39.8 11.6 37.4 L20.2 23.7 Q21.2 21.5 22.6 21.5 Z" fill="#FFFFFF" />
      <path d="M30.1 39 H53.6 V64 L25.9 71.4 Z" fill="#FFFFFF" />
      <rect x="43.7" y="27.1" width="8" height="31.2" rx="0.9" fill="#722B45" />
      <rect x="34.3" y="36.6" width="27.3" height="7.8" rx="1.4" fill="#722B45" />
      <path d="M13.4 90.3 C 18 79, 30 69.5, 40.3 63 C 48 58.5, 54.5 56.5, 59.5 52.5 C 63.5 49.5, 65.8 45.5, 65.7 41.2 C 69.5 44, 69.6 50.5, 64.5 55.5 C 57 63, 47.5 67.5, 42.5 73 C 38.5 77.5, 38 84, 47.7 90.3 Z" fill={`url(#${id}g)`} />
      <g fill={`url(#${id}f)`}>
        <circle cx="59.3" cy="66.9" r="3.9" /><path d="M54.4 75.6 A4.9 4.9 0 0 1 64.2 75.6 V84.7 H54.4 Z" />
        <circle cx="69.9" cy="60.4" r="4" /><path d="M65.3 69.6 A4.75 4.75 0 0 1 74.8 69.6 V84.7 H65.3 Z" />
        <circle cx="81.5" cy="53.9" r="4.2" /><path d="M76.2 63.5 A5.4 5.4 0 0 1 87 63.5 V80.7 Q87 84.7 83 84.7 H76.2 Z" />
      </g>
      <g stroke="#E3B95C" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M66.2 9.6 L63.6 17.2" /><path d="M76.2 15.4 L70.6 21" /><path d="M82.2 25.1 L74.8 27.2" />
      </g>
    </svg>
  )
}

export function Wordmark({ size = 1, tagline = true, light = false }: { size?: number; tagline?: boolean; light?: boolean }) {
  return (
    <div className="wordmark" style={{ ['--wm' as string]: size } as React.CSSProperties} data-light={light || undefined}>
      <div className="wm-en" lang="en">TO<span className="wm-k">K</span>EN</div>
      <div className="wm-ar"><span className="wm-dash" />توكن<span className="wm-dash" /></div>
      {tagline && <div className="wm-tag">كل خطوة ليها معنى</div>}
    </div>
  )
}

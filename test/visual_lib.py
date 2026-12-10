"""Shared visual-regression helpers (bounding-box assertions) for TOKEN 0.16."""
SIZES = [(320, 568), (360, 640), (375, 667), (375, 812), (390, 844), (393, 852), (402, 874), (414, 896), (430, 932), (440, 956), (768, 1024)]
# emulate an iPhone with a Dynamic Island / home indicator through the app's safe-area tokens (the only place insets are read)
SAFE_CSS = ":root{--safe-t:47px!important;--safe-b:34px!important}"
AUDIT_JS = r"""(() => {
  const W = window.innerWidth, H = window.innerHeight, out = []
  const cs = getComputedStyle(document.documentElement); const safeT = parseFloat(cs.getPropertyValue('--safe-t')) || 0
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
  if (document.documentElement.scrollWidth > W + 1) out.push('overflow-x ' + document.documentElement.scrollWidth + '>' + W)
  const h1 = document.querySelector('.topbar h1')
  if (h1 && vis(h1)) { const r = h1.getBoundingClientRect(); if (window.scrollY < 2 && r.top < safeT - 1) out.push('header under safe area ' + Math.round(r.top) + '<' + safeT); if (h1.scrollHeight > h1.clientHeight + 2) out.push('header text clipped') }
  // buttons: label never overflows its button; icons stay inside
  document.querySelectorAll('.btn').forEach((b) => { if (!vis(b) || b.closest('.tb-end')) return; if (b.scrollWidth > b.clientWidth + 2) out.push('button text overflow: ' + b.innerText.trim().slice(0, 30)); const br = b.getBoundingClientRect(); b.querySelectorAll(':scope > svg, :scope > .btn-lbl > svg').forEach((s) => { const r = s.getBoundingClientRect(); if (r.left < br.left - 1 || r.right > br.right + 1 || r.top < br.top - 1 || r.bottom > br.bottom + 1) out.push('icon outside button: ' + b.innerText.trim().slice(0, 20)) }) })
  // groups: buttons on the same line share top and height
  document.querySelectorAll('.btn-group, .row').forEach((g) => { const bs = [...g.children].filter((x) => x.classList.contains('btn') && vis(x)); if (bs.length < 2) return
    const lines = []; bs.forEach((b) => { const r = b.getBoundingClientRect(); const L = lines.find((l) => l.some((q) => r.top < q.bottom - 2 && r.bottom > q.top + 2)); if (L) L.push(r); else lines.push([r]) })
    lines.forEach((rs) => { if (rs.length < 2) return; const hs = rs.map((r) => r.height), ts = rs.map((r) => r.top); if (Math.max(...hs) - Math.min(...hs) > 1.5) out.push('unequal button heights ' + hs.map(Math.round).join('/') + ' in: ' + g.innerText.trim().replace(/\s+/g, ' ').slice(0, 40)); if (Math.max(...ts) - Math.min(...ts) > 1.5) out.push('misaligned buttons ' + ts.map(Math.round).join('/')) }) })
  return out
})()"""
# last item reachable: scroll to the end and check the final content is above the bottom bar and the review button
END_JS = r"""(() => {
  window.scrollTo(0, document.documentElement.scrollHeight); const out = []
  const area = document.querySelector('.scroll-area'); if (!area) return out
  const items = [...area.querySelectorAll('button, a, input, select, textarea, .li, .card, p')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' })
  if (!items.length) return out
  const last = items.reduce((a, e) => (e.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? e : a))
  const lb = last.getBoundingClientRect().bottom
  const nav = document.querySelector('nav.bnav'), fab = document.querySelector('.demo-fab')
  if (nav && getComputedStyle(nav).display !== 'none' && lb > nav.getBoundingClientRect().top + 1) out.push('last item under bottom nav ' + Math.round(lb) + '>' + Math.round(nav.getBoundingClientRect().top))
  if (fab && getComputedStyle(fab).display !== 'none') { const f = fab.getBoundingClientRect(), l = last.getBoundingClientRect(); if (l.bottom > f.top + 1 && l.top < f.bottom && l.left < f.right && l.right > f.left) out.push('last item under review button') }
  return out
})()"""

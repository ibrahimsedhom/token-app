"""Layout probe for the four iPhone reports, runnable in Chromium or WebKit (BROWSER=webkit).
usage: python3 webkit_probe.py <build.html> <label> <outdir>
Writes <outdir>/<label>-<browser>-<w>x<h>.json with bounding boxes and computed styles, plus screenshots.
Diagnostic only — a WebKit run on Linux is not Safari on an iPhone."""
import asyncio, sys, json, os, pathlib
from playwright.async_api import async_playwright
BUILD, LABEL, OUT = sys.argv[1:4]; BROWSER = os.environ.get('BROWSER', 'chromium'); KEY = 'token-demo-v10'
SIZES = [(430, 932), (440, 956), (390, 844)]
MEASURE = r"""(sel) => { const g = document.querySelector(sel); if (!g) return null; const pc = getComputedStyle(g)
  return { parent: { cls: g.className, display: pc.display, ai: pc.alignItems, fw: pc.flexWrap, h: g.getBoundingClientRect().height },
    kids: [...g.children].filter((e) => e.getBoundingClientRect().height > 2).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e)
      return { tag: e.tagName, cls: e.className, txt: (e.innerText || e.placeholder || '').trim().slice(0, 16), top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2), h: +r.height.toFixed(2), w: +r.width.toFixed(2),
        mt: c.marginTop, mb: c.marginBottom, pt: c.paddingTop, pb: c.paddingBottom, lh: c.lineHeight, bw: c.borderTopWidth, as: c.alignSelf, va: c.verticalAlign, disp: c.display, minh: c.minHeight, tf: c.transform, fs: c.fontSize } }) } }"""
async def main():
    pathlib.Path(OUT).mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        bt = getattr(p, BROWSER); b = await bt.launch()
        for (w, h) in SIZES:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2); pg = await ctx.new_page(); res = {'browser': BROWSER, 'build': LABEL, 'size': [w, h]}
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            async def edit(js):
                await pg.evaluate("(()=>{const k='" + KEY + "';const s=JSON.parse(localStorage.getItem(k));" + js + ";localStorage.setItem(k,JSON.stringify(s))})()"); await pg.reload(); await pg.wait_for_timeout(1500)
            async def login(u):
                await edit("s.prefs.loggedIn=false;s.prefs.onboarded=true;s.prefs.theme='dark'")
                await pg.fill('#un', u); await pg.fill('#pw', '1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1800)
            async def tag(js_find, attr):
                return await pg.evaluate(f"(()=>{{const e=({js_find});if(e)e.setAttribute('{attr}','1');return !!e}})()")
            async def snap(name): await pg.screenshot(path=f'{OUT}/{LABEL}-{BROWSER}-{w}x{h}-{name}.png')
            await pg.goto(pathlib.Path(BUILD).resolve().as_uri()); await pg.wait_for_timeout(1800)
            await login('marina'); await pg.evaluate("location.hash='m-wallet'"); await pg.wait_for_timeout(1200)
            await tag("[...document.querySelectorAll('button')].find(x=>x.innerText.includes('اصرف في رحلة'))?.parentElement", 'data-pw')
            res['wallet'] = await pg.evaluate(f"({MEASURE})('[data-pw]')"); await snap('wallet')
            await login('mariam'); await pg.evaluate("location.hash='s-attend'"); await pg.wait_for_timeout(1200)
            if not await pg.locator('#pc').count():
                bt2 = pg.locator('.scroll-area .btn.pri').first
                if await bt2.count(): await bt2.click(); await pg.wait_for_timeout(700); await pg.locator('.sheet .btn.pri').last.click(); await pg.wait_for_timeout(1500)
            await tag("document.querySelector('#pc')?.parentElement", 'data-pa')
            res['attend_code'] = await pg.evaluate(f"({MEASURE})('[data-pa]')")
            await pg.evaluate("document.querySelector('[data-pa]')?.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300); await snap('attend')
            man = pg.get_by_role('button', name='تسجيل يدوي')
            if await man.count():
                await man.first.click(); await pg.wait_for_timeout(900)
                res['manual'] = await pg.evaluate("""(()=>{const sh=document.querySelector('.sheet');if(!sh)return null;const q=sh.getBoundingClientRect();const items=[...sh.querySelectorAll('select,.input,.ss-trigger,.chip,button')].map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,cls:e.className,txt:(e.innerText||'').trim().slice(0,14),l:+r.left.toFixed(1),r:+r.right.toFixed(1),t:+r.top.toFixed(1),b:+r.bottom.toFixed(1),clipped:r.left<q.left-0.5||r.right>q.right+0.5}});const ch=sh.querySelector('.chips');return {sheet:[q.left,q.right,q.top,q.bottom],items,chips:ch?{sw:ch.scrollWidth,cw:ch.clientWidth}:null}})()""")
                await snap('manual')
            await login('grads'); await pg.evaluate("location.hash='a-service'"); await pg.wait_for_timeout(1200)
            res['header'] = await pg.evaluate("""(()=>{const t=document.querySelector('.topbar');if(!t)return null;const c=getComputedStyle(t);const kids=[...t.querySelectorAll('h1,.sub,.tb-sub,button,img,.btn,.icon-btn')].map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,cls:e.className,txt:(e.innerText||e.alt||'').trim().slice(0,14),top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),cy:+((r.top+r.bottom)/2).toFixed(1),h:+r.height.toFixed(1)}});return {bf:c.backdropFilter||c.webkitBackdropFilter,bg:c.backgroundColor,pos:c.position,h:t.getBoundingClientRect().height,kids}})()""")
            await snap('header')
            res['errors'] = errs
            pathlib.Path(f'{OUT}/{LABEL}-{BROWSER}-{w}x{h}.json').write_text(json.dumps(res, ensure_ascii=False, indent=1))
            print(LABEL, BROWSER, w, h, 'wallet tops', [k['top'] for k in (res['wallet'] or {}).get('kids', [])], 'code tops', [k['top'] for k in (res['attend_code'] or {}).get('kids', [])], 'errs', len(errs))
            await ctx.close()
        await b.close()
asyncio.run(main())

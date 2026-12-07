"""Root-cause evidence for the 0.14.0 CI flake accept_org C1: the switch click is saved to localStorage after the store's
400 ms debounce; the old check read localStorage after a fixed 500 ms. Under a slower CPU the save lands later than 500 ms."""
import asyncio, sys, json
sys.path.insert(0, '/home/claude/token/test')
from playwright.async_api import async_playwright
from conf import BUILD_URL, CHROME
async def once(p, rate):
    b = await p.chromium.launch(**CHROME, args=['--no-sandbox']); ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page()
    await pg.goto(BUILD_URL); await pg.wait_for_timeout(1200); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
    await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));s.prefs.loggedIn=false;s.prefs.onboarded=true;localStorage.setItem(k,JSON.stringify(s))})()"); await pg.reload(); await pg.wait_for_timeout(1200)
    await pg.fill('#un', 'general'); await pg.fill('#pw', '1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1500)
    await pg.evaluate("location.hash='k-roles'"); await pg.wait_for_timeout(900); await pg.get_by_role('button', name='مسؤولية جديدة').click(); await pg.wait_for_timeout(300)
    await pg.fill('#cr-l','مسؤول الافتقاد'); await pg.get_by_label('حالات الغياب الطويل المصعّدة').check(); await pg.get_by_role('button', name='احفظ').last.click(); await pg.wait_for_timeout(1600)
    crid = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));return s.config.customResp.find(c=>c.label==='مسؤول الافتقاد').id})()")
    await pg.evaluate("location.hash='a-service--staff'"); await pg.wait_for_timeout(900); await pg.fill('#ss', 'ماريان'); await pg.wait_for_timeout(300)
    await pg.get_by_role('button', name='ماريان صبحي').first.click(); await pg.wait_for_timeout(600)
    cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
    # in-page measurement: time from the click event to the moment the value is in localStorage
    await pg.evaluate("(cr)=>{window.__c1={};document.addEventListener('click',()=>{if(window.__c1.t0)return;window.__c1.t0=performance.now();const h=setInterval(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));if((s.staff.find(x=>x.id==='s4b').resp||[]).includes(cr)){window.__c1.ms=performance.now()-window.__c1.t0;clearInterval(h)}},2)},true)}", crid)
    await pg.get_by_role('switch', name='مسؤول الافتقاد (مخصصة)').click()
    await pg.wait_for_function("window.__c1 && window.__c1.ms!==undefined", timeout=15000, polling=20)
    ms = round(await pg.evaluate("window.__c1.ms")); at500 = ms <= 500
    await b.close(); return at500, ms
async def main():
    out = []
    async with async_playwright() as p:
        for rate in (1, 4, 8):
            for _ in range(3): a, ms = await once(p, rate); out.append({'cpu_slowdown': rate, 'saved_after_fixed_500ms': a, 'saved_after_ms': ms})
    print(json.dumps(out, ensure_ascii=False))
asyncio.run(main())

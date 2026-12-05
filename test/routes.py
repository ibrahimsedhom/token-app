import asyncio
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844})).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(('PAGEERR', pg.url.split('#')[-1], str(e)[:200])))
        pg.on('console', lambda m: errs.append(('CONSOLE', pg.url.split('#')[-1], m.text[:200])) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(1600); await pg.get_by_text('تخطي').click()
        async def login(u):
            await pg.wait_for_timeout(500)
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));if(s){s.prefs.loggedIn=false;localStorage.setItem(k,JSON.stringify(s))}})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
            await pg.fill('#un',u); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1500)
        R={'general':['a-home','a-org','a-transfer','a-promote','a-care','a-service','a-events','a-event--e1','a-event--new','a-bookings--e1','a-finance','a-rules','a-reports','a-audit','a-brand','a-content','a-approvals','a-perms','a-more','x-demo','x-states','x-sound','x-docs','x-notices'],
           'admin':['a-home','a-org','a-transfer','a-care','a-service','a-rules','a-finance','a-approvals','a-event--e2'],
           'secondary':['a-home','a-approvals','a-org'],
           'bola':['s-home','s-members','s-class','s-care','s-follow','s-attend','s-more','s-org','s-approvals'],
           'michael':['s-home','s-members'],
           'marina':['m-home','m-events','m-event--e1','m-progress','m-profile','m-wallet']}
        for u, rs in R.items():
            await login(u)
            for r in rs:
                await pg.evaluate(f"location.hash='{r}'"); await pg.wait_for_timeout(450)
                txt = await pg.inner_text('body')
                if 'الصفحة دي مش متاحة' in txt: print('DENIED', u, r)
        print('ERRORS', errs[:20]); await b.close()
asyncio.run(main())

import asyncio, json
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
OUT=OUT_DIR+''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=1)
        pg = await ctx.new_page()
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(1600)
        await pg.screenshot(path=OUT+'01-onb.png')
        await pg.get_by_text('تخطي').click(); await pg.wait_for_timeout(300)
        await pg.get_by_text('كمّل بآخر حساب تجريبي').click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT+'02-home.png', full_page=True)
        async def go(h):
            await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(400)
        for h in ['m-wallet','m-qr','m-events','m-event--e1','m-withdraw','m-progress','m-profile','x-notices','x-docs','a-finance']:
            await go(h); await pg.screenshot(path=OUT+f'm-{h}.png', full_page=True)
        # book e1
        await go('m-event--e1')
        await pg.get_by_role('button', name='احجز بـ').first.click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='أكّد الحجز').click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=OUT+'m-booked.png', full_page=True)
        # waitlist e3
        await go('m-event--e3')
        await pg.get_by_role('button', name='انضم لقايمة الانتظار').first.click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='انضم للانتظار').click(); await pg.wait_for_timeout(300)
        # withdraw
        await go('m-withdraw')
        await pg.get_by_role('button', name='ابعت الطلب').first.click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='ابعت الطلب').last.click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'m-withdraw-done.png', full_page=True)
        # servant via evaluate store? use demo panel
        await pg.get_by_role('button', name='فتح أدوات العرض التجريبي').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'demo.png')
        await pg.get_by_role('button', name='مريم فايز').first.click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT+'s-home.png', full_page=True)
        await go('s-attend')
        await pg.screenshot(path=OUT+'s-attend.png', full_page=True)
        await pg.get_by_role('button', name='مارينا ★').click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=OUT+'s-scan-ok.png', full_page=True)
        await pg.get_by_role('button', name='امسح نفس الكود تاني').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'s-scan-dup.png')
        await pg.get_by_role('button', name='تسجيل يدوي').click(); await pg.wait_for_timeout(300)
        await pg.locator('#mm').click(); await pg.wait_for_timeout(300); await pg.locator('.ss-row').first.click(); await pg.wait_for_timeout(200)  # 0.16.1: the member is chosen in the searchable list (no default member)
        await pg.get_by_role('button', name='سجّل الحضور').click(); await pg.wait_for_timeout(900)
        for h in ['s-follow','s-members','s-bookings','s-rank','s-more']:
            await go(h); await pg.screenshot(path=OUT+f'{h}.png', full_page=True)
        await go('s-follow')
        await pg.get_by_role('button', name='تم الافتقاد').first.click(); await pg.wait_for_timeout(200)
        await pg.fill('#fn', 'اتصلت بيها وهتيجي الجمعة'); await pg.get_by_role('button', name='تم الافتقاد').last.click(); await pg.wait_for_timeout(300)
        # score
        await pg.evaluate("location.hash='p-home'"); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='فتح أدوات العرض التجريبي').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='بيتر صموئيل').first.click(); await pg.wait_for_timeout(400)
        await go('p-award')
        await pg.locator('.li[role=checkbox]').nth(0).click(); await pg.locator('.li[role=checkbox]').nth(1).click()
        await pg.get_by_role('button', name='معاينة').click(); await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT+'p-preview.png', full_page=True)
        await pg.get_by_role('button', name='أكّد التسجيل').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'p-done.png', full_page=True)
        # admin
        await pg.get_by_role('button', name='فتح أدوات العرض التجريبي').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='أ. مجدي حنا').first.click(); await pg.wait_for_timeout(400)
        for h in ['a-home','a-service','a-events','a-event--e1','a-bookings--e1','a-finance','a-rules','a-reports','a-audit','a-more','m-home']:
            await go(h); await pg.screenshot(path=OUT+f'{h}.png', full_page=True)
        await go('a-finance')
        await pg.get_by_role('button', name='موافقة').first.click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='موافقة').last.click(); await pg.wait_for_timeout(300)
        # dark + wide
        await pg.set_viewport_size({'width':1280,'height':860}); await go('a-home'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'wide-home.png')
        await pg.evaluate("document.documentElement.setAttribute('data-theme','dark')"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'wide-dark.png')
        print('\n'.join(errs) or 'NO ERRORS')
        await b.close()
asyncio.run(main())

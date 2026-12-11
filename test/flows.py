import asyncio, sys
from playwright.async_api import async_playwright
from ui_helpers import choose
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
OUT=OUT_DIR+'f-'
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844})
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
        async def go(h): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(500)
        async def body(): return await pg.inner_text('body')
        async def login(u,pw):
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1600)
        async def logout():
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));s.prefs.loggedIn=false;localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def toast(): 
            t = await pg.locator('.toast').all_inner_texts(); return ' | '.join(t)
        await pg.goto(URL); await pg.wait_for_timeout(1600)
        await pg.get_by_text('تخطي').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'01-login.png')
        # wrong password
        await login('admin','9999'); check('غلط' in await body(), 'wrong password rejected')
        await login('admin','1234'); await pg.wait_for_timeout(300)
        check('مخدوم جديد' in await body() and 'رحلة جديدة' in await body(), 'admin quick actions visible')
        await pg.screenshot(path=OUT+'02-admin-home.png', full_page=True)
        # create member
        await pg.get_by_role('button', name='مخدوم جديد').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='اعمل الحساب').click(); await pg.wait_for_timeout(900)
        check('اكتب الاسم الأول' in await body(), 'member form validation')
        await pg.fill('#mf-n','كيرلس مينا'); await pg.select_option('#mf-c','c4'); await pg.fill('#mf-p','01012345678')
        await pg.get_by_role('button', name='اعمل الحساب').click(); await pg.wait_for_timeout(900)
        dlg = pg.locator('.creds'); check(await dlg.count()==1, 'credentials dialog shown')
        vals = await pg.locator('.cred-box b.num').all_inner_texts(); user, pw = vals[0].strip(), vals[1].strip()
        # 0.14.1 — selected policy D64: no WhatsApp hand-off without the recipient's recorded opt-in (a new account has none);
        # the prefilled wa.me link for consented recipients is covered in accept_v141 CN8–CN9 and accept_cd D18
        gate = await pg.locator('.creds [aria-label="واتساب مقفول"]').inner_text() if await pg.locator('.creds [aria-label="واتساب مقفول"]').count() else ''
        check(await pg.locator('.creds a[href*="wa.me"]').count() == 0 and 'موافقة' in gate and user, 'whatsapp hand-off withheld without recorded consent; details ready to copy (D64)')
        await pg.screenshot(path=OUT+'03-creds.png')
        await pg.get_by_role('button', name='إغلاق').first.click(); await pg.wait_for_timeout(200)
        await go('a-service'); await pg.fill('#as','كيرلس'); await pg.wait_for_timeout(200)
        check('كيرلس مينا' in await body() and 'لسه ما دخلش' in await body(), 'new member listed in admin service')
        # new member logs in, forced change
        await logout(); await login(user,pw)
        check('اختار كلمة سر جديدة' in await body(), 'forced password change on first login')
        await pg.fill('#np','abc123'); await pg.fill('#np2','abc123'); await pg.get_by_role('button', name='احفظ وادخل').click(); await pg.wait_for_timeout(500)
        b1 = await body(); check('رصيدك المتاح' in b1, 'new member reaches home')
        check(not any(x in b1 for x in ['مبتدئ','مواظب','نشيط','قدوة']), 'levels hidden on member home')
        await go('m-progress'); b2 = await body()
        check('مستواك السنة دي' not in b2 and 'رحلتك السنة دي' in b2, 'levels hidden on progress, encouraging summary shown')
        await pg.screenshot(path=OUT+'04-member-progress.png', full_page=True)
        # Marina InstaPay booking on e1
        await logout(); await login('marina','1234')
        await go('m-event--e1'); b3 = await body()
        check('أقصى متاح' in b3, 'smart max-token suggestion shown')
        await pg.get_by_role('button', name='أقل نسبة').click(); await pg.wait_for_timeout(100)
        try: await pg.get_by_role('button', name='InstaPay', exact=True).click(timeout=5000)
        except Exception: await pg.screenshot(path=OUT+'dbg-insta.png', full_page=True); raise
        await pg.wait_for_timeout(150)
        await pg.get_by_role('button', name='احجز بـ').click(); await pg.wait_for_timeout(200)
        check('ارفع صورة التحويل' in await body() or 'الرقم المرجعي' in await toast(), 'instapay requires screenshot+ref')
        await pg.fill('#bf-ref','587310000'); await pg.wait_for_timeout(150)
        check('اتستخدم قبل كده' in await body(), 'duplicate reference warning')
        await pg.fill('#bf-ref','777001')
        await pg.get_by_text('للعرض: استخدم صورة تجريبية').click(); await pg.wait_for_timeout(200)
        check(await pg.locator('img.shot').count()==1, 'screenshot preview shown')
        await pg.screenshot(path=OUT+'05-book-instapay.png', full_page=True)
        await pg.get_by_role('button', name='احجز بـ').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='أكّد الحجز').click(); await pg.wait_for_timeout(1300)
        b4 = await body(); check('مستني اعتماد' in b4, 'booking pending approval shown to member')
        await pg.screenshot(path=OUT+'06-member-booked.png', full_page=True)
        # servant approvals
        await logout(); await login('mariam','1234')
        badge = await pg.locator('.bnav .badge-dot').all_inner_texts(); check(len(badge)==1 and int(badge[0])>=1, f'approvals badge in nav ({badge})')
        await go('s-approvals'); b5 = await body(); check('مارينا' in b5, 'marina in servant approvals')
        await pg.screenshot(path=OUT+'07-approvals.png', full_page=True)
        card = pg.locator('.card', has_text='مارينا').filter(has_text='رحلة دير الأنبا بيشوي').first
        await card.get_by_role('button', name='اعتمد', exact=True).click(); await pg.wait_for_timeout(300)
        card = pg.locator('.card', has_text='مارينا').filter(has_text='رحلة دير الأنبا بيشوي').first
        await card.get_by_role('button', name='أكّد الاستلام').click(); await pg.wait_for_timeout(300)
        # reject another payment with reason
        rej = pg.get_by_role('button', name='ارفض التحويل')
        if await rej.count():
            await rej.first.click(); await pg.wait_for_timeout(200)
            await pg.get_by_role('button', name='المبلغ مش مطابق').click(); await pg.get_by_role('dialog', name='سبب الرفض').get_by_role('button', name='ارفض').click(); await pg.wait_for_timeout(900)
            check('اترفض' in await toast(), 'reject with reason')
        await go('s-approvals'); b6 = await body(); check('مارينا' not in b6 or 'مفيش حاجة مستنياك' in b6, 'marina item cleared after decisions')
        # on behalf booking
        await go('s-members'); await pg.get_by_role('button', name='كيرلس مينا').first.click(); await pg.wait_for_timeout(300)
        b7 = await body(); check('الحساب' in b7 and 'إعادة تعيين كلمة السر' in b7, 'servant sees account panel for own class member')
        # book on behalf for a member with balance: pick first member listed with balance
        await go('s-members'); rows = pg.locator('.list button.li'); n = await rows.count(); booked=False
        for i in range(min(n,12)):
            await go('s-members'); await pg.locator('.list button.li').nth(i).click(); await pg.wait_for_timeout(250)
            btn = pg.get_by_role('button', name='احجز له')
            if await btn.count():
                await btn.first.click(); await pg.wait_for_timeout(300)
                if await pg.get_by_role('button', name='احجز لـ').count()==0: 
                    await pg.keyboard.press('Escape'); continue
                await pg.get_by_role('button', name='احجز لـ').click(); await pg.wait_for_timeout(200)
                await pg.get_by_role('button', name='أكّد الحجز').click(); await pg.wait_for_timeout(1300)
                t = await toast(); booked = 'الحجز' in t; break
        check(booked, 'servant booked on behalf of member')
        await pg.screenshot(path=OUT+'08-onbehalf.png', full_page=True)
        # servant reset password
        await go('s-members'); await pg.get_by_role('button', name='كيرلس مينا').first.click(); await pg.wait_for_timeout(250)
        await pg.get_by_role('button', name='إعادة تعيين كلمة السر').click(); await pg.wait_for_timeout(150)
        await pg.get_by_role('button', name='إعادة تعيين', exact=True).click(); await pg.wait_for_timeout(300)
        check(await pg.locator('.creds').count()==1, 'reset password shows new creds')
        await pg.get_by_role('button', name='إغلاق').first.click()
        # marina notices
        await logout(); await login('marina','1234'); await go('x-notices'); b8 = await body()
        check('حجزك اتعتمد' in b8 and 'التحويل اتأكد' in b8, 'member notified of approval and payment verification')
        # admin perms + levels toggle + new trip
        await logout(); await login('general','1234')
        await go('a-perms'); cb = pg.get_by_label('الحجز نيابة عن مخدوم — خادم الفصل'); await cb.uncheck(); await pg.wait_for_timeout(200)
        pass
        await go('a-event--new'); await pg.fill('#et','رحلة القديسة دميانة بالبراري'); await pg.fill('#ep','البراري')
        await pg.get_by_role('button', name='مفتوح', exact=True).click()
        await choose(pg, '[aria-label^="المسؤول عن تانية إعدادي بنات"]', 's4a')
        await pg.evaluate('window.scrollTo(0,document.body.scrollHeight);document.querySelectorAll(".scroll-area").forEach(e=>e.scrollTop=1e6)'); await pg.wait_for_timeout(150); await pg.get_by_role('button', name='احفظ وانشر').click(); await pg.wait_for_timeout(400)
        check('القديسة دميانة بالبراري' in await body(), 'new trip created and listed')
        await go('a-service--staff'); await pg.get_by_role('button', name='خادم', exact=True).click(); await pg.wait_for_timeout(200)
        await pg.fill('#sf-n','مينا سمير'); await pg.select_option('#sf-c','c1'); await pg.get_by_role('button', name='اعمل الحساب').click(); await pg.wait_for_timeout(900)
        check(await pg.locator('.creds').count()==1, 'new servant created with creds'); await pg.get_by_role('button', name='إغلاق').first.click()
        await go('a-audit'); b9 = await body(); check('خادم جديد' in b9 and 'مخدوم جديد' in b9 and 'تعديل صلاحية' in b9, 'audit log has new actions')
        await pg.set_viewport_size({'width':1280,'height':860}); await go('a-home'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+'09-admin-wide.png')
        await pg.set_viewport_size({'width':390,'height':844})
        # effects: servant loses on-behalf, member sees level, new trip visible
        await logout(); await login('mariam','1234'); await go('s-members'); await pg.locator('.list button.li').first.click(); await pg.wait_for_timeout(250)
        check(await pg.get_by_role('button', name='احجز له').count()==0, 'permission removal hides on-behalf booking')
        await logout(); await login('marina','1234'); b10 = await body()
        check(not any(x in b10 for x in ['مبتدئ','مواظب','نشيط','قدوة']), 'no member classification anywhere on member home')
        await go('m-events'); check('القديسة دميانة بالبراري' in await body(), 'new trip visible to member')
        await pg.screenshot(path=OUT+'10-member-events.png', full_page=True)
        # denied direct hash
        await go('a-perms'); check('مش ضمن' in await body() or 'مش مسموح' in await body() or 'الصلاحية' in await body(), 'member denied admin route')
        print('ERRORS', errs)
        print(f'{len(ok)} passed, {len(bad)} failed', bad)
        await b.close()
asyncio.run(main())

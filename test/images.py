import asyncio, json
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL; OUT=OUT_DIR+'i-'; IMG=IMG_DIR
ok=[]; bad=[]
def check(c, l): (ok if c else bad).append(l); print(('PASS ' if c else 'FAIL ')+l)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844})).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
        async def go(h): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(500)
        async def body(): return await pg.inner_text('body')
        async def toast(): return ' | '.join(await pg.locator('.toast').all_inner_texts())
        async def state(): await pg.wait_for_timeout(600); return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def idb():
            return await pg.evaluate("""new Promise(r=>{const q=indexedDB.open('token-media-v1',1);q.onsuccess=()=>{const t=q.result.transaction('img','readonly').objectStore('img').getAllKeys();t.onsuccess=()=>r(t.result)};q.onerror=()=>r(null)})""")
        async def edit(js):
            await pg.wait_for_timeout(600)
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u,pw='1234'):
            await edit("s.prefs.loggedIn=false")
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1600)
        async def bottom(): await pg.evaluate("document.querySelectorAll('.scroll-area').forEach(e=>e.scrollTop=1e6);window.scrollTo(0,1e6)"); await pg.wait_for_timeout(150)
        async def upload(path, testid='img-input', mime=None):
            if mime:
                await pg.locator(f'[data-testid={testid}]').last.set_input_files(files=[{'name': path.split('/')[-1], 'mimeType': mime, 'buffer': open(path,'rb').read()}])
            else:
                await pg.locator(f'[data-testid={testid}]').last.set_input_files(path)
            await pg.wait_for_timeout(500)
        async def crop_and_save(drag=True):
            fr = pg.locator('.crop-frame').last
            await fr.wait_for(timeout=5000)
            if drag:
                bb = await fr.bounding_box(); cx, cy = bb['x']+bb['width']/2, bb['y']+bb['height']/2
                await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx+40, cy+25, steps=5); await pg.mouse.up()
                await pg.locator('input[aria-label="تكبير"]').last.fill('1.6')
            await pg.get_by_role('button', name='احفظ الصورة').last.click(); await pg.wait_for_timeout(700)
        def member(st, mid): return [m for m in st['members'] if m['id']==mid][0]
        await pg.goto(URL); await pg.wait_for_timeout(1600); await pg.get_by_text('تخطي').click(); await pg.wait_for_timeout(200)
        tx = await body(); n_logo = await pg.locator('img.org-mini').count()
        check('كنيسة القديسة دميانة — الهرم' in tx and 'أسرة إعدادي' in tx and n_logo >= 2, 'login shows church and family identity with TOKEN brand')
        await pg.screenshot(path=OUT+'login.png')
        # ---------- member profile photo
        await login('marina'); await go('m-profile')
        await pg.get_by_role('button', name='تعديل صورتي').click(); await pg.wait_for_timeout(300)
        await upload(IMG+'tiny.png'); check('صغيرة' in await body(), 'too-small image rejected with size message')
        await upload(IMG+'note.txt', mime='text/plain'); check('النوع ده مش مدعوم' in await body(), 'non-image file rejected')
        await upload(IMG+'big.jpg', mime='image/jpeg'); check('أكبر من 10 ميجا' in await body(), 'file over 10 MB rejected')
        await upload(IMG+'portrait.jpg')
        check(await pg.locator('.crop-frame.avatar .crop-mask').count()==1, 'circular crop frame shown for profile photo')
        await pg.screenshot(path=OUT+'crop.png')
        await crop_and_save()
        st=await state(); ph=member(st,'mar').get('photo','')
        check(ph.startswith('media:'), f'photo saved as local media reference ({ph[:12]})')
        tx=await body(); check('اتضغطت من' in tx, 'compression report shown')
        keys=await idb(); check(keys is not None and ph[6:] in keys, 'image stored in browser IndexedDB, not in app state')
        dims = await pg.evaluate("""(()=>{const i=[...document.querySelectorAll('img.slot-prev, img.av-img')].find(x=>x.src.startsWith('data:image/jpeg'));return i?[i.naturalWidth,i.naturalHeight]:null})()""")
        check(dims==[320,320], f'avatar output cropped and resized to 320x320 ({dims})')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        check(await pg.locator('.card img.av-img').count()>=1, 'new photo appears on profile')
        # replace
        await pg.get_by_role('button', name='تعديل صورتي').click(); await pg.wait_for_timeout(300)
        await upload(IMG+'wide.png'); await crop_and_save(drag=False)
        st=await state(); ph2=member(st,'mar')['photo']; keys=await idb()
        check(ph2!=ph and ph[6:] not in keys and ph2[6:] in keys, 'replacing photo stores new image and deletes old one')
        # recrop existing
        await pg.get_by_role('button', name='قص وتحريك').click(); await pg.wait_for_timeout(300); await crop_and_save()
        st=await state(); ph3=member(st,'mar')['photo']; check(ph3!=ph2 and ph3.startswith('media:'), 'crop and reposition existing photo')
        # remove -> initials fallback
        await pg.get_by_role('button', name='إزالة').click(); await pg.get_by_role('button', name='إزالة', exact=True).last.click(); await pg.wait_for_timeout(400)
        st=await state(); check(not member(st,'mar').get('photo'), 'remove photo')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        av = pg.locator('.card .edit-img .av').first
        check(await av.count()==1 and (await av.evaluate('e=>e.tagName'))=='SPAN', 'initials avatar shown when no photo')
        # persist across reload
        await pg.get_by_role('button', name='تعديل صورتي').click(); await pg.wait_for_timeout(300); await upload(IMG+'portrait.jpg'); await crop_and_save(drag=False); await pg.wait_for_timeout(1500)
        await pg.reload(); await pg.wait_for_timeout(2600); await go('m-profile')
        try: await pg.locator('.card img.av-img').first.wait_for(timeout=6000)
        except Exception: pass
        check(await pg.locator('.card img.av-img').count()>=1, 'uploaded photo survives reload (local storage)')
        await go('m-home')
        try: await pg.locator('header img.av-img').first.wait_for(timeout=6000)
        except Exception: pass
        check(await pg.locator('header img.av-img').count()>=1, 'member header shows own photo')
        check(await pg.locator('header img.org-mini').count()==0 and await pg.locator('.content-card').count()>=3, 'member home shows service content with images')
        await pg.screenshot(path=OUT+'member-home.png', full_page=True)
        # ---------- privacy policy blocks self photo
        await login('general'); await go('a-rules'); await pg.get_by_role('button', name='الخصائص', exact=True).click()
        await pg.get_by_role('switch', name='المخدوم يغيّر صورته بنفسه').click(); await bottom(); await pg.get_by_role('button', name='احفظ (').click(); await pg.get_by_role('button', name='احفظ', exact=True).last.click(); await pg.wait_for_timeout(300)
        await login('marina'); await go('m-profile')
        check(await pg.get_by_role('button', name='تعديل صورتي').count()==0 and 'من خادم فصلك' in await body(), 'privacy setting removes member self-photo editing')
        # ---------- servant: member photo with guardian consent
        await login('mariam'); await go('s-members')
        target = [m for m in (await state())['members'] if m['classId']=='c4' and not m.get('photo') and m['active']][0]
        await pg.get_by_role('button', name=target['name']).first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='تعديل صورة '+target['name']).first.click(); await pg.wait_for_timeout(300)
        await upload(IMG+'square.png')
        check('موافقة ولي الأمر' in await body() and await pg.locator('.crop-frame').count()==0, 'guardian consent required before servant uploads member photo')
        await pg.locator('label', has_text='ولي الأمر موافق').locator('input').check()
        await upload(IMG+'square.png'); await crop_and_save(drag=False)
        st=await state(); t2=member(st,target['id'])
        check(t2.get('photo','').startswith('media:') and t2.get('photoConsent'), 'servant uploaded member photo with consent recorded')
        check(any(a['action']=='رفع صورة' and target['name'] in a['detail'] for a in st['audit']), 'image change written to audit log')
        await pg.keyboard.press('Escape')
        await go('s-attend--open-c4'); chip = pg.locator('.chips button', has=pg.locator('img.av-img')).first
        check(await chip.count()==1, 'member photos appear in attendance scanning')
        await chip.click(); await pg.wait_for_timeout(400)
        check(await pg.locator('.scan-result img.av-img').count()==1 and 'سجل الجلسة' in await body(), 'scan result and session record show photo for identity check')
        await go('s-follow'); n_imgs = await pg.locator('img.av-img').count(); check(n_imgs>0, f'follow-up list shows photos ({n_imgs})')
        # servant scope: no church/family/class edit; own photo yes
        await go('s-org'); tx=await body()
        check(await pg.get_by_role('button', name='تعديل شعار الكنيسة').count()==0 and await pg.get_by_role('button', name='تعديل غلاف خدمة إعدادي وثانوي').count()==0 and await pg.locator('button[aria-label^="تعديل صورة تانية"]').count()==0, 'servant cannot edit church, family or class images')
        await go('s-more'); check(await pg.get_by_role('button', name='تعديل صورتي').count()==1, 'servant can edit own photo')
        # ---------- family admin
        await login('admin'); await go('a-brand'); tx=await body()
        check('الأمين العام' in tx and await pg.get_by_role('button', name='تعديل شعار الكنيسة').count()==0, 'family admin cannot change church branding')
        await pg.locator('[data-testid=img-input]').nth(0).set_input_files(IMG+'wide.png'); await pg.wait_for_timeout(500)
        check(await pg.locator('.crop-frame.logo').count()==1, 'logo uses square crop frame')
        await pg.get_by_role('button', name='إلغاء').last.click(); await pg.wait_for_timeout(200)
        await pg.locator('[data-testid=img-input]').nth(1).set_input_files(IMG+'wide.png'); await pg.wait_for_timeout(500)
        check(await pg.locator('.crop-frame.cover').count()==1, 'cover uses 16:9 crop frame')
        await crop_and_save()
        st=await state(); fc=[f for f in st['org']['families'] if f['id']=='fe'][0]['cover']; check(fc.startswith('media:'), 'family admin changed family cover')
        await go('a-home'); src = await pg.locator('.org-banner img.bg').get_attribute('src'); check(src and src.startswith('data:image/jpeg'), 'family dashboard banner shows new cover')
        await go('a-brand'); await pg.get_by_role('button', name='الصورة الافتراضية').first.click(); await pg.wait_for_timeout(300)
        st=await state(); check([f for f in st['org']['families'] if f['id']=='fe'][0]['cover']=='gen:family-cover:fe', 'restore default family cover')
        # class image
        await go('a-service'); await pg.get_by_role('tab', name='الفصول').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='تعديل صورة أولى إعدادي بنين').click(); await pg.wait_for_timeout(300); await upload(IMG+'square.png'); await crop_and_save(drag=False)
        st=await state(); check([c for c in st['classes'] if c['id']=='c1'][0]['image'].startswith('media:'), 'class image updated by family admin')
        await pg.keyboard.press('Escape')
        # event cover + gallery
        await go('a-event--e1'); await pg.locator('[data-testid=img-input]').first.set_input_files(IMG+'wide.png'); await pg.wait_for_timeout(500); await crop_and_save()
        for _ in range(2):
            await upload(IMG+'portrait.jpg', 'gallery-input'); await crop_and_save(drag=False)
        st=await state(); e1=[e for e in st['events'] if e['id']=='e1'][0]
        check(e1['cover'].startswith('media:') and len(e1.get('gallery',[]))==2, 'event cover replaced and two gallery images added')
        await pg.locator('.g-del').first.click(); await pg.get_by_role('button', name='إزالة', exact=True).last.click(); await pg.wait_for_timeout(300)
        st=await state(); e1=[e for e in st['events'] if e['id']=='e1'][0]; check(len(e1['gallery'])==1, 'gallery image removed')
        # content with image
        await go('a-content'); await pg.get_by_role('button', name='جديد').click(); await pg.wait_for_timeout(200)
        await pg.fill('#cf1','يوم رياضي للخدمة'); await pg.fill('#cf2','ملعب الكنيسة الجمعة الجاية.'); await pg.get_by_role('button', name='انشر').click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='تعديل صورة يوم رياضي للخدمة').click(); await pg.wait_for_timeout(300); await upload(IMG+'wide.png'); await crop_and_save(drag=False)
        st=await state(); c=[x for x in st['content'] if x['title']=='يوم رياضي للخدمة'][0]; check(c['image'].startswith('media:'), 'announcement image uploaded')
        await pg.keyboard.press('Escape')
        # ---------- general admin changes church logo
        await login('general'); await go('a-brand')
        check('بيديرها الأمين العام. تقدر تشوفها بس' not in await body() and not await pg.locator('#bn1').is_disabled(), 'general admin can manage church identity')
        await pg.locator('[data-testid=img-input]').first.set_input_files(IMG+'square.png'); await pg.wait_for_timeout(500); await crop_and_save(drag=False)
        st=await state(); check(st['org']['church']['logo'].startswith('media:'), 'general admin changed church logo')
        # ---------- reflections for member
        await login('marina'); await go('m-event--e1')
        hero = await pg.locator('.ev-hero > img').first.get_attribute('src'); check(hero and hero.startswith('data:image/jpeg'), 'event hero shows new cover')
        check(await pg.locator('.gallery .g-item img').count()==1, 'member sees event gallery')
        await go('m-events'); check(await pg.locator('img.ev-cover').count()>=3, 'event cards show cover images')
        await go('m-event--e3'); await pg.wait_for_timeout(300); nw = await pg.locator('.ev-hero > img').first.evaluate('i=>i.naturalWidth'); check(nw>0, f'generated default cover renders ({nw}px)')
        await go('x-notices'); tx=await body(); check('يوم رياضي للخدمة' in tx and await pg.locator('img.notice-img').count()>=1, 'notifications show images')
        await go('m-home'); check('يوم رياضي للخدمة' in await body(), 'new announcement on member home')
        await edit("s.prefs.loggedIn=false"); src = await pg.locator('img.org-mini').first.get_attribute('src')
        check(src and (src.startswith('data:image/png') or src.startswith('data:image/jpeg')), 'login shows updated church logo')
        await pg.screenshot(path=OUT+'login-after.png')
        # fallback initials elsewhere
        await login('mariam'); await go('s-members'); spans = await pg.locator('.list .av:not(img)').count(); imgs = await pg.locator('.list img.av-img').count()
        check(spans>0 and imgs>0, f'class list mixes photos and initials fallbacks ({imgs} photos, {spans} initials)')
        await go('s-org'); await pg.screenshot(path=OUT+'org.png', full_page=True)
        await login('admin'); await go('a-home'); await pg.screenshot(path=OUT+'admin-home.png')
        await go('a-brand'); await pg.screenshot(path=OUT+'brand.png', full_page=True)
        print('ERRORS', errs); print(f'{len(ok)} passed, {len(bad)} failed', bad)
        await b.close()
asyncio.run(main())

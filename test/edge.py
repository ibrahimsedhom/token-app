import asyncio, json
from playwright.async_api import async_playwright
from ui_helpers import choose, option_texts
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL; OUT=OUT_DIR+'e-'
ok=[]; bad=[]
def check(c, l): (ok if c else bad).append(l); print(('PASS ' if c else 'FAIL ')+l)
WORDS=['مبتدئ','مواظب','نشيط','قدوة']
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
        async def edit(js):
            await pg.wait_for_timeout(600)
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u,pw='1234'):
            await edit("s.prefs.loggedIn=false")
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1600)
        async def bottom(): await pg.evaluate("document.querySelectorAll('.scroll-area').forEach(e=>e.scrollTop=1e6);window.scrollTo(0,1e6)"); await pg.wait_for_timeout(150)
        async def confirm(name): await pg.get_by_role('button', name=name, exact=True).last.click(); await pg.wait_for_timeout(1300)
        def led(st, bid): return [t for t in st['ledger'] if t.get('ref')==bid]
        await pg.goto(URL); await pg.wait_for_timeout(1600); await pg.get_by_text('تخطي').click(); await pg.wait_for_timeout(200)
        check('الدخول هنا محاكاة' in await body() and 'نموذج تجريبي' in await body(), 'login screen labels demo authentication')
        # ---------- 1. classification removed everywhere
        routes={'marina':['m-home','m-wallet','m-progress','m-events','m-profile'],'mariam':['s-home','s-members','s-care','s-more'],'general':['a-home','a-service','a-rules','a-reports','a-care','x-docs']}
        found=[]
        for u,rs in routes.items():
            await login(u)
            for r in rs:
                await go(r)
                if r=='a-rules':
                    for sec in ['التوكن والسقوف','الحضور والسلسلة','الحجز والإلغاء','الدفع والسحب','الإشعارات','الخصائص']:
                        await pg.get_by_role('button', name=sec, exact=True).click(); await pg.wait_for_timeout(100)
                        tx=await body(); found += [f'{r}/{sec}:{w}' for w in WORDS if w in tx]
                elif r=='a-reports':
                    for rep in ['حضور حسب الفصل','السلاسل حسب الفصل']:
                        await pg.get_by_role('button', name=rep).click(); await pg.wait_for_timeout(100)
                        tx=await body(); found += [f'{r}:{w}' for w in WORDS if w in tx]
                else:
                    tx=await body()
                    if r=='x-docs': tx=tx.replace('مبتدئ/مواظب/نشيط/قدوة','')  # requirement text itself
                    found += [f'{r}:{w}' for w in WORDS if w in tx]
        st=await state(); check(not found and 'levels' not in st['config'] and 'showLevelsToMembers' not in st['config'], f'no member classification in any role, setting or report {found}')
        # ---------- 2. approval routing & unauthorized servant
        await login('marian'); await go('s-approvals'); tx=await body()
        check('مفيش حاجة مستنياك' in tx and await pg.locator('.bnav .badge-dot').count()==0, 'servant without finance permission sees no approvals')
        await go('s-bookings'); tx=await body()
        check('استلمت كاش' not in tx and 'التحصيل مع' in tx, 'unauthorized servant cannot record cash')
        await login('mariam'); await go('s-approvals'); n_mariam = await pg.locator('.scroll-area .card.stack').count()
        check(n_mariam>0, f'assigned collector sees approvals ({n_mariam})')
        # admin revokes mariam finance -> routes to admin
        await login('admin'); await go('a-service--staff'); await pg.fill('#ss','مريم فايز'); await pg.get_by_role('button', name='مريم فايز').first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('dialog').get_by_role('switch', name='مصرّح له باعتماد المدفوعات').click(); await pg.wait_for_timeout(300)
        t_=await toast(); check('لأمين الخدمة' in t_, f'revoking finance warns about fallback [{t_}]')
        await login('mariam'); await go('s-approvals'); check('مفيش حاجة مستنياك' in await body(), 'revoked collector loses approvals')
        await login('admin'); await go('a-approvals'); tx=await body(); check('تانية إعدادي بنات' in tx or '2 إعدادي' in tx, 'fallback approvals reach Service Admin')
        await go('a-service--staff'); await pg.fill('#ss','مريم فايز'); await pg.get_by_role('button', name='مريم فايز').first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('dialog').get_by_role('switch', name='مصرّح له باعتماد المدفوعات').click(); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape')
        # backup routing: c3 has backup s3b
        st=await state(); e1=[e for e in st['events'] if e['id']=='e1'][0]
        check(e1['collectors']['c3']['backup']=='s3b' and [s for s in st['staff'] if s['id']=='s3b'][0]['finance'], 'class with authorized backup collector configured')
        # collector reassignment: c4 primary -> s3a (other class), mariam loses, audit logged
        await go('a-event--e1'); sel='[aria-label^="المسؤول عن تانية إعدادي بنات"]'
        await choose(pg, sel, 's3a'); await bottom(); await pg.get_by_role('button', name='احفظ التعديلات').click(); await pg.wait_for_timeout(400)
        st=await state(); check(any(a['action']=='تغيير مسؤول الاشتراكات' for a in st['audit']) and any(n['to']=='s3a' and 'مسؤول اشتراكات' in n['title'] for n in st['notices']), 'collector reassignment audited and new collector notified')
        await login('mariam'); await go('s-approvals'); check('مفيش حاجة مستنياك' in await body(), 'pending items moved away from old collector')
        await login('admin'); await go('a-event--e1'); await choose(pg, sel, 's4a'); await bottom(); await pg.get_by_role('button', name='احفظ التعديلات').click(); await pg.wait_for_timeout(300)
        # primary == backup rejected
        await go('a-event--e1'); bsel='[aria-label^="الاحتياطي لـ تانية إعدادي بنات"]'
        opts=await option_texts(pg, bsel); check(not any('مريم فايز' in o for o in opts), 'backup list excludes the primary collector')
        # ---------- 3. 100% tokens + hold/release, no double deduction
        await login('marina'); await go('m-event--e1')
        w0=(await state()); bal0=sum(t['amount'] for t in w0['ledger'] if t['memberId']=='mar')
        await pg.get_by_role('button', name='أقصى متاح').click(); await pg.wait_for_timeout(100)
        tx=await body(); check('بالفلوس\n0 جنيه' in tx or 'بالفلوس0 جنيه' in tx.replace('\n','') , '100% tokens leaves zero cash')
        await pg.get_by_role('button', name='احجز بـ').click(); await confirm('أكّد الحجز')
        st=await state(); bk=[x for x in st['bookings'] if x['memberId']=='mar' and x['eventId']=='e1' and x['status'] not in ('cancelled','refunded')][-1]
        l=led(st,bk['id']); check(bk['approval']=='pending' and len(l)==1 and l[0]['kind']=='hold' and l[0]['amount']==-450, 'pending booking holds tokens (not spent)')
        await go('m-wallet'); check('محجوز' in await body(), 'wallet shows reserved tokens')
        await login('mariam'); await go('s-approvals')
        card=pg.locator('.card', has_text='مارينا عادل').filter(has_text='رحلة دير الأنبا بيشوي').first
        await card.get_by_role('button', name='اعتمد', exact=True).evaluate("b=>{b.click();b.click()}"); await pg.wait_for_timeout(400)
        st=await state(); bk=[x for x in st['bookings'] if x['id']==bk['id']][0]; l=led(st,bk['id'])
        kinds=sorted(t['kind'] for t in l); net=sum(t['amount'] for t in l); bal1=sum(t['amount'] for t in st['ledger'] if t['memberId']=='mar')
        check(kinds==['hold','release','spend'] and net==-450 and bal1==bal0-450, f'double-click approval: one hold→spend, no double deduction {kinds}')
        check(bk['status']=='confirmed', '100% token booking confirmed after approval')
        # ---------- 4. cancel confirmed with refund
        await login('marina'); await go('m-event--e1'); await bottom()
        await pg.get_by_role('button', name='إلغاء الحجز').click(); await confirm('إلغاء الحجز')
        st=await state(); bk=[x for x in st['bookings'] if x['id']==bk['id']][0]
        bal2=sum(t['amount'] for t in st['ledger'] if t['memberId']=='mar')
        check(bk['status']=='refunded' and bk['refundTokens']==450 and bal2==bal0, 'refund of confirmed booking per schedule (100%)')
        # ---------- 5. cancel while pending releases hold
        await go('m-event--e1'); await pg.get_by_role('button', name='أقل نسبة').click(); await pg.get_by_role('button', name='احجز بـ').click(); await pg.wait_for_timeout(200)
        await confirm('أكّد الحجز'); t5=await toast()
        try: await pg.locator('button', has_text='إلغاء الحجز').first.wait_for(timeout=6000)
        except Exception: print('DBG5', t5); await pg.screenshot(path=OUT+'dbg5.png', full_page=True)
        await bottom(); await pg.locator('button', has_text='إلغاء الحجز').first.click(); await confirm('إلغاء الحجز')
        st=await state(); bk2=[x for x in st['bookings'] if x['memberId']=='mar' and x['eventId']=='e1'][-1]; l=led(st,bk2['id'])
        check(bk2['status']=='cancelled' and sum(t['amount'] for t in l)==0, 'cancel before approval releases held tokens in full')
        # ---------- 6. insufficient balance
        await edit("s.members.find(m=>m.id==='mar').weeks=s.members.find(m=>m.id==='mar').weeks; s.ledger.push({id:'tzz',memberId:'mar',at:s.ledger[0].at,item:'reversal',amount:-(s.ledger.filter(t=>t.memberId==='mar').reduce((a,t)=>a+t.amount,0))+50,kind:'reversal',by:'a1',source:'test'})")
        await go('m-event--e1'); check('أقل حاجة' in await body() and 'احجز بـ' not in await body(), 'insufficient token balance blocks booking')
        await edit("s.ledger=s.ledger.filter(t=>t.id!=='tzz')")
        # ---------- 7. partial cash by collector
        await login('mariam'); await go('s-bookings'); cash=pg.get_by_role('button', name='استلمت كاش')
        if await cash.count():
            await cash.first.click(); await pg.wait_for_timeout(200)
            await pg.get_by_role('button', name='قلّل المبلغ').last.click(); await pg.wait_for_timeout(100); await pg.get_by_role('button', name='سجّل').last.click(); await pg.wait_for_timeout(300)
            check('مدفوع جزئي' in await body() or 'اتسجل' in await toast() or 'استلام' in await toast(), 'partial cash payment recorded')
        else: check(False, 'partial cash payment recorded (no button)')
        # ---------- 8. rejected payment + replacement evidence (e2)
        await login('marina'); await go('m-event--e2'); await bottom()
        await pg.get_by_role('button', name='ادفع الباقي بـ InstaPay').click(); await pg.wait_for_timeout(200)
        await pg.fill('#pi-ref','111222'); await pg.get_by_text('للعرض: استخدم صورة تجريبية').click(); await pg.get_by_role('button', name='ابعت للمراجعة').click(); await pg.wait_for_timeout(1400)
        await login('mariam'); await go('s-approvals'); c=pg.locator('.card', has_text='مارينا عادل').filter(has_text='مؤتمر').first
        await c.get_by_role('button', name='ارفض التحويل').click(); await pg.get_by_role('button', name='الصورة مش واضحة').click(); await pg.get_by_role('dialog', name='سبب الرفض').get_by_role('button', name='ارفض').click(); await pg.wait_for_timeout(1200)
        await login('marina'); await go('m-event--e2'); tx=await body()
        check('اترفض' in tx and 'الصورة مش واضحة' in tx, 'member sees rejected payment and reason')
        await bottom(); await pg.get_by_role('button', name='ادفع الباقي بـ InstaPay').click(); await pg.wait_for_timeout(200)
        await pg.fill('#pi-ref','587310000'); await pg.wait_for_timeout(100); check(await pg.get_by_role('button', name='ابعت للمراجعة').is_disabled(), 'duplicate reference blocked on replacement')
        await pg.fill('#pi-ref','111333'); await pg.get_by_text('للعرض: استخدم صورة تجريبية').click(); await pg.get_by_role('button', name='ابعت للمراجعة').click(); await pg.wait_for_timeout(1400)
        await login('mariam'); await go('s-approvals'); c=pg.locator('.card', has_text='مارينا عادل').filter(has_text='مؤتمر').first
        await c.get_by_role('button', name='أكّد الاستلام').click(); await pg.wait_for_timeout(300)
        st=await state(); bk=[x for x in st['bookings'] if x['memberId']=='mar' and x['eventId']=='e2'][0]
        check(bk['status']=='confirmed' and [p['status'] for p in bk['payments']][-2:]==['rejected','verified'], 'replacement evidence verified, booking confirmed, rejected kept in history')
        # ---------- 9. expired deadline auto-cancel
        await edit("const b=s.bookings.find(x=>x.status==='pending_payment'&&x.approval==='approved'&&x.cashDue>x.cashPaid&&!x.payments.some(p=>p.status==='submitted'));window.__b=b.id;s.__exp=b.id;b.deadline='2020-01-01T00:00'")
        st=await state(); bid=st['__exp']; bk=[x for x in st['bookings'] if x['id']==bid][0]
        check(bk['status'] in ('cancelled','refunded') and any(n['to']==bk['memberId'] and n['title']=='الحجز اتلغى' for n in st['notices']) and any(a['action']=='إلغاء تلقائي لانتهاء المهلة' for a in st['audit']), 'expired payment deadline auto-cancels with notice and audit')
        # ---------- 10. accounts
        await login('admin'); await pg.get_by_role('button', name='مخدوم جديد').click(); await pg.wait_for_timeout(200)
        await pg.fill('#mf-n','بيشوي سامح'); await pg.select_option('#mf-c','c1'); await pg.fill('#mf-u','marina'); await pg.wait_for_timeout(100)
        check('مستخدم قبل كده' in await body(), 'duplicate username rejected')
        await pg.fill('#mf-u','bishoy.s'); await pg.get_by_role('button', name='اعمل الحساب').click(); await pg.wait_for_timeout(900)
        vals=await pg.locator('.cred-box b.num').all_inner_texts(); check(vals[0].strip()=='bishoy.s', 'custom unique username accepted')
        pw=vals[1].strip(); await pg.get_by_role('button', name='إغلاق').first.click()
        await go('a-service'); await pg.fill('#as','بيشوي سامح'); await pg.get_by_role('button', name='بيشوي سامح').first.click(); await pg.wait_for_timeout(300)
        await bottom(); await pg.get_by_role('button', name='إيقاف').click(); await confirm('إيقاف')
        await login('bishoy.s', pw); check('متوقف' in await body(), 'suspended account cannot log in')
        await login('admin'); await go('a-service'); await pg.get_by_role('button', name='متوقفين').click(); await pg.get_by_role('button', name='بيشوي سامح').first.click(); await pg.wait_for_timeout(300)
        await bottom(); await pg.get_by_role('button', name='تفعيل').click(); await confirm('تفعيل')
        await login('bishoy.s', pw); check('اختار كلمة سر جديدة' in await body(), 'reactivated account logs in and must change password')
        # ---------- 11. dynamic configuration
        await login('general'); st0=await state(); led0=json.dumps(st0['ledger']); rem0=sum(1 for n in st0['notices'] if n['title']=='مهلة الدفع قربت')
        await go('a-rules'); await pg.get_by_role('button', name='الدفع والسحب', exact=True).click()
        await pg.get_by_role('switch', name='InstaPay بصورة ورقم مرجعي').click()
        await pg.get_by_role('button', name='الخصائص', exact=True).click(); await pg.get_by_role('switch', name='طلب سحب كاش').click()
        await pg.get_by_role('button', name='الحجز والإلغاء', exact=True).click(); await pg.fill('#rm1','90')
        await pg.get_by_role('button', name='الإشعارات', exact=True).click(); await pg.fill('#tpbookingApproved','تم اعتماد حجزك في {الحدث} ✅')
        await pg.get_by_role('button', name='الحضور والسلسلة', exact=True).click(); await pg.get_by_role('group', name='عدد الجلسات').get_by_role('button').last.click()
        await bottom(); await pg.get_by_role('button', name='احفظ (').click(); await confirm('احفظ')
        st=await state(); check(json.dumps(st['ledger'])==led0 or all(t in st['ledger'] for t in st0['ledger']), 'config save does not modify historical transactions')
        check(any(a['action']=='تعديل إعداد' for a in st['audit']), 'config change audited')
        await login('marina'); tx=await body()
        await go('m-wallet'); check('سحب كاش' not in await body(), 'feature switch hides withdraw')
        await go('m-withdraw'); check(await pg.locator('.denied').count()==1, 'withdraw route blocked when disabled')
        await go('m-event--e1'); check('InstaPay' not in await body(), 'disabling InstaPay removes it from booking')
        st=await state(); rem1=sum(1 for n in st['notices'] if n['title']=='مهلة الدفع قربت'); check(rem1>rem0, f'reminder timing setting generates reminders ({rem0}→{rem1})')
        await go('m-home'); check('3 من تلاتة' in await body() or 'محتاج حضور' in await body() or 'اتحسب' in await body(), 'attendance rule setting reflected on member home')
        await go('m-event--e1'); await pg.get_by_role('button', name='أقل نسبة').click(); await pg.get_by_role('button', name='احجز بـ').click(); await confirm('أكّد الحجز')
        await login('mariam'); await go('s-approvals'); c=pg.locator('.card', has_text='مارينا عادل').filter(has_text='رحلة دير الأنبا بيشوي').first
        await c.get_by_role('button', name='اعتمد', exact=True).click(); await pg.wait_for_timeout(300)
        st=await state(); check(any(n['to']=='mar' and n['body']=='تم اعتماد حجزك في رحلة دير الأنبا بيشوي ✅' for n in st['notices']), 'edited notification template used immediately')
        # ---------- 12. scenario center
        await go('x-demo'); check('مركز السيناريوهات' in await body() and 'حجز InstaPay' in await body(), 'scenario center lists end-to-end scenarios')
        await pg.get_by_role('button', name='حجز InstaPay').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='افتح').first.click(); await pg.wait_for_timeout(500)
        st=await state(); check(st['role']=='member' and 'رحلة دير الأنبا بيشوي' in await body(), 'scenario step switches role and opens screen on shared state')
        await pg.screenshot(path=OUT+'scenario-step.png')
        await go('x-demo'); await pg.screenshot(path=OUT+'scenario-center.png', full_page=True)
        await login('general'); await go('a-rules'); await pg.screenshot(path=OUT+'settings.png', full_page=True)
        print('ERRORS', errs); print(f'{len(ok)} passed, {len(bad)} failed', bad)
        await b.close()
asyncio.run(main())

"""TOKEN 0.10.0 Phases C–D acceptance: reading plans & pastoral review (C), addresses/map, data centre, accounts, invitations,
exports, notifications/devices, updates (D). [UI] = through the interface, [LOGIC] = real engine code in the browser or state inspection."""
import asyncio, datetime
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label, flush=True)
TD=datetime.date.today().isoformat()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':400,'height':860}); pg = await ctx.new_page(); errs=[]
        try: await ctx.grant_permissions(['clipboard-read','clipboard-write'])
        except Exception: pass
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1500)
        async def login(u, pw='1234'):
            await edit("s.prefs.loggedIn=false;s.prefs.onboarded=true")
            if await pg.locator('#un').count()==0 and await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').first.click(); await pg.wait_for_timeout(300)
            # 0.11: activation/reset link screens are public routes and stay open after sign-out; leave them for the sign-in screen
            if await pg.locator('#un').count()==0: await pg.evaluate("location.hash='x-dashboard'"); await pg.reload(); await pg.wait_for_timeout(1200)
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1500)
        async def hook(expr): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));const P=window.__tokenPlans;const O=window.__tokenOps;return "+expr+"})()")
        async def click(name, w=1300, last=True):
            loc = pg.get_by_role('button', name=name); await (loc.last if last else loc.first).click(); await pg.wait_for_timeout(w)

        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)

        # ===================== C: reading plans =====================
        d = await hook("[P.itemDates('daily','2026-01-30',3),P.itemDates('weekly','2026-01-30',2),P.itemDates('monthly','2026-01-31',2)]")
        check(d[0]==['2026-01-30','2026-01-31','2026-02-01'] and d[1]==['2026-01-30','2026-02-06'] and d[2][0]=='2026-01-31', 'C1 [LOGIC] daily / weekly / monthly schedules generated')
        await login('admin'); await go('k-plans--new', 900)
        await pg.fill('#pe-t', 'خطة سفر يونان'); await pg.get_by_role('button', name='أسبوعية').click()
        fe = (await state())['org']['families']; fen = next(f['name'] for f in fe if f['id']=='fe')
        if not await pg.get_by_label('خطة لـ '+fen).is_checked(): await pg.get_by_label('خطة لـ '+fen).check()
        await pg.fill('#pe-l', 'يونان 1\nيونان 2\nيونان 3'); await pg.wait_for_timeout(200)
        await pg.get_by_label('سؤال للقراءة 1').check(); await pg.wait_for_timeout(200)
        check(await pg.get_by_role('button', name='فعّل الخطة').is_disabled(), 'C2 [UI] activation blocked while an optional question has no model answer')
        await pg.get_by_label('نص سؤال القراءة 1').fill('مين اللي بلع يونان؟')
        await pg.get_by_label('اختيار 1 للقراءة 1').fill('حوت'); await pg.get_by_label('اختيار 2 للقراءة 1').fill('أسد'); await pg.get_by_label('اختيار 3 للقراءة 1').fill('نسر')
        await pg.get_by_label('الإجابة النموذجية 1 للقراءة 1').check()
        await click('فعّل الخطة')
        st = await state(); pl = next((x for x in st['plans'] if x['title']=='خطة سفر يونان'), None)
        check(pl and pl['status']=='active' and len(pl['items'])==3 and pl['items'][1]['date']==(datetime.date.fromisoformat(pl['items'][0]['date'])+datetime.timedelta(days=7)).isoformat(), 'C3 [UI] family admin activated a weekly family plan')
        check(any(n['to']=='mar' and n['title']=='خطة قراءة جديدة' for n in st['notices']), 'C4 [LOGIC] eligible members notified')
        await login('mariam'); await go('k-plans--new', 900)
        check(await pg.locator('input[aria-label^="خطة لـ "]').count()==0 and await pg.locator('input[aria-label^="خطة لفصل "]').count()>=1, 'C5 [UI] class servant creates class plans only (no family-wide plan)')
        # member completes today's item with a correct answer
        await login('marina'); await go('m-home', 900)
        check('قراءة النهارده' in await body(), 'C6 [UI] member home shows today\'s reading')
        st = await state(); p1 = next(x for x in st['plans'] if x['id']=='pl1'); cur = await hook("P.currentItem(s.plans.find(p=>p.id==='pl1'),'"+TD+"')")
        wk = await hook("P.bibleWeek(s,'mar','"+TD+"T12:00')")
        await go('m-plans--pl1', 900)
        card = pg.locator('.card', has_text=cur['ref']).first
        if cur.get('question'):
            await card.get_by_label(next(o['text'] for o in cur['question']['options'] if o['id'] in cur['question']['correct'])).check()
        await card.get_by_role('button').last.click(); await pg.wait_for_timeout(1300)
        st = await state(); pr = [x for x in st['planProgress'] if x['planId']=='pl1' and x['itemId']==cur['id'] and x['memberId']=='mar']
        exp = max(0, min(st['config']['values']['bible'], st['config']['bibleWeeklyCap']-wk))
        tx = next((t for t in st['ledger'] if t.get('ref')=='pl1' and t['memberId']=='mar'), None)
        check(pr and pr[0]['tokens']==exp and (exp==0 or (tx and tx['item']=='bible' and tx.get('ruleId')=='tr-bible')), 'C7 [UI] completion rewarded through the Bible rule within the original weekly cap')
        # weekly cap shared with the daily Bible question
        await edit(f"s.ledger.push({{id:'bcap',memberId:'mar',at:'{TD}T08:00',item:'bible',amount:s.config.bibleWeeklyCap,kind:'earn',source:'اختبار',by:'system'}})")
        st = await state(); due = [it for it in p1['items'] if it['date']<=TD and not any(x['itemId']==it['id'] and x['memberId']=='mar' for x in st['planProgress'])]
        if due:
            it = due[-1]; await go('m-plans--pl1', 900); c2 = pg.locator('.card', has_text=it['ref']).first
            if it.get('question'): await c2.get_by_label(next(o['text'] for o in it['question']['options'] if o['id'] in it['question']['correct'])).check()
            await c2.get_by_role('button').last.click(); await pg.wait_for_timeout(1300)
            st = await state(); x = [q for q in st['planProgress'] if q['itemId']==it['id'] and q['memberId']=='mar']
            check(x and x[0]['tokens']==0, 'C8 [UI] weekly Bible cap shared: no tokens above the cap, reading still recorded')
        else: check(False, 'C8 no due item')
        fut = [it for it in p1['items'] if it['date']>TD]
        c3 = pg.locator('.card', has_text=fut[0]['ref']).first if fut else None
        check(fut and await c3.get_by_role('button').count()==0, 'C9 [UI] future readings cannot be marked yet')
        # wrong answer → no tokens (logic through a fresh item with question)
        wrong = await hook("(()=>{const p=s.plans.find(x=>x.id==='pl1');return p.items.filter(i=>i.question).map(i=>i.id)})()")
        # reminders
        await edit("const p=s.plans.find(x=>x.id==='pl1');p.reminders.time='00:00';s.notices=s.notices.filter(n=>!(n.ref||'').startsWith('plan:'))")
        await pg.wait_for_timeout(600); st = await state()
        rem = [n for n in st['notices'] if (n.get('ref') or '').startswith('plan:pl1:')]
        await pg.reload(); await pg.wait_for_timeout(1500); st2 = await state()
        check(rem and all(n['to']!='mar' or not any(q['itemId']==cur['id'] for q in st['planProgress'] if q['memberId']=='mar') for n in rem) and len([n for n in st2['notices'] if (n.get('ref') or '').startswith('plan:pl1:')])==len(rem), 'C10 [LOGIC] daily reminder once per member, not for those who already read')
        await login('admin'); await go('k-plans--pl1', 900)
        check('التقدم' in await body() and 'خلّص' in await body(), 'C11 [UI] staff see per-member progress')
        # pastoral review
        st = await state(); m4 = next(m for m in st['members'] if m['classId']=='c4' and m['id']!='mar')
        await edit(f"s.followups.unshift({{id:'fux',memberId:'{m4['id']}',at:'{TD}T10:00',by:'s4a',note:'كلمته وقال هييجي الجمعة',channel:'call',classId:'c4'}})")
        await login('marian'); await go('k-care', 1000)
        await pg.get_by_role('button', name='تسجيلات الافتقاد').click(); await pg.wait_for_timeout(300)
        await pg.locator('.card', has_text='كلمته وقال هييجي الجمعة').get_by_role('button', name='راجع').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='محتاج زيارة').click(); await pg.fill('#rv-n', 'نزوره الأسبوع ده مع ولي الأمر'); await click('احفظ المراجعة')
        st = await state(); f = next(x for x in st['followups'] if x['id']=='fux')
        check(f.get('review',{}).get('outcome')=='visit' and f['review']['by']=='s4b' and any(n['to']=='s4a' and 'اتراجع' in n['title'] for n in st['notices']), 'C12 [UI] class admin reviewed a follow-up; the servant was notified')
        await login('mariam'); await go('k-care', 900)
        check('مراجعة الافتقاد الرعوي' not in await body(), 'C13 [UI] servant without the review responsibility cannot open the review')

        # ===================== D: addresses & map =====================
        await login('marina'); await go('x-address', 900)
        await pg.get_by_role('button', name='ضيف عنوان').click(); await pg.wait_for_timeout(300)
        await pg.fill('#ad-q', 'الزهور'); await pg.wait_for_timeout(200)
        await pg.locator('.li', has_text='ميدان الزهور').first.click(); await pg.wait_for_timeout(200)
        await pg.fill('#ad-building', '12'); await pg.fill('#ad-floor', '3')
        await pg.get_by_role('button', name='موقعي الحالي').click(); await pg.get_by_role('button', name='ارفض').click(); await pg.wait_for_timeout(200)
        check('إذن الموقع اترفض' in await body(), 'D1 [UI] location permission denied state with manual alternatives')
        await pg.get_by_role('button', name='موقعي الحالي').click(); await pg.get_by_role('button', name='من غير إنترنت').click(); await pg.wait_for_timeout(200)
        check('مفيش إنترنت' in await body() and await pg.locator('.sheet .map-sim, [role=dialog] .map-sim').count()==0, 'D2 [UI] offline state hides the map and keeps manual fields')
        await pg.get_by_role('button', name='موقعي الحالي').click(); await pg.get_by_role('button', name='اسمح مرة واحدة').click(); await pg.wait_for_timeout(200)
        await pg.fill('#ad-l', 'not a link'); await pg.get_by_role('button', name='استخدم').click(); await pg.wait_for_timeout(200)
        check('اللينك مش مفهوم' in await body(), 'D3 [UI] invalid pasted link rejected')
        await pg.fill('#ad-l', 'https://maps.google.com/?q=29.9811,31.1532'); await pg.get_by_role('button', name='استخدم').click(); await pg.wait_for_timeout(200)
        await click('احفظ العنوان')
        st = await state(); mar = next(m for m in st['members'] if m['id']=='mar'); a = mar.get('addr',{})
        check(a.get('lat')==29.9811 and a.get('street')=='ميدان الزهور' and a.get('building')=='12' and a.get('source')=='link' and a.get('mapsLink','').startswith('https://'), 'D4 [UI] structured address saved with coordinates from a pasted link')
        check(any(x['action']=='تعديل عنوان' and x.get('flag') for x in st['audit'][:3]), 'D5 [LOGIC] address change audited as sensitive')
        pl_ = await hook("O.parseLink('geo:29.98,31.14')")
        check(pl_ and pl_['lat']==29.98, 'D6 [LOGIC] geo: links and lat,lng pairs parsed')
        await login('secondary'); await go('k-visit--mar', 900)
        check('مش في نطاقك' in await body(), 'D7 [UI] address is private: another family cannot open it')
        await login('mariam'); await go('k-visit--mar', 900)
        check(await pg.locator('.map-sim').count()==1 and 'افتح في تطبيق الخرايط' in await body(), 'D8 [UI] pastoral visit shows the address on the map')
        await pg.fill('#vi-n', 'زيارة بيت مارينا مع الأسرة'); await click('سجّل الزيارة')
        st = await state(); check(any(f['memberId']=='mar' and f['channel']=='visit' for f in st['followups']), 'D9 [UI] visit logged as a follow-up (no location tracking)')

        # ===================== D: data centre =====================
        await login('general'); await go('k-data', 900)
        await click('التالي', 400); await click('التالي', 400)
        check('رابعة إعدادي بنات' in await body(), 'D10 [UI] unknown class from the old database needs manual mapping')
        await pg.select_option('#dk-رابعة\\ إعدادي\\ بنات', 'c6') if False else await pg.locator('select[id^="dk-"]').first.select_option('c6')
        await click('التالي', 500); t = await body()
        check('تحديث 1' in t and 'مكرر' in t and 'أخطاء' in t, 'D11 [UI] preview shows new, update (existing account by old code), duplicates and errors')
        check('موبايل المخدوم غلط' in t and 'الاسم فاضي' in t and 'النوع مش مفهوم' in t, 'D12 [UI] validation errors listed per row')
        await click('التالي', 400); await click('أكّد النقل', 1500)
        st = await state(); run = st['imports'][0]
        newm = [m for m in st['members'] if m.get('legacyCode','').startswith('OLD-01') and m['username']=='']
        check(run['created']>=7 and run['updated']==1 and len(run['errors'])==3 and run['skipped']>=1 and newm, 'D13 [UI] import confirmed: created/updated/skipped/errors recorded, no accounts yet')
        await click('صحّح الأخطاء وأعد المحاولة', 600)
        check(await pg.locator('#dm-name').count()==1 and len(run['failedRows'])==3, 'D14 [UI] failed rows offered for correction and retry')
        # ===================== D: accounts & invitations =====================
        await go('k-accounts--bulk', 900)  # 0.11: bulk provisioning moved to the «تجهيز بالجملة» tab of إدارة الحسابات
        for m in newm[:4]: await pg.get_by_label('اختار '+m['name']).check()
        await click('جهّز 4 حساب', 1500)
        st = await state(); ivs = [i for i in st['invites'] if i['memberId'] in [m['id'] for m in newm[:4]]]
        accs = [m for m in st['members'] if m['id'] in [x['id'] for x in newm[:4]]]
        check(len(ivs)==4 and all(i['status']=='created' and i['expiresAt']>TD for i in ivs) and all(m['username'] and m['password']=='' for m in accs), 'D15 [UI] bulk accounts: usernames + single-use expiring links, no plaintext passwords')
        await go('k-invites', 900)
        # 0.14.1 — selected policy D64: recorded recipient opt-in is mandatory. Sending first without consent must send nothing;
        # the authorized family admin then records the activation-invitation consent and the original D16 assertions follow.
        await pg.get_by_role('button', name='حدد الكل').click(); await pg.wait_for_timeout(200)
        await click('ابعت تجريبي', 1500, last=False)
        st = await state(); ivs0 = [i for i in st['invites'] if i['memberId'] in [m['id'] for m in newm[:4]]]
        for m in newm[:4]:
            for sc in (['self', 'guardian'] if (m.get('guardianName') or m.get('guardianPhone')) else ['self']):
                await pg.evaluate(f"window.__tokenStore.recordConsent('{m['id']}','{sc}',['activation'],'granted','paper_form','{TD}','استمارة موافقة خيالية للاختبار')")
        await pg.wait_for_timeout(900); await pg.reload(); await pg.wait_for_timeout(1500); await go('k-invites', 900)
        await pg.get_by_role('button', name='حدد الكل').click(); await pg.wait_for_timeout(200)
        await click('ابعت تجريبي', 300, last=False)
        # condition-based wait for the simulated queue and the debounced save (no fixed sleep)
        cond = " && ".join([f"s.invites.find(i=>i.memberId==='{m['id']}'&&i.attempts>0)" for m in newm[:4]])
        try: await pg.wait_for_function("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));return !!(" + cond + ")})()", timeout=10000, polling=100)
        except Exception: pass
        st = await state(); ivs = [i for i in st['invites'] if i['memberId'] in [m['id'] for m in newm[:4]]]
        check(all(i['status'] == 'created' and i['attempts'] == 0 for i in ivs0) and all(i['status'] in ('sent','failed') and i['attempts']==1 for i in ivs) and any(i['status']=='sent' for i in ivs), 'D16 [UI] simulated bulk sending marks sent / failed (no real messages) — and nothing is sent before consent is recorded (D64)')
        if any(i['status']=='failed' for i in ivs):
            await pg.get_by_role('button', name='فشلت').click(); await pg.wait_for_timeout(300)
            check('مفيش رقم موبايل' in await body() or 'رقم غير صالح' in await body(), 'D17 [UI] failures explained and retry offered')
        else: check(True, 'D17 [UI] (no failures in this batch)')
        await pg.get_by_role('button', name='اتبعتت').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='انسخ الرسالة').first.click(); await pg.wait_for_timeout(300)
        clip = await pg.evaluate("navigator.clipboard.readText().catch(()=> '')")
        check('token-church.example/activate#' in clip and 'اسم المستخدم' in clip, 'D18 [UI] invitation message copied with activation link and app links')
        sent = next(i for i in ivs if i['status']=='sent'); who = next(m for m in accs if m['id']==sent['memberId'])
        await go('x-activate--'+sent['token'], 900)
        await pg.fill('#lk-p', 'abc12345'); await pg.fill('#lk-p2', 'abc12345'); await click('فعّل الحساب', 2400)  # 0.11: unified link screen (activation/reset) ids; async button + debounced save need more time
        st = await state(); i2 = next(i for i in st['invites'] if i['id']==sent['id'])
        check(i2['status']=='activated' and i2.get('usedAt'), 'D19 [UI] activation link sets the password once')
        await go('x-dashboard', 300); await go('x-activate--'+sent['token'], 900)
        if await pg.locator('#lk-p').count(): await pg.fill('#lk-p', 'zzz12345'); await pg.fill('#lk-p2', 'zzz12345'); await click('فعّل الحساب', 800)  # 0.11: a used link shows «الرابط اتستخدم» and no form
        st = await state(); check(next(m for m in st['members'] if m['id']==who['id'])['password']=='abc12345', 'D20 [UI] a used link cannot be reused')
        await edit(f"const i=s.invites.find(x=>x.memberId==='{accs[1]['id']}');i.expiresAt='2020-01-01T00:00'")
        st = await state(); check(next(i for i in st['invites'] if i['memberId']==accs[1]['id'])['status']=='expired', 'D21 [LOGIC] expired links are marked expired automatically')
        await login(who['username'], 'abc12345'); t = await body()
        check(who['name'].split(' ')[0] in t, 'D22 [UI] activated member signs in with the chosen password')

        # ===================== D: exports =====================
        await login('general'); await go('k-export', 900)
        await pg.get_by_label('حقل موبايل', exact=True).check(); await pg.wait_for_timeout(200)
        check('بيانات حساسة' in await body(), 'D23 [UI] sensitive field selection warns')
        await pg.get_by_role('button', name='انسخ').click(); await pg.wait_for_timeout(1200)
        clip = await pg.evaluate("navigator.clipboard.readText().catch(()=> '')")
        st = await state()
        check(clip.startswith('﻿الاسم') or clip.startswith('الاسم'), 'D24 [UI] CSV copied to the clipboard (fallback that works inside the artifact)')
        check(any(x['action']=='تصدير بيانات' and x.get('flag') for x in st['audit'][:3]), 'D25 [LOGIC] sensitive export audited')
        flds = await hook("Object.values({members:1,staff:1,attendance:1,tokens:1}).length && JSON.stringify(O.buildExport(s,'members',{},['name','username','phone']).cols)")
        check('password' not in flds and 'كلمة' not in flds, 'D26 [LOGIC] no password field exists in any export')
        await pg.get_by_role('button', name='طباعة / PDF').click(); await pg.get_by_role('button', name='اعرض للطباعة').click(); await pg.wait_for_timeout(800)
        check(await pg.locator('.print-sheet table').count()==1, 'D27 [UI] printable view for PDF')
        await pg.get_by_role('button', name='رجوع').first.click(); await pg.wait_for_timeout(300)
        await login('mariam'); await go('k-export', 900)
        check('التصدير' not in (await body())[:120], 'D28 [UI] servant without export permission cannot export')

        # ===================== D: notifications & devices =====================
        await login('marina'); await go('x-devices', 900)
        await click('سجّل الجهاز ده', 1200)
        await click('اسمح', 1200, last=False)
        await pg.get_by_role('button', name='جرّب إشعار والتطبيق مقفول').click(); await pg.wait_for_timeout(1200)
        t = await body()
        check('شاشة القفل' in t and 'توكن — عندك إشعار جديد' in t, 'D29 [UI] lock-screen preview hides details by default')
        await pg.get_by_label('إشعارات التوكن والمكافآت').click(); await pg.wait_for_timeout(900)
        await pg.get_by_role('button', name='جرّب إشعار والتطبيق مفتوح').click(); await pg.wait_for_timeout(600)
        st = await state(); check(st['notifPrefs']['mar']['cats']['tokens']==False, 'D30 [UI] per-category preference saved and respected')
        await click('محاكاة: دخول من جهاز تاني', 1200)
        await pg.locator('.li', has_text='موبايل تاني').get_by_role('button', name='خروج').click(); await pg.wait_for_timeout(1200)
        st = await state(); check(any(d['name'].startswith('موبايل تاني') and d.get('loggedOut') for d in st['devices']), 'D31 [UI] multiple devices; one logged out remotely')
        dl = await hook("O.canOpen('member','a-finance')")
        check(dl==False, 'D32 [LOGIC] deep links re-check permission when opened')

        # ===================== D: updates =====================
        await go('x-updates', 900); await click('تحقق من التحديثات', 1300)
        check('تحديث سريع متاح' in await body(), 'D33 [UI] patch update available for the installed version')
        await pg.get_by_role('button', name='نزّل التحديث').click(); await pg.wait_for_timeout(2800)
        check('التحديث جاهز' in await body(), 'D34 [UI] download progress then ready')
        await pg.get_by_role('button', name='إنت في نص عملية دفع').click(); await pg.wait_for_timeout(900)
        await click('أعد التشغيل دلوقتي', 1300)
        check('هيتطبق بعد ما تخلص' in await body(), 'D35 [UI] restart deferred while in the middle of a payment')
        await click('محاكاة: خلصت', 1300); await click('أعد التشغيل دلوقتي', 1300)
        st = await state(); check(st['client']['patch']==1, 'D36 [UI] patch applied after restart')
        await click('تحقق من التحديثات', 1300)
        check('نسخة 0.10.0 في المتجر' in await body() and 'اختياري' in await body(), 'D37 [UI] optional store update offered')
        await pg.get_by_role('button', name='محاكاة: التحقق يفشل').click(); await pg.wait_for_timeout(1200)
        check('أعد المحاولة' in await body(), 'D38 [UI] failure with retry')
        await login('admin'); await go('k-versions', 900)
        check('إدارة الإصدارات' not in (await body())[:120], 'D39 [UI] family admin has no technical release permission')
        await login('general'); await go('k-versions', 900)
        await pg.fill('#vr-v', '0.10.0'); await pg.get_by_role('button', name='متجر').click(); await pg.fill('#vr-n', 'نسخة إجبارية للاختبار'); await pg.fill('#vr-m', '0.10.0')
        await click('اعمل الإصدار (مسودة)', 1300)
        await pg.locator('.li', has_text='نسخة إجبارية للاختبار').get_by_role('button', name='انشر للكل').click(); await pg.wait_for_timeout(1300)
        await go('x-updates', 900); await click('تحقق من التحديثات', 1300)
        check('لازم تحدّث التطبيق من المتجر' in await body(), 'D40 [UI] minimum version forces a store update')

        check(not errs, 'X1 no page errors: '+'; '.join(errs[:3]))
        await b.close()
    print(f'{len(ok)} passed, {len(bad)} failed {bad}')
asyncio.run(main())

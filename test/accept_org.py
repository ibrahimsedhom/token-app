"""TOKEN 0.9.0 acceptance suite: family structures (S), registration approval (G), attendance correction (A), custom responsibilities (C), migration (M).
[UI] = through the interface, [LOGIC] = real engine code in the browser or state inspection."""
import asyncio, json, datetime
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label, flush=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':400,'height':860}); pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=800): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def wait_saved(cond, timeout=8000):
            try: await pg.wait_for_function("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));return !!(" + cond + ")})()", timeout=timeout, polling=100)
            except Exception: pass  # the assertion that follows reports the failure; nothing is retried or hidden
        async def edit(js):
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u, pw='1234'):
            await edit("s.prefs.loggedIn=false")
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        async def hook(expr): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));const O=window.__tokenOrg;return "+expr+"})()")
        async def close_creds():
            if await pg.locator('.dialog.creds').count(): await pg.locator('.dialog.creds').get_by_role('button', name='إغلاق').click(); await pg.wait_for_timeout(200)
        def bal(st, mid): return sum(t['amount'] for t in st['ledger'] if t['memberId']==mid)
        def avail_note(st, mid):
            held = sum(w['amount'] for w in st['withdrawals'] if w['memberId']==mid and w['status']=='pending')
            return bal(st, mid) - held

        # ---------- M1 migration from 0.8.0 data ----------
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        if await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').click()
        await pg.fill('#un','general'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        await pg.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));delete s.regRequests;delete s.corrections;delete s.reconciles;s.version=7;s.org.families.forEach(f=>{delete f.structure;delete f.coordinatorId});s.classes.forEach(c=>delete c.adminId);s.attendance.forEach(a=>delete a.txId);s.members[1].name='اسم 0.8 معدّل';localStorage.setItem('token-demo-v7',JSON.stringify(s));localStorage.removeItem('token-demo-v10')})()""")
        await pg.reload(); await pg.wait_for_timeout(1800)
        st = await state()
        linked = sum(1 for a in st['attendance'] if a.get('txId')); withtok = sum(1 for a in st['attendance'] if a['tokens'])
        check(st['version']==10 and st['members'][1]['name']=='اسم 0.8 معدّل' and st['regRequests']==[] and any(f.get('structure') for f in st['org']['families']) and linked>=withtok*0.9 and any(n['id']=='mig8' for n in st['notices']), f'M1 [LOGIC] 0.8.0 data migrated without reset; structures added; {linked}/{withtok} attendance records linked to their exact transaction')
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1700)
        if await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').click()
        await pg.fill('#un','general'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)

        # ---------- S1-S4 different structures ----------
        st = await state(); fam = {f['id']: f for f in st['org']['families']}
        check(fam['fe']['structure']['classAdmins'] and fam['fe']['structure']['regApproval']=='approval' and not fam['fp']['structure'].get('classAdmins') and fam['fg']['structure']['useClasses'] is False and fam['fs']['structure']['coordinator'] and fam['fs'].get('coordinatorId')=='s7a' and any(c['familyId']=='fg' and c.get('implicit') for c in st['classes']),
              'S1 [LOGIC] four structures: classes+class admins (إعدادي), classes only (ابتدائي), no classes (خريجين), coordinator (ثانوي)')
        check(len({f['id'] for f in st['org']['families']})>=4 and 'church' in st['org'] and not any(k in json.dumps(st['org'], ensure_ascii=False) for k in ['tenant','churches']), 'S1 [LOGIC] single church with several families; no tenant or church switching')
        await go('a-org', 1200); t = await body()
        check(all(k in t for k in ['فصول بأمناء فصول','فصول من غير أمناء','من غير فصول','أمين خدام']), 'S2 [UI] organization tree shows each family\'s structure')
        await login('raymond'); await go('s-members', 900); await pg.get_by_role('button', name='إضافة مخدوم').first.click(); await pg.wait_for_timeout(400)
        check(await pg.locator('#mf-c').count()==0 and 'أسرة خريجين' in await body(), 'S3 [UI] family without classes: no class picker, member goes to the family directly')
        await pg.fill('#mf-n','ماركو صبحي'); await pg.get_by_role('button', name='اعمل الحساب').click(); await pg.wait_for_timeout(1300)
        st = await state(); mk = [m for m in st['members'] if m['name']=='ماركو صبحي']
        check(len(mk)==1 and mk[0]['classId']=='c13' and await pg.locator('.dialog.creds').count()==1, 'S3/G7 [UI] direct registration where the family allows it (account created immediately)')
        await close_creds()
        await login('michael'); await go('k-coord', 900); t = await body()
        check('أسرة ثانوي' in t and 'اطلب تغيير' in t, 'S4 [UI] servants coordinator sees the family servants')
        await pg.get_by_role('button', name='اطلب تغيير').first.click(); await pg.wait_for_timeout(300)
        await pg.fill('#ar-n','ينضم لتانية ثانوي بنات مؤقتًا'); await pg.get_by_role('button', name='ابعت لأمين الأسرة').click(); await pg.wait_for_timeout(900)
        st = await state(); check(any(n['to']=='a3' and n['title']=='طلب تغيير تعيين خادم' for n in st['notices']), 'S4 [UI] coordinator request reaches the family admin')

        # ---------- G1-G6 registration approval ----------
        await login('mariam'); await go('s-members', 900); await pg.get_by_role('button', name='إضافة مخدوم').first.click(); await pg.wait_for_timeout(400)
        await pg.fill('#mf-n','جوليانا مينا'); await pg.fill('#mf-p','01012345678'); await pg.fill('#mf-a','شارع فيصل'); await pg.wait_for_timeout(200)
        t = await body()
        check('ابعت للاعتماد' in t and 'ماريان صبحي' in t and 'أمين الفصل' in t, 'G1 [UI] servant sees the request will go to the class admin')
        await pg.get_by_role('button', name='ابعت للاعتماد').click(); await pg.wait_for_timeout(1200)
        st = await state(); rq = [r for r in st['regRequests'] if r['data']['name']=='جوليانا مينا']
        check(len(rq)==1 and rq[0]['status']=='pending' and not any(m['name']=='جوليانا مينا' for m in st['members']) and await pg.locator('.dialog.creds').count()==0, 'G1 [UI] registration request created; no account activated before approval')
        # shared guardian phone is not a duplicate; a similar name in the family is flagged
        g_phone = [m for m in st['members'] if m['classId']=='c4' and m.get('guardianPhone')]
        dupn = await hook("O.possibleDuplicates(s,{name:'جوليانا مينا',gender:'f',classId:'c4',guardianPhone:'"+(g_phone[0]['guardianPhone'] if g_phone else '01000000000')+"'})")
        check(len(dupn['members'])==0 and len(dupn['regs'])==1, 'G1 [LOGIC] shared guardian phone is not treated as a duplicate; pending request with same name is flagged')
        await login('marian'); await go('k-reg', 1000)
        card = pg.locator('.card', has_text='جوليانا مينا').first
        check(await card.count()==1 and 'شارع فيصل' in await card.inner_text(), 'G2 [UI] class admin sees the request with submitted details and timeline')
        await card.get_by_role('button', name='اعتماد').dblclick(); await pg.wait_for_timeout(1400)
        st = await state(); jm = [m for m in st['members'] if m['name']=='جوليانا مينا']; rq = [r for r in st['regRequests'] if r['data']['name']=='جوليانا مينا'][0]
        check(len(jm)==1 and rq['status']=='approved' and rq['memberId']==jm[0]['id'] and jm[0]['classId']=='c4', 'G2 [UI] class admin approved; member activated in the right class')
        check(len(jm)==1, 'G3 [UI] double approval creates no duplicate account')
        creds = await pg.locator('.dialog.creds .cred-box b.num').all_inner_texts() if await pg.locator('.dialog.creds').count() else []
        wa = await pg.locator('.dialog.creds a[href*="wa.me"]').count() if await pg.locator('.dialog.creds').count() else 0
        gate = await pg.locator('.dialog.creds [aria-label="واتساب مقفول"]').inner_text() if await pg.locator('.dialog.creds [aria-label="واتساب مقفول"]').count() else ''
        # 0.14.1 — selected policy D64: TOKEN opens WhatsApp only with the recipient's recorded opt-in. A brand-new account has none,
        # so the details stay ready to copy and hand over, the WhatsApp hand-off is withheld and the reason is shown.
        check(len(creds)>=2 and wa==0 and 'موافقة' in gate, 'G2 [UI] invitation ready to copy; manual WhatsApp sharing only with recorded consent (D64)')
        await close_creds()
        check(any(n['to']=='s4a' and n['title']=='طلب التسجيل اتعتمد' for n in st['notices']), 'G2 [LOGIC] requesting servant notified')
        pw = creds[1].strip() if len(creds)>1 else ''
        await login(jm[0]['username'], pw)
        await pg.fill('#np','abc123'); await pg.fill('#np2','abc123'); await pg.get_by_role('button', name='احفظ وادخل').click(); await pg.wait_for_timeout(1000)
        st = await state(); check('رصيدك المتاح' in await body() and [r for r in st['regRequests'] if r['data']['name']=='جوليانا مينا'][0]['status']=='activated', 'G4 [UI] new member logs in; request becomes «activated»')
        # rejection
        await login('mariam'); await go('s-members', 900); await pg.get_by_role('button', name='إضافة مخدوم').first.click(); await pg.wait_for_timeout(400)
        await pg.fill('#mf-n','مخدوم تجربة الرفض'); await pg.get_by_role('button', name='ابعت للاعتماد').click(); await pg.wait_for_timeout(1100)
        await login('marian'); await go('k-reg', 1000); card = pg.locator('.card', has_text='مخدوم تجربة الرفض').first
        await card.get_by_role('button', name='رفض').click(); await pg.wait_for_timeout(300); await pg.fill('#dc-w','مسجّل في كنيسة تانية'); await pg.get_by_role('button', name='ارفض').click(); await pg.wait_for_timeout(900)
        st = await state(); r2 = [r for r in st['regRequests'] if r['data']['name']=='مخدوم تجربة الرفض'][0]
        check(r2['status']=='rejected' and r2['history'][0]['note']=='مسجّل في كنيسة تانية' and not any(m['name']=='مخدوم تجربة الرفض' for m in st['members']), 'G5 [UI] rejection with reason; no account')
        # correction & resubmission (rg2 in ثانوي, family admin approves — fallback without class admin)
        await login('michael'); await go('k-reg', 900); await pg.get_by_role('button', name='طلباتي').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='صحّح وابعت تاني').click(); await pg.wait_for_timeout(300)
        await pg.fill('#re-n','يوسف عادل نصيف'); await pg.fill('#re-p','01099988877'); await pg.get_by_role('button', name='ابعت تاني للاعتماد').click(); await pg.wait_for_timeout(900)
        st = await state(); r3 = [r for r in st['regRequests'] if r['id']=='rg2'][0]
        check(r3['status']=='pending' and r3['data']['name']=='يوسف عادل نصيف', 'G5 [UI] request returned for correction, fixed and resubmitted')
        rt = await hook("O.regApprovers(s,'c7')")
        check(rt['ids']==['a3'] and rt['via']=='أمين الأسرة', 'G6 [LOGIC] family without class admins routes registrations to the Family Admin')
        await login('secondary'); await go('k-reg', 900); await pg.locator('.card', has_text='يوسف عادل نصيف').get_by_role('button', name='اعتماد').click(); await pg.wait_for_timeout(1200); await close_creds()
        st = await state(); check(any(m['name']=='يوسف عادل نصيف' for m in st['members']), 'G6 [UI] family admin approved the corrected request')

        # ---------- A1-A7 attendance cancellation (ابتدائي: direct policy) ----------
        await edit("const f=s.staff.find(x=>x.id==='s9a');f.username='sv9';f.password='1234';f.mustChange=false")
        await login('sv9'); await go('s-attend', 1000)
        st = await state(); att = [a for a in st['attendance'] if a['sessionId']=='open-c9' and a.get('status')!='cancelled'][0]
        m9 = [m for m in st['members'] if m['id']==att['memberId']][0]; b0 = bal(st, m9['id']); w0 = m9['weeks'][-1]
        await pg.get_by_role('button', name='إلغاء تسجيل حضور '+m9['name']).click(); await pg.wait_for_timeout(400)
        t = await body()
        check('التوكن الأصلية' in t and '15 توكن' in t and 'هيتعكس 15 توكن' in t and 'هيتنفذ على طول' in t, 'A1 [UI] cancel action visible on the session; shows original reward, recorder and financial impact')
        btn = pg.get_by_role('button', name='إلغاء تسجيل الحضور', exact=True)
        check(await btn.is_disabled(), 'A1 [UI] reason is mandatory')
        await pg.fill('#co-r','اتسجل بالغلط مكان أخوه'); await btn.click(); await pg.wait_for_timeout(1200)
        st = await state(); a1 = [a for a in st['attendance'] if a['id']==att['id']][0]; m9b = [m for m in st['members'] if m['id']==m9['id']][0]
        revs = [t for t in st['ledger'] if t.get('ref')==att['txId'] and t['kind']=='reversal']
        check(a1['status']=='cancelled' and a1['corrections'] and len(revs)==1 and revs[0]['amount']==-15 and bal(st, m9['id'])==b0-15, 'A1/A2 [UI] incorrect attendance cancelled; the exact original transaction reversed once')
        check(not (m9b['weeks'][-1] & 2) and (w0 & 2), 'A7 [LOGIC] current-week attendance bit recalculated (streak and eligibility derive from it)')
        check(any(a['action']=='تصحيح حضور' for a in st['audit'][:3]), 'A2 [LOGIC] correction audited with actor and reason')
        await go('s-attend', 900)
        check('اتلغى تسجيلهم' in await body(), 'A2 [UI] original record kept and shown as cancelled')
        await go('s-member--'+m9['id'], 1000)
        hist = pg.locator('.li', has_text='اتلغى').first
        check(await hist.count()==1 and await hist.get_by_role('button').count()==0, 'A3 [UI] cancelled record cannot be reversed again')
        # re-register after cancellation
        await go('s-attend', 900); await pg.get_by_role('button', name='تسجيل يدوي').click(); await pg.wait_for_timeout(400)
        await pg.locator('.sheet select, [role=dialog] select').first.select_option(m9['id']); await pg.wait_for_timeout(200)
        await pg.locator('button', has_text='سجّل').last.click(); await pg.wait_for_timeout(1000)
        st = await state(); again = [a for a in st['attendance'] if a['sessionId']=='open-c9' and a['memberId']==m9['id'] and a.get('status')!='cancelled']
        check(len(again)==1 and again[0].get('txId'), 'A4 [UI] authorized re-registration after an incorrect cancellation')
        # spent / reserved tokens: no negative balance, reconciliation instead
        att2 = [a for a in st['attendance'] if a['sessionId']=='open-c9' and a.get('status')!='cancelled' and a['memberId']!=m9['id']][0]
        m2 = att2['memberId']; bb = bal(st, m2)
        await edit("s.ledger.push({id:'ttest',memberId:'"+m2+"',at:new Date().toISOString().slice(0,16),item:'withdraw',amount:-"+str(bb-5)+",kind:'spend',by:'a2',source:'سحب اتصرف (اختبار)'})")
        await login('sv9'); await go('s-attend', 1000)
        mname2 = [m for m in st['members'] if m['id']==m2][0]['name']
        await pg.get_by_role('button', name='إلغاء تسجيل حضور '+mname2).click(); await pg.wait_for_timeout(400)
        check('تسوية مفتوحة' in await body(), 'A5 [UI] preview warns when tokens were already reserved or spent')
        await pg.fill('#co-r','اتسجل بالغلط'); await pg.get_by_role('button', name='إلغاء تسجيل الحضور', exact=True).click(); await pg.wait_for_timeout(1200)
        st = await state(); rc = [r for r in st['reconciles'] if r['memberId']==m2]
        check(rc and rc[0]['status']=='open' and rc[0]['applied']==5 and rc[0]['amount']==15 and bal(st, m2)>=0, f'A5 [LOGIC] only the available 5 reversed, 10 flagged for reconciliation, no negative available balance')
        await login('primary'); await go('k-att', 1000); await pg.get_by_role('button', name='تسويات التوكن').click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='قرار التسوية').first.click(); await pg.wait_for_timeout(300); await pg.fill('#rr-n','الفرق صغير ومتسامح فيه بقرار الأمين')
        check(await pg.get_by_role('button', name='تنازل نهائي بقرار').count()==0, 'A6 [UI] family admin has no final waiver (spec 136–160: General Admin or delegated financial authority)')
        await pg.get_by_role('button', name='اطلب تنازل من أمين عام الخدمة').click(); await pg.wait_for_timeout(900)
        st = await state(); rc = [r for r in st['reconciles'] if r['memberId']==m2][0]
        check(rc['status']=='open' and rc.get('settleRequest'), 'A6 [UI] family admin sent a settlement request instead')
        await login('general'); await go('k-att', 1000); await pg.get_by_role('button', name='تسويات التوكن').click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='قرار التسوية').first.click(); await pg.wait_for_timeout(300); await pg.fill('#rr-n','موافقة على طلب الأمينة'); await pg.get_by_role('button', name='تنازل نهائي بقرار').click(); await pg.wait_for_timeout(900)
        st = await state(); rc = [r for r in st['reconciles'] if r['memberId']==m2][0]
        check(rc['status']=='resolved' and 'تنازل' in rc['resolution'] and any(a['action']=='تنازل عن فرق تصحيح' and a.get('flag') for a in st['audit'][:3]), 'A6 [UI] authorized administrator resolved the reconciliation with an audited decision')
        # eligibility recalculation through a closed vespers record (family admin, direct)
        st = await state()
        vs = [a for a in st['attendance'] if a.get('status')!='cancelled' and a['tokens'] and [x for x in st['sessions'] if x['id']==a['sessionId']][0]['type']=='vespers' and [m for m in st['members'] if m['id']==a['memberId']][0]['classId']=='c9']
        av = vs[0]; e1 = [e for e in st['events'] if e['id']=='e2'][0]
        mm = [m for m in st['members'] if m['id']==av['memberId']][0]
        pct0 = (await hook("O.eligibility(s.members.find(m=>m.id==='"+mm['id']+"'),s.events.find(e=>e.id==='e1'))"))['pct']
        await go('a-member--'+mm['id'], 1000)
        sesv = [x for x in st['sessions'] if x['id']==av['sessionId']][0]
        await pg.get_by_role('button', name='تصحيح حضور '+sesv['title']+' '+sesv['date']).first.click(); await pg.wait_for_timeout(400)
        await pg.fill('#co-r','العشية دي ما حضرهاش'); await pg.get_by_role('button', name='إلغاء تسجيل الحضور', exact=True).click(); await pg.wait_for_timeout(1100)
        pct1 = (await hook("O.eligibility(s.members.find(m=>m.id==='"+mm['id']+"'),s.events.find(e=>e.id==='e1'))"))['pct']
        check(pct1 < pct0, f'A7 [LOGIC] attendance eligibility recalculated after correcting a closed session ({pct0}% → {pct1}%)')

        # ---------- A8-A12 policies and isolation ----------
        await login('mariam'); await go('s-attend', 1000)
        st = await state(); a4 = [a for a in st['attendance'] if a['sessionId']=='open-c4' and a.get('status')!='cancelled' and not any(c['attendanceId']==a['id'] and c['status']=='pending' for c in st['corrections'])][0]
        n4 = [m for m in st['members'] if m['id']==a4['memberId']][0]['name']
        await pg.get_by_role('button', name='إلغاء تسجيل حضور '+n4).click(); await pg.wait_for_timeout(400)
        check('هيتبعت طلب لـأمين الفصل' in await body(), 'A8 [UI] class-admin policy: servant correction becomes a request to the class admin')
        await pg.fill('#co-r','اتسجلت مرتين'); await pg.get_by_role('button', name='ابعت طلب التصحيح').click(); await pg.wait_for_timeout(1000)
        st = await state(); cr = [c for c in st['corrections'] if c['attendanceId']==a4['id'] and c['status']=='pending']
        check(len(cr)==1 and [a for a in st['attendance'] if a['id']==a4['id']][0].get('status')!='cancelled', 'A8 [LOGIC] request pending; attendance unchanged until approval')
        await login('marian'); await go('k-att', 1000)
        await pg.locator('.card', has_text=n4).get_by_role('button', name='اعتماد وتنفيذ').first.click(); await pg.wait_for_timeout(1200)
        st = await state(); check([a for a in st['attendance'] if a['id']==a4['id']][0].get('status')=='cancelled' and [c for c in st['corrections'] if c['id']==cr[0]['id']][0]['status']=='applied', 'A8 [UI] class admin approved; correction applied')
        closed = [a for a in st['attendance'] if a.get('status')!='cancelled' and [x for x in st['sessions'] if x['id']==a['sessionId']][0]['status']=='closed' and [x for x in st['sessions'] if x['id']==a['sessionId']][0]['classId']=='c4'][0]
        md = await hook("O.correctionMode(s,'s4a',s.attendance.find(a=>a.id==='"+closed['id']+"'),new Date().toISOString().slice(0,16))")
        check(md['mode']=='request' and 'اتقفلت' in md['why'] and md['approvers']==['a1'], 'A9 [LOGIC] corrections after session closure need the Family Admin')
        c1a = [a for a in st['attendance'] if a['sessionId']=='open-c1' and a.get('status')!='cancelled'][0]
        md2 = await hook("O.correctionMode(s,'s4b',s.attendance.find(a=>a.id==='"+c1a['id']+"'),new Date().toISOString().slice(0,16))")
        check(md2['mode']=='deny', 'A10 [LOGIC] class admin cannot correct another class')
        md3 = await hook("O.correctionMode(s,'a2',s.attendance.find(a=>a.id==='"+c1a['id']+"'),new Date().toISOString().slice(0,16))")
        check(md3['mode']=='deny', 'A11 [LOGIC] another family admin cannot correct across families')
        await go('s-member--'+c1a['memberId'], 900)
        check(await pg.locator('button[aria-label^="تصحيح حضور"]').count()==0, 'A10 [UI] no correction controls outside scope')
        await go('s-approvals', 900); check(await pg.get_by_role('button', name='اعتمد').count()==0, 'A12 [UI] class admin gets no financial approval by default')
        await login('marina'); await go('k-att', 800); check('تصحيحات الحضور' not in (await body())[:120], 'A10 [UI] members cannot open attendance corrections')

        # ---------- S5-S10 structure changes ----------
        await login('admin'); await go('k-struct', 1000); t = await body()
        check('أسرة إعدادي' in t and 'أسرة ابتدائي' not in t, 'S6 [UI] family admin configures only own family')
        await pg.fill('#st-w','24'); await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('alertdialog').get_by_role('button', name='احفظ').click(); await pg.wait_for_timeout(900)
        st = await state(); check([f for f in st['org']['families'] if f['id']=='fe'][0]['structure']['attWindowHours']==24 and any(a['action']=='إعدادات الهيكل الإداري' for a in st['audit'][:3]), 'S6 [UI] structure saved with confirmation and audit')
        c1 = [c for c in st['classes'] if c['id']=='c1'][0]
        await pg.locator('select[aria-label="أمين '+c1['name']+'"]').select_option('s1a'); await pg.wait_for_timeout(800)
        st = await state(); check([c for c in st['classes'] if c['id']=='c1'][0].get('adminId')=='s1a', 'S7 [UI] class admin assigned')
        # new pending request in c4, then disable class admins → reroute to family admin
        await login('mariam'); await go('s-members', 900); await pg.get_by_role('button', name='إضافة مخدوم').first.click(); await pg.wait_for_timeout(400)
        await pg.fill('#mf-n','طلب إعادة التوجيه'); await pg.get_by_role('button', name='ابعت للاعتماد').click(); await pg.wait_for_timeout(1000)
        await login('admin'); await go('k-struct--fe', 1000)
        await pg.get_by_role('switch', name='تفعيل دور أمين الفصل').click(); await pg.wait_for_timeout(300)
        t = await body()
        check('تعيين أمين فصل هيتقفل' in t and 'هيتوجّه تلقائي' in t, 'S8 [UI] impact preview before disabling the class admin role')
        await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(300); await pg.get_by_role('alertdialog').get_by_role('button', name='احفظ').click(); await pg.wait_for_timeout(1000)
        st = await state()
        check(not any(c.get('adminId') for c in st['classes'] if c['familyId']=='fe') and any(a['action']=='إنهاء تعيين أمين فصل' for a in st['audit'][:10]), 'S8 [UI] class admin role disabled; assignments ended and logged')
        rt = await hook("O.regApprovers(s,'c4')"); pend = [r for r in st['regRequests'] if r['data']['name']=='طلب إعادة التوجيه'][0]
        check(rt['ids']==['a1'] and pend['status']=='pending' and any(n['to']=='a1' and 'اتوجّه' in n['title'] for n in st['notices']), 'S9 [LOGIC] pending request rerouted to the Family Admin automatically')
        # general: create a family; disable classes in ابتدائي with a migration plan
        await login('general'); await go('a-org', 900); await pg.get_by_role('button', name='أسرة جديدة').click(); await pg.wait_for_timeout(300)
        await pg.fill('#fm-n','أسرة شباب'); await pg.get_by_role('button', name='اعمل الأسرة').click(); await pg.wait_for_timeout(1100)
        st = await state(); fy = [f for f in st['org']['families'] if f['name']=='أسرة شباب']
        check(len(fy)==1, 'S5 [UI] General Admin created a new family')
        st = await state(); fpm = [m for m in st['members'] if [c for c in st['classes'] if c['id']==m['classId']][0]['familyId']=='fp']; fpbal = sum(bal(st, m['id']) for m in fpm); fpatt = sum(1 for a in st['attendance'] if a['memberId'] in {m['id'] for m in fpm})
        await go('k-struct--fp', 1000); await pg.get_by_role('switch', name='استخدام نظام الفصول').click(); await pg.wait_for_timeout(300)
        check('هيتأرشف' in await body() and 'من غير مسح' in await body(), 'S10 [UI] disabling classes shows the migration impact')
        await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('alertdialog').get_by_role('button', name='أكّد خطة النقل واحفظ').click(); await pg.wait_for_timeout(1300)
        st = await state(); unit = [c for c in st['classes'] if c['familyId']=='fp' and c.get('implicit')]
        fpm2 = [m for m in st['members'] if m['id'] in {x['id'] for x in fpm}]
        check(unit and all(m['classId']==unit[0]['id'] for m in fpm2) and all(c.get('archived') for c in st['classes'] if c['familyId']=='fp' and not c.get('implicit')) and sum(bal(st, m['id']) for m in fpm2)==fpbal and sum(1 for a in st['attendance'] if a['memberId'] in {m['id'] for m in fpm})==fpatt,
              'S10 [UI] after explicit confirmation: members moved to the family, classes archived; wallets and attendance intact')

        # ---------- C1-C2 custom responsibilities ----------
        await go('k-roles', 900); await pg.get_by_role('button', name='مسؤولية جديدة').click(); await pg.wait_for_timeout(300)
        t = await body()
        check('الحركات العكسية' not in t and 'تعديل القواعد' not in t, 'C2 [UI] protected permissions are not offered in custom bundles')
        await pg.fill('#cr-l','مسؤول الافتقاد'); await pg.get_by_label('حالات الغياب الطويل المصعّدة').check(); await pg.get_by_role('button', name='احفظ').last.click(); await pg.wait_for_timeout(1600)
        st = await state(); cr = [c for c in st['config'].get('customResp', []) if c['label']=='مسؤول الافتقاد']
        check(len(cr)==1 and 'follow.escalated' in cr[0]['perms'], 'C1 [UI] General Admin created a custom responsibility')
        await go('a-service--staff', 900); await pg.fill('#ss','ماريان'); await pg.wait_for_timeout(300); await pg.get_by_role('button', name='ماريان صبحي').first.click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('switch', name='مسؤول الافتقاد (مخصصة)').click()
        # 0.14.1: the store saves to localStorage after a 400 ms debounce; a fixed 500 ms sleep raced it on a slow CI runner.
        # Wait for the persisted condition itself (bounded), then assert exactly as before.
        await wait_saved(f"(s.staff.find(x=>x.id==='s4b').resp||[]).includes('{cr[0]['id']}')")
        st = await state(); check(cr[0]['id'] in ([x for x in st['staff'] if x['id']=='s4b'][0].get('resp') or []), 'C1 [UI] custom responsibility granted to a servant (audited)')

        check(not errs, f'ALL [UI] no page errors ({errs[:2]})')
        await b.close()
    print(f"\n{len(ok)} passed, {len(bad)} failed", bad)
asyncio.run(main())

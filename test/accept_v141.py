"""TOKEN 0.14.1 acceptance — final design verification (§251–263 and D64).
IDs: CN mandatory WhatsApp consent (D64); DV account-closure verification (D58 / §253); PM permission mode (§254);
JS technical JSON export (§255); VD verse drafts (§256); RV role review centre (§260); X page errors.
[UI] drives the interface; [LOGIC] calls the real engine in the page; [MUT] invokes the real store action as the signed-in
user and checks the saved state. Every check exercises its own area directly."""
import asyncio, datetime, json, pathlib
from playwright.async_api import async_playwright
from conf import BUILD_URL, CHROME, OUT_DIR
ok = []; bad = []; results = []
def check(cond, label):
    (ok if cond else bad).append(label); results.append((label, bool(cond))); print(('PASS ' if cond else 'FAIL ') + label, flush=True)
TD = datetime.date.today().isoformat()
def D(n): return (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
KEY = 'token-demo-v10'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='" + KEY + "';const s=JSON.parse(localStorage.getItem(k));" + js + ";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1500)
        async def login(u, pw='1234'):
            await edit("s.prefs.loggedIn=false;s.prefs.onboarded=true")
            if await pg.locator('#un').count() == 0: await go('x-dashboard', 300); await pg.reload(); await pg.wait_for_timeout(1200)
            await pg.fill('#un', u); await pg.fill('#pw', pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1500)
        async def ev(js): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const CN=window.__tokenConsent,O=window.__tokenOps,QT=window.__tokenQT,SC=window.__tokenSC;" + js + "})()")
        async def act(expr, w=900):
            r = await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()"); await pg.wait_for_timeout(w); return r
        async def saved(cond, timeout=6000):  # condition-based wait for the debounced save (no fixed sleeps)
            try: await pg.wait_for_function("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));return !!(" + cond + ")})()", timeout=timeout, polling=100)
            except Exception: pass
        async def click(name, w=1000, exact=False): await pg.get_by_role('button', name=name, exact=exact).last.click(); await pg.wait_for_timeout(w)
        def aud(st, prefix, n=8): return [a for a in st['audit'][:n] if a['action'].startswith(prefix)]

        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        st = await state()
        # three fictional fe members without accounts, with own phones; the first two also have a guardian on record
        fresh = [m for m in st['members'] if m['classId'] in ('c2', 'c3') and m.get('active', True) and m['id'] != 'mar'][:5]
        ids = [m['id'] for m in fresh]
        await edit(";".join([f"(()=>{{const m=s.members.find(x=>x.id==='{x}');m.username='';m.password='';m.mustChange=true}})()" for x in ids]) + ";s.invites=s.invites.filter(i=>!" + json.dumps(ids) + ".includes(i.memberId))")
        await edit(";".join([f"(()=>{{const m=s.members.find(x=>x.id==='{x}');m.phone='0101000000{i}';m.guardianName='ولي أمر خيالي {i}';m.guardianPhone='0121000000{i}'}})()" for i, x in enumerate(ids[:3])] +
                            [f"(()=>{{const m=s.members.find(x=>x.id==='{x}');m.phone='0101000000{i+3}';delete m.guardianName;delete m.guardianPhone}})()" for i, x in enumerate(ids[3:5])]))
        await login('admin')
        rp = await act(f"st.provisionAccounts({json.dumps(ids)})", 1200); st = await state()
        inv = {x: next(i for i in st['invites'] if i['memberId'] == x and i['status'] == 'created')['id'] for x in ids}

        # ================= CN — mandatory WhatsApp consent (D64) =================
        await edit(f"s.invites.push({{id:'iv-old',memberId:'{ids[0]}',purpose:'activation',token:'tkold141',createdAt:'{D(-20)}T08:00',expiresAt:'{D(-17)}T08:00',status:'expired',attempts:1,by:'a1',recipient:'member',lastSentAt:'{D(-20)}T08:00'}})")
        c0 = await ev(f"return [CN.consentOf(s,'{ids[0]}','self','activation').state, CN.waAllowed(s,'{ids[0]}','member','activation').ok, CN.waAllowed(s,'{ids[0]}','guardian','activation').ok]")
        check(rp['ok'] and c0 == ['not_recorded', False, False], f'CN1 [LOGIC] no consent is assumed from a phone number, an existing account or an earlier invitation ({c0})')
        r2 = await act(f"st.sendInvites(['{inv[ids[0]]}'], 't-welcome')"); st = await state()
        check(not r2['ok'] and 'مش متسجلة' in r2['msg'] and next(i for i in st['invites'] if i['id'] == inv[ids[0]])['attempts'] == 0, f"CN2 [MUT] individual invitation with unknown consent is rejected and nothing is sent ({r2['msg']})")
        await act(f"st.recordConsent('{ids[1]}', 'guardian', ['activation'], 'declined', 'phone_call', '{TD}', 'ولي الأمر رفض في مكالمة')")
        r3 = await act(f"st.sendInvites(['{inv[ids[1]]}'], 't-welcome')")
        check(not r3['ok'] and 'رافض' in r3['msg'], f"CN3 [MUT] a recorded refusal is rejected ({r3['msg']})")
        o3 = await act(f"st.recordConsent('{ids[1]}', 'guardian', ['activation'], 'granted', 'paper_form', '{TD}', 'محاولة تجاوز')"); st = await state()
        check(not o3['ok'] and 'تجاوز' in o3['msg'] and CN_state(st, ids[1], 'guardian', 'activation') == 'declined', f"CN4 [MUT] no administrative override of a recorded refusal ({o3['msg']})")
        await act(f"st.recordConsent('{ids[2]}', 'guardian', ['activation'], 'granted', 'paper_form', '{TD}', 'استمارة خيالية')")
        await act(f"st.recordConsent('{ids[2]}', 'guardian', ['activation'], 'withdrawn', 'phone_call', '{TD}', 'ولي الأمر سحب الموافقة')")
        r4 = await act(f"st.sendInvites(['{inv[ids[2]]}'], 't-welcome')")
        o4 = await act(f"st.recordConsent('{ids[2]}', 'guardian', ['activation'], 'granted', 'in_person', '{TD}', 'محاولة تجاوز')")
        check(not r4['ok'] and 'سحب' in r4['msg'] and not o4['ok'], f"CN5 [MUT] withdrawn consent is rejected and cannot be re-granted by an administrator ({r4['msg']})")
        await act(f"st.recordConsent('{ids[0]}', 'self', ['activation'], 'granted', 'in_person', '{TD}', 'المخدوم وافق في الكنيسة')")
        g1 = await ev(f"return [CN.waAllowed(s,'{ids[0]}','member','activation'), CN.waAllowed(s,'{ids[0]}','guardian','activation').ok]")
        await act(f"st.recordConsent('{ids[0]}', 'guardian', ['activation'], 'granted', 'paper_form', '{TD}', 'استمارة ولي الأمر')")
        g2 = await ev(f"return CN.waAllowed(s,'{ids[0]}','member','activation').ok")
        check(not g1[0]['ok'] and 'ولي الأمر' in g1[0]['reason'] and not g1[1] and g2, f"CN6 [LOGIC] guardian consent: a member with a guardian needs the guardian's opt-in as well, even for his own number ({g1[0].get('reason')})")
        await act(f"st.recordConsent('{ids[3]}', 'self', ['trips','competitions'], 'granted', 'in_person', '{TD}', 'وافق على الرحلات والمسابقات بس')")
        c6 = await ev(f"return [CN.waAllowed(s,'{ids[3]}','member','trips').ok, CN.waAllowed(s,'{ids[3]}','member','activation').ok, CN.waAllowed(s,'{ids[3]}','member','recovery').ok]")
        r6 = await act(f"st.sendInvites(['{inv[ids[3]]}'], 't-welcome')")
        check(c6 == [True, False, False] and not r6['ok'] and 'دعوات تفعيل الحساب' in r6['msg'], f'CN7 [MUT] consent is category-specific: trips/competitions consent does not allow activation or recovery messages ({c6})')
        # bulk: one consented (ids[0]) + blocked ones in the same selection
        await go('k-invites', 1000); await pg.get_by_role('button', name='حدد الكل').click(); await pg.wait_for_timeout(300)
        prev = await pg.locator('[aria-label="تأكيد الإرسال"]').inner_text()
        await pg.get_by_role('button', name='ابعت تجريبي').last.click()
        await saved(f"s.invites.find(i=>i.id==='{inv[ids[0]]}').status!=='created'"); await pg.wait_for_timeout(1200); st = await state()
        stt = {x: next(i for i in st['invites'] if i['id'] == inv[x])['status'] for x in ids}
        check('هيتمنع' in prev and stt[ids[0]] == 'sent' and all(stt[x] == 'created' for x in ids[1:4]), f'CN8 [UI] bulk invitation: only recipients with valid applicable consent are sent; the rest are listed as blocked ({stt})')
        await go('k-invites', 900)
        share_links = await pg.locator('a', has_text='مشاركة واتساب').count()
        ms = await act(f"st.markShared('{inv[ids[1]]}')")
        await go('k-accounts', 900)
        r9 = await act(f"st.shareLink('{inv[ids[1]]}', 'whatsapp')"); r9c = await act(f"st.shareLink('{inv[ids[1]]}', 'copy')"); r9r = await act(f"st.resendInvite('{inv[ids[1]]}')")
        check(not ms['ok'] and 'رافض' in ms['msg'] and not r9['ok'] and r9c['ok'] and not r9r['ok'], f"CN9 [MUT] manual WhatsApp sharing and simulated resend need consent; handing the link over by copy stays available ({ms['msg']})")
        # with recorded consent the manual hand-off is offered, prefilled with the recipient's number and the username
        await act(f"st.recordConsent('{ids[3]}', 'self', ['activation'], 'granted', 'in_person', '{TD}', 'وافق على دعوة التفعيل')")
        await go('k-invites', 900); st = await state(); u3 = next(m for m in st['members'] if m['id'] == ids[3])
        card = pg.locator('[aria-label="دعوة ' + u3['name'] + '"]'); href = await card.locator('a', has_text='مشاركة واتساب').get_attribute('href') if await card.locator('a', has_text='مشاركة واتساب').count() else ''
        check(href.startswith('https://wa.me/20' + u3['phone'][1:] + '?text=') and u3['username'] in __import__('urllib.parse').parse.unquote(href), f'CN21 [UI] with recorded consent the manual WhatsApp hand-off is prefilled with the recipient number and username ({href[:40]})')
        # retry of a failed send rechecks consent
        await act(f"st.recordConsent('{ids[4]}', 'self', ['activation'], 'granted', 'in_person', '{TD}', 'وافق')")
        await edit(f"s.members.find(x=>x.id==='{ids[4]}').phone='0101'")
        await act(f"st.sendInvites(['{inv[ids[4]]}'], 't-welcome')")
        await act(f"st.recordConsent('{ids[4]}', 'self', ['activation'], 'withdrawn', 'phone_call', '{TD}', 'سحب الموافقة')")
        await edit(f"s.members.find(x=>x.id==='{ids[4]}').phone='01010000099'")
        st = await state(); f4 = next(i for i in st['invites'] if i['id'] == inv[ids[4]])
        r10 = await act(f"st.sendInvites(['{inv[ids[4]]}'], 't-welcome')")
        check(f4['status'] == 'failed' and not r10['ok'] and 'سحب' in r10['msg'], f"CN10 [MUT] failed-recipient retry rechecks consent: withdrawn after the failure → not resent ({r10['msg']})")
        # withdrawal after queueing: two consented recipients queued; consent of the second is withdrawn while the first is being sent
        q2 = [m['id'] for m in (await state())['members'] if m['classId'] == 'c6' and m.get('active', True)][:2]
        await edit(";".join([f"(()=>{{const m=s.members.find(x=>x.id==='{x}');m.username='';m.password=''}})()" for x in q2] + [f"(()=>{{const m=s.members.find(x=>x.id==='{x}');m.phone='0101100000{i}';delete m.guardianName;delete m.guardianPhone}})()" for i, x in enumerate(q2)]))
        await act(f"st.provisionAccounts({json.dumps(q2)})", 800)
        for x in q2: await act(f"st.recordConsent('{x}', 'self', ['activation'], 'granted', 'in_person', '{TD}', 'وافق')", 300)
        st = await state(); qi = {x: next(i for i in st['invites'] if i['memberId'] == x and i['status'] == 'created')['id'] for x in q2}
        await go('k-invites', 900); await pg.locator('summary', has_text='فلترة المستلمين').click(); await pg.wait_for_timeout(200)
        await pg.fill('input[aria-label="ابحث باسم"]', ''); await pg.select_option('select[aria-label="الفصل"]', 'c6'); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='حدد الكل').click(); await pg.wait_for_timeout(300)
        # the queue follows the on-screen order; the recipient shown second is the one still queued after the first send
        names = [(await x.get_attribute('aria-label'))[5:] for x in await pg.locator('[aria-label^="دعوة "]').all()]
        nm = {next(m for m in st['members'] if m['id'] == x)['name']: x for x in q2}; order = [nm[n] for n in names if n in nm]
        await pg.get_by_role('button', name='ابعت تجريبي').last.click()
        await pg.wait_for_function("document.body.innerText.includes('في الطابور 1')", timeout=4000, polling=10)
        await pg.evaluate(f"window.__tokenStore.recordConsent('{order[1]}','self',['activation'],'withdrawn','phone_call','{TD}','سحب أثناء الطابور')")
        await saved(f"s.invites.find(i=>i.id==='{qi[order[0]]}').status==='sent'"); await pg.wait_for_timeout(1500); st = await state()
        check(len(order) == 2 and next(i for i in st['invites'] if i['id'] == qi[order[0]])['status'] == 'sent' and next(i for i in st['invites'] if i['id'] == qi[order[1]])['status'] == 'created', 'CN11 [UI] consent withdrawn after queueing prevents the queued send (rechecked immediately before each send)')
        # staff recipient
        await edit(f"s.invites.push({{id:'iv-st141',memberId:'s4b',purpose:'activation',token:'tkst141',createdAt:'{TD}T08:00',expiresAt:'{D(2)}T08:00',status:'created',attempts:0,by:'g1'}})")
        await login('general'); r12a = await act("st.sendInvites(['iv-st141'], 't-welcome')")
        await login('marian'); await go('x-consent', 900)
        await click('سجّل', 1000, exact=True); st = await state()
        await login('general'); r12b = await act("st.sendInvites(['iv-st141'], 't-welcome')")
        check(not r12a['ok'] and 'الخادم' in r12a['msg'] and any(e['personId'] == 's4b' and e['source'] == 'self_app' for e in st.get('consents', [])) and r12b['ok'], f"CN12 [UI] staff recipients need their own recorded opt-in, which they give themselves in «موافقات الواتساب» ({r12a['msg']})")
        # cross-family and role restrictions
        fp_m = next(m['id'] for m in st['members'] if m['classId'] == 'c9')
        await login('admin'); x1 = await act(f"st.recordConsent('{fp_m}', 'self', ['activation'], 'granted', 'in_person', '{TD}', 'تجربة')")
        await login('michael'); x2 = await act(f"st.recordConsent('{ids[0]}', 'self', ['announcements'], 'granted', 'in_person', '{TD}', 'تجربة')")
        await login('marina'); x3 = await act(f"st.recordConsent('{ids[0]}', 'self', ['announcements'], 'granted', 'self_app', '{TD}', '')")
        x4 = await act(f"st.recordConsent('mar', 'guardian', ['announcements'], 'granted', 'self_app', '{TD}', '')")
        check(not x1['ok'] and not x2['ok'] and not x3['ok'] and not x4['ok'], f"CN13 [MUT] consent is managed only within scope: another family's admin, a servant outside the class and a member for someone else are refused ({x1['msg']} / {x2['msg']} / {x3['msg']})")
        # the person himself can withdraw and re-grant (self scope); members keep normal access after declining
        await go('x-consent', 900); await pg.get_by_role('button', name='رافض', exact=True).click(); await click('سجّل', 1000, exact=True)
        st = await state(); t = await body()
        await login('marina'); t_home = await body()
        check(CN_state(st, 'mar', 'self', 'activation') == 'declined' and ('محفظ' in t_home or 'الرصيد' in t_home or 'الرئيسية' in t_home), 'CN14 [UI] a member who declines WhatsApp communication keeps normal TOKEN access')
        await go('x-consent', 900); await pg.get_by_role('button', name='موافق', exact=True).click(); await click('سجّل', 1000, exact=True); st = await state()
        check(CN_state(st, 'mar', 'self', 'activation') == 'granted', 'CN15 [UI] the person himself may opt in again after declining (only the recipient, never an administrator)')
        await go('x-consent', 900); t = await body()
        check('سجل الموافقات' in t and 'من التطبيق بنفسه' in t and 'رافض' in t and 'موافق' in t and len(aud(st, 'موافقة واتساب', 20)) >= 2, 'CN16 [UI] consent history (date, source, scope, categories, recorder) and audit entries for every change')
        await login('admin'); await go('k-invites', 900)
        await pg.get_by_role('button', name='اتبعتت').click(); await pg.wait_for_timeout(300)
        await pg.locator('[aria-label="دعوة ' + fresh[1]['name'] + '"]').get_by_role('button', name='الموافقة').click(); await pg.wait_for_timeout(500); tp = await body()
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        check('ولي الأمر' in tp and 'صاحب الحساب' in tp and 'رافض' in tp and 'استرجاع الحساب' in tp and 'إعلانات الكنيسة' in tp and 'التذكيرات العامة' in tp, 'CN17 [UI] authorized consent recording shows each category per recipient (account holder / guardian) with identity, date and source')
        tb = await body()
        check('من غير واتساب: انسخ اللينك' in tb, 'CN18 [UI] an alternative activation workflow (hand the link over in person) is offered when WhatsApp is not allowed')
        await login('general'); rs = await act("st.saveOps('whatsapp', {waConsentRequired: false})")
        await go('k-settings', 900); await pg.get_by_role('button', name='إعدادات الواتساب').click(); await pg.wait_for_timeout(300); ts = await body()
        check(not rs['ok'] and 'إجبارية' in ts and await pg.get_by_role('switch', name='لازم موافقة متسجلة قبل الإرسال').count() == 0, f"CN19 [UI] no setting or role can switch the consent requirement off ({rs['msg']})")
        await go('k-invites', 900); tw = await body()
        check('«وصلت» و«اتقرت» بيظهروا بس مع WhatsApp Business API' in tw and 'وصلت ' not in tw.replace('«وصلت»', ''), 'CN20 [UI] provider delivery/read states are not simulated as real delivery')

        # ================= DV — D58 account closure verification (§253) =================
        st = await state(); busy = {b['memberId'] for b in st['bookings'] if b['status'] in ('pending_payment', 'partially_paid', 'waitlisted', 'confirmed')} | {w['memberId'] for w in st['withdrawals'] if w['status'] == 'pending'} | {r['memberId'] for r in st['reconciles'] if r['status'] == 'open'}
        pool = [m for m in st['members'] if m['classId'] in ('c1', 'c4', 'c5') and m['id'] not in busy and m.get('active', True) and m['id'] != 'mar'][:6]
        e0 = st['bookings'][0]
        setups = {
            'cash': f"s.bookings.push({{...JSON.parse(JSON.stringify(s.bookings[0])),id:'bk-cash',memberId:'{pool[0]['id']}',status:'attended',cashDue:100,cashPaid:40,tokens:0}})",
            'reserved': f"s.bookings.push({{...JSON.parse(JSON.stringify(s.bookings[0])),id:'bk-res',memberId:'{pool[1]['id']}',status:'waitlisted',tokens:15,cashDue:0,cashPaid:0}})",
            'booking': f"s.bookings.push({{...JSON.parse(JSON.stringify(s.bookings[0])),id:'bk-open',memberId:'{pool[2]['id']}',status:'confirmed',tokens:0,cashDue:0,cashPaid:0}})",
            'withdrawal': f"s.withdrawals.push({{id:'wd-141',memberId:'{pool[3]['id']}',amount:5,status:'pending',at:'{TD}T08:00'}})",
            'multi': f"s.reconciles.push({{id:'rc-m',memberId:'{pool[4]['id']}',txId:'t',amount:9,applied:0,status:'open',why:'x',at:'{TD}T08:00',by:'g1'}});s.withdrawals.push({{id:'wd-m',memberId:'{pool[4]['id']}',amount:3,status:'pending',at:'{TD}T08:00'}})",
        }
        keys = list(setups.keys())
        await edit(";".join(setups.values()) + ";" + ";".join([f"s.deletions.push({{id:'dl-{k}',memberId:'{pool[i]['id']}',by:'a1',at:'{TD}T08:00',reason:'اختبار',status:'approved'}})" for i, k in enumerate(keys)]))
        await login('general')
        before = {}; st = await state()
        for i, k in enumerate(keys): before[k] = (await ev(f"return window.__tokenFin.walletCheck(s,'{pool[i]['id']}').available"), len([x for x in st['ledger'] if x['memberId'] == pool[i]['id']]))
        res = {}
        for k in keys: res[k] = await act(f"st.closeAccount('dl-{k}', 'retain', 'التسوية محفوظة')", 400)
        await pg.wait_for_timeout(900); st = await state()
        dls = {k: next(d for d in st['deletions'] if d['id'] == 'dl-' + k) for k in keys}; mem = {k: next(m for m in st['members'] if m['id'] == pool[i]['id']) for i, k in enumerate(keys)}
        words = {'cash': 'كاش مستحق 60', 'reserved': '15 توكن محجوزة', 'booking': 'حجز مش متقفل', 'withdrawal': 'طلب سحب مستني'}
        for n, k in enumerate(['cash', 'reserved', 'booking', 'withdrawal'], start=1):
            check(res[k]['ok'] and dls[k]['status'] == 'settling' and not mem[k]['active'] and not mem[k].get('suspended') and not mem[k]['name'].startswith('حساب مغلق') and words[k] in res[k]['msg'], f"DV{n} [MUT] {k}: access is disabled and the account stays settlement-pending with the obligation recorded ({res[k]['msg']})")
        check(res['multi']['ok'] and 'تسوية مفتوحة 9' in res['multi']['msg'] and 'طلب سحب مستني' in res['multi']['msg'], f"DV5 [MUT] multiple outstanding obligations are all listed ({res['multi']['msg']})")
        fz = {k: await act(f"st.finalizeClosure('dl-{k}', '')", 200) for k in keys}
        check(all(not fz[k]['ok'] for k in keys), 'DV6 [MUT] the irreversible final closure is refused while any obligation is unresolved')
        await edit("s.bookings.find(b=>b.id==='bk-cash').cashPaid=100;s.bookings.find(b=>b.id==='bk-res').status='cancelled';s.bookings.find(b=>b.id==='bk-open').status='attended';s.withdrawals.find(w=>w.id==='wd-141').status='rejected';s.reconciles.find(r=>r.id==='rc-m').status='resolved';s.withdrawals.find(w=>w.id==='wd-m').status='rejected'")
        fz2 = {k: await act(f"st.finalizeClosure('dl-{k}', 'التسوية خلصت')", 300) for k in keys}
        await pg.wait_for_timeout(900); st = await state()
        after = {k: (await ev(f"return window.__tokenFin.walletCheck(s,'{pool[i]['id']}').available"), len([x for x in st['ledger'] if x['memberId'] == pool[i]['id']])) for i, k in enumerate(keys)}
        check(all(fz2[k]['ok'] for k in keys) and all(next(d for d in st['deletions'] if d['id'] == 'dl-' + k)['status'] == 'closed' for k in keys), 'DV7 [MUT] final closure succeeds after settlement')
        check(all(after[k][0] == before[k][0] and after[k][1] == before[k][1] for k in keys), f'DV8 [LOGIC] financial entitlement and the ledger are preserved — nothing forfeited, donated, transferred, expired or paid out ({before} → {after})')
        check(len([a for a in st['audit'] if a['action'].startswith('قفل دخول حساب')]) >= 5 and len([a for a in st['audit'] if a['action'].startswith('إغلاق نهائي')]) >= 5, 'DV9 [LOGIC] audit history keeps both steps (access disabled, final closure) for every account')
        # suspension is separate and keeps the balance; graduation keeps the balance
        sm = pool[5]['id']; b0 = await ev(f"return window.__tokenFin.walletCheck(s,'{sm}').available")
        rsu = await act(f"st.suspendAccount('{sm}', 'إيقاف مؤقت للاختبار')"); st = await state()
        b1 = await ev(f"return window.__tokenFin.walletCheck(s,'{sm}').available"); m5 = next(m for m in st['members'] if m['id'] == sm)
        gm = next(m['id'] for m in st['members'] if m['classId'] == 'c6' and m.get('active', True) and m['id'] not in busy and m['id'] not in q2)
        g0 = await ev(f"return window.__tokenFin.walletCheck(s,'{gm}').available")
        rg = await act(f"st.graduateMembers(['{gm}'], '{TD}', 'تخرج للاختبار')"); g1b = await ev(f"return window.__tokenFin.walletCheck(s,'{gm}').available")
        check(rsu['ok'] and b0 == b1 and not any(d['memberId'] == sm for d in st['deletions']) and rg['ok'] and g0 == g1b, f'DV10 [MUT] suspension is separate from closure and keeps the balance; graduation keeps the balance ({b0}/{b1}, {g0}/{g1b})')
        await edit(f"s.deletions.push({{id:'dl-req',memberId:'{gm}',by:'a1',at:'{TD}T08:00',reason:'x',status:'requested'}})")
        await go('k-accounts', 1000); await pg.fill('input[type=search], #ac-q', '') if await pg.locator('#ac-q').count() else None; t = await body()
        await go('k-accounts--del', 900); t2 = await body()
        check('موقوف' in t + t2 and 'طلب إغلاق' in t + t2 and 'مقفول' in t + t2 and 'التسوية' in t + t2, 'DV11 [UI] suspension, closure request, settlement pending and closed are shown as distinct states')

        # ================= PM / JS / VD =================
        await go('k-perms--s4a', 1000); ov0 = next(x for x in (await state())['staff'] if x['id'] == 's4a').get('overrides')
        await pg.get_by_role('button', name='بسيط', exact=True).click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='متقدم', exact=True).click(); await pg.wait_for_timeout(800)
        ov1 = next(x for x in (await state())['staff'] if x['id'] == 's4a').get('overrides')
        check(ov0 == ov1, 'PM1 [UI] switching between simple and advanced modes never modifies existing permissions (§254)')
        await edit("const g=s.staff.find(x=>x.id==='g1');g.overrides=[...(g.overrides||[]),{perm:'export.data',mode:'deny',by:'g1',at:'',reason:'اختبار §255'}]")
        j1 = await act("st.logExport('members', 3, false, 'json')")
        await edit("const g=s.staff.find(x=>x.id==='g1');g.overrides=(g.overrides||[]).filter(o=>o.reason!=='اختبار §255');g.overrides.push({perm:'export.sensitive',mode:'deny',by:'g1',at:'',reason:'اختبار §255 حساس'})")
        j2 = await act("st.logExport('members', 3, true, 'json')"); j3 = await act("st.logExport('members', 3, false, 'json')")
        await edit("const g=s.staff.find(x=>x.id==='g1');g.overrides=(g.overrides||[]).filter(o=>!String(o.reason).startsWith('اختبار §255'))")
        check(not j1['ok'] and not j2['ok'] and j3['ok'], f"JS1 [MUT] data.import alone does not bypass export permissions; sensitive fields in JSON need the sensitive-export permission ({j1['msg']} / {j2['msg']})")
        js = await ev("const f=O.DATASETS.members.fields.map(x=>x.id);return JSON.stringify(O.buildExport(s,'members',{},f))")
        check(not any(k in (js or '') for k in ('"password"', 'Pv1', 'tkold141', '"token"')), 'JS2 [LOGIC] technical exports never contain passwords, hashes or activation secrets')
        vq = {'id': 'vq141', 'text': 'كمّل الآية (تجريبي 0.14.1)', 'type': 'verse', 'options': [], 'correct': [], 'accepted': ['كلمة'], 'score': 1, 'category': 'آيات', 'verse': {'sourceId': 'src-demo', 'book': 'يوحنا', 'chapter': 1, 'verse': '1', 'prompt': 'نص تجريبي ___ للعرض بس', 'reviewedBy': 'p1'}}
        await edit(f"s.questions.push({json.dumps(vq, ensure_ascii=False)})")
        vd = await ev("const q=s.questions.find(x=>x.id==='vq141');return {d:QT.verseDraftReasons(q),p:QT.publishIssues(q)}")
        await edit("const q=s.questions.find(x=>x.id==='vq141');q.verse.chapter=0")
        vd2 = await ev("const q=s.questions.find(x=>x.id==='vq141');return QT.verseDraftReasons(q)")
        pool_ids = await ev("const r=SC.practicePool?SC.practicePool(s):null;return r&&r.map(q=>q.id)")
        await login('marina'); await go('m-practice', 900); tpr = await body()
        check('المصدر لسه مش معتمد' in vd['d'] and 'حقوق الاستخدام لسه ما اتأكدتش' in vd['d'] and 'الإجابات لسه ما اتراجعتش' not in vd['d'] and vd['p'] and 'المرجع ناقص أو غلط' in vd2 and 'كمّل الآية (تجريبي 0.14.1)' not in tpr and (pool_ids is None or 'vq141' not in pool_ids), f"VD1 [LOGIC] a reviewed verse question stays a draft until the source is approved, the reference is valid and usage rights are confirmed; it never reaches practice ({vd})")

        # ================= RV — role review centre (§260) =================
        await go('x-demo', 1000); t = await body()
        roles = ['أمين عام الخدمة', 'أمين أسرة', 'أمين فصل (اختياري)', 'أمين الخدام (اختياري)', 'خادم', 'مخدوم', 'مسؤول المسابقات المفوَّض', 'مسؤول التحصيل المفوَّض']
        check('مراجعة الأدوار §260' in t and all('مراجعة دور: ' + r in t for r in roles), 'RV1 [UI] an Arabic review centre lists every role of §260')
        homes = {'general': 'a-home', 'admin': 'a-home', 'marian': 's-home', 'michael': 's-home', 'bola': 's-home', 'marina': 'm-home', 'peter': 'c-home', 'mariam': 's-home'}
        bad_roles = []
        for u, h in homes.items():
            n0 = len(errs); await login(u); await go(h, 900); tx = await body()
            if len(errs) > n0 or len(tx.strip()) < 40: bad_roles.append(u)
        check(not bad_roles, f'RV2 [UI] every role signs in and its home screen renders without errors {bad_roles}')

        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / 'accept_v141.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

def CN_state(st, pid, scope, cat):
    l = [e for e in st.get('consents', []) if e['personId'] == pid and e['scope'] == scope and cat in e['cats']]
    return l[-1]['state'] if l else 'not_recorded'

asyncio.run(main())

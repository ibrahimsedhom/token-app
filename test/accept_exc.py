"""TOKEN 0.8.0 member-exception acceptance suite (X0-X34). [UI] = through the interface, [LOGIC] = real engine code in the browser or state inspection."""
import asyncio, json, datetime
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label, flush=True)
TODAY = datetime.date.today()
D = lambda k: (TODAY+datetime.timedelta(days=k)).isoformat()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':400,'height':860}); pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=800): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u):
            await edit("s.prefs.loggedIn=false")
            await pg.fill('#un',u); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        def bal(st, mid): return sum(t['amount'] for t in st['ledger'] if t['memberId']==mid)
        async def decide(mid, eid, patch=''):
            return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));{"+patch+"};const m=s.members.find(x=>x.id==='"+mid+"');const e=s.events.find(x=>x.id==='"+eid+"');return window.__tokenExc.decide(s,m,e,(d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16))(new Date()))})()")
        async def toasts(): return ' | '.join(await pg.locator('.toast').all_inner_texts())

        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        if await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').click()
        await pg.fill('#un','kyrillos'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)

        # ---------- X0 migration from 0.7.0 data ----------
        await pg.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));delete s.exceptions;delete s.excReasons;s.version=6;s.members[0].name='اسم بعد التعديل';localStorage.setItem('token-demo-v6',JSON.stringify(s));localStorage.removeItem('token-demo-v10')})()""")
        await pg.reload(); await pg.wait_for_timeout(1800)
        st = await state()
        check(st['version']==10 and st['members'][0]['name']=='اسم بعد التعديل' and len(st['excReasons'])>=8 and isinstance(st['exceptions'], list) and any(n['id']=='mig7' for n in st['notices']), 'X0 [LOGIC] 0.7.0 data migrated without reset; exceptions module added')
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1700)
        if await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').click()
        await pg.fill('#un','kyrillos'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        st0 = await state(); kbal0 = bal(st0, 'kyr'); led0 = len(st0['ledger']); kweeks = st0['members'][[m['id'] for m in st0['members']].index('kyr')]['weeks']
        e1 = [e for e in st0['events'] if e['id']=='e1'][0]

        # ---------- X1 standard booking blocked with explanation ----------
        await go('m-event--e1', 1000); t = await body()
        check('حضورك' in t and 'المطلوب 60%' in t and await pg.get_by_role('button', name='احجز بالكاش بالكامل').count()==0, f'X1 [UI] standard booking blocked with a clear attendance explanation (balance {kbal0}, minimum {-(-e1["price"]*e1["minPct"]//100)})')
        dec = await decide('kyr','e1')
        check(not dec['ok'] and dec['blocker']['key']=='attendance' and not [c for c in dec['checks'] if c['key']=='tokens'][0]['ok'], 'X1 [LOGIC] decision blocks on attendance and insufficient tokens')
        check('استثناء' not in (await pg.inner_text('.scroll-area'))[:40], 'X18 [UI] member has no way to enable an exception')

        # ---------- X17/X20 servant without delegation can only request; admin rejects ----------
        await login('bola'); await go('s-member--kyr', 1000)
        sw = pg.get_by_role('switch', name='استثناء من شروط حضور الرحلات والتوكن')
        await sw.click(); await pg.wait_for_timeout(400)
        check(await pg.get_by_role('button', name='ابعت الطلب').count()==1, 'X20 [UI] servant without delegation can only request an exception')
        await pg.select_option('#ex-r', 'r-serve'); await pg.get_by_role('button', name='ابعت الطلب').click(); await pg.wait_for_timeout(900)
        st = await state(); req = [x for x in st['exceptions'] if x['memberId']=='kyr']
        check(len(req)==1 and req[0]['status']=='pending' and any(a['action']=='طلب استثناء' for a in st['audit'][:3]), 'X17 [UI] servant request created as pending and audited')
        dec = await decide('kyr','e1'); check(not dec['ok'], 'X17 [LOGIC] pending request does not change eligibility')
        await login('admin'); await go('k-exc', 900); await pg.get_by_role('button', name='طلبات').click(); await pg.wait_for_timeout(300)
        await pg.locator('.li', has_text='كيرلس ماهر').first.click(); await pg.wait_for_timeout(400)
        await pg.fill('#xd-w', 'نفعّله من الملف مباشرة'); await pg.get_by_role('button', name='رفض').click(); await pg.wait_for_timeout(900)
        st = await state(); check([x for x in st['exceptions'] if x['memberId']=='kyr'][0]['status']=='rejected', 'X17 [UI] family admin rejected the request with a reason')

        # ---------- X3 family admin enables from the profile ----------
        await go('a-member--kyr', 1000)
        await pg.get_by_role('switch', name='استثناء من شروط حضور الرحلات والتوكن').click(); await pg.wait_for_timeout(400)
        save = pg.get_by_role('button', name='فعّل الاستثناء')
        check(await save.is_disabled() and 'اختار السبب' in await body(), 'X3 [UI] reason is mandatory')
        await pg.select_option('#ex-r', 'r-serve')
        check('0 توكن + 450 جنيه كاش' in await body(), 'X3 [UI] preview shows the resulting booking (0 tokens + full cash)')
        await save.click(); await pg.wait_for_timeout(1000)
        st = await state(); xk = [x for x in st['exceptions'] if x['memberId']=='kyr' and x['status']=='active']
        check(len(xk)==1 and xk[0]['attendance'] and xk[0]['tokens'] and xk[0]['fullCash'] and xk[0]['duration']=='year' and xk[0]['approvedBy']=='a1', 'X3 [UI] family admin enabled the exception (service year) from the member profile')
        check(any(a['action']=='إنشاء استثناء' for a in st['audit'][:3]), 'X3 [LOGIC] creation audited with actor and values')
        check(len(st['ledger'])==led0 and [m for m in st['members'] if m['id']=='kyr'][0]['weeks']==kweeks, 'X4 [LOGIC] no attendance or tokens fabricated by the exception')
        n = [n for n in st['notices'] if n['to']=='kyr'][0]
        check('اجتماع' not in n['body'] and 'اجتماع' not in n['title'], 'X30 [LOGIC] member notification carries no reason')

        # ---------- X5-X9 exempt booking ----------
        await login('kyrillos'); await go('m-event--e1', 1000); t = await body()
        check('تقدر تشترك في الرحلة دي بالدفع كاش بالكامل' in t and 'اجتماع' not in t, 'X5 [UI] exception detected automatically; friendly message, no reason shown')
        await pg.get_by_role('button', name='احجز بالكاش بالكامل').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('alertdialog').get_by_role('button', name='أكّد الحجز').click(); await pg.wait_for_timeout(1300)
        st = await state(); bk = [x for x in st['bookings'] if x['memberId']=='kyr' and x['eventId']=='e1'][0]; d = bk.get('decision', {})
        check(bk['tokens']==0 and bk['cashDue']==450 and bk['status']=='pending_payment', f"X6 [UI] booked with 0 tokens and 100% cash ({bk['tokens']} / {bk['cashDue']}, {bk['status']})")
        check(d.get('exceptionId')==xk[0]['id'] and d.get('exceptionVersion')==1 and d.get('attendanceExempt') and d.get('tokenExempt') and d.get('eventMin')==113 and d.get('effectiveMin')==0 and d.get('at'), 'X21 [LOGIC] eligibility decision snapshot stored on the booking')
        check(bal(st,'kyr')==kbal0, 'X7 [LOGIC] no tokens deducted from the exempted member')
        check(any(a['action']=='استثناء اتطبق على حجز' for a in st['audit'][:3]), 'X21 [LOGIC] application to booking audited')
        await go('m-event--e1', 900)
        check('حجزك' in await body() and await pg.get_by_role('button', name='احجز بالكاش بالكامل').count()==0, 'X15 [UI] duplicate booking prevented')
        # ---------- X14 payment approval still required ----------
        await login('bola'); await go('s-approvals', 1200); t = await body()
        card = pg.locator('.card', has_text='كيرلس ماهر').first
        check('اشتراك كاش بالكامل' in await card.inner_text() and 'اجتماع' not in await card.inner_text(), 'X14/X30 [UI] collector gets the task, labelled full-cash, without the reason')
        await card.get_by_role('button', name='اعتمد').click(); await pg.wait_for_timeout(1000)
        st = await state(); bk = [x for x in st['bookings'] if x['memberId']=='kyr' and x['eventId']=='e1'][0]
        check(bk['approval']=='approved' and bk['status']=='pending_payment', 'X14 [LOGIC] approved booking is not treated as paid')
        await go('s-bookings', 1200); await pg.locator('.li', has_text='كيرلس ماهر').get_by_role('button', name='استلمت كاش').first.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='الباقي كله').click(); await pg.get_by_role('button', name='سجّل 450 جنيه').click(); await pg.wait_for_timeout(900)
        st = await state(); bk = [x for x in st['bookings'] if x['memberId']=='kyr' and x['eventId']=='e1'][0]
        check(bk['status']=='confirmed' and bk['cashPaid']==450, 'X14 [UI] confirmed only after the cash payment was recorded')

        # ---------- X8/X9 zero balance with and without exception ----------
        await edit("s.members.push({id:'z1',name:'مينا صفر',gender:'m',classId:'c3',hue:40,weeks:[0,0,0,0,0,0,0,0,0,0,0,0,0],bibleWeek:0,username:'mina0',password:'1234',mustChange:false,active:true});s.members.push({id:'z2',name:'بيشوي صفر',gender:'m',classId:'c3',hue:80,weeks:[5,5,5,5,5,5,5,5,5,5,5,5,5],bibleWeek:0,username:'bishoy0',password:'1234',mustChange:false,active:true});s.exceptions.unshift({id:'xz1',memberId:'z1',version:1,attendance:true,tokens:true,fullCash:true,reasonId:'r-health',duration:'manual',from:'"+D(-1)+"',status:'active',by:'a1',at:'"+D(-1)+"T09:00',updatedBy:'a1',updatedAt:'"+D(-1)+"T09:00',approvedBy:'a1',history:[{at:'"+D(-1)+"T09:00',by:'a1',what:'اتفعّل'}]})")
        await login('bishoy0'); await go('m-event--e2', 1000)
        check('رصيدك 0 توكن' in await body(), 'X9 [UI] insufficient balance without exception blocks with explanation')
        await login('mina0'); await go('m-event--e2', 1000)
        check(await pg.get_by_role('button', name='احجز بالكاش بالكامل').count()==1, 'X8 [UI] zero balance with exception can book in full cash')
        await pg.get_by_role('button', name='احجز بالكاش بالكامل').click(); await pg.wait_for_timeout(300); await pg.get_by_role('alertdialog').get_by_role('button', name='أكّد الحجز').click(); await pg.wait_for_timeout(1200)
        st = await state(); zb = [x for x in st['bookings'] if x['memberId']=='z1' and x['eventId']=='e2']
        check(len(zb)==1 and zb[0]['tokens']==0 and zb[0]['cashDue']==900, 'X8 [UI] zero-balance member booked with 0 tokens')

        # ---------- X30 sensitive reason privacy ----------
        await login('bola'); await go('s-member--z1', 1000); t = await body()
        check('سبب خاص (مخفي)' in t and 'ظروف صحية' not in t, 'X30 [UI] sensitive reason hidden from the class servant')
        await login('admin'); await go('a-member--z1', 1000)
        check('ظروف صحية' in await body(), 'X30 [UI] family admin sees the sensitive reason')

        # ---------- X23 revoke flags pending booking; X22 confirmed booking intact ----------
        await go('k-exc', 900); await pg.locator('.li', has_text='مينا صفر').first.click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='إلغاء', exact=True).click(); await pg.wait_for_timeout(300)
        await pg.fill('#rv-w', 'رجع يحضر الاجتماع'); await pg.get_by_role('button', name='إلغاء الاستثناء').click(); await pg.wait_for_timeout(1000)
        st = await state(); zb = [x for x in st['bookings'] if x['memberId']=='z1' and x['eventId']=='e2'][0]
        check([x for x in st['exceptions'] if x['id']=='xz1'][0]['status']=='revoked' and zb.get('flag') and zb['tokens']==0 and zb['decision']['tokenExempt'], 'X23 [UI] revoking flags the pending booking for review without rewriting it')
        check(any(a['action']=='إلغاء استثناء' for a in st['audit'][:3]), 'X11 [LOGIC] revocation audited')
        dec = await decide('z1','e3'); check(dec['effectiveMin']>0 and not dec['tokenExempt'], 'X11 [LOGIC] after revocation, future bookings use the standard minimum')
        # ---------- X10 expired exception ----------
        await edit("s.exceptions.forEach(x=>{if(x.memberId==='kyr'&&x.status==='active'){x.duration='range';x.from='"+D(-30)+"';x.to='"+D(-1)+"'}})")
        st = await state(); xk2 = [x for x in st['exceptions'] if x['memberId']=='kyr' and x['status']=='active'][0]
        await pg.wait_for_timeout(600); st = await state()
        check(any(a['action']=='انتهاء استثناء' for a in st['audit'][:5]), 'X10 [LOGIC] expiry logged automatically (no renewal)')
        dec = await decide('kyr','e3'); check(not dec['tokenExempt'] and dec['effectiveMin']==95, 'X10 [LOGIC] expired exception no longer applies')
        bk = [x for x in st['bookings'] if x['memberId']=='kyr' and x['eventId']=='e1'][0]
        check(bk['status']=='confirmed' and bk['decision']['tokenExempt'] and bk['tokens']==0, 'X22 [LOGIC] previously confirmed booking stays historically intact')
        await edit("s.exceptions.forEach(x=>{if(x.memberId==='kyr'&&x.status==='active'){x.duration='year';x.from='"+D(-1)+"';x.to=undefined;x.expiredLogged=false}})")

        # ---------- X12/X13/X16 limits the exception never bypasses ----------
        dec = await decide('kyr','e3', "const e=s.events.find(x=>x.id==='e3');e.capacity=s.bookings.filter(b=>b.eventId==='e3'&&['pending_payment','partially_paid','confirmed','attended'].includes(b.status)).length;e.quota.on=false")
        check(dec['waitlist'] and dec['tokenExempt'], 'X12 [LOGIC] full capacity still applies (waiting list) despite the exception')
        await edit("const e=s.events.find(x=>x.id==='e3');e.capacity=s.bookings.filter(b=>b.eventId==='e3'&&['pending_payment','partially_paid','confirmed','attended'].includes(b.status)).length;e.quota.on=false")
        await login('kyrillos'); await go('m-event--e3', 1000)
        check(await pg.get_by_role('button', name='انضم لقايمة الانتظار').count()==1, 'X12 [UI] exempt member gets the waiting list when the event is full')
        dec = await decide('kyr','e3', "const e=s.events.find(x=>x.id==='e3');e.deadline='"+D(-1)+"T23:59'")
        check(not dec['ok'] and dec['blocker']['key']=='window', 'X13 [LOGIC] registration deadline still applies')
        dec = await decide('kyr','e3', "s.members.find(x=>x.id==='kyr').active=false")
        check(not dec['ok'] and dec['blocker']['key']=='account', 'X16 [LOGIC] account suspension still applies')
        dec = await decide('kyr','e3', "s.events.find(x=>x.id==='e3').familyId='fs'")
        check(not dec['ok'] and dec['blocker']['key']=='org', 'X16 [LOGIC] organizational access still applies')
        # ---------- X32/X33 multiple and event-specific exceptions ----------
        dec = await decide('z2','e1', "s.exceptions.push({id:'m1',memberId:'z2',version:1,attendance:true,tokens:false,fullCash:false,reasonId:'r-study',duration:'manual',from:'"+D(-1)+"',status:'active',by:'a1',at:'',updatedBy:'a1',updatedAt:'',history:[]},{id:'m2',memberId:'z2',version:1,attendance:false,tokens:true,fullCash:true,reasonId:'r-work',duration:'event',eventId:'e1',from:'"+D(-1)+"',status:'active',by:'a1',at:'',updatedBy:'a1',updatedAt:'',history:[]});s.members.find(x=>x.id==='z2').weeks=[0,0,0,0,0,0,0,0,0,0,0,0,0]")
        check(dec['ok'] and dec['attendance']['exempt'] and dec['tokenExempt'], 'X32 [LOGIC] multiple applicable exceptions combine (year attendance + event-only tokens)')
        dec = await decide('z2','e1', "s.events.find(x=>x.id==='e1').cond.exceptions.push({memberId:'z2',reason:'x'});s.members.find(x=>x.id==='z2').weeks=[0,0,0,0,0,0,0,0,0,0,0,0,0]")
        check(dec['attendance']['ok'] and dec['attendance']['byEvent'] and not dec['tokenExempt'], 'X33 [LOGIC] existing event-specific exception still works and exempts attendance only')

        # ---------- X19 cross-family ----------
        await login('primary'); await go('a-member--kyr', 1000)
        check('استثناء من شروط حضور الرحلات والتوكن' not in await body(), 'X19 [UI] other family admin cannot manage this member\'s exception')
        await go('k-exc', 900); await pg.get_by_role('button', name='الكل').click(); await pg.wait_for_timeout(300)
        check('كيرلس ماهر' not in await body(), 'X19 [UI] exception list scoped to own family')
        # ---------- X24-X26 management centre ----------
        await login('general'); await go('k-exc', 900)
        tabs = await pg.get_by_role('group', name='الحالة').inner_text() if await pg.get_by_role('group', name='الحالة').count() else await body()
        check(all(k in tabs for k in ['شغالة','بتخلص قريب','طلبات','خلصت','اتلغت']), 'X24 [UI] centre lists active, expiring, pending, expired and revoked')
        await pg.get_by_role('button', name='بتخلص قريب').click(); await pg.wait_for_timeout(300)
        st = await state(); x2 = [x for x in st['exceptions'] if x['id']=='x2'][0]; nm2 = [m for m in st['members'] if m['id']==x2['memberId']][0]['name']
        check(nm2 in await body(), 'X24 [UI] expiring exception shown with reminder state')
        await pg.locator('.li', has_text=nm2).first.click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='تمديد').click(); await pg.wait_for_timeout(300); await pg.fill('#xt-t', D(70)); await pg.get_by_role('button', name='مدّ', exact=True).click(); await pg.wait_for_timeout(900)
        st = await state(); x2 = [x for x in st['exceptions'] if x['id']=='x2'][0]
        check(x2['to']==D(70) and x2['version']==3 and x2['history'][0]['what']=='اتمدّ', 'X25 [UI] extension recorded with old/new values and version')
        await pg.get_by_role('button', name='استثناءات بالجملة').click(); await pg.wait_for_timeout(400)
        await pg.select_option('select[aria-label="الفصل"] >> nth=-1', 'c9') if False else None
        dlg = pg.locator('.sheet').last if await pg.locator('.sheet').count() else pg
        await dlg.locator('select[aria-label="الفصل"]').select_option('c9'); await pg.wait_for_timeout(300)
        boxes = dlg.locator('input[type=checkbox]:not([disabled])')
        await boxes.nth(0).check(); await boxes.nth(1).check()
        n0 = len(st['exceptions'])
        await dlg.get_by_role('button', name='معاينة (2)').click(); await pg.wait_for_timeout(200)
        check('هيتفعّل 2 استثناء' in await body(), 'X26 [UI] bulk preview before confirmation')
        await dlg.get_by_role('button', name='تأكيد').click(); await pg.wait_for_timeout(900)
        st = await state(); check(len(st['exceptions'])==n0+2 and any(a['action']=='استثناءات بالجملة' for a in st['audit'][:3]), 'X26 [UI] bulk exceptions applied and audited')
        # ---------- X27/X28 settings and reasons ----------
        await go('k-exc-set', 900)
        await pg.get_by_role('switch', name='استثناء من أقل نسبة توكن').click(); await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(900)
        st = await state(); check(st['config']['exc']['allowTokens'] is False, 'X27 [UI] church setting saved')
        dec = await decide('kyr','e3'); check(not dec['tokenExempt'] and dec['effectiveMin']==95 and dec['attendance']['ok'], 'X27 [LOGIC] disabling the token exemption changes actual booking behaviour (attendance exemption kept)')
        await pg.get_by_role('switch', name='استثناء من أقل نسبة توكن').click(); await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(900)
        await pg.fill('input[aria-label="سبب جديد"]', 'ظروف خدمة كشافة'); await pg.get_by_role('button', name='ضيف').click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='إيقاف ظروف العمل').click(); await pg.wait_for_timeout(500)
        st = await state(); check(any(r['label']=='ظروف خدمة كشافة' for r in st['excReasons']) and not [r for r in st['excReasons'] if r['id']=='r-work'][0]['active'], 'X28 [UI] reasons added and deactivated by the General Admin')
        await login('admin'); await go('k-exc-set', 900)
        check(await pg.get_by_role('button', name='احفظ', exact=True).count()==0 and await pg.get_by_role('button', name='ضيف').count()==0, 'X27 [UI] family admin cannot change church policy or reasons')
        await pg.get_by_role('switch', name='اعتماد إجباري أسرة إعدادي').click(); await pg.wait_for_timeout(700)
        st = await state(); check(st['config']['exc']['familyApproval'].get('fe') is True, 'X27 [UI] family admin can tighten approval for own family only')
        # ---------- X29 reports ----------
        await go('a-reports', 1200); await pg.get_by_role('button', name='الحجوزات والاستثناءات').click(); await pg.wait_for_timeout(900)
        t = await body()
        check('رحلة دير الأنبا بيشوي' in t and 'مش خصم ولا رحلة مجانية' in t and 'يخدم في اجتماع' not in t and 'ظروف صحية' not in t, 'X29 [UI] report separates exception bookings, shows real cash obligations, no reasons')
        # ---------- X31 graduation ----------
        await login('general'); await go('a-promote', 900)
        await pg.get_by_role('button', name='تخرّج آخر سنة (من غير فصل جديد)').click(); await pg.wait_for_timeout(400)
        await pg.locator('select[aria-label="الفصل"]').last.select_option('c12'); await pg.wait_for_timeout(200)
        st = await state(); g1 = [m for m in st['members'] if m['classId']=='c12' and m['active']][0]; gb = bal(st, g1['id'])
        await pg.get_by_role('checkbox', name='تخرّج '+g1['name']).check(); await pg.fill('#gr-r', 'خلص تانية ثانوي ومفيش أسرة شباب'); await pg.get_by_role('button', name='سجّل 1 متخرّج').click(); await pg.wait_for_timeout(900)
        st = await state(); g = [m for m in st['members'] if m['id']==g1['id']][0]
        check(g.get('graduated') and g['active'] and bal(st, g['id'])==gb and any(h['kind']=='graduate' and h['personId']==g['id'] for h in st['orgHistory']), 'X31 [UI] graduation keeps account, tokens and history; no payout')
        # ---------- X34 ledger integrity ----------
        st = await state()
        check(not any(t['memberId'] in ('kyr','z1') and t['kind']=='earn' and t['at']>=TODAY.isoformat() for t in st['ledger']), 'X34 [LOGIC] no token rewards created for exempted members')
        check(not errs, f'X-ALL [UI] no page errors ({errs[:2]})')
        await b.close()
    print(f"\n{len(ok)} passed, {len(bad)} failed", bad)
asyncio.run(main())

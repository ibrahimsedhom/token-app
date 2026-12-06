"""TOKEN 0.10.0 Phase A acceptance: individual permissions (P), attendance sessions (S), versioned token rules (T),
settlement authority (R), voluntary tokens (V), registration default (G), migration (M).
[UI] = through the interface, [LOGIC] = real engine code in the browser or state inspection."""
import asyncio, datetime
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label, flush=True)
TD=datetime.date.today()
def D(n): return (TD+datetime.timedelta(days=n)).isoformat()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':400,'height':860}); pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u, pw='1234'):
            await edit("s.prefs.loggedIn=false;s.prefs.onboarded=true")
            if await pg.locator('#un').count()==0 and await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').first.click(); await pg.wait_for_timeout(300)
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        async def hook(expr): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));const P=window.__tokenPA;const O=window.__tokenOrg;const today='"+TD.isoformat()+"T12:00';return "+expr+"})()")
        async def sheet_btn(name): await pg.get_by_role('button', name=name).last.click()
        def bal(st, mid): return sum(t['amount'] for t in st['ledger'] if t['memberId']==mid)

        # ---------- M1 migration 0.9.0 → 0.10.0 ----------
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        await pg.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));delete s.tokenRules;s.version=8;s.config.values.meeting=13;s.members[2].name='اسم 0.9 معدّل';s.perms.admin=s.perms.admin.filter(p=>p!=='rules.family');localStorage.setItem('token-demo-v8',JSON.stringify(s));localStorage.removeItem('token-demo-v10')})()""")
        await pg.reload(); await pg.wait_for_timeout(1800)
        st = await state()
        rm = [r for r in st['tokenRules'] if r['key']=='meeting']
        check(st['version']==10 and st['members'][2]['name']=='اسم 0.9 معدّل' and rm and rm[0]['amount']==13 and 'rules.family' in st['perms']['admin'], 'M1 [LOGIC] 0.9.0 data migrated without reset; rules built from the reviewer\'s own values')
        check(any(n.get('id')=='mig9' for n in st['notices']), 'M1 [LOGIC] migration notice written')
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1700)
        st = await state()

        # ---------- T1 baseline rules ----------
        acts = await hook("Object.keys(s.config.values).length")
        check(len(st['tokenRules'])==acts and all(r['version']==1 and r['status']=='active' and r['amount']==st['config']['values'][r['key']] for r in st['tokenRules']), 'T1 [LOGIC] original rules seeded as version 1 with the original values')

        # ---------- G1 registration default ----------
        g = await hook("O.structOf(s,'no-such-family').regApproval")
        check(g=='approval', 'G1 [LOGIC] registration approval is the default for families without a custom setting')

        # ---------- P individual permissions ----------
        # 0.11: resource-scoped authorization — a family admin's individual overrides are always scoped to his family ('fe');
        # the hooks pass that scope explicitly (the UI defaults to his only family)
        await login('admin')  # a1 family admin (إعدادي)
        await go('k-perms', 1000); txt = await body()
        check('مريم' in txt, 'P1 [UI] family admin sees servants of his family in «صلاحيات الأفراد»')
        out_names = await hook("s.staff.filter(x=>x.active&&x.role==='servant'&&x.classId==='c9').map(x=>x.name)")
        check(all(n not in txt for n in out_names), 'P2 [UI] servants of other families are not listed (no cross-family access)')
        # pick a non-protected permission a1 has and mariam lacks
        pick = await hook("(()=>{const a=P.effective(s,'a1',today), m=P.effective(s,'s4a',today);const f=a.find(e=>e.on&&!e.protected&&!m.find(x=>x.perm===e.perm).on&&!P.overrideBlock(s,'a1','s4a',e.perm,'allow','fe'));return f&&[f.perm,f.label]})()")
        check(bool(pick), 'P3 [LOGIC] found a permission the family admin may delegate')
        await go('k-perms--s4a', 1000)
        # 0.14 — PO decision D60: family admins open in «بسيط» by default; individual permissions are edited in «متقدم»
        await pg.get_by_role('button', name='متقدم', exact=True).click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='صلاحية '+pick[1]).click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='سماح', exact=True).last.click(); await pg.wait_for_timeout(200)
        pv = await body()
        check('قبل: ممنوع' in pv.replace('\n',' ') and 'بعد: مسموح' in pv.replace('\n',' '), 'P4 [UI] before/after preview shown before saving')
        await pg.fill('#ov-w','تغطية أثناء سفر أمين الفصل'); await sheet_btn('احفظ الصلاحية'); await pg.wait_for_timeout(1200)
        st = await state(); ov = [o for o in next(x for x in st['staff'] if x['id']=='s4a').get('overrides',[]) if o['perm']==pick[0]]
        check(ov and ov[0]['mode']=='allow' and ov[0]['by']=='a1', 'P5 [UI] individual ALLOW saved on the account')
        check(any(a['action']=='صلاحية فردية' and 'قبل: ممنوع' in a['detail'] and 'بعد: مسموح' in a['detail'] for a in st['audit'][:3]), 'P6 [LOGIC] audit records before/after and reason')
        e = await hook(f"P.effective(s,'s4a',today).find(e=>e.perm==='{pick[0]}')")
        check(e['on'] and e['by']['kind']=='allow', 'P7 [LOGIC] effective permission explains the source (individual allow)')
        # deny a role permission (not locked, not protected)
        dn = await hook("(()=>{const m=P.effective(s,'s4a',today);const f=m.find(e=>e.on&&e.by&&e.by.kind==='role'&&!e.protected&&!P.overrideBlock(s,'a1','s4a',e.perm,'deny','fe'));return f&&[f.perm,f.label]})()")
        await pg.get_by_role('button', name='صلاحية '+dn[1]).click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='منع', exact=True).last.click(); await pg.wait_for_timeout(200)
        await pg.fill('#ov-u', D(10)); await pg.fill('#ov-w','إيقاف مؤقت لحين المراجعة'); await sheet_btn('احفظ الصلاحية'); await pg.wait_for_timeout(1200)
        e = await hook(f"P.effective(s,'s4a',today).find(e=>e.perm==='{dn[0]}')")
        check(not e['on'] and e['by']['kind']=='deny' and e['by']['until']==D(10), 'P8 [UI] temporary DENY with expiry overrides the role permission')
        # deny over allow for same user via responsibility: a responsibility gives it, deny still wins
        both = await hook("(()=>{const x=JSON.parse(JSON.stringify(s));const u=x.staff.find(y=>y.id==='s4a');u.resp=['competitions'];u.overrides=[{perm:'comp.manage',mode:'deny',by:'g1',at:'',reason:'x'}];return P.effective(x,'s4a',today).find(e=>e.perm==='comp.manage')})()")
        check(not both['on'] and len(both['sources'])>=2, 'P9 [LOGIC] DENY beats a responsibility that allows (deterministic precedence)')
        lk = await hook("P.overrideBlock(s,'a1','s4a','members.class','deny','fe')")
        check(lk and 'أساسية' in lk, 'P10 [LOGIC] locked role permission cannot be denied')
        pr = await hook("P.overrideBlock(s,'a1','s4a','withdraw.approve','allow','fe')")
        prg = await hook("P.overrideBlock(s,'g1','s4a','withdraw.approve','allow')")
        check(pr and 'محمية' in pr and prg is None, 'P11 [LOGIC] protected financial permission only by the General Admin')
        se = await hook("P.overrideBlock(s,'a1','a1','events.manage','allow','fe')")
        check(se and 'بنفسك' in se, 'P12 [LOGIC] self-escalation refused')
        cf = await hook("P.overrideBlock(s,'a1',s.staff.find(x=>x.role==='servant'&&x.classId==='c9').id,'reports.view','allow','fe')")
        check(cf and 'أسرتك' in cf, 'P13 [LOGIC] cross-family change refused')
        dl = await hook("(()=>{const a=P.effective(s,'a1',today);const f=a.find(e=>!e.on&&!e.protected);return f?P.overrideBlock(s,'a1','s4a',f.perm,'allow','fe'):'none'})()")
        check(dl and ('مش عندك' in dl or dl=='none'), 'P14 [LOGIC] delegation beyond own authority refused')
        lg = await hook("(()=>{const x=JSON.parse(JSON.stringify(s));x.staff.find(y=>y.id==='a2').general=true;return P.overrideBlock(x,'a2','g1','perms.manage','deny')})()")
        check(bool(lg), 'P15 [LOGIC] the General Admin\'s permission management can\'t be removed (last-admin protection)')
        await login('general')
        await go('k-perms', 1000); txt = await body()
        check('أ. ' in txt or 'أمين' in txt, 'P16 [UI] General Admin can manage family admins too')
        # expiry: an override that ended returns to inherited
        await edit(f"s.staff.find(x=>x.id==='s4a').overrides.find(o=>o.perm==='{dn[0]}').until='{D(-1)}'")
        e = await hook(f"P.effective(s,'s4a',today).find(e=>e.perm==='{dn[0]}')")
        await go('k-perms--s4a', 1000)
        check(e['on'] and 'تخصيصات انتهت' in await body(), 'P17 [UI] expired override ignored and listed as ended')
        # runtime enforcement: deny attendance.scan for mariam → the attendance screen is refused
        await edit("s.staff.find(x=>x.id==='s4a').overrides.push({perm:'attendance.scan',mode:'deny',by:'g1',at:'',reason:'اختبار'})")
        await login('mariam'); await go('s-attend', 1000)
        t1 = await body()
        await edit("const u=s.staff.find(x=>x.id==='s4a');u.overrides=u.overrides.filter(o=>o.perm!=='attendance.scan')")
        await go('s-attend', 1000); t2 = await body()
        check(t1 != t2 and 'تسجيل يدوي' in t2 and 'تسجيل يدوي' not in t1, 'P18 [UI] a denied permission is enforced on the screen, and restored when back to inherited')

        # ---------- T rules applied to reward transactions ----------
        st = await state()
        done = {a['memberId'] for a in st['attendance'] if a['sessionId']=='open-c4'}
        cand = [m['id'] for m in st['members'] if m['classId']=='c4' and m['active'] and m['id'] not in done]
        await pg.get_by_role('button', name='تسجيل يدوي').click(); await pg.wait_for_timeout(400)
        await pg.locator('.sheet select, [role=dialog] select').first.select_option(cand[0]); await pg.wait_for_timeout(200)
        await pg.locator('button', has_text='سجّل').last.click(); await pg.wait_for_timeout(1200)
        st = await state(); a = [x for x in st['attendance'] if x['sessionId']=='open-c4' and x['memberId']==cand[0]][0]
        tx = next(t for t in st['ledger'] if t['id']==a['txId'])
        check(tx['ruleId']=='tr-'+tx['item'] and tx['ruleVersion']==1, 'T2 [UI] reward transaction stores the rule and version used')
        key = tx['item']
        await login('general'); await go('k-rules--tr-'+key, 1000)
        await pg.get_by_role('button', name='تعديل (إصدار جديد)').click(); await pg.wait_for_timeout(300)
        await pg.fill('#rf-a','17'); await pg.fill('#rf-why','زيادة تشجيعية بقرار الخدمة'); await sheet_btn('احفظ إصدار جديد'); await pg.wait_for_timeout(1200)
        st = await state(); old = next(r for r in st['tokenRules'] if r['id']=='tr-'+key); new = next((r for r in st['tokenRules'] if r.get('prev')=='tr-'+key), None)
        check(new and new['version']==2 and new['amount']==17 and new['from']==TD.isoformat() and old['to']==D(-1), 'T3 [UI] value change creates version 2 from today; version 1 closed yesterday')
        check(next(t for t in st['ledger'] if t['id']==a['txId'])['amount']==tx['amount'], 'T4 [LOGIC] past transaction unchanged (prospective change)')
        await login('mariam'); await go('s-attend', 1000)
        await pg.get_by_role('button', name='تسجيل يدوي').click(); await pg.wait_for_timeout(400)
        await pg.locator('.sheet select, [role=dialog] select').first.select_option(cand[1]); await pg.wait_for_timeout(200)
        await pg.locator('button', has_text='سجّل').last.click(); await pg.wait_for_timeout(1200)
        st = await state(); a2 = [x for x in st['attendance'] if x['sessionId']=='open-c4' and x['memberId']==cand[1]][0]
        tx2 = next(t for t in st['ledger'] if t['id']==a2['txId'])
        check(tx2['amount']==17 and tx2['ruleVersion']==2 and tx2['ruleId']==new['id'], 'T5 [UI] next reward uses version 2 and records it')
        past = await hook(f"P.amountFor(s,'{key}','c4','{D(-3)}T18:00')")
        check(past['amount']==tx['amount'] and past['rule']['version']==1, 'T6 [LOGIC] a past date still resolves to version 1 (for corrections and history)')
        # conflict
        await login('general'); await go('k-rules', 1000)
        await pg.get_by_role('button', name='قاعدة جديدة').click(); await pg.wait_for_timeout(300)
        await pg.select_option('#rf-k', key); await pg.fill('#rf-a','30'); await pg.fill('#rf-why','تجربة تعارض'); await sheet_btn('احفظ القاعدة'); await pg.wait_for_timeout(1200)
        st2 = await state()
        check(len(st2['tokenRules'])==len(st['tokenRules']), 'T7 [UI] conflicting active rule for the same scope and dates is refused')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # family rule overrides church-wide for that family only
        await go('k-rules', 800); await pg.get_by_role('button', name='قاعدة جديدة').click(); await pg.wait_for_timeout(300)
        await pg.select_option('#rf-k', 'liturgy'); await pg.fill('#rf-a','12'); await pg.select_option('#rf-f','fe'); await pg.fill('#rf-why','قاعدة خاصة بإعدادي'); await sheet_btn('احفظ القاعدة'); await pg.wait_for_timeout(1200)
        fe = await hook("P.amountFor(s,'liturgy','c4',today).amount"); fp = await hook("P.amountFor(s,'liturgy','c9',today).amount")
        st = await state()
        check(fe==12 and fp==st['config']['values']['liturgy'], 'T8 [UI] family-specific rule applies to that family only')
        # limits
        lim = await hook("(()=>{const x=JSON.parse(JSON.stringify(s));const r=x.tokenRules.find(r=>r.key==='retreat'&&r.status==='active');r.limits={month:1};const mid=x.members.find(m=>m.classId==='c4').id;x.ledger.push({id:'zz',memberId:mid,at:today,item:'retreat',amount:5,kind:'earn',source:'',by:''});return P.limitCheck(x,mid,r,today)})()")
        check(not lim['ok'] and 'الشهر' in lim['reason'], 'T9 [LOGIC] frequency limit of a rule blocks a second award in the same month')
        # simulator and annual cap
        mid = cand[2] if len(cand)>2 else cand[0]
        ye = await hook(f"P.simulate(s,s.tokenRules.find(r=>r.id==='tr-special'),'{mid}',today).yearEarned")
        await edit(f"s.ledger.push({{id:'capx',memberId:'{mid}',at:'{TD.isoformat()}T08:00',item:'special',amount:{st['config']['annualCap']-2-ye},kind:'earn',source:'اختبار سقف',by:'g1'}})")
        await go('k-rules--tr-special', 1000); await pg.select_option('#rs-m', mid); await pg.wait_for_timeout(300)
        res = await pg.get_by_label('نتيجة المحاكي').inner_text()
        check(res.strip().startswith('2') and 'السقف السنوي' in await body(), 'T10 [UI] simulator shows the amount limited by the annual cap (~4000)')
        # deactivate the family rule → back to church-wide
        st = await state(); fr = next(r for r in st['tokenRules'] if r['key']=='liturgy' and r['families']==['fe'])
        await go('k-rules--'+fr['id'], 1000); await pg.get_by_role('button', name='أوقف').click(); await pg.wait_for_timeout(1200)
        fe2 = await hook("P.amountFor(s,'liturgy','c4',today).amount")
        check(fe2==st['config']['values']['liturgy'], 'T11 [UI] deactivating the family rule falls back to the church-wide rule')
        st = await state()
        check(not any(t['kind'] in ('transfer',) or t['item']=='transfer' for t in st['ledger']), 'T12 [LOGIC] no token transfers exist in the ledger model (1 token = 1 EGP, no transfer)')
        # family admin can't edit church-wide rules
        await login('admin'); await go('k-rules', 900); await pg.get_by_role('button', name='قاعدة جديدة').click(); await pg.wait_for_timeout(300)
        opts = await pg.locator('#rf-f option').all_inner_texts()
        check('كل الكنيسة' not in opts and all('إعدادي' in o for o in opts), 'T13 [UI] family admin can only create rules for his own family')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

        # ---------- S attendance sessions ----------
        await go('k-sessions', 900); await pg.get_by_role('button', name='جلسة جديدة').click(); await pg.wait_for_timeout(300)
        txt = await body()
        check('أسرة ابتدائي' not in txt, 'S1 [UI] only families/classes in scope are offered')
        await pg.fill('#sf-d', D(2)); await pg.fill('#sf-t','اجتماع خاص بالأسرة')
        fam = await hook("s.org.families.find(f=>f.id==='fe').name")
        await pg.get_by_label('كل '+fam).check(); await pg.wait_for_timeout(200)
        await sheet_btn('اعمل 6 جلسة') if await pg.get_by_role('button', name='اعمل 6 جلسة').count() else await pg.locator('button', has_text='جلسة').last.click()
        await pg.wait_for_timeout(1200)
        st = await state(); grp = [x for x in st['sessions'] if x['title']=='اجتماع خاص بالأسرة']
        check(len(grp)>=2 and len({x['groupId'] for x in grp})==1 and all(x['status']=='scheduled' and x['date']==D(2) for x in grp), 'S2 [UI] one session per eligible class, grouped and scheduled')
        await pg.get_by_role('button', name='جلسة جديدة').click(); await pg.wait_for_timeout(300)
        await pg.fill('#sf-d', D(2)); await pg.get_by_label('كل '+fam).check(); await pg.locator('button', has_text='جلسة').last.click(); await pg.wait_for_timeout(1200)
        st2 = await state()
        check(len([x for x in st2['sessions'] if x['date']==D(2) and x['type']=='meeting'])==len(grp), 'S3 [UI] duplicate session for the same class/day/type refused')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='مجدولة').click(); await pg.wait_for_timeout(300)
        await pg.locator('.card', has_text='اجتماع خاص بالأسرة').get_by_role('button', name='افتح').click(); await pg.wait_for_timeout(1100)
        st = await state(); check(all(x['status']=='open' for x in st['sessions'] if x['title']=='اجتماع خاص بالأسرة'), 'S4 [UI] group opened together')
        await pg.get_by_role('button', name='مفتوحة').first.click(); await pg.wait_for_timeout(300)
        await pg.locator('.card', has_text='اجتماع خاص بالأسرة').get_by_role('button', name='اقفل').click(); await pg.wait_for_timeout(1100)
        st = await state(); check(all(x['status']=='closed' for x in st['sessions'] if x['title']=='اجتماع خاص بالأسرة') and any(a['action']=='جلسة حضور' for a in st['audit'][:3]), 'S5 [UI] group closed and audited')

        # ---------- R settlement authority ----------
        mm = next(m['id'] for m in st['members'] if m['classId']=='c4')
        await edit(f"s.reconciles.push({{id:'rcx',memberId:'{mm}',amount:20,applied:0,status:'open',why:'إلغاء حضور بعد الصرف',at:'{TD.isoformat()}T10:00',by:'s4b'}})")
        await go('k-att', 1000); await pg.get_by_role('button', name='تسويات التوكن').click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='قرار التسوية').first.click(); await pg.wait_for_timeout(300)
        check(await pg.get_by_role('button', name='تنازل نهائي بقرار').count()==0 and await pg.get_by_role('button', name='اطلب تنازل من أمين عام الخدمة').count()==1, 'R1 [UI] family admin can review and request, not finally waive')
        await pg.fill('#rr-n','المخدوم صرف التوكن قبل التصحيح'); await sheet_btn('اطلب تنازل من أمين عام الخدمة'); await pg.wait_for_timeout(1100)
        st = await state(); rc = next(r for r in st['reconciles'] if r['id']=='rcx')
        check(rc['status']=='open' and rc['settleRequest']['by']=='a1' and any(n['to']=='g1' and 'تنازل' in n['title'] for n in st['notices']), 'R2 [UI] settlement request reaches the General Admin')
        await login('general')
        await pg.evaluate("location.hash='k-perms--a1'"); await pg.wait_for_timeout(1000)
        await pg.get_by_role('button', name='صلاحية التنازل النهائي عن فرق مالي (صلاحية مالية محمية)').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='سماح', exact=True).last.click(); await pg.fill('#ov-u', D(7)); await pg.fill('#ov-w','تفويض مالي مؤقت لأمين إعدادي'); await sheet_btn('احفظ الصلاحية'); await pg.wait_for_timeout(1200)
        await login('admin'); await go('k-att', 1000); await pg.get_by_role('button', name='تسويات التوكن').click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='قرار التسوية').first.click(); await pg.wait_for_timeout(300)
        await pg.fill('#rr-n','تنازل بتفويض مالي'); await sheet_btn('تنازل نهائي بقرار'); await pg.wait_for_timeout(1100)
        st = await state(); rc = next(r for r in st['reconciles'] if r['id']=='rcx')
        check(rc['status']=='resolved', 'R3 [UI] explicitly delegated financial authority (temporary allow by the General Admin) can waive')

        # ---------- V voluntary tokens for exempt members ----------
        await edit("s.exceptions=s.exceptions.filter(x=>x.memberId!=='kyr');s.exceptions.push({id:'kv1',memberId:'kyr',version:1,attendance:true,tokens:true,fullCash:true,reasonId:'r-work',duration:'manual',from:'"+D(-1)+"',status:'active',by:'a1',at:'',updatedBy:'a1',updatedAt:'',history:[]});s.config.exc={...(s.config.exc||{}),voluntaryTokens:true};s.ledger.push({id:'kvol',memberId:'kyr',at:'"+TD.isoformat()+"T08:00',item:'opening',amount:400,kind:'opening',source:'اختبار',by:'g1'})")
        await login('kyrillos'); await go('m-event--e1', 1000)
        bk = pg.get_by_role('button', name='احجز').first
        if await bk.count(): await bk.click(); await pg.wait_for_timeout(500)
        txt = await body()
        # 0.11 (§181, D6 changed): any whole amount from 0 to the maximum instead of fixed 0/100/200 chips
        check('كاش بالكامل' in txt and await pg.locator('#bk-tk').count() == 1 and 'مفيش أي خصم تلقائي' in txt, 'V1 [UI] voluntary token use offered when the policy is on: full cash or any exact whole amount')
        await edit("s.config.exc={...(s.config.exc||{}),voluntaryTokens:false}")
        await go('m-event--e1', 1000)
        bk = pg.get_by_role('button', name='احجز').first
        if await bk.count(): await bk.click(); await pg.wait_for_timeout(500)
        txt = await body()
        check(await pg.locator('#bk-tk').count() == 0 and 'كام بالتوكن' not in txt, 'V2 [UI] policy off: exempt member pays fully in cash, no token selector, no deduction')

        check(not errs, 'X1 no page errors: '+'; '.join(errs[:3]))
        await b.close()
    print(f'{len(ok)} passed, {len(bad)} failed {bad}')
asyncio.run(main())

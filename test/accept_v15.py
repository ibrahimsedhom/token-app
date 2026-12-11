"""TOKEN 0.15.0 acceptance — Super Admin & Organization Management.
IDs: SA scenarios 1–25 of the 0.15.0 specification (§18) plus SB supporting checks.
[UI] drives the interface; [LOGIC] calls the real engine in the page; [MUT] invokes the real store action as the signed-in
user and checks the saved state. Every check exercises its own area directly."""
import asyncio, datetime, json, pathlib
from playwright.async_api import async_playwright
from ui_helpers import choose
from conf import BUILD_URL, CHROME, OUT_DIR
ok = []; bad = []; results = []
def check(cond, label):
    (ok if cond else bad).append(label); results.append((label, bool(cond))); print(('PASS ' if cond else 'FAIL ') + label, flush=True)
TD = datetime.date.today().isoformat()
def D(n): return (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
KEY = 'token-demo-v10'
SNAP = "{led:s.ledger.length,sum:s.ledger.reduce((a,t)=>a+t.amount,0),comps:s.competitions.length,live:s.live.length,q:s.questions.length,att:s.attempts.length,attend:s.attendance.length,members:s.members.length,consents:(s.consents||[]).length,books:s.bookings.length}"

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
        async def ev(js): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const A=window.__tokenAuthz,OM=window.__tokenOrg15,SU=window.__tokenSuper;" + js + "})()")
        async def act(expr, w=700):
            r = await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()"); await pg.wait_for_timeout(w); return r
        async def saved(cond, timeout=6000):
            try: await pg.wait_for_function("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));return !!(" + cond + ")})()", timeout=timeout, polling=100)
            except Exception: pass
        async def unlock(username):  # test fixture: give a freshly created fictional account a known demo password
            await edit(f"(()=>{{const u=s.staff.find(x=>x.username==='{username}');u.password='1234';u.mustChange=false}})()")

        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        await login('general'); await pg.wait_for_timeout(500)
        snap0 = await ev("return " + SNAP)
        eff0 = await ev("return ['g1','a1','a2','s4a','s3a','p1'].map(id=>A.effectiveFor(s,id).filter(e=>e.on).map(e=>e.perm).sort().join(','))")

        # ================= SA1 — Super Admin sign-in =================
        await login('superadmin'); t = await body(); st = await state()
        z = next(x for x in st['staff'] if x['username'] == 'superadmin'); g = next(x for x in st['staff'] if x['username'] == 'general')
        check(st['role'] == 'super' and z['role'] == 'super' and z['name'] == 'مدير النظام' and g['role'] == 'admin' and g.get('general') and z['id'] != g['id'] and 'لوحة تحكم مدير النظام' in t and 'إجراءات سريعة' in t and 'إنشاء كنيسة' in t and 'تعيين أمين فصل' in t and 'حالة النظام والإصدارات' in t,
              'SA1 [UI] superadmin/1234 signs in to its own dashboard (counts, quick actions, alerts, recent operations, system status); separate from the General Admin account')
        kp = ['الكنائس', 'الخدمات', 'الأسر', 'الفصول', 'أمناء الخدمات', 'أمناء الأسر', 'أمناء الفصول', 'الخدام', 'المخدومين', 'حسابات نشطة', 'حسابات موقوفة', 'لسه ما اتفعّلتش']
        check(all(k in t for k in kp) and 'تنبيهات إدارية' in t and 'خدمات غير مكتملة إداريًا' in t and 'آخر العمليات' in t, 'SB1 [UI] the dashboard shows every requested indicator')

        # ================= SA2 — create a church (UI) =================
        await go('z-churches--new', 1200)
        await pg.fill('#zc-name', 'كنيسة مار مرقس'); await pg.fill('#zc-place', 'المعادي'); await pg.fill('#zc-gov', 'القاهرة'); await pg.fill('#zc-phone', '01011112222')
        await pg.get_by_role('button', name='اعمل الكنيسة').click(); await saved("(s.churches||[]).some(c=>c.name==='كنيسة مار مرقس')"); await pg.wait_for_timeout(600)
        st = await state(); ch2 = next((c for c in st['churches'] if c['name'] == 'كنيسة مار مرقس'), None); t = await body()
        dup = await act("st.saveChurch({name:'كنيسة مار مرقس',place:'المعادي'})")
        check(ch2 and ch2['status'] == 'active' and ch2['phone'] == '01011112222' and st['audit'][0]['action'] == 'كنيسة جديدة' and st['audit'][0].get('after') and not dup['ok'] and 'كنيسة مار مرقس' in t,
              f"SA2 [UI] a new church is created from the churches screen, audited with its values; a duplicate name in the same area is refused ({dup['msg']})")
        CH2 = ch2['id']

        # ================= SA3 — create a service (wizard, draft, resume, activate) =================
        await go('z-wizard--church:' + CH2, 1200)
        await pg.get_by_role('button', name='التالي').click(); await pg.wait_for_timeout(700)
        await pg.fill('#zw-name', 'خدمة ابتدائي مار مرقس'); await pg.fill('#zw-meet', 'الجمعة 5 مساءً')
        await pg.get_by_role('button', name='احفظ المسودة وكمّل بعدين').click(); await saved("(s.services||[]).some(x=>x.status==='draft'&&x.name==='خدمة ابتدائي مار مرقس')"); await pg.wait_for_timeout(500)
        st = await state(); dr = next(x for x in st['services'] if x['status'] == 'draft')
        await pg.reload(); await pg.wait_for_timeout(1500); await go('z-services', 900); t1 = await body()
        await go('z-wizard--' + dr['id'], 1200); t2 = await body()
        check('مسودات' in t1 and 'خدمة ابتدائي مار مرقس' in t1 and 'خطوة 2 من 10' in t2 and await pg.input_value('#zw-name') == 'خدمة ابتدائي مار مرقس', 'SA3a [UI] the 10-step wizard saves a draft that survives a reload and resumes at the saved step')
        draft = {'step': 9, 'structure': 'families', 'admin': {'mode': 'new', 'name': 'جرجس صبحي', 'phone': '01022223333', 'username': 'girgis'},
                 'families': [{'key': 'f1', 'name': 'أسرة القديس أثناسيوس', 'newAdmin': {'name': 'مينا نبيل', 'username': 'mina.n'}}],
                 'classes': [{'key': 'c1', 'name': 'أولى ابتدائي ولاد', 'familyKey': 'f1', 'gender': 'm', 'stage': 'ابتدائي', 'newAdmin': {'name': 'أندرو سمير', 'username': 'andrew'}}, {'key': 'c2', 'name': 'أولى ابتدائي بنات', 'familyKey': 'f1', 'gender': 'f'}],
                 'servants': [{'classKey': 'c2', 'newServant': {'name': 'مارتينا فادي', 'username': 'martina'}}], 'features': {'live': False}, 'savedAt': ''}
        bad_draft = {**draft, 'servants': [{'classKey': 'c2', 'newServant': {'name': 'مارتينا فادي', 'username': 'bola'}}]}
        await act(f"st.saveServiceDraft({{id:'{dr['id']}',churchId:'{CH2}',name:'خدمة ابتدائي مار مرقس',meetings:'الجمعة 5 مساءً',draft:{json.dumps(bad_draft, ensure_ascii=False)}}})")
        rb = await act(f"st.activateServiceDraft('{dr['id']}')")
        await act(f"st.saveServiceDraft({{id:'{dr['id']}',churchId:'{CH2}',name:'خدمة ابتدائي مار مرقس',meetings:'الجمعة 5 مساءً',draft:{json.dumps(draft, ensure_ascii=False)}}})")
        await go('z-services', 500); await go('z-wizard--' + dr['id'], 1200); t = await body()
        check(not rb['ok'] and 'مستخدم قبل كده' in rb['msg'] and 'كل البيانات سليمة' in t, f"SB2 [MUT] activation is validated first: a taken username blocks it and nothing is created ({rb['msg']})")
        await pg.get_by_role('button', name='فعّل الخدمة').click(); await saved(f"(s.services||[]).some(x=>x.id==='{dr['id']}'&&x.status==='active')"); await pg.wait_for_timeout(800)
        st = await state(); SV1 = dr['id']; sv1 = next(x for x in st['services'] if x['id'] == SV1)
        fam = next(f for f in st['org']['families'] if f.get('serviceId') == SV1 and not f.get('implicitSvc'))
        cls = [c for c in st['classes'] if c['familyId'] == fam['id']]
        byu = {x['username']: x for x in st['staff']}
        andrew = byu.get('andrew'); martina = byu.get('martina'); girgis = byu.get('girgis'); mina = byu.get('mina.n')
        check(sv1['status'] == 'active' and sv1['structure'] == 'families' and sv1.get('draft') is None and sv1['adminIds'] == [girgis['id']] and fam['adminIds'] == [mina['id']] and len(cls) == 2
              and next(c for c in cls if c['name'] == 'أولى ابتدائي ولاد')['adminId'] == andrew['id'] and any(a['classId'] == next(c for c in cls if c['name'] == 'أولى ابتدائي بنات')['id'] for a in martina['assignments'])
              and all(x['churchId'] == CH2 and x['mustChange'] for x in (girgis, mina, andrew, martina)) and sv1['features'].get('live') is False,
              'SA3 [UI] activating the wizard creates the service, its family, classes, the service/family/class admins and a servant in one step, with the chosen features')

        # ================= SA4 — create a service admin account (UI, account separate from responsibility) =================
        r = await act(f"st.saveService({{churchId:'{CH2}',name:'خدمة إعدادي مار مرقس',structure:'direct',reason:'تأسيس'}})"); SV2 = r['data']
        await go('z-admin-new', 1000)
        await pg.fill('#za-name', 'بيشوي عادل'); await pg.fill('#za-phone', '01033334444'); await pg.fill('#za-user', 'bishoy')
        await pg.select_option('#za-kind', 'service'); await pg.wait_for_timeout(200); await pg.select_option('#zt-church', CH2); await pg.wait_for_timeout(200); await pg.select_option('#zt-svc', SV2); await pg.fill('#za-reason', 'أمين خدمة إعدادي')
        await pg.get_by_role('button', name='اعمل الحساب وكلّفه').click(); await saved("s.staff.some(x=>x.username==='bishoy')"); await pg.wait_for_timeout(700)
        st = await state(); bishoy = next(x for x in st['staff'] if x['username'] == 'bishoy'); imp = next(f for f in st['org']['families'] if f.get('serviceId') == SV2 and f.get('implicitSvc')); t = await body()
        check(bishoy['role'] == 'admin' and bishoy['churchId'] == CH2 and not bishoy.get('general') and imp['adminIds'] == [bishoy['id']] and bishoy['password'] not in t and not any(i['memberId'] == bishoy['id'] and i['status'] == 'sent' for i in st['invites']) and any(a['action'] == 'حساب مسؤول جديد' and a.get('scope') for a in st['audit'][:3]),
              'SA4 [UI] a service admin account is created and assigned; the password is never shown and no message is sent automatically')

        # ================= SA5 — assign an existing service admin (UI) =================
        r = await act(f"st.createAdminAccount({{name:'كيرلس منير',username:'kirollos.m',kind:'family',target:{{familyId:'{fam['id']}'}},reason:'أمين أسرة مؤقت'}})"); kir = r['data']
        await go(f'z-assign--service:{SV2}', 1000); await choose(pg, '#zg-staff', kir); await pg.fill('#zg-reason', 'أمين خدمة إعدادي الجديد'); await pg.wait_for_timeout(500); tprev = await body()
        await pg.get_by_role('button', name='سجّل التكليف').click(); await saved(f"s.org.families.some(f=>f.serviceId==='{SV2}'&&f.implicitSvc&&f.adminIds.includes('{kir}'))"); await pg.wait_for_timeout(500)
        st = await state(); imp = next(f for f in st['org']['families'] if f.get('serviceId') == SV2 and f.get('implicitSvc')); au = st['audit'][0]
        check(imp['adminIds'] == [kir] and 'معاينة الصلاحيات قبل وبعد' in tprev and 'قبل' in tprev and 'بعد' in tprev and au['action'].startswith('تكليف') and au.get('before') and au.get('after') and au.get('reason') == 'أمين خدمة إعدادي الجديد',
              'SA5 [UI] an existing user is assigned as service admin without a duplicate account; a before/after access preview is shown and the change is audited')
        # ================= SA10 — change the service admin =================
        r = await act(f"st.assignResponsibility('{bishoy['id']}','service',{{serviceId:'{SV2}'}},{{reason:'رجوع الأمين الأصلي'}})"); st = await state()
        imp = next(f for f in st['org']['families'] if f.get('serviceId') == SV2 and f.get('implicitSvc'))
        check(r['ok'] and imp['adminIds'] == [bishoy['id']] and kir not in imp['adminIds'] and 'تكليف' in st['audit'][0]['action'], 'SA10 [MUT] changing the service admin replaces the previous one and records before/after')

        # ================= SA6 — create a family and assign its admin (UI) =================
        await go(f'z-families--new:{SV1}', 1200); await pg.fill('#zf-name', 'أسرة السيدة العذراء'); await choose(pg, '#zf-admin', kir)
        await pg.get_by_role('button', name='احفظ').last.click(); await saved("s.org.families.some(f=>f.name==='أسرة السيدة العذراء')"); await pg.wait_for_timeout(500)
        st = await state(); fam2 = next(f for f in st['org']['families'] if f['name'] == 'أسرة السيدة العذراء')
        check(fam2['serviceId'] == SV1 and fam2['adminIds'] == [kir] and not fam2.get('implicitSvc'), 'SA6 [UI] a family is created inside a service with its family admin')

        # ================= SA7 — create a class and assign its class admin =================
        await go(f'z-classes--new:fam:{fam2["id"]}', 1200); await pg.fill('#zk-name', 'تانية ابتدائي ولاد'); await pg.fill('#zk-stage', 'ابتدائي')
        await pg.get_by_role('button', name='احفظ').last.click(); await saved("s.classes.some(c=>c.name==='تانية ابتدائي ولاد')"); await pg.wait_for_timeout(800)
        st = await state(); c3 = next(c for c in st['classes'] if c['name'] == 'تانية ابتدائي ولاد')
        r = await act(f"st.assignResponsibility('{martina['id']}','class',{{classId:'{c3['id']}'}},{{reason:'أمينة الفصل'}})"); st = await state(); c3 = next(c for c in st['classes'] if c['id'] == c3['id'])
        mt = next(x for x in st['staff'] if x['id'] == martina['id']); f2 = next(f for f in st['org']['families'] if f['id'] == fam2['id'])
        check(c3['familyId'] == fam2['id'] and r['ok'] and c3['adminId'] == martina['id'] and any(a['classId'] == c3['id'] for a in mt['assignments']) and f2['structure']['classAdmins'], 'SA7 [UI] a class is created in the family and a class admin is assigned (and assigned to the class)')

        # ================= SA8 — assign a servant =================
        r = await act(f"st.createAdminAccount({{name:'فادي رأفت',username:'fadi.r',kind:'servant',target:{{classId:'{cls[0]['id']}'}},reason:'خادم'}})"); fadi = r['data']
        r2 = await act(f"st.assignResponsibility('{fadi}','servant',{{classId:'{c3['id']}'}},{{reason:'فصل إضافي',mode:'additional'}})"); st = await state(); fx = next(x for x in st['staff'] if x['id'] == fadi)
        check(r['ok'] and r2['ok'] and fx['role'] == 'servant' and {a['classId'] for a in fx['assignments']} == {cls[0]['id'], c3['id']} and any(a['kind'] == 'additional' for a in fx['assignments']), 'SA8 [MUT] a servant is assigned (primary, then an additional independent class)')

        # ================= SA9 — move a servant between two services =================
        sv2cls = await act(f"st.saveClass15({{serviceId:'{SV2}',name:'أولى إعدادي ولاد',gender:'m'}})"); C4 = sv2cls['data']
        before = await ev("return " + SNAP)
        await go(f'z-assign--transfer:{fadi}', 1000); await pg.select_option('#zg-to', C4); await pg.fill('#zg-treason', 'احتياج خدمة إعدادي'); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='نفّذ').click(); await saved(f"s.staff.find(x=>x.id==='{fadi}').classId==='{C4}'"); await pg.wait_for_timeout(500)
        st = await state(); fx = next(x for x in st['staff'] if x['id'] == fadi); after = await ev("return " + SNAP)
        live_cls = [a['classId'] for a in fx['assignments'] if not a.get('to') or a['to'] > TD]
        check(fx['classId'] == C4 and live_cls == [C4] and before == after and any(h['kind'] == 'transfer' and h['personId'] == fadi for h in st['orgHistory'][:3]), 'SA9 [UI] a servant moves from one service to another; history is kept and no attendance, ledger or competition record changes')

        # ================= SA11 / SA24 — scope isolation between churches =================
        r = await act(f"st.createAdminAccount({{name:'ماهر عزيز',username:'ga2',kind:'general',target:{{churchId:'{CH2}'}},reason:'أمين عام الكنيسة الجديدة'}})"); GA2 = r['data']
        st = await state(); ga2c = await ev(f"return [A.may(s,'{GA2}','members.all',{{memberId:'mar'}}), A.may(s,'{GA2}','members.all',{{classId:'{cls[0]['id']}'}}), A.may(s,'g1','members.all',{{classId:'{cls[0]['id']}'}}), A.may(s,'g1','members.all',{{memberId:'mar'}})]")
        await unlock('ga2'); await login('ga2'); await go('k-accounts', 1200); tacc = await body(); await go('a-service', 1200); tsvc = await body()
        e1 = await act("st.saveFamily({id:'fe',name:'أسرة إعدادي معدلة'})"); e2 = await act(f"st.setFamilyAdmin('fe','{GA2}','تجربة')"); e3 = await act("st.archiveFamily('fg', true)")
        e4 = await act("st.updateStaff('a1',{name:'تعديل من كنيسة تانية'})")
        check(ga2c == [False, True, False, True] and not e1['ok'] and not e2['ok'] and not e3['ok'] and not e4['ok'], f"SA11 [MUT] access outside the scope is refused: the new church's General Admin cannot read or change the first church, and vice versa ({e1['msg']} / {e4['msg']})")
        check('مارينا' not in tsvc and 'أ. سمير لبيب' not in tacc and 'أ. مجدي حنا' not in tacc and 'جرجس صبحي' in tacc, 'SA24 [UI] no data leaks between churches: lists, accounts and members show only the own church')
        tchip = await ev(f"return 1"); await go('a-home', 900); th = await body()
        check('كنيسة مار مرقس' in th, 'SB3 [UI] the new church\'s accounts see their own church identity')
        await login('general'); await go('k-accounts', 1200); tg = await body()
        check('جرجس صبحي' not in tg and 'ماهر عزيز' not in tg and 'مدير النظام' not in tg, 'SB4 [UI] the first church\'s General Admin no longer sees the new church\'s accounts or the Super Admin')

        # ================= SA12 — no privilege escalation =================
        await login('superadmin')
        x1 = await act("st.assignResponsibility('z1','general',{churchId:'ch1'},{reason:'تجربة'})")
        x2 = await act("st.grantSensitive('z1','عايز أشوف بيانات المخدومين')")
        await unlock('ga2'); await login('ga2')
        x3 = await act(f"st.setOverride('{GA2}','export.sensitive','allow',{{reason:'لنفسي'}})")
        x4 = await act("st.setOverride('s4a','ledger.reverse','allow',{reason:'كنيسة تانية'})")
        x5 = await act("st.setRolePerm('servant','ledger.reverse',true)")
        x6 = await act("st.createStaff({name:'محاولة مدير',role:'super'})")
        check(not any(x['ok'] for x in (x1, x2, x3, x4, x5, x6)), f"SA12 [MUT] privilege escalation is refused: self-assignment, self-granted sensitive access, own overrides, another church's staff, shared role templates, creating a Super Admin ({x1['msg']} / {x3['msg']} / {x5['msg']})")

        # ================= SA13 — the last active Super Admin cannot be disabled =================
        await login('superadmin')
        y1 = await act("st.setSuperActive('z1', false, 'تجربة')")
        y2 = await act("st.endResponsibility('" + GA2 + "',{kind:'general'},'تجربة')")
        await go('z-security', 900)
        await pg.get_by_label('اسم مدير النظام الجديد').fill('نادر سامي'); await pg.get_by_label('اسم مستخدم مدير النظام الجديد').fill('superadmin2'); await pg.get_by_label('سبب إضافة مدير النظام').fill('مدير احتياطي')
        await pg.get_by_role('button', name='أضف').click(); await saved("s.staff.some(x=>x.username==='superadmin2')"); await pg.wait_for_timeout(400)
        st = await state(); z2 = next(x for x in st['staff'] if x['username'] == 'superadmin2')['id']
        y3 = await act(f"st.setSuperActive('{z2}', false, 'تجربة')"); y4 = await act(f"st.setSuperActive('{z2}', true, 'رجوع')")
        check(not y1['ok'] and 'آخر حساب مدير نظام' in y1['msg'] and not y2['ok'] and 'آخر أمين عام' in y2['msg'] and y3['ok'] and y4['ok'], f"SA13 [UI] the last active Super Admin cannot be suspended (a second one can), and the last General Admin of a church cannot be removed ({y1['msg']})")

        # ================= SA25 — sensitive data needs a temporary, audited grant by another Super Admin =================
        s1 = await ev("return [A.may(s,'z1','members.address',{memberId:'mar'}),A.may(s,'z1','follow.review'),A.may(s,'z1','members.all',{memberId:'mar'}),A.may(s,'z1','export.sensitive'),A.may(s,'z1','budget.manage')]")
        await go('k-visit--mar', 900); tv = await body()
        await unlock('superadmin2'); await login('superadmin2')
        gr = await act("st.grantSensitive('z1','مراجعة شكوى ولي أمر بخصوص عنوان')"); st = await state()
        s2 = await ev("return A.may(s,'z1','members.address',{memberId:'mar'})")
        await act("st.revokeSensitive('z1','انتهت المراجعة')"); s3 = await ev("return A.may(s,'z1','members.address',{memberId:'mar'})")
        check(s1 == [False, False, False, False, False] and 'الصفحة دي مش متاحة' in tv and gr['ok'] and s2 and not s3 and any(a['action'] == 'وصول مؤقت لبيانات حساسة' and a.get('reason') for a in st['audit'][:3]),
              'SA25 [MUT] the Super Admin has no pastoral, personal or financial access by role; another Super Admin can open read access until the end of the day, audited, and revoke it')

        # ================= SA14 / SA15 — TOKEN Live per service =================
        await login('superadmin')
        await go(f'z-comp--{SV1}', 1000); tc = await body()
        await pg.get_by_role('switch', name='TOKEN Live لـخدمة ابتدائي مار مرقس').click(); await pg.wait_for_timeout(500); await pg.fill('#z-reason', 'تجربة المسابقات المباشرة'); await pg.get_by_role('button', name='شغّل').click()
        await saved(f"s.services.find(x=>x.id==='{SV1}').features.live===true"); await pg.wait_for_timeout(400)
        on1 = await ev(f"return [OM.featureOn(s,'live',{{serviceId:'{SV1}'}}), OM.featureSrc(s,'live',{{classId:'{cls[0]['id']}'}}).level]")
        check('حوكمة المسابقات' in tc and on1 == [True, 'service'], f'SA14 [UI] TOKEN Live is switched on for one service from competition governance (inherited by its classes) {on1}')
        live0 = len((await state())['live'])
        await act("st.setFeature('service','sv-fe','live',false,'إيقاف تجريبي للمسابقات المباشرة')")
        st = await state(); lv = next(l for l in st['live'] if 'fe' in (l.get('familyIds') or []))
        r1 = await act(f"st.saveLive(Object.assign({json.dumps(lv, ensure_ascii=False)},{{id:'lv-new-x',status:'draft'}}),'draft')")
        await login('marina'); await go('m-home', 900); tm = await body(); await go('m-live', 900); tml = await body()
        await login('superadmin'); await act("st.setFeature('service','sv-fe','live',null,'رجوع للوراثة')")
        await login('marina'); await go('m-live', 900); tml2 = await body(); st = await state()
        check(not r1['ok'] and 'متوقفة' in r1['msg'] and 'الصفحة دي مش متاحة' in tml and 'الصفحة دي مش متاحة' not in tml2 and len(st['live']) == live0 and on1[0],
              f"SA15 [MUT] TOKEN Live is switched off for another service: creating is refused and members cannot open it; turning it back on restores the same competitions ({r1['msg']})")

        # ================= SA16 / SA17 — competition officials =================
        await login('superadmin')
        r = await act(f"st.createAdminAccount({{name:'رامي يوسف',username:'rami.comp',kind:'comp',target:{{serviceId:'{SV1}',familyId:'{fam['id']}'}},reason:'مسؤول مسابقات'}})")
        r2 = await act(f"st.assignResponsibility('{martina['id']}','comp',{{familyId:'{fam['id']}',compParts:['competitions']}},{{reason:'تحضير أسئلة'}})"); st = await state()
        rami = next(x for x in st['staff'] if x['username'] == 'rami.comp'); mt = next(x for x in st['staff'] if x['id'] == martina['id'])
        check(r['ok'] and rami['role'] == 'score' and {'competitions', 'comp_publish', 'comp_host', 'comp_results'} <= set(rami['resp']) and r2['ok'] and 'competitions' in mt['resp'] and 'comp_publish' not in mt['resp'], 'SA16 [MUT] competition officials are assigned (full official, or preparation only)')
        await login('bola'); st = await state(); comp = next(c for c in st['competitions'] if c['status'] == 'scheduled')
        p1 = await act(f"st.setCompStatus('{comp['id']}','cancelled','تجربة')")
        await login('mariam'); p2 = await act(f"st.saveCompetition(Object.assign({json.dumps(comp, ensure_ascii=False)},{{id:'cmp-x'}}),'schedule')")
        check(not p1['ok'] and 'صلاحياتك' in p1['msg'] and not p2['ok'], f"SA17 [MUT] publishing or cancelling a competition without the publish permission is refused ({p1['msg']} / {p2['msg']})")

        # ================= SA18 / SA19 — competitions, balances and transactions preserved =================
        st = await state(); now = await ev("return " + SNAP)
        check(now['comps'] == snap0['comps'] and now['live'] == snap0['live'] and now['q'] == snap0['q'] and now['att'] == snap0['att'], f"SA18 [LOGIC] existing competitions, questions and attempts are unchanged by the structure work ({now['comps']}/{now['live']}/{now['q']})")
        check(now['led'] == snap0['led'] and now['sum'] == snap0['sum'] and now['attend'] == snap0['attend'] and now['books'] == snap0['books'], 'SA19 [LOGIC] token balances, ledger transactions, attendance and bookings are unchanged')

        # ================= SA20 — audit log review =================
        await login('superadmin'); await go('z-audit', 1000); ta = await body()
        await pg.get_by_role('button', name='المميزات').first.click(); await pg.wait_for_timeout(400); tf = await body()
        st = await state(); x = next(a for a in st['audit'] if a['action'].startswith('ميزة'))
        check('سجل العمليات' in ta and 'قبل:' in ta and 'بعد:' in ta and 'السبب:' in ta and 'ميزة: TOKEN Live' in tf and x.get('before') and x.get('after') and x.get('reason') and x.get('scope') and x['by'] == 'z1',
              'SA20 [UI] the audit log shows who, when, what, the entity, before/after values, the reason and the scope, with filters')

        # ================= SB — feature inheritance, church suspension, archive rules =================
        await act(f"st.setFeature('church','{CH2}','plans',false,'الكنيسة لسه ما بدأتش خطط')"); await act(f"st.setFeature('class','{cls[0]['id']}','plans',true,'فصل تجريبي')")
        inh = await ev(f"return [OM.featureSrc(s,'plans',{{serviceId:'{SV1}'}}), OM.featureOn(s,'plans',{{classId:'{cls[0]['id']}'}}), OM.featureOn(s,'plans',{{classId:'{cls[1]['id']}'}}), OM.featureSrc(s,'wallet',{{classId:'c4'}}).level]")
        check(inh[0]['on'] is False and inh[0]['level'] == 'church' and inh[1] is True and inh[2] is False and inh[3] == 'default', 'SB5 [LOGIC] features inherit church → service → family → class, and a lower level can override')
        a1 = await act(f"st.setChurchStatus('{CH2}','archived','تجربة')"); a2 = await act(f"st.setChurchStatus('{CH2}','suspended','صيانة')")
        await login('ga2'); tl = await body()
        await login('superadmin'); a3 = await act(f"st.setChurchStatus('{CH2}','active','رجوع')"); await unlock('ga2'); await login('ga2'); st = await state()
        check(not a1['ok'] and a2['ok'] and 'موقوفة مؤقتًا' in tl and a3['ok'] and st['userId'] == GA2, f"SB6 [MUT] a church with active services cannot be archived; a suspended church blocks its accounts' sign-in until reactivated ({a1['msg']})")
        await login('superadmin')
        m1 = await act(f"st.addMemberToClass('{cls[0]['id']}',{{name:'يوسف ماجد',gender:'m',guardianPhone:'01044445555'}})")
        a4 = await act(f"st.setServiceStatus('{SV1}','archived','تجربة')"); a5 = await act(f"st.transferMember15('{m1['data']}','c4','تجربة')")
        check(m1['ok'] and not a4['ok'] and 'انقل' in a4['msg'] and not a5['ok'] and 'بين الكنائس' in a5['msg'], f"SB7 [MUT] no entity with active members is archived; members cannot be moved across churches ({a4['msg']})")

        # ================= SA21 — migration from 0.14.1 =================
        await edit("delete s.churches;delete s.services;s.org.families.forEach(f=>{delete f.serviceId;delete f.implicitSvc;delete f.features});s.staff=s.staff.filter(x=>x.role!=='super');s.staff.forEach(x=>{delete x.churchId});delete s.perms.super;s.migrations=s.migrations.filter(m=>m!=='v15-org');s.classes=s.classes.filter(c=>['c1','c2','c3','c4','c5','c6','c7','c8','c9','c10','c11','c12','c13'].includes(c.id)||c.implicit);s.org.families=s.org.families.filter(f=>['fp','fe','fs','fg'].includes(f.id));s.staff=s.staff.filter(x=>!x.username||!['girgis','mina.n','andrew','martina','bishoy','kirollos.m','fadi.r','ga2','rami.comp'].includes(x.username));s.members=s.members.filter(m=>m.name!=='يوسف ماجد');s.prefs.loggedIn=false")
        st = await state(); mig = await ev("return " + SNAP)
        eff1 = await ev("return ['g1','a1','a2','s4a','s3a','p1'].map(id=>A.effectiveFor(s,id).filter(e=>e.on).map(e=>e.perm).sort().join(','))")
        fams = [f for f in st['org']['families']]
        check(len(st['churches']) == 1 and st['churches'][0]['id'] == 'ch1' and len(st['services']) == len(fams) and all(f.get('serviceId') and f.get('implicitSvc') for f in fams) and all(x.get('churchId') == 'ch1' for x in st['staff'] if x['role'] != 'super') and any(x['username'] == 'superadmin' for x in st['staff']) and 'v15-org' in st['migrations'] and st['perms'].get('super'),
              'SA21 [LOGIC] saved 0.14.1 data migrates safely: one church, each family becomes a service without families, every account keeps its church, the Super Admin is added once')
        check(mig['led'] == snap0['led'] and mig['sum'] == snap0['sum'] and mig['comps'] == snap0['comps'] and mig['consents'] == snap0['consents'] and mig['attend'] == snap0['attend'] and eff1 == eff0,
              'SB8 [LOGIC] the migration keeps balances, transactions, competitions, attendance, consents and every existing user\'s effective permissions exactly')

        # ================= SA22 — mobile sizes =================
        await login('superadmin'); bad_ = []
        st = await state(); svx = st['services'][0]['id']
        for wpx in (320, 390, 768):
            await pg.set_viewport_size({'width': wpx, 'height': 800})
            for r_ in ['z-home', 'z-org', 'z-churches', 'z-church--ch1', 'z-services', f'z-service--{svx}', 'z-wizard', 'z-families', 'z-classes', 'z-class--c4', 'z-people', 'z-admin-new', 'z-assign', 'z-features--service:' + svx, 'z-comp', 'z-audit', 'z-security', 'z-more']:
                await go(r_, 650)
                if await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"): bad_.append(f'{r_}@{wpx}')
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(not bad_, f'SA22 [UI] every Super Admin screen fits 320, 390 and 768 px without horizontal overflow {bad_}')
        await go('z-home', 600); nav = await pg.locator('nav.bnav button').all_inner_texts()
        await pg.set_viewport_size({'width': 1100, 'height': 800}); await go('z-home', 700); side = await pg.locator('aside.side').inner_text(); await pg.set_viewport_size({'width': 390, 'height': 844})
        check(len(nav) == 5 and 'المسؤولين' in ' '.join(nav) and 'مدير النظام' in side and 'الاعتمادات' not in side, f'SB9 [UI] the Super Admin has its own navigation on the phone and a sidebar on wide screens {nav}')
        await go('z-org', 900); await pg.get_by_role('button', name='افتح خدمة إعدادي').first.click(); await pg.wait_for_timeout(300); tt = await body()
        check('شجرة الهيكل' in tt and 'تانية إعدادي بنات' in tt, 'SB10 [UI] the interactive organization tree expands church → service → classes and opens any node')

        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / 'accept_v15.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

asyncio.run(main())

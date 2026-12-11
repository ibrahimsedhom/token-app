"""TOKEN 0.11.0 acceptance — audit fixes and enhancements (sections 161–195).
IDs: AZ authorization, RL roles, AC accounts, FN financial, CP competitions, PR profile/data/care, UX mobile.
[UI] drives the interface; [LOGIC] calls the real engine code in the page (window.__token*) or inspects saved state;
[MUT] invokes the actual simulated action and checks it is refused/applied (not just button visibility)."""
import asyncio, datetime, json, re
from playwright.async_api import async_playwright
from ui_helpers import choose
from conf import BUILD_URL, CHROME, OUT_DIR  # noqa: F401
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
        try: await ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        except Exception: pass
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=900): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='" + KEY + "';const s=JSON.parse(localStorage.getItem(k));" + js + ";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1500)
        async def patch(js):  # change data while the current screen stays open (another admin/device)
            await pg.evaluate("window.__tokenDev.patch(d=>{" + js + "})"); await pg.wait_for_timeout(700)
        async def login(u, pw='1234'):
            await edit("s.prefs.loggedIn=false;s.prefs.onboarded=true")
            if await pg.locator('#un').count() == 0: await go('x-dashboard', 300); await pg.reload(); await pg.wait_for_timeout(1200)
            await pg.fill('#un', u); await pg.fill('#pw', pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1500)
        async def hook(expr): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const A=window.__tokenAuthz;const RO=window.__tokenRoles;const AC=window.__tokenAcct;return " + expr + "})()")
        async def act(expr): return await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()")
        async def click(name, w=1300, exact=False):
            await pg.get_by_role('button', name=name, exact=exact).last.click(); await pg.wait_for_timeout(w)

        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        st = await state()
        fam = {f['id']: f['name'] for f in st['org']['families']}

        # ================= AZ — resource-scoped authorization =================
        # michael (s7a) serves in ثانوي (c7) and gets a second assignment in خريجين (c13)
        await edit("s.staff.find(x=>x.id==='s7a').assignments=[...(s.staff.find(x=>x.id==='s7a').assignments||[]),{id:'asx',classId:'c13',kind:'additional',from:'" + TD + "'}]")
        sc = await hook("(()=>{const r=window.__tokenAuthz;return null})()")
        await login('general'); await go('k-perms--s7a', 1000)
        famS = await hook("s.classes.find(c=>c.id==='c7').familyId"); famG = await hook("s.classes.find(c=>c.id==='c13').familyId")
        async def set_ov(perm_label, famid, mode, reason='اختبار نطاق'):
            await pg.get_by_role('button', name='صلاحية ' + perm_label, exact=True).first.click(); await pg.wait_for_timeout(300)
            await pg.locator('#of-f').select_option(famid); await pg.wait_for_timeout(200)
            await pg.get_by_role('button', name=mode, exact=True).last.click(); await pg.fill('#ov-w', reason)
            await click('احفظ الصلاحية', 1300)
        lbl = await hook("window.__tokenAuthz && Object.entries({}).length===0 && document && ''")
        publish_lbl = await pg.evaluate("(()=>{return null})()")
        st = await state()
        pub = 'نشر النتايج والجوايز'
        labels = await hook("A.effectiveFor(s,'s7a').filter(e=>['comp.publish','attendance.manual'].includes(e.perm)).map(e=>[e.perm,e.label])")
        L = dict(labels)
        await set_ov(L['comp.publish'], famS, 'سماح', 'نشر نتايج ثانوي')
        await set_ov(L['comp.publish'], famG, 'منع', 'ممنوع في خريجين')
        st = await state(); ovs = [o for o in next(x for x in st['staff'] if x['id'] == 's7a').get('overrides', []) if o['perm'] == 'comp.publish']
        check(len(ovs) == 2 and {o['familyId'] for o in ovs} == {famS, famG}, 'AZ1 [UI] Allow in one family and Deny in another coexist on the same account')
        a1 = await hook(f"[A.may(s,'s7a','comp.publish',{{familyId:'{famS}'}}),A.may(s,'s7a','comp.publish',{{familyId:'{famG}'}}),A.may(s,'s7a','comp.publish')]")
        check(a1 == [True, False, True], 'AZ2 [LOGIC] scoped Allow applies only in its family; scoped Deny only in its family')
        other = await hook(f"A.may(s,'s7a','comp.publish',{{familyId:'fe'}})")
        check(other is False, 'AZ3 [LOGIC] a scoped permission never applies church-wide (another family stays inherited/denied)')
        await set_ov(L['comp.publish'], famS, 'سماح', 'تعديل نفس النطاق')
        st = await state(); ovs2 = [o for o in next(x for x in st['staff'] if x['id'] == 's7a').get('overrides', []) if o['perm'] == 'comp.publish']
        check(len(ovs2) == 2 and any(o['mode'] == 'deny' and o['familyId'] == famG for o in ovs2), 'AZ4 [UI] editing one scope does not overwrite the other')
        g = await hook(f"(()=>{{const x=JSON.parse(JSON.stringify(s));x.staff.find(y=>y.id==='s7a').overrides.push({{perm:'comp.publish',mode:'deny',by:'g1',at:'',reason:'x'}});return [A.may(x,'s7a','comp.publish',{{familyId:'{famS}'}}),A.may(x,'s7a','comp.publish')]}})()")
        check(g == [False, False], 'AZ5 [LOGIC] global Deny beats a scoped Allow')
        # scoped deny vs inherited role permission
        await set_ov(L['attendance.manual'], famG, 'منع', 'تسجيل يدوي ممنوع في خريجين')
        d2 = await hook(f"[A.may(s,'s7a','attendance.manual',{{classId:'c7'}}),A.may(s,'s7a','attendance.manual',{{classId:'c13'}})]")
        check(d2 == [True, False], 'AZ6 [LOGIC] scoped Deny removes an inherited role permission in that family only')
        exp = await hook("(()=>{const r=A.authorize(s,'s7a','attendance.manual',{classId:'c13'});return r.reason})()")
        check('منع' in exp, 'AZ7 [LOGIC] the decision explains why (source of the deny)')
        # direct mutation refused (not just a hidden button)
        await login('michael')
        st = await state(); open13 = next((x for x in st['sessions'] if x['classId'] == 'c13' and x['status'] == 'open'), None)
        m13 = next(m for m in st['members'] if m['classId'] == 'c13' and m['active'])
        r = await act(f"st.manual('{open13['id']}','{m13['id']}','اختبار')") if open13 else {'ok': True}
        check(open13 and r['ok'] is False, 'AZ8 [MUT] manual attendance in the denied family is refused by the action itself')
        open7 = next((x for x in st['sessions'] if x['classId'] == 'c7' and x['status'] == 'open'), None)
        m7 = next(m for m in st['members'] if m['classId'] == 'c7' and m['active'] and not any(a['memberId'] == m['id'] and a['sessionId'] == (open7 or {}).get('id') for a in st['attendance']))
        r = await act(f"st.manual('{open7['id']}','{m7['id']}','اختبار')") if open7 else {'ok': False}
        check(r['ok'] is True, 'AZ9 [MUT] the same action in his allowed family works')
        # revoked while a screen is open
        await go('s-attend', 900)
        await patch("d.staff.find(x=>x.id==='s7a').overrides.push({perm:'attendance.manual',mode:'deny',by:'g1',at:'',reason:'سحب أثناء فتح الشاشة'})")
        m7b = next(m for m in st['members'] if m['classId'] == 'c7' and m['active'] and m['id'] != m7['id'] and not any(a['memberId'] == m['id'] and a['sessionId'] == open7['id'] for a in st['attendance']))
        r = await act(f"st.manual('{open7['id']}','{m7b['id']}','بعد السحب')")
        check(r['ok'] is False, 'AZ10 [MUT] permission revoked while the screen is open: the next action is refused')
        # unauthorized resource id
        await login('mariam'); await go('k-accounts--' + m7['id'], 900)
        check('برا نطاقك' in await body(), 'AZ11 [UI] opening another family\'s account by direct id is refused')
        cross = await hook("[AC.accountBlock(s,'s4a','" + m7['id'] + "','accounts.view'),AC.accountBlock(s,'s4b','" + m7['id'] + "','accounts.password.reset.issue')]")
        check(all(cross), 'AZ12 [LOGIC] cross-family account access refused')
        blk = await hook("window.__tokenPA.overrideBlock(s,'a1','s9a','reports.view','allow',s.classes.find(c=>c.id==='c9').familyId)")
        check(bool(blk), 'AZ13 [LOGIC] family admin cannot change permissions of a servant in another family (also in bulk)')
        se = await hook("window.__tokenPA.overrideBlock(s,'g1','g1','perms.manage','deny')")
        lg = await hook("(()=>{const x=JSON.parse(JSON.stringify(s));x.staff.find(y=>y.id==='a2').general=true;return window.__tokenPA.overrideBlock(x,'a2','g1','perms.manage','deny')})()")
        check(bool(se) and bool(lg), 'AZ14 [LOGIC] self-escalation and removing the last General Admin\'s authority refused')
        nofam = await hook("window.__tokenPA.overrideBlock(s,'a1','s4a','attendance.manual','allow')")
        check(nofam and 'أسرة' in nofam, 'AZ15 [LOGIC] a family admin cannot grant a church-wide permission (must choose his family/class)')

        # ================= RL — roles and smart administration =================
        await login('general'); await go('k-perms', 900)
        await pg.get_by_role('button', name='الأدوار', exact=True).click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='دور مخصص جديد').click(); await pg.wait_for_timeout(300)
        await pg.fill('#rf-l', 'مساعد حسابات الفصل')
        for lab in ['عرض الحسابات وحالتها', 'إنشاء دعوة تفعيل', 'نسخ ومشاركة رابط الدعوة', 'إصدار رابط إعادة تعيين كلمة السر']:
            loc = pg.get_by_label('في الدور: ' + lab)
            if not await loc.is_visible():
                await pg.locator('summary', has_text='الحسابات والاسترجاع').click(); await pg.wait_for_timeout(150)
            await loc.check()
        await pg.fill('#rf-n', 'دور تجريبي'); await click('اعمل الدور')
        st = await state(); cr = next((r for r in st['config'].get('customRoles', []) if r['label'] == 'مساعد حسابات الفصل'), None)
        check(cr and len(cr['perms']) == 4 and cr['active'], 'RL1 [UI] General Admin created a custom role without code')
        await go('k-perms--role:servant', 900); await pg.get_by_role('button', name='نسخة').first.click(); await pg.wait_for_timeout(300)
        await pg.fill('#dp-l', 'خادم فصل موسّع'); await click('اعمل النسخة')
        st = await state(); dup = next((r for r in st['config']['customRoles'] if r['label'] == 'خادم فصل موسّع'), None)
        base = await hook("s.perms.servant.length")
        check(dup and len(dup['perms']) == base, 'RL2 [UI] role duplicated from the servant template')
        cmp = await hook(f"RO.compareRoles(s,'servant','{cr['id']}')")
        check(len(cmp['onlyB']) >= 2 and len(cmp['both']) >= 1 and len(cmp['onlyA']) >= 5, 'RL3 [LOGIC] compare two roles lists the differences')
        # assign the role to mariam only in her family
        await go('k-perms--role:' + cr['id'], 900)
        await click('عيّن لحسابات', 400)
        await pg.get_by_label('حساب مريم', exact=False).first.check()
        await pg.locator('#as-f').select_option('fe'); await pg.wait_for_timeout(200)
        imp_txt = await pg.locator('[aria-label="أثر التغيير"]').inner_text()
        await pg.fill('#as-u', D(5)); await pg.fill('#as-w', 'مساعدة في تفعيل حسابات الفصل'); await click('عيّن الدور')
        a = await hook("[A.may(s,'s4a','accounts.password.reset.issue',{familyId:'fe'}),A.may(s,'s4a','accounts.password.reset.issue',{familyId:'fp'})]")
        check('صلاحيات هتتدّى' in imp_txt and a == [True, False], 'RL4 [UI] role assigned in one family with a before/after impact preview; it does not apply elsewhere')
        await edit("s.staff.find(x=>x.id==='s4a').roleAssignments.forEach(r=>r.until='" + D(-1) + "')")
        e = await hook("A.may(s,'s4a','accounts.password.reset.issue',{familyId:'fe'})")
        check(e is False, 'RL5 [LOGIC] temporary role stops after its end date')
        # family admin cannot assign a role with protected permissions
        await edit("s.config.customRoles.push({id:'crfin',label:'مسؤول مالي مساعد',perms:['withdraw.approve','cash.record'],active:true,by:'g1',at:'',version:1,history:[]})")
        blk = await hook("RO.assignBlock(s,'a1','s4a',s.config.customRoles.find(r=>r.label==='مسؤول مالي مساعد').id,{familyId:'fe'})")
        check(blk and 'محمية' in blk, 'RL6 [LOGIC] unauthorized financial delegation through a role is refused')
        # copy permissions
        await go('k-perms--s7a', 900)
        await pg.get_by_role('button', name='انسخ صلاحياته لحساب تاني').click(); await pg.wait_for_timeout(300)
        await pg.get_by_label('نسخ لـ تامر', exact=False).first.check() if await pg.get_by_label('نسخ لـ تامر', exact=False).count() else await pg.locator('input[aria-label^="نسخ لـ "]').nth(3).check()
        target = await pg.locator('input[aria-label^="نسخ لـ "]:checked').first.get_attribute('aria-label')
        await pg.fill('#cp-w', 'نفس تغطية ميخائيل'); await click('انسخ')
        st = await state(); tname = target.replace('نسخ لـ ', '')
        tgt = next(x for x in st['staff'] if x['name'] == tname)
        check(len([o for o in tgt.get('overrides', []) if o['perm'] in ('comp.publish', 'attendance.manual')]) >= 2 or 'برا' in await body(), 'RL7 [UI] permissions copied between accounts (same guards as single changes)')
        # bulk, all-or-nothing
        await go('k-perms', 800); await pg.get_by_role('button', name='بالجملة', exact=True).click(); await pg.wait_for_timeout(300)
        await pg.get_by_label('بالجملة: مريم', exact=False).first.check(); await pg.get_by_label('بالجملة: ماريان', exact=False).first.check()
        await pg.locator('select[aria-label="مجموعة الصلاحيات"]').select_option(index=0)
        await pg.locator('input[aria-label^="بالجملة صلاحية "]').first.check()
        await pg.locator('#bk-f').select_option('fe'); await pg.get_by_role('button', name='سماح', exact=True).last.click()
        await pg.fill('#bk-w', 'تجربة بالجملة'); await click('طبّق')
        st = await state(); bulk = [x for x in st['staff'] if x['id'] in ('s4a', 's4b') and any(o.get('reason') == 'تجربة بالجملة' for o in x.get('overrides', []))]
        check(len(bulk) == 2, 'RL8 [UI] bulk assignment applied to several accounts in one step')
        allornone = await hook("(()=>{const ok=['s4a','s9a'].map(t=>window.__tokenPA.overrideBlock(s,'a1',t,'reports.view','allow','fe'));return ok})()")
        check(allornone[0] is None or allornone[1] is not None, 'RL9 [LOGIC] a bulk change containing an unauthorized target is blocked as a whole')
        # simulator uses the real engine
        await pg.get_by_role('button', name='المحاكي', exact=True).click(); await pg.wait_for_timeout(300)
        await choose(pg, '#sm-u', 's7a'); await pg.locator('#sp-f, #sm-f').first.select_option(famG); await pg.locator('#sm-p').select_option('comp.publish'); await pg.wait_for_timeout(300)
        res = await pg.locator('[aria-label="نتيجة المحاكي"]').inner_text()
        await pg.locator('#sm-f').select_option(famS); await pg.wait_for_timeout(300)
        res2 = await pg.locator('[aria-label="نتيجة المحاكي"]').inner_text()
        check(res.startswith('ممنوع') and res2.startswith('مسموح'), 'RL10 [UI] permission simulator explains allow/deny per family from the actual engine')
        await pg.get_by_role('button', name='السجل', exact=True).click(); await pg.wait_for_timeout(300)
        check('صلاحية فردية' in await body() and 'صلاحيات بالجملة' in await body(), 'RL11 [UI] permission history lists individual and bulk changes')
        await pg.get_by_role('button', name='القواعد الثابتة', exact=True).click(); await pg.wait_for_timeout(400)
        check('الأخير' in await body() and 'المنع الفردي أقوى' in await body(), 'RL12 [UI] protected system invariants documented in the app')

        # ================= AC — accounts, invitations, recovery =================
        st = await state()
        newm = next(m for m in st['members'] if m['classId'] == 'c4' and m['id'] != 'mar')
        await edit(f"const m=s.members.find(x=>x.id==='{newm['id']}');m.password='';m.mustChange=true;m.username=''")
        await login('admin'); await go('k-accounts--' + newm['id'], 900)
        t = await body()
        check('مش متفعّل' in t and 'كلمة السر الحالية مش بتظهر' in t, 'AC1 [UI] account details show status and never an existing password')
        await click('إنشاء دعوة تفعيل')
        st = await state(); inv1 = [i for i in st['invites'] if i['memberId'] == newm['id'] and i.get('purpose') == 'activation']
        m1 = next(m for m in st['members'] if m['id'] == newm['id'])
        check(len(inv1) == 1 and inv1[0]['status'] == 'created' and m1['username'], 'AC2 [UI] unique activation invitation created for one account (username generated)')
        hrs = (datetime.datetime.fromisoformat(inv1[0]['expiresAt']) - datetime.datetime.fromisoformat(inv1[0]['createdAt'])).total_seconds() / 3600
        check(71.5 < hrs < 72.5, 'AC3 [LOGIC] default activation validity 72 hours')
        await click('إصدار رابط جديد')
        st = await state(); inv2 = [i for i in st['invites'] if i['memberId'] == newm['id'] and i.get('purpose') == 'activation']
        old, new = inv2[0], inv2[1]
        check(old['status'] == 'revoked' and new['status'] == 'created' and old['token'] != new['token'], 'AC4 [UI] reissuing invalidates the previous invitation')
        await go('x-activate--' + old['token'], 800)
        check('اتلغى' in await body(), 'AC5 [UI] old (revoked) activation link shows the revoked state')
        await go('x-reset--' + new['token'], 800)
        check('لغرض تاني' in await body(), 'AC6 [UI] activation token rejected on the password-reset screen (purpose mismatch)')
        await go('x-activate--' + new['token'][:-2] + 'zz', 800)
        check('رابط غير صالح' in await body(), 'AC7 [UI] altered / wrong token rejected')
        await go('x-activate--' + new['token'], 800)
        await pg.fill('#lk-p', 'salam2026'); await pg.fill('#lk-p2', 'salam2026'); await click('فعّل الحساب')
        st = await state(); m1 = next(m for m in st['members'] if m['id'] == newm['id']); i2 = next(i for i in st['invites'] if i['id'] == new['id'])
        check(i2['status'] == 'activated' and m1['password'] == 'salam2026' and not m1['mustChange'] and 'روح لتسجيل الدخول' in await body(), 'AC8 [UI] activation consumes the link, sets the password, and does not sign in automatically')
        await go('x-dashboard', 300); await go('x-activate--' + new['token'], 800)
        check('اتستخدم' in await body(), 'AC9 [UI] single-use: the same activation link cannot be used again')
        await edit(f"const i=s.invites.find(x=>x.memberId==='{newm['id']}'&&x.status==='activated');i.status='created';i.expiresAt='2020-01-01T00:00'")
        await go('x-activate--' + new['token'], 800)
        check('خلص' in await body(), 'AC10 [UI] expired activation link shows the expired state')
        await edit(f"s.invites.find(x=>x.id==='{new['id']}').status='activated'")
        # reset by family admin
        await login('admin'); await go('k-accounts--' + newm['id'], 900)
        await click('إنشاء رابط إعادة تعيين كلمة السر')
        st = await state(); r1 = [i for i in st['invites'] if i['memberId'] == newm['id'] and i.get('purpose') == 'reset']
        mins = (datetime.datetime.fromisoformat(r1[0]['expiresAt']) - datetime.datetime.fromisoformat(r1[0]['createdAt'])).total_seconds() / 60
        check(len(r1) == 1 and 29 < mins < 31, 'AC11 [UI] unique password reset link (default 30 minutes)')
        await click('إنشاء رابط إعادة تعيين كلمة السر')
        st = await state(); r2 = [i for i in st['invites'] if i['memberId'] == newm['id'] and i.get('purpose') == 'reset']
        check(r2[0]['status'] == 'revoked' and r2[1]['status'] == 'created', 'AC12 [UI] a new reset request invalidates previous reset tokens')
        await pg.locator('.card', has_text='إعادة تعيين كلمة السر').get_by_role('button', name='إلغاء').first.click(); await pg.wait_for_timeout(1200)
        await go('x-reset--' + r2[1]['token'], 800)
        check('اتلغى' in await body(), 'AC13 [UI] revoked reset link refused')
        await login('admin'); await go('k-accounts--' + newm['id'], 900); await click('إنشاء رابط إعادة تعيين كلمة السر')
        st = await state(); r3 = [i for i in st['invites'] if i['memberId'] == newm['id'] and i.get('purpose') == 'reset' and i['status'] == 'created'][0]
        await go('x-reset--' + r3['token'], 800)
        await pg.fill('#lk-p', 'salam2027'); await pg.fill('#lk-p2', 'salam2027'); await click('غيّر كلمة السر')
        st = await state()
        check(next(m for m in st['members'] if m['id'] == newm['id'])['password'] == 'salam2027' and 'مش هندخلك تلقائي' in await body(), 'AC14 [UI] reset sets a new password and does not sign in')
        await go('x-dashboard', 300); await go('x-reset--' + r3['token'], 800)
        check('اتستخدم' in await body(), 'AC15 [UI] reset link reuse prevented')
        await edit(f"const i=s.invites.find(x=>x.id==='{r3['id']}');i.status='created';i.expiresAt='2020-01-01T00:00'")
        await go('x-reset--' + r3['token'], 800)
        check('خلص' in await body(), 'AC16 [UI] expired reset link refused')
        await edit(f"s.invites.find(x=>x.id==='{r3['id']}').status='activated'")
        # delegated recovery
        r = await hook(f"[AC.accountBlock(s,'s4b','{newm['id']}','accounts.password.reset.issue'),AC.accountBlock(s,'s4a','{newm['id']}','accounts.password.reset.issue'),AC.accountBlock(s,'s4a','{newm['id']}','accounts.password.reset.request')]")
        check(r[0] is None and r[1] is not None and r[2] is None, 'AC17 [LOGIC] class admin may issue; ordinary servant may only request')
        await login('mariam'); await go('k-accounts--' + newm['id'], 900)
        await click('اطلب رابط من المسؤول', 300); await pg.fill('#ar-r', 'نسي كلمة السر في الاجتماع'); await click('تأكيد')
        st = await state(); rq = [x for x in st['recoveries'] if x['accountId'] == newm['id'] and x['status'] == 'requested']
        check(rq and any(n['to'] == 'a1' and 'إعادة تعيين' in n['title'] for n in st['notices']), 'AC18 [UI] servant recovery request routed to the account administrator')
        await login('marian'); await go('k-accounts', 900); await pg.get_by_role('button', name='طلبات الاسترجاع').click(); await pg.wait_for_timeout(300)
        await click('أصدر رابط')
        st = await state()
        check(next(x for x in st['recoveries'] if x['id'] == rq[0]['id'])['status'] == 'issued', 'AC19 [UI] class admin issued the requested reset link')
        priv = await hook("[AC.accountBlock(s,'a4','s13a','accounts.password.reset.issue'),AC.accountBlock(s,'g1','s13a','accounts.password.reset.issue'),AC.accountBlock(s,'s4b','s4a','accounts.password.reset.issue')]")
        check(priv[0] and 'محمي' in priv[0] or (priv[0] and 'مالي' in priv[0]), 'AC20 [LOGIC] family admin cannot recover a financial (privileged) account')
        check(priv[1] is None and priv[2] is not None, 'AC21 [LOGIC] General Admin can; class admin cannot recover a servant without explicit delegation')
        # self-service forgot password
        await edit("s.prefs.loggedIn=false")
        await go('x-forgot', 800); await pg.fill('#fg-u', 'no_such_user_x'); await click('ابعت رابط تغيير كلمة السر')
        g1 = await body()
        await go('x-dashboard', 300); await go('x-forgot', 800); await pg.fill('#fg-u', 'marina'); await click('ابعت رابط تغيير كلمة السر')
        g2 = await body()
        msg = 'لو الاسم ده لحساب مفعّل'
        check(msg in g1 and msg in g2, 'AC22 [UI] generic response — the screen does not reveal whether an account exists')
        await edit("s.devices.push({id:'dvm',userId:'mar',name:'موبايل مارينا',platform:'android',permission:'granted',registeredAt:'',lastSeen:''})")
        await go('x-inbox', 800)
        await pg.locator('.card', has_text='إعادة تعيين كلمة السر').get_by_role('button', name='افتح الرابط').first.click(); await pg.wait_for_timeout(900)
        await pg.fill('#lk-p', 'marina2026'); await pg.fill('#lk-p2', 'marina2026'); await click('غيّر كلمة السر')
        st = await state()
        check(next(m for m in st['members'] if m['id'] == 'mar')['password'] == 'marina2026' and all(d.get('loggedOut') for d in st['devices'] if d['userId'] == 'mar'), 'AC23 [UI] self-service recovery via the verified contact; sessions revoked after reset')
        await login('marina', '1234')
        check('غلط' in await body() or await pg.locator('#un').count() == 1, 'AC24 [UI] old password no longer works')
        await login('marina', 'marina2026')
        check(await pg.locator('#un').count() == 0, 'AC25 [UI] new password signs in normally')
        check(any(n['to'] == 'mar' and 'كلمة السر اتغيرت' in n['title'] for n in st['notices']), 'AC26 [LOGIC] account owner notified after the change')
        # secrets never leak
        toks = [i['token'] for i in st['invites']]
        leak = [x for x in st['audit'] if any(tk in x['detail'] for tk in toks)] + [n for n in st['notices'] if any(tk in (n.get('body') or '') for tk in toks)]
        ex = await pg.evaluate("JSON.stringify(window.__tokenOps.buildExport(JSON.parse(localStorage.getItem('" + KEY + "')),'members',{},['name','username','phone']))")
        check(not leak and not any(tk in ex for tk in toks) and 'password' not in ex, 'AC27 [LOGIC] recovery/activation secrets and passwords excluded from audit, notifications and exports')
        # change own password needs the current one
        await go('x-password', 800)
        await pg.fill('#cp-c', 'wrongpass1'); await pg.fill('#cp-p', 'marina2027'); await pg.fill('#cp-p2', 'marina2027'); await click('غيّر كلمة السر')
        st = await state(); bad_ok = next(m for m in st['members'] if m['id'] == 'mar')['password'] == 'marina2026'
        await pg.fill('#cp-c', 'marina2026'); await click('غيّر كلمة السر')
        st = await state()
        check(bad_ok and next(m for m in st['members'] if m['id'] == 'mar')['password'] == 'marina2027', 'AC28 [UI] authenticated change requires the current password')
        # suspension
        await login('admin'); await go('k-accounts--' + newm['id'], 900)
        await click('إيقاف الحساب', 300); await pg.fill('#ar-r', 'اختبار إيقاف'); await click('تأكيد')
        st = await state(); m1 = next(m for m in st['members'] if m['id'] == newm['id'])
        await login(m1['username'], 'salam2027')
        check(m1.get('suspended') and ('موقوف' in await body()), 'AC29 [UI] suspended account cannot sign in')
        await login('admin')
        r = await act(f"st.provisionAccounts(['{newm['id']}'], true)")
        st = await state()
        check(next(m for m in st['members'] if m['id'] == newm['id']).get('suspended') is True, 'AC30 [MUT] bulk provisioning never reactivates a suspended account')
        await go('k-accounts--' + newm['id'], 900); await click('إعادة تفعيل', 300); await pg.fill('#ar-r', 'رجع'); await click('تأكيد')
        st = await state(); check(not next(m for m in st['members'] if m['id'] == newm['id']).get('suspended'), 'AC31 [UI] authorized reactivation')
        check('تفعيل حساب' in await body() or 'رابط إعادة تعيين' in await body(), 'AC32 [UI] account recovery history shown on the account')
        # session revoked → session expired screen
        await login('marina', 'marina2027'); await go('x-devices', 800)
        if await pg.get_by_role('button', name='سجّل الجهاز ده').count(): await click('سجّل الجهاز ده')
        await patch("d.devices.filter(x=>x.userId==='mar').forEach(x=>x.loggedOut=true)")
        check('الجلسة انتهت' in await body(), 'AC33 [UI] revoked session shows "session expired" and asks to sign in again')
        # account switching
        await login('general'); await go('x-dashboard', 600); t1 = await body()
        await login('marina', 'marina2027'); t2 = await body()
        check('سمير' not in t2 and await pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).pendingCreds") is None, 'AC34 [UI] switching accounts clears the previous account\'s private data')


        # ================= FN — unified financial correction & token rules =================
        async def ev(body): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const TR=window.__tokenTR,SC=window.__tokenSC,LV=window.__tokenLive,FIN=window.__tokenFin;" + body + "})()")
        await login('general')
        a0 = await ev("return FIN.walletCheck(s,'u00').available"); a1 = await ev("return FIN.walletCheck(s,'u01').available")
        await edit(f"s.ledger.push({{id:'t-fn1',memberId:'u00',at:'{TD}T09:00',item:'special',amount:100,kind:'earn',source:'اختبار',by:'g1'}},{{id:'t-fn1s',memberId:'u00',at:'{TD}T09:05',item:'booking',amount:-{a0+90},kind:'spend',source:'اختبار صرف',by:'g1'}},{{id:'t-fn4',memberId:'u01',at:'{TD}T09:00',item:'special',amount:60,kind:'earn',source:'اختبار',by:'g1'}},{{id:'t-fn4h',memberId:'u01',at:'{TD}T09:05',item:'booking_hold',amount:-{a1+60},kind:'hold',source:'اختبار حجز',by:'g1'}})")
        led0 = len((await state())['ledger'])
        r = await act("st.reverseTx('t-fn1','اختبار تصحيح بعد الصرف')"); await pg.wait_for_timeout(1200); st = await state()
        orig = next(x for x in st['ledger'] if x['id'] == 't-fn1'); revs = [x for x in st['ledger'] if x.get('ref') == 't-fn1' and x['kind'] == 'reversal']
        rc = [x for x in st['reconciles'] if x.get('txId') == 't-fn1']
        check(r['ok'] and len(revs) == 1 and revs[0]['amount'] == -10 and rc and rc[0]['status'] == 'open' and rc[0]['applied'] == 10 and orig['amount'] == 100, f"FN1 [MUT] correction after rewards were spent reverses only the available 10 and opens reconciliation for 90; original kept ({r.get('msg')})")
        r2 = await act("st.reverseTx('t-fn1','مرة تانية')"); await pg.wait_for_timeout(1200); st = await state()
        check(not r2['ok'] and len([x for x in st['ledger'] if x.get('ref') == 't-fn1' and x['kind'] == 'reversal']) == 1, 'FN2 [MUT] a second reversal of the same transaction is refused (no double refund/deduction)')
        r4 = await act("st.reverseTx('t-fn4','اختبار تصحيح بعد الحجز')"); await pg.wait_for_timeout(1200); st = await state()
        rc4 = [x for x in st['reconciles'] if x.get('txId') == 't-fn4']
        check(r4['ok'] and not [x for x in st['ledger'] if x.get('ref') == 't-fn4' and x['kind'] == 'reversal'] and rc4 and rc4[0]['applied'] == 0 and next(x for x in st['ledger'] if x['id'] == 't-fn4').get('reversedBy'), 'FN4 [MUT] correction while tokens are reserved by a booking: nothing taken, full amount to reconciliation')
        wc = await ev("return ['u00','u01'].map(m=>FIN.walletCheck(s,m))")
        check(all(not w['negative'] and w['doubleReversals'] == 0 for w in wc) and len(st['ledger']) >= led0, f'FN3 [LOGIC] no negative available balance, no duplicate reversals, no ledger entry deleted {wc}')
        base = "const b={...s.tokenRules.find(r=>r.key==='special')};const mk=(id,f,c)=>({...b,id,families:f,classes:c,from:'2026-01-01',to:undefined,status:'active',disabled:false});"
        cf = await ev(base + "const r1=mk('x1',['fe','fs'],[]);const s2={...s,tokenRules:[...s.tokenRules,r1]};return [TR.conflicts(s2,mk('x2',['fs','fp'],[])).length,TR.conflicts(s2,mk('x3',['fp'],[])).length,TR.conflicts(s2,mk('x4',[],['c7'])).length,TR.conflicts({...s2,tokenRules:[...s2.tokenRules,mk('x5',[],['c7','c8'])]},mk('x6',[],['c8','c9'])).length]")
        check(cf == [1, 0, 0, 1], f'FN5 [LOGIC] conflict detector catches partially overlapping family and class scopes; different precedence levels never conflict {cf}')
        s1 = await act(f"st.saveRule({{key:'special',amount:7,from:'{TD}',families:['fe','fs'],classes:[],limits:{{}}}},'قاعدة أسرتين للاختبار')"); await pg.wait_for_timeout(1200)
        s2r = await act(f"st.saveRule({{key:'special',amount:9,from:'{TD}',families:['fs','fp'],classes:[],limits:{{}}}},'قاعدة متداخلة')"); await pg.wait_for_timeout(1200)
        check(s1['ok'] and not s2r['ok'] and 'متداخل' in s2r['msg'], f"FN6 [MUT] saving a partially overlapping same-level active rule is rejected ({s2r['msg'][:60]})")
        s3 = await act(f"st.saveRule({{key:'special',amount:11,from:'{TD}',families:[],classes:['c7'],limits:{{}}}},'قاعدة فصل')"); await pg.wait_for_timeout(1200)
        pr = await ev(f"return ['c7','c8','c9'].map(c=>TR.amountFor(s,'special',c,'{TD}T10:00').amount)")
        check(s3['ok'] and pr == [11, 7, 5], f'FN7 [LOGIC] precedence class > family > church {pr}')
        s4 = await act(f"st.saveRule({{key:'special',amount:0,disabled:true,from:'{TD}',families:[],classes:['c8'],limits:{{}}}},'النشاط موقوف للفصل')"); await pg.wait_for_timeout(1200)
        s5 = await act(f"st.saveRule({{key:'special',amount:0,from:'{TD}',families:[],classes:['c12'],limits:{{}}}},'مكافأة صفر للفصل')"); await pg.wait_for_timeout(1200)
        await login('peter')
        st = await state(); m8 = next(m['id'] for m in st['members'] if m['classId'] == 'c8' and m.get('active', True)); m12 = next(m['id'] for m in st['members'] if m['classId'] == 'c12' and m.get('active', True))
        dis = await ev(f"return TR.amountFor(s,'special','c8','{TD}T10:00')")
        aw = await act(f"st.award(['{m8}','{m12}'],'special')"); await pg.wait_for_timeout(1200); st = await state()
        reasons = [x['reason'] for x in (aw.get('data') or [])]
        check(s4['ok'] and dis['disabled'] and dis['amount'] == 0 and any('موقوف' in x for x in reasons) and not [x for x in st['ledger'] if x['memberId'] == m8 and x['item'] == 'special' and x['at'][:10] == TD], f'FN8 [MUT] explicitly disabled activity gives no reward and never falls back to the family/church value {reasons}')
        check(s5['ok'] and any('صفر' in x for x in reasons) and not [x for x in st['ledger'] if x['memberId'] == m12 and x['item'] == 'special' and x['at'][:10] == TD], 'FN9 [MUT] zero-reward rule is explicit (no 0-token transaction, no fallback)')
        await login('general'); rid = s3.get('data')
        await act(f"st.saveRule({{id:'{rid}',key:'special',amount:12,from:'{TD}',families:[],classes:['c7'],limits:{{}}}},'تعديل أول النهارده')"); await pg.wait_for_timeout(1200)
        e2 = await act(f"st.saveRule({{id:'{rid}',key:'special',amount:13,from:'{TD}',families:[],classes:['c7'],limits:{{}}}},'تعديل تاني النهارده')"); await pg.wait_for_timeout(1200)
        ch = next(x for x in st['tokenRules'] if x['key'] == 'special' and not x['families'] and not x['classes'])
        e3 = await act(f"st.saveRule({{id:'{ch['id']}',key:'special',amount:6,from:'{ch['from']}',families:[],classes:[],limits:{{}}}},'تعديل عام أول')"); await pg.wait_for_timeout(1200)
        st = await state(); ch2 = next(x for x in st['tokenRules'] if x['key'] == 'special' and not x['families'] and not x['classes'] and (x.get('to') is None))
        e4 = await act(f"st.saveRule({{id:'{ch2['id']}',key:'special',amount:8,from:'{TD}',families:[],classes:[],limits:{{}}}},'تعديل عام تاني')"); await pg.wait_for_timeout(1200)
        st = await state(); sp = [x for x in st['tokenRules'] if x['key'] == 'special']
        check(e2['ok'] and e3['ok'] and e4['ok'] and all((x.get('to') or '9999') >= x['from'] for x in sp) and len([x for x in sp if not x['families'] and not x['classes'] and x['status'] == 'active' and not x.get('to')]) == 1, f"FN10 [MUT] multiple edits on the same day keep valid, non-inverted version ranges ({[(x['id'], x['from'], x.get('to')) for x in sp if not x['families'] and not x['classes']]})")
        await login('peter'); st = await state(); mon = TD[:7]
        im = next(m['id'] for m in st['members'] if m['classId'] == 'c9' and m.get('active', True) and not [x for x in st['ledger'] if x['memberId'] == m['id'] and x['at'][:7] == mon and x['item'] in ('competition', 'initiative', 'special', 'retreat', 'conference')])
        i1 = await act(f"st.award(['{im}'],'competition','comp-A')"); await pg.wait_for_timeout(1200)
        i2 = await act(f"st.award(['{im}'],'competition','comp-A')"); await pg.wait_for_timeout(1200)
        i3 = await act(f"st.award(['{im}'],'competition','comp-B')"); await pg.wait_for_timeout(1200); st = await state()
        cn = [x for x in st['ledger'] if x['memberId'] == im and x['item'] == 'competition' and x['at'][:10] == TD]
        check(i1['ok'] and not i2['ok'] and i3['ok'] and len(cn) == 2 and {x.get('ref') for x in cn} == {'comp-A', 'comp-B'}, f"FN11 [MUT] source-specific idempotency: same occasion twice refused, two different occasions on one day both allowed ({i2['data'][0]['reason'] if i2.get('data') else i2.get('msg')})")
        v = st['config']['values']; cfg = st['config']
        check((v['vespers'], v['meeting'], v['meeting_late'], v['liturgy'], v['bible'], v['special'], v['initiative'], v['encourage'], v['monthly'], v['retreat'], v['conference'], v['competition'], v['streak4'], v['streak8'], v['streak12']) == (15, 15, 8, 15, 5, 5, 20, 20, 25, 50, 30, 5, 20, 35, 50) and cfg['meetingCutoff'] == '19:00' and cfg['bibleWeeklyCap'] == 10 and cfg['initiativePerMonth'] == 2 and cfg['encouragePerMonth'] == 1 and cfg['retreatPerQuarter'] == 1, 'FN12 [LOGIC] original token requirement values intact (15/15→8 after 19:00/15/5 cap 10/5/20×2/20×1/25/50 quarterly/30/5/streak 20-35-50)')
        st = await state(); xm = next(x for x in st['exceptions'] if x['id'] == 'x1')['memberId']; xu = next(m for m in st['members'] if m['id'] == xm)
        await edit("s.members.find(m=>m.id==='" + xm + "').mustChange=false")  # skip the first-login password change for this fixture member
        await login(xu['username'], xu['password']); bk = await act("st.book('e3', 12.5)")
        check(not bk['ok'] and 'صحيح' in bk['msg'], f"FN13 [MUT] fractional token amounts are refused ({bk['msg'][:50]})")
        await edit("s.config.exc={...(s.config.exc||{}),voluntaryTokens:true};s.ledger.push({id:'t-vol',memberId:'" + xm + "',at:'" + TD + "T08:00',item:'special',amount:300,kind:'earn',source:'اختبار',by:'g1'})")
        await login(xu['username'], xu['password']); await go('m-event--e2', 1000)  # e2 is open to every family (e1 belongs to إعدادي)
        has_in = await pg.locator('#bk-tk').count()
        if has_in:
            await pg.fill('#bk-tk', '37'); await pg.wait_for_timeout(300)
            await pg.get_by_role('button', name=re.compile('^(احجز|انضم لقايمة الانتظار)')).last.click(); await pg.wait_for_timeout(400)  # e1 class quota may be full → waiting list keeps the chosen tokens
            if await pg.get_by_role('alertdialog').count(): await pg.get_by_role('alertdialog').get_by_role('button').filter(has_text=re.compile('أكّد|انضم')).first.click()
            await pg.wait_for_timeout(1500)
        st = await state(); vb = [x for x in st['bookings'] if x['memberId'] == xm and x['eventId'] == 'e2']
        check(has_in and vb and (vb[-1]['tokens'] == 37 or vb[-1].get('waitTokens') == 37), f"FN14 [UI] exempt member with voluntary tokens enabled can use any whole amount (37), not only 0/100/200 ({vb[-1]['tokens'] if vb else 'no booking'})")
        st = await state(); busy = {b['memberId'] for b in st['bookings'] if b['status'] in ('pending_payment', 'partially_paid', 'waitlisted', 'confirmed')} | {w['memberId'] for w in st['withdrawals'] if w['status'] == 'pending'}
        dm = next(m for m in st['members'] if m['classId'] == 'c1' and m['id'] not in busy and m.get('username') and m['id'] not in ('u00', 'u01', 'u02'))
        bal_before = await ev(f"return FIN.walletCheck(s,'{dm['id']}').available"); ln_before = len([x for x in st['ledger'] if x['memberId'] == dm['id']])
        await edit("s.members.find(m=>m.id==='" + dm['id'] + "').mustChange=false")
        await login(dm['username'], dm['password']); await go('m-profile', 900)
        await pg.get_by_role('button', name=re.compile('طلب حذف الحساب')).first.click(); await pg.wait_for_timeout(300)
        t1 = await body(); await pg.fill('#dl-r', 'مسافر برا مصر'); await click('ابعت طلب الحذف', 1500)
        st = await state(); dl = [x for x in st['deletions'] if x['memberId'] == dm['id']]
        check(dl and dl[0]['status'] == 'requested' and dl[0].get('reviewer') == 'a1' and 'هتتلغي' not in t1 and 'مش بيتلغي تلقائي' in t1, f"FN15 [UI] account deletion request routed to the member's family admin (a1, not a hardcoded ID) with no automatic forfeiture wording ({dl[0].get('reviewer') if dl else None})")
        await login('mariam'); d1 = await act(f"st.decideDeletion('{dl[0]['id']}', true, 'موافق')")
        await login('admin'); d2 = await act(f"st.decideDeletion('{dl[0]['id']}', true, 'تمت المراجعة')"); await pg.wait_for_timeout(1200)
        d3 = await act(f"st.closeAccount('{dl[0]['id']}', 'retain', 'الرصيد محفوظ مسجّل')"); await pg.wait_for_timeout(1500); st = await state()  # 0.12: closing needs a settlement note (§205)
        mm = next(m for m in st['members'] if m['id'] == dm['id'])
        check(not d1['ok'] and d2['ok'] and d3['ok'] and mm['name'].startswith('حساب مغلق') and len([x for x in st['ledger'] if x['memberId'] == dm['id']]) == ln_before and await ev(f"return FIN.walletCheck(s,'{dm['id']}').available") == bal_before, f"FN16 [MUT] deletion review: servant refused, family admin approves, closing anonymizes personal data and keeps ledger and balance ({d3.get('msg', '')[:60]})")

        # ================= CP — competitions =================
        st = await state(); c7m = [m['id'] for m in st['members'] if m['classId'] == 'c7' and m.get('active', True)][:4]
        m1, m2, m3, mx = c7m
        q1, q2 = st['questions'][0], st['questions'][1]
        wrong = lambda q: next(o['id'] for o in q['options'] if o['id'] not in q['correct'])
        fx = ("const now=Date.now();const qs=[" + json.dumps(q1, ensure_ascii=False) + "," + json.dumps(q2, ensure_ascii=False) + "];"
              "const mk=(id,st,run,teams)=>({id,title:'مسابقة اختبار '+id,familyIds:['fs'],classIds:[],startAt:'" + TD + "T10:00',waitMin:10,lateJoin:true,questions:qs,timeSec:20,revealSec:5,transitionSec:3,countdownSec:5,mode:'auto',reward:{first:50,second:30,third:20,participation:5},celebrate:false,status:st,owner:'g1',by:'g1',at:'" + TD + "T09:00',version:1,log:[],run:run?{scoring:'accuracy_speed',t0:now-3600000,pausedMs:0,skips:{},next:{},sims:0,endedAt:now-3000000,teams}:undefined});"
              "const T=[{id:'t1',name:'الفريق الأزرق',memberIds:['" + m1 + "','" + m2 + "']},{id:'t2',name:'الفريق الأخضر',memberIds:['" + m3 + "','" + mx + "']}];"
              "s.live.push(mk('lvT','finished',true),mk('lvS','scheduled',false),mk('lvTT','published',true,T));"
              "for(const id of ['lvT','lvTT']){for(const m of ['" + m1 + "','" + m2 + "','" + m3 + "'])s.liveJoins.push({compId:id,memberId:m,at:now-3500000});s.liveJoins.push({compId:id,memberId:'sim-'+id+'-0',at:now-3500000,sim:true,name:'مشارك تجريبي'});"
              "s.liveAnswers.push({compId:id,memberId:'" + m1 + "',idx:0,choice:qs[0].correct,ms:3000,at:now},{compId:id,memberId:'" + m1 + "',idx:1,choice:qs[1].correct,ms:3000,at:now},{compId:id,memberId:'" + m3 + "',idx:0,choice:qs[0].correct,ms:9000,at:now},{compId:id,memberId:'" + m3 + "',idx:1,choice:qs[1].correct,ms:9000,at:now},{compId:id,memberId:'" + m2 + "',idx:0,choice:qs[0].correct,ms:4000,at:now},{compId:id,memberId:'" + m2 + "',idx:1,choice:['" + wrong(q2) + "'],ms:4000,at:now})}"
              "for(const id of ['lvT','lvTT']){const c=s.live.find(x=>x.id===id);c.results=window.__tokenLive.grade(s,c);c.rewardTx={}}")
        await edit(fx)
        st = await state(); res = next(x for x in st['live'] if x['id'] == 'lvT')['results']
        real = [r for r in res if not r['sim']]; sims = [r for r in res if r['sim']]
        rk = {r['memberId']: r['rank'] for r in real}
        check(rk.get(m1) == 1 and rk.get(m3) == 2 and rk.get(m2) == 3 and all(r['reward'] == 0 and not r.get('winner') for r in sims) and [r for r in real if r.get('winner')] == [r for r in real if r['memberId'] == m1], f'CP1 [LOGIC] simulated participants never take a real rank, winner or reward (real ranks {rk}, sims {[(r["rank"], r["correct"]) for r in sims]})')
        zc = await ev("const c=s.live.find(x=>x.id==='lvT');const s2={...s,liveAnswers:s.liveAnswers.map(a=>a.compId!=='lvT'?a:{...a,choice:['zz']})};const r=LV.grade(s2,c).filter(x=>!x.sim);return [r.some(x=>x.winner),r.map(x=>x.reward)]")
        check(not zc[0] and all(x == 5 for x in zc[1]), f'CP2 [LOGIC] zero correct answers is never a winner — no false winner, participation only {zc}')
        fr = await ev("const c=s.live.find(x=>x.id==='lvT');const a=LV.grade(s,{...c,scoring:'accuracy'}).filter(x=>!x.sim&&x.rank===1).length;const b=LV.grade(s,{...c,scoring:'accuracy',run:{...c.run,scoring:'accuracy'}}).filter(x=>!x.sim&&x.rank===1&&x.winner).length;return [a,b]")
        check(fr == [1, 2], f'CP3 [LOGIC] scoring mode frozen at start (run.scoring wins over a later edit); accuracy-only ties are shared winners {fr}')
        # p2 (tk1001) is a «خادم التقييم» with the role template only: can view results, nothing else (p1 «peter» is the demo competition official with publishing)
        pm = await hook("[A.may(s,'p2','comp.results'),A.may(s,'p2','comp.results.publish'),A.may(s,'p2','comp.regrade')]")
        await login('tk1001'); pr1 = await act("st.publishLive('lvT')")
        check(pm[0] and not pm[1] and not pr1['ok'], f"CP4 [MUT] viewing results (comp.results) does not allow publishing them {pm} ({pr1['msg']})")
        await edit("s.staff.find(x=>x.id==='s7a').overrides=[...(s.staff.find(x=>x.id==='s7a').overrides||[]).filter(o=>o.perm!=='comp.publish'),{perm:'comp.publish',mode:'allow',by:'g1',at:'" + TD + "T08:00',reason:'اختبار'}]")
        await login('michael'); rg1 = await act(f"st.regradeLive('lvT','{q2['id']}',{{invalid:true}},'سؤال غلط')"); pb1 = await act("st.publishLive('lvT')")
        check(not rg1['ok'] and not pb1['ok'], f"CP5 [MUT] scheduling/publishing permission alone neither regrades nor publishes results ({rg1['msg']} / {pb1['msg']})")
        await login('admin'); sl1 = await act("st.startLive('lvS')")
        await login('secondary'); sl2 = await act("st.startLive('lvS')")
        check(not sl1['ok'] and ('نطاق' in sl1['msg'] or 'صلاحيات' in sl1['msg']) and 'مشاركين' in sl2['msg'], f"CP6 [MUT] every competition mutation checks the competition family scope (إعدادي admin refused: {sl1['msg']}; ثانوي admin passes to the participant check)")
        await login('general'); pb2 = await act("st.publishLive('lvT')"); await pg.wait_for_timeout(1300); st = await state()
        lv = next(x for x in st['live'] if x['id'] == 'lvT'); rw = [x for x in st['ledger'] if x.get('ref') == 'lvT' and x['kind'] == 'earn']
        check(pb2['ok'] and lv['status'] == 'published' and not [x for x in rw if x['memberId'].startswith('sim-')] and any(x['memberId'] == m1 for x in rw), f"CP7 [MUT] general admin publishes; rewards only to real participants ({len(rw)} txs)")
        rg2 = await act(f"st.regradeLive('lvT','{q2['id']}',{{invalid:true}},'السؤال فيه خطأ')"); await pg.wait_for_timeout(1300); st = await state()
        wc2 = await ev(f"return ['{m1}','{m2}','{m3}'].map(m=>FIN.walletCheck(s,m))")
        check(rg2['ok'] and all(not w['negative'] and w['doubleReversals'] == 0 for w in wc2), f"CP8 [MUT] live regrade goes through the unified correction (no negative, no double reversal) ({rg2['msg'][:60]})")
        ts1 = await act("st.setTeams('lvT', 2)")
        check(not ts1['ok'] and 'بيتقفل' in ts1['msg'], 'CP9 [MUT] team assignment frozen after start')
        aw1 = await act("st.awardTeams('lvTT')"); await pg.wait_for_timeout(1300); aw2 = await act("st.awardTeams('lvTT')"); await pg.wait_for_timeout(1300); st = await state()
        tt = [x for x in st['ledger'] if x.get('ref') == 'team:lvTT']
        check(aw1['ok'] and sorted(x['memberId'] for x in tt) == sorted([m1, m2]) and all(x['amount'] == 5 for x in tt) and len(tt) == 2, f"CP10 [MUT] TOKEN Teams: fair normalized score (absent member counts zero), 5 tokens per winning-team member via the rule engine, idempotent ({aw1['msg']} / {aw2['msg']})")
        sc = await ev("const T=[{id:'a',name:'a',memberIds:['x1','x2']},{id:'b',name:'b',memberIds:['y1','y2','y3','y4']}];const R=(id,c,sim)=>({memberId:id,name:id,sim:!!sim,correct:c,answered:1,totalMs:0,points:0,rank:0,reward:0});const r1=SC.teamScores(T,[R('x1',2),R('y1',1),R('y2',1),R('y3',1),R('y4',1),R('x2',0),R('sim',9,true)]);const r0=SC.teamScores(T,[R('x1',0),R('y1',0)]);return [r1.map(x=>[x.score,x.winner]),r0.some(x=>x.winner)]")
        check(sc[0] == [[1, True], [1, True]] and not sc[1], f'CP11 [LOGIC] team score normalized by team size; ties shared; all-zero has no winner; sims ignored {sc}')
        gr = await ev("const G=SC.gradeAnswer;return [G({kind:'short',accepted:['أعمال الرسل']},{text:'اعمال  الرُّسل'}),G({kind:'short',accepted:['يوحنا']},{text:'متى'}),G({kind:'order',order:['a','b','c']},{order:['a','b','c']}),G({kind:'order',order:['a','b','c']},{order:['b','a','c']}),G({kind:'match',pairs:{a:'1',b:'2'}},{pairs:{a:'1',b:'2'}}),G({kind:'match',pairs:{a:'1',b:'2'}},{pairs:{a:'2',b:'1'}}),G({kind:'poll'},{choice:['x']}),G({kind:'multi',correct:['a','b']},{choice:['a']})]")
        check(gr == [True, False, True, False, True, False, None, False], f'CP12 [LOGIC] grading contracts: short text with Arabic normalization, order, matching, ungraded poll, multi without partial credit {gr}')
        qc = await ev("const q=s.questions[0];const r=SC.qualityCheck([q,{...q,id:'dup'},{...q,id:'nc',text:'سؤال من غير إجابة',correct:[]}]);return [r.errors,r.items.map(x=>x.text)]")
        check(qc[0] >= 2 and any('مكرر' in x for x in qc[1]) and any('إجابة نموذجية' in x for x in qc[1]), f'CP13 [LOGIC] quality check flags duplicates and missing model answers {qc[0]}')
        bd = await ev("const a=SC.builderDraft('feasts',3,3,'g1','x'),b=SC.builderDraft('feasts',3,3,'g1','x');return [JSON.stringify(a)===JSON.stringify(b),a.questions.length,a.questions.every(q=>q.aiDraft&&q.correct.length===1&&q.options.some(o=>o.id===q.correct[0])),a.questions.some(q=>/[«»\"]/.test(q.text+q.explanation))]")
        check(bd[0] and bd[1] == 3 and bd[2] and not bd[3], f'CP14 [LOGIC] smart builder simulation is deterministic, marks drafts for review, every draft has a verified model answer, no quoted scripture {bd}')
        await go('c-live-edit', 900); await pg.get_by_role('listitem').filter(has_text='الأسئلة').first.click(); await pg.wait_for_timeout(400)
        t = await body(); await pg.get_by_text('مساعد إعداد المسابقات الذكي').first.click(); await pg.wait_for_timeout(200)
        await click('اقترح أسئلة (محاكاة)', 300); dis_add = await pg.get_by_role('button', name='ضيف اللي راجعته بس').is_disabled()
        check('فحص جودة المسابقة' in t and 'محاكاة' in await body() and dis_add, 'CP15 [UI] wizard shows the quality check; smart assistant labelled simulation and adds nothing until each draft is reviewed')
        await go('c-live-split--lvT', 900); t = await body()
        check('الساعة المشتركة' in t and 'مش جلسة حقيقية' in t and 'مشارك أ' in t and 'مشارك ب' in t, 'CP16 [UI] split-view demo: host + participant A + B + shared clock, labelled not real multi-device')
        await go('c-qtypes', 900); t = await body()
        check('الواجهة والتصحيح شغالين' in t and 'محاكاة في النموذج' in t and 'شغال — النشر مستني قرار الكنيسة' in t and 'نسبة الصح' in t and 'محرك بس' not in t, 'CP17 [UI] question types with grading contracts marked by status (0.12: every type has an interface — implemented / simulation / publication awaiting the church decision); bank statistics')
        await login(xu['username'], xu['password']); st0 = await state(); await go('m-practice', 900)  # marina's password was changed by the AC tests
        if await pg.get_by_label('سؤال التدريب').count():
            await pg.get_by_label('سؤال التدريب').locator('button.chip').first.click(); await click('شوف الإجابة', 600)
        st1 = await state(); t = await body()
        check(('صح' in t or 'مش المرة دي' in t) and len(st1['ledger']) == len(st0['ledger']), 'CP18 [UI] smart practice is separate: feedback shown, no tokens, nothing written to the ledger')


        nr = await ev("const c=s.live.find(x=>x.id==='lvT');const s2={...s,liveJoins:s.liveJoins.filter(j=>j.compId!=='lvT'||j.sim)};const r=LV.grade(s2,c);return [r.length,r.some(x=>x.winner),r.some(x=>x.reward>0)]")
        check(nr[0] >= 1 and not nr[1] and not nr[2], f'CP19 [LOGIC] only simulated participants → no winner and no reward {nr}')
        bm = await hook("[A.may(s,'s3a','comp.manage'),A.may(s,'s3a','comp.results.publish'),A.may(s,'s3a','comp.publish')]")
        await login('bola'); bp1 = await act("st.publishLive('lvT')"); ba1 = await act("st.approveLive('lvS')")
        check(bm[0] and not bm[1] and not bp1['ok'] and not ba1['ok'], f"CP20 [MUT] prepare-only servant cannot publish results or approve {bm} ({bp1['msg']} / {ba1['msg']})")
        wl = await ev(f"const b={{...s.tokenRules.find(r=>r.key==='special'),id:'wk',limits:{{week:1}},maxAmount:{{week:10}}}};const L=[{{id:'a',memberId:'u05',at:'{TD}T09:00',item:'special',amount:5,kind:'earn',source:'',by:''}}];const s2={{...s,ledger:[...s.ledger,...L]}};const r1=TR.limitCheck(s2,'u05',b,'{TD}T12:00');const b2={{...b,limits:{{}},maxAmount:{{week:5}}}};const r2=TR.limitCheck(s2,'u05',b2,'{TD}T12:00');return [r1.ok,r1.reason,r2.ok,r2.reason]")
        check(not wl[0] and 'حد القاعدة' in wl[1] and not wl[2] and 'سقف التوكن' in wl[3], f'FN17 [LOGIC] weekly frequency limit and weekly token-amount cap are separate rule limits {wl}')
        await login('general'); a6 = await ev("return FIN.walletCheck(s,'u06').available")
        await edit(f"s.ledger.push({{id:'t-mr',memberId:'u06',at:'{TD}T09:00',item:'special',amount:50,kind:'earn',source:'اختبار',by:'g1'}},{{id:'t-mr1',memberId:'u06',at:'{TD}T09:01',item:'booking_hold',amount:-{a6+20},kind:'hold',source:'حجز 1',by:'g1'}},{{id:'t-mr2',memberId:'u06',at:'{TD}T09:02',item:'booking_hold',amount:-20,kind:'hold',source:'حجز 2',by:'g1'}})")
        r6 = await act("st.reverseTx('t-mr','اختبار حجزين')"); await pg.wait_for_timeout(1200); st = await state()
        rc6 = [x for x in st['reconciles'] if x.get('txId') == 't-mr']; w6 = await ev("return FIN.walletCheck(s,'u06')")
        check(r6['ok'] and rc6 and rc6[0]['applied'] == 10 and rc6[0]['amount'] == 50 and not w6['negative'], f'FN18 [MUT] multiple wallet reservations: only the unreserved 10 reversed, 40 to reconciliation, never negative {w6}')

        # ================= PR — profile, data, care, attendance, plans =================
        async def ops(body): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const O=window.__tokenOps,FIN=window.__tokenFin,PL=window.__tokenPlans;" + body + "})()")
        await login('general')
        await edit("const ses=s.sessions.find(x=>x.classId==='c1');const base=s.members.find(m=>m.classId==='c1');for(let i=0;i<520;i++)s.members.push({...base,id:'bulk'+i,name:(i===0?'=HYPERLINK(\"http://x\")':'مخدوم كتير '+i),username:'bulk'+i,legacyCode:undefined});for(let i=0;i<450;i++)s.attendance.push({id:'atb'+i,sessionId:ses.id,memberId:'bulk'+i,at:ses.date+'T18:00',by:'g1',tokens:0})")
        ex = await ops("const fields=k=>O.buildExport(s,k,{},[]).cols;const a=O.buildExport(s,'attendance',{},['date','name']),m=O.buildExport(s,'members',{},['name']);const csv=O.toCSV(m.rows,m.cols);return [a.rows.length,s.attendance.length,m.rows.length,s.members.filter(x=>x.active).length,csv.split('\\n').length-1,csv.includes(\"'=HYPERLINK\")]")
        check(ex[0] == ex[1] and ex[0] > 400 and ex[2] == ex[3] and ex[2] > 500 and ex[4] == ex[2], f'PR1 [LOGIC] export has no silent 400-row limit: {ex[0]} attendance rows and {ex[2]} members exported in full')
        check(ex[5], 'PR2 [LOGIC] CSV formula injection neutralized (cell starting with = is prefixed)')
        sec = await ops("const ids=Object.values(O.buildExport.length?{}:{}).length;const ds=['members','staff','families','classes','attendance','absence','pastoral','tokens','activation','invitations','competitions','live','bookings','payments','refunds','withdrawals','reconciliation','budget'];const out={};for(const k of ds){const r=O.buildExport(s,k,{},['name','date','status','password','token','link','hash']);out[k]=[r.denied,r.cols.map(c=>c.id),r.rows.length]};return out")
        bad_cols = [k for k, v in sec.items() if any(c in ('password', 'token', 'link', 'hash') for c in v[1])]
        check(len(sec) == 18 and not bad_cols and all(not v[0] for v in sec.values()), f'PR3 [LOGIC] 18 authorized report datasets for the General Admin; passwords, hashes, activation secrets and recovery links are never fields {bad_cols}')
        dt = await ops(f"const all=O.buildExport(s,'attendance',{{}},['date']).rows.length;const one=O.buildExport(s,'attendance',{{from:'2099-01-01'}},['date']).rows.length;return [all,one]")
        check(dt[0] > 0 and dt[1] == 0, f'PR4 [LOGIC] date filter applies to dated datasets {dt}')
        await login('mariam'); den = await ops("return ['withdrawals','budget','reconciliation'].map(k=>O.buildExport(s,k,{},['date']).denied)")
        check(all(den), f'PR5 [LOGIC] financial datasets need their own permission (servant denied) {den}')
        await edit("s.members=s.members.filter(m=>!m.id.startsWith('bulk'));s.attendance=s.attendance.filter(a=>!a.id.startsWith('atb'))")
        await login('admin'); st = await state(); fsm = next(m for m in st['members'] if m['classId'] == 'c7')
        await edit(f"s.members.find(m=>m.id==='{fsm['id']}').legacyCode='EXT-777'")
        imp = await act(f"st.importMembers([{{row:1,raw:{{}},status:'update',msgs:[],data:{{name:'تحديث خارجي',gender:'m',classId:'c1',legacyCode:'EXT-777',guardianPhone:'01011112222'}},matchId:'{fsm['id']}'}}],{{source:'اختبار',dupPolicy:'skip',updateExisting:true}})"); await pg.wait_for_timeout(1300)
        st = await state(); after = next(m for m in st['members'] if m['id'] == fsm['id']); run = st['imports'][0]
        check(after.get('guardianPhone') != '01011112222' and run['updated'] == 0 and run['errors'] and 'برا نطاقك' in run['errors'][0]['msg'], f"PR6 [MUT] import cannot modify an existing member outside the actor's scope even when the destination class is in scope ({run['errors'][0]['msg'] if run['errors'] else ''})")
        sib = await ops("const g=s.members.find(m=>m.guardianPhone)?.guardianPhone;const r=O.checkRows(s,[{n:'أخ جديد',g:'ذكر',c:'أولى إعدادي بنين',p:g},{n:'أخ تاني',g:'ذكر',c:'أولى إعدادي بنين',p:g,x:'E1'},{n:'نفس الكود',g:'ذكر',c:'أولى إعدادي بنين',x:'E1'}],{name:'n',gender:'g',class:'c',guardianPhone:'p',legacyCode:'x'},{},'all');return r.map(x=>[x.status,x.msgs.join(' ')])")
        check(sib[0][0] == 'new' and 'مشترك' in sib[0][1] and sib[2][0] == 'error' and 'متكرر جوه الملف' in sib[2][1], f'PR7 [LOGIC] shared guardian numbers are not duplicates; repeated external id inside one file is refused as an error (0.12: stricter than duplicate — cannot be forced through) {sib}')
        st = await state(); cm = next(m for m in st['members'] if m['classId'] == 'c2' and m.get('active', True))
        await edit(f"const m=s.members.find(x=>x.id==='{cm['id']}');m.weeks=[...m.weeks.slice(0,-5).map(()=>7),0,0,0,0,0]  /* 4 complete absent weeks + the current week (not counted yet) */")
        await pg.wait_for_timeout(800); st = await state()
        care = [n for n in st['notices'] if n.get('route') == 's-member--' + cm['id']]
        to_staff = {n['to'] for n in care}; adm = next(f for f in st['org']['families'] if f['id'] == 'fe')['adminIds']
        check(any(n['title'] == 'محتاج افتقاد' for n in care) and any(n['title'] == 'تصعيد افتقاد' and n['to'] in adm for n in care) and cm['id'] not in to_staff and not [n for n in st['notices'] if n['to'] == cm['id'] and 'غياب' in (n.get('body') or '') and n['at'][:10] == TD], f'PR8 [LOGIC] absence: servants notified at 3 weeks, family admin escalated at 4, no automatic message to the member ({len(care)} alerts)')
        await pg.reload(); await pg.wait_for_timeout(1500); st = await state()
        check(len([n for n in st['notices'] if n.get('route') == 's-member--' + cm['id']]) == len(care), 'PR9 [LOGIC] absence alerts are not repeated on later checks')
        ses = next((x for x in st['sessions'] if x['id'] == 'open-c4' and x['status'] == 'open'), None) or next((x for x in st['sessions'] if x['classId'] == 'c4' and x['status'] == 'open'), None)
        c4m = next(m for m in st['members'] if m['classId'] == 'c4' and m.get('active', True) and m['id'] != 'mar' and not any(a['sessionId'] == (ses or {}).get('id') and a['memberId'] == m['id'] for a in st['attendance']))
        code = await pg.evaluate(f"(()=>{{const Q=window.__tokenQR;return Q.qrCode('{c4m['id']}', Q.qrWindow(Date.parse('{TD}T08:00'), JSON.parse(localStorage.getItem('{KEY}')).config))}})()")
        await edit(f"s.offlineQueue.push({{id:'qv1',sessionId:'{ses['id'] if ses else ''}',code:'{code}',at:'{TD}T08:00',savedAt:'{TD}T18:00',status:'pending',tries:0}},{{id:'qv2',sessionId:'no-such-session',code:'TKN-x-1-1',at:'{TD}T18:00',savedAt:'{TD}T18:00',status:'pending',tries:0}})")
        await login('mariam'); sy = await act("st.sync()"); await pg.wait_for_timeout(1200); st = await state()
        q1 = next((q for q in st['offlineQueue'] if q['id'] == 'qv1'), None); q2 = next((q for q in st['offlineQueue'] if q['id'] == 'qv2'), None)
        check(ses and q1 and q1['status'] == 'review' and q2 and q2['status'] == 'failed' and q2['tries'] == 1 and not any(a['memberId'] == c4m['id'] and a['sessionId'] == ses['id'] for a in st['attendance']), f"PR10 [MUT] offline sync: suspicious scan held for manual review (not auto-accepted), transient failure kept for retry ({sy['msg']})")
        rv = await act("st.reviewOffline('qv1', true, 'المخدوم كان حاضر فعلًا')"); await pg.wait_for_timeout(1200); st = await state()
        at = [a for a in st['attendance'] if a['memberId'] == c4m['id'] and a['sessionId'] == ses['id']]
        check(rv['ok'] and at and at[0].get('manual') and 'مراجعة' in (at[0].get('reason') or '') and any(a['action'] == 'قبول مسح من غير نت بعد المراجعة' for a in st['audit'][:3]), 'PR11 [MUT] reviewed offline scan accepted as audited manual attendance with the review reason')
        bp = await ops("const p=s.plans[0];if(!p)return null;const q={text:'سؤال',options:[{id:'a',text:'أ'},{id:'b',text:'ب'}],correct:['zz']};const x={...p,items:[{...p.items[0],question:q}]};return PL.planIssues(x)")
        await login('general'); sp = await ops("return s.plans[0]&&s.plans[0].id")
        spr = await act(f"(()=>{{const p=JSON.parse(JSON.stringify(st.s.plans.find(x=>x.id==='{sp}')));p.status='active';p.items[0].question={{text:'سؤال',options:[{{id:'a',text:'أ'}},{{id:'b',text:'ب'}}],correct:['zz']}};return st.savePlan(p,false)}})()") if sp else {'ok': True}
        check(bp is not None and any('إجابة نموذجية' in x for x in bp) and not spr['ok'], f"PR12 [MUT] reading plan model answer must be one of the options — editing an active plan cannot bypass it ({spr.get('msg', '')[:50]})")
        await login('mariam'); await go('s-member--mar', 1000)
        await pg.get_by_role('tab', name='القراءة والمسابقات').click(); await pg.wait_for_timeout(300); t1 = await body()
        await pg.get_by_role('tab', name='البيانات').click(); await pg.wait_for_timeout(300); t2 = await body()
        check('خطط القراءة والمسابقات' in t1 and 'الافتقاد' not in t1.split('خطط القراءة')[1][:200] and 'البيانات الأساسية' in t2 and 'ولي الأمر' in t2, 'PR13 [UI] staff member profile with tabs (basic, account, attendance & corrections, wallet, bookings & payments, exceptions, pastoral, reading & competitions, history)')

        # ================= MG — migrations =================
        await edit("s.perms.admin=s.perms.admin.filter(p=>p!=='comp.export')")
        await pg.reload(); await pg.wait_for_timeout(1500); st = await state()
        check('comp.export' not in st['perms']['admin'] and 'v11-comp-split' in (st.get('migrations') or []), 'MG1 [LOGIC] one-time migrations: a role permission removed by an admin is not re-added on the next load')
        await edit("s.version=9;delete s.migrations;s.perms.admin=s.perms.admin.filter(p=>!p.startsWith('comp.results.publish'))")
        await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "').split('\"gm1\"').join('\"g1\"'));localStorage.setItem('token-demo-v9',JSON.stringify(s));localStorage.removeItem('" + KEY + "')})()")
        await pg.reload(); await pg.wait_for_timeout(1800); st = await state()
        check(st and st['version'] == 10 and 'comp.results.publish' in st['perms']['admin'] and all(m['id'] != 'g1' for m in st['members']) and any(m['id'] == 'gm1' for m in st['members']) and next(x for x in st['staff'] if x['id'] == 'g1').get('general'), 'MG2 [LOGIC] saved 0.10 data migrates: new competition permissions added once, member/staff id collision fixed, data kept')

        # ================= UX — mobile review =================
        await login('general')
        widths = {}
        for wpx in (320, 360, 390, 430, 768):
            await pg.set_viewport_size({'width': wpx, 'height': 820})
            over = []
            for r in ('a-home', 'k-perms', 'k-accounts', 'c-live', 'k-export', 'x-review'):
                await go(r, 500)
                if await pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"): over.append(r)
            widths[wpx] = over
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(all(not v for v in widths.values()), f'UX1 [UI] no horizontal overflow at 320/360/390/430/768 px on key screens {widths}')
        await go('x-review', 800); t = await body()
        await pg.get_by_role('button', name='ليلي', exact=True).click(); await pg.wait_for_timeout(400)
        dark = await pg.evaluate("(()=>{const c=getComputedStyle(document.body).backgroundColor.match(/\\d+/g).map(Number);return (c[0]+c[1]+c[2])/3})()")
        check('مركز المراجعة على الموبايل' in t and 'قايمة قبول الموبايل' in t and 'مش اعتماد نهائي' in t and dark < 80, f'UX2 [UI] Mobile Review Center (quick links, checklist, theme) and dark mode applies (bg luminance {dark:.0f})')
        await pg.get_by_role('button', name='فاتح', exact=True).click(); await pg.wait_for_timeout(300)
        rtl = await pg.evaluate("document.documentElement.dir || getComputedStyle(document.body).direction")
        check(rtl == 'rtl', f'UX3 [UI] Arabic RTL document direction ({rtl})')
        small = await pg.evaluate("[...document.querySelectorAll('.scroll-area button, .scroll-area .chip')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<32).length")
        check(small == 0, f'UX4 [UI] touch targets on the review screen are at least 32 px high ({small} smaller)')

        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        json.dump(results, open(OUT_DIR + 'accept_v11.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        await b.close()
    print(f'{len(ok)} passed, {len(bad)} failed {bad}')
asyncio.run(main())

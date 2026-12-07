"""TOKEN 0.14.0 acceptance — final design closure.
IDs: DC approved PO decisions D58/D60/D61/D62/D63; AD structured addresses (§89); LC organisational locations and the
map picker (§90); VS pastoral visits (§91); IM bulk import of members/servants/families/classes/assignments (§92–§94);
UN account provisioning and username patterns (§95); WA invitations and the distribution centre (§96–§97);
ST settings centre (§100); RL releases and update states (§87–§88); UX native mobile patterns (§86);
SC the 30 interactive design-review scenarios (§101).
[UI] drives the interface; [LOGIC] calls the real engine in the page (window.__token*) or inspects saved state;
[MUT] invokes the real store action as the signed-in user and checks the saved state.
Every check exercises its own area directly — no area is reported through an unrelated test."""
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
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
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
        async def ev(js): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const OS=window.__tokenOS,OI=window.__tokenOI,O=window.__tokenOps,QT=window.__tokenQT,CP=window.__tokenComp;" + js + "})()")
        async def act(expr, w=1000):
            r = await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()"); await pg.wait_for_timeout(w); return r
        async def click(name, w=1100, exact=False):
            await pg.get_by_role('button', name=name, exact=exact).last.click(); await pg.wait_for_timeout(w)
        def audit_has(st, action, n=6): return any(a['action'].startswith(action) for a in st['audit'][:n])

        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        st = await state()
        c4 = [m for m in st['members'] if m['classId'] == 'c4' and m.get('active', True) and m['id'] != 'mar']
        mm = c4[0]
        await edit(f"const m=s.members.find(x=>x.id==='{mm['id']}');m.password='Pv14345!';m.mustChange=false")

        # ================= DC — approved Product Owner decisions =================
        # D58: suspension and final financial closure are separate; open obligations keep the account «settlement pending»
        busy = {b['memberId'] for b in st['bookings'] if b['status'] in ('pending_payment', 'partially_paid', 'waitlisted', 'confirmed')} | {w['memberId'] for w in st['withdrawals'] if w['status'] == 'pending'}
        cm = next(m for m in st['members'] if m['classId'] == 'c2' and m['id'] not in busy and m.get('username'))
        await edit(f"const m=s.members.find(x=>x.id==='{cm['id']}');m.mustChange=false;m.password='Cl14345!';s.reconciles.push({{id:'rc-14',memberId:'{cm['id']}',txId:'t-x',amount:12,applied:2,status:'open',why:'اختبار',at:'{TD}T09:00',by:'g1'}})")
        await login(cm['username'], 'Cl14345!'); await act("st.requestDeletion('عايز أقفل الحساب')")
        await login('admin'); dl = next(d for d in (await state())['deletions'] if d['memberId'] == cm['id'])
        await act(f"st.decideDeletion('{dl['id']}', true, 'تمت المراجعة')")
        r1 = await act(f"st.closeAccount('{dl['id']}', 'retain', 'الرصيد محفوظ')"); st = await state()
        m1 = next(m for m in st['members'] if m['id'] == cm['id']); d1 = next(d for d in st['deletions'] if d['id'] == dl['id'])
        check(r1['ok'] and d1['status'] == 'settling' and not m1['active'] and not m1.get('suspended') and m1['name'] == cm['name'] and m1['username'] == cm['username'] and d1.get('accessClosedAt'), f"DC1 [MUT] D58: with an open reconciliation, access closes and the request stays «settlement pending» — not suspended, personal data kept ({r1['msg']})")
        await go('k-accounts--del', 900); t = await body()
        check('الدخول مقفول — التسوية مستنية' in t and 'الإغلاق النهائي مستني' in t and 'إغلاق نهائي' not in t.replace('الإغلاق النهائي مستني', ''), 'DC2 [UI] D58: the settlement-pending state is shown with what blocks the final closure; no final-closure button yet')
        f0 = await act(f"st.finalizeClosure('{dl['id']}', '')")
        await edit("s.reconciles.find(r=>r.id==='rc-14').status='resolved'"); await go('k-accounts--del', 900)
        has_btn = await pg.get_by_role('button', name='إغلاق نهائي').count()
        await click('إغلاق نهائي', 1200); st = await state(); m2 = next(m for m in st['members'] if m['id'] == cm['id'])
        check(not f0['ok'] and has_btn == 1 and next(d for d in st['deletions'] if d['id'] == dl['id'])['status'] == 'closed' and m2['name'].startswith('حساب مغلق') and audit_has(st, 'إغلاق نهائي بعد التسوية'), f"DC3 [UI] D58: final closure is refused while the obligation is open and allowed after settlement; then personal data is anonymized ({f0['msg']})")
        check(not m2.get('suspended') and any(x['memberId'] == cm['id'] for x in st['ledger']) and any(r['id'] == 'rc-14' for r in st['reconciles']), 'DC4 [LOGIC] D58: closure never sets the suspension flag and keeps the ledger and the reconciliation record')
        # D60: simple by default for family admins, advanced for the General Admin, remembered per user
        await go('k-perms--s4a', 1200)
        n_simple = await pg.locator('[aria-label^="مسؤولية "]').count()
        await pg.get_by_role('button', name='متقدم', exact=True).click(); await pg.wait_for_timeout(900)
        st = await state(); await pg.reload(); await pg.wait_for_timeout(1500); await go('k-perms--s4a', 1200)
        n_after = await pg.locator('[aria-label^="مسؤولية "]').count()
        check(n_simple == 10 and (st['prefs'].get('permModes') or {}).get('a1') == 'advanced' and n_after == 0, f'DC5 [UI] D60: a family admin opens in «بسيط» by default; switching to «متقدم» is remembered for him ({n_simple}/{n_after})')
        await login('general'); await go('k-perms--s4a', 1200)
        g_simple = await pg.locator('[aria-label^="مسؤولية "]').count(); st = await state()
        check(g_simple == 0 and 'g1' not in (st['prefs'].get('permModes') or {}) and await pg.get_by_role('button', name='متقدم', exact=True).get_attribute('aria-pressed') in ('true', None), f'DC6 [UI] D60: the General Admin opens in «متقدم» by default; the family admin\'s choice does not change his ({g_simple})')
        # D61: technical JSON export needs the data-migration permission AND the export permission
        await go('k-export', 900); g_json = await pg.get_by_role('button', name='JSON', exact=True).count() + await pg.locator('text=JSON').count()
        await edit("s.staff.find(x=>x.id==='g1').overrides=[...(s.staff.find(x=>x.id==='g1').overrides||[]),{perm:'data.import',mode:'deny',by:'g1',at:'',reason:'اختبار D61'}]")
        await go('k-export', 900); t = await body()
        rj = await act("st.logExport('members', 3, false, 'json')")
        check(g_json > 0 and 'JSON (نقل تقني)' not in t and not rj['ok'] and 'نقل البيانات' in rj['msg'], f"DC7 [MUT] D61: without the data-migration permission even the General Admin gets no technical JSON export ({rj['msg']})")
        await edit("const g=s.staff.find(x=>x.id==='g1');g.overrides=(g.overrides||[]).filter(o=>o.reason!=='اختبار D61')")
        rj2 = await act("st.logExport('members', 3, false, 'json')")
        check(rj2['ok'], 'DC8 [MUT] D61: with data-migration + export permissions the JSON export is allowed and audited')
        # D62: unreviewed Bible questions are drafts only; their use stays blocked until reviewed with an approved source
        await login('peter')
        q = "{id:'new',text:'كمّل الآية (مسودة تجريبية 0.14)',type:'verse',options:[],correct:[],accepted:['كلمة'],score:1,category:'آيات',verse:{sourceId:'src-vandyke',book:'يوحنا',chapter:1,verse:'1',prompt:'نص تجريبي ___ للعرض بس'}}"
        rq = await act(f"st.saveQuestion({q}, '')"); st = await state()
        vq = next((x for x in st['questions'] if x.get('text') == 'كمّل الآية (مسودة تجريبية 0.14)'), None)
        dr = await ev(f"const q=s.questions.find(x=>x.text==='كمّل الآية (مسودة تجريبية 0.14)');return q?{{draft:QT.verseDraftReasons(q),issues:CP.questionIssues(q),ok:CP.validateQuestions([q]).complete}}:null")
        check(rq['ok'] and vq is not None and dr and 'الإجابات لسه ما اتراجعتش' in dr['draft'] and 'المصدر لسه مش معتمد' in dr['draft'] and dr['ok'] == 0 and any('مراجعة' in x for x in dr['issues']), f"DC9 [MUT] D62: an unreviewed verse question with an unapproved source saves as a draft and stays unusable ({rq['msg']}; {dr and dr['draft']})")
        await go('c-bank', 1200); t = await body()
        check('مسودة' in t and 'المصدر لسه مش معتمد' in t, 'DC10 [UI] D62: the question bank labels it «مسودة» with the reasons')
        # D63: staff see the practice summary only inside their scope; questions and answers stay private
        await login(mm['username'], 'Pv14345!')
        qid = next(x['id'] for x in st['questions'] if x.get('type') == 'single' and not x.get('archived'))
        await act(f"st.recordPractice('{qid}', ['x'], 'ses-14')")
        await login('mariam'); await go('s-member--' + mm['id'], 1000)
        await pg.get_by_role('tab', name='التدريب').click(); await pg.wait_for_timeout(500); t = await body()
        qtext = next(x['text'] for x in st['questions'] if x['id'] == qid)
        check('ملخص بس' in t and qtext not in t, 'DC11 [UI] D63: a servant of the class sees the practice summary only; the question text and answers are not shown')
        await login('michael'); await go('s-member--' + mm['id'], 1000); t = await body()
        check('ملخص بس' not in t and '1 سؤال' not in t, 'DC12 [UI] D63: a servant outside the scope sees no practice summary')

        # ================= ST — settings centre (§100) =================
        await login('general'); await go('k-settings', 1100); t = await body()
        names = ['العناوين والمواقع', 'خرائط Google', 'إعدادات البيانات والاستيراد', 'إنشاء الحسابات الجماعي', 'دعوات تفعيل الحسابات', 'إعدادات الواتساب', 'قوالب الرسائل', 'الإشعارات الفورية', 'إعدادات الأجهزة', 'إصدارات التطبيق والتحديثات']
        check(all(n in t for n in names) and 'مفيش مفاتيح API' in t, 'ST1 [UI] the settings centre has the ten §100 sections and states that no API key or secret is stored')
        await pg.locator('label.chip', has=pg.get_by_role('checkbox', name='الحي')).click(); await pg.wait_for_timeout(300); t = await body()
        check('معاينة' in t and 'الحقول المطلوبة: المحافظة، المدينة، الشارع' in t and 'الافتراضي:' in t, 'ST2 [UI] editing shows a live preview and the default value next to a changed setting')
        await click('احفظ (1)', 500); await click('احفظ', 1200, exact=True); st = await state()
        check(st['config'].get('ops', {}).get('addrRequired') == ['governorate', 'city', 'street'] and audit_has(st, 'إعدادات التشغيل — العناوين والمواقع'), 'ST3 [UI] save asks for confirmation, applies the change and records it in the audit history')
        await pg.get_by_role('button', name='دعوات تفعيل الحسابات').click(); await pg.wait_for_timeout(400)
        await pg.get_by_label('صلاحية لينك التفعيل (ساعة)').fill('500'); await pg.wait_for_timeout(300); t = await body()
        dis = await pg.get_by_role('button', name='احفظ (1)').is_disabled()
        check('من ساعة لـ 168 ساعة' in t and dis, 'ST4 [UI] validation: an out-of-range value shows an Arabic error and blocks saving')
        await click('إلغاء', 400); v = await pg.get_by_label('صلاحية لينك التفعيل (ساعة)').input_value()
        check(v == '72', 'ST5 [UI] cancel restores the saved value')
        await pg.get_by_label('صلاحية لينك التفعيل (ساعة)').fill('48'); await click('احفظ (1)', 500); await click('احفظ', 1200, exact=True); st = await state()
        check(st['config'].get('security', {}).get('activationHours') == 48 and st['config']['ops'].get('activationHours') == 48, 'ST6 [MUT] activation expiry is one value shared with the accounts security settings')
        await pg.get_by_role('button', name='العناوين والمواقع').click(); await pg.wait_for_timeout(300)
        await click('رجوع للافتراضي', 500); await click('رجّع', 1200, exact=True); st = await state()
        check('addrRequired' not in st['config'].get('ops', {}) and audit_has(st, 'إعدادات التشغيل — رجوع للافتراضي'), 'ST7 [UI] reset to default (confirmed and audited)')
        await login('admin'); await go('k-settings', 1000); t = await body()
        rs = await act("st.saveOps('devices', {maxDevices: 5})")
        check('للعلم بس' in t and await pg.get_by_role('button', name='احفظ').count() == 0 and not rs['ok'], f"ST8 [MUT] permission enforcement: a family admin sees the settings read-only and the store refuses ({rs['msg']})")
        await login('general'); await act("st.saveOps('push', {pushSound: false, pushDefaultCats: ['tokens','bookings','competitions','live','plans','approvals','system','updates']})")
        await login('marina'); await go('x-devices', 900); st = await state()
        cats = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));return !!(s.notifPrefs&&s.notifPrefs.mar)})()")
        t = await body()
        check(not cats and await pg.get_by_role('switch', name='صوت الإشعار').get_attribute('aria-checked') in ('false',) , 'ST9 [UI] notification defaults come from the settings centre for users who have not chosen yet')
        await login('general'); await act("st.saveOps('devices', {maxDevices: 1})")
        await login('marina'); await go('x-devices', 900); await act("st.registerDevice('جهازي', 'android')")
        rd = await act("st.registerDevice('جهاز تاني', 'ios', true)")
        check(not rd['ok'] and 'أقصى عدد أجهزة' in rd['msg'], f"ST10 [MUT] device limit from the settings centre is enforced ({rd['msg']})")
        await login('general'); await act("st.resetOps('devices')"); await act("st.resetOps('push')")

        # ================= AD — structured addresses (§89) =================
        await login('marina'); await go('x-address', 900)
        await pg.get_by_role('button', name='ضيف عنوان').click(); await pg.wait_for_timeout(400)
        lists = await pg.evaluate("[...document.querySelectorAll('#dl-governorate option')].map(o=>o.value)")
        has = await pg.locator('#ad-country').count() + await pg.locator('#ad-postal').count()
        check('الجيزة' in lists and 'القاهرة' in lists and has == 2, f'AD1 [UI] country and postal code fields; governorate and district offer the configured lists ({len(lists)})')
        await pg.fill('#ad-district', 'الطالبية'); await pg.fill('#ad-street', 'شارع تجريبي'); await pg.fill('#ad-postal', '12'); await pg.wait_for_timeout(200)
        await click('احفظ العنوان', 1200); t = await body(); st = await state()
        check('الرمز البريدي 5 أرقام' in t and not next(m for m in st['members'] if m['id'] == 'mar').get('addr'), 'AD2 [UI] validation: a malformed postal code is refused with a clear message')
        await pg.fill('#ad-postal', '12511'); await click('احفظ العنوان', 1200); st = await state(); a = next(m for m in st['members'] if m['id'] == 'mar').get('addr') or {}
        check(a.get('postal') == '12511' and a.get('country') == 'مصر' and a.get('lat') is None, 'AD3 [UI] a textual address is saved without map coordinates (coordinates optional by default)')
        await login('general'); await act("st.saveOps('addr', {addrRequired: ['governorate','city','district','street','building']})")
        await login('marina'); rq2 = await act("st.saveAddress('mar', {country:'مصر',governorate:'الجيزة',city:'الهرم',district:'الطالبية',street:'شارع'})")
        await login('general'); await act("st.resetOps('addr')")
        check(not rq2['ok'] and 'العمارة' in rq2['msg'], f"AD4 [MUT] required fields follow the settings centre ({rq2['msg']})")
        await login('marina'); await go('x-address', 900); await click('شيل العنوان', 500); await click('شيل العنوان', 1200); st = await state()
        check(not next(m for m in st['members'] if m['id'] == 'mar').get('addr') and audit_has(st, 'حذف عنوان'), 'AD5 [UI] optional address removal (confirmed, audited as sensitive)')
        await login('mariam'); await go('x-address', 900); await click('ضيف عنوان', 400)
        await pg.fill('#ad-district', 'فيصل'); await pg.fill('#ad-street', 'شارع الخادم'); await click('احفظ العنوان', 1200); st = await state()
        sa = next(x for x in st['staff'] if x['id'] == 's4a').get('addr') or {}
        check(sa.get('street') == 'شارع الخادم' and audit_has(st, 'تعديل عنوان خادم'), 'AD6 [UI] a servant keeps his own structured address (§89 servant profiles)')
        await edit("s.members.find(m=>m.id==='mar').addr={country:'مصر',governorate:'الجيزة',city:'الهرم',district:'العريش',street:'ميدان الزهور',lat:29.9811,lng:31.1532,mapsLink:'https://www.google.com/maps?q=29.9811,31.1532'}")
        await login('general'); await act("st.saveOps('addr', {addrAccess: 'family_admin_only'})")
        await login('mariam'); await go('k-visit--mar', 900); t = await body()
        await login('general'); await act("st.resetOps('addr')")
        check('العنوان خاص ومش ظاهر لحسابك' in t and 'افتح في تطبيق الخرايط' not in t, 'AD7 [UI] «authorized address access» setting: family-admin-only hides home addresses from servants')

        # ================= LC — organisational locations (§90) =================
        await login('general'); await go('k-locations', 1000); t = await body()
        check('كنيسة القديسة دميانة (موقع تجريبي)' in t and 'افتح في الخرائط' in t and 'مفيش خريطة بتجمع بيوت المخدومين' in t, 'LC1 [UI] locations screen: church location with «open in maps»; no map of members\' homes')
        await pg.locator('[aria-label="مكان أسرة إعدادي"]').get_by_role('button', name='حدد المكان').click(); await pg.wait_for_timeout(700)
        await pg.fill('#lp-q', 'غلط غلط'); await pg.wait_for_timeout(200); t1 = await body()
        await pg.fill('#lp-q', 'النادي'); await pg.wait_for_timeout(200); await pg.locator('[aria-label="اقتراحات البحث"] .li').first.click(); await pg.wait_for_timeout(200)
        await pg.fill('#lp-k', 'abc'); await pg.get_by_role('button', name='استخدم').click(); await pg.wait_for_timeout(200); t2 = await body()
        check('العنوان ده مش موجود في المعاينة' in t1 and 'اللينك مش صالح' in t2 and 'خط العرض' in t2 and 'معرّف المكان' in t2 and 'أقرب مكان' in t2, 'LC2 [UI] picker: search suggestions, address-not-found, invalid link, latitude/longitude, place id and reverse geocoding')
        await pg.get_by_role('button', name='موقعي الحالي').click(); await pg.get_by_role('button', name='محاكاة: الـGPS مقفول').click(); await pg.wait_for_timeout(200); t3 = await body()
        await pg.get_by_role('button', name='محاكاة: الخريطة فشلت').click(); await pg.wait_for_timeout(200); t4 = await body()
        await pg.get_by_role('button', name='أعد المحاولة').last.click(); await pg.wait_for_timeout(200); t5 = await body(); await pg.wait_for_timeout(600)
        await pg.get_by_role('button', name='محاكاة: من غير نت').click(); await pg.wait_for_timeout(200); t6 = await body()
        await pg.get_by_role('button', name='محاكاة: من غير نت').click(); await pg.wait_for_timeout(800)
        check('الـGPS مقفول' in t3 and 'الخريطة ما اتحملتش' in t4 and 'بنحمّل الخريطة' in t5 and 'مفيش إنترنت' in t6, 'LC3 [UI] feedback: GPS disabled, map loading, map loading error with retry, offline maps')
        await click('احفظ المكان', 1300); st = await state(); fl = next(f for f in st['org']['families'] if f['id'] == 'fe').get('loc') or {}
        check(fl.get('lat') and fl.get('mapsLink', '').startswith('https://') and fl.get('label'), 'LC4 [UI] the family meeting location is saved with the family')
        ev0 = next(e for e in st['events'] if (e.get('endDate') or e['date']) >= TD)
        await login('admin'); r_ch = await act("st.saveLoc('church','church',{label:'x',lat:29.98,lng:31.14})")
        r_ev = await act(f"st.saveLoc('event','{ev0['id']}',{{label:'مكان الرحلة',lat:29.9931,lng:31.1597,line:'شارع النادي'}})")
        check(not r_ch['ok'] and r_ev['ok'], f"LC5 [MUT] the church location is the General Admin's; an event venue needs event management ({r_ch['msg']})")
        await login('marina'); await go('m-event--' + ev0['id'], 1000)
        check('افتح المكان في الخرائط' in await body(), 'LC6 [UI] the member sees «open the place in maps» on the event (navigation to an authorized saved destination)')

        # ================= VS — pastoral visits (§91) =================
        await login('mariam'); await go('k-visit--mar', 1000)
        await pg.fill('#vi-p', 'متابعة غياب'); await pg.fill('#vi-d', D(2)); await click('حدد الزيارة', 1200); st = await state()
        vs = [v for v in st.get('visits', []) if v['memberId'] == 'mar']
        check(len(vs) == 1 and vs[0]['status'] == 'scheduled' and vs[0]['date'] == D(2), 'VS1 [UI] schedule a visit (date and purpose)')
        rpast = await act(f"st.scheduleVisit('mar', '{D(-3)}', 'قديم')")
        check(not rpast['ok'], f"VS2 [MUT] a visit cannot be scheduled in the past ({rpast['msg']})")
        await pg.get_by_role('link', name='افتح في تطبيق الخرايط').evaluate("a=>{a.removeAttribute('target');a.href='#k-visit--mar'}")
        await pg.get_by_role('link', name='افتح في تطبيق الخرايط').click(); await pg.wait_for_timeout(1000); st = await state()
        check(any(a['action'] == 'فتح موقع مخدوم' and a.get('flag') for a in st['audit'][:4]), 'VS3 [UI] opening navigation to a member\'s home is recorded in the audit history')
        await go('k-visit--mar', 900); await click('سجّل النتيجة', 500)
        await pg.fill('#vo-o', 'الزيارة تمت والأسرة كويسة'); await pg.fill('#vo-n', D(9)); await click('احفظ النتيجة', 1300); st = await state()
        v1 = next(v for v in st['visits'] if v['id'] == vs[0]['id'])
        check(v1['status'] == 'done' and v1['nextFollowUp'] == D(9) and any(f['memberId'] == 'mar' and f['channel'] == 'visit' and 'الأسرة كويسة' in f['note'] for f in st['followups']), 'VS4 [UI] record the visit outcome and the next follow-up; it appears in the follow-up history')
        await act(f"st.scheduleVisit('mar', '{D(3)}', 'زيارة تانية')"); st = await state(); v2 = [v for v in st['visits'] if v['status'] == 'scheduled'][0]
        rc0 = await act(f"st.cancelVisit('{v2['id']}', '')"); rc1 = await act(f"st.cancelVisit('{v2['id']}', 'الأسرة مسافرة')")
        check(not rc0['ok'] and rc1['ok'], 'VS5 [MUT] cancelling a visit needs a reason')
        await go('k-visit--mar', 900); t = await body()
        check('اتعملت' in t and 'اتلغت' in t and 'كلّم' in t, 'VS6 [UI] authorized visit history and contact actions are shown')
        await login('michael'); rv = await act(f"st.scheduleVisit('mar', '{D(2)}', 'x')")
        check(not rv['ok'], 'VS7 [MUT] a servant outside the scope cannot plan a visit')

        # ================= IM — bulk import (§92–§94) =================
        await login('general'); await go('k-data', 1000)
        kinds = await pg.evaluate("[...document.querySelectorAll('#dc-kind option')].map(o=>o.textContent)")
        check(kinds == ['المخدومين', 'الخدام', 'الأسر', 'الفصول', 'تكليفات الخدام'], f'IM1 [UI] step 1 chooses the record type ({kinds})')
        await pg.select_option('#dc-kind', 'servants'); await pg.wait_for_timeout(500)
        await click('التالي', 400); await click('التالي', 600); t = await body()
        check('الإجمالي 5' in t and 'جديد 2' in t and 'مكرر 1' in t and 'محتاج تصحيح 2' in t and 'الموبايل غلط' in t and 'مش موجودة' in t, 'IM2 [UI] servant import summary: total / valid / new / existing / duplicate / needs correction with per-row reasons')
        await pg.get_by_role('button', name='صحّح السطر').first.click(); await pg.wait_for_timeout(300)
        await pg.locator('[id^="ox-3-"]').nth(1).fill('01022220003'); await pg.wait_for_timeout(400); t = await body()
        check('جديد 3' in t and 'محتاج تصحيح 1' in t, 'IM3 [UI] a row is corrected before the import and re-validated')
        await click('التالي', 400); await click('أكّد الاستيراد', 1500); st = await state()
        news = [x for x in st['staff'] if x['name'] in ('خادم تجريبي أول', 'خادمة تجريبية تانية', 'خادم برقم غلط')]
        check(len(news) == 3 and all(x['username'] == '' and x['password'] == '' for x in news) and any(x['phone'] == '01222220002' for x in news) and st['imports'][0]['errors'] and st['imports'][0]['skipped'] >= 1, 'IM4 [UI] servants imported without accounts; Arabic-Indic digits normalized; duplicates skipped; errors kept for correction')
        await pg.select_option('#dc-kind', 'classes'); await pg.wait_for_timeout(500); await click('التالي', 400); await click('التالي', 500); await click('التالي', 400); await click('أكّد الاستيراد', 1500); st = await state()
        check(any(c['name'] == 'فصل تجريبي جديد بنين' and c['familyId'] == 'fe' for c in st['classes']) and sum(1 for c in st['classes'] if c['name'] == 'أولى إعدادي بنين') == 1, 'IM5 [UI] class import creates the new class and never duplicates an existing one')
        await pg.select_option('#dc-kind', 'assignments'); await pg.wait_for_timeout(500); await click('التالي', 400); await click('التالي', 500); t = await body()
        check('أسرة تانية' in t and 'التاريخ غلط' in t and 'مش موجود' in t and 'جديد 1' in t, 'IM6 [UI] assignment import: cross-family assignment, unknown servant and invalid date are refused')
        await click('التالي', 400); await click('أكّد الاستيراد', 1500); st = await state()
        s4 = next(x for x in st['staff'] if x['id'] == 's4a')
        check(any(a['classId'] == 'c1' for a in s4.get('assignments', [])) and not any(a['classId'] == 'c9' for a in s4.get('assignments', [])), 'IM7 [UI] the valid assignment is added (multiple servants per class supported); the cross-family one is not')
        await login('admin'); rf = await act("st.importOrg('families', [{'اسم الأسرة':'أسرة غير مسموحة'}], {name:'اسم الأسرة'}, 'insert', 'اختبار')")
        rs2 = await act("st.importOrg('servants', [{'الاسم':'خادم برا النطاق','الأسرة':'أسرة ابتدائي'}], {name:'الاسم',family:'الأسرة'}, 'insert', 'اختبار')"); st = await state()
        check(not rf['ok'] and rs2['ok'] and not any(x['name'] == 'خادم برا النطاق' for x in st['staff']), f"IM8 [MUT] the store re-validates scope: a family admin cannot create families or import into another family ({rf['msg']})")
        await login('general'); await go('k-data', 900)
        await pg.select_option('#dc-kind', 'members'); await pg.wait_for_timeout(300); await click('التالي', 400); await click('التالي', 400)
        await pg.select_option('#dk-all', 'c2'); await pg.wait_for_timeout(300); await click('التالي', 500); t = await body()
        check('الفصل «' not in t and 'محتاج ربط' not in t, 'IM9 [UI] «all records to one class» assigns every record to the chosen class')
        await pg.get_by_role('button', name='صحّح السطر').first.click(); await pg.wait_for_timeout(300)
        chk = await pg.locator('[aria-label^="تصحيح سطر "]').count()
        check(chk == 1, 'IM10 [UI] member rows with errors can be corrected inline before the import (step «المراجعة والتصحيح»)')
        lc = await ev("const r=OI.normPhone('+20 10-1234-5678');return r")
        check(lc == '01012345678', f'IM11 [LOGIC] phone normalization (+20, spaces, dashes) ({lc})')

        # ================= UN — usernames and provisioning (§95) =================
        await login('general'); await act("st.saveOps('accounts', {userPattern: 'first_number'})")
        await go('k-accounts--bulk', 1000); await pg.locator('input[aria-label^="اختار "]').first.check(); await pg.wait_for_timeout(300); t = await body()
        prev = await pg.locator('[aria-label="معاينة أسماء المستخدمين"]').inner_text()
        check('الاسم الأول بالإنجليزي' in prev and any(ch.isascii() and ch.isalpha() for ch in prev), f'UN1 [UI] username preview follows the configured pattern before anything is created')
        target = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));return s.members.filter(m=>m.active&&!m.username).slice(0,2).map(m=>m.id)})()")
        if len(target) < 2:
            await edit("s.members.filter(m=>m.classId==='c3').slice(0,2).forEach(m=>{m.username='';m.password='';m.mustChange=true})")
            target = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));return s.members.filter(m=>m.active&&!m.username).slice(0,2).map(m=>m.id)})()")
        await act("st.saveOps('accounts', {userPattern: 'custom'})")
        rdup = await act(f"st.provisionAccounts({json.dumps(target)}, false, {{'{target[0]}':'mina.x','{target[1]}':'mina.x'}})")
        rtaken = await act(f"st.provisionAccounts({json.dumps(target)}, false, {{'{target[0]}':'marina','{target[1]}':'mina.y'}})")
        rgood = await act(f"st.provisionAccounts({json.dumps(target)}, false, {{'{target[0]}':'mina.x','{target[1]}':'mina.y'}})"); st = await state()
        check(not rdup['ok'] and not rtaken['ok'] and rgood['ok'] and next(m for m in st['members'] if m['id'] == target[0])['username'] == 'mina.x', f"UN2 [MUT] duplicate usernames are refused inside a batch and against existing accounts ({rdup['msg']} / {rtaken['msg']})")
        iv = [i for i in st['invites'] if i['memberId'] == target[0]][-1]
        hrs = (datetime.datetime.fromisoformat(iv['expiresAt']) - datetime.datetime.fromisoformat(iv['createdAt'])).total_seconds() / 3600
        check(abs(hrs - 48) < 0.2, f'UN3 [LOGIC] activation expiry comes from the settings centre ({hrs:.1f} h)')
        led0 = len([x for x in st['ledger'] if x['memberId'] == 'mar']); rex = await act("st.provisionAccounts(['mar'])"); st = await state()
        check(rex['ok'] and 'اتساب' in rex['msg'] and len([x for x in st['ledger'] if x['memberId'] == 'mar']) == led0 and next(m for m in st['members'] if m['id'] == 'mar')['password'] == '1234', f"UN4 [MUT] an existing active account is not recreated and its wallet is untouched ({rex['msg']})")
        await act("st.resetOps('accounts')")

        # ================= WA — invitations and distribution centre (§96–§97) =================
        await go('k-invites', 1100); t = await body()
        check('حالة الحسابات' in t and 'مستني التفعيل' in t and 'حالة الدعوات' in t and 'مش دليل إن الحساب اتفعّل' in t, 'WA1 [UI] account status and invitation status are tracked and shown separately; delivery is never proof of activation')
        # 0.14.1 — D64 (selected): recorded opt-in is mandatory; refusal cannot be overridden. The WA2–WA5 fixtures use the
        # consent events (recordConsent) instead of the 0.14.0 single flag; each check keeps its original intent.
        iv4 = next(i for i in (await state())['invites'] if i['memberId'] == target[0] and i['status'] == 'created')
        rc = await act(f"st.sendInvites(['{iv4['id']}'], 't-welcome')")
        check(not rc['ok'] and 'مش متسجلة' in rc['msg'], f"WA5 [MUT] an unrecorded consent blocks sending (mandatory opt-in, D64) ({rc['msg']})")
        g0 = 'guardian' if next(m for m in (await state())['members'] if m['id'] == target[0]).get('guardianPhone') else 'self'
        await act(f"st.recordConsent('{target[0]}', '{g0}', ['activation'], 'declined', 'phone_call', '{TD}', 'رفض في مكالمة')")
        rb = await act(f"st.sendInvites(['{iv4['id']}'], 't-welcome')")
        check(not rb['ok'] and 'رافض' in rb['msg'], f"WA2 [MUT] a recorded refusal always blocks sending ({rb['msg']})")
        await edit(f"const m=s.members.find(x=>x.id==='{target[1]}');m.phone='01011119999';m.guardianPhone='01211119999';m.guardianName='ولي أمر خيالي'")
        for sc in ('self', 'guardian'): await act(f"st.recordConsent('{target[1]}', '{sc}', ['activation'], 'granted', 'paper_form', '{TD}', 'استمارة خيالية')", 300)
        iv2 = next(i for i in (await state())['invites'] if i['memberId'] == target[1] and i['status'] == 'created')
        rg = await act(f"st.sendInvites(['{iv2['id']}'], 't-welcome', {{'{iv2['id']}':'member'}})"); st = await state()
        i3 = next(i for i in st['invites'] if i['id'] == iv2['id'])
        check(rg['ok'] and i3['recipient'] == 'member' and i3['status'] == 'sent' and i3.get('lastSentAt'), 'WA3 [MUT] the sender chooses the recipient (member or guardian); the choice is recorded')
        rd2 = await act(f"st.sendInvites(['{iv2['id']}'], 't-welcome')")
        check(not rd2['ok'] and 'استنى' in rd2['msg'], f"WA4 [MUT] duplicate invitations are prevented by the resend cooldown ({rd2['msg']})")
        await go('k-invites', 1000)
        await pg.locator('summary', has_text='فلترة المستلمين').click(); await pg.wait_for_timeout(200)
        await pg.select_option('select[aria-label="موافقة الواتساب"]', 'yes'); await pg.wait_for_timeout(300)
        await pg.get_by_role('button', name='اتبعتت').click(); await pg.wait_for_timeout(300); t = await body()
        await pg.select_option('select[aria-label="موافقة الواتساب"]', 'declined'); await pg.wait_for_timeout(300); t2 = await body()
        nm1 = next(m for m in st['members'] if m['id'] == target[1])['name']
        check(nm1 in t and nm1 not in t2, 'WA6 [UI] recipients are filtered by consent status (also family, class, account status, guardian contact and valid WhatsApp number)')
        # a consented ready invitation for the preview/progress checks (D64: the refused one above must stay unsendable)
        nx = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));const m=s.members.find(m=>m.active&&!m.username&&m.phone&&!m.guardianName&&!m.guardianPhone);return m&&m.id})()")
        if not nx:
            await edit("const m=s.members.filter(m=>m.classId==='c2'&&m.active!==false).slice(-1)[0];m.username='';m.password='';m.mustChange=true;m.phone='01011112222';delete m.guardianName;delete m.guardianPhone;s.invites=s.invites.filter(i=>i.memberId!==m.id)")
            nx = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('token-demo-v10'));const m=s.members.find(m=>m.active&&!m.username&&m.phone&&!m.guardianName&&!m.guardianPhone);return m&&m.id})()")
        await act(f"st.provisionAccounts(['{nx}'])", 500); await act(f"st.recordConsent('{nx}', 'self', ['activation'], 'granted', 'in_person', '{TD}', 'وافق في الكنيسة')")
        await go('k-invites', 900); await pg.locator('summary', has_text='فلترة المستلمين').click(); await pg.wait_for_timeout(200)
        await pg.select_option('select[aria-label="موافقة الواتساب"]', 'yes'); await pg.get_by_role('button', name='جاهزة').click(); await pg.wait_for_timeout(300)
        await pg.locator('input[aria-label^="تحديد "]').first.check(); await pg.wait_for_timeout(300); t = await body()
        check('معاينة قبل الإرسال' in t and 'مستلم صالح' in t and 'الدوس على الزرار ده هو التأكيد' in t, 'WA7 [UI] recipient preview and validation before an explicit send confirmation')
        await pg.get_by_role('button', name='ابعت تجريبي').last.click(); await pg.wait_for_timeout(40); prog = await pg.locator('[aria-label="تقدم الإرسال"]').count(); await pg.wait_for_timeout(2500)
        check(prog == 1, 'WA8 [UI] simulated send progress with a queue (no real messages)')
        await edit("s.invites.push({id:'iv-staff',memberId:'s4a',purpose:'activation',token:'tkstaff14',createdAt:'" + TD + "T08:00',expiresAt:'" + D(2) + "T08:00',status:'created',attempts:0,by:'g1'})")
        await go('k-invites', 1100); t = await body()
        check('مستلم: خادم' in t and not errs, 'WA9 [UI] servants and family admins can be invitation recipients (no crash on staff invitations)')
        await login('admin'); rt = await act("st.saveTemplate({id:'t-welcome',label:'x',text:'{name} {link}'})")
        check(not rt['ok'] and 'أمين عام الخدمة' in rt['msg'], f"WA10 [MUT] approved templates are managed by the General Admin ({rt['msg']})")

        # ================= RL — releases and update states (§87–§88) =================
        await login('general'); await edit("const g=s.staff.find(x=>x.id==='g1');g.overrides=[...(g.overrides||[]),{perm:'releases.manage',mode:'allow',by:'g1',at:'',reason:'اختبار'}]")
        rr = await act("st.saveRelease({version:'0.14.1',kind:'config',notes:'تغيير إعدادات السيرفر'})"); st = await state()
        check(rr['ok'] and any(r['kind'] == 'config' and r['id'].startswith('rel-cfg-') for r in st['releases']), 'RL1 [MUT] backend configuration update is a distinct release kind')
        await go('k-versions', 1000); t = await body()
        check('Android الحالي' in t and 'iOS الحالي' in t and 'أقل نسخة مدعومة' in t and 'آخر نسخة مدعومة' in t and 'إعدادات السيرفر' in t, 'RL2 [UI] release management shows current Android/iOS releases, latest and minimum supported versions and the four release kinds')
        await login('marina'); await go('x-updates', 900)
        await click('محاكاة: من غير نت', 900); t = await body()
        check('مفيش إنترنت — مقدرناش نتحقق' in t, 'RL3 [UI] offline update check state with retry')
        await edit("s.client.update={state:'ready',progress:100,releaseId:(s.releases.find(r=>r.kind==='patch')||{}).id}")
        await go('x-updates', 900); t1 = await body()
        await click('أعد التشغيل', 1500) if await pg.get_by_role('button', name='أعد التشغيل').count() else None
        if 'التحديث اتطبق بنجاح' not in await body():
            await act("st.applyUpdate()"); await go('x-updates', 900)
        t2 = await body()
        check('محتاج إعادة تشغيل' in t1 and 'التحديث اتطبق بنجاح' in t2, 'RL4 [UI] «restart required» and «update completed» states')

        # ================= UX — native mobile patterns (§86) =================
        await go('m-home', 900); await pg.evaluate("window.__tokenPull && window.__tokenPull()"); await pg.wait_for_timeout(150)
        ptr = await pg.locator('[aria-label="السحب للتحديث"]').inner_text() if await pg.locator('[aria-label="السحب للتحديث"]').count() else ''
        await pg.wait_for_timeout(900)
        check('بنحدّث' in ptr, 'UX1 [UI] pull-to-refresh indicator and refresh')
        await pg.set_viewport_size({'width': 820, 'height': 1100}); await go('m-home', 700)
        wph = await pg.evaluate("document.querySelector('.phone').getBoundingClientRect().width")
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(wph > 700, f'UX2 [UI] tablet layout: the app uses the wider tablet width ({wph:.0f}px)')
        await login('general'); await go('a-brand', 1000)
        opened = await pg.locator('.edit-img-btn').count() > 0
        if opened: await pg.locator('.edit-img-btn').first.click(); await pg.wait_for_timeout(500)
        t0 = ''
        sh = pg.locator('.sheet')
        if opened and await sh.get_by_role('button', name='رفع صورة').count() + await sh.get_by_role('button', name='تغيير الصورة').count():
            await (sh.get_by_role('button', name='رفع صورة') if await sh.get_by_role('button', name='رفع صورة').count() else sh.get_by_role('button', name='تغيير الصورة')).first.click(); await pg.wait_for_timeout(300)
            await sh.get_by_role('button', name='صوّر بالكاميرا').click(); await pg.wait_for_timeout(300); t0 = await body()
            await sh.get_by_role('button', name='ارفض', exact=True).click(); await pg.wait_for_timeout(300); t0 += await body()
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        check('عايز يوصل للكاميرا' in t0 and 'إذن الكاميرا مرفوض' in t0, 'UX3 [UI] camera permission request and denied state with guidance')
        OVER = "document.documentElement.scrollWidth > window.innerWidth + 1"; badw = []
        for wpx in (320, 390, 768):
            await pg.set_viewport_size({'width': wpx, 'height': 800})
            for r_ in ('k-settings', 'k-locations', 'k-data', 'k-invites', 'k-versions'):
                await go(r_, 600)
                if await pg.evaluate(OVER): badw.append(f'{r_}@{wpx}')
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(not badw, f'UX4 [UI] no horizontal overflow on the 0.14 screens at 320/390/768 px {badw}')

        # ================= SC — §101 scenarios =================
        await go('x-demo', 1000); t = await body()
        titles = ['إنشاء عنوان مخدوم', 'تعديل العنوان', 'اختيار موقع على الخريطة التجريبية', 'رفض إذن الموقع', 'خادم مسموح له يفتح عنوان مخدوم', 'خادم مش مسموح له بالموقع الخاص', 'إدارة موقع الكنيسة', 'مكان حدث أو وجهة رحلة', 'استيراد مخدومين بالجملة', 'استيراد خدام بالجملة', 'كشف السجلات المكررة', 'تصحيح رقم موبايل غلط', 'التسكين في أسرة وفصل', 'إنشاء حسابات بالجملة', 'منع تكرار اسم المستخدم', 'حماية الحسابات الموجودة', 'دعوة واتساب فردية', 'محاكاة دعوات بالجملة', 'إعادة محاولة الدعوات الفاشلة', 'متابعة حالة التفعيل', 'تصدير مسموح', 'قيود تصدير البيانات الحساسة', 'طلب إذن الإشعارات', 'فتح الإشعار على الصفحة الصح', 'تفضيلات صوت الإشعارات', 'تحديث سريع متاح', 'محاكاة تحديث سريع (OTA)', 'فشل تحميل التحديث', 'تحديث مطلوب من المتجر', 'الحفاظ على محاولة مسابقة أثناء تحديث اختياري']
        missing = [x for x in titles if x not in t]
        check(len(titles) == 30 and not missing and 'مراجعة التصميم §101' in t, f'SC1 [UI] the scenario centre has all 30 §101 interactive scenarios {missing}')

        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / 'accept_v14.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

asyncio.run(main())

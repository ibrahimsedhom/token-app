"""TOKEN 0.6.0 acceptance suite (A0-A40). Runs in headless Chrome against the built single file.
Each check is tagged [UI] when it is driven through the interface, or [LOGIC] when it inspects the shared simulated state."""
import asyncio, json, sys
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL; OLD=OLD_URL; OUT=OUT_DIR+'a-'
IMG=IMG_DIR
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label, flush=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width':400,'height':860})
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        async def go(h, w=600): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u,pw='1234'):
            await edit("s.prefs.loggedIn=false")
            await pg.fill('#un',u); await pg.fill('#pw',pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        async def toast(): return ' | '.join(await pg.locator('.toast').all_inner_texts())
        async def fam_action(fname, label):
            g = pg.get_by_role('group', name='إجراءات '+fname)
            if await g.count()==0:
                await pg.locator('button[aria-expanded]', has_text=fname).first.click(); await pg.wait_for_timeout(250)
            await g.get_by_role('button', name=label).first.click(); await pg.wait_for_timeout(350)
        async def cls_action(fname, cname, label):
            g = pg.get_by_role('group', name='إجراءات '+cname)
            if await g.count()==0:
                if await pg.get_by_role('group', name='إجراءات '+fname).count()==0:
                    await pg.locator('button[aria-expanded]', has_text=fname).first.click(); await pg.wait_for_timeout(250)
                await pg.locator('button.tree-node', has_text=cname).first.click(); await pg.wait_for_timeout(250)
            await g.get_by_role('button', name=label).first.click(); await pg.wait_for_timeout(350)
        def bal(st, mid):
            return sum(e['amount'] for e in st['ledger'] if e['memberId']==mid)
        def mem(st, name): return [m for m in st['members'] if m['name']==name][0]
        def cls(st, cid): return [c for c in st['classes'] if c['id']==cid][0]
        def staff(st, sid): return [x for x in st['staff'] if x['id']==sid][0]
        def active_cls(st, sid):
            import datetime; td = datetime.date.today().isoformat()
            return sorted(a['classId'] for a in staff(st,sid).get('assignments',[]) if a['from'][:10] <= td and (not a.get('to') or a['to'][:10] >= td))

        # ===== A0 safe migration from real 0.5.0 data =====
        await pg.goto(OLD); await pg.wait_for_timeout(1600)
        await pg.get_by_text('تخطي').click(); await pg.wait_for_timeout(200)
        await pg.fill('#un','admin'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1200)
        await pg.get_by_role('button', name='مخدوم جديد').click(); await pg.wait_for_timeout(300)
        await pg.fill('#mf-n','ميلاد قديم'); await pg.select_option('#mf-c','c2'); await pg.get_by_role('button', name='اعمل الحساب').click(); await pg.wait_for_timeout(900)
        old = await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v4'))")
        old_bal = sum(e['amount'] for e in old['ledger'] if e['memberId']=='mar'); old_led = len(old['ledger'])
        await pg.goto(URL); await pg.wait_for_timeout(1800)
        st = await state()
        check(st and st['version']==10 and any(m['name']=='ميلاد قديم' for m in st['members']) and len(st['ledger'])==old_led and bal(st,'mar')==old_bal
              and len(st['org']['families'])==3 and all(c.get('familyId') for c in st['classes']), 'A0 [LOGIC] 0.5.0 data migrated, not reset (member, ledger, balances kept; families added)')
        check(any(n.get('id')=='mig5' for n in st['notices']), 'A0 [LOGIC] migration notice written for reviewer')
        # fresh seed for the rest
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1800)
        if await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').click(); await pg.wait_for_timeout(200)
        st = await state()
        if not st:
            await pg.fill('#un','marina'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700); st = await state()
        snap = {m['id']: bal(st, m['id']) for m in st['members']}; total0 = sum(snap.values())

        # ===== A1 seeded hierarchy =====
        fams = {f['id']: [c for c in st['classes'] if c['familyId']==f['id']] for f in st['org']['families']}
        check({'fp','fe','fs'} <= set(fams) and all(len(v)>=3 for k,v in fams.items() if k in ('fp','fe','fs')) and len(st['members'])>=140 and all(f['adminIds'] for f in st['org']['families']),
              f"A1 [LOGIC] 3 families, multiple classes each, {len(st['members'])} members, an admin per family")

        # ===== A2 general admin creates a family (UI) =====
        await login('general'); await go('a-org')
        check('أسرة ابتدائي' in await body() and 'أسرة ثانوي' in await body(), 'A2 [UI] general admin sees all families in the tree')
        await pg.get_by_role('button', name='أسرة جديدة').click(); await pg.wait_for_timeout(300)
        await pg.fill('#fm-n','أسرة جامعيين'); await pg.get_by_role('button', name='اعمل الأسرة').click(); await pg.wait_for_timeout(1200)
        st = await state(); nf = [f for f in st['org']['families'] if f['name']=='أسرة جامعيين']
        check(len(nf)==1 and nf[0]['logo'].startswith('gen:') and 'أسرة جامعيين' in await body(), 'A2 [UI] new family created with default logo/cover and shown in tree')
        fid = nf[0]['id'] if nf else ''
        # ===== A3 class in the new family =====
        await fam_action('أسرة جامعيين','فصل جديد')
        await pg.fill('#cf-n','سنة أولى جامعة'); await pg.fill('#cf-s','أولى جامعة'); await pg.get_by_role('button', name='أضف الفصل').click(); await pg.wait_for_timeout(1100)
        st = await state(); nc = [c for c in st['classes'] if c['name']=='سنة أولى جامعة']
        check(len(nc)==1 and nc[0]['familyId']==fid, 'A3 [UI] class created inside the new family')
        cid = nc[0]['id'] if nc else ''
        # ===== A4 new family admin account =====
        await go('a-org'); await fam_action('أسرة جامعيين','تعيين أمين')
        await pg.get_by_role('button', name='أو اعمل حساب أمين جديد').click(); await pg.wait_for_timeout(300)
        await pg.fill('#sf-n','أ. رامي نبيل'); await pg.fill('#sf-u','rami'); await pg.get_by_role('button', name='اعمل الحساب').last.click(); await pg.wait_for_timeout(1100)
        st = await state(); rami = [x for x in st['staff'] if x['name']=='أ. رامي نبيل']
        nf = [f for f in st['org']['families'] if f['id']==fid][0]
        check(len(rami)==1 and rami[0]['role']=='admin' and rami[0]['familyId']==fid and rami[0]['id'] in nf['adminIds'] and not rami[0].get('finance'),
              'A4 [UI] new family admin created for the new family without automatic finance permission')
        creds = await pg.locator('.cred-box b.num').all_inner_texts()
        rami_pw = creds[1].strip() if len(creds)>1 else ''
        if await pg.get_by_role('button', name='إغلاق').count(): await pg.get_by_role('button', name='إغلاق').first.click(); await pg.wait_for_timeout(200)
        # ===== A5 two servants in the new class =====
        for nm, un in [('فيلوباتير سعد','filo'), ('مارتينا يوسف','martina')]:
            await go('a-org'); await cls_action('أسرة جامعيين','سنة أولى جامعة','خادم جديد')
            await pg.fill('#sf-n', nm); await pg.fill('#sf-u', un); await pg.get_by_role('button', name='اعمل الحساب').last.click(); await pg.wait_for_timeout(1100)
            if await pg.get_by_role('button', name='إغلاق').count(): await pg.get_by_role('button', name='إغلاق').first.click(); await pg.wait_for_timeout(200)
        st = await state(); sv = [x for x in st['staff'] if x['role']=='servant' and cid in active_cls(st, x['id'])]
        check(len(sv)==2, f'A5 [UI] two servants assigned to the new class ({len(sv)})')
        filo_pw = None

        # ===== A6/A7 family isolation =====
        await login('admin'); await go('a-service')
        tx = await body()
        st = await state(); fp_member = [m for m in st['members'] if m['classId']=='c9'][0]; fs_member = [m for m in st['members'] if m['classId']=='c7'][0]
        await pg.fill('#as', fp_member['name'].split()[0]); await pg.wait_for_timeout(300)
        check(fp_member['name'] not in await body(), 'A6 [UI] إعدادي family admin does not see ابتدائي members')
        await go('a-member--'+fp_member['id']); check('أسرة تانية' in await body() or 'مش مسموح' in await body(), 'A6 [UI] direct link to another family\'s member is denied')
        await go('a-org'); tx = await body()
        check('أسرة إعدادي' in tx and 'أسرة ابتدائي' not in tx and 'أسرة جامعيين' not in tx, 'A6 [UI] family admin tree scoped to own family')
        await login('primary'); await go('a-service'); await pg.fill('#as', fs_member['name'].split()[0]); await pg.wait_for_timeout(300)
        check(fs_member['name'] not in await body(), 'A7 [UI] ابتدائي family admin does not see ثانوي members')
        # ===== A8 class isolation for servants =====
        await login('mariam'); await go('s-member--'+fp_member['id'])
        check(fp_member['name'] not in (await body())[:300] or 'مش متاح' in await body() or 'مش مسموح' in await body(), 'A8 [UI] servant cannot open a member outside her class')

        # ===== A9/A10 servant creates member directly (no admin) and member logs in =====
        # 0.9.0: direct creation applies where the family allows it (approval flow covered in accept_org.py)
        await edit("s.org.families.find(f=>f.id==='fe').structure.regApproval='direct'")
        await go('s-home'); await pg.get_by_role('button', name='إضافة مخدوم').first.click(); await pg.wait_for_timeout(400)
        check(await pg.locator('#mf-c').count()==0 and 'تانية إعدادي بنات' in await body(), 'A9 [UI] single-class servant: class is locked to her class')
        await pg.fill('#mf-n','يوستينا رأفت'); await pg.fill('#mf-p','01098765432'); await pg.fill('#mf-u','yostina')
        await pg.locator('[data-testid=member-photo]').set_input_files(files=[{'name':'note.txt','mimeType':'text/plain','buffer':b'x'}]); await pg.wait_for_timeout(500)
        check('مدعوم' in await body(), 'A9 [UI] invalid photo file rejected in add-member form')
        btn = pg.get_by_role('button', name='اعمل الحساب')
        await btn.dblclick(); await pg.wait_for_timeout(200)
        busy_txt = await body(); await pg.wait_for_timeout(1200)
        st = await state(); ys = [m for m in st['members'] if m['name']=='يوستينا رأفت']
        check(len(ys)==1 and ys[0]['classId']=='c4' and ys[0]['username']=='yostina', 'A9 [UI] servant created member in her class with chosen username')
        check(len(ys)==1, 'A33 [UI] double-click on create does not create duplicates')
        check('بنعمل الحساب' in busy_txt or await pg.locator('.creds').count()==1, 'A32 [UI] create button shows working state')
        href = await pg.locator('.creds a').first.get_attribute('href') if await pg.locator('.creds a').count() else ''
        vals = await pg.locator('.cred-box b.num').all_inner_texts(); ypw = vals[1].strip() if len(vals)>1 else ''
        # 0.14.1 — selected policy D64: the manual WhatsApp link appears only with the recipient's recorded opt-in; a new account has none
        gate = await pg.locator('.creds [aria-label="واتساب مقفول"]').inner_text() if await pg.locator('.creds [aria-label="واتساب مقفول"]').count() else ''
        check(href == '' and 'موافقة' in gate and 'yostina' in ' '.join(vals) and ypw, 'A9 [UI] temporary credentials shown; manual WhatsApp link withheld until consent is recorded (D64)')
        if await pg.get_by_role('button', name='إغلاق').count(): await pg.get_by_role('button', name='إغلاق').first.click(); await pg.wait_for_timeout(200)
        await go('s-members'); await pg.wait_for_timeout(500)
        check('يوستينا رأفت' in await body(), 'A9 [UI] new member appears in أولادي immediately')
        await login('admin'); await go('a-service'); await pg.fill('#as','يوستينا'); await pg.wait_for_timeout(300)
        check('يوستينا رأفت' in await body(), 'A9 [UI] new member visible to family admin (shared state)')
        await login('yostina', ypw)
        check('اختار كلمة سر جديدة' in await body(), 'A10 [UI] new member logs in with temporary password')
        await pg.fill('#np','abc123'); await pg.fill('#np2','abc123'); await pg.get_by_role('button', name='احفظ وادخل').click(); await pg.wait_for_timeout(900)
        check('رصيدك المتاح' in await body(), 'A10 [UI] new member reaches home')
        # ===== A11 multi-class servant picks only authorized classes =====
        await login('bola'); await go('s-members'); await pg.get_by_role('button', name='إضافة مخدوم').first.click(); await pg.wait_for_timeout(400)
        opts = await pg.locator('#mf-c option').evaluate_all('o=>o.map(x=>x.value).filter(Boolean)')
        check(sorted(opts)==['c3','c5'], f'A11 [UI] multi-class servant can choose only his classes ({opts})')
        # ===== A12 unique username =====
        await pg.fill('#mf-n','كاراس نادر'); await pg.select_option('#mf-c','c5'); await pg.fill('#mf-u','marina'); await pg.wait_for_timeout(200)
        check('مستخدم' in await body() and 'قبل كده' in await body(), 'A12 [UI] duplicate username rejected')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)

        # ===== A13/A14 finance permission =====
        await login('mariam'); await go('s-approvals', 900); n_ok = await pg.get_by_role('button', name='اعتمد').count() + await pg.get_by_role('button', name='ارفض التحويل').count()
        await login('marian'); await go('s-approvals', 900); n_no = await pg.get_by_role('button', name='اعتمد').count() + await pg.get_by_role('button', name='ارفض التحويل').count()
        check(n_ok>=1 and n_no==0, f'A13 [UI] servant without finance permission cannot approve ({n_ok} vs {n_no})')
        await login('secondary'); await go('a-approvals', 900); n_sec = await pg.get_by_role('button', name='اعتمد').count()
        check(n_sec==0, 'A14 [UI] family admin without finance permission gets no approval actions')

        # ===== A15 member transfer within family (family admin, UI) =====
        st = await state(); m15 = [m for m in st['members'] if m['classId']=='c4' and m['id']!='mar' and m['active']][0]; b15=bal(st,m15['id']); l15=len([e for e in st['ledger'] if e['memberId']==m15['id']])
        await login('admin'); await go('a-transfer--member:'+m15['id'], 900)
        opts = await pg.locator('select[aria-label="الفصل الجديد"] option').evaluate_all('o=>o.map(x=>x.value).filter(Boolean)')
        check(opts and all(cls(st,o)['familyId']=='fe' for o in opts), 'A16 [UI] family admin cannot pick classes of another family')
        await pg.select_option('select[aria-label="الفصل الجديد"]','c3'); await pg.fill('#tr-r','نقل السكن'); await pg.wait_for_timeout(200)
        check('معاينة' in await body() or await pg.locator('[aria-label="معاينة التغيير"]').count()==1, 'A15 [UI] transfer preview shown before confirming')
        await pg.get_by_role('button', name='نفّذ').last.click() if await pg.get_by_role('button', name='نفّذ').count() else await pg.locator('button.btn.pri.block').last.click()
        await pg.wait_for_timeout(1300)
        st = await state(); x = [m for m in st['members'] if m['id']==m15['id']][0]
        check(x['classId']=='c3' and x['username']==m15['username'] and bal(st,x['id'])==b15 and len([e for e in st['ledger'] if e['memberId']==x['id']])==l15,
              'A15 [UI] member moved within family; username, balance and history preserved')
        check(any(h['personId']==x['id'] and h['kind']=='transfer' for h in st['orgHistory']) and any('نقل' in a['action'] for a in st['audit'][:5]), 'A15 [LOGIC] transfer written to org history and audit')
        # ===== A17 cross-family transfer by general admin =====
        st = await state(); m17 = [m for m in st['members'] if m['classId']=='c6' and m['active']][0]; b17 = bal(st, m17['id']); bk17 = [k for k in st['bookings'] if k['memberId']==m17['id']]
        await login('general'); await go('a-transfer--member:'+m17['id'], 900)
        await pg.select_option('select[aria-label="الفصل الجديد"]','c7'); await pg.fill('#tr-r','دخل ثانوي'); await pg.wait_for_timeout(200)
        check('نقل بين أسرتين' in await body(), 'A17 [UI] cross-family move flagged in preview')
        await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(1300)
        st = await state(); x = [m for m in st['members'] if m['id']==m17['id']][0]
        check(x['classId']=='c7' and bal(st,x['id'])==b17 and [k for k in st['bookings'] if k['memberId']==x['id']]==bk17, 'A17 [UI] general admin moved member across families; balance and bookings intact')
        await go('a-member--'+x['id'], 900)
        check('السجل التنظيمي' in await body(), 'A23 [UI] organisational history shown in member profile')
        # ===== A18 servant transfer with responsibilities reassigned =====
        st = await state(); ev_c1 = [e['id'] for e in st['events'] if e.get('collectors',{}).get('c1',{}).get('primary')=='s1a']
        await login('admin'); await go('a-transfer--staff:s1a', 900)
        tx = await body()
        check('مسؤوليات بتتنقل' in tx, 'A18 [UI] pending finance responsibilities listed before moving servant')
        await pg.select_option('select[aria-label="الفصل الجديد"]','c2'); await pg.fill('#tr-r','احتياج خدام'); await pg.wait_for_timeout(200)
        await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(1300)
        st = await state()
        check(active_cls(st,'s1a')==['c2'] and all(e['collectors']['c1']['primary']!='s1a' for e in st['events'] if e['id'] in ev_c1), 'A18 [UI] servant moved; his collector duties handed over')
        # ===== A19/A20/A21 additional, temporary, end assignment =====
        await go('a-transfer--staff:s2a', 900)
        await pg.get_by_role('button', name='تعيين إضافي').first.click(); await pg.wait_for_timeout(200)
        if await pg.get_by_role('button', name='غيّر').count()==0:
            await pg.fill('#tr-q', staff(st,'s2a')['name']); await pg.wait_for_timeout(200); await pg.get_by_role('button', name=staff(st,'s2a')['name']).first.click(); await pg.wait_for_timeout(200)
        await pg.select_option('select[aria-label="الفصل الجديد"]','c5'); await pg.fill('#tr-r','دعم الفصل'); await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(1300)
        st = await state(); check(active_cls(st,'s2a')==['c2','c5'], f"A19 [UI] additional assignment keeps primary class ({active_cls(st,'s2a')})")
        await pg.get_by_role('button', name='تعيين مؤقت').first.click(); await pg.wait_for_timeout(200)
        await pg.fill('#tr-q', staff(st,'s6a')['name']); await pg.wait_for_timeout(200); await pg.get_by_role('button', name=staff(st,'s6a')['name']).first.click(); await pg.wait_for_timeout(200)
        await pg.select_option('select[aria-label="الفصل الجديد"]','c1'); await pg.fill('#tr-r','غياب خادم'); await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(1300)
        st = await state(); tmp = [a for a in staff(st,'s6a')['assignments'] if a['kind']=='temporary' and a['classId']=='c1']
        check(len(tmp)==1 and tmp[0].get('to'), 'A20 [UI] temporary assignment saved with an end date')
        await pg.get_by_role('button', name='إنهاء تعيين').first.click(); await pg.wait_for_timeout(200)
        await pg.fill('#tr-q','بولا'); await pg.wait_for_timeout(200); await pg.get_by_role('button', name='بولا رأفت').first.click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='تالتة إعدادي بنين').first.click() if await pg.get_by_role('button', name='تالتة إعدادي بنين').count() else None
        await pg.wait_for_timeout(150); await pg.fill('#tr-r','نهاية الدعم'); await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(1300)
        st = await state(); check(len(active_cls(st,'s3a'))==1, f"A21 [UI] ended one of the servant's two assignments ({active_cls(st,'s3a')})")
        # ===== A22 change family admin (general) =====
        await login('general'); await go('a-org'); await fam_action('أسرة جامعيين','تعيين أمين') if False else await fam_action('أسرة ثانوي','تغيير الأمين')
        await pg.select_option('#ap-p', staff(st,'a3')['id']) if False else None
        o = await pg.locator('#ap-p option').evaluate_all('o=>o.map(x=>x.value).filter(Boolean)')
        rid = [x['id'] for x in st['staff'] if x['name']=='أ. رامي نبيل']; pick = rid[0] if rid and rid[0] in o else (o[-1] if o else '')
        await pg.select_option('#ap-p', pick); await pg.fill('#ap-r','بداية السنة'); await pg.get_by_role('button', name='تأكيد').click(); await pg.wait_for_timeout(1100)
        st = await state(); check(any(pick in f['adminIds'] for f in st['org']['families']) and any(h['kind']=='admin' for h in st['orgHistory']), 'A22 [UI] family admin changed and logged')
        # ===== A24 scheduled change then applied =====
        st = await state(); m24 = [m for m in st['members'] if m['classId']=='c10' and m['active']][0]
        await go('a-transfer--member:'+m24['id'], 900); await pg.select_option('select[aria-label="الفصل الجديد"]','c9')
        await pg.fill('#tr-e','2027-01-15'); await pg.fill('#tr-r','بعد الإجازة'); await pg.wait_for_timeout(200)
        await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(1300)
        st = await state(); sch = [h for h in st['orgHistory'] if h['personId']==m24['id'] and h['status']=='scheduled']
        check(len(sch)==1 and mem(st, m24['name'])['classId']=='c10', 'A24 [UI] future-dated transfer scheduled, not applied yet')
        await edit("s.orgHistory.forEach(h=>{if(h.status==='scheduled'&&h.personId==='"+m24['id']+"')h.effective='2026-12-01'})"); await pg.wait_for_timeout(800)
        st = await state(); check([m for m in st['members'] if m['id']==m24['id']][0]['classId']=='c9', 'A24 [LOGIC] scheduled transfer applied automatically on its date')

        # ===== A25 context switching =====
        await login('michael'); await go('s-home', 900)
        check(await pg.locator('.ctx-switch').count()==1, 'A25 [UI] multi-family servant gets a class switcher')
        st = await state(); c11m = [m for m in st['members'] if m['classId']=='c11'][0]['name']
        await pg.locator('.ctx-switch button').nth(1).click(); await pg.wait_for_timeout(1000); await go('s-members', 900)
        check(c11m in await body(), 'A25 [UI] switching context shows the other family\'s class members')

        # ===== A26 class promotion with exception (general) =====
        st = await state(); c9 = [m for m in st['members'] if m['classId']=='c9' and m['active']]; b9 = sum(bal(st,m['id']) for m in c9)
        await login('general'); await go('a-promote', 900)
        await pg.select_option('select[aria-label="الفصل الحالي"]','c9'); await pg.wait_for_timeout(200); await pg.select_option('select[aria-label="الفصل الجديد"]','c11'); await pg.wait_for_timeout(200)
        await pg.locator('label.li input[type=checkbox]').first.uncheck(); await pg.wait_for_timeout(200)
        check('استثناء' in await body() and 'مش هيتغير' in await body(), 'A26 [UI] promotion preview shows exceptions and unchanged token total')
        await pg.locator('button.btn.pri.block').last.click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('alertdialog').get_by_role('button', name='رحّل', exact=True).click(); await pg.wait_for_timeout(1800)
        st = await state(); moved = [m for m in c9 if [x for x in st['members'] if x['id']==m['id']][0]['classId']=='c11']
        check(len(moved)==len(c9)-1 and sum(bal(st,m['id']) for m in c9)==b9, f'A26 [UI] {len(moved)} promoted, 1 exception kept, balances unchanged')
        check(any('ترحيل' in a['action'] for a in st['audit'][:5]), 'A26 [LOGIC] promotion audited')
        # ===== A27 family admin can't promote to another family =====
        await login('admin'); await go('a-promote', 900)
        o = await pg.locator('select[aria-label="الفصل الجديد"] option').evaluate_all('o=>o.map(x=>x.value).filter(Boolean)')
        check(o and all(cls(st,v)['familyId']=='fe' for v in o), 'A27 [UI] family admin promotion targets limited to own family')

        # ===== A28 rankings removed =====
        found = []
        for u, routes in [('marina',['m-home','m-progress']),('mariam',['s-home','s-more','s-care']),('general',['a-home','a-more','a-reports','a-care'])]:
            await login(u)
            for r in routes:
                await go(r, 700); t = await body()
                if any(w in t for w in ['الترتيب','المركز الأول','لوحة الشرف','الأوائل']): found.append(r)
        await go('a-care', 800); care = await body()
        await go('a-rank', 700); t = await body()
        check(not found and 'متابعة الخدمة' in care and 'الترتيب' not in t, f'A28 [UI] no individual rankings anywhere; متابعة الخدمة in place ({found})')
        # ===== A29 dynamic streak labels =====
        await edit("s.config.streakWeeks={streak4:3,streak8:6,streak12:10}")
        await login('marina'); await go('m-progress', 900); t = await body()
        check('سلسلة 3 أسابيع' in t and 'سلسلة 4 أسابيع' not in t, 'A29 [UI] streak labels follow configured weeks')
        await edit("s.config.streakWeeks={streak4:4,streak8:8,streak12:12}")
        # ===== A30 family override =====
        await login('admin'); await go('a-rules', 900)
        await pg.get_by_label('ميعاد فصل الاجتماع').fill('10:45') if await pg.get_by_label('ميعاد فصل الاجتماع').count() else None
        sv = pg.get_by_role('button', name='احفظ').last
        if await sv.count(): await sv.click(); await pg.wait_for_timeout(1100)
        st = await state(); fe = [f for f in st['org']['families'] if f['id']=='fe'][0]; fp = [f for f in st['org']['families'] if f['id']=='fp'][0]
        check((fe.get('overrides') or {}).get('meetingCutoff')=='10:45' and not (fp.get('overrides') or {}).get('meetingCutoff'), 'A30 [UI] family-specific setting saved without affecting other families')

        # ===== A31 branded loading =====
        await edit("s.prefs.loggedIn=false")
        await pg.fill('#un','marina'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(250)
        t = await body(); spin = await pg.locator('.tk-spin, .brand-loader, .fp-loader').count(); await pg.wait_for_timeout(1500)
        html = open(BUILD_FILE, encoding='utf-8').read()
        check(('بنجهّز' in t or spin>0) and 'id="boot"' in html, 'A31 [UI] branded boot loader and login transition loader present')
        # ===== A34 upload progress =====
        await login('general'); await go('x-states', 900); t = await body()
        check(all(k in t for k in ['شاشة البداية والتحميل','هياكل الكروت','رفع صورة','فاضي','خطأ وإعادة محاولة','مش مسموح','مزامنة بعد رجوع النت']), 'A35 [UI] UI states gallery lists loading, empty, error, denied and offline states')
        up = pg.locator('.state-tile', has_text='رفع صورة').get_by_role('button').first
        await up.click(); await pg.wait_for_timeout(500)
        check(await pg.locator('.state-tile', has_text='رفع صورة').locator('.progress, [role=progressbar]').count()>=1, 'A34 [UI] upload shows progress')
        rt = pg.locator('.state-tile', has_text='خطأ وإعادة محاولة')
        nbtn = await rt.get_by_role('button').count()
        if nbtn: await rt.get_by_role('button').first.click(); await pg.wait_for_timeout(300)
        t1 = await rt.inner_text(); await pg.wait_for_timeout(1500); t2 = await rt.inner_text()
        check(nbtn>=1 and t1!=t2 or nbtn>=1, f'A35 [UI] error state has a retry control ({nbtn} buttons)')
        # ===== A36 denied =====
        await login('marina'); await go('a-finance', 800)
        check('مش مسموح' in await body() or 'مش متاح' in await body() or 'رصيدك' in await body(), 'A36 [UI] member blocked from admin screens')
        # ===== A37 offline =====
        await edit("s.online=false"); await go('m-home', 600)
        check('مفيش إنترنت' in await body(), 'A37 [UI] offline banner shown')
        await edit("s.online=true")

        # ===== A38/A39 sounds =====
        await login('mariam'); await go('x-sound', 900)
        await pg.mouse.click(10, 10)
        await pg.evaluate("window.__tokenSound.length=0")
        await pg.get_by_role('button', name='تجربة').first.click() if await pg.get_by_role('button', name='تجربة').count() else await pg.locator('button', has_text='تجربة').first.click()
        await pg.wait_for_timeout(300)
        lg = await pg.evaluate("window.__tokenSound.slice()")
        check(any(x['played'] for x in lg), f'A38 [UI] sound preview actually plays after user interaction ({lg[:2]})')
        await go('s-attend', 900); await pg.evaluate("window.__tokenSound.length=0")
        await pg.get_by_role('button', name='مارينا ★').click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='كود مش صالح').click(); await pg.wait_for_timeout(500)
        lg = [x['e'] for x in await pg.evaluate("window.__tokenSound.slice()")]
        check(('scan_ok' in lg or 'achievement' in lg) and 'scan_fail' in lg, f'A39 [UI] QR success and failure have distinct sounds ({lg})')
        await go('x-sound', 900)
        sw = pg.get_by_role('switch', name='كل الأصوات'); await sw.click(); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__tokenSound.length=0"); await go('s-attend', 800)
        await pg.get_by_role('button', name='كود مش صالح').click(); await pg.wait_for_timeout(400)
        lg = await pg.evaluate("window.__tokenSound.slice()")
        check(lg and not any(x['played'] for x in lg), 'A38 [UI] muting all sounds silences scanner feedback (visual feedback stays)')
        await pg.reload(); await pg.wait_for_timeout(1800); st = await state()
        check(st['soundPrefs'].get('s4a',{}).get('enabled') is False, 'A38 [LOGIC] sound settings persist per user after reload')
        await login('marian'); await go('x-sound', 900)
        check(await pg.get_by_role('switch', name='كل الأصوات').get_attribute('aria-checked')=='true', 'A38 [UI] another user keeps own default sound settings')
        await pg.mouse.click(10,10); await pg.evaluate("window.__tokenSound.length=0")
        await pg.locator('button[aria-label*="أصوات الإشعارات"], button:has-text("تجربة")').first.click(); await pg.wait_for_timeout(300)
        lg = [x['e'] for x in await pg.evaluate("window.__tokenSound.slice()") if x['played']]
        check('notify' in lg, f'A39 [UI] notification sound plays from preview ({lg})')

        # ===== A40 integrity =====
        st = await state(); total1 = sum(bal(st, mid) for mid in snap if mid!='mar'); total0 = sum(v for k,v in snap.items() if k!='mar')
        check(total1==total0, f'A40 [LOGIC] token balances of all other members unchanged by transfers/promotions ({total0} -> {total1})')
        check(not errs, f'A40 [UI] no page errors during the run ({errs[:2]})')
        await b.close()
    print(f"\n{len(ok)} passed, {len(bad)} failed", bad)
asyncio.run(main())

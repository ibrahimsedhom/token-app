"""TOKEN 0.7.0 daily-competition acceptance suite (K1-K33). [UI] = driven through the interface, [LOGIC] = real engine code run in the browser or state inspection."""
import asyncio, json, datetime
from playwright.async_api import async_playwright
from conf import BUILD_URL, OLD_URL, BUILD_FILE, IMG_DIR, OUT_DIR, CHROME  # noqa: F401
URL=BUILD_URL
ok=[]; bad=[]
def check(cond, label):
    (ok if cond else bad).append(label); print(('PASS ' if cond else 'FAIL ')+label, flush=True)

Q_TXT = """Question ID: Q101
Question: مين اللي اتباع بعشرين من الفضة؟
A. يوسف
B. داود
C. صموئيل
Correct Answer: A
Score: 1

Question ID: Q102
Question: كام يوم خلق ربنا العالم وارتاح في السابع؟
A. 5
B. 6
C. 7
Correct Answer: B
Score: 2

Question ID: Q103
Question: مين اللي شق البحر الأحمر بأمر ربنا؟
A. موسى
B. هارون
Score: 1

Question ID: Q104
Question: سؤال إجابته برّه الاختيارات
A. أ
B. ب
Correct Answer: E

Question ID: Q105
Question:
A. لوحدها"""
Q_NOKEY = """Question ID: K1
Question: أول سفر في الكتاب المقدس
A. الخروج
B. التكوين
C. المزامير

Question ID: K2
Question: آخر سفر في العهد الجديد
A. الرؤيا
B. يهوذا"""
KEY = "K1: B\nK2: A\nK9: C"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':400,'height':860}); pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=700): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate("JSON.parse(localStorage.getItem('token-demo-v10'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='token-demo-v10';const s=JSON.parse(localStorage.getItem(k));"+js+";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1700)
        async def login(u):
            await edit("s.prefs.loggedIn=false")
            await pg.fill('#un',u); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)
        async def clock(which):
            await go('c-home', 800) if which else None
            await pg.get_by_role('group', name='الساعة التجريبية').get_by_role('button', name=which).click(); await pg.wait_for_timeout(500)
        async def setclock_state(label):
            # move the simulated clock without UI (for member sessions) using the same formula as the app
            pass
        E = lambda js: pg.evaluate(js)
        await pg.goto(URL); await pg.wait_for_timeout(1600)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        if await pg.get_by_text('تخطي').count(): await pg.get_by_text('تخطي').click()
        await pg.fill('#un','peter'); await pg.fill('#pw','1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1700)

        # ---------- LOGIC: engine run in the browser ----------
        cfg = await E("window.__tokenComp.DEFAULT_COMP")
        q = {'id':'x','text':'t','type':'single','options':[{'id':'a','text':'1'},{'id':'b','text':'2'},{'id':'c','text':'3'}],'correct':['b'],'score':1,'version':1}
        qs = [dict(q, id=f'q{i}', score=(2 if i==0 else 1)) for i in range(5)]
        g = await E(f"window.__tokenComp.grade({json.dumps(qs)}, {{q0:['b'],q1:['b'],q2:['a']}}, window.__tokenComp.DEFAULT_COMP)")
        check(g['score']==3 and g['max']==6 and g['pct']==50 and g['correct']==2 and g['unanswered']==2, f"K13/K14 [LOGIC] correct, wrong, unanswered and weighted scoring ({g['score']}/{g['max']}, {g['pct']}%)")
        r80 = await E("window.__tokenComp.rewardFor({ledger:[]}, 'm', 80, window.__tokenComp.DEFAULT_COMP, '2026-12-03T22:10:00', '2026-09-01T00:00', 4000)")
        r30 = await E("window.__tokenComp.rewardFor({ledger:[]}, 'm', 30, window.__tokenComp.DEFAULT_COMP, '2026-12-03T22:10:00', '2026-09-01T00:00', 4000)")
        check(r80['amount']==8 and r30['amount']==0, f"K15 [LOGIC] proportional reward: 80% -> {r80['amount']}, below minimum -> {r30['amount']}")
        led = [{'memberId':'m','item':'daily_comp','kind':'earn','amount':9,'at':f'2026-11-{d}T22:10:00'} for d in ['28','29','30']] + [{'memberId':'m','item':'daily_comp','kind':'earn','amount':9,'at':'2026-12-01T22:10:00'}]
        rw = await E(f"window.__tokenComp.rewardFor({{ledger:{json.dumps(led)}}}, 'm', 100, window.__tokenComp.DEFAULT_COMP, '2026-12-03T22:10:00', '2026-09-01T00:00', 4000)")
        check(rw['amount']==4 and 'الأسبوع' in rw['why'], f"K16 [LOGIC] weekly cap applied (36 earned this week, cap 40 -> {rw['amount']})")
        big = [{'memberId':'m','item':'meeting','kind':'earn','amount':3995,'at':'2026-10-01T10:00:00'}]
        ry = await E(f"window.__tokenComp.rewardFor({{ledger:{json.dumps(big)}}}, 'm', 100, window.__tokenComp.DEFAULT_COMP, '2026-12-03T22:10:00', '2026-09-01T00:00', 4000)")
        check(ry['amount']==5, f"K17 [LOGIC] annual cap applied (3995 earned -> {ry['amount']})")
        sh = await E("(()=>{const C=window.__tokenComp;const q={id:'z',text:'t',type:'single',options:[{id:'a',text:'A'},{id:'b',text:'B'},{id:'c',text:'C'},{id:'d',text:'D'}],correct:['c'],score:1,version:1};const o=C.shuffled(q.options,'mar'+'z');const pick=o.find(x=>x.text==='C');return {order:o.map(x=>x.id).join(''),ok:C.gradeQuestion(q,[pick.id],C.DEFAULT_COMP).correct,same:C.shuffled(q.options,'marz').map(x=>x.id).join('')}})()")
        check(sh['ok'] and sh['order']!='abcd' and sh['order']==sh['same'], f"K11 [LOGIC] shuffled options ({sh['order']}) keep the answer key and a stable order per member")
        iss = await E("window.__tokenComp.questionIssues({id:'x',text:'t',type:'single',options:[{id:'a',text:'1'},{id:'b',text:'2'}],correct:[],score:1,version:1})")
        iss2 = await E("window.__tokenComp.questionIssues({id:'x',text:'t',type:'single',options:[{id:'a',text:'1'},{id:'b',text:'2'}],correct:['zz'],score:1,version:1})")
        iss3 = await E("window.__tokenComp.questionIssues({id:'x',text:'',type:'single',options:[{id:'a',text:'1'}],correct:['a'],score:0,version:1})")
        check(any('إجابة نموذجية' in x for x in iss) and any('مش من الاختيارات' in x for x in iss2) and len(iss3)>=3, 'K4/K5/K6 [LOGIC] missing, invalid and incomplete questions are rejected by validation')

        # ---------- K2-K6 import (UI) ----------
        n0 = len((await state())['questions'])
        await go('c-import', 800)
        await pg.fill('#imp-t', Q_TXT); await pg.get_by_role('button', name='حلّل واعرض المعاينة').click(); await pg.wait_for_timeout(1600)
        t = await body()
        check('5 سؤال اتلقوا' in t and '2 جاهزين' in t, 'K2 [UI] structured text parsed with a validation summary')
        check('مفيش إجابة صحيحة في الملف' in t, 'K4 [UI] question without model answer flagged on import')
        check('الإجابة الصحيحة مش من الاختيارات' in t, 'K5 [UI] answer outside the options flagged on import')
        check('مش لاقي نص السؤال' in t, 'K6 [UI] incomplete question flagged on import')
        btn = pg.locator('button', has_text='لبنك الأسئلة').last
        check('ضيف 2 سؤال' in await btn.inner_text(), 'K4 [UI] only complete questions can be added')
        # manual correction of Q103 (tap the right option)
        await pg.get_by_role('group', name='الإجابة الصحيحة لـ Q103').get_by_role('button', name='A. موسى').click(); await pg.wait_for_timeout(200)
        check('ضيف 3 سؤال' in await btn.inner_text(), 'K2 [UI] manual correction makes a question importable')
        await btn.click(); await pg.wait_for_timeout(1200)
        st = await state(); check(len(st['questions'])==n0+3, f"K2 [UI] 3 reviewed questions added to the bank ({len(st['questions'])-n0})")
        if await pg.get_by_role('alertdialog').count(): await pg.get_by_role('alertdialog').get_by_role('button', name='رجوع').click() if await pg.get_by_role('alertdialog').get_by_role('button', name='رجوع').count() else await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(300)
        # separate answer key
        await go('c-bank', 400); await go('c-import', 800)
        await pg.get_by_role('button', name='ملف أسئلة + ملف إجابات').click(); await pg.wait_for_timeout(200)
        await pg.fill('#imp-t', Q_NOKEY); await pg.fill('#imp-k', KEY); await pg.get_by_role('button', name='حلّل واعرض المعاينة').click(); await pg.wait_for_timeout(1600)
        t = await body()
        check('2 جاهزين' in t and 'K9' in t and 'اتسابت' in t, 'K3 [UI] separate answer file matched by question ID; unmatched key reported, never assigned')
        # file upload with progress (real .txt read in the browser)
        await pg.locator('[data-testid=q-file]').set_input_files(files=[{'name':'q.txt','mimeType':'text/plain','buffer':Q_TXT.encode('utf-8')}]); await pg.wait_for_timeout(900)
        check('Q101' in await pg.input_value('#imp-t'), 'K2 [UI] TXT file read in the browser into the import editor')
        await pg.locator('[data-testid=q-file]').set_input_files(files=[{'name':'q.docx','mimeType':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','buffer':b'PK'}]); await pg.wait_for_timeout(400)
        check('محاكاة' in await body(), 'K2 [UI] Word/PDF/Excel clearly labelled as simulated with a text/CSV fallback')

        # ---------- K32 bank ----------
        await go('c-bank', 800); await pg.get_by_role('button', name='سؤال جديد').click(); await pg.wait_for_timeout(300)
        await pg.fill('#qf-t', 'سؤال من غير إجابة'); await pg.get_by_label('اختيار 1', exact=True).fill('أ'); await pg.get_by_label('اختيار 2', exact=True).fill('ب'); await pg.get_by_label('اختيار 3', exact=True).fill('ج')
        save = pg.get_by_role('button', name='احفظ السؤال')
        check(await save.is_disabled() and 'مفيش إجابة نموذجية' in await body(), 'K32 [UI] bank refuses a question without a model answer')
        await pg.get_by_label('إجابة صحيحة: ب').check(); await pg.wait_for_timeout(100); await save.click(); await pg.wait_for_timeout(800)
        st = await state(); nq = [x for x in st['questions'] if x['text']=='سؤال من غير إجابة']
        check(len(nq)==1 and nq[0]['version']==1, 'K32 [UI] question saved once the answer is set')

        # ---------- K1 wizard (score servant with publish responsibility) ----------
        await go('c-edit--new', 900)
        await pg.fill('#ce-t', 'مسابقة اختبار القبول'); await pg.get_by_role('tab', name='3. الأسئلة').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='من البنك').click(); await pg.wait_for_timeout(300)
        boxes = pg.locator('label.li input[type=checkbox]:not([disabled])')
        for i in range(4): await boxes.nth(i).check()
        await pg.get_by_role('button', name='ضيف 4 سؤال').click(); await pg.wait_for_timeout(300)
        await pg.get_by_role('tab', name='6. المراجعة والنشر').click(); await pg.wait_for_timeout(300)
        check('4 سؤال' in await body() and '4 كاملين' in await body(), 'K1 [UI] wizard validation summary shows every question complete')
        await pg.get_by_role('tab', name='5. الميعاد والمكافأة').click(); await pg.wait_for_timeout(200)
        tomorrow = (datetime.date.today()+datetime.timedelta(days=6)).isoformat()
        await pg.fill('#ce-dt', tomorrow); await pg.get_by_role('tab', name='6. المراجعة والنشر').click(); await pg.wait_for_timeout(200)
        await pg.get_by_role('button', name='جدولة ونشر').click(); await pg.wait_for_timeout(1300)
        st = await state(); k1 = [c for c in st['competitions'] if c['title']=='مسابقة اختبار القبول']
        check(len(k1)==1 and k1[0]['status']=='scheduled' and len(k1[0]['questions'])==4, 'K1 [UI] competition created and scheduled by the competition servant')
        check(any('مسابقة' == a['action'] and 'اختبار القبول' in a['detail'] for a in st['audit'][:5]), 'K1 [LOGIC] scheduling audited')
        # ---------- K4 draft with missing answer cannot be published ----------
        await go('c-edit--cp-draft', 900); await pg.get_by_role('tab', name='6. المراجعة والنشر', exact=False).click(); await pg.wait_for_timeout(300)
        t = await body(); pub = pg.get_by_role('button', name='جدولة ونشر')
        check(await pub.is_disabled() and 'من غير إجابة نموذجية' in t and 'النشر مقفول' in t, 'K4 [UI] publishing disabled while a question lacks its model answer')
        # ---------- K29 actions: duplicate, cancel, delete draft ----------
        await go('c-edit--'+k1[0]['id'], 900); await pg.get_by_role('button', name='نسخة لبكرة').click(); await pg.wait_for_timeout(700)
        st = await state(); check(sum(1 for c in st['competitions'] if c['title']=='مسابقة اختبار القبول')==2, 'K29 [UI] duplicate competition as a new draft')
        await go('c-edit--'+k1[0]['id'], 900); await pg.get_by_role('button', name='إلغاء', exact=True).click(); await pg.wait_for_timeout(300); await pg.get_by_role('alertdialog').get_by_role('button', name='إلغاء المسابقة').click(); await pg.wait_for_timeout(700)
        st = await state(); check([c for c in st['competitions'] if c['id']==k1[0]['id']][0]['status']=='cancelled', 'K29 [UI] scheduled competition cancelled (not deleted)')
        dup = [c for c in st['competitions'] if c['title']=='مسابقة اختبار القبول' and c['status']=='draft'][0]
        await go('c-edit--'+dup['id'], 900); await pg.get_by_role('button', name='مسح المسودة').click(); await pg.wait_for_timeout(300); await pg.get_by_role('alertdialog').get_by_role('button', name='امسح').click(); await pg.wait_for_timeout(700)
        st = await state(); check(not any(c['id']==dup['id'] for c in st['competitions']), 'K29 [UI] safe draft deleted permanently')
        # ---------- K30 fill missing days ----------
        nd0 = sum(1 for c in st['competitions'] if c['status']=='draft')
        await go('c-home', 900); await pg.get_by_role('button', name='جهّز مسودات').click(); await pg.wait_for_timeout(300)
        await pg.locator('button', has_text='مسودة').filter(has_text='جهّز').last.click(); await pg.wait_for_timeout(1000)
        st = await state(); nd1 = sum(1 for c in st['competitions'] if c['status']=='draft')
        check(nd1 > nd0 and all(c['status']=='draft' for c in st['competitions'] if c['desc']=='أسئلة من بنك الأسئلة. راجعها قبل الجدولة.'), f'K30 [UI] bulk preparation creates drafts for missing days, never auto-published ({nd1-nd0})')

        # ---------- K7 schedule window ----------
        await clock('قبل الفتح'); await login('marina'); await go('m-comp', 900)
        check('بتفتح' in await body() and await pg.get_by_role('button', name='ابدأ المسابقة').count()==0, 'K7 [UI] before opening time: countdown, no start button')
        await login('peter'); await clock('أثناء المسابقة'); await login('marina'); await go('m-home', 800)
        check('شغالة دلوقتي' in await body(), 'K7 [UI] competition opens automatically at the configured time')
        await go('m-comp', 900); t = await body()
        check('التسليم' in t or 'تلقائي' in t, 'K7 [UI] automatic submission explained before starting')
        await pg.get_by_role('button', name='ابدأ المسابقة').click(); await pg.wait_for_timeout(900)
        st = await state(); comp = [c for c in st['competitions'] if c['date']==datetime.date.today().isoformat() and c['status']=='scheduled'][0]
        att = [a for a in st['attempts'] if a['compId']==comp['id'] and a['memberId']=='mar'][0]
        order = att['order']; qmap = {qq['id']: qq for qq in comp['questions']}
        check('الصح:' not in await body(), 'K20 [UI] correct answers hidden during the attempt')
        # answer q1 correct, q2 wrong, leave the rest; preserve after reload
        for i, qid in enumerate(order[:2]):
            qq = qmap[qid]; want = [o['text'] for o in qq['options'] if (o['id'] in qq['correct']) == (i==0)][0]
            await pg.locator('.opt', has_text=want).first.click(); await pg.wait_for_timeout(200)
            await pg.get_by_role('button', name='التالي').click(); await pg.wait_for_timeout(200)
        await pg.reload(); await pg.wait_for_timeout(1700); await go('m-comp', 900)
        check(await pg.locator('.opt.on').count()==1 and 'جاوبت 2' in await body(), 'K12 [UI] unfinished answers preserved after leaving the screen')
        for _ in range(len(order)):
            if await pg.get_by_role('button', name='التالي').count(): await pg.get_by_role('button', name='التالي').click(); await pg.wait_for_timeout(120)
        check('من غير إجابة' in await body(), 'K13 [UI] unanswered questions summarised before submitting')
        await pg.get_by_role('button', name='سلّم').first.click(); await pg.wait_for_timeout(300)
        cbody = await pg.get_by_role('alertdialog').inner_text()
        await pg.get_by_role('alertdialog').get_by_role('button', name='سلّم').click(); await pg.wait_for_timeout(1500)
        st = await state(); att = [a for a in st['attempts'] if a['compId']==comp['id'] and a['memberId']=='mar'][0]
        n = len(comp['questions'])
        check(att.get('submittedAt') and att['score']==1 and att['max']==n and 'هيتحسبوا صفر' in cbody, f"K13 [UI] graded automatically: 1 right, 1 wrong, rest unanswered -> {att['score']}/{att['max']} ({att['pct']}%)")
        txs = [t for t in st['ledger'] if t['memberId']=='mar' and t['item']=='daily_comp' and t.get('ref')==comp['id']]
        check(len(txs)==(1 if att['reward'] else 0), f"K19 [LOGIC] exactly one reward transaction ({len(txs)}, reward {att['reward']})")
        check('الصح:' not in await body() and 'بعد القفل' in await body(), 'K20 [UI] model answers still hidden after submitting while others are taking it')
        await go('m-comp', 800)
        await pg.reload(); await pg.wait_for_timeout(1700); await go('m-comp', 900)
        check(await pg.get_by_role('button', name='ابدأ المسابقة').count()==0 and 'سلّمت' in await body(), 'K10/K18 [UI] attempt limit: no second attempt or resubmission')
        # ---------- K23 servant sees class results ----------
        await login('mariam'); await go('s-home', 900)
        check('مسابقة النهارده' in await body() and 'من فصلك سلّموا' in await body(), 'K23 [UI] class servant dashboard shows today\'s class participation')
        await go('c-results--'+comp['id'], 900); t = await body()
        check('بتشوف نتايج فصلك بس' in t and 'مارينا عادل' in t and 'مرتبة أبجدي' in t, 'K23/K31 [UI] servant sees own class results, alphabetical, no ranking')
        check(await pg.get_by_role('button', name='انشر النتايج وابعت إشعار').count()==0, 'K27 [UI] class servant cannot publish results')
        # ---------- K25 auto submit at close + K21 reveal ----------
        await login('peter'); await clock('أثناء المسابقة')
        await login(st['members'][5]['username']) if False else None
        mem2 = [m for m in st['members'] if m['classId']=='c4' and m['id']!='mar' and m['active']]
        u2 = mem2[0]['username'] if mem2 else None
        if u2:
            await edit("s.members.forEach(m=>{if(m.id==='"+mem2[0]['id']+"'){m.password='1234';m.mustChange=false}})")
            await login(u2); await go('m-comp', 900)
            if await pg.get_by_role('button', name='ابدأ المسابقة').count():
                await pg.get_by_role('button', name='ابدأ المسابقة').click(); await pg.wait_for_timeout(900); await pg.locator('.opt').first.click(); await pg.wait_for_timeout(300)
        await login('peter'); await clock('بعد القفل'); await pg.wait_for_timeout(500)
        st = await state(); a2 = [a for a in st['attempts'] if a['compId']==comp['id'] and mem2 and a['memberId']==mem2[0]['id']]
        check(bool(a2) and a2[0].get('submittedAt') and a2[0].get('auto'), 'K25 [LOGIC] unfinished attempt submitted automatically at closing')
        await login('marina'); await go('m-comp', 900)
        check('الصح:' in await body(), 'K21 [UI] model answers revealed after the competition closed for everyone')
        await go('m-wallet', 900)
        check('المسابقة اليومية' in await body(), 'K24 [UI] competition reward visible in the member wallet')
        # ---------- K22 regrade ----------
        await login('general'); await go('c-results--'+comp['id'], 900)
        await pg.get_by_role('button', name='إعادة تصحيح السؤال 1').click(); await pg.wait_for_timeout(300)
        q1 = comp['questions'][0]; other = [o for o in q1['options'] if o['id'] not in q1['correct']][0]
        await pg.get_by_role('group', name='الإجابة النموذجية الجديدة').get_by_role('button', name=other['text'], exact=True).click()
        await pg.fill('#rg-r', 'مراجعة المرجع'); await pg.get_by_role('button', name='صحّح تاني').click(); await pg.wait_for_timeout(1200)
        st = await state(); c2 = [c for c in st['competitions'] if c['id']==comp['id']][0]
        check(c2['questions'][0]['version']==2 and any(a['action']=='إعادة تصحيح' for a in st['audit'][:4]) and all(a.get('gradedVersion')==c2['version'] for a in st['attempts'] if a['compId']==comp['id'] and a.get('submittedAt')),
              'K22 [UI] regrade bumps the answer-key version, regrades all submissions and is audited')
        rg = [a for a in st['audit'] if a['action']=='إعادة تصحيح'][0]; nchg = int(rg['detail'].split('—')[1].strip().split(' ')[0])
        revs = [t for t in st['ledger'] if t['kind']=='reversal' and t.get('source')=='إعادة تصحيح']
        check((nchg==0) or len(revs)>=1, f'K22 [LOGIC] {nchg} changed results; rewards adjusted with {len(revs)} reversal(s) + new transactions (append-only)')
        # publish results
        if await pg.get_by_role('button', name='انشر النتايج وابعت إشعار').count():
            await pg.get_by_role('button', name='انشر النتايج وابعت إشعار').click(); await pg.wait_for_timeout(1000)
        st = await state(); check([c for c in st['competitions'] if c['id']==comp['id']][0].get('resultsPublished'), 'K22 [UI] results published with notifications')

        # ---------- K8 / K33 settings ----------
        await go('c-settings', 900)
        await pg.fill('#cs-open', '23:30'); await pg.fill('#cs-close', '23:00'); await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(800)
        check('بعد ميعاد الفتح' in await body() or 'بعد ميعاد الفتح' in ' '.join(await pg.locator('.toast').all_inner_texts()), 'K33 [UI] invalid schedule rejected')
        await pg.fill('#cs-open', '21:00'); await pg.fill('#cs-close', '21:45'); await pg.get_by_role('button', name='احفظ', exact=True).click(); await pg.wait_for_timeout(900)
        st = await state(); check(st['config'].get('comp',{}).get('open')=='21:00', 'K8 [UI] schedule changed from settings')
        await go('c-edit--new', 900); await pg.get_by_role('tab', name='5. الميعاد والمكافأة').click(); await pg.wait_for_timeout(200)
        check(await pg.input_value('#ce-o')=='21:00' and 'موروث' in await body(), 'K8 [UI] new competitions inherit the new schedule')
        # ---------- K9 eligibility ----------
        await edit("s.competitions.forEach(c=>{if(c.date===new Date().toISOString().slice(0,10)||c.status==='scheduled')c.classIds=['c1']})")
        await login('marina'); await go('m-home', 800)
        check('مفيش مسابقة النهارده' in await body(), 'K9 [UI] member outside the audience does not see the competition')
        # ---------- K27 permissions ----------
        await login('marian'); await go('s-more', 800)
        no_menu = 'المسابقات' not in await body(); await go('c-home', 800)
        check(no_menu and 'مركز المسابقات' not in (await body())[:200], 'K27 [UI] servant without the responsibility has no competition management')
        await login('bola'); await go('c-edit--new', 900)
        check(await pg.get_by_role('button', name='ابعت للمراجعة').count()==1, 'K27 [UI] competition servant without publish permission sends to review')
        await login('admin'); await go('c-edit--new', 900); await pg.get_by_role('tab', name='2. الجمهور').click(); await pg.wait_for_timeout(200)
        t = await body()
        check('أسرة إعدادي' in t and 'أسرة ثانوي' not in t, 'K28 [UI] family admin audience limited to own family')
        await login('general'); await go('a-service--staff', 900)
        st = await state(); sv = [x for x in st['staff'] if x['id']=='s4b'][0]
        await pg.fill('#ss', sv['name']); await pg.wait_for_timeout(300); await pg.get_by_role('button', name=sv['name']).first.click(); await pg.wait_for_timeout(500)
        sw = pg.get_by_role('switch', name='مسؤول المسابقات (تحضير واستيراد ونتايج)')
        if await sw.count(): await sw.click(); await pg.wait_for_timeout(500)
        st = await state(); check('competitions' in ([x for x in st['staff'] if x['id']=='s4b'][0].get('resp') or []), 'K27 [UI] admin grants the competition responsibility from the servant profile (audited)')
        await login('marian'); await go('c-home', 900)
        check('مركز المسابقات' in await body(), 'K27 [UI] granted responsibility opens competition management')

        check(not errs, f'K-ALL [UI] no page errors ({errs[:2]})')
        await b.close()
    print(f"\n{len(ok)} passed, {len(bad)} failed", bad)
asyncio.run(main())

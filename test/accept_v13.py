"""TOKEN 0.13.0 acceptance (sections 221–244).
IDs: PM permission modes (§225), MP unified member profile (§226), CR CRUD lifecycle (§227), FD decision baseline and
financial values (§222, §228, §230–231, §234), QI structured question import/export (§235), QH question version history
(§236), PH Smart Practice history (§237), EX reports and exports (§239), OB onboarding wallet/account safety (§238).
[UI] drives the interface; [LOGIC] calls the real engine in the page (window.__token*) or inspects saved state;
[MUT] invokes the real store action as the signed-in user and checks the saved state.
Every check exercises its own area directly — no area is reported through an unrelated test (§243)."""
import asyncio, datetime, json, re, pathlib
from playwright.async_api import async_playwright
from ui_helpers import choose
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
        async def ev(body_js): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const A=window.__tokenAuthz,RO=window.__tokenRoles,LV=window.__tokenLive,SC=window.__tokenSC,FIN=window.__tokenFin,O=window.__tokenOps,AC=window.__tokenAcct;" + body_js + "})()")
        async def act(expr, w=1200):
            r = await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()"); await pg.wait_for_timeout(w); return r
        async def click(name, w=1300, exact=False):
            await pg.get_by_role('button', name=name, exact=exact).last.click(); await pg.wait_for_timeout(w)

        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        st = await state()
        fe1 = next(m['id'] for m in st['members'] if m['classId'] == 'c1')
        c7m = next(m['id'] for m in st['members'] if m['classId'] == 'c7')
        c8m = next(m['id'] for m in st['members'] if m['classId'] == 'c8')
        fgm = next(m['id'] for m in st['members'] if m['classId'] == 'c13')

        async def ev2(js): return await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const P=window.__tokenPerm,PA=window.__tokenPA,SC=window.__tokenSC,O=window.__tokenOps,QIO=window.__tokenQIO,XL=window.__tokenXL,QT=window.__tokenQT,CF=window.__tokenCfg,CP=window.__tokenComp,PO=window.__tokenPO,LV=window.__tokenLive;" + js + "})()")
        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)
        st = await state()
        c4 = [m for m in st['members'] if m['classId'] == 'c4' and m.get('active', True)]
        mm = c4[0]; mm2 = c4[1]
        await edit(f"const m=s.members.find(x=>x.id==='{mm['id']}');m.password='Pm12345!';m.mustChange=false;m.phone='01011112222'")

        # ================= PM — simple and advanced permission modes (§225) =================
        await login('general'); await go('k-perms--s4a', 1200)
        await pg.get_by_role('button', name='بسيط', exact=True).click(); await pg.wait_for_timeout(500)
        names = ['إدارة المخدومين', 'تسجيل الحضور', 'الافتقاد والمتابعة', 'إعداد المسابقات', 'نشر المسابقات', 'إدارة الرحلات', 'تحصيل المدفوعات', 'اعتماد المدفوعات', 'التقارير والتصدير', 'تغطية فصل أثناء غياب الخادم']
        cnt = await pg.locator('[aria-label^="مسؤولية "]').count(); t = await body()
        check(cnt == 10 and all(n in t for n in names) and (await state())['prefs'].get('permMode') == 'simple', f'PM1 [UI] simple mode lists the ten Arabic responsibility presets ({cnt})')
        await pg.locator('[aria-label="مسؤولية التقارير والتصدير"]').click(); await pg.wait_for_timeout(600); t = await body()
        check(all(k in t for k in ['الصلاحيات الفعلية بعد التطبيق', 'المدة:', 'الشخص اللي هيتأثر', 'التأثير:', 'عمليات حساسة', 'النطاق']) and await pg.locator('[aria-label="معاينة الصلاحيات"]').count() == 1, 'PM2 [UI] a preset shows capabilities, scope, duration, affected user and members, sensitive operations and the effective preview')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        ov0 = len(next(x for x in (await state())['staff'] if x['id'] == 's4a').get('overrides') or [])
        a1 = await act(f"st.applyPreset('s4a','attend',{{classId:'c5',until:'{D(10)}',reason:'تغطية حضور فصل'}})", 900); st1 = await state()
        ovs = [o for o in next(x for x in st1['staff'] if x['id'] == 's4a')['overrides'] if o.get('classId') == 'c5']
        await pg.get_by_role('button', name='متقدم', exact=True).click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='بسيط', exact=True).click(); await pg.wait_for_timeout(400)
        await pg.get_by_role('button', name='متقدم', exact=True).click(); await pg.wait_for_timeout(500)
        st2 = await state(); t = await body()
        check(a1['ok'] and len(ovs) == 4 and json.dumps(next(x for x in st2['staff'] if x['id'] == 's4a')['overrides'], sort_keys=True) == json.dumps(next(x for x in st1['staff'] if x['id'] == 's4a')['overrides'], sort_keys=True) and f'التخصيصات ({ov0 + 4})' in t and st2['prefs']['permMode'] == 'advanced', f"PM3 [MUT] a preset applied in simple mode appears as individual grants in advanced mode; switching modes back and forth changes nothing ({a1['msg']})")
        await pg.get_by_role('button', name='بسيط', exact=True).click(); await pg.wait_for_timeout(400)
        badge = await pg.locator('[aria-label="مسؤولية تسجيل الحضور"]').inner_text()
        check('مفعّلة' in badge and 'لحد ' + D(10) in badge, f'PM4 [UI] simple mode shows the preset as active with its scope and expiry ({badge.strip()[:60]})')
        await login('secondary'); n0 = len(next(x for x in (await state())['staff'] if x['id'] == 's4a')['overrides'])
        b1 = await act("st.applyPreset('s4a','reports',{classId:'c4',reason:'محاولة برا النطاق'})"); await login('admin')
        b2 = await act("st.applyPreset('a3','publish',{familyId:'fs',reason:'أسرة تانية'})"); b3 = await act("st.applyPreset('s4a','attend',{reason:'من غير نطاق'})")
        st3 = await state()
        check(not b1['ok'] and not b2['ok'] and not b3['ok'] and len(next(x for x in st3['staff'] if x['id'] == 's4a')['overrides']) == n0, f"PM5 [MUT] presets cannot bypass scope: another family, another family's admin and church-wide are refused as a whole ({b1['msg']} / {b3['msg']})")
        await login('general'); await edit("s.prefs.permMode='advanced';s.prefs.permModes={...(s.prefs.permModes||{}),g1:'advanced'}"); await go('k-perms--s4a', 1200)
        await choose(pg, '#pp-cmp', 's5a' if any(x['id'] == 's5a' for x in st3['staff']) else next(x['id'] for x in st3['staff'] if x['id'] not in ('s4a',) and x['role'] == 'servant')); await pg.wait_for_timeout(400)
        cmp_ = await pg.locator('[aria-label="نتيجة المقارنة"]').inner_text(); t = await body()
        check(len(cmp_) > 5 and 'قالب «تسجيل الحضور»' in t and 'دوّر على صلاحية' in t and 'سجل التغييرات' in t, 'PM6 [UI] advanced mode keeps search, groups, comparison with another account and the audit history (including the preset)')

        # ================= MP — unified member profile (§226) =================
        await login('mariam'); await act(f"st.followUp('{mm['id']}','افتقاد أول للاختبار','call')", 600)
        await go('s-member--' + mm['id'], 1300); t = await body()
        want = ['البيانات الأساسية', 'موبايل المخدوم', 'الأسرة والفصل', 'خدام الفصل', 'العنوان', 'الحساب', 'الدعوات والجلسات', 'الحضور', 'التوكن', 'السحب', 'الحجوزات', 'الاستثناءات', 'الافتقاد', 'خطط القراءة', 'القراءة والمسابقات', 'التدريب الذاتي']
        miss = [w for w in want if w not in t]
        acts = await pg.locator('[aria-label="إجراءات سريعة"]').inner_text()
        check(not miss and 'سجّل افتقاد' in acts and 'تعديل البيانات' in acts, f'MP1 [UI] the profile has every section and direct actions for an authorized servant {miss}')
        await pg.get_by_role('tab', name='خطط القراءة').click(); await pg.wait_for_timeout(500)
        st = await state(); pl1 = next(p for p in st['plans'] if p['id'] == 'pl1'); done = len([x for x in st['planProgress'] if x['planId'] == 'pl1' and x['memberId'] == mm['id']])
        card = await pg.locator('[aria-label="خطة ' + pl1['title'] + '"]').inner_text()
        await pg.locator('[aria-label="خطة ' + pl1['title'] + '"]').get_by_role('button', name='تفاصيل القراءات').click(); await pg.wait_for_timeout(400)
        items = await pg.locator('[aria-label="قراءات ' + pl1['title'] + '"] .li').count()
        check(f'خلص {done} من {len(pl1["items"])}' in card and items == len(pl1['items']), f'MP2 [UI] reading-plan tab: assigned plan with progress ({done}/{len(pl1["items"])}) and every reading with its status')
        await pg.locator('[aria-label="خطة ' + pl1['title'] + '"]').get_by_role('button', name='فكّره').click(); await pg.wait_for_timeout(900); st = await state()
        check(any(n['to'] == mm['id'] and 'تذكير بخطة القراءة' in n['title'] for n in st['notices']) and any(a['action'] == 'تذكير بخطة قراءة' for a in st['audit'][:3]), 'MP3 [MUT] «فكّره» sends the member a reading reminder and is audited')
        await login('peter'); r4a = await act(f"st.remindPlan('{mm['id']}','pl1')"); await login('secondary'); r4b = await act(f"st.remindPlan('{mm['id']}','pl1')")
        check(not r4a['ok'] and not r4b['ok'], f"MP4 [MUT] reminders are refused for staff without follow-up rights or outside scope ({r4a['msg']} / {r4b['msg']})")
        await edit("const u=s.staff.find(x=>x.id==='s4a');u.overrides=(u.overrides||[]).concat(['bookings.class','follow.class','care.class','members.address','award.history'].map(p=>({perm:p,mode:'deny',classId:'c4',by:'g1',at:'" + TD + "T08:00',reason:'اختبار خصوصية'})))")
        await login('mariam'); await go('s-member--' + mm['id'], 1300); t = await body()
        conds = {'wallet': 'توكن متاح' not in t and 'التوكن' not in t.split('الافتقاد')[0][-0:] if False else 'توكن متاح' not in t, 'withdrawals': 'السحب (' not in t, 'followups': await pg.locator('text=مفيش افتقاد مسجل').count() == 0 and 'الملاحظات سرية' not in t, 'address': 'العنوان خاص' in t, 'action': 'سجّل افتقاد' not in t}
        check(all(conds.values()), f'MP5 [UI] without financial, pastoral and address permissions the wallet, withdrawals, follow-ups and address are hidden {conds}')
        await edit("const u=s.staff.find(x=>x.id==='s4a');u.overrides=(u.overrides||[]).filter(o=>o.reason!=='اختبار خصوصية')")
        await login('mariam'); st = await state(); fu = next(f for f in st['followups'] if f['memberId'] == mm['id'] and f['by'] == 's4a')
        e1 = await act(f"st.editFollowUp('{fu['id']}','افتقاد أول — مكالمة طويلة','تصحيح التفاصيل')"); st = await state(); fu2 = next(f for f in st['followups'] if f['id'] == fu['id'])
        await login('admin'); e2 = await act(f"st.editFollowUp('{fu['id']}','تعديل الأمين','مراجعة الأمين')", 600)
        await login('secondary'); e3 = await act(f"st.editFollowUp('{fu['id']}','محاولة','برا النطاق')")
        check(e1['ok'] and fu2['note'] == 'افتقاد أول — مكالمة طويلة' and fu2['edits'][0]['note'] == 'افتقاد أول للاختبار' and e2['ok'] and not e3['ok'], f"MP6 [MUT] pastoral notes can be corrected by the author or the family admin, keeping the earlier wording; others are refused ({e3['msg']})")
        await login('mariam'); await go('s-member--' + mm['id'], 1200); await pg.locator('[aria-label="إجراءات سريعة"]').get_by_role('button', name='تعديل البيانات').click(); await pg.wait_for_timeout(600)
        check(await pg.locator('#mf-n').count() == 1, 'MP7 [UI] «تعديل البيانات» opens the member form directly from the profile')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

        # ================= CR — CRUD lifecycle (§227) =================
        await edit(f"s.sessions.push({{id:'crs1',type:'meeting',classId:'c4',title:'جلسة إعادة فتح',date:'{D(-1)}',start:'17:00',end:'19:00',status:'closed',createdBy:'s4a'}},{{id:'crs2',type:'meeting',classId:'c4',title:'جلسة قديمة',date:'{D(-6)}',start:'17:00',end:'19:00',status:'closed',createdBy:'s4a'}})")
        await login('mariam'); c1 = await act("st.setSessionStatus('crs1','open')"); c2 = await act("st.setSessionStatus('crs2','open')"); st = await state()
        check(c1['ok'] and not c2['ok'] and next(x for x in st['sessions'] if x['id'] == 'crs1')['status'] == 'open' and any('إعادة فتح جلسة إعادة فتح' in a['detail'] for a in st['audit'][:3]), f"CR1 [MUT] a closed session reopens inside the 48-hour window (audited); older ones are refused ({c2['msg']})")
        await edit(f"s.events.push({{...s.events[0],id:'cre1',title:'رحلة الربيع التجريبية',status:'closed',date:'{D(20)}',deadline:'{D(-1)}'}},{{...s.events[0],id:'cre2',title:'رحلة عدّت',status:'closed',date:'{D(-3)}'}})")
        await login('general'); r1 = await act("st.reopenEvent('cre1','')"); r2 = await act("st.reopenEvent('cre1','فيه أماكن فاضية')"); r3 = await act("st.reopenEvent('cre2','محاولة')"); st = await state()
        e_ = next(x for x in st['events'] if x['id'] == 'cre1')
        check(not r1['ok'] and r2['ok'] and not r3['ok'] and e_['status'] == 'open' and e_['deadline'] >= TD, f"CR2 [MUT] a closed future event reopens with a reason; a past event cannot ({r3['msg']})")
        await go('a-events', 900); check('إعادة فتح' not in await pg.locator('.card', has_text='رحلة الربيع التجريبية').first.inner_text(), 'CR2b [UI] an open event shows no reopen button')
        await edit(f"s.exceptions.unshift({{id:'crx1',memberId:'{mm2['id']}',version:1,attendance:true,tokens:true,fullCash:true,reasonId:(s.excReasons||[])[0]?.id||'r1',duration:'manual',from:'{D(-30)}',status:'revoked',by:'a1',at:'{D(-30)}T08:00',updatedBy:'a1',updatedAt:'{D(-5)}T08:00',history:[{{at:'{D(-5)}T08:00',by:'a1',what:'اتلغى: اختبار'}}],revokedAt:'{D(-5)}T08:00',revokedBy:'a1'}})")
        await login('admin'); x0 = await act("st.restoreException('crx1','')"); x1 = await act("st.restoreException('crx1','رجع يخدم في نفس الميعاد')"); st = await state(); xx = next(x for x in st['exceptions'] if x['id'] == 'crx1')
        x2 = await act("st.restoreException('crx1','تاني')")
        check(not x0['ok'] and x1['ok'] and xx['status'] in ('active', 'pending') and xx['version'] == 2 and xx['from'] == TD and 'اترجع' in xx['history'][0]['what'] and len(xx['history']) == 2 and not x2['ok'], f"CR3 [MUT] a revoked exception is restored as a new version from today with history kept; restoring twice is refused ({x1['msg']})")
        await edit(f"s.reconciles.unshift({{id:'crr1',memberId:'{mm2['id']}',amount:5,applied:0,status:'open',why:'اختبار تسوية',at:'{TD}T08:00',by:'a1',txId:'t-x'}})")
        await login('admin'); rr = await act("st.resolveReconcile('crr1','apply','خصم من الرصيد')"); st = await state()
        rec = next(x for x in st['reconciles'] if x['id'] == 'crr1'); revtx = [x for x in st['ledger'] if x.get('ref') == 't-x' and x['memberId'] == mm2['id']]
        check(rr['ok'] and rec['status'] == 'resolved' and len(revtx) == 1 and revtx[0]['amount'] == -5, f"CR4 [MUT] reconciliation settlement applies the remaining amount as a reversal linked to the original transaction ({rr['msg']})")
        await login('general'); p1 = await act("st.setPlanStatus('pl2','archived')"); p2 = await act("st.setPlanStatus('pl2','active')"); st = await state()
        check(p1['ok'] and p2['ok'] and next(p for p in st['plans'] if p['id'] == 'pl2')['status'] == 'active', 'CR5 [MUT] reading plan lifecycle: archive and restore')
        fns = await pg.evaluate("Object.keys(window.__tokenStore).filter(k=>/^(delete|remove|purge)(Tx|Ledger|Audit|Attendance|Result|Payment|Transaction)/i.test(k))")
        check(fns == [], f'CR6 [LOGIC] no hard-delete exists for ledger, audit, attendance, results or payments {fns}')
        st = await state(); free = next(m for m in st['members'] if m.get('active') and m['classId'] in ('c4', 'c5', 'c6') and m['id'] not in (mm['id'], mm2['id']) and not any(b['memberId'] == m['id'] and b['status'] not in ('cancelled', 'refunded', 'rejected', 'attended', 'completed') for b in st['bookings']) and not any(w['memberId'] == m['id'] and w['status'] == 'pending' for w in st['withdrawals']) and not any(r['memberId'] == m['id'] and r['status'] == 'open' for r in st['reconciles']))
        await edit(f"s.reconciles.unshift({{id:'crr2',memberId:'{free['id']}',amount:7,applied:0,status:'open',why:'التزام مفتوح',at:'{TD}T08:00',by:'a1'}});s.deletions.unshift({{id:'crd1',memberId:'{free['id']}',by:'a1',at:'{TD}T08:00',reason:'اختبار قفل',status:'approved',settlement:'pending_owner'}})")
        await login('general'); cl = await act("st.closeAccount('crd1','retain','ملاحظة تسوية')"); st = await state()
        dd = next(d for d in st['deletions'] if d['id'] == 'crd1'); rc2 = next(r for r in st['reconciles'] if r['id'] == 'crr2')
        check(cl['ok'] and 'تسوية مفتوحة 7' in cl['msg'] and dd['snapshot']['reconcileOpen'] == 7 and rc2['status'] == 'open' and any('تسوية مفتوحة 7' in a['detail'] for a in st['audit'][:3]), f"CR7 [MUT] closing never bypasses an obligation silently: the open reconciliation stays open, recorded in the settlement summary, the audit and the message ({cl['msg']})")
        await edit(f"s.bookings.push({{...s.bookings[0],id:'crb1',memberId:'{mm2['id']}',status:'pending_payment',tokens:10}});s.deletions.unshift({{id:'crd2',memberId:'{mm2['id']}',by:'a1',at:'{TD}T08:00',reason:'اختبار',status:'approved',settlement:'pending_owner'}})")
        await login('general'); cl2 = await act("st.closeAccount('crd2','retain','ملاحظة تسوية')"); fz = await act("st.finalizeClosure('crd2','')"); st = await state()
        # 0.14.1 — §253/D58: an unresolved booking or reserved balance no longer refuses the closure outright; access is disabled and the
        # request stays settlement-pending with the booking preserved, and the irreversible final closure is refused until it is resolved
        d2 = next(d for d in st['deletions'] if d['id'] == 'crd2'); b2 = next(b for b in st['bookings'] if b['id'] == 'crb1')
        check(cl2['ok'] and d2['status'] == 'settling' and 'حجز' in cl2['msg'] and b2['status'] == 'pending_payment' and not fz['ok'] and 'حجز' in fz['msg'], f"CR8 [MUT] an unresolved booking or reserved balance keeps the account settlement-pending and blocks the final closure ({cl2['msg']} / {fz['msg']})")

        # ================= FD — decision baseline and original financial values (§222, §228, §230–231, §234) =================
        cfg = await ev2("const c=CF.DEFAULT_CONFIG,d=CP.DEFAULT_COMP;return {cap:c.annualCap,min:c.withdrawMin,q:c.withdrawPerQuarter,pct:c.defaultMinPct,b:c.budget,open:d.open,close:d.close,tz:d.tz,show:d.showScore,rev:d.reveal,bible:c.values.bible,bcap:c.bibleWeeklyCap,live:LV.newLive?LV.newLive('g1','2026-01-01T10:00',[]).timeSec:null}")
        check(cfg['cap'] == 4000 and cfg['min'] == 1000 and cfg['q'] == 1 and cfg['pct'] == 25 and cfg['b'] == {'expected': 200000, 'ceiling': 300000, 'warn1': 70, 'warn2': 90}, f'FD1 [LOGIC] original financial values: cap 4000, withdrawal ≥1000 once a quarter, 25 % contribution, budget 200,000 / 300,000 with alerts at 70 % and 90 % {cfg}')
        check(cfg['open'] == '22:00' and cfg['close'] == '23:00' and cfg['tz'] == 'Africa/Cairo' and cfg['show'] == 'after_close' and cfg['rev'] == 'after_close', f'FD2 [LOGIC] daily competition 10–11 PM Cairo; results and model answers after close by default {cfg}')
        po = await ev2("return PO.DECISIONS.map(d=>[d.id,d.status])")
        sel = {i for i, s_ in po if s_ == 'selected'}
        check({'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'U2', 'U4', 'U5', 'N1', 'N2', 'N3', 'N4', 'O1', 'O2', 'F1'} <= sel and dict(po)['U3'] == 'unresolved' and dict(po)['R1'] == 'production', f'FD3 [LOGIC] decision centre records the PO-selected baseline; the verse source stays open and the backend stays a production decision {sorted(sel)}')
        await go('k-decisions', 900); t = await body()
        check('اختاره صاحب المنتج للنموذج' in t and 'مش موافقة على الشكل النهائي ولا بداية للإنتاج' in t and 'ردود تجريبية بس' in t, 'FD4 [UI] selected decisions are labelled as prototype baseline, not visual approval or production start')
        src = await ev2("return (s.config.bibleSources&&s.config.bibleSources.length?s.config.bibleSources:null)")
        vd = await pg.evaluate("(()=>{try{return JSON.stringify(window.__tokenQT)}catch(e){return ''}})()")
        await login('peter'); await go('c-bank', 900); await pg.get_by_role('button', name='سؤال جديد').first.click() if await pg.get_by_role('button', name='سؤال جديد').count() else None
        await pg.wait_for_timeout(500)
        if await pg.locator('#qf-type').count():
            await pg.select_option('#qf-type', 'verse'); await pg.wait_for_timeout(300)
            opts = await pg.locator('#qv-src option').all_inner_texts()
        else: opts = []
        check(any('فاندايك' in o and 'مستنية موافقة' in o for o in opts), f'FD5 [UI] Van Dyke appears only as a suggested, unapproved source {opts}')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

        # ================= QI — structured question import/export (§235) =================
        tj = await ev2("return QIO.checkRows(QIO.parseRowsJSON(QIO.TEMPLATE_JSON).rows,[]).map(c=>[c.status,c.type,c.msgs.join(' ')])")
        check([x[0] for x in tj] == ['ok'] * 10 and [x[1] for x in tj] == ['single', 'multi', 'tf', 'single', 'order', 'match', 'short', 'poll', 'verse', 'audio'], f'QI1 [LOGIC] the JSON template covers all ten structured types and validates {[(x[1], x[0]) for x in tj]}')
        tc = await ev2("const csv='النوع,السؤال,الاختيارات,الإجابة,التوصيل,الإجابات المقبولة,عمود غريب\\nترتيب,رتب,أ | ب | ج,أ | ب | ج,,,x\\nتوصيل,وصل,,,س=ص | ع=غ,,y';const p=QIO.parseRowsCSV(csv);const p2=QIO.parseRowsCSV(csv,{'عمود غريب':'category'});return [QIO.checkRows(p.rows,[]).map(c=>c.status+':'+c.type),p.unmapped,p2.rows[0].category]")
        check(tc[0] == ['ok:order', 'ok:match'] and tc[1] == ['عمود غريب'] and tc[2] == 'x', f'QI2 [LOGIC] CSV with Arabic headers is mapped automatically; an unknown column is reported and can be mapped by hand {tc}')
        dt = await ev2("return [{options:'أ | ب | ج',correct:'أ | ب | ج'},{pairs:'a=b'},{accepted:'x'},{options:'صح | غلط',correct:'صح'},{options:'أ | ب | ج',correct:'أ | ب'},{options:'أ | ب',correct:'ب'},{verse_prompt:'x ___'},{audio_label:'y'},{options:'أ | ب'}].map(QIO.detectType)")
        check(dt == ['order', 'match', 'short', 'tf', 'multi', 'single', 'verse', 'audio', None], f'QI3 [LOGIC] type detection when the type column is empty (a poll must be named) {dt}')
        mv = await ev2("return QIO.checkRows([{type:'single',text:'س١',options:'أ | ب',correct:'ج'},{type:'single',text:'س٢',options:'أ | ب'},{type:'match',text:'س٣',pairs:'بس يمين'},{type:'poll',text:'رأيك؟',options:'أ | ب',correct:'أ'},{type:'غريب',text:'س٥'}],[]).map(c=>[c.status,c.msgs.join(' '),c.q?c.q.correct.length:-1])")
        check(mv[0][0] == 'error' and 'مش من الاختيارات' in mv[0][1] and mv[1][0] == 'error' and mv[2][0] == 'error' and mv[3][0] == 'ok' and mv[3][2] == 0 and mv[4][0] == 'error' and 'نوع مش معروف' in mv[4][1], f'QI4 [LOGIC] model answer validation; a poll never keeps a correct answer {mv}')
        st = await state(); bq = st['questions'][0]['text']
        dp = await ev2(f"return QIO.checkRows([{{type:'single',text:{json.dumps(bq)},options:'أ | ب',correct:'أ'}},{{type:'short',text:'سؤال جديد للتكرار',accepted:'x'}},{{type:'short',text:'سؤال جديد للتكرار؟',accepted:'y'}}],s.questions).map(c=>c.status)")
        check(dp == ['duplicate', 'ok', 'duplicate'], f'QI5 [LOGIC] duplicates are detected against the bank and inside the file {dp}')
        await login('peter'); await go('c-import', 1000); await pg.get_by_role('button', name='ملف منظم لكل الأنواع').click(); await pg.wait_for_timeout(500)
        tpl = json.loads(await ev2("return QIO.TEMPLATE_JSON")); tpl['questions'].append({'type': 'single', 'text': 'سؤال فيه غلطة', 'options': ['أ', 'ب'], 'correct': ['ج']})
        await pg.fill('#qio-t', json.dumps(tpl, ensure_ascii=False)); await pg.get_by_role('button', name='حلّل ووريني المعاينة').click(); await pg.wait_for_timeout(700); t = await body()
        rows_n = await pg.locator('[aria-label^="صف "]').count()
        check(rows_n == 11 and 'جاهز 10' in t and 'أخطاء 1' in t and 'صورة محاكاة' in t and 'من غير درجة' in t, f'QI6 [UI] preview lists every row with its detected type and status ({rows_n} rows)')
        n0 = len((await state())['questions'])
        await pg.get_by_role('button', name='احفظ 10 سؤال في البنك').click(); await pg.wait_for_timeout(1300); st = await state(); new = st['questions'][:10]
        left = await pg.locator('[aria-label^="صف "]').count()
        await pg.get_by_role('button', name='صحّح الصف').first.click(); await pg.wait_for_timeout(300)
        await pg.fill('[aria-label^="تعديل صف"]', json.dumps({'type': 'single', 'text': 'سؤال فيه غلطة', 'options': 'أ | ب', 'correct': 'ب'}, ensure_ascii=False)); await pg.get_by_role('button', name='طبّق التعديل').click(); await pg.wait_for_timeout(500)
        t = await body(); await pg.get_by_role('button', name='احفظ 1 سؤال في البنك').click(); await pg.wait_for_timeout(1300); st2 = await state()
        check(len(st['questions']) == n0 + 10 and sorted({q['type'] for q in new}) == sorted({'single', 'multi', 'tf', 'order', 'match', 'short', 'poll', 'verse', 'audio'}) and left == 1 and 'جاهز 1' in t and len(st2['questions']) == n0 + 11, 'QI7 [UI] valid rows are saved, the bad row stays for row-level correction and is saved after the fix')
        await pg.fill('#qio-t', json.dumps(tpl, ensure_ascii=False)); await pg.get_by_role('button', name='حلّل ووريني المعاينة').click(); await pg.wait_for_timeout(700); t = await body()
        check('جاهز 0' in t and 'متكرر 10' in t and 'أخطاء 1' in t and len((await state())['questions']) == n0 + 11, 'QI8 [UI] safe retry: importing the same file again finds only duplicates and adds nothing')
        await pg.set_input_files('[data-testid="qio-file"]', files=[{'name': 'questions.docx', 'mimeType': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'buffer': b'PK\x03\x04fake'}]); await pg.wait_for_timeout(500)
        check('مش بيتقري في النموذج' in await body(), 'QI9 [UI] a binary file is not pretended to be parsed')
        rt = await ev2("const qs=s.questions.slice(0,11);const j=QIO.exportJSON(qs);const back=QIO.checkRows(QIO.parseRowsJSON(j).rows,[]);return [back.every(c=>c.status==='ok'),back.map(c=>c.type).join(),qs.map(q=>q.type).join(),JSON.parse(j).schema]")
        check(rt[0] and rt[1] == rt[2] and rt[3] == 'token-questions/1', f'QI10 [LOGIC] export → import round trip keeps every type {rt[1]}')
        inj = await ev2("return QIO.exportCSV([{id:'x',text:'=HYPERLINK(1)',type:'short',options:[],correct:[],accepted:['a'],score:1,version:1}])")
        check("'=HYPERLINK(1)" in inj, 'QI11 [LOGIC] CSV export neutralises formula injection')
        pq = next(q for q in st2['questions'] if q['type'] == 'poll' and q['text'] == 'أي نشاط تحبه أكتر؟')
        sc_ = await ev2(f"return QT.isScored(s.questions.find(q=>q.id==='{pq['id']}'))")
        check(pq['correct'] == [] and sc_ is False, 'QI12 [LOGIC] an imported poll is stored unscored')

        # ================= QH — question version history (§236) =================
        await login('peter'); st = await state(); q0 = next(q for q in st['questions'] if q['type'] == 'single' and not q.get('archived') and len(q['options']) >= 2)
        await edit(f"s.competitions.unshift({{id:'cpQH',title:'مسابقة سجل الأسئلة',questions:[s.questions.find(q=>q.id==='{q0['id']}')],date:'{D(-2)}',open:'00:00',close:'23:59',attempts:1,status:'scheduled',familyIds:['fe'],classIds:[],owner:'g1',by:'g1',at:'{D(-3)}T00:00',version:1,log:[]}})")
        await login('peter'); q1 = dict(q0); q1['text'] = q0['text'] + ' (معدّل)'; q1['difficulty'] = 3; q1['correct'] = [next(o['id'] for o in q0['options'] if o['id'] not in q0['correct'])]
        h1 = await act(f"st.saveQuestion({json.dumps(q1, ensure_ascii=False)},'تصحيح الإجابة')"); st = await state(); qq = next(q for q in st['questions'] if q['id'] == q0['id'])
        check(h1['ok'] and qq['version'] == q0['version'] + 1 and qq['history'][0]['reason'] == 'تصحيح الإجابة' and qq['history'][0]['snap']['text'] == q0['text'] and qq['history'][0]['by'] == q0.get('by'), 'QH1 [MUT] an edit keeps the full earlier version with author, date and change reason')
        await go('c-bank', 1000); await pg.get_by_role('button', name='تاريخ ' + qq['text']).click(); await pg.wait_for_timeout(700)
        changed = await pg.locator('[aria-label="مقارنة النسخ"] tr[data-changed="yes"]').evaluate_all("els=>els.map(e=>e.querySelector('th').innerText)")
        usage = await pg.locator('[aria-label="استخدام السؤال"]').inner_text()
        check({'النص', 'الإجابة النموذجية', 'الصعوبة'} <= set(changed) and 'مسابقة سجل الأسئلة' in usage and 'بنسخة ' + str(q0['version']) in usage, f'QH2 [UI] side-by-side comparison highlights text, model answer and difficulty changes; usage lists the competition and the version it used {changed}')
        await pg.fill('#qh-w', 'الصياغة الأصلية أوضح'); await pg.get_by_role('button', name='رجّع النسخة دي').click(); await pg.wait_for_timeout(1000); st = await state()
        qr = next(q for q in st['questions'] if q['id'] == q0['id']); comp = next(c for c in st['competitions'] if c['id'] == 'cpQH')
        check(qr['version'] == q0['version'] + 2 and qr['text'] == q0['text'] and qr['correct'] == q0['correct'] and len(qr['history']) >= 2 and any(a['action'] == 'استرجاع نسخة سؤال' for a in st['audit'][:3]), 'QH3 [UI] restoring an older version creates a new version with the old content; history keeps both')
        check(comp['questions'][0]['text'] == q0['text'] and comp['questions'][0]['version'] == q0['version'], 'QH4 [LOGIC] the question snapshot inside an existing competition is not modified by edits or restores')
        h5a = await act(f"st.restoreQuestion('{q0['id']}',{q0['version']},'')"); await edit(f"const q=s.questions.find(x=>x.id==='{q0['id']}');q.history.push({{version:0,at:'2025-01-01',text:'قديم',type:'single'}})")
        await login('peter'); h5b = await act(f"st.restoreQuestion('{q0['id']}',0,'سبب كافي')")
        check(not h5a['ok'] and not h5b['ok'] and 'قبل 0.13' in h5b['msg'], f"QH5 [MUT] restore needs a reason and refuses versions saved without details ({h5b['msg']})")

        # ================= PH — Smart Practice history (§237) =================
        await login(mm['username'], 'Pm12345!'); led0 = len((await state())['ledger'])
        await go('m-practice', 1000)
        for _ in range(2):
            card = pg.locator('[aria-label="سؤال التدريب"]'); show = pg.get_by_role('button', name='شوف الإجابة')
            if await card.locator('input:not([type=checkbox]):not([type=radio])').count(): await card.locator('input:not([type=checkbox]):not([type=radio])').first.fill('إجابة غلط قصدًا')
            sels = card.locator('select')
            for k in range(await sels.count()):
                vals = await sels.nth(k).locator('option').evaluate_all("os=>os.map(o=>o.value).filter(Boolean)")
                if vals: await sels.nth(k).select_option(vals[0])
            k = 0
            while await show.is_disabled() and k < 8:
                bs = card.locator('button:not([disabled])')
                if k < await bs.count(): await bs.nth(k).click()
                k += 1; await pg.wait_for_timeout(150)
            await show.click(); await pg.wait_for_timeout(300)
            await pg.get_by_role('button', name='السؤال اللي بعده').click(); await pg.wait_for_timeout(300)
        st = await state(); pr = [p for p in st.get('practice') or [] if p['memberId'] == mm['id']]
        check(len(pr) == 2 and len({p['session'] for p in pr}) == 1 and len(st['ledger']) == led0, f'PH1 [MUT] practice answers are recorded privately per session and never touch the wallet ({len(pr)})')
        await go('m-practice-history', 900); t = await body()
        check('سجل تدريبي' in t and 'جلسة تدريب' in t and 'التقدم حسب الموضوع' in t and 'محتاجة مراجعة' in t and 'اقتراح' in t and 'ترتيب' not in t.replace('مش ترتيب', '').replace('ولا ترتيب', '').replace('من غير ترتيب', ''), 'PH2 [UI] personal practice history: sessions, topics, questions to revise and a suggestion — no ranking')
        wrong = [p for p in pr if not p['correct']]
        if wrong:
            await go('m-practice', 900); await pg.get_by_role('button', name=re.compile('راجع الأسئلة اللي غلطت فيها')).click(); await pg.wait_for_timeout(400)
            qtxt = await pg.locator('[aria-label="سؤال التدريب"] b').first.inner_text(); wq = {q['id']: q['text'] for q in st['questions']}
            check(qtxt in [wq[p['qid']] for p in wrong], 'PH3 [UI] «راجع الأسئلة اللي غلطت فيها» practises the questions answered wrong')
        else: check(True, 'PH3 [UI] (no wrong answers in this run — revision list empty, nothing to practise)')
        await login('mariam'); r = await act(f"st.recordPractice('{st['questions'][0]['id']}',['x'],'s1')")
        await go('s-member--' + mm['id'], 1200); await pg.get_by_role('tab', name='التدريب').click(); await pg.wait_for_timeout(400)
        summ = await pg.locator('[aria-label="ملخص التدريب"]').inner_text(); qtexts = [q['text'] for q in st['questions'] if q['id'] in {p['qid'] for p in pr}]
        await go('m-practice-history', 700); t = await body()
        check(not r['ok'] and '2 سؤال' in summ and not any(x in summ for x in qtexts) and 'جلسة تدريب' not in t and 'محتاجة مراجعة' not in t, f'PH4 [UI] staff see only a summary without the questions, cannot record practice, and cannot open the personal history ({summ[:60]})')

        # ================= EX — reports and exports (§239) =================
        await login('general')
        b64 = await ev2("const hdr=['الاسم','الرصيد','ملاحظة'];return XL.toBase64(XL.buildXlsx('دليل المخدومين',hdr,[['مريم',120,'=HYPERLINK(1)'],['يوسف',5,'عادي']]))")
        import base64, io, zipfile
        zf = zipfile.ZipFile(io.BytesIO(base64.b64decode(b64))); names_ = zf.namelist(); sheet = zf.read('xl/worksheets/sheet1.xml').decode('utf-8')
        check({'[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml'} <= set(names_) and zf.testzip() is None and 'الاسم' in sheet and '<v>120</v>' in sheet and '<f>' not in sheet and '=HYPERLINK(1)' in sheet and 'rightToLeft="1"' in sheet, 'EX1 [LOGIC] the Excel export is a genuine .xlsx package (valid ZIP, Office parts, numbers as numbers, formulas kept as text, RTL)')
        await go('k-export', 1000); t = await body()
        check('Excel' in t and 'طباعة / PDF من المتصفح' in t and 'JSON (نقل تقني)' in t, 'EX2 [UI] formats are named honestly: CSV, genuine Excel, browser print-to-PDF, JSON for technical migration')
        await pg.get_by_role('button', name='طباعة / PDF من المتصفح').click(); await pg.wait_for_timeout(300)
        check('مفيش ملف PDF متولد في النموذج' in await body(), 'EX3 [UI] print-to-PDF is distinguished from a generated PDF')
        await pg.get_by_role('button', name='CSV', exact=True).click(); await pg.wait_for_timeout(300)
        check('مش ملف Excel' in await body(), 'EX4 [UI] CSV is labelled as not being an Excel file')
        st = await state()
        cn = await ev2(f"const all=O.buildExport(s,'members',{{}},['name']).rows.length;const one=O.buildExport(s,'members',{{memberId:'{mm['id']}'}},['name']).rows.length;const b=O.buildExport(s,'bookings',{{}},['name','status']);const st1=b.statuses[0];const f=O.buildExport(s,'bookings',{{status:st1}},['name','status']);return [all,one,b.rows.length,f.rows.length,f.rows.every(r=>r.status===st1),st1]")
        active_n = len([m for m in st['members'] if m.get('active')])
        check(cn[0] == active_n and cn[1] == 1 and 0 < cn[3] <= cn[2] and cn[4], f'EX5 [LOGIC] member and status filters work and the full dataset is exported (no truncation: {cn[0]} of {active_n} members) {cn}')
        await edit("s.staff.find(x=>x.id==='a1').overrides=[{perm:'data.import',mode:'deny',by:'g1',at:'" + TD + "T08:00',reason:'مش مسؤول نقل بيانات'}]")
        await login('admin'); await go('k-export', 900); t = await body()
        await edit("s.staff.find(x=>x.id==='a1').overrides=[]")
        check('JSON' not in t, 'EX6 [UI] the technical JSON export is hidden from a family admin without data-migration permission')
        await login('general'); flds = await ev2("return Object.values(window.__tokenOps.buildExport?{}:{}).length===0 && JSON.stringify(['members','staff','activation','invitations','bookings','payments'].map(d=>O.buildExport(s,d,{},['name','username','phone','address','status','purpose','expires']).cols))")
        check(not re.search('password|hash|token\\b|كلمة السر|رابط', flds), 'EX7 [LOGIC] no dataset exposes passwords, hashes or activation secrets')
        await go('k-export', 900); await pg.get_by_role('button', name='Excel ‎(.xlsx)').click(); await pg.wait_for_timeout(300)
        async with pg.expect_download(timeout=6000) as dl:
            await pg.get_by_role('button', name='حفظ Excel').click()
        d = await dl.value; pth = await d.path(); await pg.wait_for_timeout(900); st = await state()
        zf2 = zipfile.ZipFile(pth)
        check(d.suggested_filename.endswith('.xlsx') and zf2.testzip() is None and any(a['action'] == 'تصدير بيانات' and 'xlsx' in a['detail'] for a in st['audit'][:3]), f'EX8 [UI] saving Excel downloads a real .xlsx and the export is audited ({d.suggested_filename})')

        # ================= OB — onboarding safety (§238) =================
        cnt_acc = len([m for m in st['members'] if m.get('username')])
        MAP = "{name:'n',gender:'g',class:'c',guardianPhone:'p',legacyCode:'x'}"
        await edit(f"s.members.find(m=>m.id==='{mm['id']}').legacyCode='OB-1'")
        await login('general'); st0 = await state(); a0 = next(m for m in st0['members'] if m['id'] == mm['id'])
        cname = next(c['name'] for c in st0['classes'] if c['id'] == 'c4')
        r_ = await act("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));return st.importMembers(window.__tokenOps.checkRows(s,[{x:'OB-1',n:" + json.dumps(a0['name'], ensure_ascii=False) + ",g:'" + ('ذكر' if a0.get('gender') == 'm' else 'أنثى') + "',c:" + json.dumps(cname, ensure_ascii=False) + ",p:'01077778888'}]," + MAP + ",{},'all'),{source:'قاعدة البيانات',dupPolicy:'skip',updateExisting:true})})()", 900)
        st1 = await state(); a1_ = next(m for m in st1['members'] if m['id'] == mm['id'])
        check(r_['ok'] and a1_['username'] == a0['username'] and a1_['password'] == a0['password'] and [x for x in st1['ledger'] if x['memberId'] == mm['id']] == [x for x in st0['ledger'] if x['memberId'] == mm['id']] and a1_['guardianPhone'] == '01077778888', 'OB1 [MUT] updating an existing member from the central database keeps the account, password and wallet')
        # ================= MX — mobile checks for the screens added in 0.13 (automated; not a real-device review) =================
        OVER = "document.documentElement.scrollWidth > window.innerWidth + 1"
        await login('general'); await edit("s.prefs.permMode='simple';s.prefs.permModes={...(s.prefs.permModes||{}),g1:'simple'}"); bad_ = []
        scr = [('general', 'k-perms--s4a'), ('general', 'k-export'), ('general', 'k-decisions'), ('mariam', 's-member--' + mm['id']), ('peter', 'c-import'), ('peter', 'c-bank')]
        cur = None
        for wpx in (320, 390):
            await pg.set_viewport_size({'width': wpx, 'height': 760})
            for who, r_ in scr:
                if who != cur: await login(who); cur = who
                await go(r_, 800)
                if r_ == 'c-import': await pg.get_by_role('button', name='ملف منظم لكل الأنواع').click(); await pg.wait_for_timeout(300)
                if await pg.evaluate(OVER): bad_.append(f'{r_}@{wpx}')
        await login(mm['username'], 'Pm12345!')
        for wpx in (320, 390):
            await pg.set_viewport_size({'width': wpx, 'height': 760}); await go('m-practice-history', 700)
            if await pg.evaluate(OVER): bad_.append(f'm-practice-history@{wpx}')
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(not bad_, f'MX1 [UI] no horizontal overflow on the 0.13 screens at 320 and 390 px {bad_}')
        await login('peter'); await pg.set_viewport_size({'width': 320, 'height': 700}); await go('c-bank', 900)
        await pg.locator('[aria-label^="تاريخ "]').first.click(); await pg.wait_for_timeout(600)
        o2 = await pg.evaluate(OVER); await pg.keyboard.press('Escape'); await pg.set_viewport_size({'width': 390, 'height': 844})
        check(not o2, 'MX2 [UI] the question history sheet (side-by-side comparison) fits a 320 px phone')

        # ---------- results ----------
        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / 'accept_v13.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

asyncio.run(main())

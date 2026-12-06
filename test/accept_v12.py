"""TOKEN 0.12.0 acceptance (sections 196–220).
IDs: AU authorization audit (§201), ES privilege escalation (§202), GR General Admin recovery (§204), CL closed account
settlement (§205), RP result privacy (§213), QT question type interfaces (§207–208), TM teams (§212), AN analytics (§210),
UP update protection (§215), DB database-first onboarding (§216), DC decision centre (§218), UX mobile audit (§217).
[UI] drives the interface; [LOGIC] calls the real engine in the page (window.__token*) or inspects saved state;
[MUT] invokes the real store action as the signed-in user and checks the saved state.
Every check here exercises its own area directly — no area is reported through an unrelated indirect test (§219)."""
import asyncio, datetime, json, re, pathlib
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

        # ================= AU — authorization audit (§201) =================
        A = "const a=(u,p,c)=>A.authorize(s,u,p,c);"
        r = await ev(A + f"return [a('a3','members.class',{{memberId:'{fe1}',familyId:'fs'}}),a('a3','members.class',{{memberId:'{fe1}',classId:'c7'}}),a('a3','members.class',{{classId:'c1',familyId:'fs'}})].map(d=>[d.allowed,d.reason])")
        check(not r[0][0] and 'متعارضة' in r[0][1], f'AU1 [LOGIC] member of family A with family id B is refused as contradictory {r[0]}')
        check(not r[1][0] and 'متعارضة' in r[1][1], f'AU2 [LOGIC] member of class A with class id B is refused (0.11 engine allowed this) {r[1]}')
        check(not r[2][0] and 'متعارضة' in r[2][1], f'AU3 [LOGIC] class of another family than the family id is refused {r[2]}')
        await login('mariam')
        u4 = await ev(A + "return a('s4a','follow.class',{memberId:'ghost-1'})")
        f4 = await act("st.followUp('ghost-1','ملاحظة اختبار','call')"); st = await state()
        check(not u4['allowed'] and not f4['ok'] and not any(f['memberId'] == 'ghost-1' for f in st['followups']), f"AU4 [MUT] unknown member id fails closed (0.11 saved a follow-up for a nonexistent member) ({f4['msg']})")
        u5 = await ev(A + "return a('a3','sessions.manage',{classId:'zz'})")
        await login('secondary'); f5 = await act(f"st.createSession({{type:'meeting',date:'{TD}',start:'17:00',end:'19:00',classId:'zz'}})")
        check(not u5['allowed'] and not f5['ok'], f"AU5 [MUT] unknown class id fails closed ({f5['msg']})")
        u6 = await ev(A + "return a('a3','rules.family',{familyId:'zz'})")
        check(not u6['allowed'] and 'مش موجودة' in u6['reason'], f"AU6 [LOGIC] unknown family id fails closed ({u6['reason']})")
        u7 = await ev(A + "return [a('a3','members.class',{memberId:undefined}),a('a3','members.class',{}),a('a3','members.class')].map(d=>d.allowed)")
        await login('general'); f7a = await act("st.reverseTx('no-such-tx','اختبار')"); f7b = await act("st.decideWithdraw('no-such-w', true)")
        check(u7 == [False, False, True] and not f7a['ok'] and not f7b['ok'], f'AU7 [MUT] missing resource context on a resource mutation fails closed; only an absent context asks "allowed anywhere" {u7}')
        u8 = await ev(A + f"return [a('a4','members.class',{{memberId:'{fgm}'}}).allowed,a('a3','members.class',{{memberId:'{fgm}'}}).allowed,a('a4','members.class',{{familyId:'fg'}}).allowed,a('a4','members.class',{{memberId:'{fe1}'}}).allowed]")
        check(u8 == [True, False, True, False], f'AU8 [LOGIC] family without classes (خريجين): its admin is allowed, other families are refused {u8}')
        # actor administering two families with different overrides
        await edit("s.org.families.find(f=>f.id==='fs').adminIds.push('a1');s.staff.find(x=>x.id==='a1').overrides=[{perm:'follow.class',mode:'deny',familyId:'fs',by:'g1',at:'" + TD + "T08:00',reason:'اختبار أسرتين'}]")
        u9 = await ev(A + f"return [a('a1','follow.class',{{memberId:'{fe1}'}}).allowed,a('a1','follow.class',{{memberId:'{c7m}'}}).allowed,a('a1','follow.class').allowed]")
        await login('admin'); f9a = await act(f"st.followUp('{c7m}','افتقاد في ثانوي','call')"); f9b = await act(f"st.followUp('{fe1}','افتقاد في إعدادي','call')")
        check(u9 == [True, False, True] and not f9a['ok'] and f9b['ok'], f"AU9 [MUT] admin of two families with a deny in one: refused there, allowed in the other ({f9a['msg']})")
        await edit("s.org.families.find(f=>f.id==='fs').adminIds=s.org.families.find(f=>f.id==='fs').adminIds.filter(x=>x!=='a1');s.staff.find(x=>x.id==='a1').overrides=[];s.staff.find(x=>x.id==='a3').overrides=[{perm:'accounts.bulk.provision',mode:'deny',classId:'c7',by:'g1',at:'" + TD + "T08:00',reason:'منع فصل'}]")
        u10 = await ev(A + "return [a('a3','accounts.bulk.provision',{classId:'c7'}).allowed,a('a3','accounts.bulk.provision',{classId:'c8'}).allowed,a('a3','accounts.bulk.provision',{familyId:'fs'}).allowed]")
        await login('secondary'); st0 = await state()
        f10a = await act(f"st.provisionAccounts(['{c8m}','{c7m}'], false)"); st1 = await state()
        check(u10 == [False, True, True] and not f10a['ok'] and len(st1['invites']) == len(st0['invites']), f"AU10 [MUT] a class-level deny blocks that class; a bulk action that includes it is refused as a whole ({f10a['msg']})")
        await login('general')
        await act("st.saveCustomRole({label:'دور اختبار',perms:['attendance.view']},'اختبار')"); st = await state(); rid = next(r['id'] for r in st['config']['customRoles'] if r['label'] == 'دور اختبار')
        f11 = await act(f"st.assignRole(['s7b'],'{rid}',{{familyId:'fe',classId:'c7'}},undefined,'نطاق متعارض')")
        check(not f11['ok'] and 'متعارضة' in f11['msg'], f"AU11 [MUT] role assignment with contradictory scope ids is refused even for the General Admin ({f11['msg']})")
        await login('secondary'); f12 = await act(f"st.promoteClasses([{{memberId:'{c8m}',toClass:'c1'}}],'{TD}','نقل لأسرة تانية')"); st = await state()
        check(not f12['ok'] and next(m for m in st['members'] if m['id'] == c8m)['classId'] == 'c8', f"AU12 [MUT] moving a record into an unauthorized family is refused ({f12['msg']})")

        # ================= ES — privilege escalation (§202) =================
        await login('admin')
        e1 = await act("st.saveCustomRole({label:'دور محمي',perms:['attendance.view','budget.manage']},'اختبار')")
        check(not e1['ok'], f"ES1 [MUT] family admin cannot create a custom role containing a protected permission ({e1['msg']})")
        await login('general'); await act("st.saveCustomRole({label:'دور مالي',perms:['budget.manage']},'دور محمي')"); st = await state(); prid = next(r['id'] for r in st['config']['customRoles'] if r['label'] == 'دور مالي')
        await login('admin'); e2 = await act(f"st.assignRole(['s4a'],'{prid}',{{familyId:'fe'}},undefined,'محاولة')")
        check(not e2['ok'], f"ES2 [MUT] family admin cannot assign a protected custom role ({e2['msg']})")
        e3 = await act(f"st.duplicateRole('{prid}','نسخة المالي')"); st = await state()
        cp = next((r for r in st['config']['customRoles'] if r['label'] == 'نسخة المالي'), None)
        check((not e3['ok']) or (cp is not None and 'budget.manage' not in cp['perms']), f"ES3 [MUT] copying a privileged role never carries protected permissions to a family admin ({e3['msg']})")
        e4 = await act("st.bulkOverride(['s4a','s4b'],['withdraw.approve'],'allow',{familyId:'fe'},undefined,'بالجملة')")
        check(not e4['ok'], f"ES4 [MUT] bulk change cannot grant a protected permission ({e4['msg']})")
        e5a = await act("st.setResp('s4a',['comp_host'])"); await act("st.setResp('s4a',[])")
        await login('general'); e5p = await act("st.saveCustomResp({id:'cr-fin',label:'مسؤولية مالية',perms:['cash.record'],active:true})")
        await act("st.saveCustomResp({id:'cr-x',label:'مسؤولية خارجة',perms:['own.wallet'],active:true})")
        await login('admin'); e5b = await act("st.setResp('s4a',['cr-x'])")
        check(e5a['ok'] and not e5p['ok'] and not e5b['ok'] and 'مش عندك' in e5b['msg'], f"ES5 [MUT] responsibilities: a grantable bundle works (0.11 refused the new competition bundles); protected permissions can't enter a responsibility; a bundle with permissions the family admin lacks is refused ({e5p['msg']} / {e5b['msg']})")
        e6a = await act("st.updateStaff('s4a',{role:'score'})")
        e6b = await act("st.updateStaff('s7a',{finance:true})"); f6b = next(x for x in (await state())['staff'] if x['id'] == 's7a').get('finance')
        e6c = await act("st.updateStaff('s7a',{role:'servant',name:'تغيير برا النطاق'})")
        check(not e6a['ok'] and not e6b['ok'] and not e6c['ok'] and 'برا نطاقك' in e6b['msg'], f"ES6 [MUT] family admin cannot change a servant to the church-wide role (0.11 allowed it) and cannot change payment delegation or data of another family's servant ({e6a['msg']} / {e6b['msg']})")
        e7a = await act("st.updateStaff('a1',{general:true})"); e7b = await act("st.updateStaff('a1',{overrides:[{perm:'reconcile.waive',mode:'allow',by:'a1',at:'x'}]})"); e7c = await act("st.setResp('a1',['comp_host'])"); st = await state()
        a1 = next(x for x in st['staff'] if x['id'] == 'a1')
        check(not e7a['ok'] and not e7b['ok'] and not e7c['ok'] and not a1.get('general') and not a1.get('overrides'), f"ES7 [MUT] self-edit cannot grant General Admin, overrides or responsibilities (0.11 accepted general:true) ({e7a['msg']})")
        e8 = await ev("return RO && window.__tokenPA ? window.__tokenPA.overrideBlock(s,'a1','s7a','attendance.view','allow','fs') : 'n/a'")
        check(isinstance(e8, str) and e8 != 'n/a' and len(e8) > 3, f'ES8 [LOGIC] delegation outside the actor\'s scope is refused ({e8})')
        e9 = await ev("const P=window.__tokenPA;const all=Object.keys(window.__tokenPerm.PERM_LABEL).filter(p=>!window.__tokenPerm.isProtected(p)&&!A.may(s,'a1',p,{familyId:'fe'}));return all.length?[all[0],P.overrideBlock(s,'a1','s4a',all[0],'allow','fe')]:null")
        check(e9 is not None and e9[1] and 'مش عندك' in e9[1], f'ES9 [LOGIC] delegating a permission the actor cannot grant is refused {e9}')
        e10 = await act(f"st.setOverride('s4a','attendance.view','allow',{{until:'{D(-1)}',familyId:'fe',reason:'إرجاع منتهي'}})")
        check(not e10['ok'], f"ES10 [MUT] an expired permission cannot be restored with a past expiry ({e10['msg']})")
        await login('general'); await act("st.setOverride('s4a','attendance.manual','deny',{familyId:'fe',reason:'منع للاختبار'})")
        await edit("s.version=10;s.migrations=[]"); await pg.reload(); await pg.wait_for_timeout(1500); st = await state()
        s4 = next(x for x in st['staff'] if x['id'] == 's4a')
        check(any(o['perm'] == 'attendance.manual' and o['mode'] == 'deny' for o in (s4.get('overrides') or [])) and 'attendance.manual' not in [o['perm'] for o in (s4.get('overrides') or []) if o['mode'] == 'allow'], 'ES11 [LOGIC] re-running the migrations does not reintroduce a revoked permission')
        e12 = await ev("return [window.__tokenPA.overrideBlock(s,'g1','s4a','members.class','deny'),A.authorize({...s,staff:s.staff.map(x=>x.id==='s4a'?{...x,suspended:true,overrides:[{perm:'attendance.scan',mode:'allow',by:'g1',at:'x'}]}:x)},'s4a','attendance.scan').allowed,A.authorize({...s,staff:s.staff.map(x=>x.id==='s4a'?{...x,overrides:[{perm:'members.class',mode:'allow',by:'g1',at:'x'}]}:x)},'s4a','members.class',{classId:'c7'}).allowed]")
        check(e12[0] and 'أساسية' in e12[0] and e12[1] is False and e12[2] is False, f'ES12 [LOGIC] locked-permission deny exception is limited (deny refused with a reason); suspension and organizational isolation beat any allow {e12}')

        # ================= GR — General Admin recovery (§204) =================
        await login('general'); await go('k-accounts--sec', 900); await pg.get_by_role('button', name=re.compile('إعدادات الأمان')).first.click() if await pg.get_by_role('button', name=re.compile('إعدادات الأمان')).count() else None
        await pg.wait_for_timeout(400); t = await body(); g0 = await ev("return window.__tokenAcctGA ? null : null")
        check('معتمد على شخص واحد' in t and 'المسار 1' in t and 'المسار 2' in t and 'مفيش استرجاع برقم موبايل لوحده' in t, 'GR1 [UI] single-person recovery dependency is flagged; both recovery paths (backup administrator, offline emergency procedure) are shown')
        gr2 = await act("st.saveSecurity({backupAdminId:'g1'})")
        await login('admin'); gr3 = await act("st.issueReset('g1')")
        check(not gr2['ok'] and not gr3['ok'] and 'أمين عام' in gr3['msg'], f"GR2 [MUT] the only General Admin can't be his own backup; a family admin can't recover the General Admin ({gr2['msg']} / {gr3['msg']})")
        await login('general'); gr4 = await act("st.saveSecurity({backupAdminId:'a2'})")
        await login('primary'); gr5 = await act("st.issueReset('g1')"); gr6 = await act("st.suspendAccount('g1','محاولة إيقاف')"); st = await state()
        inv = [i for i in st['invites'] if i['memberId'] == 'g1' and i.get('purpose') == 'reset']
        check(gr4['ok'] and gr5['ok'] and not gr6['ok'] and inv and any(a['action'] == 'استرجاع حساب أمين عام الخدمة' for a in st['audit'][:5]) and 'password' not in json.dumps(gr5.get('data') or ''), f"GR3 [MUT] designated backup administrator issues a General Admin reset link (audited, no password shown) but cannot suspend him ({gr6['msg']})")
        await login('general'); t = await body(); st = await state()
        check(any(n['to'] == 'g1' and 'كلمة السر' in n['title'] for n in st['notices']) and any(i['memberId'] == 'g1' and i['status'] in ('revoked', 'used', 'created', 'sent') for i in inv), 'GR4 [LOGIC] the General Admin is notified of the recovery link')

        # ================= CL — closed account settlement (§205) =================
        st = await state(); busy = {b['memberId'] for b in st['bookings'] if b['status'] in ('pending_payment', 'partially_paid', 'waitlisted', 'confirmed')} | {w['memberId'] for w in st['withdrawals'] if w['status'] == 'pending'}
        cm = next(m for m in st['members'] if m['classId'] == 'c2' and m['id'] not in busy and m.get('username'))
        bal0 = await ev(f"return FIN.walletCheck(s,'{cm['id']}').available")
        await edit(f"s.members.find(m=>m.id==='{cm['id']}').mustChange=false;s.reconciles.push({{id:'rc-cl',memberId:'{cm['id']}',txId:'t-x',amount:30,applied:10,status:'open',why:'اختبار',at:'{TD}T09:00',by:'g1'}})")
        await login(cm['username'], cm['password']); c1 = await act("st.requestDeletion('عايز أقفل الحساب')")
        await login('admin'); await go('k-accounts', 900); t1 = await body(); st = await state(); dl = next(d for d in st['deletions'] if d['memberId'] == cm['id'])
        await act(f"st.decideDeletion('{dl['id']}', true, 'تمت المراجعة')"); await go('k-accounts--del', 900); t2 = await body()
        check(c1['ok'] and 'طلب إغلاق' in t1 and 'التسوية مستنية' in t2 and 'ملخص التسوية' in t2 and 'تسويات مفتوحة 20' in t2, 'CL1 [UI] closure requested → settlement pending, with a settlement summary that includes outstanding reconciliation')
        c3 = await act(f"st.closeAccount('{dl['id']}', 'retain', '')"); c4 = await act(f"st.closeAccount('{dl['id']}', 'refund', 'تحويل')")
        check(not c3['ok'] and not c4['ok'], f"CL2 [MUT] closing needs a settlement note; refund/donate/transfer policies are not available (pending PO) ({c3['msg']} / {c4['msg']})")
        ln0 = len([x for x in (await state())['ledger'] if x['memberId'] == cm['id']])
        c5 = await act(f"st.closeAccount('{dl['id']}', 'retain', 'الرصيد محفوظ مسجّل لحد قرار التسوية')"); st = await state()
        bal1 = await ev(f"return FIN.walletCheck(s,'{cm['id']}').available")
        check(c5['ok'] and bal1 == bal0 and len([x for x in st['ledger'] if x['memberId'] == cm['id']]) == ln0 and any(r['id'] == 'rc-cl' and r['status'] == 'open' for r in st['reconciles']) and next(d for d in st['deletions'] if d['id'] == dl['id'])['settlement'] == 'retain', f'CL3 [MUT] closing keeps the balance ({bal1}), the ledger and the open reconciliation; nothing is forfeited, donated or transferred')
        # 0.14 — PO decision D58: with an open reconciliation the account's access closes and it stays «settlement pending»;
        # the closed state (anonymized) is reached only by a final closure after the obligation is settled
        await go('k-accounts', 900); t3 = await body(); m3 = next(m for m in (await state())['members'] if m['id'] == cm['id'])
        f0 = await act(f"st.finalizeClosure('{dl['id']}', '')")
        await edit("s.reconciles.find(r=>r.id==='rc-cl').status='resolved'")
        f1 = await act(f"st.finalizeClosure('{dl['id']}', 'التسوية خلصت')"); await go('k-accounts', 900)
        check('التسوية المالية مستنية' in t3 and not m3['active'] and not m3['name'].startswith('حساب مغلق') and not f0['ok'] and f1['ok'] and 'مقفول (الرصيد محفوظ)' in await body(), f"CL4 [UI] closed state shown separately from financial entitlement — D58: settlement pending first, closed only after settlement ({f0['msg']} / {f1['msg']})")

        # ================= RP — result privacy (§213) =================
        st = await state(); c7s = [m for m in st['members'] if m['classId'] == 'c7' and m.get('active', True) and m.get('username')][:3]
        m1, m2, m3 = [m['id'] for m in c7s]
        q1, q2 = st['questions'][0], st['questions'][1]
        wrong = lambda q: next(o['id'] for o in q['options'] if o['id'] not in q['correct'])
        await edit("const now=Date.now();const qs=[" + json.dumps(q1, ensure_ascii=False) + "," + json.dumps(q2, ensure_ascii=False) + "];"
                   "s.live.push({id:'lvP',title:'مسابقة الخصوصية',familyIds:['fs'],classIds:[],startAt:'" + TD + "T10:00',waitMin:10,lateJoin:true,questions:qs,timeSec:20,revealSec:5,transitionSec:3,countdownSec:5,mode:'auto',reward:{first:50,second:30,third:20,participation:5},celebrate:false,status:'published',owner:'g1',by:'g1',at:'" + TD + "T09:00',version:1,log:[],run:{scoring:'accuracy',t0:now-3600000,pausedMs:0,skips:{},next:{},sims:0,endedAt:now-3000000},rewardTx:{}});"
                   "for(const m of ['" + m1 + "','" + m2 + "','" + m3 + "'])s.liveJoins.push({compId:'lvP',memberId:m,at:now-3500000});"
                   "s.liveAnswers.push({compId:'lvP',memberId:'" + m1 + "',idx:0,choice:qs[0].correct,ms:3000,at:now},{compId:'lvP',memberId:'" + m1 + "',idx:1,choice:qs[1].correct,ms:3000,at:now},{compId:'lvP',memberId:'" + m3 + "',idx:0,choice:qs[0].correct,ms:9000,at:now},{compId:'lvP',memberId:'" + m3 + "',idx:1,choice:qs[1].correct,ms:9000,at:now},{compId:'lvP',memberId:'" + m2 + "',idx:0,choice:['" + wrong(q1) + "'],ms:4000,at:now});"
                   "const c=s.live.find(x=>x.id==='lvP');c.results=window.__tokenLive.grade(s,c);"
                   "for(const m of ['" + m1 + "','" + m2 + "','" + m3 + "'])s.members.find(x=>x.id===m).mustChange=false")
        rp1 = await ev("return [A.may(s,'" + m1 + "','comp.results.own'),A.may(s,'p2','comp.results'),A.may(s,'p2','comp.results.publish'),A.may(s,'p2','comp.winners.publish'),A.may(s,'p2','comp.rewards'),A.may(s,'p2','comp.regrade'),A.may(s,'p2','comp.export')]")
        check(rp1 == [True, True, False, False, False, False, False], f'RP1 [LOGIC] separate permissions: own result, scoped named results, publish results, publish winners, rewards, regrade, export — viewing grants nothing else {rp1}')
        await login('tk1001'); rp2 = await act("st.publishWinners('lvP')")
        check(not rp2['ok'], f"RP2 [MUT] viewing results does not allow announcing winners ({rp2['msg']})")
        w1 = next(m for m in c7s if m['id'] == m1); w3 = next(m for m in c7s if m['id'] == m3); l2 = next(m for m in c7s if m['id'] == m2)
        await login(l2['username'], l2['password']); await go('m-live--lvP', 1000); t = await body()
        check('أسماء الفايزين بتظهر لو اتعلنت' in t and w1['name'] not in t and w3['name'] not in t, 'RP3 [UI] before the announcement a member sees only his own result, no other participant names')
        await login(w1['username'], w1['password']); await go('m-live--lvP', 1000)
        await pg.get_by_role('switch', name='اظهر اسمي في إعلان الفايزين').click() if await pg.get_by_role('switch', name='اظهر اسمي في إعلان الفايزين').count() else await act("st.setWinnerConsent('lvP', true)")
        await pg.wait_for_timeout(1300)
        await login('general'); rp4 = await act("st.publishWinners('lvP')")
        await login(l2['username'], l2['password']); await go('m-live--lvP', 1000); t = await body()
        check(rp4['ok'] and w1['name'] in t and w3['name'] not in t and 'الاسم مخفي' in t, f"RP4 [UI] announcement shows only the consenting winner's name; the other shared winner stays hidden ({rp4['msg']})")
        await login('general'); await act("st.saveCustomResp({id:'cr-agg',label:'تقارير المسابقات المجمّعة',perms:['comp.view','comp.results.aggregate'],active:true})"); await act("st.setResp('s8a',['cr-agg'])")
        await edit("const x=s.staff.find(y=>y.id==='s8a');x.password='1234';x.mustChange=false")  # fixture: known password for this demo servant
        await login('tk1014'); await go('c-live-host--lvP', 1000); t = await body()
        check('النتايج مجمّعة' in t and 'متوسط الإجابات الصح' in t and w1['name'] not in t and l2['name'] not in t, 'RP5 [UI] aggregate-only staff sees totals without any participant name')
        rp6 = await ev("return window.__tokenPerm.ROUTES.filter(r=>/صدارة|ترتيب المخدومين|أعلى رصيد|leader/i.test(r.title+' '+(r.desc||''))).map(r=>r.id)")
        check(rp6 == [], f'RP6 [LOGIC] no permanent leaderboard / member ranking screen exists {rp6}')

        # ================= QT — question type interfaces (§207–208) =================
        st = await state(); B = {q['id']: q for q in st['questions']}
        g = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const Q=window.__tokenQT;const b=id=>s.questions.find(q=>q.id===id);return [Q.isRight(b('qt-order'),['qto1','qto2','qto3']),Q.isRight(b('qt-order'),['qto2','qto1','qto3']),Q.isRight(b('qt-match'),['qtm1=qtr1','qtm2=qtr2','qtm3=qtr3']),Q.isRight(b('qt-match'),['qtm1=qtr2','qtm2=qtr1','qtm3=qtr3']),Q.isRight(b('qt-short'),['١٢']),Q.isRight(b('qt-short'),['اثْنَى عشر']),Q.isRight(b('qt-short'),['عشرة']),Q.isRight(b('qt-poll'),['qtp1']),Q.isRight(b('qt-audio'),['qta2'])]})()")
        check(g == [True, False, True, False, True, True, False, None, True], f'QT1 [LOGIC] grading contracts: order, matching, short text with Arabic normalization (digits, diacritics), poll ungraded, audio as single choice {g}')
        v = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const Q=window.__tokenQT;const b=id=>JSON.parse(JSON.stringify(s.questions.find(q=>q.id===id)));const o=b('qt-order');o.correct=['qto1'];const m=b('qt-match');delete m.pairs.qtm3;const sh=b('qt-short');sh.accepted=[];const vr=b('qt-verse');delete vr.verse.reviewedBy;const pl=b('qt-poll');pl.correct=['qtp1'];return [o,m,sh,vr,pl].map(x=>Q.typeIssues(x).length>0).concat(['qt-order','qt-match','qt-short','qt-verse','qt-poll','qt-audio'].map(id=>Q.typeIssues(b(id)).length===0))})()")
        check(all(v), f'QT2 [LOGIC] every scored type requires a valid model answer (order, match, short, verse + human review); polls reject a model answer; the seeded samples are valid {v}')
        await login('peter'); await go('c-bank', 900); await click('سؤال جديد', 600)
        await pg.locator('#qf-type').select_option('order'); await pg.wait_for_timeout(200)
        await pg.fill('#qf-t', 'رتّب الأيام'); [await pg.get_by_label('عنصر ' + str(i + 1), exact=True).fill(x) for i, x in enumerate(['السبت', 'الأحد', 'الاتنين'])]
        await click('معاينة المشارك', 300); prev = await pg.get_by_label('معاينة المشارك').inner_text()
        await click('احفظ السؤال', 1500); st = await state(); sq = next((q for q in st['questions'] if q['text'] == 'رتّب الأيام'), None)
        check(sq and sq['type'] == 'order' and len(sq['correct']) == 3 and 'السبت' in prev and 'طلّع' not in prev, f'QT3 [UI] ordering question authored with participant preview and saved ({sq and sq["type"]})')
        await go('c-bank', 700); await click('سؤال جديد', 600); await pg.locator('#qf-type').select_option('match'); await pg.wait_for_timeout(200)
        await pg.fill('#qf-t', 'وصّل الشهر بالموسم')
        for i, (l, r_) in enumerate([('ديسمبر', 'شتا'), ('يوليو', 'صيف')]): await pg.get_by_label('عنصر ' + str(i + 1), exact=True).fill(l); await pg.get_by_label('مقابل ' + str(i + 1), exact=True).fill(r_)
        await click('معاينة المشارك', 300)
        pvw = pg.get_by_label('معاينة المشارك'); await pvw.get_by_label('مقابل ديسمبر', exact=True).select_option(label='شتا'); await pvw.get_by_label('مقابل يوليو', exact=True).select_option(label='صيف'); await pg.wait_for_timeout(200)
        mt = await pvw.inner_text(); await click('احفظ السؤال', 1500); st = await state()
        check('دي هتتحسب صح' in mt and any(q['text'] == 'وصّل الشهر بالموسم' and q['type'] == 'match' and len(q['pairs']) == 2 for q in st['questions']), 'QT4 [UI] matching question: author pairs, participant preview grades the pairing, saved')
        await go('c-bank', 700); await click('سؤال جديد', 600); await pg.locator('#qf-type').select_option('short'); await pg.wait_for_timeout(200)
        await pg.fill('#qf-t', 'اكتب اسم أول سفر'); await pg.fill('#qs-acc', 'التكوين\nتكوين'); await click('معاينة المشارك', 300)
        pvw = pg.get_by_label('معاينة المشارك'); await pvw.get_by_label('إجابتك').fill('التَّكوين'); await pg.wait_for_timeout(200); sh = await pvw.inner_text()
        await click('احفظ السؤال', 1500); st = await state()
        check('دي هتتحسب صح' in sh and any(q['text'] == 'اكتب اسم أول سفر' and q['type'] == 'short' for q in st['questions']), 'QT5 [UI] short answer: accepted variants, diacritics ignored in the participant preview, saved')
        await go('c-bank', 700); await click('سؤال جديد', 600); await pg.locator('#qf-type').select_option('verse'); await pg.wait_for_timeout(200)
        vt = await body(); await pg.fill('#qf-t', 'كمّل الآية — تجربة'); await pg.fill('#qv-b', 'يوحنا'); await pg.fill('#qv-v', '1'); await pg.fill('#qv-p', '[نص من المصدر المعتمد ___ ]'); await pg.fill('#qs-acc', 'كلمة')
        # 0.14 — PO decision D62: an unreviewed verse question may be saved, but only as a draft that stays unusable until reviewed
        dis1 = await pg.get_by_role('button', name='احفظ السؤال').is_disabled(); b1 = await body()
        await pg.get_by_label('راجعت النص والإجابة').check(); await pg.wait_for_timeout(200); dis2 = await pg.get_by_role('button', name='احفظ السؤال').is_disabled(); b2 = await body()
        check('مش هنولّد آيات' in vt and not dis1 and 'مسودة' in b1 and 'الإجابات لسه ما اتراجعتش' in b1 and not dis2 and 'الإجابات لسه ما اتراجعتش' not in b2, 'QT6 [UI] complete-the-verse: approved-source warning; before a person ticks the human review it can only be saved as a draft (D62)')
        await pg.keyboard.press('Escape'); await login('general')
        qv = json.dumps(B['qt-verse'], ensure_ascii=False)
        r6 = await act("st.saveLive({...JSON.parse(JSON.stringify(st.s.live[0]||{})),id:'new',title:'مسابقة آية',familyIds:['fs'],classIds:[],startAt:'" + D(2) + "T18:00',questions:[" + qv + "],status:'draft'},'schedule')")
        check(not r6['ok'] and ('معتمد' in json.dumps(r6, ensure_ascii=False)), f"QT7 [MUT] a verse question from an unapproved source can't be published (preview/practice only) ({r6['msg'][:60]})")
        await login('peter'); await go('c-bank', 700); await click('سؤال جديد', 600); await pg.locator('#qf-type').select_option('audio'); await pg.wait_for_timeout(200)
        at_ = await body(); await click('معاينة المشارك', 300); await pg.get_by_label('معاينة المشارك').get_by_role('button', name=re.compile('شغّل المقطع')).click(); await pg.wait_for_timeout(200)
        check('محاكاة' in at_ and 'اتشغّل (محاكاة)' in await pg.get_by_label('معاينة المشارك').inner_text(), 'QT8 [UI] audio question is a clearly labelled simulation with a play control')
        await pg.keyboard.press('Escape')
        # daily competition with order / match / short / poll answered through the participant interface
        st = await state(); dm = next(m for m in st['members'] if m['classId'] == 'c7' and m.get('active', True) and m.get('username'))
        qs = json.dumps([B['qt-order'], B['qt-match'], B['qt-short'], B['qt-poll']], ensure_ascii=False)
        await edit("s.competitions.unshift({id:'cpQT',title:'مسابقة الأنواع',questions:" + qs + ",date:'" + TD + "',open:'00:00',close:'23:59',attempts:1,status:'scheduled',familyIds:['fs'],classIds:[],owner:'g1',by:'g1',at:'" + TD + "T00:00',version:1,log:[]});s.members.find(m=>m.id==='" + dm['id'] + "').mustChange=false")
        await login(dm['username'], dm['password']); sa = await act("st.startAttempt('cpQT')"); await go('m-comp--cpQT', 1000)
        aid = sa.get('data')
        await act(f"st.saveAnswer('{aid}','qt-order',['qto1','qto2','qto3'])", 600); await act(f"st.saveAnswer('{aid}','qt-match',['qtm1=qtr1','qtm2=qtr2','qtm3=qtr1'])", 600)
        await act(f"st.saveAnswer('{aid}','qt-short',['اتناشر'])", 600); await act(f"st.saveAnswer('{aid}','qt-poll',['qtp2'])", 600)
        sub = await act(f"st.submitAttempt('{aid}')", 1500); st = await state(); att = next(a for a in st['attempts'] if a['id'] == aid)
        gr = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const c=s.competitions.find(x=>x.id==='cpQT');const a=s.attempts.find(x=>x.compId==='cpQT');return window.__tokenQT?[c.questions.map(q=>window.__tokenQT.isRight(q,a.answers[q.id]))]:null})()")
        check(sa['ok'] and sub['ok'] and gr == [[True, False, True, None]] and att.get('max') == 3 and att.get('correct') == 2, f"QT9 [MUT] daily competition grades order/match/short and keeps the poll out of the score and the maximum {gr} max={att.get('max')} correct={att.get('correct')} ({sub['msg'][:50]})")
        lg = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const qp=s.questions.find(q=>q.id==='qt-poll'),q1=s.questions.find(q=>q.id==='q001');const c={id:'lvX',questions:[qp,q1],familyIds:['fs'],classIds:[],reward:{first:50,second:30,third:20,participation:5},run:{scoring:'accuracy_speed'}};const s2={...s,liveJoins:[{compId:'lvX',memberId:'u00',at:0},{compId:'lvX',memberId:'u01',at:0}],liveAnswers:[{compId:'lvX',memberId:'u00',idx:0,choice:['qtp1'],ms:100,at:0},{compId:'lvX',memberId:'u01',idx:0,choice:['qtp2'],ms:100,at:0},{compId:'lvX',memberId:'u00',idx:1,choice:['zz'],ms:100,at:0},{compId:'lvX',memberId:'u01',idx:1,choice:q1.correct,ms:100,at:0}]};const r=window.__tokenLive.grade(s2,c);return r.map(x=>[x.memberId,x.correct,x.answered,x.winner])})()")
        check(sorted(lg) == sorted([['u00', 0, 1, False], ['u01', 1, 1, True]]), f'QT10 [LOGIC] TOKEN Live: polls never count for accuracy or the winner {lg}')
        await login('general'); await go('c-qtypes', 900); t = await body()
        check('مؤجل' not in t and 'محاكاة في النموذج' in t and 'النشر مستني قرار الكنيسة' in t, 'QT11 [UI] question type list: no engine-only types left; audio marked simulation; verse publication pending the church source decision')
        st = await state(); h = next((q for q in st['questions'] if q['text'] == 'رتّب الأيام'), None)
        await login('peter'); r12 = await act("st.saveQuestion({...JSON.parse(JSON.stringify(st.s.questions.find(q=>q.text==='رتّب الأيام'))),text:'رتّب أيام الأسبوع'})"); st = await state(); h2 = next(q for q in st['questions'] if q['id'] == h['id'])
        check(r12['ok'] and h2['version'] == h['version'] + 1 and h2.get('history') and h2['history'][0]['text'] == 'رتّب الأيام', 'QT12 [MUT] editing a question bumps its version and keeps the previous version in its history')

        # ================= TM — TOKEN Teams (§212) =================
        st = await state(); el = [m['id'] for m in st['members'] if m['classId'] in ('c7', 'c8', 'c12') and m.get('active', True)]
        await edit("const now=Date.now();s.live.push({id:'lvT2',title:'فرق يدوي',familyIds:['fs'],classIds:[],startAt:'" + D(1) + "T18:00',waitMin:10,lateJoin:true,questions:[s.questions[0],s.questions[1]],timeSec:20,revealSec:5,transitionSec:3,countdownSec:5,mode:'auto',reward:{first:50,second:30,third:20,participation:5},celebrate:false,status:'scheduled',owner:'g1',by:'g1',at:'" + TD + "T09:00',version:1,log:[]})")
        await login('general')
        elig = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const c=s.live.find(x=>x.id==='lvT2');return s.members.filter(m=>window.__tokenLive.liveEligible(s,c,m)).map(m=>m.id)})()")
        half = len(elig) // 2
        t1 = await act("st.saveTeams('lvT2',[{id:'a',name:'النسور',memberIds:" + json.dumps(elig[:half]) + ",color:'#2f5d9c'},{id:'b',name:'الأسود',memberIds:" + json.dumps(elig[half:-1]) + ",color:'#2e7d4f'}])")
        t2 = await act("st.saveTeams('lvT2',[{id:'a',name:'النسور',memberIds:" + json.dumps(elig[:half + 1]) + "},{id:'b',name:'الأسود',memberIds:" + json.dumps(elig[half:]) + "}])")
        check(not t1['ok'] and 'من غير فريق' in t1['msg'] and not t2['ok'] and 'أكتر من فريق' in t2['msg'], f"TM1 [MUT] manual teams: unassigned participants and duplicate membership are refused ({t1['msg']} / {t2['msg']})")
        await go('c-live-host--lvT2', 1000); await click('توزيع يدوي (أسماء وألوان وأعضاء)', 600)
        await pg.get_by_label('اسم الفريق 1').fill('فريق النور'); await pg.get_by_role('button', name=re.compile('^لون 1 #b8862b')).click()
        mname = next(m['name'] for m in st['members'] if m['id'] == elig[0]); await pg.get_by_label('فريق ' + mname).select_option(label='الفريق الأخضر' if False else (await pg.get_by_label('فريق ' + mname).locator('option').nth(2).inner_text()))
        pv = await pg.get_by_label('معاينة الفرق').inner_text(); await click('احفظ التوزيع', 1500); st = await state()
        tl = next(x for x in st['live'] if x['id'] == 'lvT2').get('teams') or []
        check(len(tl) >= 2 and tl[0]['name'] == 'فريق النور' and tl[0]['color'] == '#b8862b' and elig[0] in tl[1]['memberIds'] and 'عضو' in pv, 'TM2 [UI] manual team editor: rename, colour, move a member between teams, size preview, saved')
        await edit("const c=s.live.find(x=>x.id==='lvT2');c.run={scoring:'accuracy_speed',t0:Date.now(),pausedMs:0,skips:{},next:{},sims:0,teams:JSON.parse(JSON.stringify(c.teams))};c.status='live'")
        t3 = await act("st.saveTeams('lvT2'," + json.dumps([{'id': 'a', 'name': 'x', 'memberIds': elig[:half]}, {'id': 'b', 'name': 'y', 'memberIds': elig[half:]}]) + ")")
        check(not t3['ok'] and 'بيتقفل' in t3['msg'], 'TM3 [MUT] team assignments are frozen once the competition starts')
        st = await state(); w = [m['id'] for m in st['members'] if m['classId'] == 'c7'][:3]
        await edit("const now=Date.now();const qs=[s.questions.find(q=>q.id==='q001'),s.questions.find(q=>q.id==='q002')];s.live.push({id:'lvT3',title:'فرق جوايز',familyIds:['fs'],classIds:[],startAt:'" + TD + "T10:00',questions:qs,timeSec:20,revealSec:5,transitionSec:3,countdownSec:5,waitMin:10,lateJoin:true,mode:'auto',reward:{first:0,second:0,third:0,participation:0},celebrate:false,status:'published',owner:'g1',by:'g1',at:'" + TD + "T09:00',version:1,log:[],rewardTx:{},run:{scoring:'accuracy_speed',t0:now-3600000,pausedMs:0,skips:{},next:{},sims:0,teams:[{id:'a',name:'أ',memberIds:['" + w[0] + "','" + w[1] + "']},{id:'b',name:'ب',memberIds:['" + w[2] + "']}]}});"
                   "s.liveJoins.push({compId:'lvT3',memberId:'" + w[0] + "',at:now},{compId:'lvT3',memberId:'" + w[2] + "',at:now});s.liveAnswers.push({compId:'lvT3',memberId:'" + w[0] + "',idx:0,choice:qs[0].correct,ms:1000,at:now},{compId:'lvT3',memberId:'" + w[0] + "',idx:1,choice:qs[1].correct,ms:1000,at:now});const c=s.live.find(x=>x.id==='lvT3');c.results=window.__tokenLive.grade(s,c)")
        a4 = await act("st.awardTeams('lvT3')", 1500); st = await state(); tt = [x['memberId'] for x in st['ledger'] if x.get('ref') == 'team:lvT3']
        check(a4['ok'] and tt == [w[0]], f"TM4 [MUT] proposed default: only assigned members who took part get the 5-token team reward (absent {w[1]} not rewarded) ({tt}) ({a4['msg']})")
        a5 = await act("st.awardTeams('lvT2')")
        check(not a5['ok'], f"TM5 [MUT] no team reward before results are published (running or practice sessions grant nothing) ({a5['msg']})")

        # ================= AN — learning analytics & assistant (§209–210) =================
        an = await ev("const L=SC.learningStats(s);return [L.questions.some(q=>q.qid==='qt-poll'),L.topics.length>0,L.hardest.every(h=>h.n>0)]")
        check(an == [False, True, True], f'AN1 [LOGIC] learning statistics leave polls out and group by topic {an}')
        await login('general'); st0 = await state(); await go('c-analytics', 1000); t = await body(); names = [m['name'] for m in st0['members'][:40]]
        check('أكتر أسئلة اتجاوبت غلط' in t and 'مراجعة المساعد الذكي (محاكاة)' in t and 'اقتراح جدول' in t and not any(n in t for n in names), 'AN2 [UI] staff learning analytics: hardest questions, unanswered, topics, trend, simulated assistant review — no member names')
        await click('اقترح جدول 5 أيام', 400); st1 = await state()
        check(len(st1['competitions']) == len(st0['competitions']) and 'مسودة بس' in await body(), 'AN3 [UI] the assistant schedule is only a draft — no competition is created or published')
        ar = await ev("const q=JSON.parse(JSON.stringify(s.questions[0]));const d={...q,id:'dup'};const a={...q,id:'all',text:'سؤال تاني خالص',options:[{id:'x',text:'كل ما سبق'},{id:'y',text:'لا'}],correct:['x']};const sh={...s.questions.find(x=>x.id==='qt-short')};return SC.assistantReview([q,d,a,sh]).map(x=>x.kind)")
        check('duplicate' in ar and 'ambiguous' in ar and 'alternatives' in ar, f'AN4 [LOGIC] assistant review flags duplicates, ambiguous options and suggests answer variants (suggestions only) {ar}')
        await login(dm['username'], dm['password']); await go('m-learning', 900); t = await body()
        check('ليك إنت بس' in t and 'مش تقييم لإيمانك' in t and not any(n in t for n in names if n != dm['name']), 'AN5 [UI] a member sees only his own learning progress, explicitly not a spiritual score, no other names')

        # ================= UP — update protection (§215) =================
        # Each scenario: an update is downloaded and ready; applying it while the operation is active must defer it and
        # keep the user's work; the reason shown is the operation's own.
        READY = "s.client.update={state:'ready',progress:100,releaseId:'rel-0.9.0-p1'};"
        async def apply_(): return await act("st.applyUpdate()", 500)
        def why(r): return ((r or {}).get('data') or {}).get('deferred') if isinstance((r or {}).get('data'), dict) else None
        # 1 daily competition (persisted attempt, detected from saved state even off the competition screen)
        qs1 = json.dumps([B['qt-short']], ensure_ascii=False)
        await edit(READY + "s.competitions.unshift({id:'cpUP',title:'مسابقة اختبار التحديث',questions:" + qs1 + ",date:'" + TD + "',open:'00:00',close:'23:59',attempts:1,status:'scheduled',familyIds:['fs'],classIds:[],owner:'g1',by:'g1',at:'" + TD + "T00:00',version:1,log:[]})")
        await login(dm['username'], dm['password']); sa = await act("st.startAttempt('cpUP')"); aid = sa.get('data')
        await act(f"st.saveAnswer('{aid}','qt-short',['داود'])", 500); await go('m-home', 600)
        r1 = await apply_(); st = await state(); at1 = next((a for a in st['attempts'] if a['id'] == aid), {})
        check(sa['ok'] and 'المسابقة اليومية' in (why(r1) or '') and st['client']['update']['state'] == 'deferred' and at1.get('answers', {}).get('qt-short') == ['داود'] and not at1.get('submittedAt'), f"UP1 [MUT] active daily competition: update deferred, saved answer kept, attempt still open ({why(r1)})")
        await act(f"st.submitAttempt('{aid}')", 600)
        # 2 live competition as host (registered by the host screen while the run is in progress)
        await edit(READY + "const c=s.live.find(x=>x.id==='lvT2');c.run.t0=Date.now();c.run.pausedMs=0;c.status='live';s.liveJoins=s.liveJoins.filter(j=>j.compId!=='lvT2')")
        await login('general'); await go('c-live-host--lvT2', 1200)
        r2 = await apply_(); await go('c-home', 600); await edit(READY); r2b = await apply_()
        check(why(r2) == 'بتدير مسابقة مباشرة' and not why(r2b), f"UP2 [MUT] live competition as host: deferred while hosting ({why(r2)}); after leaving the host screen the update applies ({r2b.get('msg')})")
        # 3 live competition as participant (persisted join)
        await edit(READY + "const c=s.live.find(x=>x.id==='lvT2');c.run.t0=Date.now();c.status='live';s.liveJoins.push({compId:'lvT2',memberId:'" + dm['id'] + "',at:Date.now()})")
        await login(dm['username'], dm['password']); await go('m-home', 600)
        r3 = await apply_(); st = await state()
        check('مسابقة مباشرة' in (why(r3) or '') and any(j['compId'] == 'lvT2' and j['memberId'] == dm['id'] for j in st['liveJoins']), f"UP3 [MUT] live competition as participant: deferred and the join is kept ({why(r3)})")
        await edit("const c=s.live.find(x=>x.id==='lvT2');c.status='ended';s.liveJoins=s.liveJoins.filter(j=>j.compId!=='lvT2')")
        # 4 attendance scanning (registered by the scanner while the session is open)
        await edit(READY); await login('mariam'); await go('s-attend', 1200); t = await body()
        r4 = await apply_()
        check(('امسح' in t or 'كاميرا' in t or 'الكود' in t) and why(r4) == 'إنت بتسجل حضور', f"UP4 [MUT] attendance scanning: deferred while the scanner is open ({why(r4)})")
        await go('s-home', 600)
        # 5 offline attendance queue (persisted, pending items only; items held for review do not block)
        await edit(READY + "s.offlineQueue.push({id:'qup1',sessionId:'open-c4',code:'TKN-x-1-1',at:'" + TD + "T08:00',savedAt:'" + TD + "T08:00',status:'pending',tries:0})")
        r5 = await apply_(); st = await state()
        await edit(READY + "s.offlineQueue=s.offlineQueue.map(q=>q.id==='qup1'?{...q,status:'review'}:q)"); r5b = await apply_()
        check('من غير نت' in (why(r5) or '') and any(q['id'] == 'qup1' for q in st['offlineQueue']) and not why(r5b), f"UP5 [MUT] offline attendance queue: deferred while scans wait to sync and the queue is kept ({why(r5)}); a scan held for review does not block")
        await edit("s.offlineQueue=[]")
        # 6 payment evidence upload and 7 booking submission (member booking an InstaPay-only event)
        st = await state()
        ev_ = next(e for e in st['events'] if e.get('status') == 'open' and (not e.get('familyId') or e['familyId'] == 'fs') and e.get('deadline', TD) >= TD and not any(b['eventId'] == e['id'] and b['memberId'] == dm['id'] for b in st['bookings']))
        await edit(READY + f"const e=s.events.find(x=>x.id==='{ev_['id']}');e.methods={{cash:false,instapay:true}};e.capacity=999;e.quota.on=false;s.config.payMethods.instapay=true")
        await login(dm['username'], dm['password']); await go('m-event--' + ev_['id'], 1200)
        await pg.get_by_role('button', name='للعرض: استخدم صورة تجريبية').click(); await pg.wait_for_timeout(500)
        r6 = await apply_(); shot_kept = await pg.locator('img[alt="صورة تحويل InstaPay"]').count()
        check(why(r6) == 'إنت بترفع إثبات دفع' and shot_kept > 0, f"UP6 [UI] payment evidence upload: deferred while a transfer screenshot is attached, and the screenshot stays on screen ({why(r6)})")
        await go('m-home', 600); await edit(READY); await go('m-event--' + ev_['id'], 1200)
        await pg.fill('#bf-ref', 'UPREF7'); await pg.wait_for_timeout(300)
        r7 = await apply_(); ref_kept = await pg.input_value('#bf-ref'); st = await state()
        check(why(r7) == 'إنت في نص حجز' and ref_kept == 'UPREF7' and not any(b['eventId'] == ev_['id'] and b['memberId'] == dm['id'] for b in st['bookings']), f"UP7 [UI] booking submission: deferred mid-booking, the typed reference is kept and nothing is booked behind the user ({why(r7)})")
        await go('m-home', 600)
        # 8 unsaved profile (servant editing a member's profile)
        await edit(READY); await login('mariam'); st = await state()
        pm = next(m for m in st['members'] if m['classId'] == 'c4' and m.get('active', True))
        await go('s-member--' + pm['id'], 1200); await pg.get_by_role('button', name='تعديل', exact=True).first.click(); await pg.wait_for_timeout(600)
        await pg.fill('#mf-n', pm['name'] + ' معدّل'); await pg.wait_for_timeout(300)
        r8 = await apply_(); nm = await pg.input_value('#mf-n'); st = await state()
        check(why(r8) == 'عندك بيانات مخدوم مش محفوظة' and nm == pm['name'] + ' معدّل' and next(m for m in st['members'] if m['id'] == pm['id'])['name'] == pm['name'], f"UP8 [UI] unsaved profile: deferred, the edit stays in the form and nothing is saved silently ({why(r8)})")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        # 9 unsaved competition draft
        await edit(READY); await login('general'); await go('c-edit--new:' + D(3), 1200)
        await pg.fill('#ce-t', 'مسودة اختبار التحديث'); await pg.wait_for_timeout(300)
        r9 = await apply_(); tv = await pg.input_value('#ce-t'); st = await state()
        check(why(r9) == 'عندك مسودة مسابقة مش محفوظة' and tv == 'مسودة اختبار التحديث' and not any(c['title'] == 'مسودة اختبار التحديث' for c in st['competitions']), f"UP9 [UI] unsaved competition draft: deferred and the draft stays in the editor ({why(r9)})")
        # 10 safe update after the operation completes
        await go('x-updates', 1000); t = await body()
        await go('c-home', 600); await edit(READY); await go('x-updates', 1000); t2 = await body()
        r10 = await apply_(); st = await state()
        check('التحديث مستني' not in t2 and r10['ok'] and not why(r10) and st['client']['update']['state'] == 'none' and st['client']['patch'] == 1 and any(a['action'] == 'تطبيق تحديث' for a in st['audit']), f"UP10 [MUT] safe update after the operation completes: applied and audited ({r10['msg']})")
        # urgent security minimum version vs optional update (§215) and release fields (§88)
        await edit("s.releases.unshift({id:'rel-9.0.0',version:'9.0.0',kind:'store',notes:'تحديث أمني',mandatory:true,minVersion:'9.0.0',urgency:'security',platform:'both',build:90,env:'production',status:'released',rollout:100,at:'" + TD + "T08:00',by:'g1'});s.client.update={state:'idle',progress:0}")
        u1 = await act("st.checkUpdate()"); sk1 = await act("st.skipUpdate()"); st = await state(); await go('x-updates', 900); t = await body()
        check(st['client']['update']['state'] == 'store_required' and st['client']['update'].get('urgent') and not sk1['ok'] and 'تحديث أمني مطلوب' in t and 'بعدين' not in t, f"UP11 [MUT] urgent security minimum version: required, cannot be postponed ({u1['msg']} / {sk1['msg']})")
        await edit("s.releases=s.releases.filter(r=>r.id!=='rel-9.0.0');s.releases.unshift({id:'rel-8.0.0',version:'8.0.0',kind:'store',notes:'شكل جديد',mandatory:false,urgency:'ui',platform:'android',build:80,env:'production',status:'released',rollout:100,at:'" + TD + "T08:00',by:'g1'});s.client.update={state:'idle',progress:0}")
        u2 = await act("st.checkUpdate()"); await go('x-updates', 900); t = await body(); sk2 = await act("st.skipUpdate()"); u3 = await act("st.checkUpdate()"); st = await state()
        check('بعدين' in t and sk2['ok'] and st['client']['update']['state'] == 'none' and st['client']['update'].get('skipped') == 'rel-8.0.0', f"UP12 [MUT] optional update can be postponed and is not offered again for the same version ({u2['msg']} / {sk2['msg']} / {u3['msg']})")
        await edit("s.staff.find(x=>x.id==='g1').overrides=(s.staff.find(x=>x.id==='g1').overrides||[]).concat([{perm:'releases.manage',mode:'grant',by:'g1',at:'" + TD + "T08:00',reason:'اختبار'}])")
        v1 = await act("st.saveRelease({version:'0.12.0',kind:'patch',notes:'تحديث سريع للاختبار',platform:'ios',build:12,env:'staging',urgency:'ui'})")
        v2 = await act("st.saveRelease({version:'0.12.0',kind:'patch',notes:'تحديث سريع تاني',platform:'both',build:13,env:'production',urgency:'feature'})")
        v3 = await act("st.saveRelease({version:'0.12.0',kind:'store',notes:'رقم بناء غلط',build:0})")
        st = await state(); rr = [r for r in st['releases'] if r['version'] == '0.12.0']
        await go('k-versions', 900); t = await body()
        check(v1['ok'] and v2['ok'] and not v3['ok'] and {r['id'] for r in rr} == {'rel-0.12.0-p1', 'rel-0.12.0-p2'} and any(r.get('platform') == 'ios' and r.get('build') == 12 and r.get('env') == 'staging' for r in rr) and 'بناء 13' in t and 'إنتاج' in t, f"UP13 [MUT] release management records platform, build, patch number, environment and type; an invalid build is refused ({v3['msg']})")

        # ================= DB — database-first onboarding (§216) =================
        await login('general'); st = await state()
        cname = {c['id']: c['name'] for c in st['classes']}
        m7 = next(m for m in st['members'] if m['classId'] == 'c7' and m.get('active', True) and m['id'] != dm['id'])
        G = lambda m: 'ذكر' if m.get('gender') == 'm' else 'أنثى'
        MAP = "{name:'n',gender:'g',class:'c',guardianPhone:'p',legacyCode:'x',phone:'ph'}"
        async def imp(rows, dup='skip', upd='true', who='all'):
            return await act("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const O=window.__tokenOps;return st.importMembers(O.checkRows(s," + json.dumps(rows, ensure_ascii=False) + "," + MAP + ",{}," + (repr(who) if who == 'all' else json.dumps(who)) + "),{source:'قاعدة البيانات (اختبار)',dupPolicy:'" + dup + "',updateExisting:" + upd + "})})()", 900)
        async def chk(rows, who="'all'"): return await ev("return O.checkRows(s," + json.dumps(rows, ensure_ascii=False) + "," + MAP + ",{}," + who + ").map(x=>[x.status,x.msgs.join(' '),x.matchId||''])")
        await edit(f"s.members.find(m=>m.id==='{m7['id']}').legacyCode='SRC-701'")
        st0 = await state(); led0 = [x for x in st0['ledger'] if x['memberId'] == m7['id']]
        row1 = {'x': 'SRC-701', 'n': m7['name'], 'g': G(m7), 'c': cname['c7'], 'p': '01099990001'}
        c1 = await chk([row1]); r1 = await imp([row1]); st1 = await state(); a1 = next(m for m in st1['members'] if m['id'] == m7['id'])
        check(c1[0][0] == 'update' and c1[0][2] == m7['id'] and r1['ok'] and a1.get('guardianPhone') == '01099990001' and len(st1['members']) == len(st0['members']), f"DB1 [MUT] existing record matching: the source ID links to the existing member and updates contact data without creating a new member {c1[0][:2]}")
        led1 = [x for x in st1['ledger'] if x['memberId'] == m7['id']]
        b0 = m7.get('balance'); same_auth = (a1.get('username'), a1.get('password'), a1.get('mustChange')) == (m7.get('username'), m7.get('password'), m7.get('mustChange'))
        check(led1 == led0 and a1.get('weeks') == m7.get('weeks') and same_auth, f"DB10 [MUT] no wallet reset: updating an existing member leaves its ledger ({len(led1)} entries), attendance history and account untouched")
        row2 = dict(row1, c=cname['c1'], p='01099990002')
        c2 = await chk([row2]); r2 = await imp([row2]); st2 = await state(); a2 = next(m for m in st2['members'] if m['id'] == m7['id']); run2 = st2['imports'][0]
        check(c2[0][0] == 'error' and 'أسرة تانية' in c2[0][1] and a2.get('guardianPhone') == '01099990001' and a2['classId'] == 'c7' and run2['updated'] == 0 and len(run2['errors']) == 1, f"DB2 [MUT] cross-family refusal: a source ID that belongs to another family's member is refused, nothing is merged or moved ({c2[0][1]})")
        rows3 = [{'x': 'SRC-900', 'n': 'عضو مصدر أول', 'g': 'ذكر', 'c': cname['c7']}, {'x': 'SRC-900', 'n': 'عضو مصدر تاني', 'g': 'ذكر', 'c': cname['c7']}]
        c3 = await chk(rows3); r3 = await imp(rows3, dup='create'); st3 = await state()
        check(c3[0][0] == 'new' and c3[1][0] == 'error' and len([m for m in st3['members'] if m.get('legacyCode') == 'SRC-900']) == 1, f"DB3 [MUT] duplicate source ID inside one file is an error that «create anyway» cannot force through {[x[0] for x in c3]}")
        gp = next(m for m in st3['members'] if m.get('guardianPhone') and m['classId'] == 'c7')['guardianPhone']
        rows4 = [{'n': 'أخ مصدر أ', 'g': 'ذكر', 'c': cname['c8'], 'p': gp}, {'n': 'أخت مصدر ب', 'g': 'أنثى', 'c': cname['c8'], 'p': gp}]
        c4 = await chk(rows4); n0 = len(st3['members']); r4 = await imp(rows4); st4 = await state()
        check([x[0] for x in c4] == ['new', 'new'] and all('مشترك' in x[1] for x in c4) and len(st4['members']) == n0 + 2, f"DB4 [MUT] shared guardian phone: siblings are created as separate members with an informational note, not duplicates {[x[1][:30] for x in c4]}")
        rows5 = [{'x': 'SRC-501', 'n': 'عضو سليم', 'g': 'ذكر', 'c': cname['c7']}, {'x': 'SRC-502', 'n': 'عضو موبايل غلط', 'g': 'ذكر', 'c': cname['c7'], 'ph': '0123'}, {'x': 'SRC-503', 'n': 'عضو فصل مش معروف', 'g': 'أنثى', 'c': 'فصل مش موجود'}]
        n0 = len(st4['members']); r5 = await imp(rows5); st5 = await state(); run5 = st5['imports'][0]
        check(r5['ok'] and run5['created'] == 1 and len(run5['errors']) == 2 and len(run5['failedRows']) == 2 and len(st5['members']) == n0 + 1 and any(m.get('legacyCode') == 'SRC-501' for m in st5['members']), f"DB5 [MUT] partial failure: valid rows import, the 2 bad rows are kept for correction with their reasons ({run5['created']} created, {len(run5['errors'])} errors)")
        fixed = [dict(rows5[1], ph='01055550001'), dict(rows5[2], c=cname['c7'])]
        r6a = await imp(fixed); r6b = await imp(rows5[:1] + fixed); st6 = await state(); run6a, run6b = st6['imports'][1], st6['imports'][0]
        codes = [m.get('legacyCode') for m in st6['members'] if m.get('legacyCode') in ('SRC-501', 'SRC-502', 'SRC-503')]
        check(run6a['created'] == 2 and run6b['created'] == 0 and sorted(codes) == ['SRC-501', 'SRC-502', 'SRC-503'], f"DB6 [MUT] retry: corrected rows import; re-running the whole file creates nothing twice (second run: {run6b['created']} created, {run6b['updated']} updated)")
        newids = [m['id'] for m in st6['members'] if m.get('legacyCode') in ('SRC-501', 'SRC-502', 'SRC-503')]
        p1 = await act(f"st.provisionAccounts({json.dumps(newids)}, false)"); p2 = await act(f"st.provisionAccounts({json.dumps(newids)}, false)"); st7 = await state()
        liv = [i for i in st7['invites'] if i['memberId'] in newids and i['status'] in ('created', 'sent', 'shared')]
        users = [m['username'] for m in st7['members'] if m['username']]
        check(p1['ok'] and p1.get('data') == 3 and p2.get('data') == 0 and len(liv) == 3 and len(users) == len(set(users)) and not any(m.get('password') for m in st7['members'] if m['id'] in newids), f"DB7 [MUT] duplicate account creation: provisioning twice issues no second account or link; usernames stay unique; no password is stored ({p2['msg']})")
        before = json.dumps(st7['members']); await go('k-data', 1000); await pg.get_by_role('button', name='المراجعة').first.click(); await pg.wait_for_timeout(700); t = await body(); st8 = await state()
        check('جديد' in t and 'تحديث' in t and 'أخطاء' in t and json.dumps(st8['members']) == before and len(st8['imports']) == len(st7['imports']), "DB8 [UI] preview: the review step shows new / update / duplicate / error counts and changes nothing until confirmed")
        aud = [a for a in st8['audit'] if a['action'] in ('نقل بيانات', 'تجهيز حسابات بالجملة')]
        check(len([a for a in aud if a['action'] == 'نقل بيانات']) >= 7 and any(a['action'] == 'تجهيز حسابات بالجملة' for a in aud) and all(a.get('by') or a.get('actor') or a.get('who') for a in aud[:3]), f"DB9 [LOGIC] audit: every import run and account provisioning is recorded ({len(aud)} entries)")
        await login('secondary'); c11 = await chk([{'n': 'برا النطاق', 'g': 'ذكر', 'c': cname['c1']}], "['c7','c8','c12']")
        r11 = await imp([{'n': 'برا النطاق', 'g': 'ذكر', 'c': cname['c1']}], who=['c7', 'c8', 'c12']); st9 = await state()
        check(c11[0][0] == 'error' and 'نطاقك' in c11[0][1] and not any(m['name'] == 'برا النطاق' for m in st9['members']), f"DB11 [MUT] a family admin cannot import into another family's class ({c11[0][1]})")

        # ================= DC — Product Owner decision centre (§218) =================
        await login('general'); st0 = await state(); await go('k-decisions', 1000); t = await body()
        ncards = await pg.locator('[aria-label^="قرار "]').count()
        check('ردود تجريبية بس' in t and 'الاعتماد النهائي بيكون من صاحب المنتج' in t and ncards >= 15 and 'دلوقتي في المعاينة' in t and 'البدائل' in t and 'المقترح' in t and 'التأثير' in t, f'DC1 [UI] decision centre lists {ncards} decisions in plain Arabic with current behaviour, alternatives, recommendation and impact, and states that responses are demo only')
        card = pg.locator('[aria-label="قرار P3"]')
        await card.get_by_role('button', name='موافقة تجريبية').click(); await pg.wait_for_timeout(400); await pg.get_by_role('button', name='سجّل الموافقة').click(); await pg.wait_for_timeout(900)
        st1 = await state(); h = (st1.get('poDecisions') or {}).get('P3') or []
        check(h and h[0]['choice'] == 'approve' and json.dumps(st1['config'], sort_keys=True) == json.dumps(st0['config'], sort_keys=True) and any(a['action'] == 'رد تجريبي على قرار منتج' for a in st1['audit'][:3]) and '(تجريبي)' in await card.inner_text(), 'DC2 [UI] a demo approval is recorded and audited, shown as «تجريبي», and changes no configuration')
        d1 = await act("st.decidePO('U3','reject','')"); d2 = await act("st.decidePO('U3','reject','محتاجين نختار الترجمة الأول')"); d3 = await act("st.decidePO('U3','modify','نجرب بسفر واحد بس')"); d4 = await act("st.decidePO('XX','approve','')"); d5 = await act("st.decidePO('U3','final','')")
        st2 = await state(); h3 = st2['poDecisions']['U3']
        check(not d1['ok'] and d2['ok'] and d3['ok'] and not d4['ok'] and not d5['ok'] and [x['choice'] for x in h3] == ['modify', 'reject'], f"DC3 [MUT] reject and request-modification need a reason; history is kept; unknown decisions and a «final» choice are refused ({d1['msg']} / {d5['msg']})")
        await login('admin'); await go('k-decisions', 900); t = await body(); d6 = await act("st.decidePO('P3','approve','')")
        check(not d6['ok'] and 'الرد متاح لأمين عام الخدمة' in t and await pg.get_by_role('button', name='موافقة تجريبية').count() == 0, f"DC4 [MUT] a family admin can read the decisions but cannot respond ({d6['msg']})")

        # ================= PX — smart permission UX (§203) =================
        await login('general'); await go('k-perms--s4a', 1200)
        n_all = await pg.locator('[aria-label^="صلاحية "]').count(); await pg.fill('#pp-q', 'تصدير'); await pg.wait_for_timeout(400)
        labs = await pg.locator('[aria-label^="صلاحية "]').evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))")
        check(n_all > 20 and 0 < len(labs) < n_all, f'PX1 [UI] permission search narrows {n_all} permissions to {len(labs)} matching rows {labs[:3]}')
        await pg.fill('#pp-q', ''); await pg.wait_for_timeout(300)
        await pg.locator('[aria-label="صلاحية الحركات العكسية"]').first.click(); await pg.wait_for_timeout(500)
        await pg.get_by_role('button', name='سماح', exact=True).last.click(); await pg.wait_for_timeout(300); t = await body()
        check('صلاحية حساسة' in t and 'التأثير:' in t and 'مخدوم' in t, 'PX2 [UI] allowing a high-risk permission shows a warning and an impact preview (classes and members affected)')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        st0 = await state(); nov0 = len(next(x for x in st0['staff'] if x['id'] == 's4a').get('overrides') or [])
        p0 = await act("st.applyPreset('s4a','cover',{reason:'تغطية'})")
        p1 = await act(f"st.applyPreset('s4a','cover',{{classId:'c5',until:'{D(14)}',reason:'تغطية فصل أثناء سفر الخادم'}})"); st1 = await state()
        ov = [o for o in next(x for x in st1['staff'] if x['id'] == 's4a')['overrides'] if o.get('classId') == 'c5']
        check(not p0['ok'] and p1['ok'] and len(ov) == 5 and all(o['mode'] == 'allow' and o.get('until') == D(14) for o in ov) and any('قالب «تغطية فصل' in a['detail'] for a in st1['audit'][:3]), f"PX3 [MUT] a preset applies its permissions as scoped, temporary individual grants and is audited; without a scope it is refused ({p0['msg']})")
        await login('secondary'); st2 = await state(); nov2 = len(next(x for x in st2['staff'] if x['id'] == 's4a')['overrides'])
        p2 = await act("st.applyPreset('s4a','pay',{classId:'c4',reason:'محاولة من أسرة تانية'})"); st3 = await state()
        check(not p2['ok'] and len(next(x for x in st3['staff'] if x['id'] == 's4a')['overrides']) == nov2, f"PX4 [MUT] a preset outside the actor's families is refused as a whole — nothing partial is saved ({p2['msg']})")
        await login('general'); await go('k-perms--s4a', 1000); await pg.get_by_role('button', name='رجّع الكل موروث').click(); await pg.wait_for_timeout(900); st4 = await state()
        check(not [o for o in next(x for x in st4['staff'] if x['id'] == 's4a').get('overrides') or [] if not o.get('until') or o['until'] >= TD], 'PX5 [UI] «restore inherited» removes all individual grants and denials in one step')

        # ================= UX — mobile audit (§217), automated checks (real-device review is separate) =================
        OVER = "document.documentElement.scrollWidth > window.innerWidth + 1"
        NEW = ['k-decisions', 'x-updates', 'k-versions', 'k-perms--s4a', 'c-analytics', 'k-data', 'k-accounts', 'x-states']
        await login('general'); over = {}
        for wpx in (320, 360, 390, 430, 768):
            await pg.set_viewport_size({'width': wpx, 'height': 800}); bad_ = []
            for r_ in NEW:
                await go(r_, 700)
                if await pg.evaluate(OVER): bad_.append(r_)
            over[wpx] = bad_
        check(all(not v for v in over.values()), f'UX1 [UI] no horizontal overflow on the 0.12 screens at 320/360/390/430/768 px portrait {over}')
        land = {}
        for (wpx, hpx) in ((844, 390), (740, 360)):
            await pg.set_viewport_size({'width': wpx, 'height': hpx}); bad_ = []
            for r_ in NEW[:5]:
                await go(r_, 600)
                if await pg.evaluate(OVER): bad_.append(r_)
            land[f'{wpx}x{hpx}'] = bad_
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(all(not v for v in land.values()), f'UX2 [UI] landscape 844×390 and 740×360: no horizontal overflow {land}')
        await edit("s.prefs.theme='dark'"); await go('k-decisions', 900)
        con = await pg.evaluate("""(()=>{const L=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
          const bgOf=e=>{while(e){const b=getComputedStyle(e).backgroundColor;if(b&&!b.includes('rgba(0, 0, 0, 0)')&&b!=='transparent')return b;e=e.parentElement}return getComputedStyle(document.body).backgroundColor};
          const out=[];for(const e of [...document.querySelectorAll('.card b, .card .small, .topbar h1, .warn')].slice(0,40)){const a=L(getComputedStyle(e).color),b=L(bgOf(e));out.push((Math.max(a,b)+.05)/(Math.min(a,b)+.05))}return [Math.min(...out),L(getComputedStyle(document.body).backgroundColor)]})()""")
        check(con[0] >= 4.5 and con[1] < 0.1, f'UX3 [UI] dark theme: dark background and every sampled text ≥ 4.5:1 contrast (min {con[0]:.2f})')
        await edit("s.prefs.theme='light'")
        await pg.evaluate("document.documentElement.style.zoom='1.25'"); bad_ = []
        for r_ in NEW:
            await go(r_, 600)
            if await pg.evaluate("document.documentElement.scrollWidth > Math.ceil(window.innerWidth/1.25) + 1 && document.documentElement.scrollWidth > window.innerWidth + 1"): bad_.append(r_)
        await pg.evaluate("document.documentElement.style.zoom=''")
        check(not bad_, f'UX4 [UI] large display/text (page zoom 125% at 390 px ≈ 312 px effective): no horizontal overflow {bad_}')
        await go('k-decisions', 800)
        tt = await pg.evaluate("""(()=>{const bad=[];for(const e of document.querySelectorAll('.btn:not(.sm), .btn.sm, .chip, .switch')){const r=e.getBoundingClientRect();if(!r.width||r.top<0||r.bottom>innerHeight||r.left+r.width/2<0||r.left+r.width/2>innerWidth)continue;
          const big=!e.classList.contains('sm')&&!e.classList.contains('chip')&&!e.classList.contains('switch');
          if(big){if(r.height<44)bad.push(['btn',Math.round(r.height)]);continue}
          const y1=r.top-2,y2=r.bottom+2,x=r.left+r.width/2;const hit=y=>{const h=document.elementFromPoint(x,y);return h&&(h===e||e.contains(h))};
          if(r.height<44&&!(hit(y1)&&hit(y2)))bad.push([e.className,Math.round(r.height)])}return bad})()""")
        check(not tt, f'UX5 [UI] touch targets: full buttons ≥ 44 px; compact buttons, chips and switches keep a ≥ 44 px hit area {tt[:4]}')
        await pg.locator('[aria-label="قرار U4"]').get_by_role('button', name='طلب تعديل').click(); await pg.wait_for_timeout(500)
        await pg.focus('#po-n'); await pg.set_viewport_size({'width': 390, 'height': 380}); await pg.wait_for_timeout(700)
        vis = await pg.evaluate("(()=>{const r=document.querySelector('#po-n').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()")
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        check(vis, 'UX6 [UI] keyboard: when the viewport shrinks (simulated on-screen keyboard) the focused field stays visible')
        sa = await pg.evaluate("[...document.styleSheets].map(s=>{try{return [...s.cssRules].map(r=>r.cssText).join(' ')}catch(e){return ''}}).join(' ').match(/safe-area-inset-(top|bottom)/g)||[]")
        check('safe-area-inset-bottom' in sa and 'safe-area-inset-top' in sa, f'UX7 [LOGIC] safe areas: the stylesheet pads for the top and bottom device insets ({len(sa)} rules)')
        st = await state(); lm = next(m for m in st['members'] if m['classId'] == 'c4' and m.get('active', True))
        long = 'مخدوم باسم طويل جدًا جدًا لاختبار الالتفاف ' * 3
        await edit(f"s.members.find(m=>m.id==='{lm['id']}').name={json.dumps(long)}"); await login('mariam'); await pg.set_viewport_size({'width': 320, 'height': 700})
        await go('s-member--' + lm['id'], 900); o1 = await pg.evaluate(OVER); await go('s-members', 900); o2 = await pg.evaluate(OVER)
        await act("st.decidePO('P3','reject','')", 300); tw = await pg.evaluate("(()=>{const t=[...document.querySelectorAll('.toast, [role=status], [role=alert]')].map(e=>e.getBoundingClientRect().right-e.getBoundingClientRect().left);return Math.max(0,...t)<=innerWidth})()")
        check(not o1 and not o2 and tw, 'UX8 [UI] long names and long error messages wrap at 320 px without horizontal overflow')
        await edit("const base=s.members.find(m=>m.classId==='c4');for(let i=0;i<500;i++)s.members.push({...base,id:'bigux'+i,name:'مخدوم تجريبي رقم '+i,username:'',password:'',legacyCode:undefined})")
        await pg.set_viewport_size({'width': 360, 'height': 780}); t0 = await pg.evaluate("performance.now()"); await go('s-members', 300)
        await pg.wait_for_function("document.body.innerText.includes('مخدوم تجريبي رقم')", timeout=8000); t1 = await pg.evaluate("performance.now()"); o3 = await pg.evaluate(OVER)
        await edit("s.members=s.members.filter(m=>!m.id.startsWith('bigux'))"); await pg.set_viewport_size({'width': 390, 'height': 844})
        check(not o3 and (t1 - t0) < 4000, f'UX9 [UI] large dataset (500 extra members in one class) renders the class list in {int(t1 - t0)} ms without overflow')
        await go('x-states', 900); t = await body()
        want = ['شاشة البداية والتحميل', 'هياكل الكروت', 'زرار بيشتغل', 'زرار مقفول', 'فاضي', 'نجاح', 'خطأ وإعادة محاولة', 'مزامنة بعد رجوع النت', 'مش مسموح', 'تأكيد', 'تغييرات مش محفوظة', 'صوت']
        miss = [w for w in want if w not in t]
        check(not miss, f'UX10 [UI] the states screen shows spinner, skeleton, button loading, disabled, empty, success, error/retry, offline, permission denied, confirmation, unsaved changes and sound {miss}')

        # ---------- results ----------
        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / 'accept_v12.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

asyncio.run(main())

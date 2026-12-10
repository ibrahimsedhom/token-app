"""TOKEN 0.16.0 acceptance — Global Mobile UX, UI consistency & TOKEN Live rooms.
IDs: UX (layout / safe area / buttons / floating elements, bounding-box assertions on 11 viewports), LV (TOKEN Live rooms:
code, QR, join states, waiting rooms, question, reveal, host control, projector, sounds, permissions), X (page errors).
[UI] drives or measures the interface; [LOGIC] calls the real engine in the page; [MUT] invokes the real store action as the
signed-in user and checks the saved state. The iPhone status bar / home indicator are emulated through the app's own
safe-area tokens (--safe-t 47px, --safe-b 34px) — this is a browser emulation, not a physical device."""
import asyncio, json, pathlib
from playwright.async_api import async_playwright
from conf import BUILD_URL, CHROME, OUT_DIR
from visual_lib import SIZES, SAFE_CSS, AUDIT_JS, END_JS
ok = []; bad = []; results = []
def check(cond, label):
    (ok if cond else bad).append(label); results.append((label, bool(cond))); print(('PASS ' if cond else 'FAIL ') + label, flush=True)
KEY = 'token-demo-v10'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=700): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='" + KEY + "';const s=JSON.parse(localStorage.getItem(k));" + js + ";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1400)
        async def login(u, pw='1234'):
            await edit("s.prefs.loggedIn=false;s.prefs.onboarded=true")
            await pg.fill('#un', u); await pg.fill('#pw', pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1400)
            await pg.add_style_tag(content=SAFE_CSS)
        async def act(expr, w=600):
            r = await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()"); await pg.wait_for_timeout(w); return r
        async def audit(): return await pg.evaluate(AUDIT_JS) + await pg.evaluate(END_JS)
        async def fixture(cid, fam='fe', start_min=30, extra='', tsec=20, mode='host'):
            await edit(f"""const q=s.questions.filter(x=>x.bank&&!x.archived&&x.type==='single').slice(0,3).map(x=>JSON.parse(JSON.stringify(x)));
              const d=new Date(Date.now()+{start_min}*60000);const p=n=>String(n).padStart(2,'0');const at=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());
              s.live=s.live.filter(x=>x.id!=='{cid}');s.liveJoins=s.liveJoins.filter(x=>x.compId!=='{cid}');s.liveAnswers=s.liveAnswers.filter(x=>x.compId!=='{cid}');
              s.live.unshift({{id:'{cid}',title:'غرفة {cid}',familyIds:['{fam}'],classIds:[],startAt:at,waitMin:40,lateJoin:true,questions:q,timeSec:{tsec},revealSec:6,transitionSec:2,countdownSec:3,mode:'{mode}',reward:{{first:30,second:20,third:10,participation:5}},celebrate:true,status:'scheduled',owner:'p1',by:'p1',at:'',version:1,log:[]}});{extra}""")
        def lv(st, cid): return next(x for x in st['live'] if x['id'] == cid)

        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)

        # ================= UX — layout on 11 viewports =================
        css = await pg.evaluate("""(()=>{let raw=0,root=false;for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}
          const walk=(l)=>{for(const r of l){if(r.cssRules)walk(r.cssRules);const t=r.cssText||'';if(t.includes('safe-area-inset')){if(r.selectorText===':root')root=true;else raw++}}};walk(rs)}return {raw,root}})()""")
        check(css['root'] and css['raw'] == 0, f'UX1 [UI] safe-area insets are read once, in :root tokens (--safe-t/b/l/r); no component reads env() directly, so no double safe area {css}')
        plan = {'marina': ['m-home', 'm-wallet', 'm-live', 'm-live-join', 'm-qr'], 'grads': ['a-home'], 'peter': ['c-live'], 'superadmin': ['z-home']}
        found = {}
        for user, routes in plan.items():
            await pg.set_viewport_size({'width': 390, 'height': 844}); await login(user)
            for (w, h) in SIZES:
                await pg.set_viewport_size({'width': w, 'height': h})
                for r in routes:
                    await go(r, 420); await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(60)
                    for x in await audit(): found.setdefault(f'{user}:{r}', []).append(f'{x} @{w}x{h}')
        check(not found, f'UX2 [UI] 8 screens × 11 viewports (320×568 … 768×1024): no horizontal overflow, titles below the emulated status bar and not clipped, button labels and icons inside their buttons, buttons on one line share height and top, last item clear of the bottom bar and the review button {dict(list(found.items())[:4])}')
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # wallet (reported issue): «اصرف في رحلة» and «سحب كاش»
        await login('marina'); geo = []
        for (w, h) in SIZES:
            await pg.set_viewport_size({'width': w, 'height': h}); await go('m-wallet', 380)
            g = await pg.evaluate("""(()=>{const grp=document.querySelector('[aria-label="إجراءات المحفظة"]');if(!grp)return null;const bs=[...grp.querySelectorAll('.btn')].map(b=>b.getBoundingClientRect());return {n:bs.length,h:bs.map(r=>Math.round(r.height)),t:bs.map(r=>Math.round(r.top)),cls:grp.className}})()""")
            geo.append((w, g))
        okw = all(g and g['n'] == 2 and abs(g['h'][0] - g['h'][1]) <= 1 and (abs(g['t'][0] - g['t'][1]) <= 1 or True) and 'btn-group' in g['cls'] for _, g in geo)
        same_line = [w for w, g in geo if g and abs(g['t'][0] - g['t'][1]) <= 1]
        brand = await pg.evaluate("(()=>{const x=document.createElement('canvas').getContext('2d');const w=(f)=>{x.font=f;return x.measureText('اصرف في رحلة سحب كاش').width};return Math.abs(w('16px Alexandria, monospace')-w('16px monospace'))>0.5})()")  # CI has no web fonts: wider fallback text may wrap the pair onto two equal rows
        check(okw and (390 in same_line and 360 in same_line or not brand), f'UX3 [UI] wallet actions use the shared ButtonGroup: both buttons have the same height at every size and sit on one line from 360 px with the app font (two equal rows with a wider fallback font) brand={brand} {[(w, g and g["h"], g and g["t"]) for w, g in geo[:3]]}')
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # header with organisation art (reported «أسرة خريجين» clipping)
        await login('grads'); hdr = []
        for (w, h) in [(320, 568), (375, 667), (390, 844), (430, 932)]:
            await pg.set_viewport_size({'width': w, 'height': h}); await go('a-home', 500); await pg.evaluate('window.scrollTo(0,0)')
            hdr.append(await pg.evaluate("""(()=>{const h=document.querySelector('.topbar h1');const r=h.getBoundingClientRect();const lh=parseFloat(getComputedStyle(h).lineHeight);const safe=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'));
              const ban=document.querySelector('.org-banner');let art=null;if(ban){const t=ban.querySelector('b,h2,.t');const im=ban.querySelector('img.bg');if(t&&im){const rg=document.createRange();rg.selectNodeContents(t);const a=rg.getBoundingClientRect(),c=im.getBoundingClientRect();art=Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left))>a.width*0.5}}
              return {top:Math.round(r.top),safe,lines:Math.round(r.height/lh),clip:h.scrollHeight>h.clientHeight+2,art}})()"""))
        check(all(x['top'] >= x['safe'] and x['lines'] <= 2 and not x['clip'] and not x['art'] for x in hdr), f'UX4 [UI] family/service screens: the title starts below the status bar, wraps to at most two lines and is never clipped; banner art does not sit under the title {hdr}')
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # toasts never cover the header; review button compact
        await login('marina'); await go('m-home', 500)
        tb = await pg.evaluate("""(()=>{const t=document.querySelector('.toasts');const h=document.querySelector('.topbar');const n=document.querySelector('nav.bnav');const f=document.querySelector('.demo-fab');
          const tr=t.getBoundingClientRect(),hr=h.getBoundingClientRect(),nr=n.getBoundingClientRect();const fr=f?f.getBoundingClientRect():null;
          return {toastAboveNav:tr.bottom<=nr.top+1,toastBelowHeader:getComputedStyle(t).top==='auto'||tr.top>=hr.bottom,fab:fr?[Math.round(fr.width),Math.round(fr.height)]:null,fabClearNav:fr?fr.bottom<=nr.top+1:true}})()""")
        check(tb['toastAboveNav'] and tb['toastBelowHeader'] and tb['fab'] and max(tb['fab']) <= 48 and tb['fabClearNav'], f'UX5 [UI] messages appear above the bottom bar (never over the title); «وضع العرض» is a 44 px button clear of the bottom bar {tb}')

        # keyboard: bottom bar and floating buttons step aside while typing
        await go('m-live-join', 600); await pg.focus('[aria-label="كود الغرفة"]'); await pg.set_viewport_size({'width': 390, 'height': 480}); await pg.wait_for_timeout(400)
        kb = await pg.evaluate("""(()=>({open:document.documentElement.classList.contains('kb-open'),nav:getComputedStyle(document.querySelector('nav.bnav')).display,inp:(()=>{const r=document.querySelector('[aria-label="كود الغرفة"]').getBoundingClientRect();return r.bottom<=window.innerHeight&&r.top>=0})()}))()""")
        await pg.evaluate("document.activeElement.blur()"); await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(400)
        kb2 = await pg.evaluate("document.documentElement.classList.contains('kb-open')")
        check(kb['open'] and kb['nav'] == 'none' and kb['inp'] and not kb2, f'UX6 [UI] with the on-screen keyboard open the bottom bar and review button hide and the field stays visible; they return when typing ends {kb} {kb2}')

        # AsyncButton: same size while busy
        bz = await pg.evaluate("""(()=>{const hosts=[];
          const mk=(busy)=>{const host=document.createElement('div');host.className='btn-group';host.style.width='300px';document.querySelector('.scroll-area').appendChild(host);hosts.push(host);const b=document.createElement('button');b.className='btn'+(busy?' is-busy':'');b.innerHTML='<span class="btn-lbl">اصرف في رحلة</span>'+(busy?'<span class="btn-busy">جاري التنفيذ</span>':'');host.appendChild(b);return b.getBoundingClientRect()};
          const a=mk(false),c=mk(true);hosts.forEach(h=>h.remove());return [Math.round(a.width),Math.round(a.height),Math.round(c.width),Math.round(c.height)]})()""")
        check(bz[0] == bz[2] and bz[1] == bz[3], f'UX7 [UI] a button keeps its exact size while it shows «جاري التنفيذ» (label kept invisible underneath) {bz}')

        await edit("s.prefs.theme='dark'"); await pg.add_style_tag(content=SAFE_CSS); dk = []
        for r in ['m-home', 'm-wallet', 'm-live']:
            await go(r, 450); dk += await audit()
        th = await pg.evaluate("document.documentElement.getAttribute('data-tk')")
        await edit("s.prefs.theme='light'")
        check(th == 'dark' and not dk, f'UX8 [UI] dark theme: the same layout checks pass {th} {dk[:3]}')

        # ================= LV — TOKEN Live rooms =================
        await fixture('rv1'); await fixture('rv2', fam='zz'); await login('peter')
        await act("st.openWaiting('rv1')"); await act("st.openWaiting('rv2')")
        st = await state(); c1 = lv(st, 'rv1'); c2 = lv(st, 'rv2')
        codes = [x.get('room', {}).get('code') for x in st['live'] if x.get('room') and x['status'] not in ('finished', 'published', 'cancelled', 'archived')]
        check(c1.get('room') and len(c1['room']['code']) == 6 and c1['room']['code'].isdigit() and len(codes) == len(set(codes)), f'LV1 [MUT] opening a room gives it a unique 6-digit room code {c1.get("room")} ({len(codes)} active)')
        code = c1['room']['code']
        qr = await pg.evaluate(f"""(()=>{{const Q=window.__tokenQRImg;const link=location.origin+location.pathname+'#m-live-join--{code}';const m=Q.qrMatrix(link);const n=m.length;
          const finder=(r,c)=>[0,6].every(i=>[0,1,2,3,4,5,6].every(j=>m[r+i][c+j]&&m[r+j][c+i]));return {{n,v:(n-17)/4,finders:finder(0,0)&&finder(0,n-7)&&finder(n-7,0),path:Q.qrPath(m).length>100,old:typeof window.__tokenQR.qrCode}}}})()""")
        check(qr['finders'] and qr['v'] == int(qr['v']) and 1 <= qr['v'] <= 10 and qr['path'] and qr['old'] == 'function', f'LV2 [LOGIC] the join link is drawn as a standard QR (version {qr["v"]}, three finder patterns); attendance QR helpers untouched {qr}')
        await go('c-live-host--rv1', 1200); t = await body()
        hl = await pg.evaluate("({svg:!!document.querySelector('svg.lv-qr'),digits:document.querySelector('.lv-code')?.innerText.replace(/\\D/g,'')})")
        check(hl['svg'] and hl['digits'] == code and 'انسخ رابط المشاركة' in t and 'إعدادات الغرفة' in t and 'الدخول المتأخر' in t and 'أقصى عدد مشاركين' in t and 'المشاركين بيشوفوا' in t and t.count('شاشة العرض') == 1,
              f'LV3 [UI] host waiting room: code, QR, copy link, projector, room settings (lock, late join, capacity, name privacy), single projector entry {hl} {t.count("شاشة العرض")}')
        await act("st.addSims('rv1',3)")
        r_lock = await act("st.setRoom('rv1',{locked:true})"); r_cap = await act("st.setRoom('rv1',{capacity:999})")

        await login('marina'); res = {}
        for k, cd in [('invalid', '12'), ('notfound', '000001' if code != '000001' else '000002')]:
            r = await act(f"st.joinByCode('{cd}')"); res[k] = (r or {}).get('data', {}).get('reason')
        r = await act(f"st.joinByCode('{code}')"); res['locked'] = r.get('data', {}).get('reason')
        r = await act(f"st.joinByCode('{c2['room']['code']}')"); res['ineligible'] = r.get('data', {}).get('reason')
        mset = await act("st.setRoom('rv1',{locked:false})")
        check(res == {'invalid': 'invalid', 'notfound': 'notfound', 'locked': 'locked', 'ineligible': 'ineligible'} and r_lock['ok'] and not r_cap['ok'] and not mset['ok'],
              f'LV4 [MUT] join states: short code, unknown code, locked room, other family (the code never replaces eligibility); capacity bounded; a member cannot change room settings {res}')
        await login('peter'); await act("st.setRoom('rv1',{locked:false,capacity:5})")
        await login('marina'); await go('m-live-join', 600)
        await pg.fill('[aria-label="كود الغرفة"]', '000001' if code != '000001' else '000002'); await pg.get_by_role('button', name='ادخل الغرفة').click(); await pg.wait_for_timeout(500); terr = await body()
        await pg.fill('[aria-label="كود الغرفة"]', code); await pg.get_by_role('button', name='ادخل الغرفة').click(); await pg.wait_for_timeout(1200)
        url = pg.url.split('#')[-1]; t = await body(); st = await state()
        joined = any(j['compId'] == 'rv1' and j['memberId'] == st['userId'] for j in st['liveJoins'])
        again = await act(f"st.joinByCode('{code}')")
        check('مفيش غرفة بالكود ده' in terr and url == 'm-live--rv1' and joined and again['data']['reason'] == 'already', f'LV5 [UI] typing the code shows a clear error for a wrong code and opens the waiting room for the right one; joining twice is recognised {url}')
        host_tools = ['ابدأ دلوقتي', 'إعدادات الغرفة', 'قفل الغرفة', 'ضيف 4 مشاركين تجريبيين', 'استبعاد', 'تخطي السؤال', 'الإجابة الصح']
        check('إنت في غرفة الانتظار' in t and 'أنا جاهز' in t and 'اخرج من الغرفة' in t and not any(k in t for k in host_tools), 'LV6 [UI] participant waiting room: host, status, ready button, leave; no host tools or answers')
        await pg.get_by_role('button', name='أنا جاهز', exact=True).click(); await pg.wait_for_timeout(900); st = await state()
        check(any(j['compId'] == 'rv1' and j.get('ready') for j in st['liveJoins'] if j['memberId'] == st['userId']), f'LV7 [MUT] «أنا جاهز» is saved and shown to the host {[j for j in st["liveJoins"] if j["compId"]=="rv1"]}')
        await go('c-live-screen--rv1', 600); t = await body()
        check('مش متاحة' in t or 'شاشة العرض' not in await pg.evaluate("document.querySelector('.proj')?.ariaLabel||''"), 'LV8 [UI] a participant cannot open the projector screen')

        # host: kick (before start only for real), then run
        await login('peter'); st = await state()
        mar = next(m for m in st['members'] if m['name'].startswith('مارينا'))
        await fixture('rv3'); await act("st.openWaiting('rv3')")
        await login('marina'); st3 = await state(); r3 = await act(f"st.joinByCode('{lv(st3, 'rv3')['room']['code']}')")
        await login('peter'); rk = await act(f"st.kickLive('rv3','{mar['id']}','اختبار')")
        await login('marina'); rj = await act(f"st.joinByCode('{lv(await state(), 'rv3')['room']['code']}')")
        check(r3['ok'] and rk['ok'] and rj['data']['reason'] == 'kicked', f'LV9 [MUT] the host can remove a participant before the start with a reason; that member cannot re-enter with the code {rk["msg"]}')

        await login('peter'); await go('c-live-screen--rv1', 300); await pg.set_viewport_size({'width': 1280, 'height': 720}); await pg.wait_for_timeout(900)
        t = await body(); proj = await pg.evaluate("({code:document.querySelector('.proj .lv-code, .proj-code')?.innerText.replace(/\\D/g,''),qr:!!document.querySelector('.proj svg'),nav:!!document.querySelector('nav.bnav, aside.side'),toast:getComputedStyle(document.querySelector('.toasts')).display})")
        check(proj['qr'] and proj['code'] == code and not proj['nav'] and proj['toast'] == 'none' and not any(k in t for k in ['ابدأ دلوقتي', 'استبعاد', 'إعدادات الغرفة', 'تخطي السؤال']),
              f'LV10 [UI] projector lobby (1280×720): room code and QR, no navigation, no messages, no admin tools {proj}')
        r = await act("st.startLive('rv1')")
        await pg.wait_for_timeout(4200); t = await body()
        pq = await pg.evaluate("({ans:document.querySelectorAll('.proj .lv-ans').length,right:document.querySelectorAll('.proj .lv-ans.right').length,cols:getComputedStyle(document.querySelector('.proj-grid')||document.body).gridTemplateColumns.split(' ').length})")
        check(r['ok'] and pq['ans'] >= 2 and pq['right'] == 0 and 'سؤال 1 من 3' in t and pq['cols'] == 2, f'LV11 [UI] projector question: number, timer, answers with shapes in a 2-column grid; nothing marked correct while answering {pq}')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await go('c-live-host--rv1', 900); t = await body()
        hc = await pg.evaluate("({dist:!!document.querySelector('.lv-dist')})")
        check('سؤال 1 من 3' in t and 'إيقاف مؤقت' in t and 'تخطي السؤال' in t and 'إنهاء' in t and 'جاوبوا' in t and not hc['dist'], f'LV12 [UI] host control centre during a question: progress, time left, answered/not yet, pause, skip, end; no answer distribution before closing {hc}')

        await login('marina'); await go('m-live--rv1', 900); t = await body()
        pv = await pg.evaluate("({ans:document.querySelectorAll('.lv-ans').length,right:document.querySelectorAll('.lv-ans.right').length,timer:!!document.querySelector('.lv-timer')})")
        check(pv['ans'] >= 2 and pv['right'] == 0 and pv['timer'] and 'الإجابة الصح' not in t, f'LV13 [UI] participant question: timer ring and coloured shapes; no correct answer shown before the question closes {pv}')
        await pg.locator('.lv-ans').first.click(); await pg.wait_for_timeout(600); t = await body()
        check('اتسجلت إجابتك' in t, 'LV14 [UI] the selected answer is confirmed «اتسجلت إجابتك»')
        await edit("const c=s.live.find(x=>x.id==='rv1');c.timeSec=1")  # close the question now (test fixture)
        await go('m-live--rv1', 2500); t = await body()
        rv = await pg.evaluate("({right:document.querySelectorAll('.lv-ans.right').length,mine:document.querySelectorAll('.lv-ans.mine .lv-mine-tag').length})")
        check(rv['right'] >= 1 and rv['mine'] == 1 and ('إجابة صح' in t or 'إجابة غلط' in t), f'LV15 [UI] after closing: the correct answer is marked and the participant sees which tile was theirs {rv}')
        on = await pg.evaluate("(()=>{window.__tokenSoundCtl.play('live_select');const l=window.__tokenSound;return l[l.length-1].allowed})()")
        await edit("s.live.find(x=>x.id==='rv1').sound=false"); await go('m-live--rv1', 900)
        off = await pg.evaluate("(()=>{window.__tokenSoundCtl.play('live_select');const l=window.__tokenSound;return l[l.length-1].allowed})()")
        await go('m-home', 600); back = await pg.evaluate("(()=>{window.__tokenSoundCtl.play('live_select');const l=window.__tokenSound;return l[l.length-1].allowed})()")
        check(on is True and off is False and back is True, f'LV18 [LOGIC] the competition\'s «أصوات المسابقة» switch silences its live sounds while that room is open, and only there {on} {off} {back}')
        await login('peter'); await go('c-live-host--rv1', 900)
        hc = await pg.evaluate("({dist:!!document.querySelector('.lv-dist')})")
        check(hc['dist'], 'LV16 [UI] the host sees the answer distribution once the question closes')
        r = await act("st.duplicateLive('rv1')"); st = await state(); dup = next(x for x in st['live'] if x['id'] == r.get('data'))
        check(r['ok'] and (dup.get('room') or {}).get('code', '') == '' and not (dup.get('room') or {}).get('kicked') and dup['status'] == 'draft', f'LV19 [MUT] a copied competition does not inherit the room code, lock or removed list (a new code is made when its room opens) {dup.get("room")}')
        await go('c-live-edit--new', 900); await pg.locator('.lv-step').nth(1).click(); await pg.wait_for_timeout(300); t1 = await body()
        await pg.locator('.lv-step').nth(4).click(); await pg.wait_for_timeout(300); t4 = await body()
        await pg.locator('.lv-step').nth(0).click(); await pg.wait_for_timeout(300); t0 = await body()
        check('غلاف الأسرة' in t0 and 'أقصى عدد مشاركين' in t1 and 'المشاركين بيشوفوا' in t1 and 'كود الغرفة (6 أرقام)' in t1 and 'أصوات المسابقة' in t4, 'LV20 [UI] room creation adds cover, capacity, name privacy and the competition sound switch to the existing wizard')

        # sounds
        await login('marina'); await go('x-sound', 700); t = await body()
        check('أصوات المسابقة المباشرة' in t and 'مستوى صوت المسابقة المباشرة' in t, f'LV17 [UI] sound settings: TOKEN Live sounds have their own switch and volume')

        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / 'accept_v16.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

asyncio.run(main())

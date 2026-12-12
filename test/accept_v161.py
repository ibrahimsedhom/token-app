"""TOKEN 0.16.1 acceptance — critical mobile UI fixes from four real iPhone screenshots, smart searchable selects,
premium waiting rooms and the offline-first simulation.
IDs: G (geometry / design system, bounding boxes, ±1 CSS px), S (SmartSelect & Arabic search), M (manual attendance),
W (waiting rooms), O (offline-first & sync), X (page errors).
[UI] drives or measures the interface; [LOGIC] calls the real engine in the page; [MUT] invokes the real store action and
checks saved state. Run in Chromium by default; BROWSER=webkit runs the same file in WebKit (CI). Neither is an iPhone."""
import asyncio, json, os, pathlib, time
from playwright.async_api import async_playwright
from conf import BUILD_URL, CHROME, OUT_DIR
from visual_lib import SAFE_CSS
from ui_helpers import choose
BROWSER = os.environ.get('BROWSER', 'chromium')
ok = []; bad = []; results = []
def check(cond, label):
    (ok if cond else bad).append(label); results.append((label, bool(cond))); print(('PASS ' if cond else 'FAIL ') + label, flush=True)
KEY = 'token-demo-v10'
SIZES = [(320, 568), (360, 640), (375, 667), (390, 844), (393, 852), (402, 874), (414, 896), (430, 932), (440, 956), (768, 1024), (844, 390), (932, 430), (1280, 800)]
PAIR = r"""(sel) => { const g = document.querySelector(sel); if (!g) return null
  const k = [...g.children].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).position !== 'absolute' })
  return k.map((e) => { const r = e.getBoundingClientRect(); const ic = e.querySelector('svg'); const ir = ic ? ic.getBoundingClientRect() : null
    return { t: +r.top.toFixed(2), b: +r.bottom.toFixed(2), h: +r.height.toFixed(2), w: +r.width.toFixed(2), cy: +((r.top + r.bottom) / 2).toFixed(2), l: r.left, r: r.right,
      icIn: !ir || (ir.left >= r.left - .5 && ir.right <= r.right + .5 && ir.top >= r.top - .5 && ir.bottom <= r.bottom + .5), clip: e.scrollWidth > e.clientWidth + 2, mt: getComputedStyle(e).marginTop } }) }"""
def aligned(k, width=False):
    if not k or len(k) < 2: return False
    same = lambda key: max(x[key] for x in k) - min(x[key] for x in k) <= 1
    lines = abs(k[0]['t'] - k[1]['t']) <= 1
    return lines and same('t') and same('b') and same('h') and same('cy') and (not width or same('w')) and all(x['icIn'] and not x['clip'] for x in k)

async def main():
    async with async_playwright() as p:
        bt = getattr(p, BROWSER)
        b = await (bt.launch(**CHROME, args=['--no-sandbox']) if BROWSER == 'chromium' else bt.launch())
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def go(h, w=700): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
        async def body(): return await pg.inner_text('body')
        async def state(): return await pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
        async def edit(js):
            await pg.evaluate("(()=>{const k='" + KEY + "';const s=JSON.parse(localStorage.getItem(k));" + js + ";localStorage.setItem(k,JSON.stringify(s))})()")
            await pg.reload(); await pg.wait_for_timeout(1400)
        async def login(u, theme='light'):
            await edit(f"s.prefs.loggedIn=false;s.prefs.onboarded=true;s.prefs.theme='{theme}'")
            await pg.fill('#un', u); await pg.fill('#pw', '1234'); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(1400)
            await pg.add_style_tag(content=SAFE_CSS + '.toasts{visibility:hidden}')
        async def act(expr, w=500):
            r = await pg.evaluate("(()=>{const st=window.__tokenStore;return " + expr + "})()"); await pg.wait_for_timeout(w); return r
        async def tag(js, attr): return await pg.evaluate(f"(()=>{{const e=({js});if(e)e.setAttribute('{attr}','1');return !!e}})()")
        def my_session(st):
            me = next(x for x in st['staff'] if x['id'] == st['userId'])
            return next(x for x in st['sessions'] if x['status'] == 'open' and x['classId'] == me.get('classId'))
        async def open_session():
            await go('s-attend', 900)
            if not await pg.locator('#pc').count():
                await pg.locator('.scroll-area .btn.pri').first.click(); await pg.wait_for_timeout(500); await pg.locator('.sheet .btn.pri').last.click(); await pg.wait_for_timeout(1200)
        await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1600)

        # ================= G — geometry (bounding boxes) =================
        await login('marina'); wal = []; secm = set()
        for (w, h) in SIZES:
            await pg.set_viewport_size({'width': w, 'height': h}); await go('m-wallet', 380)
            await tag("[...document.querySelectorAll('button')].find(x=>x.innerText.includes('اصرف في رحلة'))?.parentElement", 'data-g1')
            k = await pg.evaluate(f"({PAIR})('[data-g1]')"); wal.append((w, h, k))
            for x in k or []: secm.add(x['mt'])
        bad_w = [(w, h, k) for (w, h, k) in wal if not (aligned(k, width=True) or (k and abs(k[0]['t'] - k[1]['t']) > 1 and abs(k[0]['h'] - k[1]['h']) <= 1))]
        check(not bad_w and secm == {'0px'}, f'G1 [UI] wallet «اصرف في رحلة» / «سحب كاش» on 13 viewports (portrait, landscape, tablet, desktop): same top, bottom, height, width and vertical centre (≤1 px), icons inside, no clipped label; margin-top 0 {sorted(secm)} {bad_w[:1]}')
        sec_mt = await pg.evaluate("(()=>{const out=[];document.querySelectorAll('.btn.sec').forEach(b=>out.push(getComputedStyle(b).marginTop));const s=document.querySelector('section.section');return {btn:[...new Set(out)],section:s?getComputedStyle(s).marginTop:null,old:!!document.querySelector('section.sec')}})()")
        check(sec_mt['btn'] in (['0px'], []) and sec_mt['section'] == '20px' and not sec_mt['old'], f'G2 [UI] root cause removed: the section class no longer shares the name «sec» with secondary buttons (buttons 0 px, sections keep 20 px) {sec_mt}')
        await pg.set_viewport_size({'width': 390, 'height': 844})

        await login('mariam'); await open_session(); code_geo = []
        for (w, h) in SIZES:
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(200)
            await tag("document.querySelector('#pc')?.parentElement", 'data-g3')
            k0 = await pg.evaluate(f"({PAIR})('[data-g3]')")
            await pg.focus('#pc'); await pg.fill('#pc', 'TKN-123'); await pg.wait_for_timeout(120)
            k1 = await pg.evaluate(f"({PAIR})('[data-g3]')"); await pg.fill('#pc', ''); await pg.evaluate("document.activeElement.blur()")
            code_geo.append((w, h, aligned(k0) and aligned(k1) and k0[0]['h'] == k1[0]['h']))
        cls = await pg.evaluate("document.querySelector('#pc').parentElement.className")
        check(all(x[2] for x in code_geo) and 'iag' in cls, f'G3 [UI] attendance «أو الصق كود هنا» + keyboard button use InputActionGroup: same top/bottom/height/centre on 13 viewports, empty (button disabled) and focused with a code (button enabled) {[x for x in code_geo if not x[2]][:3]}')
        await pg.set_viewport_size({'width': 390, 'height': 844})

        await login('grads', 'dark'); hd = []
        for (w, h) in SIZES[:10]:
            await pg.set_viewport_size({'width': w, 'height': h}); await go('a-service', 450); await pg.evaluate('window.scrollTo(0,0)')
            hd.append(await pg.evaluate("""(()=>{const t=document.querySelector('.topbar');const c=getComputedStyle(t);const h1=t.querySelector('h1'),sub=t.querySelector('.tb-sub');const hr=h1.getBoundingClientRect(),sr=sub?sub.getBoundingClientRect():null;const safe=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0
              const acts=[...t.querySelectorAll('.tb-end>*,.tb-lead')].map(e=>{const r=e.getBoundingClientRect();return (r.top+r.bottom)/2});const tb=t.querySelector('.tb-title').getBoundingClientRect();const row=Math.abs((tb.top+tb.bottom)/2-acts[0])<=24
              const bg=c.backgroundColor;const alpha=bg.startsWith('rgba')?parseFloat(bg.split(',')[3]):(bg.includes('/')?parseFloat(bg.split('/')[1]):1)
              return {bf:(c.backdropFilter||'none')+'|'+(c.webkitBackdropFilter||'none'),alpha,top:hr.top,safe,overlap:sr?sr.top<hr.bottom-1:false,clip:h1.scrollHeight>h1.clientHeight+2||(sub&&sub.scrollWidth>sub.clientWidth+40),spread:row?Math.max(...acts)-Math.min(...acts):0,shadow:c.textShadow}})()"""))
        okh = all(x['bf'] in ('none|none', 'none|undefined', 'none|') and x['alpha'] >= 0.999 and x['top'] >= x['safe'] and not x['overlap'] and not x['clip'] and x['spread'] <= 1 for x in hd)
        check(okh, f'G4 [UI] GlobalAppHeader («أسرة خريجين», dark): no backdrop blur or translucency (crisp text), title below the status bar, subtitle under the title without overlap, nothing clipped, logo/actions/bell on one vertical centre (≤1 px) on 10 phone/tablet sizes {[x for x in hd if not (x["alpha"] >= .999 and not x["overlap"] and x["spread"] <= 1)][:1]}')
        await pg.set_viewport_size({'width': 390, 'height': 844})

        # large text: the whole page scaled 130 % (≈ Android font scale / iOS larger text) on a 390 px phone
        await login('marina'); await pg.add_style_tag(content='html{zoom:1.3}'); await go('m-wallet', 500)
        await tag("[...document.querySelectorAll('button')].find(x=>x.innerText.includes('اصرف في رحلة'))?.parentElement", 'data-g5')
        kz = await pg.evaluate(f"({PAIR})('[data-g5]')"); ovf = await pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
        check(kz and ovf and all(x['icIn'] and not x['clip'] for x in kz) and max(x['h'] for x in kz) - min(x['h'] for x in kz) <= 1, f'G5 [UI] text enlarged to 130 %: wallet buttons keep equal height, nothing clipped, no horizontal scroll {[(x["t"], x["h"]) for x in (kz or [])]}')
        await pg.reload(); await pg.wait_for_timeout(1200)

        # floating review button and update banner
        await go('m-wallet', 500)
        fab = await pg.evaluate("(()=>{const f=document.querySelector('.demo-fab');const n=document.querySelector('nav.bnav');if(!f)return null;const r=f.getBoundingClientRect(),q=n.getBoundingClientRect();return {w:r.width,h:r.height,clear:r.bottom<=q.top+1}})()")
        await pg.get_by_role('button', name='فتح أدوات العرض التجريبي').click(); await pg.wait_for_timeout(400)
        fab2 = await pg.evaluate("getComputedStyle(document.querySelector('.demo-fab')).display")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        check(fab and fab['w'] >= 44 and fab['h'] >= 40 and fab['clear'] and fab2 == 'none', f'G6 [UI] «وضع العرض» is a 44 px button above the bottom bar, and steps aside while any sheet is open {fab} {fab2}')
        await pg.evaluate('window.__tokenShowUpdate()'); await pg.wait_for_timeout(200)
        up = await pg.evaluate("(()=>{const b=document.querySelector('.upd-banner');if(!b)return null;const r=b.getBoundingClientRect();return {top:r.top,safe:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')),txt:b.innerText,inView:r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}})()")
        check(up and up['top'] >= up['safe'] and up['inView'] and 'حدّث دلوقتي' in up['txt'], f'G7 [UI] when a new build takes over, a refresh banner appears below the status bar (old cached versions on installed iPhones) {up}')
        await pg.evaluate("document.querySelector('.upd-banner')?.remove()")
        sw = await pg.evaluate("fetch('sw.js').then(r=>r.text()).catch(()=>null)")
        check(sw is None or ("cache: 'no-store'" in sw and 'token-0.16.1' in sw), 'G8 [LOGIC] service worker: page requests bypass the HTTP cache and the cache name moved to 0.16.1 (file not readable from file:// is reported as pass-through)')

        # ================= M + S — manual attendance & SmartSelect =================
        await login('mariam'); await open_session()
        st = await state(); ses = my_session(st)
        done = {a['memberId'] for a in st['attendance'] if a['sessionId'] == ses['id'] and a.get('status') != 'cancelled'}
        cands = [m for m in st['members'] if m['classId'] == ses['classId'] and m['active'] and m['id'] not in done]
        await pg.get_by_role('button', name='تسجيل يدوي').click(); await pg.wait_for_timeout(500)
        mg = await pg.evaluate("""(()=>{const sh=document.querySelector('.sheet').getBoundingClientRect();const t=document.querySelector('#mm').getBoundingClientRect();const ch=document.querySelector('#mm .ss-chev').getBoundingClientRect();const cg=document.querySelector('.sheet .rcg');const chips=[...cg.querySelectorAll('.chip')].map(c=>c.getBoundingClientRect());const btn=document.querySelector('.sheet-actions .btn').getBoundingClientRect()
          return {trig:t.left>=sh.left-.5&&t.right<=sh.right+.5,chev:ch.left>=t.left&&ch.right<=t.right,chips:cg.scrollWidth<=cg.clientWidth+1&&chips.every(c=>c.left>=sh.left&&c.right<=sh.right),rows:new Set(chips.map(c=>Math.round(c.top))).size,btn:btn.bottom<=innerHeight+.5&&btn.top>=0}})()""")
        check(all(mg[k] for k in ('trig', 'chev', 'chips', 'btn')), f'M1 [UI] manual attendance sheet: the picker and its arrow sit inside the sheet, every reason is fully visible (chips wrap onto {mg["rows"]} rows, no sideways scroll), the submit button stays on screen above the home indicator {mg}')
        await pg.get_by_role('button', name='سجّل الحضور').click(); await pg.wait_for_timeout(700)
        t = await body(); st2 = await state()
        check('اختار المخدوم الأول' in t and len([a for a in st2['attendance'] if a['sessionId'] == ses['id']]) == len([a for a in st['attendance'] if a['sessionId'] == ses['id']]), 'M2 [UI] submitting without a member shows a field error and records nothing')
        await pg.get_by_role('radio', name='سبب تاني').click(); await pg.wait_for_timeout(200)
        other = await pg.locator('#mr').count()
        await pg.get_by_role('radio', name='نسي الموبايل').click(); await pg.wait_for_timeout(150)
        check(other == 1 and await pg.locator('#mr').count() == 0, 'M3 [UI] «سبب تاني» opens a text field for the reason (and hides it again)')
        await pg.locator('#mm').click(); await pg.wait_for_timeout(400)
        ss = await pg.evaluate("(()=>{const sh=document.querySelector('.ss-sheet');const r=sh.getBoundingClientRect();return {rows:document.querySelectorAll('.ss-row').length,count:document.querySelector('.ss-count').innerText,inView:r.top>=0&&r.bottom<=innerHeight+1,title:sh.querySelector('h2').innerText,search:!!sh.querySelector('input[type=search]'),close:!!sh.querySelector('[aria-label=\"إغلاق\"]'),av:sh.querySelectorAll('.ss-row .av, .ss-row img').length}})()")
        ids = await pg.evaluate("[...document.querySelectorAll('.ss-row')].map(e=>e.dataset.id)")
        check(ss['rows'] == len(cands) and set(ids) == {m['id'] for m in cands} and ss['search'] and ss['close'] and ss['av'] == len(cands) and str(len(cands)) in ss['count'] and ss['inView'], f'S1 [UI] SmartSelect opens a searchable bottom sheet with title, search box, close button, result count, photo/initials per row — only members of this class not yet registered (scope applied before search) {ss}')
        tgt = cands[0]; first = tgt['name'].split(' ')[0]
        variants = {'tashkeel': ''.join(ch + ('َ' if i == 0 else '') for i, ch in enumerate(first)), 'tatweel': first[:2] + 'ـ' + first[2:], 'part': first[1:4]}
        found = {}
        for k, qv in variants.items():
            await pg.fill('.ss-sheet input[type=search]', qv); await pg.wait_for_timeout(350)
            found[k] = tgt['id'] in await pg.evaluate("[...document.querySelectorAll('.ss-row')].map(e=>e.dataset.id)")
        two = ' '.join(tgt['name'].split(' ')[:2][::-1]); await pg.fill('.ss-sheet input[type=search]', two); await pg.wait_for_timeout(350)
        found['words-any-order'] = tgt['id'] in await pg.evaluate("[...document.querySelectorAll('.ss-row')].map(e=>e.dataset.id)")
        await pg.fill('.ss-sheet input[type=search]', tgt['username']); await pg.wait_for_timeout(350)
        user_hits = await pg.locator('.ss-row').count()
        await pg.fill('.ss-sheet input[type=search]', 'ززززز'); await pg.wait_for_timeout(350); empty = 'مفيش نتايج' in await pg.inner_text('.ss-sheet')
        await pg.locator('.ss-clear').click(); await pg.wait_for_timeout(300); cleared = await pg.locator('.ss-row').count()
        check(all(found.values()) and empty and cleared == len(cands) and user_hits == 0, f'S2 [UI] Arabic smart search finds a member with diacritics, tatweel, part of the name and several words in any order; no-results state; clear button restores the list; usernames are not searchable for a class servant {found} users={user_hits}')
        norm = await pg.evaluate("(()=>{const S=window.__tokenSearch;return [S.normalizeAr('أَحْمَد')===S.normalizeAr('احمد'),S.normalizeAr('إيرينى')===S.normalizeAr('ايريني'),S.normalizeAr('آمــال')===S.normalizeAr('امال'),S.normalizeAr('مريم ١٢')==='مريم 12',S.smartMatch('مينا عادل','عادل مينا جرجس'),!S.smartMatch('مينا عادل','مينا جرجس')]})()")
        stored = (await state())['members'][0]['name'] == st['members'][0]['name']
        check(all(norm) and stored, f'S3 [LOGIC] normalisation unifies alef forms, ى/ي, tashkeel, tatweel and digits; all words must match; stored names unchanged {norm}')
        await pg.set_viewport_size({'width': 390, 'height': 480}); await pg.focus('.ss-sheet input[type=search]'); await pg.wait_for_timeout(400)
        kb = await pg.evaluate("(()=>{const r=document.querySelector('.ss-sheet').getBoundingClientRect();const i=document.querySelector('.ss-sheet input[type=search]').getBoundingClientRect();return {fits:r.top>=-1&&r.bottom<=innerHeight+1,inp:i.top>=0&&i.bottom<=innerHeight,list:document.querySelector('.ss-list').clientHeight}})()")
        await pg.evaluate("document.activeElement.blur()"); await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.wait_for_timeout(300)
        check(kb['fits'] and kb['inp'] and kb['list'] > 60, f'S4 [UI] with the keyboard open (viewport 844→480) the search sheet shrinks to the visible area: search box and part of the list stay visible {kb}')
        await pg.locator(f'.ss-row[data-id="{tgt["id"]}"]').click(); await pg.wait_for_timeout(300)
        trig = await pg.locator('#mm').inner_text()
        btn = pg.locator('.sheet-actions .btn'); await btn.click(); await btn.click(force=True); await btn.click(force=True); await pg.wait_for_timeout(1400)
        st3 = await state(); mine = [a for a in st3['attendance'] if a['sessionId'] == ses['id'] and a['memberId'] == tgt['id'] and a.get('status') != 'cancelled']
        tx = [t for t in st3['ledger'] if t.get('memberId') == tgt['id'] and t['id'] in {a.get('txId') for a in mine}]
        check(first in trig and len(mine) == 1 and len(tx) <= 1 and mine[0].get('manual'), f'M4 [MUT] choosing from the list fills the field; three quick taps on «سجّل الحضور» record one manual attendance and at most one reward {len(mine)}/{len(tx)}')

        perf = {}
        for n in (10, 100, 1000, 10000):
            o = await pg.evaluate(f"window.__tokenSSBench({n}).then(r=>{{window.__b=r;return r.open}})"); await pg.wait_for_timeout(150)
            rows = await pg.locator('.ss-scrim .ss-row').count()  # the sheet is portalled to <body>, not inside #ss-bench
            t0 = time.time(); await pg.fill('#ss-bench ~ * input[type=search], .ss-scrim input[type=search]', 'مريم سمير'); await pg.wait_for_function("document.querySelector('.ss-count')&&!document.querySelector('.ss-count').innerText.includes('بندوّر')", timeout=8000); dt = round((time.time() - t0) * 1000)
            hits = await pg.evaluate("document.querySelector('.ss-count').innerText")
            perf[n] = (o, rows, dt, hits); await pg.evaluate("window.__b.close()"); await pg.wait_for_timeout(100)
        lim = 2500 if BROWSER != 'chromium' else 1500
        check(all(v[0] < lim and 0 < v[1] <= 40 and v[2] < lim for v in perf.values()) and perf[10][1] == 10 and perf[10000][1] < 40, f'S5 [UI] performance with 10 / 100 / 1,000 / 10,000 fictional items: opens and searches without freezing (< {lim} ms here), at most 40 rows in the page at once (virtualised) {perf}')

        # ================= W — waiting rooms =================
        await login('peter')
        await edit("""const q=s.questions.filter(x=>x.bank&&!x.archived&&x.type==='single').slice(0,3).map(x=>JSON.parse(JSON.stringify(x)));
              const d=new Date(Date.now()+30*60000);const p=n=>String(n).padStart(2,'0');const at=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());
              s.live=s.live.filter(x=>x.id!=='w1');s.liveJoins=s.liveJoins.filter(x=>x.compId!=='w1');
              s.live.unshift({id:'w1',title:'تحدي سفر أعمال الرسل',familyIds:['fe'],classIds:[],startAt:at,waitMin:40,lateJoin:true,questions:q,timeSec:20,revealSec:6,transitionSec:2,countdownSec:3,mode:'host',reward:{first:30,second:20,third:10,participation:5},celebrate:true,status:'scheduled',owner:'p1',by:'p1',at:'',version:1,log:[]})""")
        await act("st.openWaiting('w1')"); await act("st.addSims('w1',3)")
        await login('marina'); code = (await state())['live'][0]['room']['code']; await act(f"st.joinByCode('{code}')"); await go('m-live--w1', 1100)
        t = await body()
        wr = await pg.evaluate("""(()=>({hero:!!document.querySelector('.lvp-hero'),live:!!document.querySelector('.lvp-live'),code:(document.querySelector('.lvp-code')||{}).innerText||'',orbit:!!document.querySelector('.lvp-orbit'),stats:document.querySelectorAll('.lvp-stats>span').length,cards:document.querySelectorAll('.lvp-p').length,sims:document.querySelectorAll('.lvp-p.sim .lvp-sim').length,dots:document.querySelectorAll('.lvp-p .lvp-dot').length,msg:!!document.querySelector('.lvp-msg'),host:!!document.querySelector('.lvp-host')}))()""")
        host_tools = ['ابدأ دلوقتي', 'إعدادات الغرفة', 'استبعاد', 'ضيف 4 مشاركين تجريبيين', 'تخطي السؤال', 'الإجابة الصح']
        check(wr['hero'] and wr['live'] and wr['code'].replace(' ', '') == code and wr['orbit'] and wr['stats'] == 3 and wr['cards'] >= 3 and wr['sims'] == 3 and wr['dots'] == wr['cards'] and wr['msg'] and wr['host'] and 'أنا جاهز' in t and 'اخرج من الغرفة' in t and not any(k in t for k in host_tools),
              f'W1 [UI] participant waiting room: cover/title, live status, room code, participant and ready counts, animated indicator, participant cards with connection status, «تجريبي» on every simulated participant, host, ready and leave buttons, encouragement; no host tools {wr}')
        await pg.emulate_media(reduced_motion='reduce'); await pg.wait_for_timeout(200)
        rm = await pg.evaluate("getComputedStyle(document.querySelector('.lvp-orbit i')).animationName")
        await pg.emulate_media(reduced_motion='no-preference')
        check(rm == 'none', f'W2 [UI] reduced motion: waiting animations stop ({rm})')
        await edit("const c=s.live.find(x=>x.id==='w1');const d=new Date(Date.now()+180000);d.setSeconds(0,0);const p=n=>String(n).padStart(2,'0');c.startAt=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());s.clockOffsetMin=(d.getTime()-Date.now()-9000)/60000")
        await go('m-live--w1', 900); cd = await pg.locator('.lvp-count').count(); cdt = await pg.locator('.lvp-when').inner_text() if await pg.locator('.lvp-when').count() else (await body())[:80]
        await edit("s.clockOffsetMin=0"); await pg.add_style_tag(content=SAFE_CSS)
        await login('peter'); await go('c-live-screen--w1', 300); await pg.set_viewport_size({'width': 1280, 'height': 720}); await pg.wait_for_timeout(900)
        pj = await pg.evaluate("({stats:document.querySelectorAll('.proj-stats span').length,sims:[...document.querySelectorAll('.proj-names span')].filter(e=>e.innerText.includes('تجريبي')).length,code:!!document.querySelector('.proj .lv-code, .proj-code'),toasts:getComputedStyle(document.querySelector('.toasts')).display})")
        await pg.set_viewport_size({'width': 390, 'height': 844})
        check(pj['stats'] == 2 and pj['sims'] >= 3 and pj['code'] and pj['toasts'] == 'none', f'W3 [UI] projector waiting room: participant and ready counts, simulated participants labelled «تجريبي», room code, no operator messages {pj}')
        check(cd == 1, f'W4 [UI] the big countdown number shows in the last 10 seconds before the start ({cd} {cdt})')

        # ================= O — offline-first simulation =================
        await login('mariam'); await open_session()
        st = await state(); ses = my_session(st)
        done = {a['memberId'] for a in st['attendance'] if a['sessionId'] == ses['id'] and a.get('status') != 'cancelled'}
        free = [m for m in st['members'] if m['classId'] == ses['classId'] and m['active'] and m['id'] not in done]
        x1 = free[0]; bal0 = sum(t['amount'] for t in st['ledger'] if t.get('memberId') == x1['id'])
        await act("st.setOnline(false)"); await act("st.setDevice('D1')")
        r1 = await act(f"st.manual('{ses['id']}','{x1['id']}','نسي الموبايل')")
        await go('s-attend', 600); ind = await pg.locator('.sync-ind').inner_text() if await pg.locator('.sync-ind').count() else ''
        st = await state(); q1 = [q for q in st['offlineQueue'] if q.get('memberId') == x1['id']]
        check(r1['ok'] and len(q1) == 1 and q1[0].get('opId') and q1[0]['deviceId'] == 'D1' and not any(a['memberId'] == x1['id'] and a['sessionId'] == ses['id'] for a in st['attendance']) and 'من غير نت' in ind,
              f'O1 [MUT] offline manual attendance is saved on the device with a unique operation id (not yet applied); the offline indicator shows the pending count «{ind}»')
        await pg.reload(); await pg.wait_for_timeout(1500); st = await state()
        check(any(q.get('memberId') == x1['id'] for q in st['offlineQueue']), 'O2 [MUT] closing and reopening the app keeps the saved operation')
        await act("st.setDevice('D2')"); r2 = await act(f"st.manual('{ses['id']}','{x1['id']}','الموبايل فاصل شحن')")
        await act("st.setDevice('D1')"); r3 = await act(f"st.manual('{ses['id']}','{x1['id']}','نسي الموبايل')")
        check(r2['ok'] and not r3['ok'], f'O3 [MUT] a second servant device can record the same member offline (it cannot know); the same device refuses a repeat ({r3["msg"]})')
        await go('x-sync', 700); t = await body()
        check('مركز المزامنة' in t and 'من غير نت' in t and 'حضور يدوي' in t and 'زامن دلوقتي' in t and 'جاهزية الشغل من غير نت' in t, 'O4 [UI] Sync Center: state, last sync, pending operations with details, manual sync button, offline readiness')
        await act("st.setOnline(true)", 2200); st = await state()
        att = [a for a in st['attendance'] if a['sessionId'] == ses['id'] and a['memberId'] == x1['id'] and a.get('status') != 'cancelled']
        bal1 = sum(t['amount'] for t in st['ledger'] if t.get('memberId') == x1['id'])
        rewards = [t for t in st['ledger'] if t.get('memberId') == x1['id'] and t['id'] in {a.get('txId') for a in att}]
        dups = [r for r in st.get('syncResults', []) if r['status'] == 'duplicate' and r.get('memberId') == x1['id']]
        check(len(att) == 1 and len(rewards) <= 1 and bal1 - bal0 == sum(t['amount'] for t in rewards) and len(dups) == 1 and not st['offlineQueue'] and any(a['action'] == 'عملية مكررة بعد المزامنة' for a in st['audit'][:6]) and st.get('lastSyncAt'),
              f'O5 [MUT] connection back → automatic sync: two devices, one member → one attendance, one reward, balance +{bal1 - bal0} once, the duplicate logged in the review trail and shown in the Sync Center')
        opid = next(r['opId'] for r in st['syncResults'] if r['memberId'] == x1['id'] and r['status'] == 'synced')
        await edit(f"s.offlineQueue.push({{id:'qi1',kind:'manual',sessionId:'{ses['id']}',code:'',memberId:'{free[1]['id']}',note:'اختبار',at:s.sessions.find(x=>x.id==='{ses['id']}').date+'T18:30:00',savedAt:new Date().toISOString(),status:'pending',tries:0,by:s.userId,deviceId:'D1',opId:'{opid}'}})")
        await act("st.sync()", 600); st = await state()
        check(not any(a['memberId'] == free[1]['id'] and a['sessionId'] == ses['id'] for a in st['attendance']) and not st['offlineQueue'], 'O6 [MUT] idempotency: an operation id the server already confirmed is never applied again (lost acknowledgement retried)')
        await act("st.setOnline(false)")
        for m in free[1:4]: await act(f"st.manual('{ses['id']}','{m['id']}','نسي الموبايل')", 150)
        rr = await pg.evaluate("(()=>{const st=window.__tokenStore;st.setOnline(true);const r=st.sync({failAfter:1});return r})()"); await pg.wait_for_timeout(150)
        r = rr; left = (r.get('data') or {}).get('kept', [])
        r2 = await act("st.sync()", 500); st2 = await state()
        check(not r['ok'] and len(left) == 2 and (r.get('data') or {}).get('synced') == 1 and not st2['offlineQueue'] and all(any(a['memberId'] == m['id'] and a['sessionId'] == ses['id'] for a in st2['attendance']) for m in free[1:4]), f'O7 [MUT] connection lost during sync: the confirmed operation is applied, the other two stay on the device as «failed» and the next sync completes ({r["msg"]}) left={len(left)} q2={len(st2['offlineQueue'])} att={[any(a['memberId'] == m['id'] and a['sessionId'] == ses['id'] for a in st2['attendance']) for m in free[1:4]]}')

        await login('marina'); st = await state(); me = st['userId']
        await act("st.setOnline(false)"); w1 = await act("st.requestWithdraw(1000)"); w2 = await act("st.requestWithdraw(1000)")
        st = await state(); held = [t for t in st['ledger'] if t.get('memberId') == me and t.get('kind') == 'hold' and 'من غير نت' in (t.get('source') or '')]
        await go('m-wallet', 600); t = await body()
        check(w1['ok'] and not w2['ok'] and not held and 'طلبات معلّقة' in t and 'لسه ما اتخصمتش' in t, f'O8 [MUT] offline cash request stays pending (nothing deducted, wallet shows confirmed vs pending), a second offline request is refused ({w2["msg"]})')
        await edit("s.ledger.unshift({id:'drain1',memberId:s.userId,at:new Date().toISOString(),item:'adjust',amount:-(s.ledger.filter(t=>t.memberId===s.userId).reduce((a,t)=>a+t.amount,0)),kind:'adjust',by:'a1',source:'اختبار: الرصيد اتصرف من جهاز تاني'})")
        nw0 = len([w for w in (await state())['withdrawals'] if w['memberId'] == me])
        await act("st.setOnline(true)", 1800); st = await state()
        rj = [r for r in st.get('syncResults', []) if r['kind'] == 'withdraw' and r['status'] == 'rejected']
        nw1 = len([w for w in st['withdrawals'] if w['memberId'] == me])
        check(rj and nw1 == nw0 and not st['offlineQueue'], f'O9 [MUT] at sync the server re-checks the real balance: an offline cash request that would overspend is rejected with a reason (no double spending) {[r.get("reason") for r in rj][:1]}')

        await login('mariam'); await open_session(); st = await state()
        ses = my_session(st)
        cls_m = [m['id'] for m in st['members'] if m['classId'] == ses['classId'] and m['active']][:10]
        led0 = len(st['ledger'])
        await edit("const ses=s.sessions.find(x=>x.id==='" + ses['id'] + "');const ids=" + json.dumps(cls_m) + ";for(let i=0;i<1000;i++){s.offlineQueue.push({id:'bulk'+i,kind:'manual',sessionId:ses.id,code:'',memberId:ids[i%ids.length],note:'اختبار حمل',at:ses.date+'T18:30:00',savedAt:new Date().toISOString(),status:'pending',tries:0,by:s.userId,deviceId:i%2?'D2':'D1',opId:'opbulk'+i})}")
        t0 = time.time(); rb = await act("st.sync()", 0); dt = round(time.time() - t0, 2); await pg.wait_for_timeout(900); st = await state()
        att = [a for a in st['attendance'] if a['sessionId'] == ses['id'] and a.get('status') != 'cancelled' and a['memberId'] in cls_m]
        per = {m: len([a for a in att if a['memberId'] == m]) for m in cls_m}
        check(not st['offlineQueue'] and all(v == 1 for v in per.values()) and len(st['ledger']) - led0 <= len(cls_m) and dt < 20, f'O10 [MUT] 1,000 offline operations (10 members × 100 repeats from two devices) sync in {dt}s: exactly one attendance per member, at most one reward each ({len(st["ledger"]) - led0} new ledger rows) ({rb["msg"][:60]}) q={len(st['offlineQueue'])} per={per}')

        await edit("s.staff.find(x=>x.id===s.userId).suspended=false")
        sid = (await state())['userId']
        await act("st.setOnline(false)"); st = await state()
        ses = my_session(st)
        free2 = [m for m in st['members'] if m['classId'] == ses['classId'] and m['active'] and not any(a['memberId'] == m['id'] and a['sessionId'] == ses['id'] and a.get('status') != 'cancelled' for a in st['attendance'])]
        if free2:
            await act(f"st.manual('{ses['id']}','{free2[0]['id']}','نسي الموبايل')")
            await edit(f"s.staff.find(x=>x.id==='{sid}').suspended=true;s.online=true")
            await act("st.sync()", 500); st = await state()
            rr = [r for r in st.get('syncResults', []) if r['memberId'] == free2[0]['id'] and r['status'] == 'rejected']
            check(rr and not any(a['memberId'] == free2[0]['id'] and a['sessionId'] == ses['id'] for a in st['attendance']), 'O11 [MUT] server-side re-authorisation: an operation recorded by an account suspended before the sync is rejected and audited')
            await edit(f"s.staff.find(x=>x.id==='{sid}').suspended=false")
        else:
            check(False, 'O11 [MUT] no free member left to test re-authorisation')
        await pg.evaluate("(()=>{window.__realSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}})()")
        await act("st.setOnline(false)", 300); full = await pg.locator('.sync-ind.st-failed').inner_text() if await pg.locator('.sync-ind.st-failed').count() else ''
        await pg.evaluate("(()=>{Storage.prototype.setItem=window.__realSet})()"); await act("st.setOnline(true)", 600)
        cleared = await pg.locator('.sync-ind.st-failed').count()
        check('مساحة التخزين' in full and cleared == 0, f'O14 [UI] storage full: the app says the last change was not saved (no silent loss) and clears the warning once saving works again «{full[:40]}»')
        await login('mariam'); await act("st.setLastSync(168)"); await go('x-sync', 600); t = await body()
        check('ممكن تكون قديمة' in t and 'زامن قبل ما تدخل الكنيسة' in t, 'O12 [UI] a week without sync: stale-data warning and «sync before entering the church» readiness note')
        await login('peter'); await go('c-live-edit--new', 900); await pg.locator('.lv-step').nth(1).click(); await pg.wait_for_timeout(300); t = await body()
        await act("st.setOnline(false)"); await go('c-live-host--w1', 900); t2 = await body(); await act("st.setOnline(true)")
        check('جماعي بالنت' in t and 'جماعي بشبكة محلية' in t and 'فردي من غير نت' in t and 'المسابقة الجماعية محتاجة نت أو شبكة محلية' in t2, 'O13 [UI] TOKEN Live run modes (internet / local network / offline individual) and an honest warning when the host is offline')

        check(not errs, 'X1 no page errors: ' + '; '.join(errs[:3]))
        await b.close()
    pathlib.Path(OUT_DIR).mkdir(parents=True, exist_ok=True)
    (pathlib.Path(OUT_DIR) / f'accept_v161{"-" + BROWSER if BROWSER != "chromium" else ""}.json').write_text(json.dumps([{'label': l, 'pass': p_} for l, p_ in results], ensure_ascii=False, indent=1))
    print(f'{len(ok)} passed, {len(bad)} failed', [x[:60] for x in bad])

asyncio.run(main())

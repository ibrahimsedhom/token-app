"""Visual evidence for the §217 mobile audit: screenshots of the 0.12 screens in four configurations, combined into
contact sheets under docs/ux/. Automated rendering in headless Chrome — not a substitute for a real-device review."""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
from conf import BUILD_URL, CHROME, OUT_DIR
KEY = 'token-demo-v10'
SHOTS = [('general', 'k-perms--s4a'), ('general', 'k-export'), ('general', 'k-decisions'), ('mariam', 's-member--C4'),
         ('peter', 'c-bank'), ('member', 'm-practice'), ('member', 'm-practice-history'), ('general', 'x-states'),
         ('general', 'k-settings'), ('general', 'k-locations'), ('general', 'k-invites'), ('general', 'k-data'), ('mariam', 'k-visit--mar'), ('mariam', 'x-address')]
CONFIGS = [('portrait-360-light', 360, 780, 'light', 1), ('portrait-390-dark', 390, 844, 'dark', 1),
           ('landscape-844x390', 844, 390, 'light', 1), ('large-text-390-zoom125', 390, 844, 'light', 1.25)]
OUT = pathlib.Path(OUT_DIR) / 'ux'; DOCS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else OUT

async def main():
    OUT.mkdir(parents=True, exist_ok=True); DOCS.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        for name, w, h, theme, zoom in CONFIGS:
            pg = await (await b.new_context(viewport={'width': w, 'height': h})).new_page()
            await pg.goto(BUILD_URL); await pg.wait_for_timeout(1300); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1400)
            mem = await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));const m=s.members.find(x=>x.classId==='c4'&&x.username);m.password='Ux12345!';m.mustChange=false;s.prefs.permMode='simple';s.prefs.theme='" + theme + "';localStorage.setItem('" + KEY + "',JSON.stringify(s));return m.username})()")
            files = []; cur = None
            for who, route in SHOTS:
                if who != cur:
                    await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('" + KEY + "'));s.prefs.loggedIn=false;s.prefs.onboarded=true;localStorage.setItem('" + KEY + "',JSON.stringify(s))})()"); await pg.reload(); await pg.wait_for_timeout(1200)
                    u, pw = (mem, 'Ux12345!') if who == 'member' else (who, '1234')
                    await pg.fill('#un', u); await pg.fill('#pw', pw); await pg.get_by_role('button', name='دخول', exact=True).click(); await pg.wait_for_timeout(4500); cur = who
                if route.endswith('C4'): route = route.replace('C4', await pg.evaluate("JSON.parse(localStorage.getItem('" + KEY + "')).members.find(x=>x.classId==='c4').id"))
                await pg.evaluate(f"location.hash='{route}'"); await pg.wait_for_timeout(900)
                if zoom != 1: await pg.evaluate(f"document.documentElement.style.zoom='{zoom}'"); await pg.wait_for_timeout(300)
                pass
                f = OUT / f'{name}--{route}.png'; await pg.screenshot(path=str(f)); files.append((route, f))
                if zoom != 1: await pg.evaluate("document.documentElement.style.zoom=''")
            await pg.context.close()
            ims = [(r, Image.open(f)) for r, f in files]; tw = 260 if w < 600 else 420
            th = max(int(im.height * tw / im.width) for _, im in ims); cols = 4; rows = (len(ims) + cols - 1) // cols
            sheet = Image.new('RGB', (cols * (tw + 12) + 12, rows * (th + 34) + 12), 'white'); d = ImageDraw.Draw(sheet)
            for i, (r, im) in enumerate(ims):
                x = 12 + (i % cols) * (tw + 12); y = 12 + (i // cols) * (th + 34)
                sheet.paste(im.resize((tw, int(im.height * tw / im.width))), (x, y + 22)); d.text((x, y + 4), f'{r.split("--")[0]}  ({name})', fill='black')
            sheet.save(DOCS / f'ux_{name}.png', optimize=True); print('sheet', DOCS / f'ux_{name}.png')
        await b.close()
asyncio.run(main())

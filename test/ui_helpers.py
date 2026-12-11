"""Helpers shared by suites (0.16.1). `choose` picks a value in a native <select> or in a SmartSelect (searchable list):
same assertion strength, only the interaction differs."""
async def choose(pg, selector, value):
    el = pg.locator(selector).first
    tag = await el.evaluate('e => e.tagName')
    if tag == 'SELECT':
        await el.select_option(value); return
    await el.click(); await pg.wait_for_timeout(250)
    opt = pg.locator(f'.ss-sheet [role=option][data-id="{value}"]')
    if not await opt.count():  # long list: scroll the virtualised list until the row is rendered
        for _ in range(60):
            await pg.evaluate("document.querySelector('.ss-list').scrollTop += 400"); await pg.wait_for_timeout(60)
            if await opt.count(): break
    await opt.first.click(); await pg.wait_for_timeout(200)

async def option_texts(pg, selector):
    """visible texts of all options of a native <select> or a SmartSelect (opens and closes the list)"""
    el = pg.locator(selector).first
    if await el.evaluate('e => e.tagName') == 'SELECT':
        return await pg.locator(selector + ' option').all_inner_texts()
    await el.click(); await pg.wait_for_timeout(250)
    t = await pg.locator('.ss-sheet .ss-row').all_inner_texts()
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    return t

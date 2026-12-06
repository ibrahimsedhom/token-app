"""Generates docs/PERMISSIONS_MATRIX.md and docs/SCREEN_INVENTORY.md from the built app (window.__tokenPerm),
so the documentation matches the shipped permission catalogue and routes exactly.
Usage: python3 gen_docs.py <docs-dir>"""
import asyncio, sys
from playwright.async_api import async_playwright
from conf import BUILD_URL, CHROME

VERSION = '0.12.0'

async def main(out):
    async with async_playwright() as p:
        b = await p.chromium.launch(**CHROME, args=['--no-sandbox'])
        pg = await b.new_page(); await pg.goto(BUILD_URL); await pg.wait_for_timeout(1500)
        P = await pg.evaluate("(()=>{const P=window.__tokenPerm;return {PERMS:P.PERMS,LOCKED:P.LOCKED,RESP:P.RESP_PERMS,RESPL:P.RESP_LABEL,LABEL:P.PERM_LABEL,ROUTES:P.ROUTES,GROUPS:P.PERM_GROUPS,ROLE:P.ROLE_LABEL,PROT:Object.keys(P.PERM_LABEL).filter(k=>P.isProtected(k))}})()")
        await b.close()
    roles = ['member', 'servant', 'score', 'admin']
    def cell(r, k):
        if k in P['LOCKED'].get(r, []): return '🔒'
        return '✓' if k in P['PERMS'][r] else '—'
    lines = [f'# Permissions Matrix — TOKEN {VERSION}', '',
             'Generated from the shipped build (`test/gen_docs.py` reads `window.__tokenPerm`), so it matches `app/src/engine/perm.ts` exactly.', '',
             '✓ granted by the role template · 🔒 locked (defines the role) · — not granted · R: responsibility bundles that grant it.', '',
             '**Evaluation** (central `authorize(actor, permission, resource)` in `app/src/engine/authz.ts`): active identity and account status → organizational scope of the resource (family / class / member) → scoped or global individual **Deny** (wins, except locked role permissions) → individual **Allow** → custom role assignments (with scope and expiry) → responsibilities (class admin only for administered classes, coordinator only for coordinated families) → role template. Navigation checks use "anywhere in my scope"; every mutation passes the actual resource.', '',
             f"**Protected** (only the General Admin grants or denies them; never in a family admin's delegation): {len(P['PROT'])} permissions marked «yes».", '',
             f"Total permissions: **{len(P['LABEL'])}**.", '']
    for g in P['GROUPS']:
        lines += [f"## {g['title']}", '', '| Permission | المعنى | ' + ' | '.join(P['ROLE'][r] for r in roles) + ' | R | Protected |', '|---|---|' + '---|' * len(roles) + '---|---|']
        for k in g['perms']:
            rs = [P['RESPL'].get(x, x) for x, ps in P['RESP'].items() if k in ps]
            lines.append(f"| `{k}` | {P['LABEL'].get(k, '')} | " + ' | '.join(cell(r, k) for r in roles) + f" | {'، '.join(rs) or '—'} | {'yes' if k in P['PROT'] else ''} |")
        lines.append('')
    grouped = {k for g in P['GROUPS'] for k in g['perms']}
    rest = [k for k in P['LABEL'] if k not in grouped]
    if rest:
        lines += ['## Other', '', '| Permission | المعنى | ' + ' | '.join(P['ROLE'][r] for r in roles) + ' | R | Protected |', '|---|---|' + '---|' * len(roles) + '---|---|']
        for k in rest:
            rs = [P['RESPL'].get(x, x) for x, ps in P['RESP'].items() if k in ps]
            lines.append(f"| `{k}` | {P['LABEL'].get(k, '')} | " + ' | '.join(cell(r, k) for r in roles) + f" | {'، '.join(rs) or '—'} | {'yes' if k in P['PROT'] else ''} |")
        lines.append('')
    lines += ['## Responsibility bundles', '', '| Bundle | Permissions |', '|---|---|']
    for x, ps in P['RESP'].items(): lines.append(f"| {P['RESPL'].get(x, x)} | {', '.join('`'+q+'`' for q in ps)} |")
    lines += ['', '## Scope rules', '',
              '- A family admin acts only inside the families he administers; his individual overrides are always scoped to one of them.',
              '- A class admin (from the structure) gets the class-admin bundle only for the classes he administers.',
              '- Competition mutations check the permission in every family of the competition.',
              '- Account actions check the target account as the resource; privileged accounts need `accounts.recovery.privileged`.',
              '- Each export dataset has its own permission; financial datasets are never available to ordinary servants.']
    open(out + '/PERMISSIONS_MATRIX.md', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    rl = [f'# Screen Inventory — TOKEN {VERSION}', '', f"Generated from the shipped route table (`ROUTES` in `app/src/engine/perm.ts`): **{len(P['ROUTES'])} routes**.", '',
          'Role = the home role the screen belongs to; Permission = what opening it requires (— = public or always available to that role).', '',
          '| Route | Title | Role | Permission | Description |', '|---|---|---|---|---|']
    for r in P['ROUTES']:
        rl.append(f"| `{r['id']}` | {r['title']} | {P['ROLE'].get(r['role'], r['role'])} | {('`' + r['perm'] + '`') if r.get('perm') else '—'} | {r.get('desc', '')} |")
    rl += ['', '## Notes', '', '- Public screens (no sign-in): `x-forgot`, `x-activate`, `x-reset`, `x-inbox` (simulated messages).',
           '- Opening a route by URL is checked with the same rule as the menus; actions are checked again in the store.',
           '- `x-review` is the Mobile Review Center for the Product Owner.']
    open(out + '/SCREEN_INVENTORY.md', 'w', encoding='utf-8').write('\n'.join(rl) + '\n')
    print(len(P['LABEL']), 'permissions;', len(P['ROUTES']), 'routes')

asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else '../docs'))

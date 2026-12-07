"""Builds docs/ACCEPTANCE_60_MATRIX.md from the actual test logs in test/out/ (no hand-written results).
Each area lists the executable checks that cover it: suite + check ID. Status = PASS only if every listed check ran and passed;
FAIL if any failed; NOT EXECUTED if a listed check is missing from the logs.
Usage: python3 gen_acceptance.py <docs-dir>"""
import re, sys, json, pathlib
OUT = pathlib.Path(__file__).parent / 'out'
SRC = {'pa': 'accept_pa', 'org': 'accept_org', 'live': 'accept_live', 'cd': 'accept_cd', 'exc': 'accept_exc', 'comp': 'accept_comp', 'v11': 'accept_v11', 'v12': 'accept_v12', 'v13': 'accept_v13', 'v14': 'accept_v14', 'v141': 'accept_v141', 'acc': 'accept', 'flows': 'flows', 'edge': 'edge'}
logs = {}
for k, f in SRC.items():
    p = OUT / f'{f}.log'
    rows = {}
    if p.exists():
        for line in p.read_text(encoding='utf-8').splitlines():
            m = re.match(r'^(PASS|FAIL) ([A-Z]+[0-9]+) (.*)$', line)
            if m: rows.setdefault(m.group(2), []).append((m.group(1), m.group(3)))
    logs[k] = rows
summary = (OUT / 'final.txt').read_text(encoding='utf-8') if (OUT / 'final.txt').exists() else ''

def st(refs):
    seen, out = [], 'PASS'
    for r in refs:
        if r in ('smoke', 'routes', 'flows', 'edge'):
            ok = re.search(rf'^ok\s+{r}\b', summary, re.M)
            seen.append(f'{r} suite'); out = out if ok else 'FAIL'; continue
        s, i = r.split(':')
        hits = logs.get(s, {}).get(i)
        if not hits: out = 'NOT EXECUTED' if out == 'PASS' else out; seen.append(f'{SRC[s]} {i} (missing)'); continue
        if any(h[0] == 'FAIL' for h in hits): out = 'FAIL'
        seen.append(f'{SRC[s]} {i}')
    return out, seen

def label(r):
    if r in ('smoke', 'routes', 'flows', 'edge'): return r + ' suite'
    s, i = r.split(':'); h = logs.get(s, {}).get(i)
    return (h[0][1][:90] if h else '—')

A60 = [
 ('Individual permission Allow', ['pa:P5', 'pa:P7', 'v11:AZ1', 'v11:AZ2', 'v11:AZ9']),
 ('Individual permission Deny', ['pa:P8', 'pa:P9', 'pa:P10', 'v11:AZ5', 'v11:AZ6', 'v11:AZ8']),
 ('Cross-family isolation', ['pa:P2', 'pa:P13', 'org:A11', 'v11:AZ11', 'v11:AZ12', 'v11:AZ13', 'live:F4']),
 ('Optional Class Admin', ['org:S1', 'org:S7', 'org:S8', 'org:A8', 'org:A10']),
 ('Optional Servants Coordinator', ['org:S4']),
 ('Registration approval routing', ['org:G1', 'org:G2', 'org:G6']),
 ('Registration fallback', ['org:G6', 'org:S9', 'pa:G1']),
 ('Attendance session creation', ['pa:S1', 'pa:S2', 'pa:S3', 'pa:S4', 'pa:S5']),
 ('Incorrect attendance cancellation', ['org:A1', 'org:A2', 'org:A3', 'org:A4']),
 ('Correct original token reversal', ['org:A2', 'org:A5', 'v11:FN1', 'v11:FN2']),
 ('Spent-token reconciliation', ['org:A5', 'org:A6', 'v11:FN1', 'v11:FN4', 'v11:FN18']),
 ('Member-level booking exemption', ['exc:X5', 'exc:X6', 'exc:X7', 'exc:X8']),
 ('Voluntary token use', ['pa:V1', 'pa:V2', 'v11:FN13', 'v11:FN14']),
 ('Versioned reward rules', ['pa:T1', 'pa:T2', 'pa:T3', 'v11:FN10']),
 ('Rule effective dates', ['pa:T3', 'pa:T4', 'pa:T6', 'v11:FN10']),
 ('Rule caps', ['pa:T9', 'pa:T10', 'comp:K16', 'comp:K17', 'v11:FN17']),
 ('Bible reading completion', ['cd:C7', 'cd:C8', 'v11:PR12']),
 ('Daily competition scheduling', ['comp:K1', 'comp:K7', 'comp:K8', 'comp:K30', 'comp:K33']),
 ('Family-specific competition settings', ['live:F1', 'live:F2', 'live:F3', 'live:F4']),
 ('Live competition creation', ['live:L3', 'live:L4', 'live:L6']),
 ('Missing model answer blocks publication', ['live:L5', 'comp:K4', 'v11:CP13', 'v11:CP15']),
 ('Waiting room', ['live:L2', 'live:L9', 'live:L10']),
 ('Synchronized simulated start', ['live:L11', 'live:L12', 'live:L34', 'v11:CP16']),
 ('Per-question timer', ['live:L4', 'live:L18']),
 ('Answer submission lock', ['live:L15', 'live:L16', 'live:L18']),
 ('Late-answer rejection', ['live:L18', 'live:L37']),
 ('Unanswered question', ['live:L23', 'comp:K13']),
 ('Shared question progression', ['live:L12', 'live:L17', 'live:L19']),
 ('Reconnection', ['live:L37', 'live:L38']),
 ('Automatic grading', ['live:L23', 'comp:K13']),
 ('Correct winner selection', ['live:L31', 'v11:CP1']),
 ('Response-time tie-breaking', ['live:L31', 'v11:CP3']),
 ('Shared winners', ['live:L32', 'v11:CP3']),
 ('Winner celebration', ['live:L29', 'live:L30', 'live:L40']),
 ('Non-winner encouragement', ['live:L39']),
 ('Duplicate reward prevention', ['live:L27', 'live:L28', 'comp:K19', 'v11:FN11', 'v11:CP10']),
 ('Competition cancellation', ['live:L41', 'comp:K29']),
 ('Regrading and reversal', ['live:L33', 'comp:K22', 'v11:CP8']),
 ('Address creation', ['cd:D4', 'cd:D5']),
 ('Map simulation', ['cd:D6', 'cd:D8']),
 ('Location permission denial', ['cd:D1', 'cd:D2']),
 ('Private location access', ['cd:D7']),
 ('Bulk data import', ['cd:D10', 'cd:D11', 'cd:D12', 'cd:D13', 'cd:D14', 'v11:PR6', 'v12:DB1', 'v12:DB5', 'v12:DB6']),
 ('Duplicate member detection', ['cd:D11', 'org:G1', 'v11:PR7', 'v12:DB3', 'v12:DB4']),
 ('Bulk account creation', ['cd:D15']),
 ('WhatsApp invitation preparation', ['cd:D18', 'org:G2']),
 ('Invitation status', ['cd:D16', 'cd:D17', 'cd:D21']),
 ('Authorized export', ['cd:D24', 'cd:D25', 'v11:PR1', 'v11:PR4']),
 ('Sensitive export prevention', ['cd:D23', 'v11:PR3', 'v11:PR5']),
 ('Push notification deep links', ['cd:D32']),
 ('Notification permission states', ['cd:D29', 'cd:D30', 'cd:D31']),
 ('Shorebird simulation', ['cd:D33', 'cd:D34', 'cd:D36']),
 ('Update deferral during competition (0.12: direct checks for the daily competition, hosting and joining a live competition)', ['v12:UP1', 'v12:UP2', 'v12:UP3', 'cd:D35']),
 ('Financial regression', ['pa:T12', 'flows', 'edge', 'v11:FN3', 'v11:FN12']),
 ('Data migration', ['pa:M1', 'org:M1', 'exc:X0', 'v11:MG1', 'v11:MG2']),
 ('Mobile viewport', ['v11:UX1', 'v12:UX1', 'v12:UX2', 'v12:UX4']),
 ('Arabic RTL', ['v11:UX3']),
 ('Light and dark mode', ['v11:UX2', 'v12:UX3']),
 ('Navigation and quick actions', ['smoke', 'routes']),
 ('Account switching and private data isolation', ['v11:AC34']),
]
NEW = {
 'Account tests': [
  ('Unique invitation creation', ['v11:AC2']), ('Invitation expiry', ['v11:AC3', 'v11:AC10']), ('Single-use activation', ['v11:AC8', 'v11:AC9']),
  ('Reissued invitation invalidates old link', ['v11:AC4', 'v11:AC5']), ('Unique password reset generation', ['v11:AC11']), ('Reset expiry', ['v11:AC16']),
  ('Reset reuse prevention', ['v11:AC15']), ('Revoked reset link', ['v11:AC13']), ('Reset token purpose mismatch', ['v11:AC6']), ('Wrong account token rejection', ['v11:AC7']),
  ('Authorized servant recovery', ['v11:AC17', 'v11:AC18', 'v11:AC19']), ('Unauthorized cross-family recovery', ['v11:AZ12', 'v11:AC21']), ('Unauthorized privileged-account recovery', ['v11:AC20', 'v11:AC21']),
  ('Self-service recovery', ['v11:AC22', 'v11:AC23']), ('Existing password cannot be viewed', ['v11:AC1']), ('Sensitive links excluded from exports', ['v11:AC27', 'v11:PR3']),
  ('Account switching clears private information', ['v11:AC34']), ('Bulk invitation retry', ['cd:D16', 'cd:D17']), ('Session revocation behavior', ['v11:AC23', 'v11:AC33']), ('Recovery audit history', ['v11:AC32'])],
 'Permission tests': [
  ('Create custom role', ['v11:RL1']), ('Duplicate role', ['v11:RL2']), ('Multiple assignments', ['v11:RL4', 'v11:RL8']), ('Scope-specific Allow', ['v11:AZ2']), ('Scope-specific Deny', ['v11:AZ2', 'v11:AZ6']),
  ('Temporary override', ['pa:P8', 'v11:RL5']), ('Expired override', ['pa:P17', 'v11:RL5']), ('Copy permissions', ['v11:RL7']), ('Protected permission restrictions', ['pa:P11', 'v11:RL6']),
  ('Effective permission preview', ['pa:P4', 'v11:RL4', 'v11:RL10']), ('Direct unauthorized mutation', ['v11:AZ8', 'v11:CP4', 'v11:CP6']), ('Permission revocation while screen is open', ['v11:AZ10']),
  ('Unauthorized role escalation', ['v11:AZ14', 'v11:AZ15', 'v11:RL9']), ('Permission history', ['v11:RL11'])],
 'Competition tests': [
  ('Results-only user cannot publish', ['v11:CP4']), ('Prepare-only user cannot publish', ['v11:CP20']), ('Unauthorized regrading', ['v11:CP5']), ('Cross-family mutation denial', ['v11:CP6']),
  ('Simulated participant outperforms everyone', ['v11:CP1']), ('Real winner unaffected by simulated participants', ['v11:CP1']), ('No real participants', ['v11:CP19']), ('All answers incorrect', ['v11:CP2']),
  ('Joint winners', ['v11:CP3', 'live:L32']), ('Question types validated correctly', ['v11:CP12']), ('Invalid model answer blocks publication', ['live:L5', 'v11:CP13']), ('AI-assisted draft requires human review', ['v11:CP14', 'v11:CP15']),
  ('Smart quality checks', ['v11:CP13', 'v11:CP15']), ('Shared clock', ['live:L12', 'v11:CP16']), ('Independent question timers', ['live:L4', 'live:L18']), ('Refresh and reconnection', ['live:L37', 'live:L38']),
  ('Team membership integrity', ['v11:CP9']), ('Fair team scoring', ['v11:CP10', 'v11:CP11']), ('Practice does not modify official results', ['v11:CP18']), ('Practice does not issue duplicate rewards', ['v11:CP18']),
  ('Regrading after reward consumption', ['v11:CP8', 'v11:FN1']), ('Duplicate publication prevention', ['live:L28']), ('Actual Arabic celebration', ['live:L29']), ('Reduced-motion behavior', ['live:L40']), ('Reward cap enforcement', ['comp:K16', 'comp:K17', 'v11:FN17'])],
 'Financial and data tests': [
  ('Partially overlapping rule scopes', ['v11:FN5', 'v11:FN6']), ('Explicit rule disable', ['v11:FN8']), ('Same-day rule version changes', ['v11:FN10']), ('Weekly reward limits', ['v11:FN17', 'comp:K16']),
  ('Separate legitimate activities on the same date', ['v11:FN11']), ('Multiple wallet reservations', ['v11:FN18']), ('No double refund', ['v11:FN2']), ('No silent negative balance', ['v11:FN3', 'v11:FN18']),
  ('Export more than 400 records', ['v11:PR1']), ('Import cannot modify unauthorized existing member', ['v11:PR6']), ('Account deletion does not automatically forfeit tokens', ['v11:FN15', 'v11:FN16'])],
}
V12 = {
 'Authorization audit (§201)': [(f'Scenario {i}', [f'v12:AU{i}']) for i in range(1, 13)],
 'Escalation paths (§202)': [(f'Path {i}', [f'v12:ES{i}']) for i in range(1, 13)],
 'Recovery and closure (§204–205)': [('General Admin recovery', ['v12:GR1', 'v12:GR2', 'v12:GR3', 'v12:GR4']), ('Closure settlement states', ['v12:CL1', 'v12:CL2', 'v12:CL3', 'v12:CL4'])],
 'Smart permission UX (§203)': [('Permission search', ['v12:PX1']), ('High-risk warning and impact preview', ['v12:PX2']), ('Preset as scoped temporary grants', ['v12:PX3']), ('Preset outside scope refused whole', ['v12:PX4']), ('Restore inherited', ['v12:PX5'])],
 'Question types (§207–208)': [(f'QT{i}', [f'v12:QT{i}']) for i in range(1, 13)],
 'Teams, privacy, analytics (§210–213)': [(f'TM{i}', [f'v12:TM{i}']) for i in range(1, 6)] + [(f'RP{i}', [f'v12:RP{i}']) for i in range(1, 7)] + [(f'AN{i}', [f'v12:AN{i}']) for i in range(1, 6)],
 'Update protection (§215) — one check per scenario': [('1 Active daily competition', ['v12:UP1']), ('2 Live competition as host', ['v12:UP2']), ('3 Live competition as participant', ['v12:UP3']), ('4 Attendance scanning', ['v12:UP4']), ('5 Offline attendance queue', ['v12:UP5']), ('6 Payment evidence upload', ['v12:UP6']), ('7 Booking submission', ['v12:UP7']), ('8 Unsaved profile', ['v12:UP8']), ('9 Unsaved competition draft', ['v12:UP9']), ('10 Safe update after completion', ['v12:UP10']), ('Urgent security minimum version', ['v12:UP11']), ('Optional update postponed', ['v12:UP12']), ('Release management fields (§88)', ['v12:UP13'])],
 'Database-first onboarding (§216)': [('Existing record matching', ['v12:DB1']), ('Cross-family refusal', ['v12:DB2']), ('Duplicate source ID', ['v12:DB3']), ('Shared guardian phone', ['v12:DB4']), ('Partial failure', ['v12:DB5']), ('Retry', ['v12:DB6']), ('Duplicate account creation', ['v12:DB7']), ('Preview', ['v12:DB8']), ('Audit', ['v12:DB9']), ('No wallet reset', ['v12:DB10']), ('Out-of-scope import', ['v12:DB11'])],
 'Decision centre (§218)': [(f'DC{i}', [f'v12:DC{i}']) for i in range(1, 5)],
 'Mobile audit (§217, automated)': [(f'UX{i}', [f'v12:UX{i}']) for i in range(1, 11)],
}
V13 = {
 'Permission modes (§225)': [(f'PM{i}', [f'v13:PM{i}']) for i in range(1, 7)],
 'Unified member profile (§226)': [(f'MP{i}', [f'v13:MP{i}']) for i in range(1, 8)],
 'CRUD lifecycle (§227)': [(f'CR{i}', [f'v13:CR{i}']) for i in range(1, 9)],
 'Decision baseline and original values (§222, §228–234)': [(f'FD{i}', [f'v13:FD{i}']) for i in range(1, 6)],
 'Structured question import/export (§235)': [(f'QI{i}', [f'v13:QI{i}']) for i in range(1, 13)],
 'Question version history (§236)': [(f'QH{i}', [f'v13:QH{i}']) for i in range(1, 6)],
 'Smart Practice history (§237)': [(f'PH{i}', [f'v13:PH{i}']) for i in range(1, 5)],
 'Reports and exports (§239)': [(f'EX{i}', [f'v13:EX{i}']) for i in range(1, 9)],
 'Onboarding safety (§238)': [('OB1', ['v13:OB1'])],
 'Mobile checks for new screens (§241, automated)': [('MX1', ['v13:MX1']), ('MX2', ['v13:MX2'])],
}
V14 = {
 'Approved PO decisions D58/D60/D61/D62/D63': [(f'DC{i}', [f'v14:DC{i}']) for i in range(1, 13)],
 'Settings centre (§100)': [(f'ST{i}', [f'v14:ST{i}']) for i in range(1, 11)],
 'Structured addresses (§89)': [(f'AD{i}', [f'v14:AD{i}']) for i in range(1, 8)],
 'Organisational locations and map picker (§90)': [(f'LC{i}', [f'v14:LC{i}']) for i in range(1, 7)],
 'Pastoral visits (§91)': [(f'VS{i}', [f'v14:VS{i}']) for i in range(1, 8)],
 'Bulk import and organisational assignment (§92–§94)': [(f'IM{i}', [f'v14:IM{i}']) for i in range(1, 12)],
 'Account provisioning and usernames (§95)': [(f'UN{i}', [f'v14:UN{i}']) for i in range(1, 5)],
 'Invitations and distribution centre (§96–§97)': [(f'WA{i}', [f'v14:WA{i}']) for i in range(1, 11)],
 'Releases and update states (§87–§88)': [(f'RL{i}', [f'v14:RL{i}']) for i in range(1, 5)],
 'Native mobile patterns (§86, automated)': [(f'UX{i}', [f'v14:UX{i}']) for i in range(1, 5)],
 'Design-review scenarios (§101)': [('SC1', ['v14:SC1'])],
}
V141 = {
 'D64 mandatory WhatsApp consent (0.14.1)': [(f'CN{i}', [f'v141:CN{i}']) for i in range(1, 22)],
 'D58 account-closure verification (§253)': [(f'DV{i}', [f'v141:DV{i}']) for i in range(1, 12)],
 '§254–§257 checks': [('PM1', ['v141:PM1']), ('JS1', ['v141:JS1']), ('JS2', ['v141:JS2']), ('VD1', ['v141:VD1'])],
 'Role review centre (§260)': [('RV1', ['v141:RV1']), ('RV2', ['v141:RV2'])],
}
def table(rows, numbered):
    out = ['| # | Area | Test IDs (suite) | Category | Result | Evidence (first check) |', '|---|---|---|---|---|---|'] if numbered else ['| Test | Test IDs (suite) | Result | Evidence (first check) |', '|---|---|---|---|']
    tally = {'PASS': 0, 'FAIL': 0, 'NOT EXECUTED': 0}
    for n, (name, refs) in enumerate(rows, 1):
        s, seen = st(refs); tally[s] += 1
        cat = '+'.join(sorted({m for r in refs for m in re.findall(r'\[(UI|LOGIC|MUT)\]', label(r))})) or ('UI' if any(r in ('smoke', 'routes', 'flows', 'edge') for r in refs) else '—')
        ev = label(refs[0]).replace('|', '/')
        out.append((f'| {n} | {name} | ' if numbered else f'| {name} | ') + ', '.join(seen) + (f' | {cat}' if numbered else '') + f' | **{s}** | {ev} |')
    return out, tally
def main(docs):
    lines = ['# Acceptance Matrix — the 60 areas of §159/§194 — TOKEN 0.14.1', '',
             'Generated by `test/gen_acceptance.py` from the logs of the final regression run (`test/out/*.log`, `test/out/final.txt`).',
             'A row passes only if **every** listed check ran and passed. Category: [UI] drives the interface, [LOGIC] runs the real engine in the page or reads saved state, [MUT] calls the real action and checks it was refused/applied.', '',
             'Source requirement for every row: §159 (list restored in §194, `docs/requirements/AUDIT_161_195.md`). Test sources: `test/<suite>.py`.', '']
    t, tal = table(A60, True); lines += t
    lines += ['', f"**60 areas: {tal['PASS']} pass, {tal['FAIL']} fail, {tal['NOT EXECUTED']} not executed.**", '']
    total = dict(tal)
    for g, rows in NEW.items():
        t, tl = table(rows, False); lines += [f'## New mandatory tests — {g} (§194)', ''] + t + ['', f"{len(rows)} tests: {tl['PASS']} pass, {tl['FAIL']} fail, {tl['NOT EXECUTED']} not executed.", '']
    for g, rows in V12.items():
        t, tl = table(rows, False); lines += [f'## 0.12 mandatory tests — {g}', ''] + t + ['', f"{len(rows)} tests: {tl['PASS']} pass, {tl['FAIL']} fail, {tl['NOT EXECUTED']} not executed.", '']
    for g, rows in V13.items():
        t, tl = table(rows, False); lines += [f'## 0.13 tests — {g}', ''] + t + ['', f"{len(rows)} tests: {tl['PASS']} pass, {tl['FAIL']} fail, {tl['NOT EXECUTED']} not executed.", '']
    for g, rows in V14.items():
        t, tl = table(rows, False); lines += [f'## 0.14 tests — {g}', ''] + t + ['', f"{len(rows)} tests: {tl['PASS']} pass, {tl['FAIL']} fail, {tl['NOT EXECUTED']} not executed.", '']
    for g, rows in V141.items():
        t, tl = table(rows, False); lines += [f'## 0.14.1 tests — {g}', ''] + t + ['', f"{len(rows)} tests: {tl['PASS']} pass, {tl['FAIL']} fail, {tl['NOT EXECUTED']} not executed.", '']
    lines += ['## Test levels', '',
              '- **Unit / domain logic**: [LOGIC] checks call the real engine functions (`window.__tokenAuthz`, `__tokenFin`, `__tokenTR`, `__tokenLive`, `__tokenSC`, `__tokenOps`, `__tokenPlans`, `__tokenQR`) inside the built page.',
              '- **UI**: [UI] checks drive the built app in Chromium at phone size (390×844 unless stated).',
              '- **Integration simulation**: [MUT] checks call the real store actions as the signed-in user and verify the saved state (multi-step flows across roles on the shared demo state).',
              '- **Manual visual review**: recommended on a real phone with the Mobile Review Center (`#x-review`); not counted as executed here.',
              '- **Production-only (not executed)**: real authentication, multi-device live timing, push delivery, WhatsApp delivery, maps, payments, Shorebird, load tests.']
    open(docs + '/ACCEPTANCE_60_MATRIX.md', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    print('60 areas:', total)
main(sys.argv[1] if len(sys.argv) > 1 else '../docs')

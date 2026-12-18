import sys, re, collections
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schema import T
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'production') + '/'
def parse(c):
    main, _, desc = c.partition(' -- ')
    p = main.split()
    name, typ = p[0], p[1]
    flags = p[2:]
    # rejoin CHK/DEF tokens that contain spaces
    fl = ' '.join(flags)
    pk = 'PK' in flags; nn = 'NN' in flags or pk; uq = 'UQ' in flags
    fk = re.search(r'FK>(\w+)', fl); fk = fk.group(1) if fk else ''
    df = re.search(r"DEF=(\S+)", fl); df = df.group(1) if df else ''
    ck = re.search(r'CHK=(.*?)(?= ENC| PII| MINOR|$)', fl); ck = ck.group(1) if ck else ''
    tags = [x for x in ('ENC','PII','MINOR') if x in flags]
    return dict(name=name, typ=typ, pk=pk, nn=nn, uq=uq, fk=fk, df=df, ck=ck, tags=tags, desc=desc.strip())
def main():
    groups = collections.OrderedDict()
    for t in T: groups.setdefault(t['group'], []).append(t)
    names = {t['name'] for t in T}
    # sanity: FK targets exist
    bad = [(t['name'], parse(c)['fk']) for t in T for c in t['cols'] if parse(c)['fk'] and parse(c)['fk'] not in names]
    assert not bad, bad

    # ---------- ERD ----------
    L = ['# TOKEN — Database ERD (production, PostgreSQL)', '',
     '> Version 0.17.0 · Generated from `tools/production/schema.py` together with DATABASE_DICTIONARY.md, so the two never disagree.',
     f'> {len(T)} tables in {len(groups)} domains. Status: **engineering proposal pending Product Owner approval** — no database has been created.', '',
     '## 1. Conventions', '',
     '- PostgreSQL 16+, one database, one schema `token`; Prisma models map 1:1 to these tables; anything Prisma cannot express (partial unique indexes, exclusion constraints, RLS policies, triggers, `pg_trgm` indexes) lives in explicit SQL migrations.',
     '- Primary keys are UUIDv7 (time-ordered). Offline-created rows carry a device-generated UUIDv7 that the server validates; the server never trusts a client id for ownership.',
     '- **Tenant isolation:** every tenant table has `church_id NOT NULL`. Row-Level Security policies use `current_setting(\'token.church_id\')`, set per transaction by the API from the authenticated scope. Platform tables (`churches`, `users`, `devices`, `permissions`, `role_templates`, `app_releases`, `security_events`, `feature_flags`/`settings` at platform scope) are accessed only through dedicated services.',
     '- Composite foreign keys include `church_id` for tenant tables (e.g. `(church_id, class_id) → classes(church_id, id)`), so a row can never reference another church\'s row even if application code is wrong.',
     '- Standard columns on mutable tables: `created_at`, `created_by`, `updated_at`, `row_version` (optimistic concurrency + sync). Append-only tables (ledger, audit, consent, device operations, change feed, live answers, practice) have only `created_at` and are protected by a trigger that rejects UPDATE/DELETE.',
     '- Personal data columns are flagged **PII**; child data **MINOR**; application-encrypted columns **ENC** (envelope encryption, key per church; see SECURITY_ARCHITECTURE.md §5).',
     '- Money: tokens are integers; EGP amounts `numeric(10,2)`. Balances are never edited directly — only `ledger_entries` changes them.', '',
     '## 2. Domain overview', '', '```mermaid', 'flowchart LR']
    for g, ts in groups.items():
        gid = re.sub(r'\W', '', g)
        L.append(f'  subgraph {gid}["{g}"]')
        for t in ts: L.append(f'    {t["name"]}')
        L.append('  end')
    L += ['```', '']
    n = 3
    for g, ts in groups.items():
        L += [f'## {n}. {g}', '', '```mermaid', 'erDiagram']
        gnames = {t['name'] for t in ts}
        rels = set()
        for t in ts:
            for c in t['cols']:
                p = parse(c)
                if p['fk'] and p['fk'] not in ('users',) or (p['fk']=='users' and t['name'] in ('mfa_factors','auth_sessions','devices','invites','members','staff','role_assignments','permission_overrides','permission_snapshots','notifications','device_operations')):
                    if not p['fk']: continue
                    if p['fk'] == 'churches' and g != 'Platform & organisation': continue  # tenant FK on every table: shown once (§1)
                    card = '||--o|' if p['uq'] else '||--o{'
                    rels.add(f'  {p["fk"]} {card} {t["name"]} : "{p["name"]}"')
        L += sorted(rels)
        for t in ts:
            L.append(f'  {t["name"]} {{')
            for c in t['cols']:
                p = parse(c)
                if p['name'] in ('created_by','updated_at','row_version'): continue
                key = 'PK' if p['pk'] else ('FK' if p['fk'] else ('UK' if p['uq'] else ''))
                typ = re.sub(r'[^\w]', '_', p['typ'])
                L.append(f'    {typ} {p["name"]}{(" "+key) if key else ""}')
            L.append('  }')
        L += ['```', '']
        for t in ts:
            L.append(f'- **{t["name"]}** — {t["desc"]}')
        L.append(''); n += 1
    L += [f'## {n}. Cross-domain rules', '',
     '| Rule | Enforcement |', '|---|---|',
     '| One active attendance per member per session (duplicate prevention across devices, D39) | partial unique index `attendance(session_id, member_id) WHERE status=\'active\'` |',
     '| One reward per source (no double earn) | partial unique `ledger_entries(church_id, source_type, source_id, member_id, item) WHERE kind=\'earn\'` |',
     '| Idempotent writes | `ledger_entries(church_id, idempotency_key)` unique; `device_operations.op_id` unique; `op_id` unique on domain rows created from operations |',
     '| Balance never negative | `wallet_balances.available >= 0` CHECK, updated in the same transaction as the ledger insert with `SELECT … FOR UPDATE` |',
     '| Annual cap 4000 tokens / withdrawal ≥ 1000 once per quarter | service-layer validation + `withdrawals` partial unique (one pending per member) + serializable check on `year_earned` |',
     '| Rule versions do not overlap at the same level (D38) | exclusion constraint on `token_rule_versions` (scope, activity, daterange) for `status=\'active\'` |',
     '| One open room per code (D73) | partial unique `live_rooms(code) WHERE closed_at IS NULL`; codes generated server-side, 6 digits, not reused for 24 h |',
     '| One answer per member per question in TOKEN Live | unique `live_answers(live_competition_id, member_id, question_index)` |',
     '| Tenant isolation (D68) | `church_id` on every tenant row + composite FKs + RLS + API scope guard + automated cross-tenant tests |',
     '| Audit is tamper-evident | `audit_log.hash = sha256(prev_hash ‖ row)`; nightly chain verification job |', '']
    open(OUT+'DATABASE_ERD.md','w').write('\n'.join(L))

    # ---------- Dictionary ----------
    D = ['# TOKEN — Database Data Dictionary', '',
     '> Version 0.17.0 · Generated from `tools/production/schema.py`. Every table and column with type, required flag, constraints and meaning.',
     '> Legend: **PK** primary key · **NN** required (NOT NULL) · **UQ** unique · **FK→t** foreign key · **ENC** encrypted at application level · **PII** personal data · **MINOR** child data.', '',
     '## Validation conventions', '',
     '- Text fields: trimmed, Unicode NFC, Arabic normalised for search (أ/إ/آ→ا، ة→ه، ى→ي، tatweel and diacritics removed — same `normalizeAr` as the prototype). Names 2–80 chars; notes ≤ 2000 chars; reasons ≥ 3 chars.',
     '- Phone numbers: E.164 after normalisation (`+20…` for Egypt); stored encrypted; a blind index (HMAC) column is added where lookup is needed.',
     '- `username`: 3–32 chars `[a-z0-9._]`, unique on the platform, case-insensitive.',
     '- Dates are stored in UTC (`timestamptz`); business days are computed in the church time zone (Africa/Cairo by default). `date` columns are local calendar dates.',
     '- JSONB columns are validated against versioned JSON Schemas in `contracts/json-schema/` before insert/update.',
     '- Enumerations are CHECK constraints (listed) so that a new value needs a migration and review.', '',
     '## Table index', '', '| # | Table | Domain | Tenant | Append-only | Columns |', '|---|---|---|---|---|---|']
    for i, t in enumerate(T, 1):
        D.append(f'| {i} | [`{t["name"]}`](#{t["name"].replace("_","_")}) | {t["group"]} | {"yes" if t["tenant"] else "platform"} | {"yes" if t["append_only"] else ""} | {len(t["cols"])} |')
    D.append('')
    for g, ts in groups.items():
        D += [f'## {g}', '']
        for t in ts:
            D += [f'### {t["name"]}', '', t['desc'], '', '| Column | Type | Req | Key / constraint | Default | Flags | Description |', '|---|---|---|---|---|---|---|']
            for c in t['cols']:
                p = parse(c)
                key = ' '.join(x for x in ['PK' if p['pk'] else '', 'UQ' if p['uq'] else '', ('FK→'+p['fk']) if p['fk'] else '', ('CHECK '+p['ck'].replace('|','\\|')) if p['ck'] else ''] if x)
                D.append(f'| `{p["name"]}` | {p["typ"]} | {"✓" if p["nn"] else ""} | {key} | {p["df"]} | {" ".join(p["tags"])} | {p["desc"].replace("|","\\|")} |')
            D.append('')
            if t['uniques']: D.append('**Unique:** ' + '; '.join(f'`({u})`' for u in t['uniques']) + '  ')
            if t['indexes']: D.append('**Indexes:** ' + '; '.join(f'`({x})`' for x in t['indexes']) + '  ')
            if t['notes']: D.append('**Notes:** ' + t['notes'])
            D.append('')
    D += ['## Retention summary (see SECURITY_ARCHITECTURE.md §9)', '',
     '| Data | Retention | On account closure |', '|---|---|---|',
     '| ledger_entries, withdrawals, payments, bookings | 7 years (financial record) | kept, member pseudonymised (name → «مخدوم مغلق #id») |',
     '| attendance, attempts, live_results | 3 years after graduation/closure | aggregated then pseudonymised |',
     '| followups, pastoral_visits, addresses, guardian phones | while active + 1 year | deleted (addresses, phones) / pseudonymised (notes kept only if legal hold) |',
     '| audit_log, security_events, consent_events | 7 years | kept (actor ids, no free-text PII) |',
     '| device_operations, change_feed | 180 days (after successful sync) | deleted |',
     '| files (photos) | until consent withdrawn or closure | deleted from R2 within 30 days |',
     '| import_rows | 90 days after an import is applied | deleted |', '']
    open(OUT+'DATABASE_DICTIONARY.md','w').write('\n'.join(D))
    cols = sum(len(t['cols']) for t in T)
    print(len(T), 'tables', cols, 'columns', len(groups), 'groups')

if __name__ == '__main__':
    main()

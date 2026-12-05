# TOKEN — prototype source

React 19 + TypeScript + Vite. The build produces **one self-contained file**, `dist/index.html`
(`vite-plugin-singlefile`), which is published to GitHub Pages and to the Claude artifact.

```bash
npm ci                                   # exact versions from package-lock.json
npm run dev                              # local dev server
npx tsc -p tsconfig.app.json --noEmit    # type check
npm run build                            # → dist/index.html
```

## Layout

| Path | Contents |
|---|---|
| `src/engine/` | Pure domain engines, no React: `authz.ts` (central resource-aware authorization), `perm.ts` (permission catalogue, roles, routes), `rules.ts` (token rules, wallet, caps), `tokrules.ts` (versioned rule engine, precedence, conflicts), `fin.ts` (unified financial correction), `live.ts` (TOKEN Live timing and grading), `smartcomp.ts` (question contracts, quality check, teams, assistant simulation), `comp.ts`, `exc.ts`, `org.ts`, `plans.ts`, `datafix.ts`, `map.ts` |
| `src/store*.ts(x)` | State, actions and migrations. Every action re-checks permissions with the actual resource. `store.tsx` holds the storage key (`token-demo-v10`) and the migration chain from older saved data |
| `src/screens/` | Screens by area (member, servant, admin, roles, accounts, live, comp, smart, ops, …) |
| `src/data/seed.ts` | Fictional demonstration data (one church, several families) |

Everything runs in the browser. There is no backend, no real authentication and no real external integration.
See `../docs/PRODUCTION_ARCHITECTURE.md` for the production plan and `../test/README.md` for the tests.

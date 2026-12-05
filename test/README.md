# TOKEN prototype — automated tests

End-to-end and domain tests run in a real browser (Playwright, Chromium) against the **built single-file app** (`../app/dist/index.html`), the same file published to GitHub Pages and the Claude artifact.

```bash
cd app && npm ci && npm run build      # produces app/dist/index.html
cd ../test
pip install -r requirements.txt && python3 -m playwright install chromium
python3 run_all.py                     # all suites, one line each; logs in test/out/
python3 run_all.py accept_v11          # one suite
```

Environment overrides: `TOKEN_BUILD` (another build file), `CHROME` (browser binary), `TOKEN_OUT` (output folder).

| Suite | What it covers |
|---|---|
| `smoke.py` | every role signs in; main screens render without page errors |
| `routes.py` | every route for every role; access refusals |
| `flows.py`, `edge.py`, `images.py` | user flows, validation edge cases, images/branding |
| `accept.py` | 0.5–0.6 acceptance incl. migration from the 0.5.0 build in `fixtures/v050.html` |
| `accept_comp.py` | daily competition |
| `accept_exc.py` | member exceptions and booking eligibility |
| `accept_org.py` | structures, registration approval, attendance correction |
| `accept_pa.py` | individual permissions, sessions, versioned rules, settlement authority |
| `accept_live.py` | competition centre and TOKEN Live |
| `accept_cd.py` | reading plans, pastoral review, addresses, data centre, accounts, exports, notifications, updates |
| `accept_v11.py` | 0.11 audit fixes and enhancements (sections 161–195) |

`[UI]` checks drive the interface; `[LOGIC]` checks call the real engine code inside the page (`window.__token*` hooks) or inspect saved state.
Images in `img/` are synthetic (generated shapes); all people and data are fictional.

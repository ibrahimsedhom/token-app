"""Run every TOKEN prototype suite against the built single-file app and print one line per suite.
Usage:  python3 run_all.py            (all suites)
        python3 run_all.py accept_pa  (selected suites)"""
import subprocess, sys, pathlib, time
SUITES = ['smoke', 'routes', 'flows', 'edge', 'images', 'accept', 'accept_comp', 'accept_exc', 'accept_org', 'accept_pa', 'accept_live', 'accept_cd', 'accept_v11', 'accept_v12', 'accept_v13', 'accept_v14', 'accept_v141', 'accept_v15', 'accept_v16', 'accept_v161']
here = pathlib.Path(__file__).resolve().parent
sel = [s for s in (sys.argv[1:] or SUITES) if (here / f'{s}.py').exists()]
(here / 'out').mkdir(exist_ok=True)
failed = False
for s in sel:
    t0 = time.time()
    r = subprocess.run([sys.executable, str(here / f'{s}.py')], capture_output=True, text=True, cwd=here)
    (here / 'out' / f'{s}.log').write_text(r.stdout + r.stderr, encoding='utf-8')
    last = (r.stdout.strip().splitlines() or ['(no output)'])[-1]
    bad = r.returncode != 0 or ' 0 failed' not in last and 'NO ERRORS' not in last and 'ERRORS []' not in last
    failed |= bad
    print(f"{'FAIL' if bad else 'ok  '} {s:12s} {last}  ({time.time() - t0:.0f}s)", flush=True)
    if bad and r.stderr.strip():  # diagnostics only: show where a suite stopped (the full log is in out/)
        for ln in r.stderr.strip().splitlines()[-8:]: print('       ' + ln[:300], flush=True)
sys.exit(1 if failed else 0)

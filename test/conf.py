"""Shared paths for the TOKEN prototype test suites.
Override with environment variables:
  TOKEN_BUILD  path to the built single-file app (default: ../app/dist/index.html)
  CHROME       path to a Chrome/Chromium binary (default: Playwright's bundled Chromium)
  TOKEN_OUT    folder for screenshots and logs (default: ./out/)"""
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent
BUILD_FILE = os.environ.get('TOKEN_BUILD', str(HERE.parent / 'app' / 'dist' / 'index.html'))
BUILD_URL = pathlib.Path(BUILD_FILE).resolve().as_uri()
OLD_URL = (HERE / 'fixtures' / 'v050.html').as_uri()      # 0.5.0 build, used for the data-migration test
IMG_DIR = str(HERE / 'img') + os.sep                     # synthetic images (no real photos)
OUT_DIR = os.environ.get('TOKEN_OUT', str(HERE / 'out')) + os.sep
os.makedirs(OUT_DIR, exist_ok=True)
_chrome = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
CHROME = {'executable_path': _chrome} if _chrome else {}

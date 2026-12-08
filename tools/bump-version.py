#!/usr/bin/env python3
"""Give every script a fresh ?v= tag so browsers don't mix cached old files
with new ones after a deploy (GitHub Pages lets browsers cache for 10 min).

Run before committing a release:  python3 tools/bump-version.py
"""
import json
import pathlib
import re
import time

root = pathlib.Path(__file__).resolve().parent.parent
version = time.strftime('%Y%m%d%H%M')
files = sorted(p.relative_to(root).as_posix() for p in (root / 'js').rglob('*.js') if p.name != 'dev-sheet.js')
imports = {f'./{f}': f'./{f}?v={version}' for f in files}
block = ('<script type="importmap">\n'
         + json.dumps({'imports': imports}, indent=2)
         + '\n  </script>')

index = root / 'index.html'
html = index.read_text()
html = re.sub(r'<script type="importmap">.*?</script>', block, html, flags=re.S)
if '<script type="importmap">' not in html:
    html = html.replace('  <script type="module"', '  ' + block + '\n  <script type="module"', 1)
html = re.sub(r'src="js/main\.js(\?v=[^"]*)?"', f'src="js/main.js?v={version}"', html)
index.write_text(html)
print(f'version {version}, {len(files)} scripts')

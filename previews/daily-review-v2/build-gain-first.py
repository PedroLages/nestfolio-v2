"""Package the editable gain-first phone prototype as a single offline HTML file."""

import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
LOGOS = ROOT / '../../docs/design/style-guide/assets/Instruments'


def data_url(path, media_type):
    encoded = base64.b64encode(path.read_bytes()).decode('ascii')
    return f'data:{media_type};base64,{encoded}'


fixtures = (ROOT / '../daily-review/fixtures.js').read_text()
app = (ROOT / 'app.js').read_text()
css = (ROOT / 'styles.css').read_text()
for font in ('../dashboard/assets/inter.woff2', 'assets/instrument-serif.woff2'):
    css = css.replace(f'url("{font}")', f'url("{data_url(ROOT / font, "font/woff2")}")')

assets = {}
for name in sorted(set(re.findall(r'\bimage: "([^"]+)"', fixtures))):
    media_type = 'image/svg+xml' if name.endswith('.svg') else 'image/png'
    assets[name] = data_url(LOGOS / name, media_type)

html = (ROOT / 'index.html').read_text().replace('<html lang="en">', '<html lang="en" data-hierarchy="gain">')
html = html.replace('<link rel="stylesheet" href="styles.css">', f'<style>{css}</style>')
html = html.replace('  <script defer src="../daily-review/fixtures.js"></script>\n', '')
html = html.replace('  <script defer src="app.js"></script>\n', '')
scripts = f'<script>window.NESTFOLIO_ASSET_DATA={json.dumps(assets)};</script>\n<script>{fixtures}</script>\n<script>{app}</script>'
(ROOT / 'gain-first.html').write_text(html.replace('</body>', f'{scripts}\n</body>'))

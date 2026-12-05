#!/usr/bin/env python3
"""themeify.py IN OUT — turn the light Main board into one that switches theme at runtime.

Every colour that todark.py would swap becomes a CSS variable (--p-xxxxxx on the page,
--h-xxxxxx inside the statement panel), defined twice in <helmet>: light values on .nf,
dark values on .nf[data-theme="dark"]. Dark values come from todark.py's own maps, so the
dark theme stays identical to the old generated MainDark board."""
import re, sys, importlib.util, os

spec = importlib.util.spec_from_file_location('todark_maps', os.path.join(os.path.dirname(__file__), 'todark.py'))
# todark.py runs on import, so lift only its two dicts out of the source
src_td = open(spec.origin).read()
ns = {}
exec(src_td.split('TOK = ')[0].split('import re, sys')[1], ns)
PAGE, HERO = ns['PAGE'], ns['HERO']

TOK = re.compile(r"#[0-9A-Fa-f]{6}\b|rgba\(242,243,239,\.(?:86|94)\)")
used = {}  # var name -> (light, dark)

def vname(pre, tok):
    if tok.startswith('#'):
        return f'--{pre}-{tok[1:].lower()}'
    return f'--{pre}-glass{tok[-3:-1]}'

def sub(line, m, pre):
    def r(t):
        tok = t.group(0)
        key = tok.upper() if tok.startswith('#') else tok
        if key not in m:
            return tok
        n = vname(pre, key)
        used[n] = (key, m[key])
        return f'var({n})'
    return TOK.sub(r, line)

SVG_ATTR = re.compile(r'\s(fill|stroke)="(#[0-9A-Fa-f]{6})"')

def svg_attrs(line, m, pre):
    """fill/stroke presentation attributes can't hold var(): move them into the element's style."""
    def fix_tag(tm):
        tag = tm.group(0)
        props = []
        def take(am):
            hexv = am.group(2).upper()
            if hexv not in m:
                return am.group(0)
            props.append(f'{am.group(1)}: {sub(hexv, m, pre)}')
            return ''
        tag2 = SVG_ATTR.sub(take, tag)
        if not props:
            return tag
        if ' style="' in tag2:
            return tag2.replace(' style="', ' style="' + '; '.join(props) + '; ', 1)
        return re.sub(r'(/?>)$', ' style="' + '; '.join(props) + '"' + r'\1', tag2, count=1)
    return re.sub(r'<(?:path|rect|circle|line|polyline|polygon|svg|g)\b[^>]*>', fix_tag, line)

src = open(sys.argv[1]).read().split('\n')
out, depth, in_hero, in_script = [], 0, False, False
for ln in src:
    if 'data-dc-script' in ln:
        in_script = True
    if '<section id="nf-hero"' in ln:
        in_hero, depth = True, 0
    hero = in_hero or ln.rstrip().endswith('/*hero*/')
    m, pre = (HERO, 'h') if hero else (PAGE, 'p')
    if ln == 'body{margin:0;background:#F2F3EF}':
        ln = ('body{margin:0;background:#F2F3EF}\n'
              'body:has(.nf[data-theme="dark"]){background:#0E1013;color-scheme:dark}\n'
              '@@VARS@@')
    elif ln == 'a{color:#0E1013}a:hover{color:#3D424A}':
        ln = sub(ln, PAGE, 'p')
    elif '<img src="{{' in ln:
        pass  # logo chips stay white in both themes
    elif in_script:
        ln = sub(ln, m, pre)
    else:
        ln = svg_attrs(ln, m, pre)
        ln = sub(ln, m, pre)
    # extras todark.py applied to the dark board, now driven by variables
    ln = ln.replace('background: var(--h-0e1013); color: #F4F5F1; border-radius: 24px',
                    'background: var(--h-0e1013); color: #F4F5F1; box-shadow: var(--h-panel); border-radius: 24px')
    ln = ln.replace('fill-opacity=".14" style="fill: var(--p-0a7a52)"', 'style="fill: var(--p-0a7a52); fill-opacity: var(--p-area)"')
    ln = ln.replace('font: inherit; background: transparent; width: 100%', 'font: inherit; color: inherit; background: transparent; width: 100%')
    if in_hero:
        depth += ln.count('<section') - ln.count('</section>')
        if depth <= 0:
            in_hero = False
    out.append(ln)

used['--h-panel'] = ('none', 'inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px #343A43')
used['--p-area'] = ('.14', '.16')
light = ';'.join(f'{k}:{v[0]}' for k, v in sorted(used.items()))
dark = ';'.join(f'{k}:{v[1]}' for k, v in sorted(used.items()))
vars_css = f'.nf{{{light}}}\n.nf[data-theme="dark"]{{{dark}}}'
res = '\n'.join(out).replace('@@VARS@@', vars_css)
open(sys.argv[2], 'w').write(res)
print(len(used), 'variables', file=sys.stderr)

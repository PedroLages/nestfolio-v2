#!/usr/bin/env python3
"""Rebuilt from the Main/MainDark pair (v1796439584-75e9). Usage: todark.py IN OUT"""
import re, sys
PAGE = {'#0A7A52':'#3ECF8E','#0E1013':'#F4F5F1','#1A1D22':'#2A2F36','#1C1F25':'#14171B','#2A2E35':'#343A43',
 '#2E333B':'#3E4550','#3D424A':'#D5D8DD','#5436E8':'#8B78FF','#5B616B':'#A9AEB6','#B8300A':'#FF5E45',
 '#CFE8DB':'#1F4537','#E3E5DF':'#2A2E35','#E3F3EA':'#17342A','#EEF0EA':'#23272E','#F2F3EF':'#0E1013',
 '#F7F8F5':'#1C1F25','#FFFFFF':'#16191E','rgba(242,243,239,.86)':'rgba(14,16,19,.86)','rgba(242,243,239,.94)':'rgba(14,16,19,.94)',
 # calendar (added this session)
'#9AA0A8':'#5E646D','#FBEEE9':'#3A2119','#F0F1EC':'#191C21'}
HERO = {'#0E1013':'#20242A','#1A1D22':'#2A2F36','#1C1F25':'#14171B','#2A2E35':'#343A43','#2E333B':'#3E4550',
 '#5B616B':'#6B717B','#262A31':'#353B44'}
TOK = re.compile(r"#[0-9A-Fa-f]{6}\b|rgba\(242,243,239,\.(?:86|94)\)")
def sub(line, m):
    return TOK.sub(lambda t: m.get(t.group(0).upper() if t.group(0).startswith('#') else t.group(0), t.group(0)), line)
src = open(sys.argv[1]).read().split('\n')
out, depth, in_hero = [], 0, False
for ln in src:
    if '<section id="nf-hero"' in ln: in_hero, depth = True, 0
    if ln.startswith('<title>'): ln = ln.replace('</title>', ' · dark</title>')
    elif ln == 'body{margin:0;background:#F2F3EF}': out.append(':root{color-scheme:dark}'); ln = 'body{margin:0;background:#0E1013}'
    elif ln == 'a{color:#0E1013}a:hover{color:#3D424A}': ln = 'a{color:#F4F5F1}a:hover{color:#D5D8DD}'
    elif '<img src="{{' in ln: pass  # logo chips stay white in both themes
    elif in_hero or ln.rstrip().endswith('/*hero*/'): ln = sub(ln, HERO)
    else: ln = sub(ln, PAGE).replace('theme="light"', 'theme="dark"')
    ln = ln.replace('background: #20242A; color: #F4F5F1; border-radius: 22px', 'background: #20242A; color: #F4F5F1; box-shadow: inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px #343A43; border-radius: 22px')
    ln = ln.replace('background: #20242A; color: #F4F5F1; border-radius: 24px', 'background: #20242A; color: #F4F5F1; box-shadow: inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px #343A43; border-radius: 24px')
    ln = ln.replace('fill="#3ECF8E" fill-opacity=".14"', 'fill="#3ECF8E" fill-opacity=".16"')
    ln = ln.replace('font: inherit; background: transparent; width: 100%', 'font: inherit; color: inherit; background: transparent; width: 100%')
    if in_hero:
        depth += ln.count('<section') - ln.count('</section>')
        if depth <= 0: in_hero = False
    out.append(ln)
open(sys.argv[2], 'w').write('\n'.join(out))

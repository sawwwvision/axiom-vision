#!/usr/bin/env python3
"""m19: 文字化けと猫を外す（オーナー 2026-12-17「文字化けと猫やっぱいらんわ」）。FLOW カードは残す。
今の index.html に直接当てる。m18 の FUN・FLOW ブロックを、文字化け・猫を除いた js/m18_fun.js・m18_ui.js・m18.css で置き換える。
"""
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
J = ROOT / 'tools/migrate/js'
s = P.read_text(encoding='utf-8')
if 'const axiomFun=' not in s:
    raise SystemExit('m19: already applied')
def swap(start, end, new, label):
    global s
    a = s.index(start); b = s.index(end, a) + len(end)
    s = s[:a] + new.strip('\n') + s[b:]
swap('/* ===== FUN・FLOW (m18) ===== */', '/* ===== /FUN・FLOW ===== */', (J / 'm18_fun.js').read_text(encoding='utf-8'), 'core')
swap('/* ===== UI FUN・FLOW (m18) ===== */', '/* ===== /UI FUN・FLOW ===== */', (J / 'm18_ui.js').read_text(encoding='utf-8'), 'ui')
s = s.replace('if(window.axiomFun)axiomFun.gl(scene);', '')
s = re.sub(r"\.avFunRow\{[^\n]*\n|\.avFunSeg\{[^\n]*\n|#avFun \.avMacro[^\n]*\n", '', s)
if 'axiomFun' in s:
    raise SystemExit('m19: axiomFun still referenced')
P.write_text(s, encoding='utf-8')
print('m19: FUN removed (FLOW kept)')

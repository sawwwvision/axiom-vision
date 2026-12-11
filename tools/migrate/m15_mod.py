#!/usr/bin/env python3
"""m15: AUTO MOD — 作ったパラメーターを音で自動に動かす・自然音は柔らかく（2.5.0-dev）。

オーナー 2026-12-11：全体が揺れるエフェクトで反応していることが多い。作ったパラメーターを自動で音に反応させ、
いろいろなエフェクトで音に反応した方が面白い。自然音・柔らかい音の時は柔らかな色で、チカチカしない映像に。
- val() に音の変調を足す（つまみの位置＝基準はそのまま、描画だけが動く）。
- PULSE の打撃演出の強さに「やわらかさ」の倍率、残像に変調を足す。
- LUMEN の AUTO 配色に柔らかい系統（MIST / MOSS / DAWN / SEA GLASS）を追加（m13 側）。
- UI：AUTO MOD / 音で動かす カード（LINES の前）。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm15 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'const axiomMod=' in s:
    raise SystemExit('m15: already applied')
J = ROOT / 'tools/migrate/js'
rep("const val=id=>+$(id).value/100,",
    "const val=id=>{const e=$(id),v=+e.value/100,m=window.axiomMod&&axiomMod.off[id];return m?Math.max(+e.min/100,Math.min(+e.max/100,v+m)):v},", 'val')
rep("function effects(d,dt){const I=P.on?P.impact:0,",
    "function effects(d,dt){const I=P.on?P.impact*(window.axiomMod?axiomMod.punchScale():1):0,", 'punch')
rep("if(kh>.6&&T-lastFlash>.34){lastFlash=T;flashEnv=.28*kh*Math.min(1.4,I)}",
    "const fg=window.axiomMod?axiomMod.flashGate():1;if(kh>.6&&T-lastFlash>.34&&fg>0){lastFlash=T;flashEnv=.28*kh*Math.min(1.4,I)*fg}", 'flash gate')
rep("if(d.snareHit>.75&&I>.5)glitchEnv=Math.max(glitchEnv,d.snareHit*Math.min(1.2,I));",
    "if(d.snareHit>.75&&I>.5&&fg>.5)glitchEnv=Math.max(glitchEnv,d.snareHit*Math.min(1.2,I)*fg);", 'glitch gate')
rep("trails:P.on?Math.min(.95,P.trails*(.85+.2*d.energyEnv)):0",
    "trails:P.on?Math.max(0,Math.min(.95,P.trails*(.85+.2*d.energyEnv)+(window.axiomMod?axiomMod.out.trails+.2*axiomMod.soft():0))):0", 'trails')
rep('</style><main>', (J / 'm15_ui.css').read_text(encoding='utf-8') + '</style><main>', 'css')
rep('/* ===== UI 2.4 (m07) ===== */', (J / 'm15_mod.js').read_text(encoding='utf-8') + '\n/* ===== UI 2.4 (m07) ===== */', 'core')
rep('/* ===== /UI LINES ===== */', '/* ===== /UI LINES ===== */\n' + (J / 'm15_ui.js').read_text(encoding='utf-8'), 'ui')
P.write_text(s, encoding='utf-8')
print('m15: AUTO MOD applied')

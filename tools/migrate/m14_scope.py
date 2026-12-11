#!/usr/bin/env python3
"""m14: LINES — オシロスコープとリサージュ図形（2.5.0-dev）。

オーナー 2026-12-11「リサージュ図形、オシロスコープ追加」。
従来の SCOPE（1 px の薄い線、明るさ 0 が既定）を作り直す：
- 形式：リサージュ（音の高さの 1/4 周期だけずらした位相図。単音は楕円・和音は回る輪）、ステレオ XY（左右のゴニオメーター）、
  オシロ（前の画と最も重なるゼロ交差で同期して波形が止まって見える）、円形オシロ、オシロ＋リサージュ。
- 自動ゲイン（小さい音でも画面いっぱい）、残光（蛍光体のように尾を引く）、太さ、大きさ、キックで太く明るく、スネアで回る。
- GPU では線を HDR の場面に足してから LUMEN の発光・トーンマップを通す（線が光る）。「線を主役に」で形を暗くする。
- 線の色は LOOK の配色に従う。リールのオフライン書き出しでも同じ（clock から計算）。
- UI：LINES / オシロ・リサージュ カード（LOOK の前）。キー L で表示と形式の切り替え。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm14 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'axiomScope' in s:
    raise SystemExit('m14: already applied')
J = ROOT / 'tools/migrate/js'
rep("function scope(){ctx.clearRect(0,0,s.width,s.height);",
    "function scope(){ctx.clearRect(0,0,s.width,s.height);if(window.axiomScope&&axiomScope.overlay(ctx,s))return;", 'scope')
rep("function end(){if(!active)return;wasActive=true;frames++;const f=axiomPulse",
    "function end(){if(!active)return;if(window.axiomScope)axiomScope.gl(scene,axiomLumen.params.on&&half);wasActive=true;frames++;const f=axiomPulse", 'lumen hook')
rep('<option value="0">Phase portrait</option><option value="1">Stereo XY</option><option value="2">Waveform</option>',
    '<option value="0">リサージュ</option><option value="1">ステレオ XY</option><option value="2">オシロ</option><option value="3">円形</option><option value="4">オシロ＋リサージュ</option>', 'modes')
rep('</style><main>', (J / 'm14_ui.css').read_text(encoding='utf-8') + '</style><main>', 'css')
core = (J / 'm14_scope.js').read_text(encoding='utf-8')
core += "axiomOffline.init=(base=>function(...a){axiomScope.reset();return base.apply(this,a)})(axiomOffline.init);\n"
rep('/* ===== UI 2.4 (m07) ===== */', core + '\n/* ===== UI 2.4 (m07) ===== */', 'core')
rep('/* ===== /UI LOOK ===== */', '/* ===== /UI LOOK ===== */\n' + (J / 'm14_ui.js').read_text(encoding='utf-8'), 'ui')
P.write_text(s, encoding='utf-8')
print('m14: LINES applied')

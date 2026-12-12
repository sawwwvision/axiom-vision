#!/usr/bin/env python3
"""m17: FX — 中央の光を自由に・光のリバーブとディレイ・抽象↔具体・各つまみを音で動かす（2.5.0-dev）。

オーナー 2026-12-12：真ん中の大きい光の雰囲気が気に食わない。SHAPE・LINES・LOOK・PULSE のパラメーターを音で自動に。
ヌルッと、抽象から具体へ、光のリバーブ感・ディレイ感、エフェクト類も自由に調節でき、見飽きないように。
真ん中の光も、すぐに姿形・存在の有無を変えて自由に調整できるように。
- 中央の光（m16 の光のたまりを拡張）：形 円・輪・帯・散らばる・なし＋AUTO、存在 0〜100%。
- 光のリバーブ／ディレイは LUMEN の合成（m13）で、ここでは設定と UI。
- AUTO MOD（m15）の割り当て先に、動き・変化・線の太さ／大きさ／残光・衝撃・リバーブ・ディレイ・抽象↔具体・中央の光を追加、
  割り当ては 7 本、入れ替えは 2.5 秒で溶け合う。各つまみに、音で動いている位置を白い点で表示。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm17 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'const axiomFX=' in s:
    raise SystemExit('m17: already applied')
J = ROOT / 'tools/migrate/js'
rep('</style><main>', (J / 'm17.css').read_text(encoding='utf-8') + '</style><main>', 'css')
rep('/* ===== UI 2.4 (m07) ===== */', (J / 'm17_fx.js').read_text(encoding='utf-8') + '\n/* ===== UI 2.4 (m07) ===== */', 'core')
rep('/* ===== /UI DREAM ===== */', '/* ===== /UI DREAM ===== */\n' + (J / 'm17_ui.js').read_text(encoding='utf-8'), 'ui')
P.write_text(s, encoding='utf-8')
print('m17: FX applied')

#!/usr/bin/env python3
"""m18: FUN・FLOW — 文字化けと猫の面白エフェクト、自動の流れ（フロー）に入れるものを全部選べる表（2.5.0-dev）。

オーナー 2026-12-12「文字化け / 猫 / 面白エフェクトとして追加 / これはフローに入れるか入れないか選べるようにする / てか全部選べたら良いね」。
- 文字化け：画面を化けた文字（UTF-8 を Shift_JIS で読んだような字）で描き直す。明るい所ほど濃い字、スネアとハットで字が入れ替わり行がずれる。
- 猫：光の猫のシルエット。中は明るく外は暗く、縁が光る。目はキックで光りまばたきする。しっぽは低音、耳はハット。
- 各エフェクトは 切／常に／流れで。流れで＝8 小節ごとに時々 2〜4 小節だけ現れて、ヌルッと消える。
- FLOW カード：テンプレート（DIRECTOR）・面白エフェクト・中央の光の形・配色（LOOK AUTO）・音で動かすつまみ（AUTO MOD）を、それぞれ流れに入れる／外す。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm18 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'const axiomFun=' in s:
    raise SystemExit('m18: already applied')
J = ROOT / 'tools/migrate/js'
rep('</style><main>', (J / 'm18.css').read_text(encoding='utf-8') + '</style><main>', 'css')
rep('/* ===== UI 2.4 (m07) ===== */', (J / 'm18_fun.js').read_text(encoding='utf-8') + '\n/* ===== UI 2.4 (m07) ===== */', 'core')
rep('/* ===== /UI FX ===== */', '/* ===== /UI FX ===== */\n' + (J / 'm18_ui.js').read_text(encoding='utf-8'), 'ui')
rep("if(window.axiomScope)axiomScope.gl(scene,axiomLumen.params.on&&half);",
    "if(window.axiomScope)axiomScope.gl(scene,axiomLumen.params.on&&half);if(window.axiomFun)axiomFun.gl(scene);", 'lumen hook')
# DIRECTOR：流れから外したテンプレートは選ばない
rep("*(intel.section==='解放'&&density[j]<.5?1.6:1)});",
    "*(intel.section==='解放'&&density[j]<.5?1.6:1)*(window.axiomFlow&&!axiomFlow.ok('form',j)?0:1)});", 'choose weight')
rep("return (a+1)%names.length}",
    "for(let k=1;k<names.length;k++){const j=(a+k)%names.length;if(!window.axiomFlow||axiomFlow.ok('form',j))return j}return a}", 'choose fallback')
P.write_text(s, encoding='utf-8')
print('m18: FUN・FLOW applied')

#!/usr/bin/env python3
"""m18: FUN・FLOW — 文字化けと猫の面白エフェクト、自動の流れ（フロー）に入れるものを全部選べる表（2.5.0-dev）。

オーナー 2026-12-12「文字化け / 猫 / 面白エフェクトとして追加 / これはフローに入れるか入れないか選べるようにする / てか全部選べたら良いね」。
- 文字化け：画面を化けた文字（UTF-8 を Shift_JIS で読んだような字）で描き直す。明るい所ほど濃い字、スネアとハットで字が入れ替わり行がずれる。
- 猫：光の猫のシルエット。中は明るく外は暗く、縁が光る。目はキックで光りまばたきする。しっぽは低音、耳はハット。
- 各エフェクトは 切／常に／流れで。流れで＝8 小節ごとに時々 2〜4 小節だけ現れて、ヌルッと消える。
- FLOW カード：テンプレート（DIRECTOR）・面白エフェクト・中央の光の形・配色（LOOK AUTO）・音で動かすつまみ（AUTO MOD）を、それぞれ流れに入れる／外す。

2026-12-17：main の index.html は直接編集されるようになったため、この移行は今の index.html に直接当てる（build.sh の再生成は使わない）。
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
# 自動で選ぶ所に「流れから外したものは選ばない」を足す
rep("const autoPick=()=>{const pool=autoSoft?SOFT:HARD;return pool[autoLook%pool.length]};",
    "const autoPick=()=>{let pool=autoSoft?SOFT:HARD;const f=pool.filter(L=>!window.axiomFlow||axiomFlow.ok('look',L.id));if(f.length)pool=f;return pool[autoLook%pool.length]};", 'look flow')
rep("tg=TARGETS.slice();", "tg=TARGETS.filter(t=>!window.axiomFlow||axiomFlow.ok('mod',t.id));", 'mod flow')
rep("function pickAuto(){const opts=SHAPES.map(s=>s.id).filter(x=>x!==autoShape);autoShape=",
    "function pickAuto(){const opts=SHAPES.map(s=>s.id).filter(x=>x!==autoShape&&(!window.axiomFlow||axiomFlow.ok('light',x)));if(!opts.length)return;autoShape=", 'light flow')
rep("return {snapshot,prepare,SHAPES,params:P,", "return {snapshot,prepare,SHAPES,next:pickAuto,current:()=>autoShape,params:P,", 'dream export')
P.write_text(s, encoding='utf-8')
print('m18: FUN・FLOW applied')

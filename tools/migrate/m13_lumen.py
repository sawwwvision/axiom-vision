#!/usr/bin/env python3
"""m13: LUMEN — 光と色・画面全体の音反応・小節で切る編集（2.5.0-dev）。

研究ノート（2026-12-11）の診断：23 エンジン中 17 が平均の明るさ 10% 未満、ほぼ青緑の 1 色、光る所と奥行きが無い。
オーナー：「音に反応するのは全体にして欲しい、今は映像の一部しか反応していない」。

- GPU：場面を RGBA16F に描き（hdrOut）、自動露出（画面の対数平均の明るさを 1×1 のテクスチャで追う）、多段の発光、
  ACES トーンマップ、場面の配色（影と光の色の 2 色、9 種＋AUTO）、周辺減光。打撃の演出（m10）もこの合成で描く。
- 全体反応：全エンジン共通で、音（低音・キック・スネア）で画面全体の座標を歪め（うねりと波紋）、露出と発光を脈打たせ、
  スネアで色相を少し回す。「全体反応」つまみ（0〜200%）。
- 編集：拍が取れている時（確かさ 45% 以上）、4 小節ごとにカメラのショット（寄り・引き・回転）、8 小節ごとに配色と形をカット。
- 波形（スコープ）の既定を 0 に（全場面に同じ楕円が重なっていた）。SHAPE の「波形」で戻せる。
- UI：LOOK / 光と色 カード（配色・全体反応・露出・発光・彩度・小節で切る）。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm13 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'axiomLumen' in s:
    raise SystemExit('m13: already applied')
J = ROOT / 'tools/migrate/js'
rep('uniform float materialDepth,optics;', 'uniform float materialDepth,optics,hdrOut;uniform vec2 audioWarp;', 'uniforms')
rep('p=rot(twist)*p*zoom+cameraPose.xy;',
    'p=rot(twist)*p*zoom+cameraPose.xy;{vec2 q=p*1.3;vec2 wv=vec2(fb(q+vec2(t*.21,0.)),fb(q+vec2(5.2,-t*.17)))-.5;float rr=length(p);p+=wv*audioWarp.x+(rr>1e-4?p/rr:vec2(0.))*audioWarp.y*sin(rr*7.-t*5.);}', 'warp')
rep('col=pow(clamp(col,0.,1.),vec3(.85));frag=vec4(col,1);', 'if(hdrOut>.5)col=max(col,0.);else col=pow(clamp(col,0.,1.),vec3(.85));frag=vec4(col,1);', 'hdr out')
rep("u(P,'optics',val('optics'));", "u(P,'optics',val('optics'));u(P,'hdrOut',window.lumenPost&&window.lumenPost.hdrFrame()?1:0);{const aw=window.lumenWarp?lumenWarp():[0,0];g.uniform2f(loc(P,'audioWarp'),aw[0],aw[1]);}", 'uniform set')
rep('id="scopelevel" type="range" min="0" max="100" value="22"', 'id="scopelevel" type="range" min="0" max="100" value="0"', 'scope default')
rep('</style><main>', (J / 'm13_ui.css').read_text(encoding='utf-8') + '</style><main>', 'css')
rep('/* ===== UI 2.4 (m07) ===== */', (J / 'm13_lumen.js').read_text(encoding='utf-8') + '\n/* ===== UI 2.4 (m07) ===== */', 'core')
rep('/* ===== /UI 2.5 ===== */', '/* ===== /UI 2.5 ===== */\n' + (J / 'm13_ui.js').read_text(encoding='utf-8'), 'ui')
P.write_text(s, encoding='utf-8')
print('m13: LUMEN applied')

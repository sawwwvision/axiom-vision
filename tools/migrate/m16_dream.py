#!/usr/bin/env python3
"""m16: DREAM — 幻想的で滑らかな移り変わり・中央の光・全画面・科学のテンプレート（2.5.0-dev）。

オーナー 2026-12-11：
- 全画面がうまくいかない → 要素の全画面が使えない／拒否された時は疑似全画面。全画面の間は画面の向きで 16:9 / 9:16、文字を隠す、✕ と Esc。
- 真ん中の丸い光がずっとある → 中央固定の明るさ exp(-.13r²) をやめ、漂って広がり集まる「光のたまり」に。
  キックの衝撃波・波紋もそこから。中央の物体は背景に溶けては現れる。
- カクカクだと AI 感 → 小節での形のハードカットをやめ（配色とカメラだけゆっくり）、盛り上がりで進み具合を飛ばさない、
  形の移り変わりを 70% の時間で溶け合うように（座標を流す）。カメラのショットは 1.6 秒、配色は 4 秒で移る。
- 構造色はいらない（画面では本物の構造色は出せない）→ 14 を「葉序」に差し替え。数学・生命・自然科学のテンプレートを追加：
  23 磁力線、24 水底の集光、25 オーロラ、26 珪藻。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit(f'm16 {label}: expected {count} match, got {n}')
    s = s.replace(old, new)


if 'const axiomDream=' in s:
    raise SystemExit('m16: already applied')
J = ROOT / 'tools/migrate/js'
glsl = (J / 'm16_science.glsl').read_text(encoding='utf-8')
glsl = '\n'.join(l for l in glsl.splitlines() if not l.startswith('//'))
# シェーダー
rep('uniform vec2 audioWarp;out vec4 frag;', 'uniform vec2 audioWarp;uniform vec3 pool;uniform vec4 lshape;uniform float emerge,melt,lamt,lang,clar;out vec4 frag;', 'uniforms')
rep('float rr=length(p);p+=wv*audioWarp.x+(rr>1e-4?p/rr:vec2(0.))*audioWarp.y*sin(rr*7.-t*5.);',
    'vec2 pc=p-pool.xy;float rr=length(pc);p+=wv*audioWarp.x+(rr>1e-4?pc/rr:vec2(0.))*audioWarp.y*sin(rr*7.-t*5.);', 'ripple center')
rep('float mask=fb(p*2.5+seed);', '{float tr=sin(m*PI);vec2 fl=vec2(fb(p*1.7+vec2(t*.05,seed)),fb(p*1.7+vec2(9.1,-t*.06)))-.5;p+=fl*(.12+.5*tr)*melt*(1.9-1.7*clar);}float mask=fb(p*2.5+seed);', 'melt')
rep('vec3 col=mix(relief(p,a,render(p,a,palA)),relief(p,b,render(p,b,palB)),blend);float v=exp(-.13*dot(p,p));',
    'vec3 col=mix(relief(p,a,render(p,a,palA))*presence(p,a),relief(p,b,render(p,b,palB))*presence(p,b),blend);vec2 sp=(gl_FragCoord.xy-res*.5)/res.y*2.-pool.xy;float v=lightField(sp);', 'pool')
rep('if(mode>=12&&mode<=14)return material(p,mode,pa);', 'if(mode==12||mode==13)return material(p,mode,pa);if(mode==14||mode>=23)return science(p,mode,pa);', 'dispatch')
rep('vec3 render(vec2 p,int mode,float pa){', glsl.replace('`', '') + '\nvec3 render(vec2 p,int mode,float pa){', 'science')
rep("{const aw=window.lumenWarp?lumenWarp():[0,0];g.uniform2f(loc(P,'audioWarp'),aw[0],aw[1]);}",
    "{const aw=window.lumenWarp?lumenWarp():[0,0];g.uniform2f(loc(P,'audioWarp'),aw[0],aw[1]);}{const d=window.axiomDream?axiomDream.frame():{pool:[0,0,.13],emerge:1,melt:0,shape:[1,0,0,0],lamt:0,lang:0,clarity:.5};g.uniform3f(loc(P,'pool'),d.pool[0],d.pool[1],d.pool[2]);u(P,'emerge',d.emerge);u(P,'melt',d.melt);g.uniform4f(loc(P,'lshape'),d.shape[0],d.shape[1],d.shape[2],d.shape[3]);u(P,'lamt',d.lamt);u(P,'lang',d.lang);u(P,'clar',d.clarity);}", 'uniform set')
# テンプレート
rep("'STRUCTURAL COLOR / 構造色'", "'PHYLLOTAXIS / 葉序'", 'name 14')
rep("'LIVING MEMBRANE / 生体膜'];", "'LIVING MEMBRANE / 生体膜','FIELD LINES / 磁力線','CAUSTICS / 水底の光','AURORA / オーロラ','DIATOM / 珪藻'];", 'names')
rep("const fam=[0,1,1,2,2,3,0,3,1,0,2,1,4,4,4,2,0,3,1,2,3,3,2],density=[.15,.55,.8,.7,.5,.9,.25,.9,.75,.35,.65,.55,.56,.35,.75,.78,.42,.68,.52,.7,.52,.48,.65];",
    "const fam=[0,1,1,2,2,3,0,3,1,0,2,1,4,4,2,2,0,3,1,2,3,3,2,1,4,0,2],density=[.15,.55,.8,.7,.5,.9,.25,.9,.75,.35,.65,.55,.56,.35,.7,.78,.42,.68,.52,.7,.52,.48,.65,.5,.6,.4,.7];", 'fam')
rep("MATTER / 物質',engines:[12,22,13,14,4,12]", "MATTER / 物質',engines:[12,22,13,24,4,12]", 'preset')
rep("[17,20,names.length]", "[17,20,23,names.length]", 'dna length', 2)
rep("const FAM={'波動':[1,6,11,16],'幾何':[5,8,17,20,21],'結晶・フラクタル':[2,7],'生命':[3,10,15,19,22],'流体・物質':[4,9,12],'光':[0,13,14],'位相':[18,17,21]};",
    "const FAM={'波動':[1,6,11,16,23],'幾何':[5,8,17,20,21],'結晶・フラクタル':[2,7,14],'生命':[3,10,15,19,22,14,26],'流体・物質':[4,9,12,24],'光':[0,13,24,25],'位相':[18,17,21,23]};", 'FAM')
# 滑らかさ
rep("if(auto&&!hold&&!selectedClip&&!rec){force=true;age=Math.max(age,duration*.58)}", "if(auto&&!hold&&!selectedClip&&!rec){force=true}", 'drop no jump')
rep("let m=auto?ease(clamp((age/duration-.50)/.50)):val('mix');", "let m=auto?ease(clamp((age/duration-.30)/.70)):val('mix');", 'long morph')
rep("age+=timing.wall*(force?3.5:", "age+=timing.wall*(force?2.2:", 'force speed')
# 全画面・UI
rep('</style><main>', (J / 'm16.css').read_text(encoding='utf-8') + '</style><main>', 'css')
rep('/* ===== UI 2.4 (m07) ===== */', (J / 'm16_dream.js').read_text(encoding='utf-8') + '\n/* ===== UI 2.4 (m07) ===== */', 'core')
rep('/* ===== /UI AUTO MOD ===== */', '/* ===== /UI AUTO MOD ===== */\n' + (J / 'm16_fs.js').read_text(encoding='utf-8') + (J / 'm16_ui.js').read_text(encoding='utf-8'), 'ui')
P.write_text(s, encoding='utf-8')
print('m16: DREAM applied')

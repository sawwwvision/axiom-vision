#!/usr/bin/env python3
"""m03: FLASH GUARD（光の点滅の抑制）を既定でオンにする。WCAG 2.3.1 の「1 秒に 3 回まで」を目安にした実装。

v1.5 以来「未実装」と記録されていた課題。従来の MOTION SOFTEN（τ=0.28 秒の指数平滑）は 3 Hz の全振幅の
明暗の繰り返しを 1/5.4 にしか弱めず、閾値（相対輝度の差 0.1）を下回らない。

仕組み
- 毎フレーム、描画結果（GPU/CPU のキャンバス）を 16×9 の格子に縮めて相対輝度（sRGB→線形、Rec.709 係数）を測る。
- 格子ごとに「相対輝度 0.1 以上の向きが逆の変化（暗い側 < 0.8）」を数え、画面の 10% 以上で同時に起きた変化を
  1 回の遷移とする。赤の飽和（R/(R+G+B) ≥ 0.8）の変化も同じく数える。
- 直近 1 秒の遷移が 4 回（＝点滅 2 回）に達したら、出力の平滑の時定数を 0.8 秒に上げる（3 Hz の明暗を 1/15 に弱める）。
  2 秒間新しい遷移がなければ戻す。MOTION SOFTEN がオフでも、作動中は平滑を掛ける。
- プレビューとライブ録画（output20）に効く。オフライン書き出し（axiomOffline）・リプレイには未適用（残課題）。
- 医学的な安全性を保証するものではない。FLASH GUARD はオフにできる（オフの時は表示で警告）。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm03 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'flashGuard' in s:
    raise SystemExit('m03: already applied')

GUARD = r'''/* ===== FLASH GUARD (m03) ===== */
const flashGuard=(()=>{const GW=16,GH=9,cv=document.createElement('canvas');cv.width=GW;cv.height=GH;const q=cv.getContext('2d',{willReadFrequently:true});
 const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};const LUT=new Float32Array(256).map((_,i)=>lin(i));
 const ext=new Float32Array(GW*GH),dir=new Int8Array(GW*GH),red=new Uint8Array(GW*GH);let ready=false,events=[],engagedUntil=0,on=true,stats={transitions:0,engagedMs:0,maxPerSec:0,engages:0};
 function measure(src,now){q.drawImage(src,0,0,GW,GH);const d=q.getImageData(0,0,GW,GH).data;let changed=0,n=GW*GH;
  for(let i=0;i<n;i++){const R=LUT[d[i*4]],G=LUT[d[i*4+1]],B=LUT[d[i*4+2]],L=.2126*R+.7152*G+.0722*B,sum=d[i*4]+d[i*4+1]+d[i*4+2],isRed=sum>60&&d[i*4]/sum>=.8?1:0;
   if(!ready){ext[i]=L;dir[i]=0;red[i]=isRed;continue}
   const dl=L-ext[i],dark=Math.min(L,ext[i]);
   if((Math.abs(dl)>=.1&&dark<.8)||(isRed!==red[i])){const sgn=dl>0?1:-1;if(dir[i]!==sgn||isRed!==red[i])changed++;dir[i]=sgn;ext[i]=L;red[i]=isRed}
   else if((dir[i]>0&&L>ext[i])||(dir[i]<0&&L<ext[i]))ext[i]=L;}
  ready=true;if(changed>=n*.1){events.push(now);stats.transitions++}
  while(events.length&&now-events[0]>1000)events.shift();stats.maxPerSec=Math.max(stats.maxPerSec,events.length/2);
  if(on&&events.length>=4){if(now>=engagedUntil)stats.engages++;engagedUntil=now+2000}}
 return {step(src,now){if(!src||!src.width)return;try{measure(src,now)}catch(e){}},
  get engaged(){return on&&performance.now()<engagedUntil},tau(base){return this.engaged?Math.max(base,.8):base},
  get on(){return on},set on(v){on=!!v;if(!on)engagedUntil=0},reset(){ready=false;events=[];engagedUntil=0},stats:()=>({...stats,on,engaged:on&&performance.now()<engagedUntil,recentTransitions:events.length})};})();
const flashButton=document.createElement('button');flashButton.textContent='FLASH GUARD ON';flashButton.title='光の点滅を 1 秒に 3 回までに抑える（WCAG 2.3.1 を目安。医学的な安全性の保証ではありません）';
flashButton.onclick=()=>{flashGuard.on=!flashGuard.on;flashButton.textContent=flashGuard.on?'FLASH GUARD ON':'FLASH GUARD OFF ⚠';flashButton.classList.toggle('warn',!flashGuard.on)};
/* ===== /FLASH GUARD ===== */
'''

# 1. MOTION SOFTEN の前に置く（comfortStep17 から使う）
rep("const comfort17=document.createElement('canvas');", GUARD + "const comfort17=document.createElement('canvas');", 'guard module')
rep("$('dimPreview').after(comfortButton17);", "$('dimPreview').after(comfortButton17);comfortButton17.after(flashButton);", 'guard button')

# 2. プレビュー：平滑はソフトン ON か ガード作動中。時定数はガードで伸ばす
rep("function comfortStep17(dt){if(!comfortOn17)return;let raw=gpu?c:cpu;",
    "function comfortStep17(dt){let raw=gpu?c:cpu;flashGuard.step(raw,performance.now());const guarded=flashGuard.engaged;comfort17.style.display=comfortOn17||guarded?'':'none';if(!comfortOn17&&!guarded){comfortReady17=false;return}",
    'comfort gate')
rep("cx17.globalAlpha=comfortReady17?1-Math.exp(-Math.min(.1,Math.max(0,dt))/.28):1;",
    "cx17.globalAlpha=comfortReady17?1-Math.exp(-Math.min(.1,Math.max(0,dt))/flashGuard.tau(comfortOn17?.28:0)):1;",
    'comfort tau')
# 3. ライブ録画の合成にも同じ時定数
rep("ctx.globalAlpha=reset||!outputReady20||!comfortOn17?1:1-Math.exp(-dt/.28);",
    "ctx.globalAlpha=reset||!outputReady20||!(comfortOn17||flashGuard.engaged)?1:1-Math.exp(-dt/flashGuard.tau(comfortOn17?.28:0));",
    'recording tau')
rep('window.axiomVision={version:', 'window.axiomFlashGuard=flashGuard;window.axiomVision={flashGuard:()=>flashGuard.stats(),version:', 'api')
rep('button.on{background:#b4d3ba;color:#142018}', 'button.on{background:#b4d3ba;color:#142018}button.warn{border-color:#ab544a;color:#f0b7ae}', 'warn style')
P.write_text(s, encoding='utf-8')
print('m03 ok')

#!/usr/bin/env python3
"""m06: PROJECTOR（投影用の出力窓）。鳴っている音の形を、操作画面と別の窓（プロジェクター・2 枚目の画面）に出す。

- 「PROJECTOR / 投影」で UI の無い窓を開く。窓をプロジェクターの画面へ移し、クリックか F キーで全画面。
- 中身は画面に出ている映像そのもの（FLASH GUARD・MOTION SOFTEN の平滑を含む、スコープ＝音の波形の形を重ねる）。
  DIM PREVIEW（操作画面の暗さ）は掛けない。HUD・ガイドは出さない。
- 同じオリジンの窓へ canvas.captureStream を渡すだけ（通信・サーバーなし）。窓を閉じると止まる。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm06 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'projector' in s:
    raise SystemExit('m06: already applied')

rep('<button id="full">FULLSCREEN</button>', '<button id="full">FULLSCREEN</button><button id="projector" title="操作画面と別の窓に映像だけを出す（プロジェクター・2 枚目の画面）">PROJECTOR / 投影</button>', 'button')
rep('comfortStep17(dt);drawRecording(now);', 'comfortStep17(dt);projectorStep();drawRecording(now);', 'frame hook')

MOD = r'''
/* ===== PROJECTOR (m06) ===== */
let projWin=null,projCanvas=null,projCtx=null,projStream=null,projFrames=0;
function projectorStep(){if(!projWin)return;if(projWin.closed){projectorStop();return}const raw=gpu?c:cpu,soft=comfort17.style.display!=='none'&&(comfortOn17||flashGuard.engaged),srcC=soft&&comfort17.width?comfort17:raw;
 const W=s.width,H=s.height;if(projCanvas.width!==W||projCanvas.height!==H){projCanvas.width=W;projCanvas.height=H}projCtx.drawImage(srcC,0,0,W,H);if(!soft)projCtx.drawImage(s,0,0,W,H);projFrames++;}
function projectorStop(){if(projStream)projStream.getTracks().forEach(t=>t.stop());projStream=null;projWin=null;$('projector').classList.remove('on');}
$('projector').onclick=()=>{if(projWin&&!projWin.closed){projWin.focus();return}
 const w=window.open('','axiom-vision-projector','popup,width=960,height=540');if(!w){$('status').textContent='投影用の窓を開けませんでした（ポップアップの許可を確認）';return}
 projCanvas=projCanvas||document.createElement('canvas');projCtx=projCtx||projCanvas.getContext('2d',{alpha:false});projFrames=0;projWin=w;projCanvas.width=s.width;projCanvas.height=s.height;projStream=projCanvas.captureStream(60);
 w.document.title='AXIOM VISION — PROJECTOR';w.document.body.style.cssText='margin:0;background:#000;overflow:hidden;cursor:none';
 const v=w.document.createElement('video');v.muted=true;v.autoplay=true;v.playsInline=true;v.style.cssText='width:100vw;height:100vh;object-fit:contain;background:#000;display:block';v.srcObject=projStream;w.document.body.appendChild(v);v.play().catch(()=>{});
 const fs=()=>{const d=w.document;if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen().catch(()=>{})};v.addEventListener('click',fs);w.addEventListener('keydown',e=>{if(e.key==='f'||e.key==='F')fs()});
 w.addEventListener('pagehide',()=>projectorStop());$('projector').classList.add('on');};
window.axiomProjector={stats:()=>({open:!!(projWin&&!projWin.closed),frames:projFrames,size:projCanvas?[projCanvas.width,projCanvas.height]:null})};
/* ===== /PROJECTOR ===== */
'''
rep('window.axiomFlashGuard=flashGuard;', MOD + 'window.axiomFlashGuard=flashGuard;', 'module')
P.write_text(s, encoding='utf-8')
print('m06 ok')

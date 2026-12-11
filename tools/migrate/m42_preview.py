"""m42: プレビュー表示（?mode=preview）。SAE・sound archeology の画面の中の小窓（iframe）で、音の形を見るため
（2026-12-11、オーナー「画面切り替わんなくてもプレビューできるといい、音の形が」）。

- ?mode=preview：ステージだけを窓いっぱいに出す。操作の欄・カード・接続ガイドは出さない。
  親の窓（SAE / SSA）に AXIOM LINK で自動でつながる（window.parent への DISCOVER。従来どおりオリジンは固定の許可リストで照合）。
- 親の窓を peer として扱い、短い間隔で接続を試す（準備ができてから 1〜2 秒）。
- 状態を左上に小さく出す（つながった・音待ち・別の窓で表示中）。別の窓（大きい AXIOM VISION）が同じ送信元につながると、
  プレビューは「大きい窓で表示中」になり、「ここに戻す」でプレビューにつなぎ直せる。
- ステージの操作（ドラッグで形・ホイールで変形・ダブルクリックで次の形）はそのまま使える。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if 'axPreview' in s:
    raise SystemExit('m42: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm42 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


rep("#linkbar[hidden]{display:none!important}",
    "#linkbar[hidden]{display:none!important}\n"
    "html.axPreview,html.axPreview body{background:#000!important;overflow:hidden!important;margin:0}"
    "html.axPreview body *{visibility:hidden!important}html.axPreview #stage,html.axPreview #stage *,html.axPreview #axPrev,html.axPreview #axPrev *{visibility:visible!important}"
    "html.axPreview #stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;"
    "aspect-ratio:auto!important;margin:0!important;border:0!important;border-radius:0!important;z-index:1}"
    "html.axPreview #linkcard,html.axPreview #safezone,html.axPreview #linkcard *{display:none!important;visibility:hidden!important}"
    "#axPrev{position:fixed;left:8px;top:8px;z-index:5;display:flex;gap:6px;align-items:center;font:11px/1.3 system-ui,sans-serif;color:#dfe8e1;"
    "background:rgba(0,0,0,.55);border-radius:6px;padding:4px 8px;letter-spacing:.04em;pointer-events:auto}"
    "#axPrev button{font:inherit;padding:2px 8px;border-radius:4px;border:1px solid #b4d3ba;background:#b4d3ba;color:#0b100d;cursor:pointer}",
    'css')

rep("/* ===== /接続ガイド (m40) ===== */\n",
    r"""/* ===== /接続ガイド (m40) ===== */
/* ===== プレビュー (m42) ===== */
(()=>{
 if(!/[?&]mode=preview\b/.test(location.search))return;
 document.documentElement.classList.add('axPreview');window.axiomPreview=true;
 linkFlow=null;
 // 親の窓だけに短い間隔で DISCOVER を送る（peer。押してから・準備ができてから 1〜2 秒でつながる）
 if(window.parent!==window)linkPeer=window.parent;
 const bar=document.createElement('div');bar.id='axPrev';bar.setAttribute('role','status');document.body.appendChild(bar);
 const txt=document.createElement('span');const back=document.createElement('button');back.type='button';back.textContent='ここに戻す';back.hidden=true;
 back.onclick=e=>{e.stopPropagation();linkStart()};bar.append(txt,back);
 for(const ev of ['pointerdown','pointerup','click','dblclick','wheel'])bar.addEventListener(ev,e=>e.stopPropagation());
 const tick=()=>{const st=linkIn?linkIn.state:null,reason=linkIn&&linkIn.r&&(linkIn.r.sm.reason||linkIn.r.lastError)||'',live=!!(linkIn&&!linkIn.autonomous);
  const app=linkIn&&linkIn.metadata&&linkIn.metadata.app==='saww-sound-archeology'?'sound archeology':'SAE';
  let t;back.hidden=true;
  if(live)t='◎ '+app+' の音';
  else if(st==='CONNECTED'||st==='DEGRADED')t='◎ 音待ち（▶ で反応します）';
  else if(st==='DISCONNECTED'&&reason==='replaced'){t='大きい AXIOM VISION で表示中';back.hidden=false}
  else if(st==='DISCONNECTED'){t='つながっていません';back.hidden=false}
  else t='つないでいます…';
  if(txt.textContent!==t)txt.textContent=t};
 setInterval(tick,400);tick();
 // 親の窓から開かれた時は linkStart 済み（m02）。念のため、まだなら始める
 if(!linkIn&&window.parent!==window)setTimeout(()=>{if(!linkIn)linkStart()},300);
})();
/* ===== /プレビュー (m42) ===== */
""", 'preview js')
P.write_text(s, encoding='utf-8')
print('m42 ok')

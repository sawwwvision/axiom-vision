"""m40: SAE・sound archeology（SSA）との接続ガイド（2026-12-11、オーナー「SAE と SSA ともにスムーズに接続できるように UI 高めて」）。

- 接続の手順カード（#linkcard）：SAE / SSA ボタンを押すと、ステージの上に 3 ステップで表示する。
  ① 窓を開いた ② 開いた窓で「▶ 音を流して AXIOM VISION とつなぐ」を押す ③ つながった。
  ボタン：「SAE の窓を表示」（focus）・「開き直す」・「やめる」。ポップアップが止められた時・窓が閉じられた時・
  時間切れの時は理由と「もう一度開く」を出す。つながると「つながりました」を 2.5 秒出して閉じる。
- 状態の表示（#linkstate）：SSA を待っている間も「SAE · 接続中…」と出ていたのを、開いた方の名前に直す。
- ボタン SAE / SSA の title を「開いて、音を流しながら操作」に揃える。
既存の関数は置き換えず、linkUi の後ろで呼ばれる linkCard() を足す（UI の作り直しのスレッドと干渉しにくいように）。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if 'linkcard' in s:
    raise SystemExit('m40: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm40 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


# 1. CSS
rep("#linkbar[hidden]{display:none!important}",
    "#linkbar[hidden]{display:none!important}\n"
    "#linkcard{position:absolute;left:50%;top:18px;transform:translateX(-50%);z-index:20;width:min(92%,440px);"
    "background:rgba(10,14,12,.94);border:1px solid #5d6b62;border-radius:10px;padding:16px 18px;color:#dfe8e1;font-size:13px;line-height:1.55;"
    "letter-spacing:.02em;box-shadow:0 8px 30px rgba(0,0,0,.5);transition:opacity .4s}\n"
    "#linkcard[hidden]{display:none!important}#linkcard.fade{opacity:0}#linkcard h3{margin:0 0 10px;font-size:14px;letter-spacing:.06em;font-weight:600}\n"
    "#linkcard ol{list-style:none;margin:0 0 12px;padding:0}#linkcard li{display:flex;gap:10px;align-items:flex-start;padding:4px 0;color:#8d9a95}\n"
    "#linkcard li b{flex:0 0 22px;height:22px;border-radius:50%;border:1px solid #5d6b62;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:600}\n"
    "#linkcard li.done{color:#b4d3ba}#linkcard li.done b{background:#b4d3ba;color:#0b100d;border-color:#b4d3ba}\n"
    "#linkcard li.now{color:#fff}#linkcard li.now b{border-color:#fff;animation:axlPulse 1.4s infinite}\n"
    "@keyframes axlPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.5)}50%{box-shadow:0 0 0 6px rgba(255,255,255,0)}}\n"
    "#linkcard .acts{display:flex;flex-wrap:wrap;gap:8px}#linkcard .acts button{padding:7px 12px;font-size:12px}#linkcard .acts button.primary{background:#b4d3ba;color:#0b100d;border-color:#b4d3ba}\n"
    "#linkcard .note{margin:-4px 0 12px;color:#a9b6ad;font-size:12px}\n"
    "@media (prefers-reduced-motion:reduce){#linkcard li.now b{animation:none}#linkcard{transition:none}}",
    'css')

# 2. カードの入れ物（ステージの中）
rep('<div id="hud"></div><div id="safezone"></div></div>',
    '<div id="hud"></div><div id="safezone"></div><div id="linkcard" hidden role="dialog" aria-live="polite" aria-label="接続"></div></div>',
    'card html')

# 3. 本体（m09 の SSA ブロックの後ろ）
rep("/* ===== /SSA (m09) ===== */\n",
    r"""/* ===== /SSA (m09) ===== */
/* ===== 接続ガイド (m40) ===== */
let linkFlow=null,linkCardDoneAt=0,linkCardKey='';
function linkAppNow(){if(linkIn&&linkIn.metadata&&linkIn.metadata.app)return linkIn.metadata.app==='saww-sound-archeology'?'SSA':'SAE';return linkPeerApp}
function linkAppLabel(a){return a==='SSA'?'sound archeology':'SAE'}
function linkCardHide(){const c=$('linkcard');c.hidden=true;c.classList.remove('fade');linkCardKey=''}
function linkCardShow(key,html,wire){const c=$('linkcard');if(linkCardKey!==key){c.innerHTML=html;linkCardKey=key;if(wire)wire(c)}c.classList.remove('fade');c.hidden=false}
function linkReopen(){const a=(linkFlow&&linkFlow!=='OPENER')?linkFlow:linkAppNow();if(linkPeer&&!linkPeer.closed){try{linkPeer.close()}catch(e){}}linkPeer=null;a==='SSA'?linkOpenSsa():linkOpenOrStart()}
function linkCancel(){linkFlow=null;linkCardHide();linkStopNow();sourceVersion++;$('link').classList.remove('on');const s=$('linkssa');if(s)s.classList.remove('on');const d=$('demo');if(d)d.click()}
function linkCardActs(c,list){const box=c.querySelector('.acts');for(const [label,fn,primary] of list){const b=document.createElement('button');b.type='button';b.textContent=label;if(primary)b.className='primary';b.onclick=fn;box.appendChild(b)}}
function linkCard(err){
 if(!linkFlow){if(!$('linkcard').hidden&&!linkCardDoneAt)linkCardHide();return}
 const a=linkFlow==='OPENER'?((linkIn&&linkIn.metadata&&linkIn.metadata.app)?linkAppNow():''):linkFlow,name=a?linkAppLabel(a):'SAE / sound archeology',btn='「▶ 音を流して AXIOM VISION とつなぐ」を押す<br><small style="color:#8d9a95">英語の画面では “Play and connect to AXIOM VISION”</small>';
 const steps=(n)=>'<ol>'+[`${name} の窓を開きました`,`${name} の窓で ${btn}`,'つながると、ここが音に反応します'].map((t,i)=>`<li class="${i<n?'done':i===n?'now':''}"><b>${i<n?'✓':i+1}</b><span>${t}</span></li>`).join('')+'</ol>';
 const live=!!(linkIn&&!linkIn.autonomous),st=linkIn?linkIn.state:null;let reason=err||(linkIn&&linkIn.r&&(linkIn.r.sm.reason||linkIn.r.lastError))||'';
 if(reason==='no_peer_window'&&linkEver)reason='peer_closed';
 if(live||(st==='CONNECTED'||st==='DEGRADED')){
  // つながった：1 回だけ「つながりました」を出して閉じる。つながっている間は出さない（流れは覚えておき、切れたら案内する）
  if(!linkCardDoneAt){linkCardDoneAt=performance.now();
   linkCardShow('done',`<h3>✓ ${name} とつながりました</h3>${steps(3)}<p class="note">${live?'音に合わせて描いています。':name+' で ▶ を押すと音に反応します。'}チャンネルは上の CHANNEL で切り替えられます。</p>`);
   setTimeout(()=>{if(linkCardKey==='done'){$('linkcard').classList.add('fade');setTimeout(()=>{if(linkCardKey==='done')linkCardHide()},450)}},2500)}
  return}
 linkCardDoneAt=0;
 if(reason==='popup'||err==='popup'){linkCardShow('popup',`<h3>${name} の窓を開けませんでした</h3><p class="note">ブラウザがポップアップを止めました。アドレスバーの右のアイコンから、このサイトのポップアップを許可してから押してください。</p><div class="acts"></div>`,c=>linkCardActs(c,[[`${name} をもう一度開く`,linkReopen,true],['やめる',linkCancel]]));return}
 if(st==='DISCONNECTED'&&(reason==='peer_closed'||(linkPeer&&linkPeer.closed))){linkCardShow('closed',`<h3>${name} の窓が閉じられました</h3><p class="note">もう一度開くと、続きから描けます。</p><div class="acts"></div>`,c=>linkCardActs(c,[[`${name} をもう一度開く`,linkReopen,true],['やめる',linkCancel]]));return}
 if(st==='DISCONNECTED'){linkCardShow('fail:'+reason,`<h3>まだつながっていません</h3><p class="note">${(LINK_HELP[reason]||reason||'').replace(/SAE/g,name)}</p><div class="acts"></div>`,c=>linkCardActs(c,[['もう一度待つ',()=>{linkCardHide();linkStart()},true],[`${name} を開き直す`,linkReopen],['やめる',linkCancel]]));return}
 if(linkPeer&&!linkPeer.closed){linkCardShow('wait:'+a,`<h3>${name} とつなぐ</h3>${steps(1)}<div class="acts"></div>`,c=>linkCardActs(c,[[`${name} の窓を表示`,()=>{try{linkPeer.focus()}catch(e){}},true],['開き直す',linkReopen],['やめる',linkCancel]]));return}
 if(linkFlow==='OPENER'){if(!$('linkcard').hidden&&linkCardKey.startsWith('wait'))linkCardHide();return}
 linkCardShow('wait-opener',`<h3>${name} とつないでいます…</h3><div class="acts"></div>`,c=>linkCardActs(c,[['やめる',linkCancel]]));
}
(()=>{
 const base=linkUi;linkUi=function(err){base(err);
  // 開いた方の名前で状態を出す（SSA を待っている間に「SAE」と出ていた）
  const st=$('linkstate');if(st&&linkFlow==='SSA'&&!(linkIn&&linkIn.metadata&&linkIn.metadata.app))st.textContent=st.textContent.replace(/^SAE/,'sound archeology');
  try{linkCard(err)}catch(e){}
  const h=$('linkhelp');if(h&&!$('linkcard').hidden&&linkCardKey!=='done')h.textContent='';};
 $('link').addEventListener('click',()=>{linkFlow='SAE';linkCardDoneAt=0;linkCardKey=''},true);
 const ssa=$('linkssa');if(ssa)ssa.addEventListener('click',()=>{linkFlow='SSA';linkCardDoneAt=0;linkCardKey=''},true);
 for(const id of ['mic','file','demo']){const b=$(id);if(b)b.addEventListener('click',()=>{if(linkFlow){linkFlow=null;linkCardDoneAt=0;linkCardHide()}},true)}
 $('link').title='SAE（saww audio ecosystem）を開いて、音を流しながら操作';if(ssa)ssa.title='sound archeology を開いて、曲を流しながら操作';
 // SAE / SSA の「AXIOM VISION で映像を作る」から開かれた時もカードで状況を出す
 if((window.opener&&!window.opener.closed)||window.parent!==window)linkFlow='OPENER';
 // カードの上の操作がステージ（ドラッグ・ホイール・ダブルクリックで形を変える）に伝わらないように
 for(const ev of ['pointerdown','pointerup','pointermove','wheel','dblclick','click'])$('linkcard').addEventListener(ev,e=>e.stopPropagation());
 window.axiomLinkInput.card={reopen:linkReopen,cancel:linkCancel,get flow(){return linkFlow}};
})();
/* ===== /接続ガイド (m40) ===== */
""", 'card js')
P.write_text(s, encoding='utf-8')
print('m40 ok')

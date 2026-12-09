"""m08: AXIOM VISION から SAE を開いて接続する（逆向きの接続、AXIOM LINK 1.0.0-draft.3 の peer）。?mode=reel でリール用に開く。

- SAE ボタン：SAE から開かれた窓ならこれまで通り opener へ接続。単独で開いた時は SAE を新しい窓で開き（#axl=vision）、
  その窓（peer）へ DISCOVER を送り続ける。SAE 側は「▶ 音を流して AXIOM VISION とつなぐ」を押した時だけ応答する
  （自動再生の制限とユーザーの意思確認のため）。応答先は SAE 側で visionOrigins と照合される。
- ?mode=reel：9:16・REEL タブで開く（SAE のリール欄から開いた時）。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if 'linkOpenOrStart' in s:
    raise SystemExit('m08: already applied')

def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm08 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)

rep("linkIn=AxiomLinkReceiver.connectToSource({allowedOrigins:LINK_ORIGINS,subscribe:linkSubscribe()});",
    "linkIn=AxiomLinkReceiver.connectToSource({allowedOrigins:LINK_ORIGINS,subscribe:linkSubscribe(),peer:linkPeer&&!linkPeer.closed?linkPeer:null,maxAttempts:linkPeer?60:8});", 'peer connect')
rep("no_peer_window:'SAE の「◎ 映像」から開くと自動で接続します'",
    "no_peer_window:'SAE ボタンで SAE を開いて接続します（SAE の「◎ 映像」から開いた時は自動）'", 'help no_peer')
rep("peer_closed:'SAE が閉じられました。SAE を開き直してください'",
    "peer_closed:'SAE が閉じられました。SAE ボタンでもう一度開けます'", 'help closed')
rep("s==='CONNECTED'||s==='DEGRADED'?'SAE で ▶ を押すと音に反応します':'';",
    "s==='CONNECTED'||s==='DEGRADED'?'SAE で ▶ を押すと音に反応します':(linkPeer&&!linkPeer.closed?'SAE の窓で「▶ 音を流して AXIOM VISION とつなぐ」を押してください（SAE v1.15 以降）':'');", 'help peer')
rep("$('link').onclick=()=>linkStart();$('linkretry').onclick=()=>linkStart();",
    r"""const SAE_URL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'http://localhost:8765/index.html':'https://sawwaudio.github.io/audio-ecosystem/';
let linkPeer=null;
function linkOpenOrStart(){
 if((window.opener&&!window.opener.closed)||window.parent!==window){linkStart();return}
 if(linkPeer&&!linkPeer.closed){try{linkPeer.focus()}catch(e){}linkStart();return}
 const w=window.open(SAE_URL+'#axl=vision','saww-ae');
 if(!w){source='SAE · popup';linkUi('popup');return}
 linkPeer=w;linkStart();
}
LINK_HELP.popup='SAE の窓を開けませんでした。このサイトのポップアップを許可してください';
$('link').title='SAE を開き、音を流しながら操作（SAE の「◎ 映像」から開いた時はそのまま接続）';
window.axiomLinkInput.openSae=linkOpenOrStart;
$('link').onclick=()=>linkOpenOrStart();$('linkretry').onclick=()=>linkOpenOrStart();""", 'open sae')
rep("window.axiomUI={morphTo,showTab,version:'2.4'};",
    "window.axiomUI={morphTo,showTab,version:'2.4'};\nif(/[?&]mode=reel\\b/.test(location.search)){const F=$('format');F.value='portrait';F.dispatchEvent(new Event('change',{bubbles:true}));F.dispatchEvent(new Event('input',{bubbles:true}));showTab('reel');}", 'mode reel')
P.write_text(s, encoding='utf-8')
print('m08 ok')

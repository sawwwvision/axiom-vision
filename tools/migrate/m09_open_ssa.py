"""m09: sound archeology（SSA）を開いてつなぐボタンと、BY-SA を含む時のリールの音の扱い。

- 音源の切り替えの SAE の隣に「SSA」：SSA を新しい窓で開き（#axl=vision）、その窓（peer）へ DISCOVER を送り続ける。
  SSA 側は「▶ 音を流して AXIOM VISION とつなぐ」を押した時だけ応答する（SAE と同じ流れ。SSA の _build/wire_axiom_link.py）。
  接続を待つ間の案内と「接続 / RETRY」は、最後に開いた方（SAE か SSA）に合わせる。
- リールの音：送信元が音の書き出しを許していても、SAE の商用モードが「すべての素材（CC BY-SA を含む）」の時は
  映像のみで録る（SAE 自身のリールと同じく、BY-SA の音をリールに入れないため。オーナー確認 2026-12-11）。
  SAE は metadata.rightsMode で今のモードを送る。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if 'linkOpenSsa' in s:
    raise SystemExit('m09: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm09 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


# 1. BY-SA の時は映像のみ
rep("function linkAudioAllowed(){if(!linkIn)return false;const d=linkIn.diagnostics(),p=d&&d.permissions;return !!(p&&p.audioExport&&p.pcm&&linkIn.pcm(65535));}",
    "function linkBySa(){return !!(linkIn&&linkIn.metadata&&linkIn.metadata.rightsMode==='all')}\n"
    "function linkAudioAllowed(){if(!linkIn||linkBySa())return false;const d=linkIn.diagnostics(),p=d&&d.permissions;return !!(p&&p.audioExport&&p.pcm&&linkIn.pcm(65535));}",
    'bysa allowed')
rep("linkRecInfo={mode:'video-only',app,underruns:0,sent:0};\n if(!linkAudioAllowed()){",
    "linkRecInfo={mode:'video-only',app,underruns:0,sent:0,bysa:linkBySa()};\n if(!linkAudioAllowed()){",
    'bysa info')
rep("' · 映像のみ（送信元の書き出し権限が無いため音声なし）'",
    "(linkRecInfo.bysa?' · 映像のみ（SAE の商用モードが「BY-SA を含む」のため音声なし。「BY-SAを除く」にすると音つきで録れます）':' · 映像のみ（送信元の書き出し権限が無いため音声なし）')",
    'bysa status')

# 2. SSA ボタン
rep("/* ===== /UI 2.4 ===== */\n",
    r"""/* ===== /UI 2.4 ===== */
/* ===== SSA (m09) ===== */
const SSA_URL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'http://localhost:8766/index.html':'https://sawwaudio.github.io/sound-archeology/';
let linkPeerApp='SAE';
function linkOpenSsa(){
 if(linkPeer&&!linkPeer.closed&&linkPeerApp==='SSA'){try{linkPeer.focus()}catch(e){}linkStart();return}
 const w=window.open(SSA_URL+'#axl=vision','saww-ssa');
 if(!w){source='SAE · popup';linkUi('popup');return}
 linkPeer=w;linkPeerApp='SSA';linkStart();
}
(()=>{const b=document.createElement('button');b.id='linkssa';b.type='button';b.textContent='SSA';
 b.title='sound archeology を開き、曲を鳴らしながら操作';b.onclick=()=>linkOpenSsa();
 $('link').after(b);
 const sae=$('link');sae.addEventListener('click',()=>{linkPeerApp='SAE'},true);
 $('linkretry').onclick=()=>linkPeerApp==='SSA'?linkOpenSsa():linkOpenOrStart();
 const sync=()=>{const on=$('link').classList.contains('on');b.classList.toggle('on',on&&linkPeerApp==='SSA');if(on&&linkPeerApp==='SSA')$('link').classList.remove('on')};
 new MutationObserver(sync).observe($('link'),{attributes:true,attributeFilter:['class']});
 const help=$('linkhelp');new MutationObserver(()=>{if(linkPeerApp==='SSA'&&help.textContent.includes('SAE の窓で'))help.textContent='sound archeology の窓で「▶ 音を流して AXIOM VISION とつなぐ」を押してください'}).observe(help,{childList:true,characterData:true,subtree:true});
 window.axiomLinkInput.openSsa=linkOpenSsa;
})();
/* ===== /SSA (m09) ===== */
""", 'ssa button')
P.write_text(s, encoding='utf-8')
print('m09 ok')

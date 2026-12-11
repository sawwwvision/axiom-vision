"""m12: SAE・SSA の音で録ったリールを、それぞれのアカウントからそのまま投稿できる形に仕上げる（オーナー確認 2026-12-11）。

- 終わり画面（END CARD）：SAE / sound archeology の音で録った時だけ、録画の最後に 2.6 秒足す。送り元アプリの名前と
  Instagram・YouTube の @ハンドル、曲名（SSA）、「Visual · AXIOM VISION」。映像の上に暗幕をかけて文字を出す（音は流れたまま）。
  尺（15・30 秒…）の後に足すので、15 秒を選ぶと約 17.6 秒になる。STOP を押した時も同じ。タブを隠した時はすぐ止める。
- 投稿文（CAPTION）：録画が終わると、送り元アカウント向けの投稿文（曲・録音のクレジット、Sound / Visual のリンク、
  ハッシュタグ）を作り、「投稿文をコピー」で写せる。共有ボタンで動画を送ってから貼り付ける。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if 'linkOutroAt' in s:
    raise SystemExit('m12: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm12 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


rep("function cleanupRecord(){clearTimeout(recTimer);", "function cleanupRecord(){clearTimeout(recTimer);linkOutroAt=0;", 'cleanup')
rep("function stopRecord(){if(rec&&rec.state!=='inactive')rec.stop();}\n$('stoprec').onclick=stopRecord;",
    "function stopRecord(now){if(!rec||rec.state==='inactive')return;\n"
    " if(!now&&linkOutroWanted()){if(linkOutroAt)return;linkOutroAt=performance.now();linkCaptionSnap=linkCaptionText();clearTimeout(recTimer);recTimer=setTimeout(()=>stopRecord(true),LINK_OUTRO_MS);$('stoprec').disabled=true;return}\n"
    " if(!linkCaptionSnap||!linkOutroAt)linkCaptionSnap=linkCaptionText();rec.stop();}\n"
    "$('stoprec').onclick=()=>stopRecord();",
    'stop')
rep("linkCreditDraw(recCtx);recLast=", "linkCreditDraw(recCtx);linkOutroDraw(recCtx);recLast=", 'outro draw')
rep("if(elapsed>=recLimit)stopRecord()}", "if(linkOutroAt)$('recstatus').textContent='● REC · END CARD';if(elapsed>=recLimit&&!linkOutroAt)stopRecord()}", 'limit')
rep("if(document.hidden&&rec){stopRecord();}", "if(document.hidden&&rec){stopRecord(true);}", 'hidden')
rep('<button id="shareclip">共有</button></div>',
    '<button id="shareclip">共有</button> <button id="copycaption" hidden>投稿文をコピー</button>'
    '<textarea id="captiontext" hidden readonly rows="7" style="display:block;width:100%;margin-top:8px;background:#141917;color:#dfe7e1;border:1px solid #39443d;border-radius:6px;padding:8px;font:12px/1.6 system-ui"></textarea></div>',
    'caption ui')
rep("$('clipout').hidden=false;", "$('clipout').hidden=false;linkCaptionShow();", 'caption show')

rep("window.axiomLinkReel={info:()=>({...linkRecInfo}),allowed:linkAudioAllowed};",
    r"""/* ===== ACCOUNT REEL (m12) ===== */
const LINK_OUTRO_MS=2600;let linkOutroAt=0,linkCaptionSnap='';
const LINK_ACCOUNTS={
 sae:{name:'saww audio ecosystem',sub:'自然の音で遊ぶ',handles:['Instagram  @saww_audio_ecosystem'],url:'https://sawwaudio.github.io/audio-ecosystem/',tags:['#saww','#sawwaudioecosystem','#AXIOMVISION','#fieldrecording','#naturesounds','#soundvisualization','#ambient']},
 ssa:{name:'sound archeology',sub:'音の叡智で遊ぶ',handles:['Instagram  @saww_sound_archeology','YouTube  @sawwsoundarcheology'],url:'https://sawwaudio.github.io/sound-archeology/',tags:['#soundarcheology','#AXIOMVISION','#クラシック','#classicalmusic','#publicdomain','#visualizer','#名曲']}};
function linkAccount(){if(!linkIn||!source.startsWith('SAE'))return null;return LINK_ACCOUNTS[(linkIn.metadata&&linkIn.metadata.app)==='saww-sound-archeology'?'ssa':'sae']}
function linkOutroWanted(){return !!linkAccount()}
function linkOutroDraw(x){if(!linkOutroAt)return;const A=linkAccount();if(!A)return;const W=x.canvas.width,H=x.canvas.height,u=Math.min(W,H)/100,k=Math.min(1,(performance.now()-linkOutroAt)/500);
 const md=linkIn.metadata||{},title=A===LINK_ACCOUNTS.ssa&&md.title?md.title:'';
 x.save();x.fillStyle=`rgba(4,6,5,${.78*k})`;x.fillRect(0,0,W,H);x.globalAlpha=k;x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=u;
 const cy=H*.46;x.fillStyle='#f2efe6';x.font=`500 ${Math.round(u*7.2)}px system-ui,sans-serif`;x.fillText(A.name,W/2,cy-u*9,W*.9);
 x.fillStyle='rgba(230,235,230,.78)';x.font=`${Math.round(u*3.6)}px system-ui,sans-serif`;x.fillText(title||A.sub,W/2,cy-u*1.5,W*.9);
 x.fillStyle='#b4d3ba';x.font=`${Math.round(u*3.9)}px system-ui,sans-serif`;A.handles.forEach((h,i)=>x.fillText(h,W/2,cy+u*7+i*u*5.4,W*.9));
 x.fillStyle='rgba(220,226,222,.6)';x.font=`${Math.round(u*2.8)}px system-ui,sans-serif`;x.fillText('Visual · AXIOM VISION',W/2,cy+u*8+A.handles.length*u*5.4+u*4,W*.9);
 x.restore();}
function linkCaptionText(){const A=linkAccount();if(!A)return '';const st=(linkIn.sourceState||{}).sources||{},md=linkIn.metadata||{};
 const src=Object.values(st).map(v=>[v.jp||v.latin,v.author,v.license].filter(Boolean).join(' · ')).filter(Boolean);
 const head=A===LINK_ACCOUNTS.ssa?(md.title?`「${md.title}」の音から生まれた映像。`:'楽譜の音から生まれた映像。'):'自然の音から生まれた映像。';
 return [head,...(src.length?['',...src.map(t=>'♪ '+t)]:[]),'','Sound: '+A.name+' '+A.url,'Visual: AXIOM VISION https://sawwwvision.github.io/axiom-vision/','',A.tags.join(' ')].join('\n')}
function linkCaptionShow(){const t=linkCaptionSnap||'',b=$('copycaption'),a=$('captiontext');linkCaptionSnap='';b.hidden=a.hidden=!t;a.value=t}
$('copycaption').onclick=async()=>{const a=$('captiontext');let ok=false;try{await navigator.clipboard.writeText(a.value);ok=true}catch(e){a.select();try{ok=document.execCommand('copy')}catch(_){}}
 $('recstatus').textContent=ok?'投稿文をコピーしました。共有（または保存）した動画を投稿し、説明欄に貼り付けてください。':'コピーできませんでした。下の投稿文を選んでコピーしてください。'};
window.axiomLinkReel={info:()=>({...linkRecInfo}),allowed:linkAudioAllowed,caption:()=>$('captiontext').value,account:()=>linkAccount()&&linkAccount().name};
/* ===== /ACCOUNT REEL (m12) ===== */""", 'account reel')
P.write_text(s, encoding='utf-8')
print('m12 ok')

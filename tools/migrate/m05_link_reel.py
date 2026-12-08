#!/usr/bin/env python3
"""m05: SAE / sound archeology の音で描いた映像をリール（音声つき動画）として録画する。

- 音声を入れるのは、送信元が書き出しを許可した時だけ（AXIOM LINK 1.0.0-draft.2 の permissions.audioExport。
  SAE は音声の書き出し権限＝exportAllowedNow のある人、sound archeology は本体の WAV 書き出しと同じ方針）。
  受け取った PCM を AudioWorklet で再生用の列に積み、MediaStreamDestination 経由で動画に入れる（スピーカーには出さない）。
- 許可が無い時は映像だけを録画し、そのことを表示する（SAE の権限を迂回しない）。
- 録画には鳴っている録音の帰属（名前・作者・ライセンス）と送信元のアプリ名を下に小さく焼き込む（SAE のリールと同じ方針）。
- 送信元と AXIOM VISION のサンプルレートが違う時は線形補間で合わせる。先読み 0.3 秒（途切れたら 0.1 秒ずつ 0.6 秒まで伸ばす）。途切れた分は無音で埋めて数える。
- 映像だけの時も無音の音声トラックを入れる（音声トラックが空だと録画が 0 バイトになることを試験で確認したため）。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm05 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'linkAudioStart' in s:
    raise SystemExit('m05: already applied')

# 1. 録画の可否：SAE が接続中なら録画できる（音声は許可がある時だけ）
rep("if(!src||!an){$('recstatus').textContent=source.startsWith('SAE')?'SAE の音は AXIOM VISION の録画に入れません（音声の権利は SAE 側の書き出しで扱います）。映像だけの録画は次の版で対応予定です。':",
    "const linkRec=source.startsWith('SAE')&&linkLive;if((!src||!an)&&!linkRec){$('recstatus').textContent=source.startsWith('SAE')?'SAE / sound archeology の音が届いてから録画してください（送信元で ▶）。':",
    'gate')
rep('try{await ac.resume();recLimit', 'try{audioCtx();await ac.resume();recLimit', 'resume')
rep('recDest=ac.createMediaStreamDestination();src.connect(recDest);',
    'recDest=ac.createMediaStreamDestination();if(src)src.connect(recDest);else await linkAudioStart(recDest);', 'audio route')
rep('function cleanupRecord(){clearTimeout(recTimer);recTimer=null;',
    'function cleanupRecord(){clearTimeout(recTimer);recTimer=null;linkAudioStop();', 'cleanup')
rep("$('recstatus').textContent=`録画完了 · ${actual} · ${(recBlob.size/1048576).toFixed(1)} MB`;",
    "$('recstatus').textContent=`録画完了 · ${actual} · ${(recBlob.size/1048576).toFixed(1)} MB`+(linkRecInfo.mode==='video-only'?' · 映像のみ（送信元の書き出し権限が無いため音声なし）':linkRecInfo.mode==='audio'?` · ${linkRecInfo.app} の音声つき`:'');",
    'done message')
rep('output20(recCtx,gpu?c:cpu,s,now);recLast=', 'output20(recCtx,gpu?c:cpu,s,now);linkCreditDraw(recCtx);recLast=', 'credit burn-in')

MOD = r'''
/* ===== AXIOM LINK reel audio (m05) ===== */
const LINK_PLAYER_SRC=`class P extends AudioWorkletProcessor{constructor(){super();this.L=new Float32Array(1<<17);this.R=new Float32Array(1<<17);this.w=0;this.r=0;this.n=0;this.started=false;this.ratio=1;this.under=0;this.pre=Math.round(sampleRate*.3);
this.port.onmessage=e=>{const m=e.data;if(m.ratio)this.ratio=m.ratio;if(m.l){const z=this.L.length;for(let i=0;i<m.l.length;i++){this.L[(this.w+i)%z]=m.l[i];this.R[(this.w+i)%z]=m.r[i]}this.w=(this.w+m.l.length)%z;this.n=Math.min(z,this.n+m.l.length)}}}
process(_,out){const o=out[0],z=this.L.length,need=Math.ceil(o[0].length*this.ratio)+2;if(!this.started){if(this.n<this.pre+need){for(const c of o)c.fill(0);return true}this.started=true}
if(this.n<need){for(const c of o)c.fill(0);this.under++;this.pre=Math.min(Math.round(sampleRate*.6),this.pre+Math.round(sampleRate*.1));this.port.postMessage({under:this.under});this.started=false;return true}
for(let i=0;i<o[0].length;i++){const p=this.r+i*this.ratio,k=Math.floor(p),t=p-k,a=k%z,b=(k+1)%z;o[0][i]=this.L[a]*(1-t)+this.L[b]*t;if(o[1])o[1][i]=this.R[a]*(1-t)+this.R[b]*t}
const adv=o[0].length*this.ratio,ai=Math.floor(adv);this.r=(this.r+adv)%z;this.n-=ai;return true}}registerProcessor('axv-link-player',P);`;
let linkPlayer=null,linkPump=null,linkPcmFrame=0,linkRecInfo={mode:null,app:null,underruns:0,sent:0};
function linkAudioAllowed(){if(!linkIn)return false;const d=linkIn.diagnostics(),p=d&&d.permissions;return !!(p&&p.audioExport&&p.pcm&&linkIn.pcm(65535));}
let linkSilence=null;
async function linkAudioStart(dest){
 const app=(linkIn&&linkIn.metadata&&linkIn.metadata.app)==='saww-sound-archeology'?'sound archeology':'SAE';linkRecInfo={mode:'video-only',app,underruns:0,sent:0};
 if(!linkAudioAllowed()){ // 映像のみ：無音の音声トラックを流す（音声トラックに何も来ないと録画が空になるブラウザがあるため）
  linkSilence=new ConstantSourceNode(ac,{offset:0});linkSilence.connect(dest);linkSilence.start();return}
 if(!linkAudioStart.loaded){const u=URL.createObjectURL(new Blob([LINK_PLAYER_SRC],{type:'application/javascript'}));try{await ac.audioWorklet.addModule(u)}finally{URL.revokeObjectURL(u)}linkAudioStart.loaded=true}
 linkPlayer=new AudioWorkletNode(ac,'axv-link-player',{numberOfInputs:0,outputChannelCount:[2]});linkPlayer.connect(dest);linkPlayer.port.onmessage=e=>{if(e.data.under)linkRecInfo.underruns=e.data.under};
 const ring=linkIn.pcm(65535);linkPcmFrame=ring.frame;let rate=0;
 linkPump=setInterval(()=>{const g=linkIn&&linkIn.pcm(65535);if(!g)return;const f=linkIn.features(65535),sr=(f&&f.sampleRate)||ac.sampleRate;if(sr!==rate){rate=sr;linkPlayer.port.postMessage({ratio:sr/ac.sampleRate})}
  let n=g.frame-linkPcmFrame;if(n<=0)return;if(n>g.size){n=g.size}linkPcmFrame=g.frame;const l=g.read(0,n),r=g.read(1,n);linkPlayer.port.postMessage({l,r},[l.buffer,r.buffer]);linkRecInfo.sent+=n;},20);
 linkRecInfo.mode='audio';
}
function linkAudioStop(){if(linkSilence)try{linkSilence.stop();linkSilence.disconnect()}catch(e){}linkSilence=null;if(linkPump)clearInterval(linkPump);linkPump=null;if(linkPlayer)try{linkPlayer.disconnect()}catch(e){}linkPlayer=null;}
function linkCreditDraw(x){if(!source.startsWith('SAE')||!linkIn)return;const st=linkIn.sourceState||{},src=Object.values(st.sources||{}).slice(0,3).map(v=>[v.jp||v.latin,v.author,v.license].filter(Boolean).join(' · '));
 const app=(linkIn.metadata&&linkIn.metadata.app)==='saww-sound-archeology'?'saww sound archeology':'saww audio ecosystem',W=x.canvas.width,H=x.canvas.height,fs=Math.max(11,Math.round(Math.min(W,H)*.022));
 const lines=[...src.map(t=>'♪ '+t),'Sound: '+app+' · Visual: AXIOM VISION'];x.save();x.font=`${fs}px system-ui,sans-serif`;x.textBaseline='bottom';x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=fs*.4;x.fillStyle='rgba(235,240,236,.82)';
 lines.forEach((t,i)=>x.fillText(t,fs*1.2,H-fs*1.2-(lines.length-1-i)*fs*1.45,W-fs*2.4));x.restore();}
window.axiomLinkReel={info:()=>({...linkRecInfo}),allowed:linkAudioAllowed};
/* ===== /AXIOM LINK reel audio ===== */
'''
rep('window.axiomFlashGuard=flashGuard;', MOD + 'window.axiomFlashGuard=flashGuard;', 'module')
P.write_text(s, encoding='utf-8')
print('m05 ok')

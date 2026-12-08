#!/usr/bin/env python3
"""m02: AXIOM LINK 入力（SAE・sound archeology）を AXIOM VISION 2.2 の音源として追加する。

方針（docs/ADR/0002-link-input.md）
- 受信は vendor/axiom-link-receiver.js（AXIOM LINK 1.0.0-draft.1 の固定コピー）だけに依存する。
  SAE から開かれた時（window.opener / 埋め込み）と ?source=sae の時だけ読み込む。単体の利用では読み込まない。
- 映像側は既存の audio(dt) が使う配列（w=時間波形 L、r=R、spec=0..255 の線形周波数ビン）を埋めるだけ。
  23 エンジン・Director・Memory・Evolution は無変更で SAE の音に反応する。
- spec：受信した 64 帯域の対数スペクトル（dBFS、正弦波の振幅 1 = 0 dB）を AnalyserNode と同じ尺度
  （Blackman 窓の |X|/N、minDecibels −100・maxDecibels −30）に換算してビンへ補間する。理論上の差は
  正弦波で −13.5 dB だが、AnalyserNode の平滑化（0.65）と帯域平均の違いを含めて tests/link_calibration.cjs で
  実測し −9 dB とした（同じ音で lo/mi/hi/energy の平均が従来経路の ±6% 以内）。
- w/r：PCM が許可されている時（SAE で書き出し権限がある時）は実波形。無い時は帯域の強さ・ピッチ・
  左右相関から波形を合成する（スコープ・RMS の見え方を保つため。実波形ではないので HUD に SYNTH と出す）。
- 接続が切れた・SAE が止まった時は、既存の DEMO の合成で描き続ける（止めない）。
- 許可するオリジンはコードに固定（https://sawwaudio.github.io）。localhost で開いた時だけ開発用の SAE を足す。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm02 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'id="link"' in s:
    raise SystemExit('m02: already applied')

VERSION = '2.3.0-dev'
rep('<span id="avVersion">2.1.1</span>', f'<span id="avVersion">{VERSION}</span>', 'version label')
rep("window.axiomVision={version:'2.1.1'", f"window.axiomVision={{version:'{VERSION}'", 'version api')

# 1. 音源の選択に SAE を足す・接続状態の帯
rep('<button id="demo" class="on">DEMO</button>',
    '<button id="link" title="saww audio ecosystem / sound archeology の音で描く">SAE</button><button id="demo" class="on">DEMO</button>',
    'link button')
rep('<audio id="player" controls></audio>',
    '<div id="linkbar" hidden role="status" aria-live="polite" style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:-4px 0 10px;font-size:11px;letter-spacing:.08em;color:#a9b6ad">'
    '<span id="linkstate" style="padding:4px 8px;border:1px solid #424c46;border-radius:4px">SAE</span>'
    '<label style="display:flex;gap:6px;align-items:center">CHANNEL<select id="linkch" style="width:auto;margin:0;padding:4px 8px">'
    '<option value="65535">Master</option><option value="1">生き物 / Bio</option><option value="2">環境音 / Field</option><option value="3">音楽 / Music</option><option value="4">サンプラー / Sampler</option></select></label>'
    '<span id="linkhelp"></span><button id="linkretry" hidden style="padding:4px 10px">接続 / RETRY</button>'
    '<span id="linkcredit" style="flex-basis:100%;color:#8d9a95"></span></div>'
    '<audio id="player" controls></audio>', 'link bar')

# 2. 他の音源に切り替えたら SAE の購読をやめる
rep("for(let x of ['mic','file','demo'])$(x).classList.remove('on')",
    "for(let x of ['mic','file','demo','link'])$(x).classList.remove('on');if(window.axiomLinkInput)window.axiomLinkInput.stop()",
    'detach')

# 3. audio(dt)：SAE の値で同じ配列を埋める
rep('}else{for(let i=0;i<N;i++){let x=i/N*PI*12;', '}else if(linkFill(dt)){}else{for(let i=0;i<N;i++){let x=i/N*PI*12;', 'audio branch')
rep('let hz=an?ac.sampleRate/N:48000/N;', 'let hz=an?ac.sampleRate/N:(linkLive?linkSR:48000)/N;', 'audio hz')

LINK = r'''
/* ===== AXIOM LINK input (m02) ===== */
const LINK_ORIGINS=['https://sawwaudio.github.io'].concat(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?['http://localhost:8765','http://127.0.0.1:8765','http://localhost:8766','http://127.0.0.1:8766']:[]);
const LINK_DB_OFFSET=-9,LINK_CH_NAMES={65535:'Master',1:'生き物',2:'環境音',3:'音楽',4:'サンプラー'};
const LINK_HELP={no_peer_window:'SAE の「◎ 映像」から開くと自動で接続します',discover_timeout:'SAE が応答しません。SAE を開いたまま「接続」を押してください',peer_closed:'SAE が閉じられました。SAE を開き直してください',gave_up:'接続できませんでした。「接続」でもう一度試します',major_mismatch:'AXIOM LINK の版が合いません。両方のページを再読み込みしてください',replaced:'別の窓が SAE に接続しました。映像の窓を 1 つにしてください',load_failed:'接続用のファイルを読み込めませんでした'};
let linkIn=null,linkEver=false,linkLive=false,linkSR=48000,linkSynth=false,linkLoad=null,linkPh=new Float64Array(8),linkFps=0,linkFpsT=0,linkStats={filled:0,synth:0,pcm:0,autonomous:0};
const linkQ=new Float32Array(N),LINK_BANDS=[[40,'bandSub'],[150,'bandLow'],[350,'bandLowMid'],[1000,'bandMid'],[2800,'bandHighMid'],[4900,'bandPresence'],[10000,'bandBrilliance']];
function linkScript(){if(window.AxiomLinkReceiver)return Promise.resolve();return linkLoad=linkLoad||new Promise((ok,ng)=>{const e=document.createElement('script');e.src='vendor/axiom-link-receiver.js';e.onload=ok;e.onerror=()=>{linkLoad=null;ng(Error('load_failed'))};document.head.appendChild(e)});}
function linkChannel(){return +$('linkch').value;}
function linkSubscribe(){const ch=[65535,1,2,3,4];return [{stream:'feature',rate:60,channels:ch},{stream:'spectrum',rate:30,bands:64,channels:ch},{stream:'pcm',channels:[65535]}];}
async function linkStart(){
 selectedClip=null;let request=++sourceVersion;detach();source='SAE';linkEver=false;$('link').classList.add('on');$('linkbar').hidden=false;linkUi();
 try{await linkScript();}catch(e){if(request===sourceVersion){source='SAE · '+e.message;linkUi(e.message)}return}
 if(request!==sourceVersion)return;
 linkIn=AxiomLinkReceiver.connectToSource({allowedOrigins:LINK_ORIGINS,subscribe:linkSubscribe()});
 linkIn.onEvent(()=>linkCredit());window.axiomLinkInput.input=linkIn;linkUi();
}
function linkStopNow(){if(linkIn){try{linkIn.dispose()}catch(e){}}linkIn=null;linkLive=false;$('linkbar').hidden=true;}
function linkFill(dt){
 linkLive=false;if(!linkIn||!source.startsWith('SAE'))return false;
 if(linkIn.autonomous){linkStats.autonomous++;return false;}
 const ch=linkChannel(),f=linkIn.features(ch)||linkIn.features(65535),sp=linkIn.spectrum(ch)||linkIn.spectrum(65535);if(!f||!sp)return false;
 linkSR=f.sampleRate||sp.sampleRate||48000;const db=sp.db,B=db.length,hz=linkSR/N,L3=Math.log(1000);
 for(let i=0;i<spec.length;i++){const fr=Math.max(20,i*hz);let x=B*Math.log(fr/20)/L3-.5;x=Math.max(0,Math.min(B-1,x));const k=Math.floor(x),t=x-k,d=db[k]*(1-t)+db[Math.min(B-1,k+1)]*t+LINK_DB_OFFSET;spec[i]=Math.max(0,Math.min(255,Math.round((d+100)/70*255)));}
 const ring=ch===65535?linkIn.pcm(65535):null;
 if(ring){ring.read(0,N,w);ring.read(1,N,r);stereo=true;linkSynth=false;linkStats.pcm++;}
 else{ // 帯域の強さから波形を合成（実波形ではない）。RMS は受信した rms に合わせる
  linkSynth=true;linkStats.synth++;w.fill(0);linkQ.fill(0);let e=0;const amps=LINK_BANDS.map(([fc,k])=>{const a=Math.max(0,f[k]||0);e+=a*a;return a});
  const target=Math.max(0,f.rms||0),norm=e>1e-12?target/Math.sqrt(e/2):0;
  for(let b=0;b<LINK_BANDS.length;b++){let fc=LINK_BANDS[b][0];if(b===3&&f.pitchConfidence>.5&&f.pitchHz>60)fc=f.pitchHz;const a=amps[b]*norm,om=2*PI*fc/linkSR;if(a<1e-9){linkPh[b]+=om*linkSR*dt;continue;}
   const p0=linkPh[b];for(let i=0;i<N;i++){const ph=p0+om*i;w[i]+=a*Math.sin(ph);linkQ[i]+=a*Math.cos(ph);}linkPh[b]=(p0+om*linkSR*dt)%(2*PI);}
  const c=Math.max(-1,Math.min(1,Number.isFinite(f.stereoCorrelation)?f.stereoCorrelation:1)),q=Math.sqrt(1-c*c);for(let i=0;i<N;i++)r[i]=c*w[i]+q*linkQ[i];stereo=true;}
 linkLive=true;linkEver=true;linkStats.filled++;
 const now=performance.now();if(now-linkFpsT>1000){if(linkFpsT)try{linkIn.reportRenderFps(fps)}catch(e){}linkFpsT=now;}
 return true;
}
function linkCredit(){if(!linkIn)return;const st=linkIn.sourceState||{},src=st.sources||{},list=Object.values(src).slice(0,6).map(x=>[x.jp||x.latin,x.author,x.license].filter(Boolean).join(' · '));const app=(linkIn.metadata&&linkIn.metadata.app)||'';$('linkcredit').textContent=list.length?'♪ '+list.join(' ／ '):(app?app:'');}
function linkUi(err){
 const st=$('linkstate'),help=$('linkhelp'),retry=$('linkretry');if(!st)return;
 if(err){st.textContent='SAE · 未接続';help.textContent=LINK_HELP[err]||err;retry.hidden=false;return}
 if(!linkIn){st.textContent='SAE · 準備中';help.textContent='';retry.hidden=true;return}
 const s=linkIn.state;let reason=(linkIn.r&&(linkIn.r.sm.reason||linkIn.r.lastError))||'';if(reason==='no_peer_window'&&linkEver)reason='peer_closed';
 const live=!linkIn.autonomous,app=linkIn.metadata&&linkIn.metadata.app==='saww-sound-archeology'?'sound archeology':'SAE';
 st.textContent=live?`${app} · 接続中 · ${LINK_CH_NAMES[linkChannel()]}${linkSynth?' · SYNTH WAVE':''}`:s==='CONNECTED'||s==='DEGRADED'?`${app} · 音待ち（自律生成で描画中）`:s==='DISCONNECTED'?`${app} · 未接続（自律生成で描画中）`:`${app} · 接続中…`;
 st.style.borderColor=live?'#b4d3ba':'#424c46';help.textContent=live?'':s==='DISCONNECTED'?(LINK_HELP[reason]||reason):s==='CONNECTED'||s==='DEGRADED'?'SAE で ▶ を押すと音に反応します':'';retry.hidden=s!=='DISCONNECTED';
}
window.axiomLinkInput={start:linkStart,stop:linkStopNow,get input(){return linkIn},set input(v){},stats:()=>({...linkStats,live:linkLive,synth:linkSynth,sampleRate:linkSR,state:linkIn?linkIn.state:null,diagnostics:linkIn?linkIn.diagnostics():null}),origins:LINK_ORIGINS};
$('link').onclick=()=>linkStart();$('linkretry').onclick=()=>linkStart();$('linkch').onchange=()=>linkUi();setInterval(()=>{if(linkIn)linkUi()},500);
if(window.opener||window.parent!==window||/[?&]source=sae\b/.test(location.search))linkStart();
/* ===== /AXIOM LINK input ===== */
'''
rep("if(!src||!an){$('recstatus').textContent=", "if(!src||!an){$('recstatus').textContent=source.startsWith('SAE')?'SAE の音は AXIOM VISION の録画に入れません（音声の権利は SAE 側の書き出しで扱います）。映像だけの録画は次の版で対応予定です。':", 'record message')
rep('window.axiomVision={version:', LINK + 'window.axiomVision={version:', 'link module')
P.write_text(s, encoding='utf-8')
print('m02 ok', VERSION)

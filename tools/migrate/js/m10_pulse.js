/* ===== PULSE (m10) ===== */
// 音の打撃（キック / スネア / ハット）を低遅延で検出し、ビート位相を予測して、映像の「衝撃」（ズームパンチ・揺れ・衝撃波・RGB ずれ・残像）を作る。
// 解析：帯域フィルタ（Biquad）→ 時間領域の AnalyserNode。前回の解析以降の全サンプルの RMS を使う（スペクトルの平滑・窓の遅れが無い）。
// 入力：ローカル音（ファイル・マイク）＝上記の解析、SAE / sound archeology ＝ AXIOM LINK の FEATURE（帯域・onset・bpm・beatPhase）、
// それ以外（DEMO・リプレイ・オフライン書き出し）＝既存の lo/mi/hi/onset から同じ演出を決定的に作る。
const axiomPulse=(()=>{
 const P={impact:1,trails:.35,response:.4,offsetMs:0,on:true};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.pulse')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.pulse',JSON.stringify(P))}catch(e){}};
 const BANDS=['low','mid','high'];let nodes=null,monitor=false,buf=new Float32Array(2048);
 function attachNodes(src,mon){detachNodes();if(!ac||!src)return;monitor=!!mon;try{const mk=(type,f,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;return b},an2=()=>{const x=ac.createAnalyser();x.fftSize=2048;x.smoothingTimeConstant=0;return x};
  const lp=mk('lowpass',140,.8),lp2=mk('lowpass',140,.8),bp1=mk('highpass',1200,.7),bp0=mk('highpass',1200,.7),bp2=mk('lowpass',6000,.7),hp=mk('highpass',7000,.7),hp2=mk('highpass',7000,.7),A={low:an2(),mid:an2(),high:an2(),all:an2()};
  src.connect(lp);lp.connect(lp2);lp2.connect(A.low);src.connect(bp1);bp1.connect(bp0);bp0.connect(bp2);bp2.connect(A.mid);src.connect(hp);hp.connect(hp2);hp2.connect(A.high);src.connect(A.all);
  nodes={A,list:[lp,lp2,bp1,bp0,bp2,hp,hp2,...Object.values(A)],src,last:ac.currentTime};}catch(e){nodes=null}}
 function detachNodes(){if(!nodes)return;for(const n of nodes.list)try{n.disconnect()}catch(e){}nodes=null}
 // 解析の状態
 const E={};for(const k of [...BANDS,'all'])E[k]={rms:0,db:-100,ref:-100,lin:0,inc:0,peak:1e-4,env:0,rise:0,dev:1.5};
 const D={kick:{v:0,last:-9,band:'low',thr:5.5,ref:.12,decay:7},snare:{v:0,last:-9,band:'mid',thr:5,ref:.1,decay:9},hat:{v:0,last:-9,band:'high',thr:6,ref:.06,decay:15}};
 let T=0,demoNext=0,demoN=0,trig={kick:0,snare:0,hat:0};
 // テンポ（100 Hz の打撃強度の列）とビート位相
 const OSR=100,OL=600,ons=new Float32Array(OL);let ow=0,oacc=0,tempoT=0,period=.5,phase=0,conf=0,beatN=0,lastIdx=0,downAcc=new Float32Array(4),linkBeat=false;
 const B={beatPulse:0,beatPhase:0,barPhase:0,bpm:0,conf:0};
 // 演出の状態
 const F={zoomMul:1,shakeX:0,shakeY:0,roll:0,flash:0,rgb:0,shockR:0,shockA:0,glitch:0,trails:0,fbZoom:1,fbRot:0,grain:.012};
 let spx=0,spv=0,punch=0,trauma=0,flashEnv=0,lastFlash=-9,shockAge=9,shockAmp=0,glitchEnv=0,slowE=0,quietT=0,lastDrop=-99;
 const hist=[];let lastOut=null,drive={kick:0,snare:0,hat:0,kickEnv:0,energyEnv:0,lowEnv:0,midEnv:0,highEnv:0,beatPulse:0};
 const hash=n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)},noise=(t,s)=>{const i=Math.floor(t),f=t-i,u=f*f*(3-2*f);return (hash(i+s*17.3)*(1-u)+hash(i+1+s*17.3)*u)*2-1};
 function mode(){if(offline||replay)return 'fallback';if(an&&nodes)return 'live';if(typeof linkLive!=='undefined'&&linkLive&&linkIn&&!linkIn.autonomous)return 'link';return an?'fallback':'demo'}
 function measureLive(dt){const sr=ac.sampleRate,n=Math.max(128,Math.min(2048,Math.max(512,Math.round((ac.currentTime-nodes.last)*sr)||Math.round(dt*sr))));nodes.last=ac.currentTime;const out={};
  for(const k of [...BANDS,'all']){nodes.A[k].getFloatTimeDomainData(buf);let s=0;for(let i=2048-n;i<2048;i++)s+=buf[i]*buf[i];out[k]=Math.sqrt(s/n)}return out}
 // AXIOM LINK：受信は最新のフレームだけを持つので、8 ms ごとに読んで「前回の解析以降の最大値」を集める（低いフレームレートでも打撃を落とさない）
 const lk={frame:-1,n:0,low:0,mid:0,high:0,all:0,onset:0,f:null},q0=x=>Math.max(0,+x||0);
 const linkBands=f=>({low:Math.hypot(q0(f.bandSub),q0(f.bandLow)),mid:Math.hypot(q0(f.bandLowMid),q0(f.bandMid),q0(f.bandHighMid)),high:Math.hypot(q0(f.bandPresence),q0(f.bandBrilliance)),all:q0(f.rms),onset:q0(f.onset)});
 function linkPoll(){try{if(typeof linkIn==='undefined'||!linkIn||linkIn.autonomous||!String(source).startsWith('SAE'))return;const f=linkIn.features(linkChannel())||linkIn.features(65535);if(!f||f.frame===lk.frame)return;lk.frame=f.frame;const b=linkBands(f);for(const k in b)lk[k]=Math.max(lk[k],b[k]);lk.n++;lk.f=f}catch(e){}}
 setInterval(linkPoll,8);
 function measureLink(){linkPoll();const f=lk.f;if(!f)return null;const o=lk.n?{low:lk.low,mid:lk.mid,high:lk.high,all:lk.all,onset:lk.onset}:linkBands(f);lk.n=0;lk.low=lk.mid=lk.high=lk.all=lk.onset=0;
  if(Number.isFinite(f.bpm)&&f.bpm>40&&(f.bpmConfidence||0)>.5&&Number.isFinite(f.beatPhase))o.beat={bpm:f.bpm,phase:f.beatPhase,conf:f.bpmConfidence,ageMs:f.ageMs||0};return o}
 function measureFallback(){return {low:lo*.25,mid:mi*.2,high:hi*.15,all:energy,onset,lowFirst:lo>=mi}}
 function fire(name,s){const d=D[name];d.v=Math.max(d.v,s);d.last=T;trig[name]=s;if(name==='kick'||name==='snare'){if(typeof lastOnset!=='undefined'&&!offline)lastOnset=clock;}}
 function analyse(m,dt,src){const rel=.05+.35*P.response;
  for(const k of [...BANDS,'all']){const e=E[k],x=m[k]||0;e.rms=x;e.peak=Math.max(x,e.peak*Math.exp(-dt/5),1e-4);const db=20*Math.log10(x+1e-6);e.rise=db-e.ref;e.db=db;
   e.inc=Math.max(0,x-e.lin)/e.peak;e.ref+=(db-e.ref)*(1-Math.exp(-dt/(db<e.ref?.06:.12)));e.lin+=(x-e.lin)*(1-Math.exp(-dt/(x<e.lin?.06:.12)));const rc=Math.max(-12,Math.min(12,e.rise));e.dev+=(Math.sqrt(rc*rc)-e.dev)*(1-Math.exp(-dt/2));
   const nv=Math.min(1.5,x/e.peak);e.env=nv>e.env?nv:e.env*Math.exp(-dt/rel)}
  const floor=(k,f)=>E[k].rms>E[k].peak*f&&E[k].db>-75,R=k=>E[k].rise,soft=src==='link'?.55:1,thr=d=>(d.thr+Math.max(0,E[d.band].dev-2.5)*1.2)*soft;
  if(src!=='demo'){
   if(R('low')>thr(D.kick)&&floor('low',.1)&&E.low.inc>.3*soft&&T-D.kick.last>D.kick.ref)fire('kick',Math.min(1,.55+(R('low')-thr(D.kick))/14));
   if(R('mid')>thr(D.snare)&&floor('mid',.15)&&E.mid.inc>.5*soft&&T-D.snare.last>D.snare.ref)fire('snare',Math.min(1,.55+(R('mid')-thr(D.snare))/14));
   if(R('high')>thr(D.hat)&&floor('high',.15)&&E.high.inc>.3*soft&&E.mid.inc<.45*soft&&T-D.snare.last>.07&&T-D.hat.last>D.hat.ref)fire('hat',Math.min(1,.5+(R('high')-thr(D.hat))/16));
   if(m.onset>(src==='link'?.12:.35)&&T-D.kick.last>.2&&T-D.snare.last>.2&&src!=='live')fire(m.lowFirst||E.low.inc>=E.mid.inc?'kick':'snare',Math.min(1,.4+m.onset*.5));}
  else if(T>=demoNext){demoN++;demoNext=T+60/112;fire('kick',.6);if(demoN%2===0)fire('snare',.45)}}
 function tempo(dt,m){const strength=trig.kick+.6*trig.snare+.2*trig.hat+.05*Math.max(0,E.low.rise)/6;oacc+=dt*OSR;let first=true;while(oacc>=1){ons[ow%OL]=first?strength:0;first=false;ow++;oacc-=1}
  tempoT+=dt;if(tempoT>.5&&ow>300){tempoT=0;const n=Math.min(OL,ow),base=ow-n;const at=i=>ons[(base+i)%OL];let mean=0;for(let i=0;i<n;i++)mean+=at(i)/n;const sm=new Float32Array(n);for(let i=0;i<n;i++)sm[i]=Math.max(0,(at(i-1>=0?i-1:0)*.25+at(i)*.5+at(Math.min(n-1,i+1))*.25)-mean*.5);
   let e0=0;for(let i=0;i<n;i++)e0+=sm[i]*sm[i];if(e0>1e-6){const ac2=l=>{let s=0;for(let i=l;i<n;i++)s+=sm[i]*sm[i-l];return s/e0};let best=0,bl=50;
    for(let l=30;l<=100;l++){const sc=(ac2(l)+(2*l<n?.5*ac2(2*l):0))*Math.exp(-.5*(Math.log2(l/50)/.9)**2);if(sc>best){best=sc;bl=l}}
    const a0=ac2(bl-1),a1=ac2(bl),a2=ac2(bl+1),den=a0-2*a1+a2,frac=den<0?Math.max(-.5,Math.min(.5,.5*(a0-a2)/den)):0;const np=(bl+frac)/OSR;conf=lerp(conf,Math.min(1,best*1.4),.5);if(best>.12)period=Math.abs(np-period)/period>.08?np:lerp(period,np,.3)}}
  const lead=(.035+Math.max(0,-P.offsetMs)/1000)/period;
  if(m.beat){linkBeat=true;period=60/m.beat.bpm;conf=m.beat.conf;phase=Math.floor(phase)+((m.beat.phase+(m.beat.ageMs||0)/1000/period)%1);if(phase<lastIdx-.5)phase+=1}else{linkBeat=false;phase+=dt/period;
   if(trig.kick){const err=phase-Math.round(phase);phase-=err*(conf>.4?.35:.6)}}
  const idx=Math.floor(phase+lead);B.fired=false;if(idx>lastIdx){lastIdx=idx;beatN++;B.beatPulse=conf>.3?Math.min(1,.4+conf):0;B.fired=B.beatPulse>0}if(idx<lastIdx-1)lastIdx=idx;
  if(trig.kick)downAcc[((beatN%4)+4)%4]+=trig.kick;for(let i=0;i<4;i++)downAcc[i]*=Math.exp(-dt/16);let dn=0;for(let i=1;i<4;i++)if(downAcc[i]>downAcc[dn])dn=i;
  B.beatPhase=((phase+lead)%1+1)%1;B.barPhase=((((beatN-dn)%4)+4)%4+B.beatPhase)/4;B.bpm=conf>.2?60/period:0;B.conf=conf;B.beatPulse*=Math.exp(-dt*7)}
 function effects(d,dt){const I=P.on?P.impact:0,K=987,C=22;
  // 減衰を先に、打撃を後に（低いフレームレートでも打撃のフレームに必ず出る）
  for(let s=0,n=Math.ceil(dt/.008);s<n;s++){const h=dt/n;spv+=(-K*spx-C*spv)*h;spx+=spv*h}
  punch*=Math.exp(-dt*9);trauma*=Math.exp(-dt*1.9);flashEnv*=Math.exp(-dt*11);glitchEnv*=Math.exp(-dt*18);shockAge+=dt;
  const kh=d.kickHit,bh=kh?0:d.beatHit;if(kh||bh){punch=Math.max(punch,(kh||bh*.35));spv+=(kh*3+bh)*I}
  trauma=Math.min(1,trauma+(d.snareHit*.45+(kh>.75?.15:0))*I);const sh=trauma*trauma;
  if(kh>.6&&T-lastFlash>.34){lastFlash=T;flashEnv=.28*kh*Math.min(1.4,I)}
  if(kh){shockAge=0;shockAmp=kh*Math.min(1.5,I)}if(d.snareHit>.75&&I>.5)glitchEnv=Math.max(glitchEnv,d.snareHit*Math.min(1.2,I));
  const guard=typeof flashGuard!=='undefined'&&flashGuard.engaged;
  Object.assign(F,{zoomMul:Math.exp(-(.13*punch+.3*spx)*I),shakeX:sh*.07*noise(T*22,1),shakeY:sh*.07*noise(T*22,2),roll:sh*.06*noise(T*17,3),flash:guard?0:flashEnv,rgb:Math.min(.02,.0045*I*(d.snare+.6*d.kick+.35*d.hat)+.0015*I*d.highEnv),
   shockR:.1+shockAge*2.2,shockA:shockAmp*Math.exp(-shockAge*5),glitch:guard?0:glitchEnv,trails:P.on?Math.min(.95,P.trails*(.85+.2*d.energyEnv)):0,fbZoom:1.003+.022*d.kickEnv*I,fbRot:.0035*I*(d.midEnv-.35),grain:.005});}
 function step(dt){dt=Math.max(0,Math.min(.1,dt||0));if(!dt)return F;T+=dt;trig.kick=trig.snare=trig.hat=0;const src=mode();
  let m=src==='live'?measureLive(dt):src==='link'?measureLink():measureFallback();if(!m)m=measureFallback();analyse(m,dt,src);tempo(dt,m);
  for(const d of Object.values(D))d.v*=Math.exp(-dt*d.decay);
  const now={T,kick:D.kick.v,snare:D.snare.v,hat:D.hat.v,kickHit:trig.kick,snareHit:trig.snare,hatHit:trig.hat,kickEnv:E.low.env,lowEnv:E.low.env,midEnv:E.mid.env,highEnv:E.high.env,energyEnv:E.all.env,beatPulse:B.beatPulse,beatHit:B.fired?B.beatPulse:0};
  hist.push(now);const delay=src==='live'&&!offline?Math.max(0,P.offsetMs/1000+(monitor?Math.max(0,(ac.outputLatency||0)+(ac.baseLatency||0)-.034):0)):Math.max(0,P.offsetMs/1000);
  // 同期補正の遅延線：時刻が来た分を取り出し、その間の打撃はまとめて渡す（取りこぼし防止）
  const hits={kickHit:0,snareHit:0,hatHit:0,beatHit:0};let cur=null;while(hist.length&&hist[0].T<=T-delay+1e-9){cur=hist.shift();for(const k in hits)hits[k]=Math.max(hits[k],cur[k])}if(hist.length>240)hist.splice(0,hist.length-240);
  if(cur)lastOut=cur;drive={...(lastOut||now),...hits};
  // 盛り上がり（静かな後の急な上昇）で演出を切り替える
  slowE+=(E.all.env-slowE)*(1-Math.exp(-dt/3));quietT=E.all.env<.35?quietT+dt:Math.max(0,quietT-dt*.5);
  if(src!=='fallback'&&src!=='demo'&&quietT>2&&E.all.env>.8&&drive.kickHit&&T-lastDrop>8){lastDrop=T;quietT=0;drive.drop=1;if(auto&&!hold&&!selectedClip&&!rec){force=true;age=Math.max(age,duration*.58)}spv+=4*P.impact}
  effects(drive,dt);
  if(src==='live'||src==='link'){onset=Math.max(onset,drive.kick*.9,drive.snare*.7);if(conf>intel.confidence&&B.bpm){intel.bpm=B.bpm;intel.confidence=conf}}
  return F}
 function reset(){T=0;hist.length=0;lastOut=null;spx=spv=punch=trauma=flashEnv=glitchEnv=shockAmp=0;shockAge=9;lastFlash=-9;ow=0;oacc=0;phase=0;lastIdx=0;beatN=0;conf=0;period=.5;downAcc.fill(0);for(const e of Object.values(E))Object.assign(e,{rms:0,db:-100,ref:-100,lin:0,inc:0,peak:1e-4,env:0,rise:0,dev:1.5});for(const d of Object.values(D)){d.v=0;d.last=-9}demoNext=0;demoN=0;Object.assign(B,{beatPulse:0,beatPhase:0,barPhase:0,bpm:0,conf:0})}
 function manualHit(s=1){D.kick.v=Math.max(D.kick.v,s);punch=Math.max(punch,s);spv+=3*s;trauma=Math.min(1,trauma+.35*s);shockAge=0;shockAmp=s;if(T-lastFlash>.34){lastFlash=T;flashEnv=.25*s}}
 return {step,reset,attach:attachNodes,detach:detachNodes,fx:F,beat:B,params:P,save,set(k,v){P[k]=v;save()},hit:manualHit,mode,
  probe:()=>({kick:drive.kick,snare:drive.snare,hat:drive.hat,kickEnv:drive.kickEnv,energyEnv:drive.energyEnv,beatPulse:drive.beatPulse}),
  stats:()=>({mode:mode(),bpm:B.bpm,conf:B.conf,beatPhase:B.beatPhase,barPhase:B.barPhase,period,linkBeat,kick:drive.kick,snare:drive.snare,hat:drive.hat,env:{low:E.low.env,mid:E.mid.env,high:E.high.env,all:E.all.env},fx:{...F},params:{...P}})};
})();
window.axiomPulse=axiomPulse;
// カメラに衝撃（ズームパンチ・揺れ・回転）を足す（GPU と CPU の両方に効く）
cameraAt=(base=>T=>{const c=base(T),f=axiomPulse.fx;return {...c,zoom:c.zoom*f.zoomMul,twist:c.twist+f.roll,x:c.x+f.shakeX,y:c.y+f.shakeY}})(cameraAt);
// 後処理パス（GPU）：RGB ずれ・衝撃波・スライスのグリッチ・露光・残像フィードバック
const pulsePost=(()=>{if(!gpu)return {begin(){g&&g.bindFramebuffer(g.FRAMEBUFFER,null)},end(){}};
 const pfs=`#version 300 es
precision highp float;uniform sampler2D scene,fb;uniform vec2 res;uniform float t,rgb,flash,shockR,shockA,glitch,trails,fbZoom,fbRot,grain;out vec4 frag;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){vec2 uv=gl_FragCoord.xy/res;float asp=res.x/res.y;float row=floor(uv.y*28.),tk=floor(t*24.);float gs=glitch*step(.62,h1(row+tk*7.1));uv.x+=(h1(row*3.7+tk)-.5)*.16*gs;
vec2 c=(uv-.5)*vec2(asp,1.);float r=length(c);vec2 dir=r>1e-4?c/r:vec2(0.);float ring=shockA*exp(-pow((r-shockR)*12.,2.));vec2 q=uv-dir*ring*.03/vec2(asp,1.);
vec2 off=c*rgb/vec2(asp,1.);vec3 col=vec3(texture(scene,q+off).r,texture(scene,q).g,texture(scene,q-off).b);col+=col*ring*.5;
vec2 fc=(uv-.5)*vec2(asp,1.);float cs=cos(fbRot),sn=sin(fbRot);fc=mat2(cs,-sn,sn,cs)*fc/fbZoom/vec2(asp,1.);vec3 pv=texture(fb,fc+.5).rgb;
col=max(col,pv*trails);col*=1.+flash;col+=(h1(dot(gl_FragCoord.xy,vec2(.1031,.3713))+fract(t*7.))-.5)*grain;frag=vec4(clamp(col,0.,1.),1.);}`;
 let prg=null;try{prg=prog(pfs);gpuReport21.post='linked'}catch(e){gpuReport21.post=String(e);return {begin(){g.bindFramebuffer(g.FRAMEBUFFER,null)},end(){}}}
 const mkT=()=>{const tex=g.createTexture(),fb=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,tex);for(const[k,v]of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);return {tex,fb}};
 const T3=[mkT(),mkT(),mkT()];let W=0,H=0,oi=0,active=false,wasActive=false,frames=0;
 function size(){if(W===c.width&&H===c.height)return;W=c.width;H=c.height;for(const t of T3){g.bindTexture(g.TEXTURE_2D,t.tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,W,H,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,t.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.tex,0);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT)}wasActive=false}
 function begin(){const p=axiomPulse.params;active=p.on&&(p.impact>0||p.trails>0);if(!active){g.bindFramebuffer(g.FRAMEBUFFER,null);wasActive=false;return}size();
  if(!wasActive)for(const t of T3.slice(1)){g.bindFramebuffer(g.FRAMEBUFFER,t.fb);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT)}g.bindFramebuffer(g.FRAMEBUFFER,T3[0].fb)}
 function end(){if(!active)return;wasActive=true;frames++;const dst=T3[1+oi],prev=T3[2-oi],f=axiomPulse.fx;g.bindFramebuffer(g.FRAMEBUFFER,dst.fb);g.viewport(0,0,W,H);use(prg);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,prev.tex);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,T3[0].tex);ii(prg,'scene',0);ii(prg,'fb',1);uv(prg,'res',W,H);
  for(const k of ['rgb','flash','shockR','shockA','glitch','trails','fbZoom','fbRot','grain'])u(prg,k,f[k]);u(prg,'t',clock);g.drawArrays(g.TRIANGLES,0,3);
  g.bindFramebuffer(g.READ_FRAMEBUFFER,dst.fb);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null);g.blitFramebuffer(0,0,W,H,0,0,W,H,g.COLOR_BUFFER_BIT,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0);oi=1-oi}
 return {begin,end,stats:()=>({active,frames,size:[W,H]})};
})();
let pulseClock=null;function pulseTick(){const d=pulseClock===null?0:clock-pulseClock;pulseClock=clock;axiomPulse.step(offline&&typeof offlineFps!=='undefined'&&offlineFps?1/offlineFps:d)}
{const s0=window.axiomOffline.init;window.axiomOffline.init=function(){axiomPulse.reset();pulseClock=null;return s0.apply(this,arguments)}}
/* ===== /PULSE ===== */

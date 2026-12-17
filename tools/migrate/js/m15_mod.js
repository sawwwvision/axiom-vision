/* ===== AUTO MOD (m15) ===== */
// 音で動かす：作ってあるパラメーター（細かさ・強さ・物質感・光学・音の力・相互作用・寄り・回転・発光・彩度・色相・露出・うねり・残像）を
// 音の特徴（低音・中音・高音・音量・キック・スネア・ハット・明るさ・うねり・小節）で自動に動かす。
// 割り当ては 8 小節ごと（拍が無い時は 12 秒ごと）に入れ替わるので、同じ揺れだけにならない。
// 音の性格：打撃が少なく立ち上がりがなだらかな音（自然音・柔らかい音）ほど「やわらか」。やわらかい時は淡い配色、
// 揺れ・露光・グリッチ・衝撃波を抑え、ゆっくりした源（うねり・小節・高音の平均）でゆっくり動かす。
const axiomMod=(()=>{
 const P={on:true,amount:1,character:'auto',lock:false};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.mod')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.mod',JSON.stringify(P))}catch(e){}};
 // 動かす先：kind 'val' は既存のつまみ（val() に足す、範囲 0〜1 の単位）。他は描画側で使う
 const TARGETS=[
  {id:'detail',name:'細かさ',kind:'val',depth:.28},{id:'intensity',name:'強さ',kind:'val',depth:.22},
  {id:'materialDepth',name:'物質感',kind:'val',depth:.35},{id:'optics',name:'光学',kind:'val',depth:.35},
  {id:'sonicForce',name:'音の力',kind:'val',depth:.35},{id:'coupling',name:'相互作用',kind:'val',depth:.3},
  {id:'zoom',name:'寄り',depth:.16},{id:'twist',name:'回転',depth:.35},{id:'bloom',name:'発光',depth:.9},
  {id:'sat',name:'彩度',depth:.35},{id:'hue',name:'色相',depth:.22},{id:'ev',name:'露出',depth:.6},
  {id:'warp',name:'うねり',depth:.12},{id:'trails',name:'残像',depth:.35},
  // m17：各カードのつまみ（SHAPE・LINES・PULSE）と光の残響・中央の光・抽象↔具体
  {id:'pace',name:'動き',kind:'val',depth:.3},{id:'novel',name:'変化',kind:'val',depth:.3},
  {id:'lineWidth',name:'線の太さ',depth:.4},{id:'lineSize',name:'線の大きさ',depth:.35},{id:'linePersist',name:'線の残光',depth:.4},
  {id:'impact',name:'衝撃',depth:.6},{id:'reverb',name:'光のリバーブ',depth:.5},{id:'delay',name:'光のディレイ',depth:.45},
  {id:'clarity',name:'抽象↔具体',depth:.55},{id:'light',name:'中央の光',depth:.7}];
 // 音の源。soft：やわらかい時に選ぶ、hard：はっきりした時に選ぶ
 const SOURCES=[
  {id:'low',name:'低音',soft:1,hard:1},{id:'mid',name:'中音',soft:1,hard:1},{id:'high',name:'高音',soft:1,hard:1},
  {id:'energy',name:'音量',soft:1,hard:1},{id:'bright',name:'音の明るさ',soft:1,hard:1},{id:'swell',name:'うねり',soft:1,hard:0},
  {id:'bar',name:'小節',soft:1,hard:1},{id:'kick',name:'キック',soft:0,hard:1},{id:'snare',name:'スネア',soft:0,hard:1},{id:'hat',name:'ハット',soft:0,hard:1}];
 const S={low:0,mid:0,high:0,energy:0,bright:.5,swell:0,bar:0,kick:0,snare:0,hat:0};
 const off={},out={zoom:0,twist:0,bloom:0,sat:0,hue:0,ev:0,warp:0,trails:0,lineWidth:0,lineSize:0,linePersist:0,impact:0,reverb:0,delay:0,clarity:0,light:0},rawOff={},rawOut={};let fading=[];
 let routes=[],pk=0,ps=0,lastBar=-1,bars=0,since=0,soft=.5,softRaw=.5,onsetRate=0,jag=0,prevE=0,slowE=0,isSoft=false,changes=0,lastLink='';
 const norm={};// 源ごとの自動ゲイン（最近の最大で割る）
 function pickRoutes(){const pool=SOURCES.filter(s=>isSoft?s.soft:s.hard),tg=TARGETS.filter(t=>!window.axiomFlow||axiomFlow.ok('mod',t.id));fading=fading.concat(routes).filter(r=>r.w>.01);routes=[];
  for(let k=0;k<7&&tg.length;k++){const t=tg.splice(Math.floor(rng()*tg.length),1)[0],s=pool[Math.floor(rng()*pool.length)];routes.push({t,s,sign:rng()<.25?-1:1,v:0,w:0})}changes++}
 function features(dt){const st=window.axiomPulse?axiomPulse.stats():null,e=st?st.env:{low:lo,mid:mi,high:hi,all:energy};
  const tot=e.low+e.mid+e.high+1e-4;
  const raw={low:e.low,mid:e.mid,high:e.high,energy:e.all,bright:(e.high+.5*e.mid)/tot,kick:st?Math.min(1,st.kick):onset,snare:st?Math.min(1,st.snare):0,hat:st?Math.min(1,st.hat):0};
  slowE+=(e.all-slowE)*(1-Math.exp(-dt/2.5));raw.swell=Math.max(0,Math.min(1,.5+(e.all-slowE)*2.5));
  raw.bar=st&&st.bpm>0&&st.conf>.35?.5+.5*Math.sin(2*Math.PI*st.barPhase):.5+.5*Math.sin(clock*.6);
  // やわらかい時は全部の源をゆっくり（0.6 秒）、はっきりした時は打撃は速く
  for(const k in S){const fast=k==='kick'||k==='snare'||k==='hat',v=raw[k];norm[k]=Math.max(v,(norm[k]||.2)*Math.exp(-dt/6),.08);const x=Math.min(1,v/norm[k]),tau=soft>.5?.6:fast?.04:.18,up=x>S[k];S[k]+=(x-S[k])*(1-Math.exp(-dt/(up?tau*.5:tau*1.6)))}
  // 音の性格：キック・スネアの頻度（3 秒平均、毎秒）。0.7 回以下＝やわらか、2 回以上＝はっきり。jag（音量の急な変化）は表示用
  const kk=st?st.kick:onset,ss=st?st.snare:0,hits=(kk>.8&&pk<=.8?1:0)+(ss>.8&&ps<=.8?.7:0);pk=kk;ps=ss;onsetRate=onsetRate*Math.exp(-dt/3)+hits/3;
  const d=Math.abs(e.all-prevE)/Math.max(dt,1/240);prevE=e.all;jag+=(Math.min(20,d/(slowE+.05))-jag)*(1-Math.exp(-dt/2.5));
  const punch=Math.max(0,Math.min(1,(onsetRate-.7)/1.3));softRaw=e.all<.04?softRaw:1-punch;
  let target=P.character==='soft'?1:P.character==='hard'?0:softRaw;
  // SAE の「環境音」チャンネルは自然音として扱う
  if(P.character==='auto'&&typeof source!=='undefined'&&source.startsWith('SAE')&&$('linkch')&&$('linkch').value==='2')target=Math.max(target,.8);
  soft+=(target-soft)*(1-Math.exp(-dt/(P.character==='auto'?2.5:.4)));
  const was=isSoft;isSoft=was?soft>.42:soft>.58;if(isSoft!==was){if(window.axiomLumen&&axiomLumen.setSoft)axiomLumen.setSoft(isSoft);if(!P.lock)pickRoutes()}}
 function step(dt){dt=Math.max(0,Math.min(.1,dt||0));if(!dt)return;features(dt);for(const k in rawOff)rawOff[k]=0;for(const k in rawOut)rawOut[k]=0;
  if(!routes.length)pickRoutes();
  const st=window.axiomPulse?axiomPulse.stats():null;since+=dt;
  if(!P.lock&&!offline&&!replay){if(st&&st.bpm>0&&st.conf>.45){if(st.barPhase+.5<lastBar){bars++;if(bars%8===0){pickRoutes();since=0}}lastBar=st.barPhase}else if(since>12){pickRoutes();since=0}}
  if(offline&&since>12){pickRoutes();since=0}
  const A=P.on?P.amount*(isSoft?.8:1):0,fw=1-Math.exp(-dt/.9);
  for(const r of routes)r.w+=(1-r.w)*fw;for(const r of fading)r.w*=1-fw;fading=fading.filter(r=>r.w>.01);
  for(const r of routes.concat(fading)){const x=S[r.s.id],v=(r.sign>0?x:x-1)*r.t.depth*A*r.w;r.v=v;if(r.t.kind==='val')rawOff[r.t.id]=(rawOff[r.t.id]||0)+v;else rawOut[r.t.id]=(rawOut[r.t.id]||0)+v}
  // 出力はもう一段なめらかに（はっきり 0.12 秒、やわらか 0.5 秒）。打撃の源は速いまま通す
  const k=1-Math.exp(-dt/(.12+.38*soft));for(const id of new Set([...Object.keys(rawOff),...Object.keys(off)]))off[id]=(off[id]||0)+((rawOff[id]||0)-(off[id]||0))*k;
  for(const id in out)out[id]+=((rawOut[id]||0)-out[id])*k}
 // 打撃の演出（揺れ・露光・グリッチ・衝撃波）の倍率：やわらかいほど小さく
 function reset(){for(const k in off)off[k]=0;for(const k in out)out[k]=0;fading=[];for(const k in S)S[k]=k==='bright'?.5:0;for(const k in norm)delete norm[k];soft=softRaw=.5;onsetRate=jag=prevE=slowE=0;pk=ps=0;isSoft=false;lastBar=-1;bars=since=0;if(window.axiomLumen&&axiomLumen.resetAuto)axiomLumen.resetAuto();routes=[];pickRoutes();fading=[]}
 const punchScale=()=>Math.max(0,(1-.85*soft)*(1+out.impact));
 // 点滅（露光）とグリッチは「はっきり」と分かってから（最初は中間 0.5 から始まるので、判定がつくまで点滅しない）
 const flashGate=()=>Math.max(0,Math.min(1,(.45-soft)/.3));
 return {params:P,save,set(k,v){P[k]=v;if(k==='lock'&&!v)since=0;save()},step,off,out,routes:()=>routes,targets:TARGETS,reset,reshuffle(){pickRoutes();since=0},
  punchScale,flashGate,soft:()=>soft,isSoft:()=>isSoft,sources:S,
  lumen:()=>({ev:out.ev+.2*soft,react:1-.6*soft,bloom:Math.max(.2,1+out.bloom+.25*soft),sat:Math.max(.2,1+out.sat-.3*soft),hue:Math.max(0,out.hue),milk:.5*soft}),
  stats:()=>({soft:+soft.toFixed(3),softRaw:+softRaw.toFixed(3),isSoft,onsetRate:+onsetRate.toFixed(2),jag:+jag.toFixed(2),changes,routes:routes.map(r=>`${r.s.id}>${r.t.id}`),fading:fading.length,off:{...off},out:{...out}})};
})();
window.axiomMod=axiomMod;
// 描画への接続：PULSE の打撃演出・うねり・残像・カメラ
pulseTick=(base=>function(){base();const dt=offline?1/offlineFps:Math.max(0,Math.min(.1,clock-(pulseTick.lastC??clock)));pulseTick.lastC=clock;axiomMod.step(dt||1/60)})(pulseTick);
lumenWarp=(base=>()=>{const w=base(),s=axiomMod.soft(),k=axiomMod.params.on?1:0;return [w[0]*(1-.45*s)*.75+k*Math.max(0,axiomMod.out.warp),w[1]*(1-.9*s)]})(lumenWarp);
cameraAt=(base=>T=>{const c=base(T),o=axiomMod.out;return {...c,zoom:c.zoom*(1+o.zoom),twist:c.twist+o.twist}})(cameraAt);
axiomOffline.init=(base=>function(...a){const r=base.apply(this,a);axiomMod.reset();return r})(axiomOffline.init);

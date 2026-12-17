/* ===== DREAM (m16, m17) ===== */
// 幻想的で滑らかに：
// - 中央の光：以前は画面中央に固定の明るさ（exp(-.13r²)）があり、いつも真ん中に丸い光が出ていた。
//   光のたまりは漂い、形は 円・輪・帯・散らばる・なし。AUTO では小節や打撃で形と有無がすばやく（0.5 秒で）移り変わる。
//   存在（0〜100%）で強さを決める。キックの衝撃波と波紋も光のたまりから出る。
// - 現れては消える（emerge）：中央の物体（液体金属・透明体・超立方体・結び目）は 30 秒ほどの周期で背景に溶け、また現れる。
// - 溶け合い（melt）：座標をゆっくり流し、形の移り変わりの間は大きく流す。
// - 抽象 ↔ 具体（clarity）：0 に近いほど溶けて流れる抽象、1 に近いほどくっきり具体。AUTO では音の盛り上がりで具体へ。
const axiomDream=(()=>{
 const SHAPES=[{id:'circle',name:'円'},{id:'ring',name:'輪'},{id:'band',name:'帯'},{id:'scatter',name:'散らばる'},{id:'none',name:'なし'}];
 const P={melt:.7,emerge:true,light:.55,shape:'auto',clarity:.5,clarityAuto:true};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.dream')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.dream',JSON.stringify(P))}catch(e){}};
 const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 const W=[0,0,0,0];let autoShape='scatter',barsN=0,lastT=null,lastBar=0,nextAt=0,lastKick=0,lang=0,langT=0,clar=.5,lampEnv=1,shapeChanges=0;
 let last={pool:[0,0,.13],emerge:1,melt:P.melt,shape:[0,0,0,1],lamt:0,lang:0,clarity:.5,shapeName:'scatter'};
 function pickAuto(){const opts=SHAPES.map(s=>s.id).filter(x=>x!==autoShape&&(!window.axiomFlow||axiomFlow.ok('light',x)));if(!opts.length)return;autoShape=opts[Math.floor(rng()*opts.length)];langT=rng()*Math.PI;shapeChanges++}
 function frame(){const T=clock,sd=(seed%97)*.37,M=window.axiomMod,soft=M?M.soft():.5,en=M?M.sources.swell:0,mo=M?M.out:{};
  let dt=lastT===null?1/60:T-lastT;if(!(dt>=0)||dt>.25)dt=1/60;lastT=T;
  // AUTO：拍があれば 2 小節ごと、無ければ 5〜9 秒ごと。強いキックでも（最短 1.5 秒）
  if(P.shape==='auto'){const st=window.axiomPulse?axiomPulse.stats():null;let go=false;
   if(nextAt-T>30)nextAt=T;if(st&&st.bpm>0&&st.conf>.45){if(st.barPhase+.5<lastBar){barsN++;if(barsN%2===0)go=true}lastBar=st.barPhase}else if(T>=nextAt){go=true;nextAt=T+5+4*rng()}
   const kk=st?st.kick:0;if(kk>.9&&lastKick<=.9&&soft<.4&&rng()<.18)go=true;lastKick=kk;if(go)pickAuto()}
  const cur=P.shape==='auto'?autoShape:P.shape,ix=SHAPES.findIndex(s=>s.id===cur),k=1-Math.exp(-dt/.5);
  for(let i=0;i<4;i++)W[i]+=((i===ix?1:0)-W[i])*k;lang+=(langT-lang)*(1-Math.exp(-dt/1.5));
  // 存在：つまみ＋音（中央の光の割り当て）。AUTO の時は音量の山で少し強く
  lampEnv+=((P.shape==='auto'?.6+.4*(M?M.sources.energy:0):1)-lampEnv)*(1-Math.exp(-dt/.4));
  const lamt=Math.max(0,Math.min(1,P.light*lampEnv+(mo.light||0)));
  const cx=.42*Math.sin(T*.029+sd)+.12*Math.sin(T*.083+1.7*sd),cy=.27*Math.sin(T*.041+1.3+sd)+.08*Math.sin(T*.11);
  const focus=ss(.25,.85,.5+.5*Math.sin(T*2*Math.PI/37+sd*2)),kk2=.015+.17*focus*(1-.5*soft)+.03*en;
  const bump=ss(.6,.92,.5+.5*Math.sin(T*2*Math.PI/31+sd*3)),em=P.emerge?1-.85*bump:1;
  const ct=P.clarityAuto?Math.max(0,Math.min(1,.25+.6*(M?M.sources.swell:.5)+.15*(M?M.sources.energy:0))):P.clarity;
  clar+=(Math.max(0,Math.min(1,ct+(mo.clarity||0)))-clar)*(1-Math.exp(-dt/(P.clarityAuto?2.5:.4)));
  last={pool:[cx,cy,kk2],emerge:em,melt:P.melt,shape:W.slice(),lamt,lang,clarity:clar,shapeName:cur};return last}
 function reset(){autoShape='scatter';barsN=0;lastT=null;lastBar=0;nextAt=0;lastKick=0;lang=langT=0;clar=.5;lampEnv=1;W.fill(0);W[3]=1}
 return {SHAPES,next:pickAuto,current:()=>autoShape,params:P,set(k,v){P[k]=v;save()},frame,reset,stats:()=>({...last,shapeChanges,params:{...P}})};
})();
window.axiomDream=axiomDream;
axiomOffline.init=(base=>function(...a){const r=base.apply(this,a);axiomDream.reset();return r})(axiomOffline.init);

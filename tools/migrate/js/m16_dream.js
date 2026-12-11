/* ===== DREAM (m16) ===== */
// 幻想的で滑らかに：
// - 光のたまり（pool）：以前は画面中央に固定の明るさ（exp(-.13r²)）があり、いつも真ん中に丸い光が出ていた。
//   中心をゆっくり漂わせ、絞り（焦点）を 37 秒ほどの周期で 広がる⇔集まる に変える。キックの衝撃波もそこから出る。
// - 現れては消える（emerge）：中央の物体（液体金属・透明体・超立方体・結び目）は 30 秒ほどの周期で 背景に溶け、また現れる（ノイズの形で崩れる）。
//   模様のエンジンも少しだけ溶ける。
// - 溶け合い（melt）：座標をゆっくり流し、形の移り変わりの間は大きく流す（液体のように溶けて次へ）。
const axiomDream=(()=>{
 const P={melt:.7,emerge:true};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.dream')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.dream',JSON.stringify(P))}catch(e){}};
 const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 let last={pool:[0,0,.13],emerge:1,melt:P.melt};
 function frame(){const T=clock,sd=(seed%97)*.37,soft=window.axiomMod?axiomMod.soft():.5,en=window.axiomMod?axiomMod.sources.swell:0;
  const cx=.42*Math.sin(T*.029+sd)+.12*Math.sin(T*.083+1.7*sd),cy=.27*Math.sin(T*.041+1.3+sd)+.08*Math.sin(T*.11);
  const focus=ss(.25,.85,.5+.5*Math.sin(T*2*Math.PI/37+sd*2));const k=.015+.17*focus*(1-.5*soft)+.03*en;
  const bump=ss(.6,.92,.5+.5*Math.sin(T*2*Math.PI/31+sd*3)),em=P.emerge?1-.85*bump:1;
  last={pool:[cx,cy,k],emerge:em,melt:P.melt};return last}
 return {params:P,set(k,v){P[k]=v;save()},frame,stats:()=>({...last,params:{...P}})};
})();
window.axiomDream=axiomDream;

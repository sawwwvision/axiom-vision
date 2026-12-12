/* ===== FX (m17) ===== */
// 光のリバーブ：前の画をにじませながら長く残す（残響の尾）。光のディレイ：間隔ごとの画をこだまのように重ねる（拍に合わせる）。
// どちらも AUTO MOD の割り当て先（音で増減する）。
const axiomFX=(()=>{
 const P={reverb:.25,delay:.15,beats:.5};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.fx')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.fx',JSON.stringify(P))}catch(e){}};
 const cl=x=>Math.max(0,Math.min(1,x));
 function now(){const o=window.axiomMod?axiomMod.out:{},st=window.axiomPulse?axiomPulse.stats():null,bpm=st&&st.bpm>0&&st.conf>.45?st.bpm:120;
  return {reverb:cl(P.reverb+(o.reverb||0)),delay:cl(P.delay+(o.delay||0)),interval:Math.max(.08,60/bpm*P.beats)}}
 return {params:P,set(k,v){P[k]=v;save()},now};
})();
window.axiomFX=axiomFX;
axiomOffline.init=(base=>function(...a){const r=base.apply(this,a);if(window.lumenPost&&lumenPost.clearEcho)lumenPost.clearEcho();return r})(axiomOffline.init);

/* ===== FUN・FLOW (m18) ===== */
// 自動の流れ（フロー）に入れるもの／外すものを選ぶ表。テンプレート・中央の光の形・配色・音で動かすつまみ。
const axiomFlow=(()=>{let X={};try{X=JSON.parse(localStorage.getItem('av.flow')||'{}')}catch(e){}
 const save=()=>{try{localStorage.setItem('av.flow',JSON.stringify(X))}catch(e){}};
 const ok=(cat,id)=>!(X[cat]&&X[cat].includes(String(id)));
 function set(cat,id,on){id=String(id);const l=(X[cat]||[]).filter(v=>v!==id);if(!on)l.push(id);X[cat]=l;save()}
 function setAll(cat,ids,on){X[cat]=on?[]:ids.map(String);save()}
 return {ok,set,setAll,excluded:cat=>(X[cat]||[]).slice(),clear(){X={};save()}};
})();
window.axiomFlow=axiomFlow;
/* ===== /FUN・FLOW ===== */

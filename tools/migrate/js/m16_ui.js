/* ===== UI DREAM (m16) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const card=$('avLook'),D=axiomDream;if(!card)return;const macro=card.querySelector('.avMacro'),row=card.querySelector('.avDir');
const r=mk('input',{type:'range',min:0,max:100,step:1,value:Math.round(D.params.melt*100),'aria-label':'溶け合い'}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
const upd=()=>show.textContent=r.value+'%';r.oninput=()=>{D.set('melt',+r.value/100);upd()};upd();
macro.append(mk('label',{title:'形がゆっくり流れ、次の形へ溶けるように移る'},mk('span',{},'溶け合い',mk('small',{},'MELT')),show,o,r));
const em=mk('button',{type:'button',title:'中央の物体が背景に溶けて、また現れる（約 30 秒の周期）'});const sync=()=>{em.textContent=D.params.emerge?'◐ 現れては消える ON':'◐ 現れては消える OFF';em.classList.toggle('on',D.params.emerge)};
em.onclick=()=>{D.set('emerge',!D.params.emerge);sync()};sync();if(row)row.append(em);
})();
/* ===== /UI DREAM ===== */

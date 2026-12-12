/* ===== UI LOOK (m13) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel'),Lm=axiomLumen;if(!panel)return;
const card=mk('div',{class:'avCard',id:'avLook'}),tog=mk('button',{type:'button',class:'avMini',title:'光と色（HDR・発光・配色・全体の音反応）'});card.append(mk('h3',{},'LOOK / 光と色',tog));
const chips=mk('div',{class:'avChips avLooks'});const all=[{id:'auto',name:'AUTO'},...Lm.LOOKS];
const sw=L=>L.sh?`linear-gradient(135deg,rgb(${L.sh.map(v=>Math.round(v*200)).join(',')}),rgb(${L.hi.map(v=>Math.round(v*255)).join(',')}))`:'conic-gradient(#5cc,#e94,#a6f,#cf5,#5cc)';
for(const L of all){const b=mk('button',{type:'button','data-id':L.id,title:L.id==='auto'?'8 小節ごとに配色を替える':L.name},mk('i',{style:`background:${sw(L)}`}),L.name);b.onclick=()=>{Lm.set('look',L.id);sync()};chips.append(b)}card.append(chips);
const macro=mk('div',{class:'avMacro'});card.append(macro);
function knob(label,sub,key,min,max,scale,fmt){const r=mk('input',{type:'range',min,max,step:1,value:Math.round(Lm.params[key]*scale),'aria-label':label}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
 const upd=()=>show.textContent=fmt(+r.value);r.oninput=()=>{Lm.set(key,+r.value/scale);upd()};upd();macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),show,o,r))}
knob('全体反応','REACT','react',0,200,100,v=>v+'%');knob('露出','EXPOSURE','ev',-200,300,100,v=>(v>=0?'+':'')+(v/100).toFixed(1)+' EV');knob('発光','BLOOM','bloom',0,200,100,v=>v+'%');knob('彩度','SATURATION','sat',0,200,100,v=>v+'%');
const row=mk('div',{class:'avDir',style:'margin-top:10px'}),cut=mk('button',{type:'button',title:'拍が取れている時、4 小節でカメラがゆっくり動き、8 小節で配色が移ろう'});row.append(cut);card.append(row);
const note=mk('p',{class:'avNote'});card.append(note);
function sync(){chips.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.id===Lm.params.look));tog.textContent=Lm.params.on?'ON':'OFF';tog.classList.toggle('on',Lm.params.on);card.classList.toggle('off',!Lm.params.on);cut.textContent=Lm.params.cut?'〜 小節で移ろう ON':'〜 小節で移ろう OFF';cut.classList.toggle('on',Lm.params.cut)}
tog.onclick=()=>{Lm.set('on',!Lm.params.on);sync()};cut.onclick=()=>{Lm.set('cut',!Lm.params.cut);sync()};sync();
setInterval(()=>{const st=window.lumenPost?lumenPost.stats():{};note.textContent=`${st.hdr?'HDR':'LDR'} · ${Lm.lookName()}${Lm.params.look==='auto'?'（AUTO）':''} · 配色の移ろい ${Lm.edit.cuts} 回`},700);
const pulse=$('avPulse');if(pulse)pulse.before(card);else panel.append(card);
})();
/* ===== /UI LOOK ===== */

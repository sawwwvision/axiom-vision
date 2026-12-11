/* ===== UI LINES (m14) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel'),Sc=axiomScope,lvl=$('scopelevel'),md=$('scopemode');if(!panel||!lvl||!md)return;
// 形式の選択肢を新しい描き方に合わせる（値 0〜2 は従来と同じ意味）
md.replaceChildren(...Sc.MODES.map(m=>mk('option',{value:m.v},m.name)));
const NS='http://www.w3.org/2000/svg',icon=id=>{const sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','0 0 40 28');const p=document.createElementNS(NS,'path');let d='';const pt=(i,x,y)=>d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
 for(let i=0;i<=120;i++){const t=i/120*Math.PI*2;
  if(id==='liss')pt(i,20+15*Math.sin(3*t+.5),14+11*Math.sin(2*t));
  else if(id==='xy')pt(i,20+13*Math.cos(t)*.7+4*Math.sin(5*t),14+11*Math.sin(t+.9)*.9);
  else if(id==='osc')pt(i,3+34*i/120,14-9*Math.sin(t*2)*Math.exp(-.2*Math.abs(Math.sin(t*5))));
  else if(id==='ring'){const rr=9+2.6*Math.sin(t*7);pt(i,20+rr*Math.cos(t),14+rr*Math.sin(t))}
  else{if(i<=60)pt(i,3+34*i/60,22-3*Math.sin(i/60*Math.PI*6));else pt(i===61?0:1,20+8*Math.sin(3*(i-61)/59*Math.PI*2),11+6*Math.sin(2*(i-61)/59*Math.PI*2))}}
 p.setAttribute('d',d);sv.append(p);return sv};
const card=mk('div',{class:'avCard',id:'avLines'}),tog=mk('button',{type:'button',class:'avMini',title:'オシロスコープ・リサージュ図形（キー L で形式を切り替え）'});card.append(mk('h3',{},'LINES / オシロ・リサージュ',tog));
const grid=mk('div',{class:'avLineModes'});for(const m of Sc.MODES){const b=mk('button',{type:'button','data-v':m.v,title:m.name},icon(m.id),mk('span',{},m.name));b.onclick=()=>{md.value=m.v;md.dispatchEvent(new Event('change',{bubbles:true}));if(+lvl.value<5)setLevel(Number(localStorage.getItem('av.scopeLast'))||80);sync()};grid.append(b)}card.append(grid);
const macro=mk('div',{class:'avMacro'});card.append(macro);
function setLevel(v){lvl.value=v;lvl.dispatchEvent(new Event('input',{bubbles:true}));if(v>0)try{localStorage.setItem('av.scopeLast',v)}catch(e){}}
const knobs=[];function knob(label,sub,get,set,fmt){const r=mk('input',{type:'range',min:0,max:100,step:1,value:Math.round(get()),'aria-label':label}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
 const upd=()=>show.textContent=fmt(+r.value);r.oninput=()=>{set(+r.value);upd();sync()};upd();knobs.push(()=>{if(document.activeElement!==r){r.value=Math.round(get());upd()}});macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),show,o,r))}
knob('明るさ','LEVEL',()=>+lvl.value,v=>setLevel(v),v=>v+'%');
knob('太さ','WIDTH',()=>Sc.params.width*100,v=>Sc.set('width',v/100),v=>v+'%');
knob('残光','AFTERGLOW',()=>Sc.params.persist*100,v=>Sc.set('persist',v/100),v=>{const t=.02+(v/100)**2*.6;return t<.1?Math.round(t*1000)+' ms':t.toFixed(2)+' 秒'});
knob('大きさ','SIZE',()=>Sc.params.size/1.4*100,v=>Sc.set('size',v/100*1.4),v=>v+'%');
knob('線を主役に','FORMS DIM',()=>Sc.params.solo/.9*100,v=>Sc.set('solo',v/100*.9),v=>v?'形 '+(100-v)+'%':'重ねる');
const note=mk('p',{class:'avNote'});card.append(note);
function sync(){const on=+lvl.value>0;tog.textContent=on?'ON':'OFF';tog.classList.toggle('on',on);card.classList.toggle('off',!on);grid.querySelectorAll('button').forEach(b=>b.classList.toggle('on',on&&+b.dataset.v===+md.value));knobs.forEach(f=>f())}
tog.onclick=()=>{setLevel(+lvl.value>0?0:Number(localStorage.getItem('av.scopeLast'))||80);sync()};
lvl.addEventListener('input',sync);md.addEventListener('change',sync);
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='l'||e.key==='L'){const on=+lvl.value>0;md.value=on?(+md.value+1)%Sc.MODES.length:md.value;md.dispatchEvent(new Event('change',{bubbles:true}));if(!on)setLevel(Number(localStorage.getItem('av.scopeLast'))||80);sync()}});
setInterval(()=>{sync();const st=Sc.stats(),sr=an?ac.sampleRate:(linkLive?linkSR:48000);note.textContent=+lvl.value>0?`${Sc.MODES[st.mode]?.name||''} · ${st.period?'音の高さ '+Math.round(sr/st.period)+' Hz':'音の高さ —'} · ${st.path==='gpu'?'HDR で発光':'2D'}`:'OFF · キー L で表示と形式の切り替え'},500);
sync();const look=$('avLook');if(look)look.before(card);else panel.append(card);
})();
/* ===== /UI LINES ===== */

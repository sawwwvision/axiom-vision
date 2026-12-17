/* ===== UI FUN・FLOW (m18) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel');if(!panel)return;const FL=axiomFlow;
function knob(macro,label,sub,get,set,fmt){const r=mk('input',{type:'range',min:0,max:100,step:1,value:Math.round(get()),'aria-label':label}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
 const upd=()=>show.textContent=fmt(+r.value);r.oninput=()=>{set(+r.value);upd()};upd();macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),show,o,r));return r}
// フロー：自動の流れに入れるもの
const wc=mk('div',{class:'avCard',id:'avFlow'});wc.append(mk('h3',{},'FLOW / 自動の流れに入れる'));
wc.append(mk('p',{class:'avNote'},'点いているものだけが自動で選ばれます。押すと入れる／外すが切り替わります。'));
const short=n=>{const p=n.split(' / ');return p[1]||p[0]};
const SECTIONS=[
 {cat:'form',name:'テンプレート',hint:'DIRECTOR が次に選ぶ形',items:()=>names.map((n,i)=>({id:i,name:short(n)}))},
 {cat:'light',name:'中央の光の形',hint:'CENTER LIGHT が AUTO の時',items:()=>axiomDream.SHAPES},
 {cat:'look',name:'配色',hint:'LOOK が AUTO の時',items:()=>axiomLumen.LOOKS.filter(L=>L.id!=='natural'&&L.id!=='mono').map(L=>({id:L.id,name:L.name}))},
 {cat:'mod',name:'音で動かすつまみ',hint:'AUTO MOD の行き先',items:()=>axiomMod.targets.map(t=>({id:t.id,name:t.name}))}];
const grids={};
function onChange(cat,id){if(cat==='form'){if(!FL.ok('form',b)){const nb=choose();if(nb!==a){b=nb;$('b').value=b}}}
 else if(cat==='light'){const d=axiomDream;if(!FL.ok('light',d.current()))d.next()}
 else if(cat==='look'){if(axiomLumen.params.look==='auto')axiomLumen.nextLook()}
 else if(cat==='mod'){if(axiomMod.routes().some(r=>!FL.ok('mod',r.t.id)))axiomMod.reshuffle()}}
for(const S of SECTIONS){const det=mk('details',{class:'avFlowSec','data-cat':S.cat});if(S.cat==='form')det.open=true;const cnt=mk('span',{class:'avFlowCnt'});
 const all=mk('button',{type:'button',class:'avFlowAll'},'全部'),none=mk('button',{type:'button',class:'avFlowAll'},'外す');
 det.append(mk('summary',{},mk('b',{},S.name),mk('small',{},S.hint),cnt,all,none));const grid=mk('div',{class:'avFlowGrid'});det.append(grid);grids[S.cat]={grid,cnt,S};
 for(const it of S.items()){const bt=mk('button',{type:'button','data-id':String(it.id),'aria-pressed':'true'},it.name);bt.onclick=()=>{const on=!FL.ok(S.cat,it.id);
   if(!on&&S.cat!=='mod'&&S.items().filter(x=>FL.ok(S.cat,x.id)).length<=1)return flash(bt);FL.set(S.cat,it.id,on);onChange(S.cat,it.id);sync()};grid.append(bt)}
 const stop=e=>{e.preventDefault();e.stopPropagation()};
 all.onclick=e=>{stop(e);FL.setAll(S.cat,S.items().map(x=>x.id),true);S.items().forEach(x=>onChange(S.cat,x.id));sync()};
 none.onclick=e=>{stop(e);const ids=S.items().map(x=>x.id);if(S.cat==='mod'){FL.setAll(S.cat,ids,false)}else{const keep=S.cat==='form'?a:S.cat==='light'?axiomDream.current():(axiomLumen.lookName&&ids.find(i=>axiomLumen.LOOKS.find(L=>L.id===i&&L.name===axiomLumen.lookName())))||ids[0];FL.setAll(S.cat,ids.filter(i=>String(i)!==String(keep)),false)}ids.forEach(x=>onChange(S.cat,x));sync()};
 wc.append(det)}
function flash(bt){bt.classList.add('avNope');setTimeout(()=>bt.classList.remove('avNope'),500)}
function sync(){
 for(const cat in grids){const{grid,cnt,S}=grids[cat];let n=0,t=0;grid.querySelectorAll('button').forEach(b=>{const on=FL.ok(cat,b.dataset.id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);t++;if(on)n++;});cnt.textContent=`${n}/${t}`}}
setInterval(()=>{if(document.hidden)return;
 const cur=a,nx=b;for(const bt of grids.form.grid.querySelectorAll('button'))bt.classList.toggle('now',+bt.dataset.id===cur||+bt.dataset.id===nx);},400);
sync();const after=$('avFX')||$('avLook');if(after)after.after(wc);else panel.append(wc);
window.axiomFlowUI={sync};
})();
/* ===== /UI FUN・FLOW ===== */

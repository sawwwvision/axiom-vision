/* ===== UI FUN・FLOW (m18) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel');if(!panel)return;const F=axiomFun,FL=axiomFlow;
function knob(macro,label,sub,get,set,fmt){const r=mk('input',{type:'range',min:0,max:100,step:1,value:Math.round(get()),'aria-label':label}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
 const upd=()=>show.textContent=fmt(+r.value);r.oninput=()=>{set(+r.value);upd()};upd();macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),show,o,r));return r}
// 面白エフェクト
const fc=mk('div',{class:'avCard',id:'avFun'});fc.append(mk('h3',{},'FUN / 面白エフェクト'));
const MODES=[['off','切'],['on','常に'],['flow','流れで']],segs={};
const ico={moji:'縺',cat:'🐈'},sub={moji:'画面が化けた文字で描き直される。スネアやハットで字が入れ替わり、行がずれる',cat:'光の猫が座る。目がキックで光り、まばたきし、しっぽは低音で揺れ、耳はハットでぴくっと動く'};
for(const e of F.LIST){const row=mk('div',{class:'avFunRow'});const seg=mk('div',{class:'avFunSeg',role:'group','aria-label':e.name});
 for(const[m,n]of MODES){const b=mk('button',{type:'button','data-m':m,title:m==='flow'?'自動の流れの中で時々現れて、ヌルッと消える':m==='on'?'ずっと出す':'出さない'},n);b.onclick=()=>{F.set(e.id,'mode',m);if(m==='flow')FL.set('fun',e.id,true);sync()};seg.append(b)}
 segs[e.id]=seg;row.append(mk('div',{class:'avFunName',title:sub[e.id]},mk('b',{},ico[e.id]),e.name),seg);fc.append(row);
 const mm=mk('div',{class:'avMacro'});fc.append(mm);knob(mm,'強さ',e.id==='moji'?'MOJIBAKE':'CAT',()=>F.params[e.id].amt*100,v=>F.set(e.id,'amt',v/100),v=>v+'%');
 if(e.id==='moji')knob(mm,'字の大きさ','GLYPH SIZE',()=>F.params.moji.size*100,v=>F.set('moji','size',v/100),v=>v<34?'小':v>66?'大':'中')}
const fnote=mk('p',{class:'avNote'});fc.append(fnote);
// フロー：自動の流れに入れるもの
const wc=mk('div',{class:'avCard',id:'avFlow'});wc.append(mk('h3',{},'FLOW / 自動の流れに入れる'));
wc.append(mk('p',{class:'avNote'},'点いているものだけが自動で選ばれます。押すと入れる／外すが切り替わります。'));
const short=n=>{const p=n.split(' / ');return p[1]||p[0]};
const SECTIONS=[
 {cat:'form',name:'テンプレート',hint:'DIRECTOR が次に選ぶ形',items:()=>names.map((n,i)=>({id:i,name:short(n)}))},
 {cat:'fun',name:'面白エフェクト',hint:'「流れで」の時に時々現れる',items:()=>F.LIST},
 {cat:'light',name:'中央の光の形',hint:'CENTER LIGHT が AUTO の時',items:()=>axiomDream.SHAPES},
 {cat:'look',name:'配色',hint:'LOOK が AUTO の時',items:()=>axiomLumen.LOOKS.filter(L=>L.id!=='natural'&&L.id!=='mono').map(L=>({id:L.id,name:L.name}))},
 {cat:'mod',name:'音で動かすつまみ',hint:'AUTO MOD の行き先',items:()=>axiomMod.targets.map(t=>({id:t.id,name:t.name}))}];
const grids={};
function onChange(cat,id){if(cat==='form'){if(!FL.ok('form',b)){const nb=choose();if(nb!==a){b=nb;$('b').value=b}}}
 else if(cat==='light'){const d=axiomDream;if(!FL.ok('light',d.current()))d.next()}
 else if(cat==='look'){if(axiomLumen.params.look==='auto')axiomLumen.nextLook()}
 else if(cat==='mod'){if(axiomMod.routes().some(r=>!FL.ok('mod',r.t.id)))axiomMod.reshuffle()}
 else if(cat==='fun'){F.set(id,'mode',FL.ok('fun',id)?'flow':'off')}}
for(const S of SECTIONS){const det=mk('details',{class:'avFlowSec','data-cat':S.cat});if(S.cat==='form'||S.cat==='fun')det.open=true;const cnt=mk('span',{class:'avFlowCnt'});
 const all=mk('button',{type:'button',class:'avFlowAll'},'全部'),none=mk('button',{type:'button',class:'avFlowAll'},'外す');
 det.append(mk('summary',{},mk('b',{},S.name),mk('small',{},S.hint),cnt,all,none));const grid=mk('div',{class:'avFlowGrid'});det.append(grid);grids[S.cat]={grid,cnt,S};
 for(const it of S.items()){const bt=mk('button',{type:'button','data-id':String(it.id),'aria-pressed':'true'},it.name);bt.onclick=()=>{const on=!FL.ok(S.cat,it.id);
   if(!on&&S.cat!=='fun'&&S.cat!=='mod'&&S.items().filter(x=>FL.ok(S.cat,x.id)).length<=1)return flash(bt);FL.set(S.cat,it.id,on);onChange(S.cat,it.id);sync()};grid.append(bt)}
 const stop=e=>{e.preventDefault();e.stopPropagation()};
 all.onclick=e=>{stop(e);FL.setAll(S.cat,S.items().map(x=>x.id),true);S.items().forEach(x=>onChange(S.cat,x.id));sync()};
 none.onclick=e=>{stop(e);const ids=S.items().map(x=>x.id);if(S.cat==='fun'||S.cat==='mod'){FL.setAll(S.cat,ids,false)}else{const keep=S.cat==='form'?a:S.cat==='light'?axiomDream.current():(axiomLumen.lookName&&ids.find(i=>axiomLumen.LOOKS.find(L=>L.id===i&&L.name===axiomLumen.lookName())))||ids[0];FL.setAll(S.cat,ids.filter(i=>String(i)!==String(keep)),false)}ids.forEach(x=>onChange(S.cat,x));sync()};
 wc.append(det)}
function flash(bt){bt.classList.add('avNope');setTimeout(()=>bt.classList.remove('avNope'),500)}
function sync(){for(const e of F.LIST)segs[e.id].querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===F.params[e.id].mode));
 for(const cat in grids){const{grid,cnt,S}=grids[cat];let n=0,t=0;grid.querySelectorAll('button').forEach(b=>{const on=cat==='fun'?F.params[b.dataset.id].mode!=='off'&&FL.ok('fun',b.dataset.id):FL.ok(cat,b.dataset.id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);t++;if(on)n++;
  if(cat==='fun')b.textContent=S.items().find(x=>x.id===b.dataset.id).name+(F.params[b.dataset.id].mode==='on'?'（常に）':'')});cnt.textContent=`${n}/${t}`}}
setInterval(()=>{if(document.hidden)return;const s=F.stats();const p=x=>Math.round((x||0)*100);
 fnote.textContent=`今：文字化け ${p(s.moji)}% · 猫 ${p(s.cat)}%${s.appear?` · 流れで登場 ${s.appear} 回`:''}`;
 const cur=a,nx=b;for(const bt of grids.form.grid.querySelectorAll('button'))bt.classList.toggle('now',+bt.dataset.id===cur||+bt.dataset.id===nx);},400);
sync();const after=$('avFX')||$('avLook');if(after){after.after(fc);fc.after(wc)}else panel.append(fc,wc);
window.axiomFlowUI={sync};
})();
/* ===== /UI FUN・FLOW ===== */

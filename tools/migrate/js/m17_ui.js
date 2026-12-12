/* ===== UI FX (m17) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel');if(!panel)return;const D=axiomDream,X=axiomFX,M=axiomMod;
function knob(macro,label,sub,get,set,fmt,min=0,max=100){const r=mk('input',{type:'range',min,max,step:1,value:Math.round(get()),'aria-label':label}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
 const upd=()=>show.textContent=fmt(+r.value);r.oninput=()=>{set(+r.value);upd()};upd();macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),show,o,r));return r}
// 中央の光
const lc=mk('div',{class:'avCard',id:'avLight'});lc.append(mk('h3',{},'CENTER LIGHT / 中央の光'));
const chips=mk('div',{class:'avLightShapes'});const all=[{id:'auto',name:'AUTO'},...D.SHAPES];
const ico={auto:'◌',circle:'●',ring:'◯',band:'▬',scatter:'∴',none:'·'};
for(const s of all){const b=mk('button',{type:'button','data-id':s.id,title:s.id==='auto'?'小節や打撃で形と有無がすばやく移り変わる':s.name},mk('b',{},ico[s.id]),s.name);b.onclick=()=>{D.set('shape',s.id);sync()};chips.append(b)}lc.append(chips);
const lm=mk('div',{class:'avMacro'});lc.append(lm);
knob(lm,'存在','PRESENCE',()=>D.params.light*100,v=>D.set('light',v/100),v=>v?v+'%':'なし');
const lnote=mk('p',{class:'avNote'});lc.append(lnote);
// 光の残響
const fc=mk('div',{class:'avCard',id:'avFX'});fc.append(mk('h3',{},'FX / 光の残響'));const fm=mk('div',{class:'avMacro'});fc.append(fm);
knob(fm,'リバーブ','LIGHT REVERB',()=>X.params.reverb*100,v=>X.set('reverb',v/100),v=>v+'%');
knob(fm,'ディレイ','LIGHT DELAY',()=>X.params.delay*100,v=>X.set('delay',v/100),v=>v+'%');
const BEATS=[.25,.5,.75,1,1.5,2];knob(fm,'こだまの間隔','DELAY TIME',()=>Math.max(0,BEATS.indexOf(X.params.beats)),v=>X.set('beats',BEATS[v]),v=>['1/4 拍','1/2 拍','3/4 拍','1 拍','1.5 拍','2 拍'][v],0,5);
knob(fm,'抽象 ↔ 具体','ABSTRACT ↔ CONCRETE',()=>D.params.clarity*100,v=>{D.set('clarity',v/100);D.set('clarityAuto',false);sync()},v=>v<34?'抽象 '+v+'%':v>66?'具体 '+v+'%':v+'%');
const row=mk('div',{class:'avDir',style:'margin-top:8px'}),ca=mk('button',{type:'button',title:'音の盛り上がりで具体に、静かな所で抽象に'});row.append(ca);fc.append(row);
ca.onclick=()=>{D.set('clarityAuto',!D.params.clarityAuto);sync()};
const fnote=mk('p',{class:'avNote'});fc.append(fnote);
function sync(){chips.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.id===D.params.shape));ca.textContent=D.params.clarityAuto?'◑ 抽象↔具体：音で AUTO':'◑ 抽象↔具体：手動';ca.classList.toggle('on',D.params.clarityAuto)}
setInterval(()=>{const d=D.stats(),f=X.now();const nm=(D.SHAPES.find(s=>s.id===d.shapeName)||{}).name||'';lnote.textContent=`今：${nm} · 強さ ${Math.round(d.lamt*100)}%${D.params.shape==='auto'?' · 変化 '+d.shapeChanges+' 回':''}`;
 fnote.textContent=`リバーブ ${Math.round(f.reverb*100)}% · ディレイ ${Math.round(f.delay*100)}%（${f.interval.toFixed(2)} 秒）· ${d.clarity<.4?'抽象':d.clarity>.6?'具体':'中間'} ${Math.round(d.clarity*100)}%`},250);
sync();const look=$('avLook');if(look){look.after(fc);look.before(lc)}else panel.append(lc,fc);
// 音で動いている位置を各つまみに表示（白い点）。つまみ自体は基準のまま
const map=[['形',()=>(M.off.detail||0)*100],['動き',()=>(M.off.pace||0)*100],['強さ',()=>(M.off.intensity||0)*100],['変化',()=>(M.off.novel||0)*100],
 ['太さ',()=>(M.out.lineWidth||0)*100],['残光',()=>(M.out.linePersist||0)*100],['大きさ',()=>(M.out.lineSize||0)*100/1.4*(axiomScope.params.size)],
 ['全体反応',()=>{const m=M.lumen();return (m.react-1)*axiomLumen.params.react*100}],['露出',()=>(M.out.ev||0)*100],['発光',()=>(M.out.bloom||0)*100],['彩度',()=>(M.out.sat||0)*100],
 ['衝撃',()=>(M.out.impact||0)*100],['残像',()=>(M.out.trails||0)*100],['リバーブ',()=>(M.out.reverb||0)*100],['ディレイ',()=>(M.out.delay||0)*100],['存在',()=>(axiomDream.stats().lamt-D.params.light)*100]];
const dots=[];for(const[label,fn]of map)for(const r of panel.querySelectorAll(`input[type=range][aria-label="${label}"]`)){const lab=r.closest('label');if(!lab)continue;lab.classList.add('avHasDot');const d=mk('i',{class:'avModDot','aria-hidden':'true'});lab.append(d);dots.push([r,d,fn])}
setInterval(()=>{if(document.hidden)return;for(const[r,d,fn]of dots){const mn=+r.min,mx=+r.max,dv=M.params.on?fn():0;if(!r.offsetWidth||Math.abs(dv)<.4){d.style.opacity=0;continue}
 const v=Math.max(mn,Math.min(mx,+r.value+dv)),x=r.offsetLeft+8+(r.offsetWidth-16)*(v-mn)/(mx-mn);d.style.opacity=1;d.style.transform=`translate(${x.toFixed(1)}px,${(r.offsetTop+r.offsetHeight/2).toFixed(1)}px)`}},66);
})();
/* ===== /UI FX ===== */

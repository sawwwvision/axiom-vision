/* ===== UI AUTO MOD (m15) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel'),M=axiomMod;if(!panel)return;
const card=mk('div',{class:'avCard',id:'avMod'}),tog=mk('button',{type:'button',class:'avMini',title:'作ったパラメーターを音で自動に動かす'});card.append(mk('h3',{},'AUTO MOD / 音で動かす',tog));
// 音の性格
const seg=mk('div',{class:'avModSeg',role:'group','aria-label':'音の性格'});
for(const[id,label,tip]of [['auto','AUTO','音から自動で判定'],['soft','やわらか','自然音・柔らかい音：淡い色、揺れ・点滅を抑える'],['hard','はっきり','打撃のある音楽：強い打撃の演出']]){const b=mk('button',{type:'button','data-id':id,title:tip},label);b.onclick=()=>{M.set('character',id);sync()};seg.append(b)}
const meter=mk('div',{class:'avModChar'},mk('span',{},'やわらか'),mk('div',{class:'avModTrack'},mk('i',{})),mk('span',{},'はっきり'));card.append(seg,meter);
// 量
const macro=mk('div',{class:'avMacro'});card.append(macro);
const r=mk('input',{type:'range',min:0,max:200,step:1,value:Math.round(M.params.amount*100),'aria-label':'自動の量'}),o=mk('output',{hidden:''}),show=mk('output',{class:'avVal'});
const upd=()=>show.textContent=r.value+'%';r.oninput=()=>{M.set('amount',+r.value/100);upd()};upd();macro.append(mk('label',{},mk('span',{},'自動の量',mk('small',{},'AMOUNT')),show,o,r));
// 今の割り当て
const list=mk('div',{class:'avModRoutes','aria-live':'off'});card.append(list);
const row=mk('div',{class:'avDir',style:'margin-top:8px'}),shuf=mk('button',{type:'button',title:'割り当てを今すぐ入れ替える'},'↻ 入れ替え'),lock=mk('button',{type:'button',title:'今の割り当てを固定（小節ごとの入れ替えを止める）'});row.append(shuf,lock);card.append(row);
const note=mk('p',{class:'avNote'});card.append(note);
shuf.onclick=()=>{M.reshuffle();draw(true)};lock.onclick=()=>{M.set('lock',!M.params.lock);sync()};tog.onclick=()=>{M.set('on',!M.params.on);sync()};
let sig='';const rows=[];
function draw(force){const R=M.routes(),k=R.map(x=>x.s.id+x.t.id+x.sign).join();if(force||k!==sig){sig=k;list.replaceChildren();rows.length=0;
  for(const x of R){const bar=mk('i',{}),el=mk('div',{class:'avModRow'},mk('span',{},x.s.name),mk('b',{title:x.sign<0?'逆向き（音が大きいほど下げる）':''},x.sign<0?'↘':'→'),mk('span',{},x.t.name),mk('div',{class:'avModBar'},bar));list.append(el);rows.push([x,bar])}}
 for(const[x,bar]of rows){const v=Math.max(-1,Math.min(1,x.v/(x.t.depth*Math.max(.01,M.params.amount))));bar.style.left=v<0?(50+50*v)+'%':'50%';bar.style.width=Math.abs(50*v)+'%'}
 meter.querySelector('i').style.left=((1-M.soft())*100).toFixed(1)+'%'}
function sync(){tog.textContent=M.params.on?'ON':'OFF';tog.classList.toggle('on',M.params.on);card.classList.toggle('off',!M.params.on);seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.id===M.params.character));lock.textContent=M.params.lock?'🔒 固定中':'🔓 自動入れ替え';lock.classList.toggle('on',M.params.lock)}
setInterval(()=>{draw(false);const st=M.stats();note.textContent=`${st.isSoft?'やわらか：淡い色・揺れと点滅を抑える':'はっきり：打撃の演出'} · 入れ替え ${st.changes} 回`},120);
sync();draw(true);const lines=$('avLines');if(lines)lines.before(card);else panel.append(card);
})();
/* ===== /UI AUTO MOD ===== */

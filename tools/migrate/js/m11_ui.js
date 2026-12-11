/* ===== UI 2.5 PULSE (m11) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const panel=$('avPanel'),stage=$('stage'),P=axiomPulse;if(!panel)return;
// 反応のカード：打撃ランプ・ビート・BPM・つまみ
const card=mk('div',{class:'avCard',id:'avPulse'}),h=mk('h3',{},'PULSE / 音の反応'),tog=mk('button',{type:'button',class:'avMini',title:'音の衝撃の演出（ズーム・揺れ・残像）'});
h.append(tog);card.append(h);
const lamps=mk('div',{class:'avLamps','aria-hidden':'true'}),L={};for(const[k,t]of [['kick','KICK'],['snare','SNARE'],['hat','HAT']]){L[k]=mk('span',{class:'avLamp'},mk('i'),t);lamps.append(L[k])}
const beats=mk('span',{class:'avBeats'});for(let i=0;i<4;i++)beats.append(mk('i'));const bpm=mk('span',{class:'avBpm'},'— BPM');lamps.append(beats,bpm);
const env=mk('div',{class:'avEnv','aria-hidden':'true'}),EB={};for(const[k,t]of [['low','LOW'],['mid','MID'],['high','HIGH']]){EB[k]=mk('b');env.append(mk('span',{},t,EB[k]))}
// 打撃ランプとエンベロープはステージの下（演奏中に目に入る場所）へ
const bar=mk('div',{id:'avPulseBar','aria-hidden':'true'});bar.append(lamps,env);stage.after(bar);
const macro=mk('div',{class:'avMacro'});card.append(macro);
function knob(label,sub,key,min,max,scale,fmt){const r=mk('input',{type:'range',min,max,step:1,value:Math.round(P.params[key]*scale),'aria-label':label}),o=mk('output',{},'');const show=mk('output',{class:'avVal'},'');
 const upd=()=>{show.textContent=fmt(+r.value)};r.oninput=()=>{P.set(key,+r.value/scale);upd()};upd();
 // 旧エンジンは毎秒 range の直前の要素に「値%」を書くので、ダミーの <output> を直前に置く
 o.hidden=true;macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),show,o,r));return r}
knob('衝撃','IMPACT','impact',0,200,100,v=>v+'%');knob('残像','TRAILS','trails',0,90,100,v=>v+'%');knob('追従','RELEASE','response',0,100,100,v=>Math.round(50+350*v/100)+' ms');
knob('同期','SYNC OFFSET','offsetMs',-150,300,1,v=>(v>0?'+':'')+v+' ms');
const row=mk('div',{class:'avDir',style:'margin-top:10px'}),hit=mk('button',{type:'button',title:'手動で衝撃を入れる（B）'},'◎ HIT'),tap=mk('button',{type:'button',title:'同期補正を 0 ms に戻す'},'同期を 0 に');
hit.onclick=()=>P.hit(1);tap.onclick=()=>{const r=macro.querySelector('input[aria-label="同期"]');r.value=0;r.oninput()};row.append(hit,tap);card.append(row);
const note=mk('p',{class:'avNote'},'');card.append(note);
const syncTog=()=>{tog.textContent=P.params.on?'ON':'OFF';tog.classList.toggle('on',P.params.on);card.classList.toggle('off',!P.params.on);document.body.classList.toggle('pulseOff',!P.params.on)};tog.onclick=()=>{P.set('on',!P.params.on);syncTog()};syncTog();
const shape=[...panel.querySelectorAll('.avCard')].find(x=>/SHAPE/.test(x.querySelector('h3')?.textContent||''));if(shape)shape.after(card);else panel.append(card);
// ステージの右下：ビートと BPM（ライブ表示のみ。録画・投影には入らない）
const sb=mk('div',{id:'avStageBeat','aria-hidden':'true'});for(let i=0;i<4;i++)sb.append(mk('i'));const sbt=mk('span',{},'');sb.append(sbt);stage.append(sb);
const MODE={live:'ローカル音を解析',link:'AXIOM LINK（送信側の解析）',fallback:'録画・再生の値から',demo:'DEMO（仮のビート）'};
let lastNote='';(function loop(){requestAnimationFrame(loop);const s=P.stats();for(const k of ['kick','snare','hat'])L[k].style.setProperty('--v',Math.min(1,s[k]).toFixed(3));
 for(const k of ['low','mid','high'])EB[k].style.width=Math.round(Math.min(1,s.env[k])*100)+'%';
 const bi=Math.floor(s.barPhase*4)%4,on=s.bpm>0;[...beats.children].forEach((x,i)=>x.classList.toggle('on',on&&i===bi));[...sb.children].forEach((x,i)=>{if(x.tagName==='I')x.classList.toggle('on',on&&i===bi)});
 const t=on?`${Math.round(s.bpm)} BPM`:'— BPM';if(bpm.textContent!==t){bpm.textContent=t;sbt.textContent=on?Math.round(s.bpm)+'':''}
 const n=`${MODE[s.mode]||s.mode}${s.linkBeat?' · 拍は送信側':''}${s.conf?` · 拍の確かさ ${Math.round(s.conf*100)}%`:''}`;if(n!==lastNote){lastNote=n;note.textContent=n}})();
// キー：B = HIT
document.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='b'||e.key==='B')P.hit(1)});
// 横長の画面では 16:9（VJ）を既定に。?mode=reel とユーザーの選択（保存）を優先
const F=$('format');let stored=null;try{stored=localStorage.getItem('av.format')}catch(e){}
const want=/[?&]mode=reel\b/.test(location.search)?null:stored||(innerWidth>innerHeight*1.1?'wide':null);
if(want&&F.value!==want){F.value=want;F.dispatchEvent(new Event('change',{bubbles:true}));F.dispatchEvent(new Event('input',{bubbles:true}))}
F.addEventListener('change',e=>{if(e.isTrusted||document.activeElement&&document.activeElement.closest('#avTop'))try{localStorage.setItem('av.format',F.value)}catch(x){}});
const hint=$('avHint');if(hint)hint.textContent='ドラッグ：形 ↔ ／ 動き ↕　ホイール：変形　ダブルクリック：次の形　B：衝撃';
$('avVersion').textContent='2.5.0-dev';window.axiomUI&&(window.axiomUI.version='2.5');
})();
/* ===== /UI 2.5 ===== */

#!/usr/bin/env python3
"""m07: 演奏画面の作り直し（UI 2.4）。機能は削らず、配置と操作方法を変える。docs/UI_REVIEW.md 参照。

- 上：音源（SAE / MIC / FILE / DEMO）を 1 つの切り替えに。右に PROJECTOR・FULLSCREEN。
- 中央：大きなステージ。ステージを直接触って音の形を操作する
    ドラッグ 左右＝形（DETAIL）・上下＝動き（PACE）／ホイール＝2 つの形の間の変形（MORPH）／ダブルクリック＝次の形
- 右（狭い画面では下）：形のギャラリー（23 エンジンの見本画像、系統で絞り込み、押すと 1.2 秒で変形して移る）、
  大きなつまみ 6 つ（形・動き・反応・強さ・変化・波形）、色と様式の切り替え、DIRECTOR / NEXT / HOLD / ♡。
- 下のタブ：リール／スタジオ（映像文法・進化・記録・世界・MIDI/OSC などの既存の区画を折りたたみで）／表示・詳細。
- キーボード：Space 次の形、H 固定、F 全画面、P 投影、R 録画の開始・停止、← → 前後の形。
- 既存の部品は id を保ったまま移すだけ（ハンドラ・試験・外部スクリプトはそのまま動く）。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm07 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'avWork' in s:
    raise SystemExit('m07: already applied')

CSS = r'''
body.av2{background:#0b0d0c}body.av2 main{max-width:1680px;padding:14px 18px 40px}
body.av2 header{margin-bottom:10px}body.av2 h1{font-size:18px;letter-spacing:.32em}
#avTop{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:0 0 10px}
.seg{display:inline-flex;border:1px solid #39443d;border-radius:999px;overflow:hidden;background:#141917}
.seg button{border:0;border-radius:0;background:transparent;padding:9px 16px;letter-spacing:.12em;font-size:12px}
.seg button+button{border-left:1px solid #2c342f}.seg button.on{background:#b4d3ba;color:#102016}
#avTop .tools{display:flex;gap:8px;align-items:center}#avRec.rec{background:#ab544a;color:#fff;border-color:#ab544a}#avTop .tools button{border-radius:999px;font-size:12px;letter-spacing:.1em}
#avWork{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}
@media(min-width:1100px){#avWork{grid-template-columns:minmax(0,1fr) 380px}#avPanel{position:sticky;top:10px;max-height:calc(100vh - 20px);overflow:auto;scrollbar-width:thin}.avGallery{max-height:300px}}
#avStageCol{min-width:0}body.av2 #stage{border-radius:10px;border-color:#26302b;cursor:crosshair}
#avTouch{position:absolute;inset:0;z-index:3;touch-action:none}
#avReadout{position:absolute;top:12px;left:14px;z-index:4;font:12px/1.5 ui-monospace,monospace;letter-spacing:.08em;color:#e6efe8;text-shadow:0 1px 6px #000;opacity:0;transition:opacity .4s;pointer-events:none}
#avReadout.show{opacity:1}
#avHint{position:absolute;right:12px;top:10px;left:auto;max-width:70%;text-align:right;z-index:4;font-size:11px;letter-spacing:.06em;color:#cfdcd2cc;text-shadow:0 1px 5px #000;pointer-events:none;transition:opacity 1s}
#avPanel{display:grid;gap:12px}
.avCard{background:#121614;border:1px solid #26302b;border-radius:10px;padding:12px}
.avCard h3{margin:0 0 10px;font:500 11px system-ui;letter-spacing:.2em;color:#9fb0a5;display:flex;justify-content:space-between;align-items:center}
.avDir{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:6px}.avDir button{padding:10px 6px;font-size:12px;letter-spacing:.08em}
.avFam{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}.avFam button{padding:4px 9px;font-size:11px;border-radius:999px}
.avGallery{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-height:360px;overflow:auto;padding-right:2px}
@media(max-width:1099px){.avGallery{grid-template-columns:repeat(auto-fill,minmax(120px,1fr));max-height:none}}
.avForm{position:relative;padding:0;border:1px solid #2b3530;border-radius:7px;overflow:hidden;aspect-ratio:16/9;background:#050606}
.avForm img{width:100%;height:100%;object-fit:cover;display:block;opacity:.88;transition:opacity .2s,transform .3s}
.avForm span{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 4px;font-size:10px;letter-spacing:.05em;text-align:left;background:linear-gradient(transparent,#000c);color:#e8efe9}
.avForm:hover img{opacity:1;transform:scale(1.04)}.avForm.cur{outline:2px solid #b4d3ba;outline-offset:-2px}.avForm.next{outline:2px dashed #b4d3ba88;outline-offset:-2px}
.avForm[hidden]{display:none}
.avMacro{display:grid;gap:9px}.avMacro label{display:grid;grid-template-columns:76px 1fr 34px;align-items:center;gap:8px;color:#c9d6cd;font-size:12px}
.avMacro label small{display:block;font-size:10px;color:#7f8e85;letter-spacing:.08em}
.avMacro input[type=range]{margin:0;height:28px;order:2}.avMacro output{order:3;float:none;text-align:right;font:11px ui-monospace,monospace;color:#9fb0a5}
#linkbar[hidden]{display:none!important}
body.av2 #stage{max-width:min(100%,calc((100vh - 200px)*16/9));margin:0 auto}body.av2 #stage.portrait{max-width:min(100%,calc((100vh - 200px)*9/16))}
body.av2 #stage:fullscreen{max-width:none}
.avChips{display:flex;flex-wrap:wrap;gap:6px}.avChips button{padding:6px 10px;font-size:11px;border-radius:999px;display:inline-flex;align-items:center;gap:6px}
.avChips i{width:12px;height:12px;border-radius:50%;display:inline-block}
#avTabs{display:flex;gap:4px;margin:18px 0 0;border-bottom:1px solid #26302b}
#avTabs button{border:0;border-bottom:2px solid transparent;border-radius:0;background:none;padding:10px 16px;letter-spacing:.14em;font-size:12px;color:#9fb0a5}
#avTabs button.on{color:#e0e2df;border-bottom-color:#b4d3ba;background:none}
.avPane{padding:14px 0}.avPane[hidden]{display:none}
.avPane details.card{border:1px solid #26302b;border-radius:10px;margin:0 0 10px;background:#121614}
.avPane details.card>summary{cursor:pointer;padding:12px 14px;letter-spacing:.16em;font-size:12px;color:#c9d6cd}
.avPane details.card>section{margin:0!important;border:0!important;background:none!important}
.avPane details.card>section>h2{display:none}
.avViewBar{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 12px}
body.av2 #reel{border-radius:10px;border-color:#26302b;margin:0}
'''

JS = r'''
/* ===== UI 2.4 (m07) ===== */
(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a))e.setAttribute(n,v);e.append(...k);return e};
const main=document.querySelector('main'),header=main.querySelector('header'),stage=$('stage'),bar=main.querySelector(':scope > .bar'),ctrls=main.querySelector(':scope > .controls');
document.body.classList.add('av2');
// 上：音源と出力
const top=mk('div',{id:'avTop'}),seg=mk('div',{class:'seg',role:'group','aria-label':'音源 / SOURCE'});for(const id of ['link','mic','file','demo'])seg.append($(id));
const tools=mk('div',{class:'tools'}),fmt=mk('div',{class:'seg',role:'group','aria-label':'画面 / FORMAT'}),F=$('format');
for(const[v,t]of [['wide','16:9'],['portrait','9:16']]){const b=mk('button',{type:'button','data-v':v},t);b.onclick=()=>{F.value=v;F.dispatchEvent(new Event('change',{bubbles:true}));F.dispatchEvent(new Event('input',{bubbles:true}))};fmt.append(b)}
const fsync=()=>fmt.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===F.value));fsync();setInterval(fsync,500);
const qrec=mk('button',{type:'button',id:'avRec',title:'リールを録画（R）'},'● REC');qrec.onclick=()=>{if(!$('stoprec').disabled)$('stoprec').click();else $('rec').click()};
setInterval(()=>{const on=!$('stoprec').disabled;qrec.textContent=on?'■ STOP':'● REC';qrec.classList.toggle('rec',on);qrec.disabled=!on&&$('rec').disabled},300);
tools.append(fmt,qrec,$('projector'),$('full'));top.append(seg,tools);header.after(top);top.after($('linkbar'));
// 中央：ステージ＋パネル
const work=mk('div',{id:'avWork'}),col=mk('div',{id:'avStageCol'}),panel=mk('aside',{id:'avPanel','aria-label':'演奏'});
$('linkbar').after(work);col.append(stage,$('meter'),$('player'));work.append(col,panel);
const touch=mk('div',{id:'avTouch','aria-hidden':'true'}),read=mk('div',{id:'avReadout'}),hint=mk('div',{id:'avHint'},'ドラッグ：形 ↔ ／ 動き ↕　ホイール：変形　ダブルクリック：次の形');
stage.insertBefore(touch,$('hud'));stage.append(read,hint);setTimeout(()=>hint.style.opacity=0,9000);
// ディレクター
const dir=mk('div',{class:'avCard'},mk('h3',{},'DIRECTOR / 演出')),dirRow=mk('div',{class:'avDir'});['auto','next','hold','like'].forEach(id=>dirRow.append($(id)));dir.append(dirRow);
// 形のギャラリー
const FAM={'波動':[1,6,11,16],'幾何':[5,8,17,20,21],'結晶・フラクタル':[2,7],'生命':[3,10,15,19,22],'流体・物質':[4,9,12],'光':[0,13,14],'位相':[18,17,21]};
const gal=mk('div',{class:'avCard'}),famRow=mk('div',{class:'avFam'}),grid=mk('div',{class:'avGallery',role:'listbox','aria-label':'形 / FORMS'});
gal.append(mk('h3',{},'FORMS / 形',mk('span',{id:'avFormName',style:'letter-spacing:.06em;color:#c9d6cd'},'')),famRow,grid);
const tiles=names.map((nm,i)=>{const b=mk('button',{class:'avForm',type:'button',role:'option',title:nm,'data-i':i});const im=mk('img',{alt:'',loading:'lazy',src:`assets/forms/${String(i).padStart(2,'0')}.jpg`});im.onerror=()=>{im.remove()};b.append(im,mk('span',{},nm.split(' / ')[1]||nm));b.onclick=()=>morphTo(i);grid.append(b);return b});
const famBtn=(label,list)=>{const b=mk('button',{type:'button'},label);b.onclick=()=>{famRow.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));tiles.forEach((t,i)=>t.hidden=!!list&&!list.includes(i))};famRow.append(b);return b};
famBtn('すべて',null).classList.add('on');for(const[k,v]of Object.entries(FAM))famBtn(k,v);
// 大きなつまみ（既存の入力に結び付けるだけ）
const mac=mk('div',{class:'avCard'},mk('h3',{},'SHAPE / 音の形')),macro=mk('div',{class:'avMacro'});mac.append(macro);
const binds=[];function bind(label,sub,id){const src=$(id),r=mk('input',{type:'range',min:src.min,max:src.max,value:src.value,'aria-label':label}),o=mk('output',{},src.value);
 r.oninput=()=>{src.value=r.value;src.dispatchEvent(new Event('input',{bubbles:true}));o.textContent=r.value};macro.append(mk('label',{},mk('span',{},label,mk('small',{},sub)),o,r));binds.push([src,r,o])}
bind('形','DETAIL','detail');bind('動き','PACE','pace');bind('反応','AUDIO GAIN','gain');bind('強さ','INTENSITY','intensity');bind('変化','NOVELTY','novel');bind('波形','SCOPE','scopelevel');bind('変形','MORPH A↔B','mix');
setInterval(()=>{for(const[src,r,o]of binds)if(document.activeElement!==r&&r.value!==src.value){r.value=src.value;o.textContent=src.value}},400);
// 色と様式
const look=mk('div',{class:'avCard'},mk('h3',{},'COLOR & STYLE / 色と様式'));const chips=(sel,cols)=>{const row=mk('div',{class:'avChips',style:'margin-bottom:8px'}),s0=$(sel);
 [...s0.options].forEach((op,k)=>{const b=mk('button',{type:'button'});if(cols&&cols[k])b.append(mk('i',{style:`background:${cols[k]}`}));b.append(op.text.split(' / ')[0]);b.onclick=()=>{s0.value=op.value;s0.dispatchEvent(new Event('change',{bubbles:true}));s0.dispatchEvent(new Event('input',{bubbles:true}));sync()};row.append(b)});
 const sync=()=>row.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',s0.options[k].value===s0.value));sync();setInterval(sync,800);return row};
look.append(chips('palette',['conic-gradient(#5cc,#e94,#a6f,#eee,#76f,#5cc)','#4fc3c9','#e2a14b','linear-gradient(135deg,#7bd,#d7b,#bd7)','#e8e4d6','#7a6fe0']),chips('style'));
panel.append(dir,gal,mac,look);
// 下のタブ
const tabs=mk('nav',{id:'avTabs',role:'tablist'}),panes={};work.after(tabs);let last=tabs;
for(const[k,label]of [['reel','REEL / リール'],['studio','STUDIO / スタジオ'],['view','VIEW / 表示・詳細']]){const b=mk('button',{type:'button',role:'tab','data-k':k},label);b.onclick=()=>showTab(k);tabs.append(b);const p=mk('div',{class:'avPane',role:'tabpanel',id:'avPane_'+k,hidden:''});last.after(p);last=p;panes[k]=p}
function showTab(k){for(const[n,p]of Object.entries(panes))p.hidden=n!==k;tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));try{localStorage.setItem('av.tab',k)}catch(e){}}
panes.reel.append($('reel'));
for(const id of ['cinema','grammar','evolution','intel','dna','worldlab']){const sec=$(id);if(!sec)continue;const h=sec.querySelector('h2');const d=mk('details',{class:'card'},mk('summary',{},h?h.textContent:id));sec.before(d);d.append(sec)}
main.querySelectorAll(':scope > details.card').forEach(d=>panes.studio.append(d));
const vb=mk('div',{class:'avViewBar'});[...bar.children].forEach(x=>vb.append(x));panes.view.append(vb,ctrls);[$('history'),main.querySelector(':scope > details')].forEach(x=>x&&panes.view.append(x));bar.remove();
let t0='reel';try{t0=localStorage.getItem('av.tab')||'reel'}catch(e){}showTab(panes[t0]?t0:'reel');
// ステージを直接触る
let drag=null;const show=t=>{read.textContent=t;read.classList.add('show');clearTimeout(show.t);show.t=setTimeout(()=>read.classList.remove('show'),1200)};
const setv=(id,v)=>{const e=$(id);e.value=Math.round(Math.max(+e.min,Math.min(+e.max,v)));e.dispatchEvent(new Event('input',{bubbles:true}));return +e.value};
touch.addEventListener('pointerdown',e=>{touch.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,d:+$('detail').value,p:+$('pace').value};hint.style.opacity=0});
touch.addEventListener('pointermove',e=>{if(!drag)return;const r=stage.getBoundingClientRect(),d=setv('detail',drag.d+(e.clientX-drag.x)/r.width*120),p=setv('pace',drag.p-(e.clientY-drag.y)/r.height*120);show(`形 ${d}　動き ${p}`)});
const end=()=>{drag=null};touch.addEventListener('pointerup',end);touch.addEventListener('pointercancel',end);
touch.addEventListener('dblclick',()=>{$('next').click();show('NEXT / 次の形')});
touch.addEventListener('wheel',e=>{e.preventDefault();const m=setv('mix',+$('mix').value-e.deltaY*.08);show(`変形 ${m}　${names[+$('a').value].split(' / ')[0]} → ${names[+$('b').value].split(' / ')[0]}`)},{passive:false});
// 形へ移る（今の形から 1.2 秒で変形）
let morphJob=0;function morphTo(i){const A=$('a'),B=$('b'),M=$('mix');if(+A.value===i&&+M.value===0)return;const job=++morphJob;B.value=i;B.dispatchEvent(new Event('input',{bubbles:true}));const from=+M.value,t0=performance.now();
 const step=now=>{if(job!==morphJob)return;const k=Math.min(1,(now-t0)/1200);M.value=Math.round(from+(100-from)*k*k*(3-2*k));M.dispatchEvent(new Event('input',{bubbles:true}));if(k<1)requestAnimationFrame(step);else{A.value=i;A.dispatchEvent(new Event('input',{bubbles:true}));M.value=0;M.dispatchEvent(new Event('input',{bubbles:true}))}};requestAnimationFrame(step);show('→ '+names[i])}
setInterval(()=>{tiles.forEach((t,i)=>{t.classList.toggle('cur',i===a);t.classList.toggle('next',i===b&&i!==a&&+$('mix').value>0)});const nm=$('avFormName');if(nm)nm.textContent=names[a].split(' / ')[0]},300);
// キーボード
document.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key;
 if(k===' '){e.preventDefault();$('next').click()}else if(k==='h'||k==='H')$('hold').click();else if(k==='f'||k==='F')$('full').click();else if(k==='p'||k==='P')$('projector').click();
 else if(k==='r'||k==='R'){if(!$('stoprec').disabled)$('stoprec').click();else if(!$('rec').disabled)$('rec').click()}
 else if(k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();const vis=tiles.filter(t=>!t.hidden).map(t=>+t.dataset.i),j=vis.indexOf(a);morphTo(vis[(j+(k==='ArrowRight'?1:-1)+vis.length)%vis.length])}});
window.axiomUI={morphTo,showTab,version:'2.4'};
})();
/* ===== /UI 2.4 ===== */
'''

rep('</style>', CSS + '</style>', 'css')
rep('window.axiomFlashGuard=flashGuard;', JS + 'window.axiomFlashGuard=flashGuard;', 'ui module')
P.write_text(s, encoding='utf-8')
print('m07 ok')

/* ===== FULLSCREEN (m16) ===== */
// 全画面：ステージを全画面に。使えない環境（iPhone の Safari など要素の全画面に非対応、または拒否された時）は
// 画面いっぱいに広げる疑似全画面に切り替える。全画面の間は画面の向きに合わせて 16:9 / 9:16 を選び、文字の表示を隠す。✕ か Esc で戻る。
const axiomFS=(()=>{const st=$('stage');let pseudo=false,prevFmt=null,count=0;
 const native=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
 function fit(on){const f=$('format');if(!f||rec||recPending)return;if(on){const want=innerHeight>innerWidth?'portrait':'wide';if(f.value!==want){if(prevFmt===null)prevFmt=f.value;f.value=want;f.dispatchEvent(new Event('change',{bubbles:true}))}}
  else if(prevFmt!==null){f.value=prevFmt;prevFmt=null;f.dispatchEvent(new Event('change',{bubbles:true}))}}
 function setPseudo(on){pseudo=on;document.body.classList.toggle('avPseudoFS',on);fit(on)}
 async function enter(){count++;const req=st.requestFullscreen||st.webkitRequestFullscreen;if(req){try{const r=req.call(st,{navigationUI:'hide'});if(r&&r.then)await r;if(native())return 'native'}catch(e){}}setPseudo(true);return 'pseudo'}
 function exit(){if(native()){const f=document.exitFullscreen||document.webkitExitFullscreen;try{const r=f.call(document);if(r&&r.catch)r.catch(()=>{})}catch(e){}}if(pseudo)setPseudo(false)}
 const toggle=()=>native()||pseudo?exit():enter();
 for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{document.body.classList.toggle('avNativeFS',!!native());fit(!!native())});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&pseudo)setPseudo(false)});
 addEventListener('resize',()=>{if(native()||pseudo)fit(true)});
 const x=document.createElement('button');x.id='avFSExit';x.type='button';x.textContent='✕';x.title='全画面を閉じる（Esc）';x.setAttribute('aria-label','全画面を閉じる');x.onclick=e=>{e.stopPropagation();exit()};st.append(x);
 return {toggle,enter,exit,state:()=>({native:!!native(),pseudo,count,format:$('format').value})};
})();
window.axiomFS=axiomFS;$('full').onclick=()=>axiomFS.toggle();

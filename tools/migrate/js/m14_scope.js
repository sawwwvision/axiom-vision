/* ===== LINES (m14) ===== */
// オシロスコープとリサージュ図形。音の波形そのものを光る線で描く。
// 線は 2D の別キャンバスに描き（蛍光体の残光＝前の線を少しずつ消す）、GPU では HDR の場面に足してから発光・トーンマップに通す。
// 形式（#scopemode）：0 リサージュ（音の高さに合わせた位相図）、1 ステレオ XY（左右）、2 オシロ、3 円形オシロ、4 オシロ＋リサージュ。
// 明るさ＝#scopelevel（0 で消える。MIDI・DNA・リールの設定と共通）。
const axiomScope=(()=>{
 const P={width:.5,persist:.55,size:.7,solo:0};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.scope')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.scope',JSON.stringify(P))}catch(e){}};
 const MODES=[{v:0,id:'liss',name:'リサージュ'},{v:1,id:'xy',name:'ステレオ XY'},{v:2,id:'osc',name:'オシロ'},{v:3,id:'ring',name:'円形'},{v:4,id:'both',name:'オシロ＋リサージュ'}];
 const cv=document.createElement('canvas'),x2=cv.getContext('2d');cv.width=960;cv.height=540;
 const lp=new Float32Array(N),mono=new Float32Array(N),prevWin=new Float32Array(128);
 let lastClock=-1,peak=.05,delay=24,period=0,trig=0,spin=0,drawnGL=false,frames=0,lastStats={};
 const level=()=>val('scopelevel'),mode=()=>+$('scopemode').value;
 function sizeTo(W,H){const k=Math.min(1,1280/Math.max(W,H)),w=Math.max(64,Math.round(W*k)),h=Math.max(64,Math.round(H*k));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
 // 音の高さ（周期）：低域を通した波形の自己相関。オシロの同期とリサージュの遅れに使う
 function analyse(){let a=0;const k=.18;for(let i=0;i<N;i++){const m=(w[i]+r[i])*.5;mono[i]=m;a+=(m-a)*k;lp[i]=a}
  let pk=0;for(let i=0;i<N;i++)pk=Math.max(pk,Math.abs(mono[i]));peak=Math.max(pk,peak*.92,.004);
  let best=0,bl=0;const M=1024;let e0=0;for(let i=0;i<M;i+=2)e0+=lp[i]*lp[i];
  if(e0>1e-7){let dip=false;for(let L=8;L<900;L+=(L<120?1:3)){let s=0;for(let i=0;i<M;i+=2)s+=lp[i]*lp[i+L];s/=e0;if(!dip){if(s<.25)dip=true;continue}if(s>best){best=s;bl=L}else if(best>.6&&s<best-.3)break}}
  period=best>.35?bl:0;const want=period?Math.max(4,Math.min(160,period/4)):24;delay+=(want-delay)*.25}
 // 立ち上がりのゼロ交差のうち、前の画と最も重なる所で止める（画面上で波形が止まって見える）
 function trigger(win){const lim=N-win-1;let cand=[];for(let i=1;i<lim&&cand.length<24;i++)if(lp[i-1]<0&&lp[i]>=0)cand.push(i);if(!cand.length)return 0;
  let bi=cand[0],bs=-1e9;for(const c of cand){let s=0;for(let j=0;j<128;j++)s+=prevWin[j]*mono[c+Math.floor(j*win/128)];if(s>bs){bs=s;bi=c}}
  for(let j=0;j<128;j++)prevWin[j]=mono[bi+Math.floor(j*win/128)];return bi}
 function colors(){const L=window.axiomLumen?axiomLumen.look():{hi:[1,1,1],sh:[1,1,1],amt:0},mix=(t,a)=>t.map((v,i)=>v*a+[.72,1,.9][i]*(1-a)),tone=c=>`rgb(${c.map(v=>Math.round(Math.min(1,v)*255)).join(',')})`;
  const a=Math.min(1,(L.amt||0)*1.1);return {core:tone(mix(L.hi,a)),glow:tone(mix(L.sh,a*.9))}}
 const pts=new Float32Array(N*2+4);
 // 残光：直近の線を最大 10 本覚えておき、古いものほど薄く描き直す（キャンバスを少しずつ消す方式は 8 bit の端数で薄い線が残り続けるため使わない）
 let hist=[],queue=[];
 function stroke(n,col,glow,width,alpha,closed){queue.push({p:pts.slice(0,n*2),n,col,glow,width,alpha,closed})}
 function strokeNow(o,k){x2.beginPath();x2.moveTo(o.p[0],o.p[1]);for(let i=1;i<o.n;i++)x2.lineTo(o.p[i*2],o.p[i*2+1]);if(o.closed)x2.closePath();x2.lineJoin='round';x2.lineCap='round';
  x2.globalAlpha=Math.min(1,o.alpha*k*.22);x2.strokeStyle=o.glow;x2.lineWidth=o.width*2.2;x2.stroke();x2.globalAlpha=Math.min(1,o.alpha*k);x2.strokeStyle=o.col;x2.lineWidth=o.width;x2.stroke();x2.globalAlpha=1}
 function flush(tau){const now=clock;if(queue.length)hist.push({t:now,items:queue});queue=[];hist=hist.filter(h=>now-h.t>=0&&now-h.t<tau*3.5).slice(-10);
  x2.globalCompositeOperation='source-over';x2.clearRect(0,0,cv.width,cv.height);x2.globalCompositeOperation='lighten';
  for(const h of hist){const k=Math.exp(-(now-h.t)/tau);for(const o of h.items)strokeNow(o,k)}x2.globalCompositeOperation='source-over'}
 function render(){const lv=level();frames++;
  const W=(gpu?c:cpu).width,H=(gpu?c:cpu).height;sizeTo(W,H);const cw=cv.width,ch=cv.height,uu=Math.min(cw,ch);
  let dt=lastClock<0?1/60:clock-lastClock;if(!(dt>0)||dt>.25)dt=1/60;lastClock=clock;
  // 残光：前の線を時定数で消す（残光 0 → 20 ms、100% → 0.6 秒）
  const MO=window.axiomMod?axiomMod.out:{},PW=Math.max(0,Math.min(1,P.width+(MO.lineWidth||0))),PS=Math.max(.05,P.size*(1+(MO.lineSize||0))),PP=Math.max(0,Math.min(1,P.persist+(MO.linePersist||0)));
  const tau=.02+PP*PP*.6;
  if(lv<.005){hist=[];queue=[];x2.clearRect(0,0,cw,ch);return false}
  analyse();
  const st=window.axiomPulse?axiomPulse.stats():{kick:0,snare:0,env:{all:0}},kick=Math.min(1,st.kick||0),sn=Math.min(1,st.snare||0),{core,glow}=colors();
  const amp=uu*.42*PS*(1+.12*kick)/Math.max(peak,.02),width=Math.max(.6,uu/540*(.8+PW*4.2)*(1+.6*kick)),alpha=Math.min(1,.35+.65*lv)*(1+.5*kick);
  spin+=dt*(.05+.6*sn);const m=mode();
  if(m===2||m===4){// オシロ：周期が分かれば 3 周期、なければ 1024 サンプル
   const win=period?Math.max(256,Math.min(1600,period*3)):1024,t0=trigger(win),n=Math.min(N-t0,win),y0=m===4?ch*.5:ch*.5,a2=m===4?amp*.55:amp;
   for(let i=0;i<n;i++){pts[i*2]=cw*.05+cw*.9*i/(n-1);pts[i*2+1]=y0-mono[t0+i]*a2}stroke(n,core,glow,width*(m===4?.8:1),alpha*(m===4?.7:1),false)}
  if(m===0||m===1||m===4){const cx=cw/2,cy=ch/2,cs=Math.cos(spin),sn2=Math.sin(spin);let n=N-Math.ceil(delay)-1;
   const xy=m===1,a2=amp*(xy?.75:.85);
   for(let i=0;i<n;i++){let x,y;if(xy){const L=w[i],R=r[i];x=(L-R)*.7071;y=(L+R)*.7071}else{const d=Math.floor(delay),f=delay-d;x=mono[i];y=mono[i+d]*(1-f)+mono[i+d+1]*f}
    const X=x*cs-y*sn2,Y=x*sn2+y*cs;pts[i*2]=cx+X*a2;pts[i*2+1]=cy-Y*a2}
   stroke(n,core,glow,width*.85,alpha*.85,false)}
  if(m===3){// 円形オシロ：1 周＝音の 1〜2 周期。半径が波形で揺れる
   const win=period?Math.max(128,Math.min(1600,period*2)):1024,t0=trigger(win),n=Math.min(N-t0,win),R0=uu*.26*PS*(1+.18*kick),cx=cw/2,cy=ch/2;
   for(let i=0;i<n;i++){const th=spin+2*Math.PI*i/n,rr=R0+mono[t0+i]*amp*.45;pts[i*2]=cx+Math.cos(th)*rr;pts[i*2+1]=cy+Math.sin(th)*rr}stroke(n,core,glow,width,alpha,true)}
  flush(tau);lastStats={mode:m,period,delay:+delay.toFixed(1),peak:+peak.toFixed(3)};return true}
 // GPU（LUMEN の合成の前）：場面を「主役」の分だけ暗くし、線を HDR で足す。発光とトーンマップがそのまま線にかかる
 let PR=null,tx=null;
 function gl(scene,hdr){if(!gpu||level()<.005&&P.solo<.005){drawnGL=true;x2.clearRect(0,0,cv.width,cv.height);return}
  render();try{if(!PR){PR=prog(`#version 300 es
precision highp float;out vec4 frag;uniform vec2 res;uniform sampler2D src;uniform float gain,dim;void main(){vec3 c=texture(src,gl_FragCoord.xy/res).rgb;frag=vec4(c*gain,dim);}`);tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,tx);for(const[k,v]of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v)}}catch(e){gpuReport21.lines=String(e);PR=false}
  if(!PR){drawnGL=false;return}
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tx);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  g.bindFramebuffer(g.FRAMEBUFFER,scene.fb);g.viewport(0,0,scene.w,scene.h);use(PR);uv(PR,'res',scene.w,scene.h);ii(PR,'src',0);g.enable(g.BLEND);
  const dim=Math.min(.9,P.solo);if(dim>.005){u(PR,'gain',0);u(PR,'dim',dim);g.blendFunc(g.ZERO,g.ONE_MINUS_SRC_ALPHA);g.drawArrays(g.TRIANGLES,0,3)}
  u(PR,'gain',(hdr?.5:1.)*(1-.5*dim));u(PR,'dim',0);g.blendFunc(g.ONE,g.ONE);g.drawArrays(g.TRIANGLES,0,3);g.disable(g.BLEND);g.bindTexture(g.TEXTURE_2D,null);drawnGL=true;gpuReport21.lines='gpu'}
 // 2D の上乗せ（LUMEN を通らない時・CPU 描画）
 function overlay(ctx,s){if(drawnGL){drawnGL=false;return true}const on=render();const dim=Math.min(.9,P.solo);
  if(dim>.005){ctx.fillStyle=`rgba(0,0,0,${dim})`;ctx.fillRect(0,0,s.width,s.height)}
  if(on){ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(cv,0,0,s.width,s.height);ctx.restore()}return true}
 function reset(){hist=[];queue=[];x2.clearRect(0,0,cv.width,cv.height);lastClock=-1;peak=.05;delay=24;spin=0;prevWin.fill(0)}
 return {MODES,params:P,save,set(k,v){P[k]=v;save()},gl,overlay,reset,canvas:cv,stats:()=>({...lastStats,level:level(),solo:P.solo,frames,path:gpuReport21.lines||'2d'})};
})();
window.axiomScope=axiomScope;

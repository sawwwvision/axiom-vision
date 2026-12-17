/* ===== FUN・FLOW (m18) ===== */
// 自動の流れ（フロー）に入れるもの／外すものを選ぶ表。テンプレート・中央の光の形・配色・音で動かすつまみ・面白エフェクト。
const axiomFlow=(()=>{let X={};try{X=JSON.parse(localStorage.getItem('av.flow')||'{}')}catch(e){}
 const save=()=>{try{localStorage.setItem('av.flow',JSON.stringify(X))}catch(e){}};
 const ok=(cat,id)=>!(X[cat]&&X[cat].includes(String(id)));
 function set(cat,id,on){id=String(id);const l=(X[cat]||[]).filter(v=>v!==id);if(!on)l.push(id);X[cat]=l;save()}
 function setAll(cat,ids,on){X[cat]=on?[]:ids.map(String);save()}
 return {ok,set,setAll,excluded:cat=>(X[cat]||[]).slice(),clear(){X={};save()}};
})();
window.axiomFlow=axiomFlow;
// 面白エフェクト：文字化け（画面を化けた文字で描き直す）と猫（光の猫のシルエット、目が光り、しっぽが低音で揺れる）。
// 各エフェクトは 切／常に／流れ。流れ＝フローの中で時々現れて、ヌルッと消える。
const axiomFun=(()=>{
 const LIST=[{id:'moji',name:'文字化け'},{id:'cat',name:'猫'}];
 const P={moji:{mode:'flow',amt:.75,size:.5},cat:{mode:'flow',amt:.8}};
 try{const s=JSON.parse(localStorage.getItem('av.fun')||'{}');for(const k in P)Object.assign(P[k],s[k]||{})}catch(e){}
 const save=()=>{try{localStorage.setItem('av.fun',JSON.stringify(P))}catch(e){}};
 const lv={moji:0,cat:0},tg={moji:0,cat:0};let rs=1,ran=false,until={moji:-1,cat:-1},nextSlot=-1,lastBar=-1,lastClock=-1,burst=0,appear=0,catX=0,eyeK=0,last={};
 const rnd=()=>{rs=rs*16807%2147483647;return rs/2147483647};
 function inFlow(id){return P[id].mode==='flow'&&axiomFlow.ok('fun',id)}
 // 流れの中の出番：8 小節（拍が無ければ 16 秒）ごとに、流れに入っているものから 1 つを 45% の確率で 2〜4 小節だけ出す
 function schedule(dt){const st=window.axiomPulse?axiomPulse.stats():null,beat=st&&st.bpm>0&&st.conf>.45?60/st.bpm:0,bar=beat*4;
  const soft=window.axiomMod&&axiomMod.stats?(axiomMod.stats().soft||0):0;
  if(nextSlot<0)nextSlot=clock+(bar?bar*2:5);
  if(clock>=nextSlot){const pool=LIST.map(e=>e.id).filter(inFlow);nextSlot=clock+(bar?bar*8:16);
   if(pool.length&&rnd()<.45){const id=pool[Math.floor(rnd()*pool.length)];until[id]=clock+(bar?bar*(rnd()<.5?2:4):6+rnd()*5);appear++}}
  // 文字化けは激しい曲のスネアで 1 拍だけ化けることもある
  if(inFlow('moji')&&st&&soft<.5&&st.snare>.85&&rnd()<.08*dt*60/6){until.moji=Math.max(until.moji,clock+(beat||.4));burst++}
  for(const k in tg)tg[k]=P[k].mode==='on'?1:P[k].mode==='off'?0:(clock<until[k]?1:0)}
 function step(){const dt=lastClock<0?1/60:Math.max(0,Math.min(.2,clock-lastClock));if(clock<lastClock-1){reset()}lastClock=clock;schedule(dt);
  for(const k in lv){const tau=tg[k]>lv[k]?.6:P[k].mode==='off'?.35:1.3;lv[k]+=(tg[k]-lv[k])*(1-Math.exp(-dt/tau));if(lv[k]<.002&&!tg[k])lv[k]=0}
  catX+=(Math.sin(clock*.05)*.18-catX)*(1-Math.exp(-dt/2));eyeK=Math.max(eyeK*Math.exp(-dt/.25),window.axiomPulse?Math.min(1,axiomPulse.stats().kick):0);
  return dt}
 // ---- GPU ----
 let PR=null,tmp=null,atlas=null,tw=0,th=0,drawnGL=false,frames=0,glyphs=0;
 const GLYPHS='　・゛ｰ｡ｧ｣ｦ｡ｨ繧縺譁蟄怜喧縺代ｽ驛ｨ繝ｼ蜈ｨ鬮倥＞迚ｹ謨ｰ蛟､荳譛蝣ｴ讀懆ｨｼ逕ｻ髱｢險ｭ螳夐浹貅ｶ蜷榊燕繝輔ぃ繧､繝ｫ譁�ｭ怜喧縺托ｿｽ□◆¶§¤ӂӜЖЩ�';
 function buildAtlas(){const N=8,S=48,cv=document.createElement('canvas');cv.width=cv.height=N*S;const x=cv.getContext('2d',{willReadFrequently:true});
  const font=`${Math.round(S*.82)}px "Hiragino Sans","Noto Sans CJK JP","Yu Gothic","MS Gothic",sans-serif`;
  // 字の濃さ（墨の量）を測って薄い順に並べる。暗い所には薄い字、明るい所には濃い字
  const t=document.createElement('canvas');t.width=t.height=S;const tx=t.getContext('2d',{willReadFrequently:true});tx.font=font;tx.textAlign='center';tx.textBaseline='middle';
  const chars=[...new Set([...GLYPHS])].slice(0,N*N),ink=chars.map(ch=>{tx.clearRect(0,0,S,S);tx.fillStyle='#fff';tx.fillText(ch,S/2,S/2+1);const d=tx.getImageData(0,0,S,S).data;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i];return s});
  const order=chars.map((c,i)=>i).sort((a,b)=>ink[a]-ink[b]);while(order.length<N*N)order.push(order[order.length-1]);
  x.fillStyle='#000';x.fillRect(0,0,cv.width,cv.height);x.font=font;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
  order.forEach((ci,k)=>x.fillText(chars[ci],(k%N)*S+S/2,Math.floor(k/N)*S+S/2+1));glyphs=chars.length;return cv}
 const FS=`#version 300 es
precision highp float;out vec4 frag;uniform vec2 res;uniform sampler2D src,atlas;uniform float t,moji,cell,hit,cat,catX,breath,low,hat,kick,blink;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdE(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y);}
float sdTri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 pq0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),pq1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),pq2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(pq0,pq0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(pq1,pq1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(pq2,pq2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
float sdSeg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
vec2 tailAt(float s,float sw){return vec2(.17+.16*s+sw*s*s,-.4+.42*s*s-.06*s);}
float catSD(vec2 p,out float eyes){
 float d=sdE(p-vec2(0.,-.19),vec2(.19,.23));
 d=smin(d,sdE(p-vec2(0.,.13),vec2(.135,.12)),.05);
 float tw=hat*.05;
 d=min(d,sdTri(p,vec2(-.125,.17),vec2(-.035,.23),vec2(-.115+tw*.3,.33+tw)));
 d=min(d,sdTri(p,vec2(.125,.17),vec2(.035,.23),vec2(.115-tw*.3,.33+tw*.6)));
 float sw=.07*sin(t*1.3)+.09*low,dt=1e3;vec2 a=tailAt(0.,sw);for(int i=1;i<=8;i++){vec2 b=tailAt(float(i)/8.,sw);dt=min(dt,sdSeg(p,a,b)-.026*(1.-.35*float(i)/8.));a=b;}
 d=smin(d,dt,.02);
 float op=clamp(1.-blink,.05,1.);eyes=0.;
 for(int i=0;i<2;i++){vec2 e=p-vec2(i==0?-.052:.052,.135);float al=sdE(e,vec2(.034,.022*op));float pu=sdE(e,vec2(.006+.01*kick,.021*op));eyes+=smoothstep(.003,-.002,al)*smoothstep(-.001,.003,pu);}
 return d;}
void main(){vec2 fc=gl_FragCoord.xy,uv=fc/res;vec3 o=texture(src,uv).rgb,col=o;
 if(moji>.001){float cs=cell;float tk=floor(t*(2.5+10.*hit));float rowi=floor(fc.y/cs);
  float shift=(h(vec2(rowi,tk))-.5)*step(.82,h(vec2(rowi*.7,tk+3.)))*hit*cs*8.;
  vec2 p=vec2(fc.x+shift,fc.y),ci=floor(p/cs),f=fract(p/cs);
  vec3 c=texture(src,(ci+.5)*cs/res).rgb;float l=dot(c,vec3(.2126,.7152,.0722));
  float tc=floor(t*(1.5+6.*hit)+h(ci)*7.);float gi=floor(clamp(.42+l*1.1+(h(ci+tc)-.5)*.4,0.,.999)*64.);
  float m=texture(atlas,vec2((mod(gi,8.)+f.x)/8.,1.-(floor(gi/8.)+1.-f.y)/8.)).r;
  float band=h(vec2(floor(rowi/3.),floor(t*.4)));float reg=smoothstep(band-.12,band+.12,moji*1.15);
  vec3 hue=c/max(max(c.r,max(c.g,c.b)),.04);hue=mix(vec3(.75,1.,.85),hue,smoothstep(.0,.12,max(c.r,max(c.g,c.b))));vec3 gc=c*.05+hue*m*(.3+1.5*l)*(1.+.6*hit);col=mix(col,gc,reg);}
 if(cat>.001){float asp=res.x/res.y;vec2 p=(uv-.5)*vec2(asp,1.);float sc=.92*(1.+.015*sin(t*1.7)+.03*low);p=(p-vec2(catX,-.02))/sc;float ey;float d=catSD(p,ey);
  float inside=smoothstep(.004,-.004,d),rim=exp(-abs(d)*220.)*.75+exp(-abs(d)*30.)*.1;
  vec3 warm=vec3(1.,.93,.82);vec3 cin=col*(1.25+.3*kick)+vec3(.035,.03,.04);vec3 cout=col*(1.-.85*cat);
  vec3 mixc=mix(cout,cin,inside)+warm*rim*(.55+.6*kick)*cat+vec3(.85,1.,.3)*ey*(1.3+2.2*kick)*cat;col=mix(col,mixc,clamp(cat*1.2,0.,1.));}
 frag=vec4(col,1.);}`;
 function ensure(scene){if(PR===false)return false;try{if(!PR){PR=prog(FS);atlas=g.createTexture();g.bindTexture(g.TEXTURE_2D,atlas);for(const[k,v]of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
   g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,buildAtlas());g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.bindTexture(g.TEXTURE_2D,null)}}catch(e){gpuReport21.fun=String(e);PR=false;return false}
  if(!tmp||tw!==scene.w||th!==scene.h){if(tmp){g.deleteTexture(tmp.t);g.deleteFramebuffer(tmp.fb)}tw=scene.w;th=scene.h;const t2=g.createTexture(),fb=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,t2);for(const[k,v]of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
   if(g.getExtension('EXT_color_buffer_float'))g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,tw,th,0,g.RGBA,g.HALF_FLOAT,null);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,tw,th,0,g.RGBA,g.UNSIGNED_BYTE,null);
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t2,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){gpuReport21.fun='fbo';PR=false;return false}tmp={t:t2,fb}}
  return true}
 function uniforms(w,h){const st=window.axiomPulse?axiomPulse.stats():null,e=st?st.env:{low:0,high:0},hit=st?Math.min(1,.6*st.snare+.5*st.hat):0;
  const bl=(()=>{const k=Math.floor(clock/3.7),ph=clock-k*3.7,h=Math.abs(Math.sin(k*91.7))%1;return h<.55&&ph>3.45?Math.sin((ph-3.45)/.25*Math.PI):0})();
  return {t:clock,moji:P.moji.amt*lv.moji,cell:(14+22*P.moji.size)*h/540,hit,cat:P.cat.amt*lv.cat,catX,breath:0,low:Math.min(1,e.low||0),hat:st?Math.min(1,st.hat):0,kick:eyeK,blink:bl}}
 function gl(scene){step();ran=true;drawnGL=false;const U=uniforms(scene.w,scene.h);last={moji:U.moji,cat:U.cat,lv:{...lv},mode:{moji:P.moji.mode,cat:P.cat.mode},appear,burst,glyphs,path:gpuReport21.fun||'gpu'};
  if(U.moji<.001&&U.cat<.001)return;if(!gpu||!ensure(scene))return;
  g.bindFramebuffer(g.READ_FRAMEBUFFER,scene.fb);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,tmp.fb);g.blitFramebuffer(0,0,tw,th,0,0,tw,th,g.COLOR_BUFFER_BIT,g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER,scene.fb);g.viewport(0,0,tw,th);use(PR);uv(PR,'res',tw,th);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tmp.t);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,atlas);ii(PR,'src',0);ii(PR,'atlas',1);
  for(const k in U)u(PR,k,U[k]);g.drawArrays(g.TRIANGLES,0,3);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);drawnGL=true;frames++;gpuReport21.fun='gpu'}
 // ---- 2D（LUMEN を通らない時・CPU 描画）：簡単な形で ----
 function overlay(ctx,s){if(ran){ran=false;if(drawnGL){drawnGL=false;return}}else step();const U=uniforms(s.width,s.height);last={moji:U.moji,cat:U.cat,lv:{...lv},mode:{moji:P.moji.mode,cat:P.cat.mode},appear,burst,glyphs,path:'2d'};
  if(U.moji>.001){const cs=Math.max(10,U.cell*1.4),tk=Math.floor(clock*(2+8*U.hit));ctx.save();ctx.font=`${Math.round(cs)}px sans-serif`;ctx.fillStyle=`rgba(210,255,220,${(.55*U.moji).toFixed(3)})`;
   for(let y=cs;y<s.height;y+=cs){const r=Math.abs(Math.sin(y*.37+Math.floor(clock*.4)*3.1))%1;if(r>U.moji*1.1)continue;let line='';for(let x=0;x<s.width/cs;x++){const k=Math.abs(Math.sin(x*12.9+y*7.1+tk*3.7)*43758.5)%1;line+=GLYPHS[Math.floor(k*GLYPHS.length)]}ctx.fillText(line,0,y)}ctx.restore()}
  if(U.cat>.001){const H=s.height,cx=s.width/2+U.catX*H,cy=H/2+.02*H,k=.92*H;ctx.save();ctx.globalAlpha=Math.min(1,U.cat);
   const path=new Path2D();path.ellipse(cx,cy+.19*k,.19*k,.23*k,0,0,Math.PI*2);path.ellipse(cx,cy-.13*k,.135*k,.12*k,0,0,Math.PI*2);
   path.moveTo(cx-.125*k,cy-.17*k);path.lineTo(cx-.035*k,cy-.23*k);path.lineTo(cx-.115*k,cy-.33*k);path.closePath();path.moveTo(cx+.125*k,cy-.17*k);path.lineTo(cx+.035*k,cy-.23*k);path.lineTo(cx+.115*k,cy-.33*k);path.closePath();
   const m=new Path2D();m.rect(0,0,s.width,H);m.addPath(path);ctx.fillStyle='rgba(0,0,0,.75)';ctx.fill(m,'evenodd');ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,238,210,.8)';ctx.lineWidth=2;ctx.stroke(path);
   ctx.fillStyle='rgba(255,220,90,.95)';for(const sx of[-1,1]){ctx.beginPath();ctx.ellipse(cx+sx*.052*k,cy-.135*k,.034*k,Math.max(.002,.022*k*(1-U.blink)),0,0,Math.PI*2);ctx.fill()}ctx.restore()}}
 function reset(){rs=1;ran=false;drawnGL=false;for(const k in lv){lv[k]=0;tg[k]=0}until={moji:-1,cat:-1};nextSlot=-1;lastClock=-1;burst=0;appear=0;catX=0;eyeK=0}
 return {LIST,levels:()=>({...lv}),params:P,save,set(id,k,v){P[id][k]=v;save()},gl,overlay,reset,step,stats:()=>({...last,frames})};
})();
window.axiomFun=axiomFun;
axiomOffline.init=(base=>function(...a){axiomFun.reset();return base.apply(this,a)})(axiomOffline.init);
axiomScope.overlay=(base=>function(ctx,s){const r=base.call(this,ctx,s);axiomFun.overlay(ctx,s);return r})(axiomScope.overlay);
/* ===== /FUN・FLOW ===== */

/* ===== LUMEN (m13) ===== */
// 光と色・画面全体の音反応・小節で切る編集。
// GPU：場面を浮動小数（RGBA16F）に描き、自動露出（画面の平均の明るさを GPU 上で追う）→ 多段の発光（ブルーム）→ ACES トーンマップ →
// 場面の配色（影と光の色）→ 打撃の演出（RGB ずれ・衝撃波・グリッチ・露光・残像）。全体反応：音で画面全体の座標を歪め、明るさと発光を脈打たせる。
const axiomLumen=(()=>{
 const LOOKS=[
  {id:'natural',name:'NATURAL',sh:[1,1,1],hi:[1,1,1],amt:0,sat:1.05},
  {id:'ember',name:'EMBER',sh:[.18,.52,.72],hi:[1,.62,.28],amt:.75,sat:1.15},
  {id:'neon',name:'NEON',sh:[.62,.16,1],hi:[.2,1,.92],amt:.8,sat:1.3},
  {id:'aurora',name:'AURORA',sh:[.12,.28,.85],hi:[.45,1,.62],amt:.7,sat:1.2},
  {id:'gold',name:'GOLD',sh:[.42,.3,.22],hi:[1,.84,.52],amt:.7,sat:1.05},
  {id:'ice',name:'ICE',sh:[.26,.46,1],hi:[.86,.96,1],amt:.65,sat:.95},
  {id:'blood',name:'BLOOD MOON',sh:[.42,.05,.16],hi:[1,.45,.3],amt:.75,sat:1.2},
  {id:'acid',name:'ACID',sh:[.42,.1,.62],hi:[.82,1,.2],amt:.75,sat:1.3},
  {id:'mono',name:'MONO',sh:[.9,.92,1],hi:[1,.97,.9],amt:.3,sat:0},
  // 柔らかい音・自然音用（m15 が音の性格で選ぶ）：淡い色、彩度を抑える
  {id:'mist',name:'MIST',sh:[.62,.7,.82],hi:[1,.96,.9],amt:.55,sat:.72,soft:true},
  {id:'moss',name:'MOSS',sh:[.4,.56,.46],hi:[.98,.95,.82],amt:.6,sat:.78,soft:true},
  {id:'dawn',name:'DAWN',sh:[.6,.52,.74],hi:[1,.86,.74],amt:.6,sat:.8,soft:true},
  {id:'sea',name:'SEA GLASS',sh:[.4,.62,.7],hi:[.9,1,.94],amt:.55,sat:.76,soft:true}];
 const HARD=LOOKS.filter(L=>!L.soft&&L.id!=='natural'&&L.id!=='mono'),SOFT=LOOKS.filter(L=>L.soft);
 const P={on:true,ev:0,bloom:1,react:1,sat:1,look:'auto',cut:true};
 try{Object.assign(P,JSON.parse(localStorage.getItem('av.lumen')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('av.lumen',JSON.stringify(P))}catch(e){}};
 let autoLook=0,autoSoft=false,lookFrom=LOOKS[1],lookTo=LOOKS[1],lookT=1;
 const lookNow=()=>{const k=lookT<1?lookT*lookT*(3-2*lookT):1,mix=(a,b)=>a.map((v,i)=>v+(b[i]-v)*k);return {sh:mix(lookFrom.sh,lookTo.sh),hi:mix(lookFrom.hi,lookTo.hi),amt:lookFrom.amt+(lookTo.amt-lookFrom.amt)*k,sat:lookFrom.sat+(lookTo.sat-lookFrom.sat)*k}};
 const autoPick=()=>{let pool=autoSoft?SOFT:HARD;const f=pool.filter(L=>!window.axiomFlow||axiomFlow.ok('look',L.id));if(f.length)pool=f;return pool[autoLook%pool.length]};
 function setLook(id){const L=id==='auto'?autoPick():LOOKS.find(x=>x.id===id)||LOOKS[0];if(L===lookTo)return;lookFrom=lookNow();lookFrom.name='';lookTo=L;lookT=0}
 function nextAutoLook(){autoLook++;if(P.look==='auto')setLook('auto')}
 // 音の性格（m15）が柔らかい⇔はっきりで切り替わった時、AUTO の配色をその系統へ
 function setSoft(v){if(v===autoSoft)return;autoSoft=v;autoLook++;if(P.look==='auto')setLook('auto')}
 setLook(P.look);
 // 編集：小節（4 拍）でカメラのショット、フレーズ（8 小節）で形をカット、配色を替える
 const SHOTS=[[1,0,0,0],[.58,0,0,0],[1.65,0,0,0],[.8,.32,.16,-.1],[1.25,-.28,-.2,.12],[.7,-.12,-.22,-.16]];
 const shot={i:0,z:1,r:0,x:0,y:0},E={lastBar:-1,bars:0,lastPhase:0,cuts:0};
 function editStep(dt){lookT=Math.min(1,lookT+dt/4);const k=1-Math.exp(-dt/1.6),S=SHOTS[shot.i];shot.z+=(S[0]-shot.z)*k;shot.r+=(S[1]-shot.r)*k;shot.x+=(S[2]-shot.x)*k;shot.y+=(S[3]-shot.y)*k;
  if(offline||replay||!P.cut)return;const s=axiomPulse.stats();if(!(s.bpm>0&&s.conf>.45)){E.lastPhase=s.barPhase;return}
  if(s.barPhase+.5<E.lastPhase){E.bars++;
   if(E.bars%4===0&&auto&&!hold&&!selectedClip){let n;do n=Math.floor(rng()*SHOTS.length);while(n===shot.i);shot.i=n}
   if(E.bars%8===0){nextAutoLook();E.cuts++}}
  E.lastPhase=s.barPhase}
 return {LOOKS,params:P,save,set(k,v){P[k]=v;if(k==='look')setLook(v);save()},look:lookNow,lookName:()=>lookTo.name,step:editStep,shot,edit:E,nextLook:nextAutoLook,setSoft,soft:()=>autoSoft,resetAuto(){autoSoft=false;autoLook=0;if(P.look==='auto')setLook('auto');lookFrom=lookTo;lookT=1}};
})();
window.axiomLumen=axiomLumen;
cameraAt=(base=>T=>{const c=base(T),s=axiomLumen.shot;return {...c,zoom:c.zoom*s.z,twist:c.twist+s.r,x:c.x+s.x,y:c.y+s.y}})(cameraAt);
const lumenPost=(()=>{const off={begin(){g&&g.bindFramebuffer(g.FRAMEBUFFER,null)},end(){},stats:()=>({active:false})};if(!gpu)return off;
 const half=!!g.getExtension('EXT_color_buffer_float');
 const H=`#version 300 es
precision highp float;out vec4 frag;uniform vec2 res;`;
 const SRC={
 lum:H+`uniform sampler2D scene,prev;uniform float dt,first;
float L(vec3 c){c=pow(max(c,0.),vec3(1.87));return dot(c,vec3(.2126,.7152,.0722));}
void main(){float s=0.;for(int y=0;y<8;y++)for(int x=0;x<12;x++){vec2 uv=(vec2(x,y)+.5)/vec2(12.,8.);s+=log(L(texture(scene,uv).rgb)+.002);}float cur=exp(s/96.);float pv=texture(prev,vec2(.5)).r;frag=vec4(first>.5?cur:pv+(cur-pv)*(1.-exp(-dt*2.2)),0,0,1);}`,
 pre:H+`uniform sampler2D scene,lum;uniform float ev,react,kick,energy,thr;
void main(){vec2 uv=gl_FragCoord.xy/res,o=1./res;vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=pow(max(texture(scene,uv+d*o*.5).rgb,0.),vec3(1.87));}c*=.25;
float exv=clamp(.13/max(texture(lum,vec2(.5)).r,1e-4),.45,6.)*ev*(1.+react*(.45*kick+.3*energy));c*=exv;float br=max(c.r,max(c.g,c.b));float soft=clamp(br-thr+.5,0.,1.);soft=soft*soft*.5;float w=max(soft,br-thr)/max(br,1e-4);frag=vec4(c*w,1);}`,
 down:H+`uniform sampler2D src;uniform vec2 texel;void main(){vec2 uv=gl_FragCoord.xy/res;vec3 c=texture(src,uv).rgb*4.;c+=texture(src,uv+texel*vec2(-1,-1)).rgb+texture(src,uv+texel*vec2(1,-1)).rgb+texture(src,uv+texel*vec2(-1,1)).rgb+texture(src,uv+texel*vec2(1,1)).rgb;frag=vec4(c/8.,1);}`,
 up:H+`uniform sampler2D src;uniform vec2 texel;void main(){vec2 uv=gl_FragCoord.xy/res;vec3 c=vec3(0);
c+=texture(src,uv+texel*vec2(-2,0)).rgb+texture(src,uv+texel*vec2(2,0)).rgb+texture(src,uv+texel*vec2(0,-2)).rgb+texture(src,uv+texel*vec2(0,2)).rgb;
c+=2.*(texture(src,uv+texel*vec2(-1,-1)).rgb+texture(src,uv+texel*vec2(1,-1)).rgb+texture(src,uv+texel*vec2(-1,1)).rgb+texture(src,uv+texel*vec2(1,1)).rgb);frag=vec4(c/12.,1);}`,
 comp:H+`uniform sampler2D scene,fb,bloom,lum,echo1,echo2;uniform float rvb,echoA,echoB,echoZ;uniform vec2 ctr;uniform float t,rgb,flash,shockR,shockA,glitch,trails,fbZoom,fbRot,grain,ev,react,kick,energy,bloomAmt,hdr,gradeAmt,sat,hueKick,milk;uniform vec3 shTint,hiTint;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(1.87));}
void main(){vec2 uv=gl_FragCoord.xy/res;float asp=res.x/res.y;float row=floor(uv.y*28.),tk=floor(t*24.);float gs=glitch*step(.62,h1(row+tk*7.1));uv.x+=(h1(row*3.7+tk)-.5)*.16*gs;
vec2 c=(uv-.5)*vec2(asp,1.)-ctr;float r=length(c),rv=length((uv-.5)*vec2(asp,1.));vec2 dir=r>1e-4?c/r:vec2(0.);float ring=shockA*exp(-pow((r-shockR)*12.,2.));vec2 q=uv-dir*ring*.03/vec2(asp,1.);
vec2 off=c*rgb/vec2(asp,1.);vec3 s=vec3(texture(scene,q+off).r,texture(scene,q).g,texture(scene,q-off).b);vec3 col;
if(hdr>.5){float exv=clamp(.13/max(texture(lum,vec2(.5)).r,1e-4),.45,6.)*ev*(1.+react*(.45*kick+.3*energy));vec3 x=lin(s)*exv;x+=texture(bloom,uv).rgb*bloomAmt*(1.+react*.8*kick);x*=1.+ring*.6;
 col=aces(x*1.1);col=pow(col,vec3(1./2.2));col=mix(col,col*col*(3.-2.*col),.4);}else{col=s*(1.+ring*.5);}
float l=dot(col,vec3(.2126,.7152,.0722));vec3 tint=mix(shTint,hiTint,smoothstep(.04,.75,l));col=mix(col,col*tint/max(dot(tint,vec3(.2126,.7152,.0722)),.05),gradeAmt);
l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,sat);col=mix(col,col.gbr,hueKick);col=mix(col,col*.72+.2*hiTint/max(max(hiTint.r,hiTint.g),hiTint.b),milk);
vec2 fc=(uv-.5)*vec2(asp,1.);float cs=cos(fbRot),sn=sin(fbRot);fc=mat2(cs,-sn,sn,cs)*fc/fbZoom/vec2(asp,1.);vec2 fu=fc+.5;vec3 pv=texture(fb,fu).rgb;if(rvb>.001){vec2 o=(1.+rvb*4.)/res;pv=(pv*2.+texture(fb,fu+vec2(o.x,0.)).rgb+texture(fb,fu-vec2(o.x,0.)).rgb+texture(fb,fu+vec2(0.,o.y)).rgb+texture(fb,fu-vec2(0.,o.y)).rgb)/6.;}
col=max(col,pv*trails);{vec3 e1=texture(echo1,(uv-.5)/echoZ+.5).rgb,e2=texture(echo2,(uv-.5)/(echoZ*echoZ)+.5).rgb;col=max(col,max(e1*echoA,e2*echoB));}col*=1.+flash;col*=1.-.32*smoothstep(.55,1.25,rv);col+=(h1(dot(gl_FragCoord.xy,vec2(.1031,.3713))+fract(t*7.))-.5)*grain;frag=vec4(clamp(col,0.,1.),1.);}`};
 const PR={};try{for(const k in SRC)PR[k]=prog(SRC[k]);gpuReport21.lumen=half?'hdr':'ldr'}catch(e){gpuReport21.lumen=String(e);return off}
 const tex=(w,h,hdr)=>{const t=g.createTexture(),fb=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,t);for(const[k,v]of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
  if(hdr&&half)g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,w,h,0,g.RGBA,g.HALF_FLOAT,null);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);return {t,fb,w,h}};
 const kill=o=>{if(o){g.deleteTexture(o.t);g.deleteFramebuffer(o.fb)}};
 let fxNow={reverb:0,delay:0,interval:.5},ring=[],ri=0,lastPush=-1,W=0,H2=0,scene=null,outs=[],bl=[],lums=[],oi=0,li=0,active=false,hdrNow=false,wasActive=false,frames=0,firstLum=true,lastClock=0;
 function size(){if(W===c.width&&H2===c.height)return;W=c.width;H2=c.height;[scene,...outs,...bl,...lums,...ring].forEach(kill);ring=[];for(let i=0;i<8;i++)ring.push(tex(Math.max(1,W>>1),Math.max(1,H2>>1),false));ri=0;lastPush=-1;scene=tex(W,H2,true);outs=[tex(W,H2,false),tex(W,H2,false)];bl=[];let w=W,h=H2;for(let i=0;i<5&&w>8&&h>8;i++){w=Math.max(1,w>>1);h=Math.max(1,h>>1);bl.push(tex(w,h,true))}lums=[tex(1,1,true),tex(1,1,true)];firstLum=true;wasActive=false}
 function draw(prg,dst,w,h){g.bindFramebuffer(g.FRAMEBUFFER,dst?dst.fb:null);g.viewport(0,0,w,h);use(prg);uv(prg,'res',w,h);}
 function bindT(unit,t){g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,t)}
 function begin(){const p=axiomPulse.params,L=axiomLumen.params;active=(L.on||p.on)&&(p.impact>0||p.trails>0||L.on);if(!active){g.bindFramebuffer(g.FRAMEBUFFER,null);wasActive=false;return}size();
  if(!wasActive){for(const o of outs){g.bindFramebuffer(g.FRAMEBUFFER,o.fb);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT)}firstLum=true}g.bindFramebuffer(g.FRAMEBUFFER,scene.fb)}
 function end(){if(!active)return;wasActive=true;frames++;const f=axiomPulse.fx,s=axiomPulse.stats(),L=axiomLumen.params,look=axiomLumen.look(),hdr=L.on&&half;hdrNow=hdr;
  const dt=Math.max(0,Math.min(.2,clock-lastClock));lastClock=clock;const MS=window.axiomMod?axiomMod.lumen():{ev:0,react:1,bloom:1,sat:1,hue:0},ev=Math.pow(2,L.ev+MS.ev),react=L.react*MS.react,kick=Math.min(1,s.kick),en=Math.min(1.2,s.env.all);
  if(hdr){// 自動露出
   draw(PR.lum,lums[1-li],1,1);bindT(0,scene.t);bindT(1,lums[li].t);ii(PR.lum,'scene',0);ii(PR.lum,'prev',1);u(PR.lum,'dt',dt||1/60);u(PR.lum,'first',firstLum?1:0);g.drawArrays(g.TRIANGLES,0,3);li=1-li;firstLum=false;
   // 発光：明るい所を抜き出し、縮めて広げる
   draw(PR.pre,bl[0],bl[0].w,bl[0].h);bindT(0,scene.t);bindT(1,lums[li].t);ii(PR.pre,'scene',0);ii(PR.pre,'lum',1);u(PR.pre,'ev',ev);u(PR.pre,'react',react);u(PR.pre,'kick',kick);u(PR.pre,'energy',en);u(PR.pre,'thr',.9);g.drawArrays(g.TRIANGLES,0,3);
   for(let i=1;i<bl.length;i++){draw(PR.down,bl[i],bl[i].w,bl[i].h);bindT(0,bl[i-1].t);ii(PR.down,'src',0);uv(PR.down,'texel',1/bl[i-1].w,1/bl[i-1].h);g.drawArrays(g.TRIANGLES,0,3)}
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);for(let i=bl.length-1;i>0;i--){draw(PR.up,bl[i-1],bl[i-1].w,bl[i-1].h);bindT(0,bl[i].t);ii(PR.up,'src',0);uv(PR.up,'texel',.5/bl[i].w,.5/bl[i].h);g.drawArrays(g.TRIANGLES,0,3)}g.disable(g.BLEND);}
  const dst=outs[oi],prev=outs[1-oi],P2=PR.comp;draw(P2,dst,W,H2);bindT(0,scene.t);bindT(1,prev.t);bindT(2,(bl[0]||scene).t);bindT(3,lums[li].t);ii(P2,'scene',0);ii(P2,'fb',1);ii(P2,'bloom',2);ii(P2,'lum',3);{const X=window.axiomFX?axiomFX.now():{reverb:0,delay:0,interval:.5};bindT(4,ring[(ri+6)%8].t);bindT(5,ring[(ri+4)%8].t);ii(P2,'echo1',4);ii(P2,'echo2',5);u(P2,'rvb',X.reverb);u(P2,'echoA',.55*X.delay);u(P2,'echoB',.3*X.delay);u(P2,'echoZ',1.015+.03*X.delay);fxNow=X;}
  for(const k of ['rgb','flash','shockR','shockA','glitch','trails','fbZoom','fbRot','grain'])u(P2,k,f[k]);
  const on=L.on;{const X=window.axiomFX?axiomFX.now():null;if(X&&X.reverb>0)u(P2,'trails',Math.min(.96,Math.max(f.trails,.45+.47*X.reverb)));}u(P2,'t',clock);u(P2,'ev',ev);u(P2,'react',on?react:0);u(P2,'kick',kick);u(P2,'energy',en);u(P2,'bloomAmt',on?.32*L.bloom*MS.bloom:0);u(P2,'hdr',hdr?1:0);u(P2,'gradeAmt',on?look.amt:0);u(P2,'sat',on?look.sat*L.sat*MS.sat:1);u(P2,'hueKick',on?Math.min(.35,.25*react*s.snare+MS.hue):0);u(P2,'milk',on?MS.milk||0:0);
  {const d=window.axiomDream?axiomDream.stats().pool:[0,0];g.uniform2f(loc(P2,'ctr'),d[0]*.5,d[1]*.5);}g.uniform3f(loc(P2,'shTint'),...look.sh);g.uniform3f(loc(P2,'hiTint'),...look.hi);g.drawArrays(g.TRIANGLES,0,3);
  g.bindFramebuffer(g.READ_FRAMEBUFFER,dst.fb);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null);g.blitFramebuffer(0,0,W,H2,0,0,W,H2,g.COLOR_BUFFER_BIT,g.NEAREST);
  // 光のディレイ：間隔の半分ごとに縮めて 8 枚の輪に積む（2 枚前＝1 回目のこだま、4 枚前＝2 回目）
  if(fxNow.delay>.001&&(lastPush<0||clock-lastPush>=fxNow.interval/2||clock<lastPush)){lastPush=clock;const R2=ring[ri];g.bindFramebuffer(g.DRAW_FRAMEBUFFER,R2.fb);g.blitFramebuffer(0,0,W,H2,0,0,R2.w,R2.h,g.COLOR_BUFFER_BIT,g.LINEAR);ri=(ri+1)%8}
  g.bindFramebuffer(g.FRAMEBUFFER,null);
  for(let i=5;i>=1;i--){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,null)}g.activeTexture(g.TEXTURE0);oi=1-oi}
 function clearEcho(){for(const o of [...ring,...outs]){g.bindFramebuffer(g.FRAMEBUFFER,o.fb);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT)}g.bindFramebuffer(g.FRAMEBUFFER,null);lastPush=-1;ri=0;oi=0;firstLum=true;lastClock=clock}
 return {begin,end,clearEcho,hdrFrame:()=>active&&axiomLumen.params.on&&half,stats:()=>({active,hdr:hdrNow,half,frames,size:[W,H2],bloomLevels:bl.length})};
})();
window.pulsePost=lumenPost;window.lumenPost=lumenPost;
{const t0=window.pulseTick;window.pulseTick=function(){const before=clock-(axiomLumen._c??clock);axiomLumen._c=clock;t0();axiomLumen.step(Math.max(0,Math.min(.1,before)))}}
{const s0=window.axiomOffline.init;window.axiomOffline.init=function(){axiomLumen.shot.i=0;Object.assign(axiomLumen.shot,{z:1,r:0,x:0,y:0});axiomLumen.edit.bars=0;return s0.apply(this,arguments)}}
// 画面全体の音反応：シェーダーへ渡す座標の歪み（低音でうねり、キックで波紋）
function lumenWarp(){const L=axiomLumen.params,s=axiomPulse.stats(),R=L.on?L.react:0;return [R*(.1*s.env.low+.28*Math.min(1,s.kick)),R*.045*Math.min(1,s.kick+.4*s.snare)]}
/* ===== /LUMEN ===== */

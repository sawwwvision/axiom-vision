// m16：数学・生命・自然科学のテンプレート（14 を差し替え、23〜26 を追加）
vec3 science(vec2 p,int mode,float pa){float r=length(p);
if(mode==14){// 葉序（ひまわり・松かさ）：Vogel のモデル n 番目の種は 半径 c√n、角度 n×137.508°（黄金角）
 float c=.075-.02*detail,ga=2.39996323;vec2 q=rot(t*.025)*p*1.2*(1.-.06*low);float n0=dot(q,q)/(c*c),best=9.,bn=0.;
 for(int j=-60;j<=60;j++){float n=floor(n0)+float(j);if(n<1.)continue;float th=n*ga;vec2 s=c*sqrt(n)*vec2(cos(th),sin(th));float d=length(q-s);if(d<best){best=d;bn=n;}}
 float sz=c*.5*(.9+.25*mid),disc=smoothstep(sz,sz*.45,best),rim=exp(-abs(best-sz*.85)*120.);
 return palette(fract(bn/34.)*.22+bn*.0004+t*.008,pa)*(.04+1.1*disc+.35*rim);}
if(mode==23){// 磁力線：動く 4 つの電荷。力線＝Σq·atan2 の等値線、等電位線＝Σq·log r の等値線（線幅は勾配で割って画面上で一定に）
 float psi=0.,phi=0.,near=9.;vec2 gpsi=vec2(0.),gphi=vec2(0.);
 for(int i=0;i<4;i++){float fi=float(i);vec2 ci=vec2(.85*sin(t*.06*(1.+fi*.31)+fi*1.7+seed),.55*sin(t*.045*(1.+fi*.23)+fi*2.9));float qi=i==1?-1.:1.;
  vec2 d=p-ci;float r2=max(dot(d,d),1e-5);psi+=qi*atan(d.y,d.x);gpsi+=qi*vec2(-d.y,d.x)/r2;phi+=qi*.5*log(r2);gphi+=qi*d/r2;near=min(near,r2);}
 float H=3.+floor(detail*4.),fl=abs(sin(psi*H))/(H*length(gpsi)+1e-4),E=2.+low*1.5,eq=abs(sin(phi*E))/(E*length(gphi)+1e-4);
 float fade=smoothstep(.0004,.02,near),lines=exp(-fl*fl/.000022)*fade,eqs=exp(-eq*eq/.00001)*fade;
 return palette(.3+phi*.06+.08*sin(psi),pa)*(.025+.85*lines+.28*eqs)+palette(.6+phi*.05,pa)*.05*smoothstep(3.,.2,length(gpsi)*.2);}
if(mode==24){// 水底の集光（コースティクス）：水面 h=Σa·sin(k·x−ωt) を通った光の濃さ＝1/|det(I+s∇²h)|。色ごとに屈折を少しずらす（分散）
 vec2 q=p*1.05;float h=0.,hxx=0.,hyy=0.,hxy=0.;
 for(int i=0;i<6;i++){float fi=float(i),an=fi*2.39996+.4,km=2.6+fi*.9;vec2 k=km*vec2(cos(an),sin(an));float am=.05/(1.+fi*.55),ar=dot(k,q)+sqrt(km*9.8)*.22*t+fi*1.3;float sn=sin(ar);h+=am*sn;hxx-=am*sn*k.x*k.x;hyy-=am*sn*k.y*k.y;hxy-=am*sn*k.x*k.y;}
 float tr=hxx+hyy,dt=hxx*hyy-hxy*hxy;vec3 sc=(1.7+.4*low)*vec3(.94,1.,1.07),dd=1.+sc*tr+sc*sc*dt,I=min(1./max(abs(dd),vec3(.05)),vec3(14.));
 vec3 water=palette(.52+.12*fb(q*.4+t*.02)+h*1.5,pa);vec3 L=pow(I/14.,vec3(1.6))*14.;return water*(.035+.02*I)+L*.035*mix(vec3(1.),water,.35);}
if(mode==25){// オーロラ：下端が鋭く上へ長く伸びる幕と縦の筋。色は酸素の発光（557.7 nm の緑、上空は 630 nm の赤）
 vec3 col=vec3(0.);vec2 q=p;
 for(int j=0;j<4;j++){float fj=float(j),y0=-.42+.16*fj+.2*sin(q.x*(.8+.25*fj)+t*.04*(1.+fj*.3)+fj*2.1)+.18*(fb(vec2(q.x*1.1+fj*3.7,t*.025))-.5);
  float dy=q.y-y0,base=exp(-max(-dy,0.)*30.)*exp(-max(dy,0.)*(1.6+fj*.5)),rays=.45+.55*fb(vec2(q.x*16.+fj*5.,t*.18+fj));
  vec3 emit=mix(vec3(.25,1.,.45),vec3(1.,.28,.4),smoothstep(.05,.7,dy+fj*.05));col+=mix(emit,palette(.35+dy*.3,pa),.3)*base*rays*(.5-fj*.07);}
 vec2 sq=q*70.,sf=fract(sq)-.5;float sh=hash(floor(sq)+seed),st=pow(sh,30.)*exp(-dot(sf,sf)*160.)*(.6+.4*sin(t*.5+sh*40.));return col*(1.3+.4*high)+vec3(st)*1.2*smoothstep(-.6,.6,q.y);}
if(mode==26){// 珪藻（顕微鏡の殻）：六角の並びに、3〜8 回対称の殻。中心から放射する肋と同心円上の小孔
 vec2 q=p*(1.5+detail*.9),s=vec2(1.,1.732),a1=mod(q,s)-s*.5,a2=mod(q-s*.5,s)-s*.5,g=dot(a1,a1)<dot(a2,a2)?a1:a2,id=q-g;
 float hs=hash(floor(id*7.)+.5),n=3.+floor(hs*6.);g=rot(t*.05*(hs-.5)+hs*6.283)*g;float rr=length(g)/.48,an=atan(g.y,g.x);
 float sector=abs(fract(an*n/6.283)-.5)*2.,rib=exp(-sector*sector*45./max(rr,.05))*smoothstep(1.,.2,rr);
 float ring=rr*(6.+5.*hs),rf=fract(ring)-.5,cnt=max(floor(ring)*n,1.),af=fract(an/6.283*cnt)-.5,pd=length(vec2(rf,af*6.283*ring/cnt));
 float pore=smoothstep(.34,.22,pd)*(.7+.5*low)*step(rr,.92),rim=exp(-abs(rr-.95)*45.),inside=step(rr,1.);
 return palette(.12+hs*.35+rr*.15,pa)*inside*(.06+.55*pore+.5*rib+.9*rim)+palette(.6,pa)*.03*fb(p*3.);}
return vec3(0.);}
float presence(vec2 p,int mode){bool obj=mode==12||mode==13||mode==20||mode==21;float n=fb(p*2.2+vec2(t*.05,-t*.04)+seed),e=emerge*1.35-.175;return mix(1.,1.-smoothstep(e-.22,e+.22,n),obj?1.:.35);}
// 中央の光（m17）：形の重み lshape＝（円・輪・帯・散らばる）、残り＝光のたまり無し（平ら）。lamt＝存在の強さ
float lightField(vec2 sp){float r=length(sp),k=.7+pool.z*14.;
 float cir=exp(-k*r*r*.6),R=.32+.22*sin(t*.13),ring=exp(-(r-R)*(r-R)*k*7.)+.06*cir;
 vec2 bd=rot(lang)*sp;float band=exp(-bd.y*bd.y*k*3.);
 float sc=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 o=vec2(.95*sin(t*.071*(1.+fi*.37)+fi*2.1),.6*sin(t*.093*(1.+fi*.29)+fi*1.3))-pool.xy;vec2 d=sp-o;sc+=exp(-dot(d,d)*k*3.);}sc=min(sc,1.);
 float sh=lshape.x*cir+lshape.y*ring+lshape.z*band+lshape.w*sc+max(0.,1.-dot(lshape,vec4(1.)));
 return mix(1.,.06+.94*sh,lamt);}

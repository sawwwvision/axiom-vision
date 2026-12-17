// Same controlled waveform, amplitude and fixed-view plan on both renderers.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const useGL=process.env.AV_GPU==='1';
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:useGL?
  ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:['--disable-webgl']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:640}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f);
  });
  await page.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const result=await page.evaluate(()=>{
   const P=axiomPulse,L=axiomLumen.params;
   axiomMod.params.on=false;
   function init(e){
    axiomOffline.init({engines:[e,e],duration:3,seed:172,camera:0,scope:0,palette:0},144,256,30);
   }
   init(13);
   function play(bin,amp,n,fps=60){
    for(let j=0;j<N;j++)r[j]=w[j]=amp*Math.sin(2*PI*j*bin/N);
    energy=amp/Math.SQRT2;
    for(let i=0;i<n;i++)P.step(1/fps);
    return P.form();
   }
   const curve=(f,radius=.56)=>Array.from({length:120},(_,i)=>{
    const a=2*PI*i/120;
    return undulate(radius*Math.cos(a),radius*Math.sin(a),f);
   });
   function fresh(bin,n=30,fps=60){P.reset();return play(bin,.4,n,fps)}
   const low=fresh(4),high=fresh(270);
   const strike=fresh(6,3),sustain=play(6,.4,45),decay=play(6,0,240);
   const rate=[30,60,120].map(fps=>curve(fresh(4,fps/2,fps)));
   L.undulation=0;
   const bypass=fresh(4);
   L.undulation=2;
   const max=fresh(4);
   P.reset();
   const rest=play(4,0,60);
   const camera=cameraAt(clock);
   const pictures=[];
   for(const e of [12,13,14]){
    const render=amount=>{
     L.undulation=amount;
     init(e);
     fresh(4);
     const wave=w.slice();
     axiomOffline.step(0,{wave,right:wave,low:.4,mid:0,high:0,onset:0,energy});
     return offlineCanvas.getContext('2d').getImageData(0,0,144,256).data;
    };
    const off=render(0),on=render(1);
    let changed=0;
    for(let i=0;i<off.length;i+=4){
     if(Math.abs(off[i]-on[i])+Math.abs(off[i+1]-on[i+1])+Math.abs(off[i+2]-on[i+2])>9)changed++;
    }
    pictures.push([e,changed]);
   }
   return {gpu,error:gpu?g.getError():0,pictures,camera,rate,centre:undulate(0,0,max),
    low:curve(low),high:curve(high),strike:curve(strike),sustain:curve(sustain),
    decay:curve(decay),bypass:curve(bypass),rest:curve(rest),outer:curve(max,2),
    bypassBody:bypass.body,maximum:curve(max)};
  });
  const peak=a=>Math.max(...a.map(Math.abs));
  const diff=(a,b)=>peak(a.map((v,i)=>v-b[i]));
  assert.equal(result.gpu,useGL);
  assert.equal(result.error,0);
  assert.deepEqual(result.camera,{x:0,y:0,twist:0,zoom:1,orbit:0});
  assert.equal(result.centre,0);
  for(const row of result.rate)assert(diff(row,result.rate[1])<.04);
  assert(peak(result.low)>.08&&diff(result.low,result.high)>.06);
  assert(diff(result.strike,result.sustain)>.09&&peak(result.decay)<.001);
  assert(peak(result.outer)<.03&&peak(result.maximum)<.5);
  assert(!peak(result.rest)&&!peak(result.bypass)&&result.bypassBody>.1);
  assert(result.pictures.every(([e,n])=>n>100));
  assert.deepEqual(errors,[]);
  console.log('Fixed centre, timbre, attack, flow, release, rate, reset and rendered pixel changes passed',useGL?'WebGL':'CPU',result.pictures);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

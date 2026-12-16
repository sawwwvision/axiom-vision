// Controlled input directly at the app's PULSE step. Rendering is tested separately.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']});
 try{
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const data=await p.evaluate(()=>{
   axiomOffline.init({engines:[6,6],duration:1,camera:0,seed:172,palette:0},320,180,30);
   const P=axiomPulse,L=axiomLumen.params;
   const sample=(bins,amp,n=8,dt=1/30)=>{
    for(let i=0;i<N;i++){
     w[i]=0;
     for(const bin of bins)w[i]+=amp*Math.sin(2*PI*bin*i/N)/Math.sqrt(bins.length);
     r[i]=-w[i];
    }
    energy=amp/Math.sqrt(2);
    for(let j=0;j<n;j++)P.step(dt);
    const f=P.form();
    if(Object.values(f).some(x=>!Number.isFinite(x)))throw Error('Invalid response');
    return f;
   };
   const fresh=(bins,amp,n,dt)=>{P.reset();return sample(bins,amp,n,dt)};
   const spectrum=[1,6,16,45,128,210,350].map(bin=>fresh([bin],.32));
   const split=fresh([6,350],.32);
   const pressure=[0,.02,.1,.35,.95].map(a=>fresh([6],a).body);
   const quiet=fresh([6],0,60),attack=sample([6],.32,1),held=sample([6],.32,60);
   const tail=sample([6],0,30),rest=sample([6],0,450);
   const dry=fresh([6],.32,1);
   const mid=[fresh([30],.32),fresh([70],.32)];
   const hz=[15,30,60,120].map(f=>fresh([6],.32,f,1/f));
   L.deform=0;const bypass=sample([6],.32);
   L.deform=1;L.elasticity=0;L.flow=0;L.memory=0;
   const off=fresh([16],.32);
   return {spectrum,split,pressure,quiet,attack,held,tail,rest,dry,mid,hz,bypass,off};
  });
  const keys=['sub','bass','flow','voice','edge','grain','air'];
  data.spectrum.forEach((f,i)=>assert.equal(keys.reduce((a,b)=>f[a]>f[b]?a:b),keys[i]));
  assert(data.split.bass>.25&&data.split.air>.25);
  assert(data.mid[0].tone<data.mid[1].tone);
  assert(data.pressure.every((x,i,a)=>!i||x>a[i-1]));
  assert(data.quiet.body===0&&data.attack.hit>data.dry.hit&&data.held.hit<.01);
  assert(data.held.body>.45&&data.tail.body<.01&&data.tail.tail>.1&&data.rest.tail<.03);
  assert(Object.values(data.bypass).every(v=>!v));
  assert(!data.off.bounce&&!data.off.flow&&!data.off.tail);
  assert(Math.max(...data.hz.map(f=>f.bend))-Math.min(...data.hz.map(f=>f.bend))<.01);
  assert.deepEqual(errors,[]);
  console.log('7 bands, anti-phase stereo, layered bands, dynamics, silence, memory, bypass and 15–120 Hz passed',data.pressure);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

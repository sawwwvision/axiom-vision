// Serve index.html at AV_URL. Exercise the same PULSE step used by playback.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const data=await page.evaluate(()=>{
   axiomOffline.init({engines:[13,13],duration:4,camera:0,seed:172,palette:0},320,180,30);
   const P=axiomPulse,L=axiomLumen.params;
   function play(amp,seconds,bin=4,count=1){
    for(let i=0;i<N;i++)w[i]=r[i]=amp*Math.sin(2*PI*bin*i/N);
    energy=amp/Math.sqrt(2);
    for(let i=0;i<count;i++)P.step(seconds);
    const f=P.form();
    if(!Object.values(f).every(Number.isFinite))throw Error('Nonfinite PULSE response');
    return f;
   }
   const peaks=[30,60,120].map(fps=>{
    P.reset();
    play(0,1/fps,4,3*fps); // Include a wrap of the sample history at 120 Hz.
    const rows=Array.from({length:fps},(_,j)=>play(j<fps/15?.4:0,1/fps));
    return ['front','middle','rear','deep'].map(k=>{
     const values=rows.map(f=>f[k]),max=Math.max(...values);
     return [values.indexOf(max)/fps,max];
    });
   });
   P.reset();
   const hit=play(.4,1/60),low=play(.4,1/60,4,120),high=play(.4,1/60,270,12);
   const release=play(0,1/60,4,18),rest=play(0,1/60,4,270);
   L.memory=0;
   const dry=play(.4,1/60,4,60);
   L.memory=1;L.depthMotion=0;
   const bypass=play(.4,1/60);
   L.depthMotion=1;
   P.reset();
   const cleared=play(0,1/60,4,35);
   play(.4,1/60,4,60);
   const stalled=play(0,.35,4,3);
   P.reset();P.params.offsetMs=200;
   const waiting=play(.4,1/60,4,12),synced=play(0,1/60);
   P.params.offsetMs=0;
   axiomOffline.stop();
   return {peaks,hit,low,high,release,rest,dry,bypass,cleared,stalled,waiting,synced};
  });
  const {peaks,hit,low,high,release,rest,dry,bypass,cleared,stalled,waiting,synced}=data;
  console.log(JSON.stringify(peaks));
  peaks.forEach((row,i)=>row.forEach(([t,v],j)=>{
   assert(v>.2);
   assert(Math.abs(t-row[0][0]-[0,.14,.32,.56][j])<=1/[30,60,120][i]+1e-6);
  }));
  assert(low.held>hit.held+.3&&low.front>high.front&&high.texture>low.texture+.2);
  assert(release.recede>.15&&release.deep>release.front);
  const late=['middle','rear','deep','held','recede'];
  assert(dry.front>.1&&late.every(k=>dry[k]===0));
  assert(bypass.body>.1);
  for(const key of ['front','texture',...late]){
   assert.equal(bypass[key],0);
   assert.equal(cleared[key],0);
   assert(rest[key]<.001);
  }
  assert(waiting.front===0&&waiting.body===0&&synced.front>.1&&synced.body>.1);
  assert(stalled.body<.01&&stalled.front<.01);
  assert.deepEqual(errors,[]);
  console.log('Depth timing, timbre, sustain, release, bypass, reset and low frame rate passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

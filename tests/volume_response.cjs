// Serve the repository on localhost. Uses real FILE playback and offline audio features.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
  args:['--autoplay-policy=no-user-gesture-required','--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const values=await p.evaluate(()=>{
   axiomOffline.init({engines:[6,6],duration:4,seed:172,palette:0,scope:0,camera:0},320,180,30);
   const wave=new Float32Array(2048);
   let i=0;
   function step(energy){
    axiomOffline.step(i++,{energy,low:0,mid:0,high:0,onset:0,wave,right:wave});
    return axiomPulse.bend();
   }
   const silent=step(0),quiet=step(.015),loud=step(.28);
   for(let j=0;j<15;j++)step(.28);
   const held=step(.28);
   for(let j=0;j<22;j++)step(0);
   const tail=step(0);
   axiomLumen.params.react=0;
   const bypass=step(.28);
   axiomLumen.params.react=1;
   axiomOffline.stop();
   return {silent,quiet,loud,held,tail,bypass};
  });
  console.log(values);
  assert.deepEqual(values.silent,[0,0]);assert.deepEqual(values.bypass,[0,0]);
  assert(values.loud[0]>4*values.quiet[0]&&values.loud[1]>.1);
  assert(values.held[0]>.2&&values.held[1]<.025);
  assert(values.tail.every(x=>x<.01));
  const buffer=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',
   'aevalsrc=sin(2*PI*330*t)*if(lt(t\\,1.5)\\,0.02\\,if(lt(t\\,3)\\,0.4\\,0)):d=5','-f','wav','-']);
  await p.setInputFiles('#upload',{name:'level.wav',mimeType:'audio/wav',buffer});
  await p.waitForFunction(()=>source==='FILE'&&$('player').currentTime>0);
  const live=await p.evaluate(async()=>{
   const rows=[];
   while(!$('player').ended){
    const t=$('player').currentTime;
    rows.push([t,...axiomPulse.bend()]);
    await new Promise(requestAnimationFrame);
   }
   return rows;
  });
  const peak=(a,b,k)=>Math.max(...live.filter(([t])=>t>=a&&t<b).map(row=>row[k]));
  const quiet=peak(.3,1.5,1),loud=peak(1.5,3,1),rise=peak(1.5,2.2,2),tail=peak(4,5,1);
  console.log({quiet,loud,rise,tail});
  assert([quiet,loud,rise,tail].every(Number.isFinite));
  assert(loud>quiet*3&&rise>.075&&tail<.02);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

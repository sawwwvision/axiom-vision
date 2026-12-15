// Serve SAE on :8765, SSA on :8766 and this app on :8799.
// SAE_URL, SSA_URL and AV_URL can point to different local HTTP ports.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const target=process.env.AV_URL||'http://127.0.0.1:8799/';
const hosts=['http://127.0.0.1:8765/','http://127.0.0.1:8766/','http://127.0.0.1:8799/'];
async function check(b,ssa){
 const app=ssa?'SSA':'SAE',ctx=await b.newContext({serviceWorkers:'block'}),errors=[];
 const local=[process.env.SAE_URL,process.env.SSA_URL,target];
 // Preserve the developers' origin allowlist and proxy the files, not the protocol.
 await ctx.route('**/*',r=>{
  const url=r.request().url(),i=hosts.findIndex(h=>url.startsWith(h));
  if(i===-1)return r.abort();
  if(!local[i])return r.continue();
  return r.continue({url:new URL(url.slice(hosts[i].length),local[i]).href});
 });
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
 p.setDefaultTimeout(18000);
 await p.goto(hosts[+ssa]+'index.html');
 await p.waitForFunction(()=>window.sawwAxiomLink&&window.__daw&&window.__looper);
 if(!ssa)await p.evaluate(()=>__studioDebug.start('higurashi'));
 const open=async()=>{
  const pop=ctx.waitForEvent('page',{timeout:15000});
  await p.evaluate(id=>document.getElementById(id).click(),ssa?'axiomVisionReel':'axiomVision');
  const v=await pop;v.on('pageerror',e=>errors.push(String(e)));
  await v.waitForFunction(()=>window.axiomLinkInput?.input?.metadata,null,{timeout:16000});
  return v;
 };
 let v=await open();
 async function measure(label,ms=1800){
  const peak=await v.evaluate(async ms=>{
   const data={rms:0,lo:0,energy:0,frames:matter18.stats().frames};
   const stop=performance.now()+ms;
   while(performance.now()<stop){
    if(linkLive){data.energy=Math.max(data.energy,energy);data.lo=Math.max(data.lo,lo);
     data.rms=Math.max(data.rms,linkIn.features()?.rms||0)}
    await new Promise(requestAnimationFrame);
   }
   data.frames=matter18.stats().frames-data.frames;
   data.input=document.querySelector('#avTop>.seg .on')?.id;
   return data;
  },ms);
  console.log(app,label,peak);
  return peak
 }
 const normal=await measure('performance',2800);
 await p.evaluate(ssa=>ssa?stop():__studioDebug.stopAll(),ssa);
 await p.waitForTimeout(4000);
 const quiet=await measure('silent',650);
 const startLoop=()=>p.evaluate(async ssa=>{
  const sr=ssa?(await audio()).sampleRate:48000;
  const z=Float32Array.from({length:sr*2},(_,i)=>.24*Math.sin(2*Math.PI*98*i/sr));
  await __looper.loadPCM(0,z,z,sr)
 },ssa);
 await startLoop();
 const loop=await measure('looper');
 await p.evaluate(()=>__looper.clear(0));await p.waitForTimeout(2500);
 await p.evaluate(async ssa=>{
  if(ssa){await audio();__daw.open();await __daw.add({t:'inst',id:'piano-36'},0,0);__daw.play()}
  else {await __daw.sessFill(0,0,{t:'rec',id:'blackbird'});__daw.sessLaunch(0,0)}
 },ssa);
 const daw=await measure('DAWW',2600);
 await p.evaluate(ssa=>ssa?__daw.stop():__daw.sessHalt(),ssa);
 await v.close();await p.waitForTimeout(700);
 await startLoop();v=await open();
 if(ssa)await p.evaluate(()=>stop());
 await p.waitForTimeout(3000);
 const reopen=await measure('reopen');
 const clip=await v.evaluate(async()=>{
  const allowed=axiomLinkReel.allowed(),plan=$('avPlan').textContent;
  await $('rec').onclick();
  if(!rec)throw Error($('recstatus').textContent);
  const locked=['mic','file','link','linkssa'].every(id=>$(id).disabled);
  await new Promise(r=>setTimeout(r,1800));
  const done=new Promise(resolve=>rec.addEventListener('stop',resolve,{once:true}));
  $('stoprec').click();await done;
  const bytes=await (await fetch($('cliplink').href)).arrayBuffer();
  const decoded=await new OfflineAudioContext(2,48000,48000).decodeAudioData(bytes);
  const data=decoded.getChannelData(0);
  let sum=0;for(const x of data)sum+=x*x;
  return {allowed,plan,locked,rms:Math.sqrt(sum/data.length),mode:axiomLinkReel.info().mode}
 });
 console.log(app,'recording',clip);
 assert(clip.locked&&clip.plan.includes(app)&&clip.plan.includes('REWIND 対象外'));
 assert.equal(clip.mode,clip.allowed?'audio':'video-only');
 assert(clip.allowed?(clip.rms>1e-4&&clip.plan.includes('音声つき')):(clip.rms<1e-6&&clip.plan.includes('映像のみ')));
 await ctx.close();
 assert.deepEqual(errors,[]);
 for(const m of [normal,loop,daw,reopen]){
  assert(m.rms>1e-5&&m.energy>1e-5&&m.frames>0);
  assert.equal(m.input,ssa?'linkssa':'link');
 }
 assert(loop.lo>0&&quiet.rms<.001);
 assert(Math.abs(reopen.rms/loop.rms-1)<.1);
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl','--mute-audio','--autoplay-policy=no-user-gesture-required']});
 try{for(const ssa of [false,true])if(!process.env.ONLY||process.env.ONLY===(ssa?'SSA':'SAE'))await check(b,ssa).catch(e=>{console.error(e);process.exitCode=1})}
 finally{await b.close()}
})();

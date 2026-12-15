// Serve the repo on port 8799. Requires Chromium, Playwright, ffmpeg and ffprobe.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const {execFileSync:run}=require('node:child_process');
const {join}=require('node:path');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
(async()=>{
 const temp=mkdtempSync(join(tmpdir(),'axiom-rewind-'));
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
  args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});
 try{
  const wav=join(temp,'tones.wav'),clip=join(temp,'rewind.video');
  // First 3s 220Hz, then 440Hz. The intro must have fallen out of the 10s buffer.
  run('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=220:duration=3','-f','lavfi','-i','sine=frequency=440:duration=13',
   '-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1[out]','-map','[out]',wav]);
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const arm=p.locator('#avArmReplay'),save=p.locator('#avSaveReplay');
  const armed=async()=>await arm.getAttribute('aria-pressed')==='true';
  await arm.click();assert(!await armed(),'No DEMO recording');
  await p.setInputFiles('#upload',wav);
  await p.waitForFunction(()=>document.querySelector('#player').currentTime>0);
  await arm.click();await p.waitForFunction(()=>!document.querySelector('#avSaveReplay').disabled);
  await p.evaluate(()=>window.scrollTo(0,0));
  assert(await p.evaluate(()=>{
   const quick=document.querySelector('#avReplayQuick').getBoundingClientRect();
   const player=document.querySelector('#player').getBoundingClientRect();
   return quick.width>=44&&quick.height>=44&&quick.top>=player.bottom;
  }),'REWIND must leave the FILE player accessible');
  await arm.click();assert(!await armed()&&await save.isDisabled(),'OFF clears media');
  await arm.click();await p.waitForFunction(()=>document.querySelector('#player').currentTime>14);
  await save.click();await p.waitForFunction(()=>!document.querySelector('#clipout').hidden);
  assert(!await armed(),'Export must disarm');
  const download=p.waitForEvent('download');await p.locator('#cliplink').click();await (await download).saveAs(clip);
  const probe=JSON.parse(run('ffprobe',['-v','error','-show_streams','-count_frames','-of','json',clip]));
  const video=probe.streams.find(t=>t.codec_type==='video');
  assert(video.width===720&&video.height===1280&&+video.nb_read_frames>4);
  const pcm=run('ffmpeg',['-v','error','-i',clip,'-map','0:a:0','-ac','1','-ar','8000','-f','s16le','-']);
  const seconds=pcm.length/16000;
  assert(Math.abs(seconds-10)<0.5,'Expected 10s of audio');
  let crossings=0;
  for(let i=1600;i<17600;i+=2)if(pcm.readInt16LE(i)>0&&pcm.readInt16LE(i-2)<=0)crossings++;
  assert(Math.abs(crossings-440)<12,'Original 220Hz intro must be gone');
  await p.evaluate(()=>document.querySelector('#player').play());
  await arm.click();assert(await armed());
  await p.locator('#demo').click();await p.waitForFunction(()=>document.querySelector('#avArmReplay').getAttribute('aria-pressed')==='false');
  assert(await save.isDisabled());assert.deepEqual(errors,[]);
  console.log({seconds,crossings,frames:video.nb_read_frames});
 }finally{await browser.close();rmSync(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});

// Local smoke test. Files are encoded and decoded. Only browser failure events are simulated.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const {execFileSync:run}=require('node:child_process');
const {join}=require('node:path');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
function verify(clip,vertical){
 const probe=JSON.parse(run('ffprobe',['-v','error','-show_packets','-show_streams','-show_entries','packet=pts_time,codec_type:stream=width,height,codec_type','-of','json',clip]));
 const video=probe.streams.find(s=>s.codec_type==='video');
 assert.deepEqual([video.width,video.height],vertical?[720,1280]:[1280,720]);
 const stamps=name=>probe.packets.filter(p=>p.codec_type===name).map(p=>Number(p.pts_time));
 const a=stamps('audio'),v=stamps('video');
 const pcm=run('ffmpeg',['-v','error','-i',clip,'-map','0:a:0','-ac','1','-ar','8000','-f','s16le','-']);
 const duration=pcm.length/16000;
 assert(duration>2.7,'Expected 3 seconds of audio, got '+duration);
 const hz=t=>{
  let n=0;
  for(let i=2*Math.floor(8000*t),j=i+8000;i<j;i+=2)if(pcm.readInt16LE(i)>0&&pcm.readInt16LE(i-2)<=0)n++;
  return n*2;
 };
 const head=hz(.3),tail=hz(2.2);
 const startLag=Math.min(...v)-Math.min(...a),endLag=Math.max(...v)-Math.max(...a);
 console.log({vertical,duration,head,tail,startLag,endLag,frames:v.length});
 assert(v.length>4&&Math.abs(duration-3)<.45);
 assert(Math.abs(head-220)<10&&Math.abs(tail-440)<10);
 assert(Math.abs(startLag)<.35&&Math.abs(endLag)<.35);
}
(async()=>{
 const tmp=mkdtempSync(join(tmpdir(),'axiom-rec-'));
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--autoplay-policy=no-user-gesture-required','--disable-webgl','--mute-audio']});
 try{
  const wav=join(tmp,'test.wav');
  run('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=220:duration=3','-f','lavfi','-i','sine=frequency=440:duration=2','-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1[out]','-map','[out]',wav]);
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  await p.waitForSelector('#avPlan',{state:'attached'});
  const plan=()=>p.locator('#avPlan').textContent();
  assert.match(await plan(),/DEMO.*FILE/);
  await p.evaluate(()=>{
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{throw new DOMException('Denied','NotAllowedError')}}});
   $('mic').click()
  });
  await p.waitForFunction(()=>$('avPlan').textContent.includes('許可'));
  await p.setInputFiles('#upload',wav);
  await p.waitForFunction(()=>source==='FILE'&&$('player').currentTime>0);
  await p.evaluate(()=>{$('player').pause();$('startat').value=6;$('startat').dispatchEvent(new Event('input',{bubbles:true}))});
  assert.match(await plan(),/開始位置/);
  for(const format of ['portrait','wide']){
   const prev=await p.evaluate(format=>{
    $('startat').value=2;
    $('format').value=format;$('format').dispatchEvent(new Event('change',{bubbles:true}));
    const prev=$('cliplink').href;
    $('rec').click();
    return prev
   },format);
   assert.match(await plan(),/FILE.*3秒.*音声つき/);
   await p.waitForFunction(()=>!rec&&!recPending);
   const after=await p.evaluate(()=>({status:$('recstatus').textContent,href:$('cliplink').href}));
   assert.notEqual(after.href,prev,after.status+errors);
   const link=await p.evaluate(async()=>{
    Object.defineProperties(navigator,{
     canShare:{configurable:true,value:()=>true},
     share:{configurable:true,value:async()=>{throw new DOMException('Cancel','AbortError')}}
    });
    await $('shareclip').onclick();
    await $('clipvideo').play();$('clipvideo').pause();
    return [$('avShareStatus').textContent,$('cliplink').href===$('clipvideo').src,$('shareclip').disabled]
   });
   assert.match(link[0],/キャンセル/);assert(link[1]&&!link[2]);
   const dest=join(tmp,format),download=p.waitForEvent('download');
   await p.evaluate(()=>$('cliplink').click());await (await download).saveAs(dest);
   verify(dest,format==='portrait');
  }
  const failure=await p.evaluate(async()=>{
   const before=$('cliplink').href;
   // The browser fires stop even after encoder errors. Keep the last playable clip.
   await $('rec').onclick();const writer=rec;
   writer.onerror({error:new DOMException('Full','QuotaExceededError')});
   if(writer.state==='recording')writer.stop();
   await new Promise(r=>setTimeout(r,250));
   return [$('recstatus').textContent,$('cliplink').href===before,!$('rec').disabled]
  });
  assert.match(failure[0],/空き容量/);assert(failure[1]&&failure[2]);
  assert.deepEqual(errors,[]);
  console.log('Record plan, denied mic, abort/retry, quota and both formats passed');
 }finally{await b.close();rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});

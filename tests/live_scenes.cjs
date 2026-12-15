// Run python3 tests/make_fixture.py first, then serve on localhost:8799 (or set AV_URL).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
 const b = await chromium.launch({executablePath:process.env.CHROME||undefined,
  args:['--autoplay-policy=no-user-gesture-required', ...(process.env.AV_GPU?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl'])]});
 try {
  const p = await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  await p.waitForSelector('#avLibrary');
  const click=id=>p.locator(id).click({timeout:15000});
  const check=async()=>{
   const layout=await p.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    return {extra:document.documentElement.scrollWidth-innerWidth,
     overlap:rect('stage').bottom-rect('avDock').top,
     heights:['hold','avSaveScene','next','avRec'].map(id=>rect(id).height)}
   });
   console.log(p.viewportSize(),layout);
   assert(layout.extra<=0&&layout.overlap<=0&&layout.heights.every(h=>h>=44));
  };
  await check();
  await click('#avRec');assert.match(await p.locator('#avNotice').innerText(),/MIC/);
  await click('#avDismiss');
  await click('#hold');
  await click('[data-score=tide]');
  assert.deepEqual(await p.evaluate(()=>axiomMod.stats().routes),['low>warp','mid>materialDepth','high>bloom','energy>reverb']);
  await p.evaluate(()=>{axiomLumen.set('bloom',1.72);axiomDream.set('melt',.21);axiomMod.set('amount',.49)});
  await click('#avSaveScene');
  await p.waitForFunction(()=>document.querySelector('.avCount').textContent==='1');
  await p.reload();
  await p.evaluate(()=>{axiomLumen.set('bloom',0);axiomDream.set('melt',.99);axiomMod.set('amount',0)});
  await click('[data-v=wide]');
  await click('[data-score=beat]');
  assert.equal(await p.evaluate(()=>axiomMod.scoreName()),'beat');
  await p.setInputFiles('#upload',path.join(__dirname,'results/tmp/calib.wav'));
  await p.waitForFunction(()=>source==='FILE');
  await click('#avLibrary');
  await p.locator('#avScenes input[type=checkbox]').uncheck();
  await click('.avScene');
  await p.waitForSelector('#avNotice');
  console.log(await p.locator('#avNotice').innerText());
  assert.deepEqual(await p.evaluate(()=>[source,$('format').value,axiomLumen.params.bloom,axiomDream.params.melt,axiomMod.params.amount,hold,worldFrozen]),
   ['FILE','wide',1.72,.21,.49,true,false]);
  assert.equal(await p.evaluate(()=>axiomMod.scoreName()),'tide');
  await click('#avDismiss');
  await click('#avSaveScene');
  await p.waitForFunction(()=>document.querySelector('.avCount').textContent==='2');
  await click('#avLibrary');
  const del='.avSceneGrid article:first-child button:last-child';
  await click(del);await click(del);
  await p.waitForFunction(()=>document.querySelector('.avCount').textContent==='1');
  await click('#avExitScenes');
  await click('#demo');
  await click('[data-v=portrait]');
  if(!process.env.AV_GPU){
   for(const [width,height] of [[320,568],[375,667],[430,932],[768,1024],[844,390]]){
    await p.setViewportSize({width,height});await check();
   }
   await p.setViewportSize({width:1440,height:900});
   await p.waitForSelector('.avDirector #avSaveScene');
   await p.waitForSelector('#avTop #avRec');
  }
  assert.deepEqual(errors,[]);
  console.log('Saved scenes, reload, live recall, delete, dock passed');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

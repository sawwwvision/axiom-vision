// Serve the app on localhost:8799 or set AV_URL. No audio fixture needed.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
(async () => {
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']});
 try {
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const open=async()=>{
   await p.locator('#avLibrary').click();
   await p.locator('.avScene').first().waitFor();
  };
  const search=p.locator('#avSceneSearch'),rows=p.locator('.avSceneGrid article:visible');
  const first=rows.first(),title=first.locator('strong'),edit=p.locator('.avSceneEdit input');
  const rename=async name=>{
   await first.getByRole('button',{name:/の名前を変更/}).click();
   await edit.fill(name);await edit.press('Enter');
   await edit.waitFor({state:'detached'});
  };
  // Newly saved records have the same v1 shape as old saves (no alias field).
  for(const [i,form] of [2,6].entries()){
   await p.evaluate(f=>{
    if(auto)$('auto').click();
    for(const [id,x] of [['a',f],['b',f],['mix',0]]){
     $(id).value=x;$(id).dispatchEvent(new Event('input'));
    }
   },form);
   await p.locator('#avSaveScene').click();
   await p.waitForFunction(n=>document.querySelector('#avLibrary .avCount').textContent===String(n),i+1);
  }
  await open();assert.equal(await title.innerText(),'OCEAN');
  await rename('  夕凪 A  ');assert.equal(await title.innerText(),'夕凪 A');
  await first.getByRole('button',{name:/の名前を変更/}).click();
  await edit.fill('取消');await edit.press('Escape');
  assert.equal(await title.innerText(),'夕凪 A');
  await search.fill('準周期');
  const payload='<svg onload="window.injected=1">';
  await rename(payload);
  await p.reload();await open();
  for(const query of ['夕凪','Ｏｃｅａｎ','波動 Ａ']){
   await search.fill(query);assert.equal(await rows.count(),1);
   assert.equal(await title.innerText(),'夕凪 A');
  }
  await search.fill('なし');assert.equal(await rows.count(),0);
  assert.equal(await p.locator('#avScenes .avEmpty').isVisible(),true);
  await search.fill('quasi');assert.equal(await rows.count(),1);
  assert.equal(await title.textContent(),payload);
  assert.equal(await p.locator('.avSceneGrid svg').count(),0);
  assert.equal(await p.evaluate(()=>window.injected),undefined);
  await rename(' ');assert.equal(await title.innerText(),'QUASICRYSTAL');
  await search.fill('夕凪');
  await p.locator('#avScenes input[type=checkbox]').uncheck();
  assert.match(await p.locator('.avTiming').textContent(),/すぐ/);
  await first.locator('.avScene').click();
  await p.locator('#avScenes').waitFor({state:'hidden'});
  assert.deepEqual(await p.evaluate(()=>[a,b,hold]),[6,6,true]);
  await open();assert.equal(await search.inputValue(),'');
  assert.equal(await rows.count(),2);
  // A fixed beat clock makes the wait, cancel and downbeat deterministic.
  await p.evaluate(()=>{
    window.testBar=.8;
    const original=axiomPulse.stats;
    axiomPulse.stats=()=>({...original(),bpm:120,conf:.95,barPhase:window.testBar});
    $('format').value='wide';$('format').dispatchEvent(new Event('change'));
    document.querySelector('#avScenes input[type=checkbox]').click();
  });
  assert.match(await p.locator('.avTiming').textContent(),/次の小節/);
  await rows.nth(1).locator('.avScene').click();
  await p.waitForFunction(()=>$('avNotice').textContent.includes('次の小節'));
  await p.evaluate(()=>$('avAction').click());
  assert.deepEqual(await p.evaluate(()=>[a,b,hold]),[6,6,true]);
  await open();
  await rows.nth(1).locator('.avScene').click();
  await p.waitForFunction(()=>$('avNotice').textContent.includes('次の小節'));
  await p.evaluate(()=>{window.testBar=.02});
  await p.waitForFunction(()=>hold&&a===2&&b===2);
  assert.deepEqual(await p.evaluate(()=>[source,$('format').value]),['DEMO','wide']);
  assert.deepEqual(errors,[]);
  console.log('Rename, cancel, search by name and form, persisted plain text, reset and recall passed');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

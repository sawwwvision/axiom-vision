// Serve the repository on localhost:8799 or set AV_URL.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  await p.waitForSelector('#avDeform summary');
  const fields=p.locator('#avDeform input');
  const values=()=>fields.evaluateAll(nodes=>nodes.map(n=>+n.value));
  const set=vals=>fields.evaluateAll((nodes,v)=>nodes.forEach((n,i)=>{
   n.value=v[i];n.dispatchEvent(new Event('input',{bubbles:true}));
  }),vals);
  const first=[153,89,0,200,127,184],second=[17,32,45,63,14,0],defaults=[100,100,100,100,100,100];
  assert.deepEqual(await values(),defaults);
  assert.equal(await fields.first().isVisible(),false);
  await p.locator('#avDeform summary').click();
  assert(await fields.first().isVisible());
  assert(await fields.evaluateAll(nodes=>document.documentElement.scrollWidth<=innerWidth&&nodes.every(n=>{
   const rect=n.getBoundingClientRect();return rect.width>=88&&rect.height>=44;
  })));
  await set(first);
  await p.locator('#avSaveScene').click();
  await p.waitForFunction(()=>document.querySelector('.avCount').textContent==='1');
  await p.reload();
  await p.waitForSelector('#avDeform summary');
  assert.deepEqual(await values(),first);
  await set(second);
  await p.locator('#avLibrary').click();
  await p.locator('#avScenes input[type=checkbox]').uncheck();
  await p.locator('.avScene').click();
  await p.waitForFunction(()=>axiomLumen.params.deform===1.53);
  assert.deepEqual(await values(),first);
  const result=await p.evaluate(()=>{
   const stored=localStorage.getItem('av.lumen');
   const world=JSON.parse(JSON.stringify(axiomWorld.snapshot()));
   const priorValues=[];
   for(const missing of [['undulation'],['depthMotion','undulation']]){
    const prior=structuredClone(world);
    for(const k of missing)delete prior.performance.params.look[k];
    axiomWorld.restore(prior);
    priorValues.push(Array.from(document.querySelectorAll('#avDeform input'),n=>+n.value));
   }
   const legacy=structuredClone(world);
   for(const k of ['deform','elasticity','flow','memory','depthMotion','undulation'])delete legacy.performance.params.look[k];
   axiomWorld.restore(legacy);
   let accepted=0;
   for(const [key,value] of [['deform',-1],['elasticity',null],['flow','1'],['memory',2.5],['depthMotion',-1],['depthMotion',null],['undulation',2.01],['undulation','1']]){
    const bad=structuredClone(world);
    bad.performance.params.look[key]=value;
    try{axiomWorld.restore(bad);accepted++}catch{}
   }
   const controls=Array.from(document.querySelectorAll('#avDeform input'),n=>+n.value);
   axiomWorld.restore(world);
   return {accepted,controls,priorValues,same:localStorage.getItem('av.lumen')===stored};
  });
  assert.deepEqual(result,{accepted:0,controls:defaults,priorValues:[[...first.slice(0,5),100],[...first.slice(0,4),100,100]],same:true});
  assert.deepEqual(await values(),first);
  await p.reload();
  await p.waitForSelector('#avDeform summary');
  assert.deepEqual(await values(),second);
  assert.deepEqual(errors,[]);
  console.log('Deformation controls, narrow screen, SCENES, WORLD v1, invalid input and preference preservation passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

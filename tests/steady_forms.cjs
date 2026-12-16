// Run from a local HTTP server. Tests the real camera and geometry inputs, not just UI values.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const result=await p.evaluate(()=>{
   const initial=$('camera').value;
   $('format').value='portrait';setFormat();
   $('linkbar').hidden=false;
   const rect=()=>{const {x,y,width,height}=$('stage').getBoundingClientRect();return [x,y,width,height]};
   const frames=['','SAE','ヒグラシの声 · Σ64 · CC BY 4.0 ／ '.repeat(6)].map(t=>{
    $('linkcredit').textContent=t;return rect();
   });
   const credits=$('linkcredit');
   const accessible=credits.scrollHeight>credits.clientHeight&&getComputedStyle(credits).overflowY==='auto';
   axiomOffline.init({engines:[13,13],palette:0,seed:172,scope:0,duration:4},180,320,30);
   const P=axiomPulse;
   const normal=cameraAt(0);
   Object.assign(axiomLumen.shot,{i:3,z:.65,x:.1,y:-.15,r:.2});
   const modes=[];
   for(let mode=0;mode<=3;mode++){
    $('camera').value=mode;
    lo=0;Object.assign(axiomMod.out,{zoom:0,twist:0});
    const base=cameraAt(6);
    lo=1;Object.assign(axiomMod.out,{zoom:.15,twist:.35});P.hit();P.step(1/30);
    modes.push([base,cameraAt(6)]);
   }
   $('camera').value=0;
   P.reset();axiomMod.params.on=false;axiomMod.reset();
   const impulse=[];
   for(let i=0;i<80;i++){
    const amp=i>=2&&i<10?.6:0;
    for(let j=0;j<N;j++)r[j]=w[j]=amp*Math.sin(j*2*PI*4/N);
    energy=amp/Math.sqrt(2);lo=amp;mi=hi=0;onset=i===2?1:0;
    P.step(1/30);
    const {pressure,oval,diagonal}=contourDrive(P.form());
    impulse.push([cameraAt(i/30),pressure,oval,diagonal]);
   }
   axiomLumen.params.deform=0;P.hit();P.step(.03);
   return {initial,frames,accessible,normal,modes,impulse,off:contourDrive(P.form())};
  });
  const fixed={x:0,y:0,twist:0,zoom:1,orbit:0};
  assert.equal(result.initial,'0');assert.deepEqual(result.normal,fixed);
  assert(result.accessible);assert(result.frames[0][2]>0);
  for(const r of result.frames)assert.deepEqual(r,result.frames[0]);
  for(const [base,hit] of result.modes)assert.deepEqual(base,hit);
  for(const [mode,[base]] of result.modes.entries())if(mode)assert.notDeepEqual(base,fixed);
  for(const [pose] of result.impulse)assert.deepEqual(pose,fixed);
  const first=result.impulse[2];
  assert(first[1]>.08&&first[2]>.08);
  assert(result.impulse.at(-1)[1]<.01);
  assert.deepEqual(result.off,{pressure:0,oval:0,diagonal:0});
  assert.deepEqual(errors,[]);
  console.log('Stable viewport and camera, optional movement, onset, relaxation and bypass passed',result.frames,first);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

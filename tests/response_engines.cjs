// CHROME=/usr/bin/chromium [AV_GPU=1] node tests/response_engines.cjs
// Use AV_OUT to retain the paired frames for visual inspection.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const gpu=process.env.AV_GPU==='1',out=process.env.AV_OUT;
 if(out)fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:gpu?
  ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:480,height:270}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn);
  });
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const info=await p.evaluate(()=>({gpu,shader:gpuReport21.shader,names}));
  assert.equal(info.gpu,gpu,info.shader);assert(info.names.length>=27);
  const rows=[];
  for(const [id,name] of info.names.entries()){
   const {png,diff,mean,glError}=await p.evaluate(id=>{
    axiomMod.params.on=false;
    axiomLumen.params.react=1;
    // Fixed bands and level for both frames. Only the waveform spectrum changes.
    const frame=hz=>{
     axiomOffline.init({engines:[id,id],duration:1,palette:0,scope:0,camera:0,seed:172},256,144,24);
     const wave=Float32Array.from({length:2048},(_,i)=>.25*Math.sin(2*Math.PI*hz*i/48000));
     const data=axiomOffline.step(0,{wave,right:wave,low:.15,mid:.15,high:.15,onset:0,energy:.177});
     return {data,px:offlineCanvas.getContext('2d').getImageData(0,0,256,144).data};
    };
    const lo=frame(93.75),hi=frame(6000);
    let diff=0,mean=0;
    for(let k=0;k<lo.px.length;k++)if(k%4!==3){
     diff+=Math.abs(lo.px[k]-hi.px[k]);mean+=lo.px[k]+hi.px[k];
    }
    return {png:[lo.data,hi.data],diff:diff/(256*144*3),mean:mean/(256*144*6),glError:gpu?g.getError():0};
   },id);
   if(out)png.forEach((data,i)=>fs.writeFileSync(path.join(out,id+'-'+i+'.png'),Buffer.from(data,'base64')));
   rows.push({id,name,diff,mean,glError});
   console.log(id,name,diff.toFixed(3),mean.toFixed(3),glError);
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(rows.filter(r=>r.glError||r.mean<=0||r.mean>=255||r.diff===0),[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

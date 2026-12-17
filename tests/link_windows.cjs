// Exercise VISION's connection controls without a remote sender or user data.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-webgl']});
 try{
  const p=await b.newPage();
  await p.goto(process.env.AV_URL||'http://127.0.0.1:8799/');
  const result=await p.evaluate(()=>{
   const opened=[],closed=[],focused=[];
   window.open=(url,name)=>{
    opened.push(name);
    return {closed:false,focus(){focused.push(name)},close(){closed.push(name);this.closed=true}};
   };
   const peers=[];
   window.AxiomLinkReceiver={connectToSource(){throw Error('unexpected asynchronous connect')}};
   linkStart=()=>peers.push(linkPeer);
   $('link').click();
   axiomLinkInput.card.reopen();
   $('linkssa').click();
   $('link').click();
   const reused=peers[0]===peers[1]&&peers[0]===peers[3]&&peers[2]!==peers[3];
   peers[0].closed=true;
   axiomLinkInput.card.reopen();
   return {opened,closed,focused,reused,replaced:peers[4]!==peers[0]};
  });
  assert.deepEqual(result,{opened:['saww-ae','saww-ssa','saww-ae'],closed:[],focused:['saww-ae','saww-ae'],reused:true,replaced:true});
  console.log('Reused open windows and replaced only a closed sender');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

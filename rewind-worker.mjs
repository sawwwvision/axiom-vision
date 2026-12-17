// Export the frozen interval on its original audio clock, independent of live rendering.
// Local MIT modules: mp4-muxer 5.2.2 and webm-muxer 5.1.4 (licenses in vendor/).
self.onmessage=async ({data})=>{
 try{postMessage(await render(data))}
 catch(e){postMessage({error:String(e)})}
};

async function render({frames,blocks,start,end,rate,width,height,mp4}){
 const video={codec:mp4?'avc1.42001f':'vp8',width,height,bitrate:5400000,framerate:24,latencyMode:'quality'};
 if(mp4)video.avc={format:'avc'};
 const audio={codec:mp4?'mp4a.40.2':'opus',sampleRate:rate,numberOfChannels:2,bitrate:160000};
 if(!(await VideoEncoder.isConfigSupported(video)).supported||
    !(await AudioEncoder.isConfigSupported(audio)).supported)throw Error('Unsupported codec');
 const {Muxer,ArrayBufferTarget}=await (mp4?import('./vendor/mp4-muxer.mjs'):import('./vendor/webm-muxer.mjs'));
 const target=new ArrayBufferTarget();
 const mux=new Muxer({target,firstTimestampBehavior:'offset',
  ...(mp4?{fastStart:'in-memory'}:{}),
  video:{codec:mp4?'avc':'V_VP8',width,height},
  audio:{codec:mp4?'aac':'A_OPUS',numberOfChannels:2,sampleRate:mp4?rate:48000}});
 let failure,vCount=0,aCount=0;
 const error=e=>{failure=e};
 const v=new VideoEncoder({error,output:(chunk,meta)=>{
  try{mux.addVideoChunk(chunk,meta);vCount++}catch(e){error(e)}
 }});
 const a=new AudioEncoder({error,output:(chunk,meta)=>{
  try{mux.addAudioChunk(chunk,meta);aCount++}catch(e){error(e)}
 }});
 const us=at=>Math.round((at-start)*1e6/rate);
 try{
  a.configure(audio);v.configure(video);
  for(const [at,l,r] of blocks){
   const from=Math.max(start-at,0),to=Math.min(end-at,l.length),n=to-from;
   if(n<=0)continue;
   const data=new Float32Array(n*2);
   data.set(l.subarray(from,to));data.set(r.subarray(from,to),n);
   const pcm=new AudioData({format:'f32-planar',data,numberOfChannels:2,sampleRate:rate,numberOfFrames:n,timestamp:us(at+from)});
   try{a.encode(pcm)}finally{pcm.close()}
  }
  await a.flush();
  // Keep the frame covering the cut and hold the final image through the audio tail.
  frames=frames.filter(f=>f.at<end);
  while(frames.length>1&&frames[1].at<=start)frames.shift();
  if(!frames.length)throw Error('Missing frames');
  frames[0].at=start;
  if(end-frames.at(-1).at>rate/12)frames.push({at:end-Math.round(rate/24),blob:frames.at(-1).blob});
  let keyAt=-Infinity;
  for(const [i,{at,blob}] of frames.entries()){
   if(failure)throw failure;
   const bitmap=await createImageBitmap(blob);
   try{
    const frame=new VideoFrame(bitmap,{timestamp:us(at),duration:us(frames[i+1]?.at??end)-us(at)});
    const keyFrame=at-keyAt>=2*rate;
    if(keyFrame)keyAt=at;
    try{v.encode(frame,{keyFrame})}finally{frame.close()}
   }finally{bitmap.close()}
   if(v.encodeQueueSize>=6)await v.flush();
  }
  await v.flush();
  if(failure||!aCount||vCount!==frames.length)throw failure||Error('Incomplete export');
  mux.finalize();
  return new Blob([target.buffer],{type:mp4?'video/mp4':'video/webm'});
 }finally{
  if(v.state!=='closed')v.close();
  if(a.state!=='closed')a.close();
 }
}

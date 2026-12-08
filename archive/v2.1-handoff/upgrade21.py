from pathlib import Path
p=Path('/mnt/data/matter_v20/MATTER_v2.0.html'); s=p.read_text()
s=s.replace("const gpu=!!(g&&g.getExtension('EXT_color_buffer_float'));",'''const gpuReport21={webgl2:!!g,floatColor:false,framebuffer:null,shader:null,reason:null};
function probe21(){if(!g){gpuReport21.reason='WebGL2 unavailable';return false;}let tex,fb;try{gpuReport21.floatColor=!!g.getExtension('EXT_color_buffer_float');if(!gpuReport21.floatColor)throw Error('EXT_color_buffer_float unavailable');tex=g.createTexture();fb=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,2,2,0,g.RGBA,g.FLOAT,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);gpuReport21.framebuffer=g.checkFramebufferStatus(g.FRAMEBUFFER);if(gpuReport21.framebuffer!==g.FRAMEBUFFER_COMPLETE)throw Error('Float framebuffer incomplete');return true;}catch(e){gpuReport21.reason=String(e);return false;}finally{g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);if(fb)g.deleteFramebuffer(fb);if(tex)g.deleteTexture(tex);}}
let gpu=probe21();''')
# shader failure fallback needs CPU setup reused
s=s.replace("let cpu,cc,small,sc,im;if(!gpu){", "let cpu,cc,small,sc,im;function setupCPU21(){",1).replace('im=sc.createImageData(240,135);}', 'im=sc.createImageData(240,135);}if(!gpu)setupCPU21();',1)
s=s.replace('const S=gpu?prog(sim):null,P=gpu?prog(fs):null;', "let S=null,P=null;if(gpu){try{S=prog(sim);P=prog(fs);gpuReport21.shader='linked';}catch(e){gpuReport21.shader=String(e);gpuReport21.reason='Shader initialization failed';gpu=false;setupCPU21();}}")
# add diagnostic UI and controlled camera variation, opt-in to preserve replay
anchor='function cameraAt(T){'
s=s.replace(anchor,'''let artistic21=false;const art21=document.createElement('button');art21.textContent='ARTISTIC LANGUAGE OFF';dir20.after(art21);art21.onclick=()=>{artistic21=!artistic21;art21.textContent='ARTISTIC LANGUAGE '+(artistic21?'ON':'OFF');};
const diag21=document.createElement('button');diag21.textContent='GPU REPORT';art21.after(diag21);diag21.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...gpuReport21,active:gpu},null,2)],{type:'application/json'}));a.download='matter-gpu-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
function artisticPose21(T){let p=phraseAt(T).index;let u=.5-.5*Math.cos(2*Math.PI*(T%24)/24);return {zoom:Math.exp([.08,-.12,.24,-.18,.30,0][p]*u),twist:[0,.12,-.18,.22,0,.04][p]*u};}
window.matter21={diagnostics:()=>({...gpuReport21,active:gpu}),pose:artisticPose21};
function cameraAt(T){let pose=artistic21&&!take&&!replay&&!offline?artisticPose21(T):{zoom:1,twist:0};''')
s=s.replace('turn=.26*Math.sin(T*.029);','turn=.26*Math.sin(T*.029)+pose.twist;base*=pose.zoom;')
Path('/mnt/data/matter_v21/MATTER_v2.1.html').write_text(s)

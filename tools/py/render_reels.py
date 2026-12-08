#!/usr/bin/env python3
"""Fixed-timestamp reel rendering with FFmpeg H.264/AAC muxing."""
import argparse, base64, json, math, shutil, subprocess, sys, hashlib
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]  # リポジトリの最上位
SR=48000; N=2048
PRESETS=[('MATERIAL',[12,22,13,14,4,12],2),('GEOMETRY',[1,20,17,21,18,1],0),('LIFE',[3,22,19,16,4,3],4)]
def run(*args):return subprocess.check_output(args)
def decode(path,start=0,duration=None):
    cmd=['ffmpeg','-v','error','-ss',str(start),'-i',str(path)]
    if duration is not None:cmd+=['-t',str(duration)]
    return np.frombuffer(run(*cmd,'-vn','-ac','2','-ar',str(SR),'-f','f32le','pipe:1'),dtype='<f4').reshape(-1,2)
def auto_plan(path,duration,fps,size,portrait):
    x=decode(path);hop=SR//4;rms=np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0,len(x),hop)])
    if not len(rms):raise ValueError('No audio samples')
    length=min(duration,len(x)/SR);w=max(1,round(length*4));scale=max(.00001,float(rms.max()));flux=np.maximum(0,np.diff(rms,prepend=0));cs=[]
    for i in range(0,max(0,int((len(x)/SR-length)*4))+1,4):
        a=rms[i:i+w];f=flux[i:i+w];score=(a.mean()*.5+f.mean()*1.3+a.std()*.45+f[:8].sum()/8*.8)/scale-(a<scale*.08).mean()*.4;cs.append((float(score),i/4))
    cs.sort(reverse=True);picked=[]
    for c in cs:
        if all(abs(c[1]-z[1])>=length*.55 for z in picked):picked.append(c)
        if len(picked)==3:break
    for c in cs:
        if len(picked)==3:break
        if c not in picked:picked.append(c)
    while len(picked)<3:picked.append(picked[0])
    return dict(version='1.3',audio=path.name,format='portrait' if portrait else 'wide',height=size,fps=fps,clips=[dict(name=name,engines=eng,palette=pal,start=picked[i][1],duration=length,score=picked[i][0],seed=(int.from_bytes(hashlib.sha256(x[::max(1,len(x)//4096)].tobytes()+bytes([i])).digest()[:4],'little') or 1),detail=.6,intensity=.85,scope=.12,gain=1,coupling=.65) for i,(name,eng,pal) in enumerate(PRESETS)])
def features(audio,frame,fps,prev):
    center=round(frame*SR/fps);left=center-N//2;right=left+N;win=np.zeros((N,2),dtype=np.float32);a=max(0,left);b=min(len(audio),right)
    if b>a:win[a-left:b-left]=audio[a:b]
    mag=np.abs(np.fft.rfft(win.mean(axis=1)*np.hanning(N)))/(N*.25);db=np.clip((20*np.log10(np.maximum(mag,1e-7))+85)/70,0,1);hz=np.fft.rfftfreq(N,1/SR)
    def band(a,b):return float(db[(hz>=a)&(hz<b)].mean())
    chroma=np.zeros(12);peaks=np.where((mag[1:-1]>mag[:-2]) & (mag[1:-1]>=mag[2:]))[0]+1
    for j in peaks:
        if 40<=hz[j]<=3000 and mag[j]>1e-4:chroma[int(round(69+12*np.log2(hz[j]/440)))%12]+=mag[j]**2
    return dict(chroma=chroma.tolist(),low=band(25,160),mid=band(160,2000),high=band(2000,9000),onset=min(1,float(np.maximum(db-prev,0).mean())*12),energy=float(np.sqrt(np.mean(win**2))),wave=win[:,0].tolist(),right=win[:,1].tolist()),db

def render(page,path,clip,fps,w,h,out):
    start=float(clip['start']);requested=float(clip['duration']);audio=decode(path,start,requested);count=min(math.floor(requested*fps+1e-8),math.floor(len(audio)*fps/SR));
    if count<1:raise ValueError('Clip shorter than one frame')
    duration=count/fps;clip=dict(clip,duration=duration);state=page.evaluate('([p,w,h,fps])=>axiomOffline.init(p,w,h,fps)',[clip,w,h,fps]);print('Rendering',out.name,state,'frames=',count,flush=True)
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-vcodec','png','-i','pipe:0','-ss',str(start),'-i',str(path),'-map','0:v:0','-map','1:a:0','-t',f'{duration:.9f}','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-ar',str(SR),'-movflags','+faststart',str(out)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE);prev=np.zeros(N//2+1)
    try:
        for i in range(count):
            f,prev=features(audio,i,fps,prev);png=page.evaluate('([i,f])=>axiomOffline.step(i,f)',[i,f]);proc.stdin.write(base64.b64decode(png))
        proc.stdin.close();code=proc.wait()
        if code:raise RuntimeError(f'FFmpeg exited {code}')
    except BaseException:
        proc.kill();proc.wait();raise
    finally:page.evaluate('axiomOffline.stop()')
    info=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',str(out)))['streams'];return {'file':str(out),'frames':count,'duration':duration,'gpu':state['gpu'],'seed':clip['seed'],'source_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'engine_version':'1.3','streams':[{k:s.get(k) for k in ('codec_name','codec_type','width','height','avg_frame_rate','duration','nb_frames')} for s in info]}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('audio',type=Path);p.add_argument('--plan',type=Path);p.add_argument('--out',type=Path,default=Path('axiom-output'));p.add_argument('--duration',type=float,default=30);p.add_argument('--fps',type=int,choices=[24,30,60],default=30);p.add_argument('--size',type=int,default=1080);p.add_argument('--wide',action='store_true');p.add_argument('--clip',type=int,choices=[1,2,3]);p.add_argument('--cpu',action='store_true');p.add_argument('--chromium');p.add_argument('--software-gpu',action='store_true');args=p.parse_args()
    if not shutil.which('ffmpeg') or not shutil.which('ffprobe'):p.error('Install FFmpeg first')
    path=args.audio.resolve()
    if not path.is_file() or args.duration<=0:p.error('Invalid audio or duration')
    plan=json.loads(args.plan.read_text()) if args.plan else auto_plan(path,args.duration,args.fps,args.size,not args.wide);fps=int(plan['fps']);size=int(plan['height'])
    if fps not in (24,30,60) or size<64 or size>2160 or size%2:p.error('Invalid fps/size')
    long=round(size*16/9/2)*2;w,h=(size,long) if plan['format']=='portrait' else (long,size);args.out.mkdir(parents=True,exist_ok=True);(args.out/'render-plan.json').write_text(json.dumps(plan,indent=2,ensure_ascii=False));results=[]
    with sync_playwright() as pw:
        flags=['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']
        if args.cpu:flags+=['--disable-webgl']
        elif args.software_gpu:flags+=['--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(headless=True,executable_path=args.chromium,args=flags);page=browser.new_page();page.on('pageerror',lambda e:print('BROWSER ERROR',e,file=sys.stderr));page.set_content((ROOT/'index.html').read_text());page.wait_for_function('window.axiomOffline !== undefined')
        if not args.cpu and not page.evaluate('axiom.getState().gpu'):print('WARNING: GPU unavailable, CPU approximation used.',file=sys.stderr)
        for i,clip in enumerate(plan['clips'],1):
            if args.clip and i!=args.clip:continue
            if len(clip.get('engines',[]))<2 or any(not isinstance(e,int) or not 0<=e<=22 for e in clip['engines']):raise ValueError('Invalid engine list')
            results.append(render(page,path,clip,fps,w,h,args.out/f'AXIOM_{i:02d}.mp4'))
        browser.close()
    (args.out/'render-report.json').write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
if __name__=='__main__':main()

"""m43: 別のタブやアプリに切り替えても録画と映像を止めない（2026-12-11、オーナー「自由に行ったり来たり、ブラウザ変わって行ったり来たりしても映像とかが乱れないように」）。

これまで：AXIOM VISION のタブが隠れると録画をその場で止めていた（隠れたタブでは描画の合図 requestAnimationFrame が止まり、
タイマーも 1 秒に 1 回まで間引かれるため）。
m43：隠れている間だけ、Worker のタイマー（間引かれない）から最大 1/30 秒ごとに描画と音の受け渡しを呼ぶ（1 回終わってから次を頼むので、重いときに溜まらない）。
戻ったら Worker を止め、いつもの描画に戻る（隠れている間に予約された描画は 1 つだけなので二重にならない）。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if '/*m43*/' in s:
    raise SystemExit('m43: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm43 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


# 1. 描画：Worker から呼ばれたとき（bg）は次の描画を予約しない
rep("function frame(now){requestAnimationFrame(frame);", "function frame(now,bg){if(!bg)requestAnimationFrame(frame);", 'frame')
# 2. リールの音の受け渡しを名前付きにして、隠れている間も Worker から呼べるようにする
rep("linkPump=setInterval(()=>{const g=linkIn&&linkIn.pcm(65535);", "linkPump=setInterval(window.axvPumpOnce=()=>{const g=linkIn&&linkIn.pcm(65535);", 'pump')
# 3. 隠れたら録画を止める代わりに、Worker の合図で続ける
rep("document.addEventListener('visibilitychange',()=>{if(document.hidden&&rec){stopRecord(true);}});",
    "/*m43*/const axvBg=(()=>{let w=null,u=null,n=0;"
    "const tick=()=>{if(!w)return;n++;if(linkPump&&window.axvPumpOnce)try{window.axvPumpOnce()}catch(e){}try{frame(performance.now(),1)}catch(e){console.warn(e)}if(w)w.postMessage(0)};"
    "const start=()=>{if(w)return;try{u=URL.createObjectURL(new Blob(['onmessage=()=>setTimeout(()=>postMessage(0),33);postMessage(0)'],{type:'text/javascript'}));w=new Worker(u);w.onmessage=tick}catch(e){w=null}};"
    "const stop=()=>{if(!w)return;w.terminate();w=null;URL.revokeObjectURL(u);last=0};"
    "const sync=()=>{if(document.hidden&&(rec||linkPump))start();else stop()};"
    "document.addEventListener('visibilitychange',sync);"
    "return{sync,stats:()=>({running:!!w,ticks:n})}})();window.axvBackground=axvBg;", 'visibility')
P.write_text(s, encoding='utf-8')
print('m43 ok')

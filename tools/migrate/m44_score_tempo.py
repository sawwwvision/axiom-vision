"""m44: sound archeology（SSA）の楽譜のテンポで拍をとる（2026-12-11、オーナー「サウンドアーケオロジーの方は音がうまく映像になってない」）。

計測（2026-12-11、ヘッドレス、サティ「ジムノペディ第1番」）：SSA から届く音の大きさ・帯域は SAE と同じくらいだが、
ピアノで打撃が少なく、PULSE の拍の推定が 120〜150 BPM と外れていた（SSA が送っている楽譜のテンポは 60）。
拍がずれると小節単位の切り替え（m13）や拍に合わせた動きが音と合わない。
m44：送り側が楽譜のテンポ（transport.set の bpmSource 'score'、または SSA の metadata.tempo）を送っているときは、
拍の長さをそれに固定する（拍の位置は今まで通り音から合わせる）。SAE など楽譜のテンポが無い時は何も変わらない。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if '/*m44*/' in s:
    raise SystemExit('m44: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm44 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


FN = ("/*m44*/window.axvScoreBpm=()=>{try{if(typeof linkIn==='undefined'||!linkIn||linkIn.autonomous||typeof linkLive==='undefined'||!linkLive)return 0;"
      "const t=linkIn.sourceState&&linkIn.sourceState.transport,m=linkIn.metadata||{};"
      "let b=t&&t.bpmSource==='score'?+t.bpm:0;if(!b&&m.app==='saww-sound-archeology')b=+m.tempo;"
      "if(!(b>=30&&b<=260))return 0;while(b<60)b*=2;while(b>180)b/=2;return b}catch(e){return 0}};\n")
# PULSE の拍の推定（m10 tempo()）の直後で、楽譜のテンポがあれば拍の長さをそれにする
rep("const lead=(.035+Math.max(0,-P.offsetMs)/1000)/period;",
    "{const sb=window.axvScoreBpm&&window.axvScoreBpm();if(sb){period=60/sb;conf=Math.max(conf,.8)}}const lead=(.035+Math.max(0,-P.offsetMs)/1000)/period;", 'tempo')
rep("/* ===== /接続ガイド (m40) ===== */\n", "/* ===== /接続ガイド (m40) ===== */\n" + FN, 'fn')
P.write_text(s, encoding='utf-8')
print('m44 ok')

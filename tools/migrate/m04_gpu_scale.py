#!/usr/bin/env python3
"""m04: AUTO QUALITY を GPU 描画にも効かせる（描画解像度の自動調整）。

v1.8 の AUTO QUALITY は CPU 描画だけが対象で、GPU 描画は常に出力解像度（既定 720×1280、1080 なら 1080×1920）で
毎フレーム全画素のシェーダーを走らせていた。性能の低い GPU（ノート PC の内蔵 GPU・スマホ・ソフトウェア描画）で
フレームが重くなると、映像が遅れるだけでなく、同じメインスレッドで受け取る AXIOM LINK のメッセージ処理も遅れる
（SAE → 映像の遅延が増える）。

- プレビュー中だけ、2 秒ごとのフレーム時間の EMA が 45 ms を超えたら描画の縮尺を 1 → 0.75 → 0.5 → 0.35 と下げ、
  22 ms を下回ったら上げる（CPU と同じ閾値）。キャンバスは CSS で引き伸ばして表示する。
- 録画・TAKE・リプレイ・オフライン書き出しの間は常に 1（出力解像度は変えない）。開始時に 1 に戻す。
- AUTO QUALITY OFF で現在の縮尺を保持（従来どおり）。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm04 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'gpuScale' in s:
    raise SystemExit('m04: already applied')

rep("let W=portrait?q:wide,H=portrait?wide:q;$('stage').classList.toggle('portrait',portrait);for(let can of [gpu?c:cpu,s]){can.width=W;can.height=H}",
    "let W=portrait?q:wide,H=portrait?wide:q;outW=W;outH=H;$('stage').classList.toggle('portrait',portrait);for(let can of [gpu?c:cpu,s]){can.width=W;can.height=H}",
    'setFormat records output size')
rep("function quality18(raw){if(!perf18.quality||gpu||rec||recPending||take||replay||offline)return;",
    "var outW,outH;/* setFormat() が先に呼ばれるので var（初期化なし） */function gpuScale(k){perf18.gpuScale=k;const w=Math.max(2,Math.round(outW*k/2)*2),h=Math.max(2,Math.round(outH*k/2)*2);if(c.width!==w||c.height!==h){c.width=w;c.height=h}}"
    "function quality18(raw){if(gpu&&outW){if(rec||recPending||take||replay||offline){if(c.width!==outW||c.height!==outH)gpuScale(1);perf18.window=0;return}if(!perf18.quality)return;"
    "perf18.ema=perf18.ema?perf18.ema*.9+raw*.1:raw;perf18.window+=raw;if(perf18.window<2)return;perf18.window=0;const L=[1,.75,.5,.35];perf18.gpuScale=c.width/outW;let i=0;for(let j=1;j<L.length;j++)if(Math.abs(L[j]-perf18.gpuScale)<Math.abs(L[i]-perf18.gpuScale))i=j;"
    "if(perf18.ema>.045)i=Math.min(L.length-1,i+1);else if(perf18.ema<.022)i=Math.max(0,i-1);if(L[i]!==perf18.gpuScale)gpuScale(L[i]);return}"
    "if(!perf18.quality||gpu||rec||recPending||take||replay||offline)return;",
    'gpu branch')
rep("let perf18={wall:0,frames:0,dropped:0,scale:1,ema:0,window:0,quality:true};",
    "let perf18={wall:0,frames:0,dropped:0,scale:1,gpuScale:1,ema:0,window:0,quality:true};", 'perf field')
P.write_text(s, encoding='utf-8')
print('m04 ok')

"""m41: AXIOM LINK の受け取りを強くする（2026-12-11、オーナー「書き出したら重くて音がプツプツ切れた」「行ったり来たりしても乱れないように」）。

1. 音の生データ（PCM）を 1024 → 4096 サンプルの塊で受け取る（1 秒あたりのメッセージが約 43 → 約 11）。受け取りの枠（window）は 8 のまま（広げると送り側のオーディオスレッドでバッファの確保が増えるため）。
   計測（2026-12-11、ヘッドレス）：映像側の処理が詰まると受け取りの返事が遅れ、送り側が PCM の約半分を捨てていた
   （SSA 送信 204 のうち 167 を破棄）。捨てられた所がリールの音のプツプツになる。
2. リールの音の再生：溜めを 0.5 秒（途切れたら最大 1.2 秒まで増やす）、受け取った音を渡す間隔 10ms。
各置換は 1 回だけ一致すること。
"""
from pathlib import Path
P = Path(__file__).resolve().parents[2] / 'index.html'
s = P.read_text(encoding='utf-8')
if '/*m41*/' in s:
    raise SystemExit('m41: already applied')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm41 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


rep("{stream:'pcm',channels:[65535]}];}", "{stream:'pcm',channels:[65535],block:4096}];}/*m41*/", 'pcm block')
# 2. リールの音の再生側：最初の溜め 0.3 → 0.5 秒、途切れた後に増やす上限 0.6 → 1.2 秒、受け取った音を渡す間隔 20 → 10ms
rep("this.pre=Math.round(sampleRate*.3)", "this.pre=Math.round(sampleRate*.5)", 'prebuffer')
rep("this.pre=Math.min(Math.round(sampleRate*.6),this.pre+Math.round(sampleRate*.1))", "this.pre=Math.min(Math.round(sampleRate*1.2),this.pre+Math.round(sampleRate*.2))", 'prebuffer max')
rep("linkRecInfo.sent+=n;},20);", "linkRecInfo.sent+=n;},10);", 'pump')
P.write_text(s, encoding='utf-8')
print('m41 ok')

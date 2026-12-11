#!/usr/bin/env python3
"""m10: PULSE — 音と映像の同期を締め、画面の動きを強くする（2.5.0-dev）。

改修前の計測（tests/av_sync.cjs、120 BPM のキック / スネア / ハット）：
- 打撃の検出（onset ≥ 0.3）はキック 32 回中 1 回、打撃の無い所での反応 16 回
- 低音 lo がキックのピークの 90% に届くまで 150 ms、キックの間で 18% しか下がらない（=ほぼ平ら）
- キック直後 150 ms の画面の変化は、それ以外の 0.55 倍（音と画面の動きが合っていない）
原因：AnalyserNode のスペクトル平滑（0.65）＋ lo/mi/hi の対称な平滑（時定数 200 ms）、onset を表示のシェーダーへ渡していない、
カメラの動きが時間の正弦波だけ。

この移行で入るもの（本体は js/m10_pulse.js）：
- 帯域フィルタ（低 <140 Hz / 中 250–4.5 kHz / 高 >7 kHz）→ 時間領域の解析。前回の解析以降の全サンプルの RMS を使い、
  dB の立ち上がりと適応しきい値でキック・スネア・ハットを検出（不応期つき）。帯域ごとの自動ゲイン（SAE の小さい音量でも振れる）。
- エンベロープ：立ち上がりは即時、減衰は「追従」つまみ（50〜400 ms）。lo/mi/hi も立ち上がりを速く（時定数 33 ms）。
- テンポ：打撃強度の自己相関（60〜200 BPM、120 BPM 付近を優先）＋キックで位相を合わせる PLL。表示の遅れ（約 35 ms）だけ先にビートを打つ。
  SAE / sound archeology からは AXIOM LINK の bpm / beatPhase / onset をそのまま使う。
- 同期補正：ファイル再生では AudioContext の出力遅延（Bluetooth など）だけ映像を遅らせる。手動の補正（−150〜+300 ms）。
- 演出：ズームパンチ（ばね）、揺れ（トラウマ方式）、キックの衝撃波、RGB ずれ、スネアのスライス・グリッチ、露光（1 秒 3 回まで、
  FLASH GUARD 作動中は 0）、残像フィードバック（ズーム・回転つき）。GPU は描画の後の後処理パス、CPU はカメラのみ。
- MOTION SOFTEN（τ 0.28 秒の出力平滑）を既定でオフ。安全は FLASH GUARD（既定オン）が受け持つ。
- 盛り上がり（静かな区間の後の大きなキック）で Director が形を切り替える。
- オフライン書き出し（リール）では既存の lo/mi/hi/onset から同じ演出を決定的に作る。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm10 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'axiomPulse' in s:
    raise SystemExit('m10: already applied')

rep('if(monitor)src.connect(ac.destination);}', 'if(monitor)src.connect(ac.destination);if(window.axiomPulse)axiomPulse.attach(src,monitor);}', 'attach')
rep('if(src)try{src.disconnect()}catch(e){}src=null;an=anR=null;', 'if(src)try{src.disconnect()}catch(e){}if(window.axiomPulse)axiomPulse.detach();src=null;an=anR=null;', 'detach')
rep('let k=1-Math.exp(-dt*5);lo=lerp(lo,clamp(band(25,160)*gain),k);mi=lerp(mi,clamp(band(160,2000)*gain),k);hi=lerp(hi,clamp(band(2000,9000)*gain),k);',
    'const ar=(o,v)=>lerp(o,v,1-Math.exp(-dt*(v>o?30:6)));lo=ar(lo,clamp(band(25,160)*gain));mi=ar(mi,clamp(band(160,2000)*gain));hi=ar(hi,clamp(band(2000,9000)*gain));', 'envelope')
rep('function renderScene(m,arc,steps){sonicField=', 'function renderScene(m,arc,steps){if(window.pulseTick)pulseTick();sonicField=', 'tick')
rep('g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,c.width,c.height);use(P);', 'if(window.pulsePost)window.pulsePost.begin();else g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,c.width,c.height);use(P);', 'post begin')
rep("u(P,k,v);g.drawArrays(g.TRIANGLES,0,3);}else{cpuSim", "u(P,k,v);g.drawArrays(g.TRIANGLES,0,3);if(window.pulsePost)window.pulsePost.end();}else{cpuSim", 'post end')
# MOTION SOFTEN（出力全体を τ=0.28 秒で平滑）は既定でオフに。オンのままだと打撃の動きが 280 ms で均されて見えない。
# 光の点滅の安全は FLASH GUARD（m03、既定オン、1 秒 3 回を超えると自動で平滑）が受け持つ。MOTION SOFTEN は VIEW タブから戻せる。
rep("comfortButton17.textContent='MOTION SOFTEN ON';", "comfortButton17.textContent='MOTION SOFTEN OFF';", 'soften label')
rep('let comfortOn17=true;', 'let comfortOn17=false;', 'soften default')
core = (ROOT / 'tools/migrate/js/m10_pulse.js').read_text(encoding='utf-8')
core += 'window.pulsePost=pulsePost;window.pulseTick=pulseTick;\n'
rep('/* ===== UI 2.4 (m07) ===== */', core + '\n/* ===== UI 2.4 (m07) ===== */', 'insert')
P.write_text(s, encoding='utf-8')
print('m10: PULSE applied')

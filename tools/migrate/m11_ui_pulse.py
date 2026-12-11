#!/usr/bin/env python3
"""m11: 演奏画面の仕上げ（2.5.0-dev）。

- PULSE / 音の反応 カード：KICK / SNARE / HAT のランプ、4 拍の位置、BPM、低・中・高のエンベロープ、
  つまみ（衝撃・残像・追従・同期補正）、ON/OFF、◎ HIT（キー B）。値は localStorage（av.pulse）に保存。
- ステージ右下に拍と BPM（DOM の表示なので録画・投影には入らない）。
- 横長の画面では 16:9（VJ）を既定に。?mode=reel と、ユーザーが選んだ画面（av.format）を優先。
- スマホ幅でヘッダー・音源・出力ボタンがはみ出していたのを折り返しに。ボタンの書体をそろえる。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / 'index.html'
s = P.read_text(encoding='utf-8')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm11 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


if 'UI 2.5 PULSE' in s:
    raise SystemExit('m11: already applied')
J = ROOT / 'tools/migrate/js'
rep('</style><main>', (J / 'm11_ui.css').read_text(encoding='utf-8') + '</style><main>', 'css')
rep('/* ===== /UI 2.4 ===== */', '/* ===== /UI 2.4 ===== */\n' + (J / 'm11_ui.js').read_text(encoding='utf-8'), 'ui')
# 2.5.0-dev（m11 の JS は axiomVision の定義より前に走るので、版はここで置き換える）
rep("version:'2.4.0',gpu:", "version:'2.5.0-dev',gpu:", 'version')
P.write_text(s, encoding='utf-8')
print('m11: UI 2.5 applied')

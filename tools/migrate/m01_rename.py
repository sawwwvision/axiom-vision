#!/usr/bin/env python3
"""m01: MATTER v2.1 → AXIOM VISION 2.1.1（名称の統一だけ。機能・エンジン・数値は変えない）

入力 archive/MATTER_v2.1.html（原本・変更しない）→ 出力 index.html
各置換は 1 回だけ一致すること（一致しなければ止まる）。
"""
import hashlib, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'archive' / 'MATTER_v2.1.html'
OUT = ROOT / 'index.html'
SUMS = ROOT / 'archive' / 'SHA256SUMS.handoff.txt'

s = SRC.read_text(encoding='utf-8')
digest = hashlib.sha256(SRC.read_bytes()).hexdigest()
if digest + '  current/MATTER_v2.1.html' not in SUMS.read_text():
    raise SystemExit('m01: archive/MATTER_v2.1.html does not match the handoff checksum')


def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'm01 {label}: expected 1 match, got {n}')
    s = s.replace(old, new)


VERSION = '2.1.1'
rep('<title>MATTER 1.9</title>', '<title>AXIOM VISION</title>', 'title')
rep('<small>FROM AXIOMS TO INFINITY · 1.5 / TEMPORAL MEMORY</small>',
    f'<small>FROM AXIOMS TO AESTHETICS · 公理から美へ · <span id="avVersion">{VERSION}</span></small>', 'tagline')
rep('recName=`MATTER-${', 'recName=`AXIOM-VISION-${', 'recording filename')
rep("schema:'matter-composition/1'", "schema:'axiom-vision-composition/1'", 'composition schema')
rep("'matter-composition.json'", "'axiom-vision-composition.json'", 'composition filename')
rep("a.download='matter-gpu-report.json'", "a.download='axiom-vision-gpu-report.json'", 'gpu report filename')
# 公開の名前空間。旧 window.matterNN は試験・外部スクリプトのため別名として残す（廃止予定）。
rep('requestAnimationFrame(frame);\n</script></html>',
    "window.axiomVision={version:'" + VERSION + "',gpu:()=>window.matter21.diagnostics(),perf:()=>window.matter18.stats(),"
    "timbre:()=>window.matter16.timbre(),composition:()=>window.matter19.composition?window.matter19.composition():null};"
    'requestAnimationFrame(frame);\n</script></html>', 'namespace')

OUT.write_text(s, encoding='utf-8')
print('m01 ok', 'source sha256', digest[:16], '->', OUT.name, len(s), 'bytes')

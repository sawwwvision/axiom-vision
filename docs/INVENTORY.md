# AXIOM VISION — 機能の棚卸しと正本（2026-12-08）

## 1. 正本
| 項目 | 決定 |
|---|---|
| 正本 | `index.html`（このリポジトリの最上位）。`tools/migrate/build.sh` で原本から再現できる |
| 原本 | `archive/MATTER_v2.1.html`（ChatGPT 期の最終版。SHA-256 `1204ff6d…230d` は `archive/SHA256SUMS.handoff.txt` と一致） |
| 根拠 | 引き継ぎ文書（docs/HANDOFF_START_HERE.md）の指定、`history/` の v1.5→v2.1 が線形に積み上がっていること（各版が前の版の HTML を同梱）、v2.1 が v2.0 の全機能を含むこと（23 エンジン・ボタン構成の差分は追加のみ） |
| 収録範囲 | v1.5〜v2.1。v0.1〜v1.4 の単独アーカイブは引き継ぎに無い（v1.5 の ZIP に `AXIOM_VISION_v1.4.html` だけ同梱） |
| 版 | 2.1.1＝名称の統一だけ、2.2.0-dev＝SAE 入力・FLASH GUARD・GPU 自動解像度 |

原本は変えずに、`tools/migrate/m01〜m04_*.py` の置換スクリプトで正本を作る（ChatGPT 期の upgrade*.py と同じ方式。各置換は 1 回だけ一致しないと止まる）。単一ファイルのまま当面維持し、分割は BOTTLENECKS.md の P1 として扱う。

## 2. 名称の統一（MATTER → AXIOM VISION）
| 場所 | 変更 |
|---|---|
| `<title>` | MATTER 1.9 → AXIOM VISION |
| 見出しのタグライン | FROM AXIOMS TO INFINITY · 1.5 / TEMPORAL MEMORY → FROM AXIOMS TO AESTHETICS · 公理から美へ · 版 |
| 録画のファイル名 | MATTER-日時 → AXIOM-VISION-日時 |
| 構成レポート | schema `matter-composition/1` → `axiom-vision-composition/1`、ファイル名も同様 |
| GPU レポート | `matter-gpu-report.json` → `axiom-vision-gpu-report.json` |
| JS の公開名 | `window.axiomVision` を追加。旧 `window.matter16〜21` は試験・外部スクリプト互換の別名として残す（廃止予定） |
| tools/py/render_reels.py | プリセット名 MATTER → MATERIAL |
| 残したもの | 「SONIC MATTER」（音響物質力の状態表示。製品名ではなく「物質」の意味） |

## 3. 起動確認（このリポジトリで実施）
ヘッドレス Chrome（Linux）。GPU＝SwiftShader による WebGL2（物理 GPU ではない）、CPU＝WebGL 無効。
- WebGL2・EXT_color_buffer_float・RGBA32F フレームバッファ・シェーダーのリンク：すべて成功（ChatGPT 期の環境では WebGL2 が使えず未確認だった）
- 23 エンジンを単独で描画：GPU・CPU とも JS エラー 0（`tests/engines.cjs`、結果 `tests/results/engines_*.json`、一覧画像 `engines_gpu_v2.1_sheet.png`）
- 物理 GPU・Mac Chrome / Safari・iPhone は未実施

## 4. エンジン（23）
| # | 名前 | 系 |
|---|---|---|
| 0 | VOID / 星間 | 空間 |
| 1 | CYMATICS / 音響節線 | 波動 |
| 2 | QUASICRYSTAL / 準周期 | 準結晶 |
| 3 | MORPHOGENESIS / 反応拡散 | 生物の形態形成 |
| 4 | PIGMENT / 顔料輸送 | 流体 |
| 5 | HYPERBOLIC / 双曲 | 幾何 |
| 6 | OCEAN / 波動 | 波動 |
| 7 | JULIA / 複素写像 | フラクタル |
| 8 | MANDALA / 対称性 | 神聖幾何 |
| 9 | DUNES / 砂紋 | 物理 |
| 10 | CELLULAR / 細胞 | 生命 |
| 11 | INTERFERENCE / 干渉 | 波動・干渉 |
| 12 | LIQUID METAL / 液体金属 | 物質 |
| 13 | OPTICAL GLASS / 透明体 | 光学 |
| 14 | STRUCTURAL COLOR / 構造色 | 光学 |
| 15 | EMERGENCE / 相互作用 | 生命 |
| 16 | WAVE ECOLOGY / 波動生態 | 波動・生命 |
| 17 | HOPF MAP / 四次元投影 | 位相幾何 |
| 18 | PHASE VORTEX / 位相特異点 | 位相 |
| 19 | ECOLOGY / 競合と再生 | 生命 |
| 20 | TESSERACT / 四次元超立方体 | 幾何 |
| 21 | TORUS KNOT / 結び目 | 位相幾何 |
| 22 | LIVING MEMBRANE / 生体膜 | 生命 |
GPU は 256×256 の RGBA32F シミュレーション＋全画面の合成シェーダー、CPU は 240×135（自動で 120×68 まで）の近似。CPU と GPU で見た目の明るさが大きく違うエンジンがある（例：LIQUID METAL 平均輝度 GPU 0.04 / CPU 0.21）→ BOTTLENECKS.md V2。

## 5. 機能（画面の部品と公開 API から）
| 領域 | 機能 | 状態 |
|---|---|---|
| 入力 | MIC（ステレオ・音声処理オフ）、AUDIO FILE、DEMO（合成）、**SAE（AXIOM LINK、2.2 で追加）** | MIC は実機未検証 |
| 解析 | FFT 2048、低中高帯域、オンセット、RMS、BPM・拍・クロマ・音名（musicIntel）、スペクトル重心・平坦度（v1.6） | |
| 演出 | ENGINE A/B と MORPH、STYLE（Ambient / Evolution / Psychedelic / Experimental）、PACE / NOVELTY / DETAIL / INTENSITY、PALETTE | |
| Visual Director | DIRECTOR ON/NEXT/HOLD、拍同期の切り替え、COMPOSITION DIRECTOR（v2.0）、ARTISTIC LANGUAGE（v2.1、既定オフ） | |
| Visual Memory | 5 秒〜1 時間の時間階層の記録（axiomTemporal）、DIRECTOR MEMORY、VISUAL GRAMMAR（モチーフ・回帰・対比）、ATLAS（書き出し・読み込み） | 1 時間の実描画は未検証 |
| Visual Evolution | EVOLVE / 2 GENERATIONS、ADOPT、GENOME の書き出し・読み込み、AUDITION / 3 WORLDS | 評価値は代理指標 |
| 世界の状態 | DNA（localStorage）、SAVE / LOAD / FREEZE WORLD、TRANSFER、TAKE の記録・再生・書き出し | |
| 映像の出力 | FULLSCREEN、HUD、SAFE AREA、16:9 / 9:16、720 / 1080、30 / 60 fps の録画（MediaRecorder、音声つき）、ANALYZE / 3 CLIPS、EXPORT RENDER PLAN | 録画は未検証 |
| オフライン書き出し | `tools/py/render_reels.py`（Playwright＋FFmpeg で固定時刻のフレームを H.264/AAC に） | 2.2 で読み込み先の不具合を修正、実行は未検証 |
| 外部制御 | MIDI（CC 1–8・ノート 36–39）、OSC（`tools/py/osc_bridge.py`：UDP 9000 → HTTP ポーリング） | 実機未検証 |
| 波形 | SCOPE（Phase portrait / Stereo XY / Waveform） | SAE 入力で PCM が無い時は合成波形 |
| 快適さ | DIM PREVIEW（明るさ 65%）、MOTION SOFTEN（τ 0.28 秒）、**FLASH GUARD（2.2 で追加、既定オン）** | 医学的保証ではない |
| 性能 | AUTO QUALITY（CPU：内部解像度、**2.2 で GPU の描画縮尺も**）、AUDIO CLOCK、GPU REPORT | |

## 6. 引き継ぎで分かった不具合（2.1.1 で修正）
- `osc_bridge.py`・`render_reels.py` が v1.4 の `AXIOM_VISION_v1.4.html` を読み込んでいた（v1.5 以降の HTML では起動しない）→ `index.html` を読むよう修正。

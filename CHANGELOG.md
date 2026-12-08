# 変更履歴

## 2.2.0-dev（2026-12-08）
- **SAE 入力（AXIOM LINK）**：SAE の「◎ 映像」から開くと自動で接続して描く。個別チャンネル（Master / 生き物 / 環境音 / 音楽 / サンプラー）、帰属表示、切断・停止時は自律生成で継続、原因と直し方の表示。sound archeology も同じ入力で受けられる。
- スペクトルの換算を実測で校正（−9 dB、従来の解析経路と ±7% 以内）。PCM が無い時は合成波形（SYNTH WAVE と表示）。
- **FLASH GUARD**（既定オン）：1 秒に 3 回を超える明暗の繰り返しを検出し、出力の平滑を強める。プレビューとライブ録画に適用。
- **GPU の AUTO QUALITY**：重い時は描画の縮尺を 1→0.75→0.5→0.35 に下げる（録画・TAKE・リプレイ・書き出し中は 1）。
- SAE 入力では録画が理由を表示（SAE の音は録画に入れない）。

## 2.1.1（2026-12-08）
- 名称を AXIOM VISION に統一（タイトル・タグライン・書き出しファイル名・schema 名）。機能・エンジン・数値は無変更。
- `window.axiomVision` を追加（旧 `window.matterNN` は別名として残す）。
- `tools/py/osc_bridge.py`・`render_reels.py` が v1.4 の HTML を読んでいた不具合を修正。

## 〜2.1（MATTER、ChatGPT 期）
`archive/` を参照（v1.5〜v2.1 の各 README）。

# ADR 0002 — AXIOM LINK の確定と、AXIOM VISION への組み込み方

- 日付：2026-12-08
- 状態：採用（protocol 1.0 draft 1）

## 背景
ChatGPT 期の `docs/LINK_SPEC_v0.1_proposal.md`（未実装の設計提案）と、2026-12-06 に Claude 側で実装・試験した AXIOM LINK 1.0.0-draft.1（仕様 `docs/axiom-link/AXIOM_LINK_SPEC.md`、受信ライブラリ `vendor/axiom-link-receiver.js`、SAE 作業ブランチのフック）が並存していた。作り直さず、提案を実装に照らして確定する。

## 提案 v0.1 と 1.0 draft の対応
| v0.1 提案 | 1.0 draft（採用） | 判断 |
|---|---|---|
| Source Adapter → Audio Tap → Feature Extractor → Transport → Protocol Core → Visual Input Adapter | 同じ層構成（AudioWorklet の Tap＋Extractor、WindowPort、SenderCore / Receiver、VisualInputAdapter） | 一致 |
| 同一オリジンは BroadcastChannel / MessageChannel、別オリジンは origin 検証付き postMessage、駄目なら WebRTC | **別オリジンの postMessage＋MessageChannel（WindowPort）**。ユーザー操作で開いた窓／iframe。WebRTC は v2 以降 | 一致（初期方式を 1 つに決めた） |
| HELLO/CAPABILITIES、SUBSCRIBE、SNAPSHOT、FEATURE、SPECTRUM、PCM、EVENT、PING/PONG、ERROR、GOODBYE | 同じ（HELLO/WELCOME、SUBSCRIBE/SUBSCRIBED、EVENT＋snapshot＋rev、CLOCK、PING/PONG、ERROR、BYE）。連続データは 48 バイト固定ヘッダーのバイナリ | 一致 |
| セッション ID・major/minor・stream ID・sequence・sample position・sample rate・monotonic time・解析窓・信頼度 | すべてヘッダーか FEATURE の項目にある（bpmConfidence・pitchConfidence・analysisWindowSec） | 一致 |
| 未知フィールドは無視・非互換 major は拒否 | 同じ（`major_mismatch`） | 一致 |
| FEATURE：RMS/peak/帯域/centroid/flatness/flux/onset/BPM/beat phase/倍音/stereo correlation | 24 項目（7 帯域・rolloff・stereoWidth・pitch・harmonicity を追加） | 拡張 |
| METADATA：音源 ID・種別・音量・パン・mute/solo・再生位置 | 音源（録音名・作者・ライセンス）・transport・master gain・チャンネルの位置 | **pan / mute / solo は未送信**（SAE 側の値の取り出しが未実装）→ 残課題 |
| PCM は明示購読のみ | 明示購読＋送信元の書き出し権限（SAE は PRO / beta）と連動・短寿命 | 強化 |
| 性能見積もり（特徴量 7.68 KB/s/ch など） | E2E 試験（5 チャンネル購読）で約 25 KB/s。ただし描画が 4 fps と遅く、受信側の報告で送信レートが自動で下がった状態の値 | 一部実測 |
| 検証ゲート：ローカル転送 P95 ≤ 10 ms、入力→映像 P95 ≤ 50 ms | テスト受信機（軽い描画）では P50 −35 ms（音より先に届く）。**AXIOM VISION をソフトウェア描画で動かすと P50 約 200〜300 ms**（描画がメインスレッドを占有）→ BOTTLENECKS.md C2 | 未達（物理 GPU で要再測定） |

## AXIOM VISION への組み込み（2.2.0-dev、`tools/migrate/m02_link_input.py`）
- 音源ボタンに **SAE** を追加。SAE の「◎ 映像」から開かれると自動で SAE を音源にする（操作は SAE 側の 1 回だけ）。
- 受信値で既存の `audio(dt)` が使う配列（時間波形 w/r、0〜255 の線形スペクトル spec）を埋める。**23 エンジン・Director・Memory・Evolution は無変更**で SAE の音に反応する。
- スペクトル：受信は 64 帯域の対数スペクトル（正弦波の振幅 1＝0 dBFS）。AnalyserNode の尺度（Blackman 窓、−100〜−30 dB）へ換算する差は理論上 −13.5 dB だが、平滑化と帯域平均の違いを含めて実測で **−9 dB** に決めた（`tests/link_calibration.cjs`：同じ音で lo/mi/hi/energy の平均が従来経路の 0.93〜1.03 倍）。
- 波形：PCM が許可されない時（SAE で書き出し権限が無い人。標準）は、7 帯域の強さ・ピッチ・左右相関から波形を合成する。RMS は受信値に合わせる。画面に **SYNTH WAVE** と出し、実波形と偽らない。
- 個別チャンネル：Master / 生き物 / 環境音 / 音楽 / サンプラー（SAE の各チャンネルのフェーダー後、リバーブ前）を選べる。
- 止めない：SAE が止まる（DEGRADED）・閉じる（DISCONNECTED）と、既存の DEMO 合成で描き続け、原因と直し方を出す。
- 許可オリジンはコードに固定：`https://sawwaudio.github.io`（SAE と sound archeology の両方）。localhost で開いた時だけ開発用の `localhost:8765/8766` を足す。
- 受信ライブラリは SAE から開かれた時・?source=sae・SAE ボタンを押した時だけ読み込む（単体利用の起動に影響しない）。
- 録画：SAE の音は AXIOM VISION の録画に入れない（SAE の音声書き出し権限を迂回しない）。SAE 入力では録画ボタンが理由を表示する。映像だけの録画は残課題。

## SAE 側（作業ブランチ `axiom-link/v2-hook`）
- 2026-12-06 の `axiom-link/v1-hook` は main（v1.09）から分岐していたため、最新 main（v1.12）に載せ直した。置換は同じ（`build/wire_v113_axiom_link.py`）。
- 開発時の接続先を `http://127.0.0.1:8799/index.html`（このリポジトリ）に変更。公開版の接続先は未設定のまま（公開版の見た目は変わらない）。
- `index.html` の英語辞書と `build/src_i18n.js` の一致（test_integrate_v072）を保つよう、両方に同じ置換を当てる。
- main への取り込み・PR はオーナーの確認後。

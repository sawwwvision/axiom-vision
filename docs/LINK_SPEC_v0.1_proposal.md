# AXIOM LINK — v0.1 設計提案（未実装）

## 原則
Source Adapter → Audio Tap → Feature Extractor → Transport Adapter → Protocol Core → Visual Input Adapter。SAEの再生経路は不変。受信側は原則無音。映像描画は通信から独立。個別アプリ・個別デプロイ、共有規格のみ依存。接続先と権限を明示。

## 初期方式の決定
同一オリジンならBroadcastChannel/MessageChannelを比較。別オリジンならユーザー操作で開いたウィンドウ間の厳密なorigin検証付きpostMessage/MessageChannelを検証し、成立しない場合は認証付きWebRTC DataChannelを検討。COOP、ポップアップ制限、Safari、タブ停止、ICE/STUN/TURNを検証。WebRTC MediaStreamは非圧縮PCMと同等ではない。SharedArrayBufferはcross-origin isolationの影響を確認。外部音源はWeb Audio/getUserMedia、将来OSルーティング、OSC/MIDIアダプター。初期方式を一つ選び、ADRに根拠を記録。

## 論理メッセージ
HELLO/CAPABILITIES、SUBSCRIBE/UNSUBSCRIBE、SNAPSHOT、FEATURE、SPECTRUM、PCM、EVENT、PING/PONG、ERROR、GOODBYE。セッションID、規格major/minor、stream ID、sequence、source sample position、sample rate、monotonic timestamp、解析窓、信頼度を明示。単位・配列順・欠損表現・バイナリ形式を両者で合意して固定する。未知の任意フィールドは無視、非互換majorは拒否。FEATUREはRMS/peak/帯域/centroid/flatness/flux/onset/BPM/beat phase/倍音/stereo correlation。METADATAは音源ID、種別、音量、パン、mute/solo、再生位置。状態イベントは順序保証・再同期、連続データは最新優先・有限キュー。PCMは明示購読のみ。

## 性能と安全
64 float32×30Hz=7.68KB/s/ch、512 FFT×30Hz=61.44KB/s/ch、48kHz stereo float32 PCM=384KB/s/ch（ヘッダー除外）。32chの特徴量は245.76KB/s、PCMは12.288MB/s。必要なストリームのみ購読。バッファ再利用、backpressure、古いフレーム破棄。AudioContext clockとsample counterを基準に、端末間offset/driftを推定。解析窓と通信遅延を分離。切断時は自律生成へ滑らかに移行、再接続時はsnapshot。トークン短寿命、origin検証、サイズ制限、型・有限値検証、権限別購読。生PCMの複製防止は保証不能、既存SAEプランを迂回しない。不要なサーバー保存禁止。

## 検証ゲート（目標、未測定）
ローカル転送P95 10ms以下、入力→映像P95 50ms以下（解析窓も別計測）、60FPS目標/低性能30FPS、8時間運転、切断による描画停止0、接続前後の同条件音声差分検証。P50/P95/P99、ジッター、欠損、CPU/GPU、メモリ、再接続、クロックドリフト。正弦波、sweep、impulse、noise、stereo phase、無音、BPM、多ch。遅延・欠損・順序逆転・重複・不正データ・スリープ・背景移行・バージョン不一致を注入。Mac Chrome/Safari、iPhone Safari、GPU fallback。高速点滅抑制と刺激調整、医学的安全性を保証しない。

## リリース
独立Git・ステージング・デプロイ・製品権限・規約・プライバシー・分析。認証共有は合理性を検証。SAE単体/AXIOM VISION単体/Bundleを将来可能にする。価格、ドメイン、本番公開は未決定。録画は音声権限と映像権限を分離。Reels/ライブ/作品制作を想定。

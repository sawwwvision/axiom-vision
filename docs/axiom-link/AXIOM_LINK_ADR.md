# AXIOM LINK — Architecture Decision Records

- 版：draft 0.1（2026-12-06）
- 前提の調査：AXIOM_LINK_ARCHITECTURE.md（§1 現状調査・§3 ボトルネック B1〜B12）
- 状態の凡例：Proposed（オーナー確認待ち）／Accepted／Superseded
- 2026-12-06：オーナーが「推奨案で進める」を選択 → ADR-001〜006 を Accepted とし、v1 として実装した（draft 1）

---

## ADR-001 初期の通信方式：WindowPort（postMessage ハンドシェイク＋MessageChannel、Worklet から直送）
**状態：Accepted（実装：`src/transports/window-port.js`、`src/sender-browser.js`）**

### 決定
1. SAE が AXIOM VISION を `window.open`（別タブ）または `<iframe>`（同一ページ埋め込み）で開く。
2. 双方が `postMessage` でハンドシェイクする。**送信先オリジンは固定値で指定（`'*'` は使わない）、受信時は `event.origin` と `event.source` の両方を検証**する。
3. SAE が `MessageChannel` を作り、`port2` を AXIOM VISION へ、`port1` を **Audio Tap の AudioWorklet** へ転送する。
4. 以後の連続データ（FEATURE/SPECTRUM/PCM）は **AudioWorklet スレッド → MessagePort → AXIOM VISION** で直送する（SAE のメインスレッドを通らない）。
5. 制御（HELLO/CAPS/SUBSCRIBE/EVENT/METADATA/CLOCK）は SAE のメインスレッドの別ポート（制御ポート）で行う。

### 理由
- サーバー・追加インストール・特殊ヘッダーが不要（B2 を回避）。GitHub Pages のまま動く。
- 別オリジンでも成立（B3：AXIOM VISION を別オリジンに置ける）。同じコードで A（iframe）・B・C をカバー（B10：スマホは iframe）。
- Worklet からの直送は背景タブのタイマー抑制を受けない（B7）。解析は音声時間基準（B12）。
- ArrayBuffer は転送（transfer）でコピーなし。MessagePort は順序保証・信頼性ありなので EVENT と同居できる。

### 実測（このスレッド、ヘッドレス Chromium／Playwright 1.63）
- 2つのオリジン（`http://localhost:8801` → `http://127.0.0.1:8802`）で、A が B を `window.open`、B が `opener.postMessage({t:'hello'})`、A が MessageChannel の片方を AudioWorklet、もう片方を B に転送。
- **2秒間で 86 メッセージを B が受信（Worklet の 8 ブロックごと＝約 43Hz）。値：RMS 0.723（440Hz サイン波の理論値 0.707 と一致範囲）、sampleRate 44100、`currentFrame` を保持**。B 側の `event.origin` は `http://localhost:8801` のみ。
- 未検証：Safari・Firefox・iOS・Android の実機、背景タブでの継続、スリープ復帰、Electron。

### 制約と対処
- opener が必要：`noopener` 付きで開く・デスクトップ版（B9）では成立しない → 再接続用に「接続コード」ペアリング（ADR-005）を将来用意。
- 受信側のメインスレッドが重いとキューが溜まる → クレジット制のバックプレッシャー（ADR-003）。
- ポップアップブロック：ユーザー操作（クリック）の中で `window.open` する。

---

## ADR-002 通信方式の比較と条件別の選定
**状態：Accepted**

### 候補の比較
| 方式 | 対応ブラウザ | オリジン制約 | 認証 | 遅延 | CPU | セキュリティ | 導入コスト |
|---|---|---|---|---|---|---|---|
| MessageChannel | 全主要ブラウザ、Worklet へ転送可 | 最初の受け渡しに postMessage が必要 | 受け渡し時の origin 検証で決まる | 同一プロセス内〜プロセス間で 1ms 未満想定（実測は TASK 3） | 低（transfer でコピーなし） | ポートを持つ者だけが通信 | 低 |
| BroadcastChannel | Chrome/Firefox/Safari 15.4+ | **同一オリジンのみ**（ストレージ分割の影響も受ける） | なし（同一オリジン全体に届く） | 低 | 中（全購読者に構造化複製） | 同一オリジンの全ページが読める | 最低 |
| postMessage（window） | 全主要ブラウザ | 異なるオリジン可、ただし window 参照（opener/iframe）が必要 | `targetOrigin`＋`event.origin` 検証 | 低 | 低〜中 | 検証を怠ると任意サイトから注入される | 低 |
| WebRTC DataChannel | 全主要ブラウザ | なし（端末間） | シグナリング側で認証 | LAN で数ms〜。`ordered:false, maxRetransmits:0` で古いデータを捨てられる | 中（DTLS/SCTP） | DTLS 暗号化 | **高**：シグナリングサーバー必須、NAT 越えに STUN、対称 NAT では TURN（中継帯域の費用） |
| WebRTC MediaStream（音声） | 全主要ブラウザ | なし | 同上 | ジッターバッファ込みで数十ms〜 | 中〜高（Opus エンコード/デコード） | 同上 | 高。**非可逆（Opus）・48kHz へのリサンプリング・既定でモノラル化（SDP の stereo 指定が必要）・ジッターバッファによる時間伸縮**。生 PCM と同等ではない |
| WebSocket | 全主要ブラウザ | サーバー側で Origin 検証 | トークン | TCP のため欠損時に後続が詰まる（head-of-line） | 低〜中 | https からは wss が必要（localhost は例外扱いだが、Chrome の Local Network Access の許可プロンプト対象） | 中：サーバーまたはローカルブリッジが必要 |
| SharedArrayBuffer | 全主要ブラウザ | **cross-origin isolation（COOP/COEP）必須** | 同一プロセス内のみ | 最小（ロックフリーのリングバッファ） | 最低 | — | **GitHub Pages では不可**（ヘッダー設定不可）。SW でヘッダーを付ける方式は外部資源（Google Fonts・Wikimedia・Stripe）を壊す恐れ |
| ネイティブ IPC | ブラウザから直接は不可 | — | OS | 最小 | 低 | OS 権限 | 高：ネイティブヘルパーアプリが必要（ブラウザとは WebSocket で接続） |
| OS オーディオルーティング（BlackHole/Loopback 等） | ブラウザは `getUserMedia` のデバイス選択で受信 | なし | OS のマイク許可 | 低（バッファ数ms） | 低 | OS 権限 | 中：ユーザーが仮想デバイスを導入。`echoCancellation/noiseSuppression/autoGainControl:false` 必須 |
| OSC | **ブラウザ単独では不可（UDP）** | — | なし（平文） | LAN で最小 | 低 | 認証なし | 中：ローカルブリッジ経由。Resolume・TouchDesigner 等の VJ ソフトの標準 |

### 条件別の選定
| 条件 | 初期（v1） | 将来 |
|---|---|---|
| A. 同一ページ | WindowPort（iframe）または InPage（直接 MessageChannel） | SAB リングバッファ（cross-origin isolated な配信先ができた場合のみ） |
| B. 同一オリジンの別タブ | **採用しない**（B3：AXIOM VISION は別オリジンに置く）。WindowPort で可 | — |
| C. 異なるオリジンの別タブ | **WindowPort** | — |
| D. 同一 Mac の別アプリ | 対象外（AXIOM VISION 側の Audio Device 入力＋OS ルーティングで代替） | ローカルブリッジ（WebSocket ⇄ ネイティブ IPC/OSC） |
| E. 同一ネットワークの別端末 | 対象外 | WebRTC DataChannel（シグナリングは既存 Cloudflare Worker に相乗り・音声はサーバーを通さない、LAN は STUN 不要の host 候補） |
| F. 遠隔端末 | 対象外 | WebRTC DataChannel＋STUN、必要時のみ TURN（費用が出るため有料機能と合わせて判断） |
| G. 外部オーディオ機器 | AXIOM VISION 側の Audio Device 入力（同じ Feature Extractor をローカルで実行） | ブリッジ経由の MIDI クロック／Ableton Link 等 |

### 拡張性の担保
- 映像側は Visual Input Adapter にだけ依存し、Transport Adapter（`send/onmessage/close/stats`）の差し替えで上記の将来方式を追加する。フレーム形式は全方式で共通（ADR-003）。

---

## ADR-003 データ形式：連続データは固定長ヘッダーのバイナリ、状態は JSON
**状態：Accepted（実装で変更：クレジットは「返却数」ではなく「受け取った最大の seq（ack）＋窓」に。欠損のある経路でクレジットが漏れる不具合を試験で発見したため。SPEC §8）**
- FEATURE/SPECTRUM/PCM：48 バイトの固定ヘッダー（magic・版・ストリーム種別・ヘッダー長・セッション ID・seq・サンプル位置・送信時刻・sampleRate・チャンネル ID・形式・ペイロード長）＋ Float32 ペイロード。リトルエンディアン。ヘッダー長を持つので、後の版で末尾にフィールドを足しても旧受信機は読み飛ばせる。
- EVENT/METADATA/制御：JSON。`rev`（単調増加の版番号）で冪等に適用し、古い・重複した EVENT は捨てる。
- 信頼性の分離：連続データは「最新値が正しい」（欠損してよい・古いものは捨てる）、EVENT は「全件・順序通り」（再接続時はスナップショットで置き換え）。
- バックプレッシャー：受信側が「クレジット」（受け取れるフレーム数）を返す。クレジットがない間、送信側は新しいフレームで古いフレームを上書きする（キュー長 1〜N の bounded queue）。送信バッファは事前確保のプールを使い、受信側が返却した ArrayBuffer を再利用する。

## ADR-004 タップ位置：`master._limTrim` からのファンアウト（プレボリューム）
**状態：Accepted** — 詳細は ARCHITECTURE §2。オフライン描画（SAE と同じマスターチェーン、6 秒・48kHz・ステレオ）でタップあり／なしの出力がビット一致（576,000 サンプル中 0）を確認（`tests/e2e/output_diff.cjs`）。

## ADR-005 権限：特徴量は標準、PCM は書き出し権限と連動
**状態：Accepted**
- FEATURE/SPECTRUM/EVENT/METADATA：全プラン。
- PCM：SAE の `exportAllowedNow()` が真（PRO・管理者・beta）の時だけ。許可はセッション単位・短寿命（例 5分、更新制）。ブラウザに渡した PCM の完全な複製防止は不可能であることを前提に、「標準では渡さない」ことで既存の書き出し制限と整合させる。
- 映像の書き出し（AXIOM VISION）と音声の書き出し（SAE）は別の権限として扱う。初期は AXIOM VISION に音声を渡さないため、AXIOM VISION の動画に SAE の音は入らない。
- デスクトップ版・ペアリングコード・別端末の認証は将来（E/F の実装時）に、課金サーバーが短寿命の接続トークンを発行する方式を検討。

## ADR-006 リポジトリと配置
**状態：Accepted（SAE 側は作業ブランチ `axiom-link/v1-hook`。`sawwaudio/axiom-link` はこの環境から作成できず、オーナーの作成待ち。AXIOM VISION のオリジンは未決定）**
- AXIOM LINK（仕様・スキーマ・送信機・受信機・テスト）は SAE と別のリポジトリで独立に版管理する（例：`sawwaudio/axiom-link`）。
- SAE には `axiom-link-sender.js` の読み込みとノード参照を渡すフックだけを追加する。
- AXIOM VISION は SAE と**別オリジン**に置く（`sawwaudio.github.io/…` 配下は不可：B3）。

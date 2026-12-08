# AXIOM LINK 仕様 v1.0（draft 1）

- プロトコル：`axiom-link` major **1** / minor **0**
- 実装：`src/`（依存なし ES モジュール）、`dist/`（IIFE：`axiom-link-sender.js` = `window.AxiomLink`、`axiom-link-receiver.js` = `window.AxiomLinkReceiver`）
- 機械可読な定義：`AXIOM_LINK_SCHEMA.json`
- 「MUST / SHOULD / MAY」は RFC 2119 の意味で使う

## 1. 役割と構成
| 役割 | 例 | 持つモジュール |
|---|---|---|
| Source（送信元） | SAE、saww sound archeology、将来は DAW・楽器・ネイティブアプリ | Source Adapter → Audio Tap → Feature Extractor → Protocol Core → Session（SenderCore）→ Transport |
| Sink（受信側） | AXIOM VISION、テスト受信機、VJ ソフト | Transport → Session（Receiver）→ Protocol Core → Visual Input Adapter |

Source の内部構造・通信方式・映像エンジンは互いに直接依存しない（ARCHITECTURE §4）。Source アプリごとの違いは Source Adapter（AudioNode を渡すだけの小さなコード）に閉じ込める。グラフを作り直すアプリは `AxiomLinkSender.replaceSource(id, node)` で分岐元を付け替える。Source の種類は METADATA の `app` で示す。映像エンジンは `VisualInputAdapter` だけを読む。

## 2. 経路（チャネル）
1つの接続は2本の順序保証つき経路を持つ。
- **制御経路（control）**：JSON。ハンドシェイク、購読、EVENT、METADATA、CLOCK、PING/PONG、権限、エラー。信頼性・順序 MUST。
- **データ経路（data）**：連続データのバイナリフレーム（FEATURE / SPECTRUM / PCM）と、受信側からの CREDIT。**欠損・順序逆転があってもよい**（受信側は古いものを捨てる）。

v1 の Transport は `window-port`（postMessage で MessagePort を2本受け渡す）と `in-page`。どちらも経路は MessagePort（信頼性・順序あり）だが、プロトコルは欠損のある経路（将来の WebRTC DataChannel unreliable 等）でも成立するように作る。

## 3. 発見と接続（window-port）
1. Sink は `window.opener`（別タブ）または `window.parent`（iframe）に `{axl:1,type:'DISCOVER',token?,want:'audio'}` を送る。送信先オリジンは**許可リストの各値を明示**する（`'*'` 禁止）。
2. Source は `event.origin` が許可リストにあり、かつ `event.source` が自分の開いた窓／iframe であることを確かめる（MUST）。満たさなければ無視。
3. Source は MessageChannel を2本作り、`{type:'OFFER'}` に `[controlPort, dataPort]` を付けて `event.origin` 宛てに送る。データポートのもう一方は Audio Tap（AudioWorklet）へ転送する。
4. Sink は OFFER の `event.origin`・`event.source` を同様に検証し、制御ポートで HELLO を送る。

許可リストは Source・Sink とも**コードに固定**する。URL パラメーター等で外から足せてはならない（SAE の実装では localhost で開いた時だけ開発用オリジンを許可）。

## 4. ハンドシェイクと状態
```
Sink                                   Source
 DISCOVER ───────────────────────────▶
          ◀────────────── OFFER(ports)
 HELLO{caps, token?} ────────────────▶   negotiate(caps)
          ◀── WELCOME{sessionId, token, tokenExp, agreed, permissions, degraded, missing}
          ◀── SNAPSHOT{rev, state}
          ◀── METADATA{rev, data}
          ◀── CLOCK{frame, sampleRate, mono, basis}
 SUBSCRIBE{streams[]} ───────────────▶   filterSubscribe(grant)
          ◀── SUBSCRIBED{accepted[], rejected[]}
          ◀══ data frames ════════════   （Audio Tap から直接）
 CREDIT{stream, ack, window, buffers} ═▶ （データ経路）
 PING{t0} ──────▶ ◀────── PONG{t0,t1,t2}   （2秒ごと）
          ◀── HEARTBEAT（1秒ごと）, EVENT{rev,kind,data}, PERMISSIONS, BYE
```
受信側の状態：`DISCONNECTED → DISCOVERING → CONNECTING → AUTHENTICATING → NEGOTIATING → SYNCING → CONNECTED ⇄ DEGRADED`、障害時 `RECONNECTING → DISCOVERING …`。許される遷移は `src/session.js` の `NEXT`。
- **CONNECTED**：SUBSCRIBED と SNAPSHOT を受け取った。
- **DEGRADED**：制御が `degradeMs`（既定 1.5 秒）途絶、または購読中の連続データが同じ時間届かない（理由 `no_data` / `source_audio_suspended` など）。**映像は止めずに自律生成へ移る**（`adapter.autonomous === true`）。データが戻れば CONNECTED。
- **RECONNECTING**：何も届かない時間が `lostMs`（既定 5 秒）を超えた、または BYE を受けた。指数バックオフ（0.5 s から倍々、上限 15 s、ゆらぎ ±20%）で最大 `maxAttempts` 回（既定 8〜10）。尽きたら `DISCONNECTED`（理由 `gave_up`）。送信元の窓が閉じられていれば即 `DISCONNECTED`（`peer_closed`）。
- **再開**：WELCOME の `token`（既定 10 分有効）を DISCOVER/HELLO に付けると、Source は同じ `sessionId` を続ける。受信機は `sessionStorage` に保持するので再読み込みでも再開できる。
- **重複接続**：v1 の Source が同時にデータを送る Sink は1つ。新しい接続が来たら古い Sink に `BYE{reason:'replaced'}` を送って切る（受信側は `DISCONNECTED` 理由 `replaced`）。

## 5. 能力交渉（Capability Negotiator）
caps（両方向で交換）：`protocol{major,minor,minMinor}`、`transports[]`、`streams[]`、`events`、`metadata`、`sampleFormats[]`、`features[]`、`spectrumBands[]`、`maxChannels`、`maxRateHz`、`device{}`。
- major が違えば `ERROR{code:'major_mismatch', supported}` で終了（受信側は理由を表示）。
- minor は小さい方で合意。`minMinor` 未満なら `minor_too_old`。
- 配列は共通部分、数値は小さい方。共通の Transport が無い／ストリームも EVENT も無い時だけ失敗。
- 相手が一部しか持たなくても接続する（`degraded:true`、`missing[]`）。**未知のフィールドは無視する**（MUST）。

## 6. 購読（Subscription Manager）
`SUBSCRIBE{streams:[{stream:'feature'|'spectrum'|'pcm', channels?:[id], rate?:Hz, bands?:n, block?:frames}]}`
- 既定：`feature` 60 Hz（master）。`spectrum` は必要な時だけ（帯域数 32/64/128/256）。`pcm` は必要な映像エンジンだけ（block 256〜4096）。
- Source は権限・合意値で絞り、`SUBSCRIBED{accepted, rejected[{stream, reason}]}` を返す。理由：`unknown_stream`、`not_negotiated`、`pcm_not_permitted`、`pcm_grant_expired`、`channel_not_permitted`。
- いつでも送り直せる（レート変更・適応制御）。

## 7. バイナリフレーム（データ経路、リトルエンディアン）
| offset | 型 | 名前 | 説明 |
|---|---|---|---|
| 0 | u32 | magic | `0x4B4C5841`（"AXLK"） |
| 4 | u8 | major | 1 |
| 5 | u8 | minor | 0 |
| 6 | u8 | stream | 1 FEATURE / 2 SPECTRUM / 3 PCM |
| 7 | u8 | flags | bit0 DISCONTINUITY（停止・再接続の後の最初）、bit1 SILENT |
| 8 | u16 | headerBytes | 48。**受信側はこの値だけ読み飛ばす**（後の版で末尾にフィールドが増えても読める） |
| 10 | u16 | channelId | 0xFFFF = master、それ以外は Source が METADATA で説明 |
| 12 | u32 | sessionId | WELCOME の値と違えば捨てる |
| 16 | u32 | seq | ストリームごとの通し番号（2^32 で一周、半周比較） |
| 20 | u32 | sampleRate | Source の AudioContext の値（端末依存。固定値を仮定しない） |
| 24 | f64 | frame | 解析窓の**末尾**のサンプル位置（AudioContext の currentFrame 基準） |
| 32 | f64 | senderMonoMs | 送信側の単調時計（不明なら NaN。v1 の AudioWorklet は NaN） |
| 40 | u16 | windowFrames | 解析窓の長さ（PCM はブロック長） |
| 42 | u8 | format | 1 F32 特徴量 / 2 F32 スペクトル dB / 3 F32 PCM planar |
| 43 | u8 | channels | PCM のチャンネル数（他は 1） |
| 44 | u32 | payloadBytes | 以下のペイロード長 |

上限（`LIMITS`）：フレーム 1 MiB、制御 64 KiB、チャンネル 64、スペクトル 4096 bin、PCM 8192 frame/ブロック、特徴量 256 項目、レート 240 Hz。超えたら捨てる。

### 7.1 FEATURE（Float32 × 24、既定 60 Hz）
`rms, peak, bandSub(20–60), bandLow(60–250), bandLowMid(250–500), bandMid(500–2k), bandHighMid(2k–4k), bandPresence(4k–6k), bandBrilliance(6k–20k), centroidHz, flatness, rolloffHz, flux, onset, stereoCorrelation, stereoWidth, bpm, bpmConfidence, beatPhase, bpmWindowSec, pitchHz, pitchConfidence, harmonicity, analysisWindowSec`
- レベルは線形振幅（dB ではない）。帯域は FFT 2048・Hann・ホップ 512 の帯域内 RMS 振幅。
- `rms` は直近ホップ（512 frame）、`peak`・`onset` は**前回の送信からの最大値**（送信レートがホップより低くても取りこぼさない）。
- `bpm` は 3 秒以上の観測がそろうまで NaN。`bpmWindowSec` は観測長（最大 8 秒）、`bpmConfidence` 0〜1、`beatPhase` 0〜1。BPM の観測時間と通信遅延は別物（BPM は数秒の観測が必要、遅延はミリ秒）。
- `pitchHz`・`pitchConfidence`・`harmonicity` は**実験的**（HPS 3 倍音、80 Hz〜2 kHz）。アンビエントの音では信頼できないことがある。
- 末尾への追加だけを許す。受信側は足りない項目を NaN、余分な項目を無視する。

### 7.2 SPECTRUM（Float32 × bands、dBFS、既定 30 Hz）
20 Hz〜min(20 kHz, Nyquist) の対数間隔の帯域ごとの RMS 振幅（dB、下限 −120）。

### 7.3 PCM（Float32 planar、チャンネル×block）
`frame − block` から `frame` までの生の波形（ステレオまで）。**権限が必要**（§9）。連続性は `frame` で検証できる（受信側 `PcmRing.gaps`）。

## 8. フロー制御（Backpressure）
- 受信側は受け取ったフレームの ArrayBuffer を `CREDIT{stream, ack:最大の seq, window, buffers:[buf]}` で**転送して返す**。Source はこれを再利用する（定常状態でメモリ確保 0）。
- Source の送信可能数 = `window × 購読チャンネル数 − (最後に送った seq − ack)`（上限 512）。欠損したフレームも ack で自然に回収される。
- 送信できない時は**キューに溜めずに捨てる**（古いリアルタイムデータは価値がない）。
- CREDIT が来ないまま 0.5 秒たつと 1 枚だけ試しに送る（間隔は倍々で最大 1 秒）。経路の欠損でクレジットを失っても止まらない。
- 受信側は描画の FPS が 30 を下回ると購読レートを半分（下限 ×0.25）、55 を超えると戻す（2 秒ごと）。

## 9. 権限（Permission Manager）
| 対象 | 既定 | 条件 |
|---|---|---|
| FEATURE / SPECTRUM / EVENT / METADATA | 許可 | — |
| PCM | **拒否** | Source のアプリが「音声の書き出し権限あり」と判断した時だけ（SAE は `exportAllowedNow()`）。許可は短寿命（既定 5 分）で Source が 30 秒ごとに再評価し、外れたら `PERMISSIONS{revoked}` を送って止める |
| チャンネル | Source が渡したもの | `grant.channels` 以外は拒否 |
| 音声書き出し（Sink 側） | 不可 | `permissions.audioExport=false`。Sink は受け取った PCM をファイルに書き出してはならない |
| 映像書き出し（Sink 側） | 可 | `permissions.videoExport` |

- 購読・権限の変更は**Source のメインスレッドからだけ** Audio Tap に届く。データ経路から届くのは CREDIT だけ（MUST）。
- ブラウザに渡した PCM の完全な複製防止はできない。だから既定で渡さない。
- 音響データをサーバーに送らない・保存しない（v1 はサーバーを使わない）。
- マイク・オーディオデバイスは明示的なユーザー操作の中で `getUserMedia` を呼ぶ（Sink のローカル入力）。音声処理（エコー除去・ノイズ抑制・自動音量）は切る。

## 10. 時計と同期（Clock Synchronizer）
| 時間軸 | 定義 |
|---|---|
| AudioContext Clock | `ctx.currentTime` |
| Sample Counter | フレームの `frame`（整数サンプル） |
| Monotonic Clock | `performance.timeOrigin + performance.now()`（ms）。`Date.now()` は使わない |
| Transport Clock | 送信側 Monotonic を受信側 Monotonic に写したもの（offset・drift を推定） |
| Render Clock | 受信側の `requestAnimationFrame` の時刻 |
- `CLOCK{frame, sampleRate, mono, basis}` を 0.5 秒ごと。`basis:'output'` は `getOutputTimestamp()` 由来＝**スピーカーから音が出る時刻**。受信側は `ContextClockMap`（線形回帰）で `frame → 送信側 mono` を求める。サンプルレートの変化・巻き戻り（AudioContext の作り直し）で履歴を捨てる。
- 端末間は `PING/PONG`（NTP 型）で offset と drift（線形回帰、RTT の小さい半分を使う）を推定する（`ClockSync`）。
- 受信側の `latencyMs` = 受信時刻 − そのフレームが聞こえる時刻。**負なら音より先にデータが届いている**＝映像は `adapter.diagnostics().targetDelayMs` などで遅らせれば音と合わせられる。
- `JitterEstimator`（RFC 3550 型）、`Percentiles`（直近 4096 件の P50/P95/P99）、`AdaptiveDelay`（P95＋余裕）。

## 11. EVENT / METADATA / SNAPSHOT
- Source は状態の正本（`StateStore`）を持ち、変更ごとに `rev` を 1 増やして `EVENT{rev, kind, data}` を送る。
- 受信側（`StateMirror`）は `rev ≤ 現在` を重複として捨て、`rev = 現在+1` だけを適用する。欠番なら `RESYNC{rev}` → Source は差分（64 件以内）かスナップショットを返す。再接続時は必ず SNAPSHOT から始まる。
- kind（v1）：`source.add / source.remove / source.update / transport.play / transport.stop / transport.set / master.set / audio.state / settings.set`。未知の kind は `state.extra[kind]` に保持（前方互換）。
- METADATA：`{app, sampleRate, channels:[{id,label,includesReverb,position}], …}`。SAE は `masterGain, rightsMode, playing`。

## 12. 版と互換性のルール
- **major を上げる＝破壊的変更**：ヘッダー前半 48 バイトの意味・位置の変更、既存の特徴量の意味・順序の変更、必須メッセージの意味の変更、既定権限の緩和。
- **minor を上げる＝後方互換の追加**：ヘッダー末尾へのフィールド追加（headerBytes が増える）、特徴量の末尾追加、新しいメッセージ type・EVENT kind・caps のフィールド・ストリーム、新しい Transport。
- 受信側は未知の type・フィールド・kind を無視し（MUST）、未知の stream のフレームは捨てる。
- Source と Sink は独立に更新・デプロイできる。SAE の更新で Sink が壊れないよう、SAE 内部の変化は Source Adapter で吸収する。

## 13. Visual Input Adapter（映像エンジン向け API）
```js
const input = AxiomLinkReceiver.connectToSource({ allowedOrigins, subscribe });   // SAE
const input = await AxiomLinkReceiver.createLocalInput({ ctx, kind: 'microphone'|'device'|'file', deviceId, file }); // ローカル
input.state            // 'CONNECTED' など
input.linked           // CONNECTED or DEGRADED
input.autonomous       // true の間は自律生成で描く（止めない）
input.features(ch?)    // {rms, peak, …, frame, sampleRate, ageMs, silent, latencyMs} — 最新値、同じオブジェクトを再利用
input.spectrum(ch?)    // {db: Float32Array, frame, sampleRate, ageMs}
input.pcm(ch?)         // PcmRing：read(channel, n, out) で直近 n サンプル
input.metadata, input.sourceState
input.onEvent(fn)      // EVENT / snapshot / metadata / permissions
input.reportRenderFps(fps) // 適応制御
input.diagnostics()    // Advanced 画面用
input.dispose()
```
すべて非ブロッキング。描画ループの中で毎フレーム呼んでよい。

## 14. 未対応・将来（v1 の範囲外）
ネットワーク（E/F）、ネイティブ IPC・OSC ブリッジ（D）、SharedArrayBuffer、複数 Sink の同時送信、デスクトップ版（Electron）の窓の扱い、外部機器のクロック（MIDI clock / Ableton Link）。ADR-002 参照。

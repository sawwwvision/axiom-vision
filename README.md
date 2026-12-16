# AXIOM VISION

**From axioms to aesthetics.** 公理から美へ。

音の不可視の構造を、視覚の形態へ変換する視覚楽器。数学・物理・生命・音楽・芸術・神経科学を横断し、音響情報によって形態の生成原理そのものが変化する。saww audio ecosystem（SAE）の姉妹アプリ（SAE は音の生態系、AXIOM VISION は視覚の生態系）。単体でもマイク・音声ファイル・オーディオ機器で使え、SAE と接続するとマスターと個別チャンネルの音で描く。

旧名称：MATTER（〜v2.1、ChatGPT で開発）。2026-12-08 から Claude が開発。

## 動かす
```
python3 -m http.server 8799 --bind 127.0.0.1
# Chrome で http://127.0.0.1:8799/
```
音源は上の **SAE / SSA / MIC / AUDIO FILE / DEMO** から選択。画面比率は 16:9 と 9:16。縦長のスマホでは、画面下に **HOLD / SAVE / NEXT / REC** が並びます。

### 音に合わせて形を動かす

新規起動時の **視点 / CAMERA** は **Original / 固定** です。低音や打撃が入ると、視点を保ったまま輪郭が膨らみ、音域に応じて縦横や斜めに伸びます。PHYLLOTAXIS では粒の列がゆるやかにしなり、粒ごとに形が変わります。縦画面で固定を選ぶと、LIQUID METAL と OPTICAL GLASS は膨らむ分の余白を確保します。

Journey・Macro・Orbit は引き続き選べます。以前の SCENES や WORLD で視点移動が選ばれている場合は、その設定を読み込みます。固定したいときは読み込み後に CAMERA を変更してください。以前の AUTO MOD の「寄り」「回転」の割り当ては、それぞれ「膨らみ」「輪郭のひずみ」に作用します。

AUDIO FILE、MIC、SAE、SSA で音を鳴らし、**HOLD** で好きな形に固定します。低音から高音へ音を変えると、OCEAN ではうねりの幅と細かな波、CYMATICS では節線の位置と重なり方が変わります。DEMO は従来の自動演奏です。

上部の **反応 / AUDIO GAIN** で入力感度、**色と光 → 全体反応 / REACT** で映像全体への効き方を調整できます。打音だけを弱めたい場合は **PULSE → 衝撃** を下げます。

**色と光 → 音による変形** を開くと、次の6項目を個別に調整できます。初期値はすべて100%です。

| 項目 | 作用 |
|---|---|
| 変形量 | 音の強さや音色を形に反映する量。0%で今回の変形と前版の音量連動の歪みを止めます。既存の音への反応や AUTO MOD は独立して動きます。 |
| 弾み | 急な立ち上がりや音が引いたときの跳ね返り。硬い輪郭を保つには下げます。 |
| 流れ | 中低音による流れと、音が続く間にうねりが進む速さ。 |
| 余韻 | 音が消えた後の波や、ゆっくり蓄積される形の変化。音声エフェクトや音量には影響しません。 |
| 奥行き | 手前の膨らみ、奥へ伝わる波、音の持続による厚みと表面の細かな凹凸。0%でこの効果だけを止められます。 |
| うねり | 輪郭が部分的に膨らみ、くびれる強さ。0%でうねりだけを止められます。 |

**うねり** を試すには、LIQUID METAL（液体金属）か OPTICAL GLASS（透明体）を選んで HOLD を押します。低音で大きくたわみ、声やピアノの音域で細かなくびれが生まれます。音が続く間は膨らむ場所が移り、静かになると元の形に戻ります。輪郭の変化を強調するには「うねり」を上げ、ゆっくり動かすには「流れ」を下げてください。

**奥行き** を試すには、CAMERA を固定し、葉序や液体金属を選んで HOLD を押します。短く強い音は手前から奥へ、約0.14秒、0.32秒、0.56秒の時間差で伝わります。低音は膨らみ、高域や音色の移り変わりは表面の細かな反射に効きます。伸びる音で厚みが増し、音が引くと輪郭が内側に戻ります。速い曲で前の音と重なるときは **余韻** を下げてください。0%では手前の反応と細部の変化が残ります。

設定は SCENES と WORLD v1 に含まれます。旧ファイルでは不足する項目だけに標準値が適用されます。瞬間的な波や音声データはこの設定には含まれません。

### ライブで使う

- **HOLD** で自動演出による構図・配色・音の割り当ての変更を止めます。音の強弱や手動操作は引き続き映像に反映されます。もう一度押すと解除。**NEXT** は HOLD を解除して次の形へ進みます。
- **波** は低音でうねり、高音で発光。**光** は低音で膨らみ、中音で彩度、高音で細部を変化。**拍** はキック、スネア、ハットで膨らみ、残像、発光を操作。切り替え時は徐々に新しい割り当てに移行します。**AUTO** で自動選択に戻ります。CPU プレビューでは一部の光学表現を近似または省略します。
- **SAVE** はその場のシーンを IndexedDB に保存します。**SCENES** の画像を押すと、演奏中の音源と出力サイズを保ち、HOLD で呼び出します。「小節に合わせる」を選ぶと、拍を安定して検出している間は次の小節へ切り替えを予約できます。待機中の通知にはシーン名が出ます。通知の「キャンセル」で取り消せます。チェックを外すか、拍が取れない時はすぐに切り替わります。録画・解析・TAKE・書き出し中は呼び出せません。
- **SCENES** の「名前」でシーンに名前を付けられます。空欄で保存すると元の形名に戻ります。付けた名前と元の形名（日本語・英語）のどちらでも検索できます。名前はこのブラウザだけに保存され、WORLD ファイルには含まれません。
- シーンは同じブラウザとオリジン内でのみ保持されます。ブラウザのデータ削除等で失われるため、大切なシーンは「書き出す」で WORLD ファイルに保存してください。STUDIO の WORLD から同じ描画方式（GPU 同士、CPU 同士）で読み込めます。旧 WORLD も読み込み可能です。SCENES は音声波形を保存せず、光の残像や直前の打撃履歴も再生しません。
- **REC** は現在の録画設定で開始。音源ファイルは指定した開始位置から録画します。録画完了後は「確認・共有」から動画へ移動できます。DEMO には録音する音声がありません。
- **REEL** で入力、録画できる秒数、音声の有無、縦横比を確認できます。FILE では開始位置と音源の長さで録画時間を調整します。SAE / SSA の連携時は設定した秒数にクレジットの 2.6 秒を加えます。映像用のチャンネルを選んでも、音声はマスターから録音します。書き出しが許可されない音は入りません。
- **共有** をキャンセルした時は同じ動画を再生し、保存・共有をやり直せます。次の動画を作成した時やページを閉じた時には消えるので、それまでに保存してください。

AUTO QUALITY が ON の時は、負荷が高いと通常録画中も GPU の内部描画解像度を下げます。動画の出力サイズは選択したままです。描画の精細さを優先する場合は VIEW で AUTO QUALITY を OFF にしてください。TAKE・リプレイ・オフライン書き出しは従来通り等倍です。

### REWIND（試験版）

REEL の **REWIND OFF** を押して ON にすると、再生中の音源ファイルまたはマイクの音声と映像を最大10秒分、端末のメモリ内に保持します。「直前を保存」でその区間を動画にします。処理完了まで画面を表示してください。通常録画や音源・縦横の変更、画面を離れた時、OFF にした時には未保存分を破棄します。SAE・SSA・DEMO は対象外です。

- HTTPS または localhost が必要です。非対応のブラウザではボタンが無効になります。
- 対応端末では WebCodecs を使い、音声サンプルの位置に合わせて各画像に時刻を付けます。処理が遅れても書き出し時間は動画の尺に含まれません。保持時に取りこぼした動きは復元できません。
- 配置時は `index.html` と一緒に `rewind-worker.mjs` と `vendor/` も更新してください。書き出し時だけ同じサイトから mp4-muxer 5.2.2 または webm-muxer 5.1.4 を読み込みます（各 MIT ライセンスを同梱）。WebCodecs や該当形式が使えない場合は従来の MediaRecorder に切り替わります。
- 保存前に動画の長さを確認します。予定との差が0.5秒を超える場合や作成に失敗した場合は、同じ素材で再試行できます。タブを開いたまま負荷を下げて「再試行」を選んでください。作成をやめる場合は「破棄して終了」を押します。MediaRecorder で動画の長さを取得できない場合のみ、書き出しの所要時間を目安にします。
- 720p、最大24fps。圧縮した画像の合計を24 MiBに制限しており、絵柄や端末負荷によって保存時間やフレーム数が減ります。保存形式はブラウザ依存の MP4 または WebM です。

### 検証

Playwright、Chromium、Python と NumPy、FFmpeg / ffprobe を使用します。上記のローカルサーバーを起動し、必要に応じて CHROME と AV_URL を指定してください。

```sh
python3 tests/make_fixture.py
node tests/volume_response.cjs
node tests/acoustic_response.cjs
node tests/depth_response.cjs
node tests/undulation.cjs
AV_GPU=1 node tests/undulation.cjs
node tests/shape_controls.cjs
node tests/steady_forms.cjs
node tests/response_engines.cjs
AV_GPU=1 node tests/response_engines.cjs
node tests/live_scenes.cjs
node tests/scene_names.cjs
node tests/world_performance.cjs
AV_GPU=1 node tests/world_performance.cjs
AV_REPORT=/tmp/record.json node tests/record_smoke.cjs
node tests/rewind.cjs
# WebCodecs 対応の Chromium で、書き出し開始時にメインスレッドを4.3秒止め、各画像の時刻を検査
AV_STRESS=1 node tests/rewind.cjs
node tests/link_windows.cjs
node tests/record_plan.cjs
# SAE と SSA の開発サーバーも起動して実行。既定のポートは順に 8765 と 8766。
node tests/link_mix.cjs
```

録画テストは一度に1本ずつ実行してください。 `record_plan.cjs` は既知の周波数を持つファイルで縦横の動画を作り、音の先頭・末尾とパケットの時刻を照合します。マイク拒否、共有取消と容量不足はブラウザ内の模擬テストです。端末での確認は iPhone の Safari と Instagram 内ブラウザで動画を実際に保存し、端末上で開いて音と映像を確認します。

`link_mix.cjs` は各アプリを別オリジンで開き、通常演奏、停止、ルーパー単独、DAWW単独、窓の再接続、書き出した動画の音を確認します。ポートを変更した場合は `SAE_URL`、`SSA_URL`、`AV_URL` にローカルの各ルート URL を指定します。

### その他の操作

- ステージをドラッグ：横＝形の細かさ、縦＝動き。ホイール＝次の形へ変形。ダブルクリック＝次の形。
- 右のパネル：DIRECTOR、FORMS（形のサムネイル。押すと変形して移る）、SHAPE（音の形のつまみ）、COLOR & STYLE。
- 下のタブ：REEL（リールの録画）、STUDIO（CINEMATIC など）、VIEW（細かい設定）。
- キー：Space 次の形／←→ 前後の形／H HOLD／R 録画／P 投影／F 全画面。

### SAE とつないで動かす（開発）
```
git clone https://github.com/sawwaudio/audio-ecosystem && cd audio-ecosystem && git checkout axiom-link/v4-reel
python3 -m http.server 8765        # SAE
# このリポジトリを 127.0.0.1:8799 で配信したまま、http://localhost:8765/ で ▶ → 「◎ 映像」
```
SAE の「◎ 映像」を押すと AXIOM VISION が別の窓で開き、自動で SAE の音を描き始める。
逆に、AXIOM VISION の「SAE」ボタンで SAE を開き、SAE で「▶ 音を流して AXIOM VISION とつなぐ」を押してもつながる。
SAE のリール欄「◎ AXIOM VISION で映像を作る」は、9:16・REEL タブ（`?mode=reel`）で開く。

## 構成
| 場所 | 内容 |
|---|---|
| `index.html` | アプリ本体（正本、依存なし） |
| `vendor/axiom-link-receiver.js` | AXIOM LINK 1.0.0-draft.1 の受信ライブラリ（版を固定したコピー） |
| `tools/migrate/` | 原本 `archive/MATTER_v2.1.html` から正本を作る置換スクリプト（`build.sh`） |
| `tools/py/` | オフライン書き出し（`render_reels.py`、FFmpeg）、OSC ブリッジ（`osc_bridge.py`） |
| `tests/` | Playwright の実ブラウザ試験と結果（`tests/results/`） |
| `docs/` | 棚卸し・ADR・ボトルネック・試験の記録・AXIOM LINK の仕様 |
| `archive/` | ChatGPT 期の原本・過去版・試験記録（変更しない） |

## 文書
- [docs/INVENTORY.md](docs/INVENTORY.md) — 機能の棚卸しと正本
- [docs/BOTTLENECKS.md](docs/BOTTLENECKS.md) — ボトルネックと優先順位
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md) — 何を試し、何が未実施か
- [docs/ADR/](docs/ADR/) — 決定の記録
- [docs/axiom-link/AXIOM_LINK_SPEC.md](docs/axiom-link/AXIOM_LINK_SPEC.md) — 接続規格
- [CHANGELOG.md](CHANGELOG.md)

## 守ること
- SAE と別オリジンに置く（SAE の権限情報を読めないように）。許可オリジンはコードに固定。
- SAE の音を AXIOM VISION の録画・サーバーに入れない。
- FLASH GUARD（光の点滅の抑制）は既定オン。医学的な安全性を保証するものではない。
- 価格・ドメイン・本番課金はオーナーの確認なしに決めない。

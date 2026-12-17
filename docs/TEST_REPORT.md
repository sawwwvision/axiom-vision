# 試験の記録（2026-12-08、2.2.0-dev）

環境：Linux のクラウド環境、ヘッドレス Google Chrome＋Playwright 1.63。GPU＝SwiftShader（ソフトウェアの WebGL2、物理 GPU ではない）、CPU＝WebGL 無効。fps・遅延の絶対値は物理 GPU の Mac とは大きく違う。
配信：AXIOM VISION `http://127.0.0.1:8799/`、SAE（作業ブランチ `axiom-link/v2-hook`）`http://localhost:8765/`、sound archeology（公開版のコピー）`http://localhost:8766/` ＝すべて別オリジン。

凡例：✅ 実施・合格 ／ ⚠️ 実施・条件つき ／ ❌ 未実施

## AXIOM VISION
| 試験 | 結果 | 記録 |
|---|---|---|
| 原本 v2.1 の起動（GPU / CPU） | ✅ WebGL2・float フレームバッファ・シェーダーとも成功（ChatGPT 期は WebGL2 が使えず未確認だった） | `engines_*_v2.1_original.json` |
| 23 エンジンの単独描画（v2.1 原本・2.1.1・2.2.0-dev、GPU / CPU） | ✅ すべて描画・JS エラー 0 | `tests/engines.cjs`、`engines_*.json`、`engines_gpu_v2.1_sheet.png` |
| 正本の再現（原本＋m01〜m04 → index.html がバイト一致） | ✅ | `tools/migrate/build.sh` |
| SAE → AXIOM VISION（別オリジン）：「◎ 映像」1 回で接続・描画 | ✅ 約 5 秒で音に反応開始（窓の読み込み・シェーダーの準備を含む） | `tests/sae_link_e2e.cjs`、`sae_link_e2e.json`、`vision_sae_playing.png` |
| SAE 停止 → 自律生成で描画継続・案内表示 → 再生で復帰 | ✅ DEGRADED→CONNECTED、停止中も描画継続 | 同上 |
| SAE を閉じる → 未接続の案内（「SAE が閉じられました」）・描画継続 | ✅ | 同上、`vision_sae_closed.png` |
| 個別チャンネル（環境音）の選択 | ⚠️ 切り替えは動作。この環境では SAE の環境音チャンネルが無音（rms 0）で、値の確認は master のみ | 同上 |
| PCM の権限：SAE で書き出し権限が無い時は拒否され、合成波形（SYNTH WAVE）で描く | ✅ `pcm_not_permitted` | 同上 |
| SAE → 映像の遅延 | ⚠️ P50 192 ms・P95 324 ms（AUTO QUALITY オン）／P50 288 ms・P95 430 ms（オフ）。描画 3〜5 fps でメインスレッドが詰まるため。物理 GPU で要再測定 | `sae_link_e2e*.json` |
| スペクトル換算の校正（同じ音を従来経路と AXIOM LINK 経路で） | ✅ lo/mi/hi/energy の平均の比 1.01 / 0.96 / 1.03 / 0.93 | `tests/link_calibration.cjs`、`link_calibration.json` |
| sound archeology（公開版・未改変＋外から差し込んだ Source Adapter）→ AXIOM VISION | ✅ `saww-sound-archeology` として接続、楽譜の BPM（score）も届く | `tests/archeology_link_e2e.cjs`、`vision_archeology.png` |
| FLASH GUARD：白黒の点滅を強制し、画面に出る点滅の回数を独立に数える | ✅ 4 Hz：ガードなし 4.5 回/秒 → あり 0.5 回/秒。10 Hz：明暗の振幅 0.101 → 0.035。3 Hz：0 回/秒 | `tests/flash_guard.cjs`、`flash_guard.json` |
| FLASH GUARD の誤作動（通常の DEMO 映像 12 秒） | ✅ 作動 0 回（ただし CPU 描画・短時間） | 同上 |
| GPU の AUTO QUALITY | ✅ 縮尺 0.35 まで自動で下がり 3.2→4.6 fps（SwiftShader）。録画中は出力解像度（720×1280）に戻る | `record_smoke.json`、プロファイル |
| ライブ録画（MediaRecorder、AUDIO FILE、4.5 秒） | ✅ 720×1280 の WebM（VP9＋Opus）334 KB を生成、JS エラー 0 | `tests/record_smoke.cjs`、`record_smoke.json` |
| オフライン書き出し（render_reels.py、2 秒・24 fps・360×640） | ✅ H.264＋AAC の MP4、48 フレーム（2.1 までは読み込み先の不具合で起動しなかった） | `render_reels_smoke.json` |

## 2.3.0-dev で追加
| 試験 | 結果 | 記録 |
|---|---|---|
| SAE（書き出し権限あり）→ リール録画 | ✅ WebM（VP9＋Opus）1280×720 に SAE の音声（RMS 0.020、受信した master の RMS とほぼ同じ）。帰属の焼き込みを目視で確認。ソフトウェア描画（4 fps）で音声の途切れ 3 回（メインスレッドの詰まり） | `tests/sae_reel_projector_e2e.cjs`、`sae_reel_projector_e2e.json`、`reel_sae_frame_with_credits.png` |
| SAE（無料・権限なし）→ リール録画 | ✅ 映像のみ（音声トラックは無音）。最初の実装では 0 バイトの動画になる不具合を試験で発見し修正 | 同上 |
| sound archeology → リール録画 | ✅ 音声つき（RMS 0.044）、途切れ 0（CPU 描画） | `tests/archeology_link_e2e.cjs` |
| PROJECTOR（投影用の窓） | ✅ 1280×720 の映像が別の窓で再生、窓を閉じると停止 | `projector_window.png` |
| 音と映像のずれ（リール） | ❌ 未計測（音声は先読み 0.3 秒ぶん映像より遅れる設計。実機で要計測・補正） | |
| 23 エンジン・FLASH GUARD・SAE 接続・録画・校正の再試験 | ✅ | `engines_gpu_2.3.0-dev.json` ほか |

## SAE（作業ブランチ `axiom-link/v2-hook`）
| 試験 | 結果 |
|---|---|
| SAE の既存の試験 `build/test_*.js`（音源リポジトリをつないで実行） | ✅ 82 本中 81 本合格・1 本スキップ（test_parity：比較用の v0.23 が無い）。1 回目に test_integrate_v072（英語辞書の一致）が失敗 → フックが `build/src_i18n.js` を更新していなかったのを修正し合格。test_tune_v099 は 1 回目に `rate` で失敗、単独の再実行で合格（他の試験と並行した負荷による時間依存と推定）。記録 `tests/results/sae_suite_v2-hook.tsv` |
| 出力の差分（タップあり／なしで再生音がビット一致） | 2026-12-06 の `axiom-link/v1-hook` で ✅（576,000 サンプル中 0）。今回のフックの置換は同一で、v2 では再実施していない |

## 2.4.0-dev で追加（2026-12-09、headless Chrome＋SwiftShader）
| 試験 | 結果 |
|---|---|
| `tests/reverse_link_e2e.cjs`（AXIOM VISION →「SAE」で SAE を開く → 押すまで未接続 → 押すと演奏開始・接続 → ステージのドラッグと形の変形の後も接続） | 合格 |
| 同（SAE のリール欄「◎ AXIOM VISION で映像を作る」→ `?mode=reel`、9:16・REEL タブ、演奏開始・接続） | 合格 |
| 同（許可していないオリジン http://localhost:8799 から開いた SAE は、押しても応答しない） | 合格 |
| `tests/engines.cjs` GPU / CPU（23 エンジン、JS エラー 0、真っ黒 0） | 合格 |
| `sae_link_e2e.cjs`・`sae_reel_projector_e2e.cjs`（新しいレイアウトでそのまま）・`flash_guard.cjs` | 合格 |
| `record_smoke.cjs` | 1 回目は他の試験の直後で STOP が押せる前に時間切れ、2 回目合格（時間に依存する不安定さ） |
| AXIOM LINK `npm test`（draft.3） | 37/37 |
| SAE 作業ブランチ `axiom-link/v4-reel` の `node build/test_*.js` 82 本 | 81 合格。`test_first_guide_v078` は外部取得がプロキシで止まるため main でも同じく失敗 |

公開版（Pages）での表示は、この回は端末のブラウザーにつながらず未確認。

## 2.5.0-dev（2026-12-11、headless Chrome＋SwiftShader）
音と映像の同期。素材：120 BPM のキック（毎拍）・スネア（2・4 拍）・ハット（裏拍）＋和音のパッド、16 秒。

| 指標 | 2.4.0 | 2.5.0-dev |
|---|---|---|
| キックの検出（32 回） | 0 回（onset ≥ 0.3）、誤検出 16 | **32 回、遅延 中央値 10.6 ms**、誤検出 0 |
| スネア（16 回）／ハット（32 回） | 区別なし | **16 回 10.3 ms ／ 31 回 9.4 ms**（誤検出 1 ／ 6） |
| 拍のパルス（予測） | — | 29/32、音より 20〜28 ms 先（表示の遅れを先回り） |
| 低音がキックのピークの 90% まで | lo 148 ms | lo 71 ms、kickEnv 20.5 ms |
| 小さい音（×0.15）でのキック検出 | 0 回 | 32 回（自動ゲイン） |
| オフライン描画（30 fps、6 エンジン）画面の動き | 1 倍 | **3〜7 倍** |
| 同上 キックのフレームの明るさ ÷ 離れたフレーム | 0.97〜1.14 | **1.23〜1.54** |
| AXIOM LINK 経由のキック検出（0.5 秒ごとの素材） | — | 2.0 回/秒（ローカル解析 2.2）、BPM 120 |

結果：`tests/results/av_sync_{before,after}{,_quiet}.json`、`pulse_offline_after.json`、`link_calibration.json`。
実時間の画面の反応（`av_sync` の visual）は SwiftShader の 6 fps では差が小さく出る（キック直後の変化 0.71→1.09〜1.45 倍）。物理 GPU（60 fps）での確認は未実施。
回帰：engines（GPU / CPU 23 エンジン、エラー 0、後処理 linked）、flash_guard PASS、record_smoke PASS、link_calibration。SAE を使う E2E（sae_link_e2e など）は SAE の配信が要るので今回は未実施。

### LUMEN（m13、光と色・全体の反応）
オフライン描画（30 fps、エンジン 1・2・6・11・13・15）で PULSE オフ／PULSE／PULSE＋LUMEN を比較（`tests/pulse_offline.cjs`）。

| 指標 | オフ | PULSE | PULSE＋LUMEN |
|---|---|---|---|
| 画面の動き | 0.0009〜0.0037 | 3〜7 倍 | **0.0068〜0.042** |
| キックのフレームの明るさ ÷ 離れたフレーム | 0.97〜1.14 | 1.24〜1.56 | **1.6〜1.89** |
| キックで変わる画面の割合（カバー率） | 2〜21% | 14〜67% | **25〜81%** |

engines（GPU、23 エンジン）：平均輝度 約 0.05 → **0.136**、標準偏差 0.13、0.1 未満は 23 中 10、エラー 0、後処理 `hdr`。CPU 23 エンジン エラー 0。
回帰：flash_guard PASS、record_smoke PASS（エラー 0）、link_calibration（ローカル 2.2 回/秒 BPM 121、LINK 1.8 回/秒 BPM 120）。デスクトップとスマホ幅のスクリーンショットでページエラー 0。

### LINES（m14、オシロスコープ・リサージュ図形）
`tests/lines.cjs`：左 220 Hz・右 330 Hz の和音を解析器に流して 5 形式を描く。GPU（HDR 合成）と CPU（2D）の両方。
- 音の周期：期待 400.9 サンプル（110 Hz、44.1 kHz）に対し 399〜402。デモ音（682 サンプル）、オフライン（600 サンプル）も正しい。
- 5 形式とも線が描かれ（GPU は HDR 合成）、ページエラー 0。リールのオフライン書き出しは同じ入力で同じ画（決定的）。
- 回帰：engines GPU（エラー 0）、flash_guard PASS、record_smoke PASS。スマホ幅でページエラー 0。

### AUTO MOD（m15、音で動かす・自然音は柔らかく）
`tests/automod.cjs`：実時間で 14 秒ずつ。自然音（帯域ノイズの風・水のうねり＋鳥のさえずり）と 120 BPM の打撃。

| | 自然音 | 打撃 |
|---|---|---|
| やわらかさ（後半の平均） | 0.99 | 0.03 |
| 点滅（露光）の最大 | 0 | 0.28 |
| グリッチの最大 | 0 | 0.99 |
| 揺れの最大 | 0.0012 | 0.043 |
| AUTO の配色 | MOSS（やわらか系） | AURORA |
| 動いたパラメーター（幅 0.03 以上） | 8 | 8 |

回帰：lines PASS（オフラインの決定性を含む）、flash_guard PASS、record_smoke PASS、engines GPU エラー 0、pulse_offline エラー 0。

### DREAM（m16、全画面・光のたまり・滑らかな移り変わり・新しいテンプレート）
`tests/dream.cjs`：PASS。
- 全画面：標準（1280×800 でステージ 1280×800）と、要素の全画面が無い環境（390×844 のスマホ相当、疑似全画面でステージ 390×844）。どちらも ✕ で戻り、文字の表示は隠れる。
- 光のたまり：中心の左右の動き −0.44〜+0.43、絞り 0.043〜0.162（広がる⇔集まる）。現れては消える 0.15〜1.0（溶けている時間 30%）。
- 移り変わり：1 フレームあたりの進み具合の跳び 最大 0.06（ハードカット無し）。
- 新しいテンプレート 5 種（葉序・磁力線・水底の光・オーロラ・珪藻）は平均輝度 0.14〜0.61、エラー 0。構造色は無し、エンジン 27。
回帰：flash_guard、record_smoke、lines、automod は PASS。engines（GPU・CPU、27 エンジン）と pulse_offline はエラー 0。

### CENTER LIGHT・FX（m17）
`tests/dream.cjs`：PASS。
- 光の形 5 種それぞれ重み約 0.98 まで移る。平均輝度 円 0.153・輪 0.132・帯 0.173・散らばる 0.158・なし 0.368。
- リバーブ 1・ディレイ 1 でも平均輝度 0.459（白飛びなし、基準 < 0.6）。
- オフライン書き出しの決定性：6 通りの設定すべて同一（AUTO MOD の入れ替え途中の状態をリセットで消すよう修正）。
回帰：lines、automod、flash_guard、record_smoke は PASS。engines GPU エラー 0。

### FUN・FLOW（m18）
`tests/fun.cjs`：PASS。
- 文字化け「常に」で強さ 0.73、猫「常に」で 0.77、「切」で 0（GPU）。
- 「流れで」：300 秒のうち文字化けが出ていた割合 0.11、猫 0.09。1 フレームあたりの変化は最大 0.08（ヌルッと出入り）。
- フローから外したもの：テンプレートを 3 つに絞ると DIRECTOR はその 3 つだけを選ぶ。光の形・音で動かすつまみも外したものは選ばれない。UI のボタンで入れる／外すが切り替わる。
回帰（2026-12-17、main の奥行き・うねり・REWIND などと合わせた版）：lines（オフライン書き出しの決定性を含む）、automod、flash_guard、record_smoke、shape_controls、undulation、rewind、record_plan、scene_names、live_scenes など main の試験は通過。dream は形の重みの測定が main でも同じく落ちる（この変更とは無関係）。link_mix は SAE の開発サーバーが要るため未実施。

## 未実施（実機・長時間）
- ❌ 物理 GPU（Mac Chrome / Safari）、iPhone、Android、Firefox
- ❌ 実際のマイク・オーディオインターフェイス・DJ 機器・MIDI 機器・OSC 機器
- ❌ 5 分・1 時間の実時間連続描画、8 時間の接続
- ❌ バックグラウンドのタブ・スリープからの復帰
- ❌ 美的評価（人による）。エンジンの平均輝度などは代理指標
- ❌ 公開環境（GitHub Pages）での接続（公開先が未作成）

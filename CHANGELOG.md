# 変更履歴

## 2.5.0-dev（2026-12-11）
- **PULSE / 音の反応**（`tools/migrate/m10_pulse.py`、本体 `js/m10_pulse.js`）：帯域フィルタ＋時間領域の解析でキック・スネア・ハットを約 11 ms で検出。帯域ごとの自動ゲイン（小さい音でも振れる）、立ち上がり即時のエンベロープ、テンポ推定＋PLL で表示の遅れぶん先にビートを打つ。SAE / sound archeology からは AXIOM LINK の bpm・beatPhase・onset を使う。
- **音の衝撃の演出**：ズームパンチ（ばね）、揺れ、キックの衝撃波、RGB ずれ、スネアのスライス・グリッチ、露光（1 秒 3 回まで・FLASH GUARD 作動中は 0）、残像フィードバック。GPU は後処理パス、CPU はカメラのみ。静かな区間の後の大きなキックで Director が形を切り替える。リールのオフライン書き出しでも同じ演出（決定的）。
- **同期補正**：ファイル再生では出力遅延（Bluetooth など）だけ映像を遅らせる。手動補正 −150〜+300 ms。
- **MOTION SOFTEN を既定でオフ**：出力全体を 0.28 秒で平滑していたため、打撃の動きが均されて見えなかった。安全は FLASH GUARD（既定オン）が受け持つ。VIEW タブで戻せる。
- lo / mi / hi の立ち上がりを速く（時定数 200 ms → 33 ms）。
- **UI**（m11）：ステージの下に KICK / SNARE / HAT のランプ・4 拍・BPM・低中高のメーター。PULSE カード（衝撃・残像・追従・同期、ON/OFF、◎ HIT＝キー B）。横長の画面では 16:9 を既定（?mode=reel と保存した選択が優先）。スマホ幅のヘッダーとボタンの折り返しを修正。
- 試験：`tests/av_sync.cjs`（打撃の検出と遅延、画面の反応）、`tests/pulse_offline.cjs`（オフライン描画で PULSE オフ／オンを比較）、`tests/link_calibration.cjs` に PULSE の記録を追加。`build.sh` が m10 以降も読むように。

## 未公開（リール連携、2026-12-11）
- **SSA ボタン**：音源の切り替えの SAE の隣に「SSA」。sound archeology を新しい窓で開き、SSA で「▶ 音を流して AXIOM VISION とつなぐ」を押すと接続（m09）。
- **sound archeology から音つきリール**：SSA の「書き出す」→「◎ AXIOM VISION で映像を作る」で 9:16・REEL タブで開き、曲名・版・ピアノ音源のクレジットを焼き込んだ音つき動画を録れる（SSA 側 `_build/wire_axiom_link.py`）。
- **SAE の無料プランでも音つきリール**（オーナー確認 2026-12-11、SAE v1.16 `build/wire_axiom_link_v3.py`）。SAE の商用モードが「すべての素材（BY-SA を含む）」の間は映像のみで録り、理由と直し方を表示。
- **アカウント向けの仕上げ**（m12）：SAE / sound archeology の音で録ったリールの最後に 2.6 秒の終わり画面（アプリ名・Instagram / YouTube の @ハンドル・曲名・Visual · AXIOM VISION）。録画後に送り元アカウント向けの投稿文（クレジット・リンク・ハッシュタグ）を作り「投稿文をコピー」で写せる。
- 試験：tests/ssa_reel_e2e.cjs（SSA → リール音つき、AXIOM VISION → SSA の逆向き接続）、tests/sae_free_reel_e2e.cjs（無料のまま音つき、BY-SA で映像のみ）。

## 2.4.0（2026-12-09）
- **演奏画面を作り直し**：上に音源（SAE / MIC / AUDIO FILE / DEMO）と出力（16:9・9:16、● REC、PROJECTOR、FULLSCREEN）、中央に大きなステージ、右に演奏パネル。
- **ステージを直接触る**：ドラッグ横＝形の細かさ（DETAIL）、縦＝動き（PACE）、ホイール＝次の形への変形（MORPH）、ダブルクリック＝次の形。触っている値をステージに表示。
- **FORMS / 形**：23 エンジンをサムネイルで並べ、押すと今の形から 1.2 秒で変形して移る。系統（波動・幾何・結晶・生命・流体・光・位相）で絞り込み。
- **SHAPE / 音の形**：形・動き・反応・強さ・変化・波形・変形を大きなつまみに。**COLOR & STYLE**：色と様式をチップで。
- 既存の機能はすべて残し、下のタブに整理：REEL（リール）、STUDIO（CINEMATIC / GRAMMAR / EVOLUTION / INTELLIGENCE / DNA / WORLD を折りたたみ）、VIEW（HUD・RESET・A/B など細かい設定、履歴、仕様）。
- キーボード：Space＝次の形、←/→＝前後の形、H＝HOLD、R＝録画／停止、P＝投影、F＝全画面。
- **SAE を開いてつなぐ**（AXIOM LINK 1.0.0-draft.3）：単独で開いた AXIOM VISION の「SAE」ボタンで SAE を新しい窓で開く。SAE で「▶ 音を流して AXIOM VISION とつなぐ」を押すと演奏が始まり接続し、SAE で音を流しながら AXIOM VISION を操作できる。
- **?mode=reel**：9:16・REEL タブで開く（SAE のリール欄「◎ AXIOM VISION で映像を作る」から）。

## 2.3.0（2026-12-08）
- **リール（SAE / sound archeology の音つき動画）**：送信元が書き出しを許可した時（SAE は音声の書き出し権限のある人、sound archeology は本体の WAV 書き出しと同じ方針）、受け取った音声（PCM）を動画に入れる。許可が無い時は映像のみ（無音トラック）と表示。鳴っている録音の名前・作者・ライセンスと送信元のアプリ名を焼き込む。
- **PROJECTOR / 投影**：操作画面と別の窓に映像だけを出す（プロジェクター・2 枚目の画面）。クリックか F で全画面。FLASH GUARD の平滑と音の波形（スコープ）を含む。
- AXIOM LINK 受信ライブラリを 1.0.0-draft.2 に（audioExport を送信元が渡せる）。

## 2.2.0（2026-12-08）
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

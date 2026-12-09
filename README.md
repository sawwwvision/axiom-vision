# AXIOM VISION

**From axioms to aesthetics.** 公理から美へ。

音の不可視の構造を、視覚の形態へ変換する視覚楽器。数学・物理・生命・音楽・芸術・神経科学を横断し、音響情報によって形態の生成原理そのものが変化する。saww audio ecosystem（SAE）の姉妹アプリ（SAE は音の生態系、AXIOM VISION は視覚の生態系）。単体でもマイク・音声ファイル・オーディオ機器で使え、SAE と接続するとマスターと個別チャンネルの音で描く。

旧名称：MATTER（〜v2.1、ChatGPT で開発）。2026-12-08 から Claude が開発。

## 動かす
```
python3 -m http.server 8799 --bind 127.0.0.1
# Chrome で http://127.0.0.1:8799/
```
音源は左上の切り替え：**SAE**（AXIOM LINK）／MIC／AUDIO FILE／DEMO。右上は出力（16:9・9:16、● REC、PROJECTOR、FULLSCREEN）。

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

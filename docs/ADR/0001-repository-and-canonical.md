# ADR 0001 — 独立リポジトリと正本の作り方

- 日付：2026-12-08
- 状態：採用（GitHub 側の作成はオーナー待ち）

## 決定
1. AXIOM VISION は SAE と別の Git リポジトリ **`sawwwvision/axiom-vision`** に置く（オーナー指定 2026-12-08）。公開は GitHub Pages の `https://sawwwvision.github.io/axiom-vision/` を予定。SAE（`https://sawwaudio.github.io`）と**別オリジン**になり、SAE の PRO 証明（localStorage）を読めない。独自ドメイン・価格・本番課金は未決定（オーナーの判断）。
2. 正本は最上位の `index.html`。原本 `archive/MATTER_v2.1.html` は変更しない。正本は `tools/migrate/m0N_*.py` を順に当てて作る（`tools/migrate/build.sh`）。各スクリプトは置換が 1 回だけ一致しないと止まる。
3. 単一 HTML・依存なし・ビルド不要を当面維持する（ChatGPT 期の資産をそのまま継承し、差分を追える状態を優先）。AXIOM LINK の受信ライブラリだけ `vendor/` に版を固定して置く。
4. ブランチ：`main`＝リリース可能な状態、作業は `dev/*`。リリースは `vX.Y.Z` のタグ。

## 理由
- 引き継ぎの原則「既存の良い機能を継承」「未確認を完了と言わない」：原本を残し、変更を機械的に再現できるようにしておけば、どの差分で何が変わったかを常に確かめられる。
- SAE と同じオリジンに置くと、SAE の課金・権限の情報を読めてしまう（AXIOM LINK の脅威モデル）。

## 未了
- GitHub の Organization `sawwwvision` とリポジトリ `axiom-vision` が無い（2026-12-08 確認）。クラウドのセッションからは Organization を作れない。作成後に Claude の GitHub App を入れてもらえば、このローカルの履歴をそのまま push する。

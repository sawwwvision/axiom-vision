#!/bin/sh
# archive/MATTER_v2.1.html（原本）から index.html を作り直す。各スクリプトは置換が 1 回だけ一致しないと止まる。
set -e
cd "$(dirname "$0")/../.."
for m in tools/migrate/m[0-9]*_*.py; do python3 -I "$m"; done

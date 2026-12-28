#!/usr/bin/env bash
# Қолданбаны жинап, gh-pages тармағына салады. Жұмыс қалтасы мен main тармағына тимейді.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
if find dist -type f \( -iname '*.docx' -o -iname '*.pdf' -o -iname '.env*' \) | grep .; then echo 'dist ішінде артық файл бар, тоқтатылды' >&2; exit 1; fi
touch dist/.nojekyll
index=$(mktemp -u); trap 'rm -f "$index"' EXIT
export GIT_INDEX_FILE="$index"
(cd dist && git --git-dir=../.git --work-tree=. add -Af .)
tree=$(git write-tree)
git fetch -q origin gh-pages 2>/dev/null && parent=$(git rev-parse FETCH_HEAD) || parent=''
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "${SITE_MESSAGE:-Сайт: $(git rev-parse --short HEAD)}")
git push origin "$commit:refs/heads/gh-pages"

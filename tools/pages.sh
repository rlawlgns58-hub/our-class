#!/bin/sh
# 태블릿에서 여는 주소(GitHub Pages)를 새 판으로 바꾼다. dist/를 gh-pages 가지에 올린다.
set -e
cd "$(dirname "$0")/.."
npm run build
touch dist/.nojekyll
export GIT_INDEX_FILE="$(mktemp -u)"
git --work-tree=dist add -A -f .
tree=$(git write-tree)
rm -f "$GIT_INDEX_FILE"
parent=$(git rev-parse -q --verify refs/heads/gh-pages || true)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$(git log -1 --format=%s) ($(git rev-parse --short HEAD))")
git update-ref refs/heads/gh-pages "$commit"
git push origin gh-pages

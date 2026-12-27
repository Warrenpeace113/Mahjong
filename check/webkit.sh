#!/bin/bash
# The page's own checks in WebKit, the engine of every iPhone: check/webkit.sh <folder for pictures and notes> [version of Playwright, which decides on the version of WebKit]
# With CHECKS="menus tumble" it only runs these of them
OUT=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")/../game" || exit 1
npm ci --no-audit --no-fund && python3 build.py || exit 1
[ -n "$2" ] && npm install --no-save --no-audit --no-fund "playwright-core@$2"
npx --yes "playwright@${2:-$(node -p "require('playwright-core/package.json').version")}" install --with-deps webkit > "$OUT/install.txt" 2>&1 || { tail -20 "$OUT/install.txt"; exit 1; }
mkdir -p /tmp/s; BAD=0
try() { [ -z "$CHECKS" ] || [[ " $CHECKS " == *" $(basename "$4" .js) "* ]] || return 0; echo "== $*"; timeout 420 "$@" 2>&1 | tail -60; [ "${PIPESTATUS[0]}" = 0 ] || { BAD=1; echo "== that failed"; }; }
{
  node -e "require('playwright-core').webkit.launch().then(async b => { console.log('WebKit', b.version()); await b.close(); })"
  mkdir -p dist/open && sed 's/<meta http-equiv="Content-Security-Policy"[^>]*>//' dist/app.html > dist/open/app.html # its rules keep Playwright's own scripts out, too
  export PAGE=dist/open/app.html
  KIND=iPhone try node -r ./test/webkit.js test/menus.js
  KIND=iPad try node -r ./test/webkit.js test/menus.js ways keys solo
  try node -r ./test/webkit.js test/tumble.js
  unset PAGE; [ -n "$2" ] || try node -r ./test/webkit.js test/menus.js profile # a photo. The old one can't make it as small here as an iPhone does
  PAGE=dist/open/app.html KIND=iPhone try node -r ./test/webkit.js test/sets.js
  try node -r ./test/webkit.js test/closed.js
  try node -r ./test/webkit.js test/play.js 393 760 /tmp/s/play 2
  for g in two duel mixed; do ONLY=$g try node -r ./test/webkit.js test/onephone.js; done
  try node -r ./test/webkit.js test/calls.js
  try node -r ./test/webkit.js test/mycard.js
  try node -r ./test/webkit.js test/themes.js /tmp/s/themes
  exit $BAD
} 2>&1 | tee "$OUT/notes.txt"; R=${PIPESTATUS[0]}
cp -r /tmp/s "$OUT/pictures" 2>/dev/null; exit "$R"

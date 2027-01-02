#!/bin/bash
# The way updates take: app/offer.js puts an app into a release and a package, and Depot.java reads them. Without a word it uses
# check/depot.js as a stand-in, with "real" it looks at GitHub the way a phone does.
set -e
cd "$(dirname "$0")/.."; W=$(mktemp -d); J=app/src/github/java/com/warrenpeace113/mahjong; T="java -cp $W:$W/json.jar com.warrenpeace113.mahjong.DepotTest"
curl -fsS -m 60 -o $W/json.jar https://repo1.maven.org/maven2/org/json/json/20240303/json-20240303.jar
javac -d $W -cp $W/json.jar $J/Depot.java check/java/DepotTest.java
HERE="https://github.com/Warrenpeace113/Mahjong/releases/latest/download" BOX=https://ghcr.io/warrenpeace113/mahjong
if [ "$1" != real ]; then
  V=$(tr -d '[:space:]' < VERSION); head -c 900000 /dev/urandom > $W/app.apk; node check/depot.js 8099 & D=$!; trap "kill $D" EXIT; sleep 1
  REGISTRY=http://127.0.0.1:8099 TOKEN=x GITHUB_REPOSITORY=Warrenpeace113/Mahjong node app/offer.js $W/app.apk 600000 $V
  node app/offer.js note $W/app.apk 600000 $V > $W/offer.json; curl -fsS -X POST --data-binary @$W/offer.json "http://127.0.0.1:8099/stand-in?file=offer.json"; curl -fsS -X POST --data-binary @$W/app.apk "http://127.0.0.1:8099/stand-in?file=Mahjong.apk"
  $T stand-in http://127.0.0.1:8099 600000 $V $W/app.apk
else # what a phone sees, which has no key
  GOOD=0; for P in "$HERE" "$BOX"; do echo "== $P"; $T real "$P" 2>&1 | cut -c1-300 && [ "${PIPESTATUS[0]}" = 0 ] && GOOD=$((GOOD + 1)) || echo "Nobody sees anything there."; done
  echo "== both, the way the app looks"; $T real "$HERE $BOX"; echo "$GOOD of 2 places are open to everybody."; [ "$2" != sure ] || [ $GOOD = 2 ]
fi

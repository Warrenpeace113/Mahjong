#!/bin/bash
# The way updates take: app/offer.js puts an app into a package, and Depot.java reads it. Without a word it uses check/depot.js, with
# "real" GitHub, where it puts the newest release. (Reading that back only works once the package is public.)
set -e
cd "$(dirname "$0")/.."; W=$(mktemp -d); J=app/src/main/java/com/warrenpeace113/mahjong; T="java -cp $W:$W/json.jar com.warrenpeace113.mahjong.DepotTest"
curl -fsS -m 60 -o $W/json.jar https://repo1.maven.org/maven2/org/json/json/20240303/json-20240303.jar
javac -d $W -cp $W/json.jar $J/Depot.java check/java/DepotTest.java
if [ "$1" != real ]; then
  V=$(tr -d '[:space:]' < VERSION); head -c 900000 /dev/urandom > $W/app.apk; node check/depot.js 8099 & D=$!; trap "kill $D" EXIT; sleep 1
  REGISTRY=http://127.0.0.1:8099 TOKEN=x GITHUB_REPOSITORY=Warrenpeace113/Mahjong node app/offer.js $W/app.apk 600000 $V
  $T stand-in http://127.0.0.1:8099/warrenpeace113/mahjong 600000 $V $W/app.apk
else
  gh release download latest -p Mahjong.apk -D $W
  I=$($(ls -d "$ANDROID_HOME"/build-tools/* | tail -1)/aapt2 dump badging $W/Mahjong.apk | head -1); B=$(sed "s/.*versionCode='\([0-9]*\)'.*/\1/" <<< "$I"); V=$(sed "s/.*versionName='\([^ ']*\).*/\1/" <<< "$I"); echo "the newest release: $V ($B)"
  node app/offer.js $W/Mahjong.apk $B $V
  node check/depot.js 8098 through & D=$!; trap "kill $D" EXIT; sleep 1; $T real http://127.0.0.1:8098/warrenpeace113/mahjong; echo "With the owner's key it can be read. And without:"
  $T real https://ghcr.io/warrenpeace113/mahjong || { echo "Nobody else can read it yet. That comes with: github.com/users/Warrenpeace113/packages/container/mahjong/settings, Change visibility, Public"; [ "$2" != sure ]; }
fi

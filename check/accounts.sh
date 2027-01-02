#!/bin/bash
# What the game does with the studio's Firebase project, tried with Google's own stand-ins for it (see .github/workflows/check.yml): signing in, keeping the progress,
# the rules of both databases, and a match through the one that stands between phones.
cd "$(dirname "$0")/../game" || exit 1; BAD=0; AT='http://127.0.0.1:9000/?ns=demo-mahjong-default-rtdb'
REAL=1 node test/fire.js || BAD=1
AT=$AT node test/line.js || BAD=1
CLOUD_JSON="{\"key\":\"test\",\"project\":\"demo-mahjong\",\"mail\":\"studio@example.com\",\"base\":\"$AT\"}" python3 build.py > /dev/null && BASE=real APP=net timeout 400 node test/online.js duel || BAD=1
BASE=real timeout 100 node test/app.js codes || BAD=1
exit $BAD

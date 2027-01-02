#!/bin/bash
# Does the studio's real Firebase project answer the way the game needs it? It makes no account: it only knocks, and leaves a word in a room
# nobody else knows, which it clears again. check/cloud.sh
cd "$(dirname "$0")/../game" || exit 1; BAD=0; v() { python3 -c "import json;print(json.load(open('cloud.json'))['$1'])"; }; KEY=$(v key); P=$(v project)
A=$(curl -sS -m 30 -H 'content-type: application/json' -d '{"email":"nobody@example.com","password":"not-a-real-one","returnSecureToken":true}' "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$KEY" | tr -d '\n ' | grep -o '"message":"[^"]*"' | head -1)
echo "signing in as nobody: $A"; grep -qE 'INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND' <<< "$A" && echo "ok  email and password are switched on" || BAD=1
F=$(curl -sS -m 30 -w ' %{http_code}' "https://firestore.googleapis.com/v1/projects/$P/databases/(default)/documents/players/nobody" | tr -d '\n' | tr -s ' '); echo "looking at an account without signing in: ${F:0:260}"; grep -q ' 403$' <<< "$F" && grep -q PERMISSION_DENIED <<< "$F" && ! grep -qi "has not been used\|disabled" <<< "$F" && echo "ok  Firestore is there and lets no stranger in" || BAD=1
AT=$(v base) timeout 90 node test/line.js || BAD=1
exit $BAD

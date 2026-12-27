#!/bin/bash
# Whether a phone goes along with the change of keys (app/sign.sh). check/emulator.sh <API level> <folder> keys starts it. In check/keys
# are five copies of the app, with the build numbers 1 to 5 (see .github/workflows/check.yml):
#   1  the way people had it, with the old key          2, 4  with the new key, for which the old one vouches
#   3  with the old key alone, as anybody could make it    5  the old key vouches for the key of a stranger
API=$1; A=com.warrenpeace113.mahjong.one; cd "$(dirname "$0")/keys" || exit 1; BAD=0
is() { if [ "$1" = "$2" ]; then echo "ok  API $API: $3"; else echo "FAILED  API $API: $3 ($1 instead of $2)"; BAD=1; fi; }
num() { adb shell dumpsys package $A | tr -d '\r' | sed -n 's/.*versionCode=\([0-9]*\).*/\1/p' | head -1; }
put() { SAID=$(timeout 240 adb install -r "$1.apk" 2>&1 | tr -d '\r' | grep -v "^$" | tail -1); echo "    $1: $SAID"; }
mark() { adb shell "run-as $A cat mark" 2>&1 | tr -d '\r'; }
runs() { adb logcat -c; adb shell monkey -p $A -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1; sleep 12; adb shell "ps -A 2>/dev/null || ps" | tr -d '\r' | grep -c "$A\$"; }
echo "Android $(adb shell getprop ro.build.version.release | tr -d '\r'), API $(adb shell getprop ro.build.version.sdk | tr -d '\r'), $(adb shell getprop ro.build.version.security_patch | tr -d '\r')"
adb uninstall $A > /dev/null 2>&1
put 1; is "$(num)" 1 "the app as people had it"; adb shell "run-as $A sh -c 'echo kept > mark'"; is "$(mark)" kept "something of theirs is in it"
put 2; is "$(num)" 2 "it takes the update with the new key"; is "$(mark)" kept "and nothing is lost"; is "$(runs)" 1 "and it starts"
adb shell dumpsys package $A | tr -d '\r' | grep -m2 -i "signatures" | cut -c1-240
if [ "$API" -ge 28 ]; then
  put 3; is "$(num)" 2 "the old key alone is good for nothing now"; is "$(grep -c INCOMPATIBLE <<< "$SAID")" 1 "because of the key"
  put 5; is "$(num)" 2 "and can't bring in a stranger"; is "$(grep -c INCOMPATIBLE <<< "$SAID")" 1 "because of the key"
else
  put 3; is "$(num)" 3 "this Android goes on with the old key"
fi
adb reboot; sleep 15; timeout 200 adb wait-for-device; for i in $(seq 1 100); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 8
is "$(mark)" kept "after switching the phone off and on it's still there"
put 4; is "$(num)" 4 "and takes the next update"; is "$(mark)" kept "and still nothing is lost"; is "$(runs)" 1 "and it starts"
[ $BAD = 0 ] && echo "ALL GOOD on API $API"; exit $BAD

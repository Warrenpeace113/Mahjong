#!/bin/bash
# Starts an Android emulator and runs device.js on it: check/emulator.sh <API level> <folder for pictures and notes> [steps of device.js]
API=$1; OUT=$2; shift 2; mkdir -p "$OUT"
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
IMAGE="system-images;android-$API;google_apis;x86_64"
[ -n "$CI" ] && sudo rm -rf "$ANDROID_HOME/ndk" /usr/share/dotnet /opt/ghc # room for the phone's storage on GitHub's machine
yes | sdkmanager --licenses > /dev/null 2>&1
sdkmanager --install emulator platform-tools "$IMAGE" > "$OUT/sdk.txt" 2>&1 || { sdkmanager --list 2>/dev/null | grep "system-images;android-3[4-9]" > "$OUT/images.txt"; echo "no image for API $API" | tee "$OUT/notes.txt"; exit 1; }
echo no | avdmanager create avd --force -n phone -k "$IMAGE" -d pixel_6 >> "$OUT/sdk.txt" 2>&1
sed -i '/^hw.cpu.ncore\|^hw.ramSize\|^hw.keyboard=\|^hw.lcd\|^skin\|^disk.dataPartition.size/d' "$ANDROID_AVD_HOME/phone.avd/config.ini"
printf 'hw.cpu.ncore=%s\nhw.ramSize=2816\nhw.keyboard=no\nhw.lcd.width=720\nhw.lcd.height=1600\nhw.lcd.density=280\ndisk.dataPartition.size=4096M\n' "$(nproc)" >> "$ANDROID_AVD_HOME/phone.avd/config.ini"
pkill -f gradle 2>/dev/null; echo "$(nproc) processors, $(free -m | awk '/Mem/{print $2" MB, "$7" MB free"}')" | tee "$OUT/host.txt" # GitHub's machine is small: with too large a phone inside, it runs out of memory
emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -camera-back none -camera-front none -dns-server 8.8.8.8,1.1.1.1 > "$OUT/emulator.txt" 2>&1 &
E=$!; sleep 5; kill -0 $E 2>/dev/null || { echo "the emulator did not start" | tee "$OUT/notes.txt"; exit 1; }
timeout 120 adb wait-for-device
for i in $(seq 1 200); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done
[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] || { echo "Android $API did not start" | tee "$OUT/notes.txt"; timeout 20 adb logcat -d 2>&1 | tail -300 > "$OUT/log.txt"; exit 1; }
# what the phone says, kept outside of it as it comes, in case it stops answering
(while kill -0 $E 2>/dev/null; do adb logcat -v time 2>/dev/null; sleep 2; done > /tmp/live.txt) & L=$!
(while kill -0 $E 2>/dev/null; do echo "$(date +%T) $(timeout 10 adb shell 'cat /proc/loadavg; grep -E "MemAvailable|SwapFree" /proc/meminfo' 2>&1 | tr -s ' \n' ' ') host $(cut -d' ' -f1 /proc/loadavg) $(ps -o rss= -p $E | awk '{print int($1/1024)}')MB of $(free -m | awk '/Mem/{print $7}') free"; sleep 15; done > "$OUT/load.txt") & M=$!
# should it freeze, what is it busy with? It switches itself off about a minute later
[ -n "$CI" ] && sudo apt-get install -y gdb > /dev/null 2>&1
(N=0; while kill -0 $E 2>/dev/null; do if timeout 6 adb shell true > /dev/null 2>&1; then N=0; else N=$((N+1)); fi
  if [ $N = 2 ]; then { date +%T; top -H -b -d 4 -n 2 -p $E | awk '/^top/{n++} n>1' | head -36; sudo timeout 60 gdb -p $E -batch -ex "set pagination off" -ex "thread apply all bt 16" 2>&1 | grep -E "^Thread|^#" | cut -c1-240 | head -4000; } > "$OUT/stuck.txt"; fi; sleep 3; done) & N=$!
timeout 1200 node check/device.js "$OUT" "$@"; R=$?
kill $L $M $N 2>/dev/null; tail -n 2500 /tmp/live.txt | cut -c1-400 > "$OUT/live.txt"; grep -E "ANR in|FATAL|Fatal signal|lowmemorykiller|Out of memory|died|onRenderProcessGone|warrenpeace" /tmp/live.txt | tail -n 400 | cut -c1-300 > "$OUT/trouble.txt"
timeout 20 adb emu kill > /dev/null 2>&1; exit $R

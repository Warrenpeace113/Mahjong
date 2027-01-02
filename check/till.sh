#!/bin/bash
# What the app from Google Play makes of the answers it gets there, with a stand-in for Google Play (check/till)
cd "$(dirname "$0")/.." && T=$(mktemp -d) && javac -nowarn -d "$T" $(find check/till -name "*.java") app/src/play/java/com/warrenpeace113/mahjong/Outlet.java 2>&1 | grep -v "^Picked up\|^Note" ; java -cp "$T" com.warrenpeace113.mahjong.Till 2>&1 | grep -v "^Picked up"; R=${PIPESTATUS[0]}; rm -rf "$T"; exit $R

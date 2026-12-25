#!/bin/bash
# Builds the iPhone app on a Mac. With Apple's keys in the environment it goes to TestFlight, signed by Apple's own
# certificate. Without them it ends up in Mahjong.ipa, unsigned, which no iPhone takes as it is.
#   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_ISSUER_ID and APPLE_KEY (what is in the .p8 file): see README.md
#   APP_LINK: where friends get the app, for "Send the app to a friend"
set -eo pipefail
cd "$(dirname "$0")/.."
BUILD=${BUILD:-$(( ($(date +%s) - 1767225600) / 60 ))} VERSION=$(tr -d '[:space:]' < VERSION) T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
python3 game/build.py
cp game/dist/app.html app/src/main/assets/index.html
echo "Mahjong $VERSION, build $BUILD"
xcodebuild archive -project ios/Mahjong.xcodeproj -scheme Mahjong -destination 'generic/platform=iOS' -archivePath "$T/Mahjong.xcarchive" -derivedDataPath "$T/work" \
  CODE_SIGNING_ALLOWED=NO DEVELOPMENT_TEAM="$APPLE_TEAM_ID" MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$BUILD" APP_LINK="$APP_LINK" > "$T/log.txt" 2>&1 || { grep -E 'error|FAILED' "$T/log.txt" | head -40; exit 1; }
if [ -n "$APPLE_KEY" ]; then
  printf '%s\n' "$APPLE_KEY" > "$T/key.p8"
  cat > "$T/export.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>signingStyle</key><string>automatic</string>
  <key>teamID</key><string>$APPLE_TEAM_ID</string>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PLIST
  xcodebuild -exportArchive -archivePath "$T/Mahjong.xcarchive" -exportPath "$T/export" -exportOptionsPlist "$T/export.plist" \
    -allowProvisioningUpdates -authenticationKeyPath "$T/key.p8" -authenticationKeyID "$APPLE_KEY_ID" -authenticationKeyIssuerID "$APPLE_ISSUER_ID"
  echo "On its way to TestFlight."
else
  mkdir "$T/Payload" && cp -R "$T/Mahjong.xcarchive/Products/Applications/Mahjong.app" "$T/Payload/"
  (cd "$T" && zip -qry Mahjong.ipa Payload) && mv "$T/Mahjong.ipa" .
  echo "Mahjong.ipa, unsigned. Apple's keys aren't here yet, so it doesn't go to TestFlight."
fi
[ -z "$GITHUB_OUTPUT" ] || echo "build=$BUILD" >> "$GITHUB_OUTPUT"

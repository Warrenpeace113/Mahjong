#!/bin/bash
# Signs the app: app/sign.sh <the app as gradle made it> <where the signed one goes>
#
# A phone only takes an update that comes with the same key as the app it has. The first key, mahjong.keystore, lay open in this
# repository, where anybody could take it. So from version 1.4.2 on there is another one: its public half is signing.pem, and the
# private half is 64 letters and digits that GitHub keeps as the secret SIGNING_KEY. The old key vouches for the new one. Phones from
# Android 9 on take that as its successor, and from then on nothing that only has the old key. Android 8 knows nothing of successors
# and stays with the old one, which is why it is still used here.
#
# For a try with some other key: SIGNING_KEY=<64 letters and digits> CERT=<its public half> app/sign.sh ...
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); CERT=${CERT:-$HERE/signing.pem}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
say() { echo "::error::$1"; exit 1; }

# The secret may have been pasted with all the words around it. Then a key is made of its 64 letters and digits (SEC 1, curve P-256)
python3 - "$T/new.der" <<'P' || say "The secret SIGNING_KEY isn't there, or it has no key in it. README.md says how to put it there."
import os, re, sys
t = os.environ.get('SIGNING_KEY', '')
k = re.search(r'(?<![0-9A-Za-z])[0-9A-Fa-f]{64}(?![0-9A-Za-z])', t) or re.fullmatch('[0-9A-Fa-f]{64}', re.sub(r'\s', '', t))
if not k: sys.exit(1)
open(sys.argv[1], 'wb').write(bytes.fromhex('30310201010420' + k[0] + 'a00a06082a8648ce3d030107'))
P
openssl pkcs8 -topk8 -nocrypt -inform DER -in "$T/new.der" -outform DER -out "$T/new.pk8"
[ "$(openssl pkey -inform DER -in "$T/new.pk8" -pubout)" = "$(openssl x509 -in "$CERT" -noout -pubkey)" ] || say "The secret SIGNING_KEY is a key, but not the one that belongs to this app."
[ $# = 2 ] || { echo "The key is the right one."; exit 0; }

S=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)/apksigner; OLD=(--ks "$HERE/mahjong.keystore" --ks-key-alias mahjong --ks-pass pass:mahjong-key); NEW=(--key "$T/new.pk8" --cert "$CERT")
# all that the old key is still good for: what it signed may be replaced by what the new one signs, and keeps its data
"$S" rotate --out "$T/line" --old-signer "${OLD[@]}" --set-installed-data true --set-shared-uid false --set-permission false --set-rollback false --set-auth false --new-signer "${NEW[@]}"
"$S" sign --lineage "$T/line" --rotation-min-sdk-version 28 --v4-signing-enabled false "${OLD[@]}" --next-signer "${NEW[@]}" --out "$2" "$1"

# and what do phones say to that?
for P in "26 27 $(keytool -exportcert -rfc -keystore "$HERE/mahjong.keystore" -storepass mahjong-key -alias mahjong 2>/dev/null | openssl x509 -outform DER | sha256sum | cut -c1-64)" "28 99 $(openssl x509 -in "$CERT" -outform DER | sha256sum | cut -c1-64)"; do
  read -r FROM TO WHO <<< "$P"; SAYS=$("$S" verify --print-certs --min-sdk-version "$FROM" --max-sdk-version "$TO" "$2")
  grep -q "certificate SHA-256 digest: $WHO" <<< "$SAYS" || { echo "$SAYS"; say "This isn't signed the way it should be, for API $FROM and up."; }
done
echo "Signed: the old key for Android 8, its successor for everything newer."

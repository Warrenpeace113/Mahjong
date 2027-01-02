#!/bin/bash
# Signs the bundle for Google Play: app/upload.sh <the bundle as gradle made it> <where the signed one goes>
#
# In Google Play it's Google that signs the app, with a key that never leaves Google. What we sign is the bundle on its way there, so that
# Google knows it comes from the studio. That is the upload key. It is worked out from the secret SIGNING_KEY (upload-key.py), and its public
# half is upload.pem. If it's ever lost or gets around, Google takes another one: Play Console, Play app signing, "Request upload key reset".
#
# app/upload.sh cert   writes down the public half, for upload.pem. Only needed once.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); CERT=${CERT:-$HERE/upload.pem}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; umask 077
say() { echo "::error::$1" >&2; exit 1; }
python3 "$HERE/upload-key.py" "$T/key.der" || say "There is no upload key without the secret SIGNING_KEY."
openssl pkey -inform DER -in "$T/key.der" -out "$T/key.pem"; openssl pkey -in "$T/key.pem" -check -noout > /dev/null
if [ "${1:-}" = cert ]; then openssl req -x509 -new -key "$T/key.pem" -sha256 -days 18250 -subj "/O=Greyhaven Interactive/CN=Greyhaven Interactive, upload key"; exit 0; fi
[ "$(openssl pkey -in "$T/key.pem" -pubout)" = "$(openssl x509 -in "$CERT" -noout -pubkey)" ] || say "upload.pem belongs to another key."
openssl pkcs12 -export -inkey "$T/key.pem" -in "$CERT" -name upload -out "$T/key.p12" -passout pass:for-now
cp "$1" "$T/app.aab"; zip -qd "$T/app.aab" 'META-INF/MANIFEST.MF' 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.DSA' 'META-INF/*.EC' > /dev/null 2>&1 || true # what gradle signed it with
jarsigner -keystore "$T/key.p12" -storetype PKCS12 -storepass for-now -sigalg SHA256withRSA -digestalg SHA-256 -signedjar "$2" "$T/app.aab" upload > "$T/says.txt" || { cat "$T/says.txt"; say "The bundle could not be signed."; }
jarsigner -verify -strict -keystore "$T/key.p12" -storepass for-now "$2" > "$T/says.txt" 2>&1 || true; grep -q "^jar verified" "$T/says.txt" || { cat "$T/says.txt"; say "The bundle isn't signed the way it should be."; }
echo "Signed with the upload key: $(openssl x509 -in "$CERT" -noout -fingerprint -sha256)"

#!/bin/bash
# Makes up a signing key for a try: check/key.sh <name> puts its 64 letters and digits into <name>.hex and its public half into <name>.pem
set -euo pipefail
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -keyout "$1.key" -out "$1.pem" -days 999 -subj "/CN=$(basename "$1")" 2>/dev/null
openssl pkey -in "$1.key" -outform DER -traditional | tail -c +8 | head -c 32 | od -An -tx1 | tr -d ' \n' > "$1.hex"; rm "$1.key"

#!/usr/bin/env python3
# The upload key for Google Play, out of the secret SIGNING_KEY: app/upload-key.py <where it goes>
#
# Google wants an RSA key for what is sent there, and SIGNING_KEY is one of another kind. So an RSA key is worked out from it, in a way that
# always leads to the same one and that nobody can follow without the secret. That way there is only one secret to keep.
import hashlib, hmac, os, re, sys
BITS, NAME = 3072, b'Greyhaven Interactive, upload key for Google Play, number 1'
t = os.environ.get('SIGNING_KEY', '')
k = re.search(r'(?<![0-9A-Za-z])[0-9A-Fa-f]{64}(?![0-9A-Za-z])', t) or re.fullmatch('[0-9A-Fa-f]{64}', re.sub(r'\s', '', t))
if not k: sys.exit("The secret SIGNING_KEY isn't there, or it has no key in it.")
seed = hmac.new(bytes.fromhex(k[0]), NAME, hashlib.sha256).digest()
def number(what, bits): return int.from_bytes(b''.join(hmac.new(seed, f'{what} {i}'.encode(), hashlib.sha256).digest() for i in range((bits + 255) // 256)), 'big') >> (-bits % 256)
SMALL = [n for n in range(3, 2000, 2) if all(n % d for d in range(3, int(n ** .5) + 1, 2))]
def prime(c, what): # Miller-Rabin, 40 rounds
    if any(c % p == 0 for p in SMALL): return False
    d, s = c - 1, 0
    while d % 2 == 0: d, s = d // 2, s + 1
    for i in range(40):
        x = pow(2 + number(f'{what} round {i}', 256), d, c)
        if x in (1, c - 1): continue
        for _ in range(s - 1):
            x = x * x % c
            if x == c - 1: break
        else: return False
    return True
def find(which):
    n, h = 0, BITS // 2
    while True:
        c = number(f'{which} try {n}', h) | 3 << h - 2 | 1; n += 1
        if c % 65537 != 1 and prime(c, f'{which} try {n}'): return c
p, q = sorted((find('first'), find('second')), reverse=True); e = 65537; d = pow(e, -1, (p - 1) * (q - 1)); assert abs(p - q) >> BITS // 2 - 100 and (p * q).bit_length() == BITS
def der(tag, b): n = len(b); l = bytes([n]) if n < 128 else bytes([128 + (n.bit_length() + 7) // 8]) + n.to_bytes((n.bit_length() + 7) // 8, 'big'); return bytes([tag]) + l + b
whole = lambda x: der(2, x.to_bytes(x.bit_length() // 8 + 1, 'big'))
with os.fdopen(os.open(sys.argv[1], os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'wb') as f: f.write(der(0x30, b''.join(map(whole, (0, p * q, e, d, p, q, d % (p - 1), d % (q - 1), pow(q, -1, p))))))

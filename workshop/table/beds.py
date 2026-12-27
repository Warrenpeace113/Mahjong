"""The sounds that lie under a match the whole time. Each goes round without a seam."""
from lib import *
def texture(clips, sec, grain=2., seed=1, edge=None): # many short pieces of the same kind of sound laid over one another, so nothing repeats
    r = np.random.default_rng(seed); out = np.zeros((int(sec * SR), 2), np.float32); g = int(grain * SR); e = int((edge or grain / 2) * SR); step = g - e; n = max(1, round(len(out) / step)); at = [round(i * len(out) / n) for i in range(n)]; w = np.ones(g, np.float32); w[:e] = np.sin(np.linspace(0, np.pi / 2, e)); w[-e:] = np.cos(np.linspace(0, np.pi / 2, e))
    clips = [mono(c) for c in clips]; clips = [c * (.05 / np.sqrt((c ** 2).mean())) for c in clips]
    for ch in (0, 1):
        last = -1
        for a in at:
            k = r.integers(len(clips)); k = (k + 1) % len(clips) if k == last and len(clips) > 1 else k; last = k; c = clips[k]; i = r.integers(0, max(1, len(c) - g)); s = c[i:i + g]; s = np.pad(s, (0, g - len(s))) * w; idx = (a + ch * step // 2 + np.arange(g)) % len(out); out[idx, ch] += s
    return out
def drift(sec, lo, hi, every=4., seed=3, power=1.): # a slow wandering between two values that ends where it began
    r = np.random.default_rng(seed); n = max(3, round(sec / every)); p = r.random(n) ** power; k = np.arange(-2, n + 3) * sec / n; from scipy.interpolate import CubicSpline; c = CubicSpline(k, [p[i % n] for i in range(-2, n + 3)]); return (lo + (hi - lo) * np.clip(c(T(sec)), 0, 1)).astype(np.float32)
def circ(f, x, m=1.5): # run a filter over something that goes round
    k = int(m * SR); return f(np.concatenate([x[-k:], x, x[:k]]))[k:-k]
def breeze(sec, base=404, seed=11, wide=.95, fast=.1, hiss=.13, every=3.9, low=.1, deep=.42): # wind: noise that opens and closes, gust by gust
    n = int(sec * SR); out = np.zeros((n, 2), np.float32); slow = drift(sec, 0, 1, every, seed); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    for ch in (0, 1):
        F = np.fft.rfft(np.random.default_rng(seed + ch).normal(size=n)); y = np.zeros(n); c = base * 2 ** (1.5 * slow - .4 + .25 * drift(sec, -1, 1, 1.1, seed + 3 + ch))
        for b in np.geomspace(120, 5000, 16): h = np.exp(-(np.log2(f / b) / .3) ** 2); d = np.log2(b / c); y += np.fft.irfft(F * h, n) * np.exp(-(d / (wide * np.where(d > 0, 1.6, 1.))) ** 2) * (400 / b) ** .5
        y += hiss * np.fft.irfft(F * (f > 1500) * (2000 / f), n) * slow + low * np.fft.irfft(F * np.exp(-(np.log2(f / 90) / .8) ** 2), n); out[:, ch] = y * (deep + (1 - deep) * slow ** 1.3) * (1 + fast * drift(sec, -1, 1, .5, seed + 9 + ch))
    return out / np.sqrt((out ** 2).mean()) * .05
def bed(name, x, to): # its loudness as a whole
    x = np.asarray(x, np.float32); x = x * DB(to - lufs(np.concatenate([x, x[:SR]]))); p = np.abs(x).max(); x = x if p < .9 else limit(np.concatenate([x[-SR:], x, x[:SR]]), -1)[SR:-SR]; sf.write(f'out/bed-{name}.wav', x, SR, subtype='PCM_16'); print(f'{name:8s} {len(x) / SR:.1f} s, {lufs(x):.1f} LUFS, peak {20 * np.log10(np.abs(x).max()):.0f} dB | {hear(x, 7)}', flush=True); return x
B = {}
def make(want=None):
    go = lambda n: want is None or n in want
    if go('birds'): B['birds'] = bed('birds', circ(lambda x: E(x, ('hp', 260), ('hi', 6500, -2)), loop(raw('birds', 0, 44), 36, 5)) + .12 * breeze(36, 480, 4), -30)
    if go('brook'): B['brook'] = bed('brook', circ(lambda x: E(x, ('hp', 140), ('hi', 7000, -2)), loop(raw('stream', 62, 92), 25, 4)), -30)
    if go('night'):
        x = mono(raw('summer-night')); a, b = x[:int(30 * SR)], x[int(17 * SR):int(47 * SR)]; y = np.stack([a + .35 * b, b + .35 * a], 1); B['night'] = bed('night', circ(lambda x: E(x, ('hp', 180), ('pk', 5200, -4, 1.2)), loop(y, 26, 3)), -30)
    if go('fire'):
        x = mono(raw('fireplace')); hiss = texture([E(x, ('hp', 300), ('lp', 7000))], 24, 3, 2, 1.2); out = hiss * .45; r = np.random.default_rng(8); low = circ(lambda v: E(v, ('hp', 45), ('lp', 170)), r.normal(size=(int(24 * SR), 2)).astype(np.float32)); out += low * drift(24, .15, .5, .5, 9)[:, None] * .5; t = 0
        cl = [E(trim(clean(esc(k), 2)), ('hp', 900)) for k in ('4-182368-A', '3-158476-A', '3-145774-A')]
        for c in cl: put(out, fade(c, .3, .5) * (.05 / np.sqrt((c ** 2).mean())) * 1.0, r.uniform(0, 24), 1, r.uniform(-.5, .5))
        while t < 24: # crackles
            t += r.exponential(.16); s = .0015 + r.random() ** 3 * .012; n = int(s * 8 * SR); p = r.normal(size=n) * np.exp(-np.arange(n) / (s * SR)); f = 700 * 2 ** (r.random() * 3); b, a = S.iirpeak(f, .9, fs=SR); p = S.lfilter(b, a, p); put(out, (p * np.minimum(1, np.arange(n) / 20)).astype(np.float32), t % 24, .05 + r.random() ** 6 * .55, r.uniform(-.7, .7))
        out = circ(lambda v: E(v, ('lo', 240, -7)), out); out = limit(out * (.35 / np.percentile(np.abs(out), 99.97)), -9); B['fire'] = bed('fire', out, -31)
    if go('rain'): B['rain'] = bed('rain', circ(lambda x: E(x, ('hp', 130), ('hi', 6000, -2)), texture([esc(k) for k in ('1-50060-A', '4-181286-A', '2-82367-A', '5-198321-A', '5-181766-A')], 24, 3.2, 4, 1.5)) * drift(24, .8, 1.1, 5, 2)[:, None], -30)
    if go('waves'):
        cl = [clean(esc(k), 1.0, -12) for k in ('4-182613-A', '4-182613-B', '5-208810-A', '5-208810-B', '2-133863-A', '4-204618-A')]; out = texture(cl, 32, 4.6, 5, 1.6) * .8; r = np.random.default_rng(4); t = 1.
        while t < 32: # long swells that run up the beach and slide back
            d = r.uniform(5, 7.5); n = int(d * SR); z = r.normal(size=(n, 2)).astype(np.float32); u = np.linspace(0, 1, n); up = np.clip(u / .38, 0, 1) ** 2.2 * np.clip((1 - u) / .62, 0, 1) ** 1.5; body = E(z, ('hp', 90), ('lp', 650)) * up[:, None]; foam = E(z, ('hp', 1400), ('lp', 7000)) * (np.clip((u - .28) / .2, 0, 1) * np.clip((1 - u) / .55, 0, 1) ** 1.3)[:, None]; put(out, body * .22 + foam * .10, t, r.uniform(.8, 1.2), r.uniform(-.4, .4)); t += d * r.uniform(.75, .95)
        B['waves'] = bed('waves', circ(lambda x: E(x, ('hp', 70), ('hi', 6000, -2)), out), -29)
    if go('wind'): w = breeze(30, 390, 29); u = drift(30, 0, 1, 3.9, 29); n = int(30 * SR); r = np.random.default_rng(77); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1; F = np.fft.rfft(r.normal(size=n)); c = 470 * 2 ** (1.1 * u + .2 * drift(30, -1, 1, .9, 5)); y = sum(np.fft.irfft(F * np.exp(-(np.log2(f / b) / .035) ** 2), n) * np.exp(-(np.log2(b / c) / .07) ** 2) for b in np.geomspace(380, 1200, 36)); y = y / np.abs(y).std() * .05 * np.clip(u - .25, 0, 1) ** 1.5; B['wind'] = bed('wind', w + .5 * st(y.astype(np.float32)), -31) # with a thin whistle in the stronger gusts
    if go('people'):
        x = raw('coffee-shop'); out = np.zeros((int(27 * SR), 2), np.float32); r = np.random.default_rng(6)
        for sp, g, p in ((1., 1, 0), (.95, .8, -.7), (1.06, .8, .7), (.9, .6, .2)): # one room of people laid over itself: a murmur without words
            y = speed(x, sp); y = loop(y, len(y) / SR - 2.2, 2); i = r.integers(len(y)); y = np.roll(y, i, 0); reps = int(np.ceil(27 * SR / len(y))) + 1; y = np.concatenate([y] * reps)[:int(29.5 * SR)]; put(out, loop(y, 27, 2.4), 0, g, p * .8)
        out = circ(lambda v: E(v, ('hp', 230), ('hi', 5000, -4)), out); w = circ(lambda v: wet(v, room(1.1, 4000, .015, 31)), out, 3); B['people'] = bed('people', out * .72 + w * .34, -31)
    if go('jungle'):
        x = mono(raw('summer-night')); a, b = speed(x, .74), speed(x, 1.22); out = np.zeros((int(30 * SR), 2), np.float32); L = loop(np.stack([a[:int(33 * SR)], a[int(20 * SR):int(53 * SR)]], 1), 30, 3); H = loop(np.stack([b[int(4 * SR):int(37 * SR)], b[:int(33 * SR)]], 1), 30, 3); out += E(L, ('hp', 1500)) * drift(30, .5, 1, 6, 1)[:, None] + .55 * E(H, ('hp', 2500)) * drift(30, .1, 1, 5, 2)[:, None]
        k = np.sqrt((out ** 2).mean()); out *= .05 / k; bb = loop(raw('birds', 90, 129), 30, 5); out += .75 * E(speed(np.concatenate([bb, bb]), .72)[:int(30 * SR)] if False else bb, ('hp', 700)) * (.05 / np.sqrt((bb ** 2).mean())); fr = [clean(esc(k), 1.4) for k in ('5-187201-A',)]; r = np.random.default_rng(2)
        for t in (2., 11.5, 19., 25.): put(out, E(fade(speed(fr[0], r.uniform(.9, 1.1)), .5, .9), ('hp', 300), ('lp', 5000)) * (.05 / np.sqrt((fr[0] ** 2).mean())), t, r.uniform(.25, .5), r.uniform(-.8, .8))
        B['jungle'] = bed('jungle', out + .3 * breeze(30, 300, 9) + .25 * loop(raw('stream', 10, 45), 30, 4) * 4, -30)
    if go('stars'): # low, slow tones that swell and sink: a fifth, an octave, and a haze above them
        n = int(40 * SR); out = np.zeros((n, 2), np.float32); r = np.random.default_rng(3); t = T(40)
        for m, a in ((33, .8), (40, .8), (45, 1), (52, .7), (57, .6), (59, .28), (64, .4), (68, .16), (71, .2), (76, .12)):
            for ch in (0, 1):
                for det in (-1, 1): f = round((hz(m) * 2 ** (det * r.uniform(2, 5) / 1200)) * 40) / 40; out[:, ch] += (np.sin(2 * np.pi * f * t + r.uniform(0, 6.3)) + .25 * np.sin(2 * np.pi * 2 * f * t + r.uniform(0, 6.3))) * a * drift(40, .15, 1, r.uniform(6, 13), int(r.integers(1000))) * .5
        air = breeze(40, 1300, 13, .6, .05, .1, 8, 0) * 1.6; B['stars'] = bed('stars', circ(lambda v: wet(v, room(3.2, 3000, .02, 41)), out * .5, 5) * .9 + out * .3 + air, -31)
if __name__ == '__main__':
    make(sys.argv[1:] or None); picture([(k, v) for k, v in B.items()], '/tmp/s/beds2.png', 4)

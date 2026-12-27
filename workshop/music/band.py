"""A band made of single recorded notes (Versilian Studios' VCSL and VSCO 2 CE, both CC0). Used by the scores next to it."""
import re, os, glob, pickle, hashlib, numpy as np, soundfile as sf
from numba import njit
from scipy import signal as S
SR = 44100
V, O = '/home/claude/sgossner/vcsl/', '/home/claude/sgossner/vsco-2-ce/'
CACHE = '/home/claude/tune/cache/'; os.makedirs(CACHE, exist_ok=True)
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):  # 'F#4' -> 66 (C4 = 60)
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', n); return PC[m[1]] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def read(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True)
    if x.shape[1] > 2: x = x[:, :2]
    if sr != SR: x = S.resample_poly(x, SR, sr, axis=0).astype(np.float32)
    e = np.abs(x).max(1); p = e.max()
    if p < 1e-5: return x[:10]
    k = np.argmax(e > p * .02); k = max(0, k - int(.0015 * SR)); return x[k:]  # from just before the attack

def pitch(x, guess=None, lo=25, hi=4500):
    """The fundamental in Hz. guess: the note's name as a number, which may be whole octaves off."""
    m = x.mean(1); n = min(len(m), int(1.2 * SR)); a = int(.06 * SR) if n > .4 * SR else 0; w = m[a:n] * np.hanning(n - a); N = 1 << 18; F = np.abs(np.fft.rfft(w, N)); f = np.fft.rfftfreq(N, 1 / SR)
    def amp(h):
        i0, i1 = np.searchsorted(f, [h * .975, h * 1.026]); return F[i0:i1].max() if i1 > i0 else 0
    best = None
    for k in range(-2, 3):
        c = hz(guess + 12 * k)
        if not lo < c < hi: continue
        s = sum(amp(c * h) * w for h, w in zip(range(1, 9), (1, .9, .8, .6, .5, .4, .3, .3))) - .9 * sum(amp(c * (h + .5)) for h in range(0, 4))
        if best is None or s > best[0]: best = (s, k, c)
    _, k, c = best; got = []
    for h in (1, 2, 3):
        i0, i1 = np.searchsorted(f, [c * h * .965, c * h * 1.036]); j = i0 + np.argmax(F[i0:i1])
        if 0 < j < len(F) - 1: a0, b0, g0 = np.log(F[j - 1:j + 2] + 1e-12); d = .5 * (a0 - g0) / (a0 - 2 * b0 + g0 + 1e-12); got.append((F[j], f[1] * (j + d) / h))
    got.sort(reverse=True); return got[0][1], k

class Inst:
    """zones: note, layer -> recordings. rel: seconds to fade after a note ends. ring: notes sound until they have died away."""
    def __init__(self, name, files, rel=.12, ring=False, layers=None, gain=1., cut=None, tuned=True, att=0.):
        self.name, self.rel, self.ring, self.gain, self.tuned, self.att = name, rel, ring, gain, tuned, att
        key = CACHE + name + hashlib.md5(repr((sorted(files), cut, layers)).encode()).hexdigest()[:8] + '.pkl'
        if os.path.exists(key): self.z = pickle.load(open(key, 'rb')); return
        z = []
        for p, note, layer in files:
            x = read(p)
            if len(x) < 100: continue
            if cut: x = x[:int(cut * SR)]
            z.append([p, note, layer, x])
        if tuned:
            t = [pitch(x, midi(note)) for _, note, _, x in z]; k = int(np.median([v[1] for v in t])); out = []
            for (p, note, layer, x), (f, kk) in zip(z, t):
                m = 69 + 12 * np.log2(f / 440); want = midi(note) + 12 * k
                if kk != k or abs(m - want) > .7: m = want  # a doubtful reading: believe the name
                out.append((m, layer, x))
            print(f'{name}: {len(out)} notes, octave {k:+d}, off by {np.std([o[0] - round(o[0]) for o in out]) * 100:.0f} cents')
        else: out = [(note, layer, x) for _, note, layer, x in z]
        # the same loudness for every note of a layer, so that no single one jumps out
        if tuned:
            for l in {o[1] for o in out}:
                r = {id(o[2]): loud(o[2]) for o in out if o[1] == l}; med = np.median(list(r.values())); out = [(m, a, x * (med / r[id(x)]) ** .7 if a == l else x) for m, a, x in out]
        top = max(o[1] for o in out); ref = np.median([loud(o[2]) for o in out if o[1] == top]); self.z = [(m, a, (x * (.12 / ref)).astype(np.float32)) for m, a, x in out]
        pickle.dump(self.z, open(key, 'wb'))
    def zone(self, m, vel, rr):
        ls = sorted({a for _, a, _ in self.z}); want = ls[min(len(ls) - 1, int(vel * len(ls) * .999))]; l = [(abs(q - m), i) for i, (q, a, _) in enumerate(self.z) if a == want]
        d = min(l)[0]; near = [i for e, i in l if e < d + .3]; return self.z[near[rr % len(near)]]
def loud(x): # the loudest 60 ms
    e = (x ** 2).mean(1); n = int(.06 * SR); c = np.cumsum(np.r_[0, e]); return float(np.sqrt(np.max(c[n:] - c[:-n]) / n)) if len(e) > n else float(np.sqrt(e.mean()))

@njit(cache=True, fastmath=True)
def _voice(out, L, x, pos0, ratio, t0, n, gl, gr, att, hold, rel, sin_tab, W, T):
    ln = x.shape[0]
    for i in range(n):
        p = pos0 + i * ratio; k = int(p)
        if k >= ln - W - 1: break
        fr = p - k; ti = int(fr * T); a0 = 0.; a1 = 0.
        for j in range(-W + 1, W + 1):
            q = k + j
            if q >= 0: w = sin_tab[ti, j + W - 1]; a0 += w * x[q, 0]; a1 += w * x[q, 1]
        e = 1.
        if i < att: e = i / att
        if i > hold: e *= np.exp(-(i - hold) / rel)
        o = (t0 + i) % L; out[o, 0] += a0 * e * gl; out[o, 1] += a1 * e * gr
_W, _T = 8, 512
def _tab():
    t = np.zeros((_T, 2 * _W), np.float32)
    for i in range(_T):
        d = np.arange(-_W + 1, _W + 1) - i / _T; t[i] = np.sinc(d * .97) * .97 * (.5 + .5 * np.cos(np.pi * d / _W)) * (np.abs(d) < _W)
    return t
TAB = _tab()

def lag(x): # how long after its start a note is heard: when it reaches half its first height
    e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(441) / 441, 'same')); n = min(len(e), int(.35 * SR)); return float(np.argmax(e > e[:n].max() * .5))
LAG = {}
class Song:
    def __init__(self, beat, beats, seed=1):
        self.beat, self.beats, self.L = beat, beats, int(round(beat * beats * SR)); self.tracks, self.rng, self.rr, self.log = {}, np.random.default_rng(seed), {}, []
    def track(self, name): return self.tracks.setdefault(name, np.zeros((self.L, 2), np.float32))
    def play(self, name, inst, note, at, dur, vel=.7, pan=0., loose=.006, bend=0., wide=1.):
        """note: a number or a name. at, dur: in beats. vel: 0 to 1."""
        m = midi(note) if isinstance(note, str) else note; vel = float(np.clip(vel * (1 + self.rng.normal(0, .045)), .03, 1)); k = (inst.name, round(m)); r = self.rr[k] = self.rr.get(k, -1) + 1
        q, _, x = inst.zone(m, vel, r); late = LAG.setdefault(id(x), None) or LAG.__setitem__(id(x), lag(x)) or LAG[id(x)]
        if x.shape[1] == 1: x = np.repeat(x, 2, 1)
        x = np.ascontiguousarray(x); ratio = 2 ** ((m - q) / 12) if inst.tuned else 1. * 2 ** (bend / 12); t = at * self.beat * SR + self.rng.normal(0, loose) * SR - (0 if inst.name == 'd-glong' else min(late, .13 * SR) * .85)
        g = inst.gain * vel ** 1.35; th = (pan + 1) * np.pi / 4; gl, gr = np.cos(th) * 1.414 * g, np.sin(th) * 1.414 * g
        hold = 1e12 if inst.ring else dur * self.beat * SR; rel = max(1., inst.rel * SR / 3); n = int(min((len(x) - 20) / ratio, hold + rel * 7))
        if n > 0: _voice(self.track(name), self.L, x, 0., ratio, int(round(t)) % self.L, n, gl, gr, max(1., inst.att * SR), hold, rel, TAB, _W, _T)
        self.log.append((name, at, dur, m, vel))

# ---------- the desk ----------
def tile(x, k=3): return np.concatenate([x] * k)
def eq(x, *bands):
    """('hp', f), ('lp', f), ('lo', f, dB), ('hi', f, dB), ('pk', f, dB, q)"""
    for b in bands:
        f = b[1]; w = 2 * np.pi * f / SR; c, s = np.cos(w), np.sin(w)
        if b[0] in ('hp', 'lp'): x = S.sosfilt(S.butter(2, f, b[0], fs=SR, output='sos'), x, axis=0); continue
        A = 10 ** (b[2] / 40); q = b[3] if len(b) > 3 else .8; al = s / 2 / q
        if b[0] == 'pk': B, D = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
        else:
            r = 2 * np.sqrt(A) * al; z = -1 if b[0] == 'hi' else 1
            B = [A * ((A + 1) - z * (A - 1) * c + r), z * 2 * A * ((A - 1) - z * (A + 1) * c), A * ((A + 1) - z * (A - 1) * c - r)]; D = [(A + 1) + z * (A - 1) * c + r, -z * 2 * ((A - 1) + z * (A + 1) * c), (A + 1) + z * (A - 1) * c - r]
        x = S.lfilter(np.array(B) / D[0], np.array(D) / D[0], x, axis=0)
    return x.astype(np.float32)
def room(sec, bright=5000, pre=.012, seed=3, early=True):
    """An echo of a room, left and right: noise that dies away, the high part first."""
    r = np.random.default_rng(seed); n = int(sec * 1.3 * SR); t = np.arange(n) / SR; out = np.zeros((n + int(pre * SR), 2), np.float32)
    for c in (0, 1):
        z = r.normal(size=n); bands = [(60, 250, 1.0), (250, 1000, 1.), (1000, 3000, .86), (3000, 7000, .62), (7000, 14000, .4)]; y = np.zeros(n)
        for lo, hi, k in bands: y += S.sosfilt(S.butter(2, [lo, min(hi, SR * .45)], 'bp', fs=SR, output='sos'), z) * np.exp(-6.9 * t / (sec * k)) * (1 if hi <= bright * 1.5 else .45)
        y *= np.minimum(1, t / .015)
        if early:
            for d, a in zip(r.uniform(.006, .07, 9), r.uniform(.3, .9, 9)): y[int(d * SR)] += a * r.choice([-1, 1]) * 6
        out[int(pre * SR):, c] = y / np.sqrt((y ** 2).sum())
    return out
def wet(x, ir): return S.oaconvolve(x, ir, axes=0)[:len(x)].astype(np.float32)
def echo(x, beats_l, beats_r, beat, back=.35, lp=3200, n=6):
    y = np.zeros_like(x); m = x.mean(1)
    for i in range(1, n + 1):
        for c, b in ((0, beats_l), (1, beats_r)):
            d = int(b * i * beat * SR)
            if d < len(m): y[d:, c] += m[:-d] * back ** (i - 1)
    return eq(y, ('hp', 250), ('lp', lp))
@njit(cache=True)
def _comp(env, thr, ratio, att, rel):
    g = np.ones(len(env)); s = 0.
    for i in range(len(env)):
        over = env[i] - thr; want = over * (1 - 1 / ratio) if over > 0 else 0.; s = want + (s - want) * (att if want > s else rel); g[i] = 10 ** (-s / 20)
    return g
def squeeze(x, thr=-18, ratio=2.5, att=.01, rel=.16, make=0.):
    e = S.lfilter([1 - .995], [1, -.995], (x ** 2).mean(1)); env = 10 * np.log10(e + 1e-9); return (x * (_comp(env, thr, ratio, np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))) * 10 ** (make / 20))[:, None]).astype(np.float32)
def limit(x, top=-1.2, look=.004, rel=.08):
    t = 10 ** (top / 20); p = np.abs(x).max(1); n = int(look * SR); q = S.windows.boxcar(1); from scipy.ndimage import maximum_filter1d, uniform_filter1d
    need = np.minimum(1, t / np.maximum(maximum_filter1d(p, 2 * n + 1), 1e-9)); g = _rel(need, np.exp(-1 / (rel * SR))); g = uniform_filter1d(g, n); return (x * np.minimum(g, 1)[:, None]).astype(np.float32)
@njit(cache=True)
def _rel(need, r):
    g = np.empty_like(need); s = 1.
    for i in range(len(need)): s = need[i] if need[i] < s else 1 - (1 - s) * r; s = min(s, need[i]) if need[i] < s else s; g[i] = s
    return g
def lufs(x):
    """How loud it is, the way broadcasters measure it (ITU-R BS.1770, gated)."""
    y = S.lfilter([1.5308412300498355, -2.6509799951536985, 1.1690790799210682], [1, -1.6636551132560204, .7125954280732254], x, axis=0); y = S.lfilter([1, -2, 1], [1, -1.9891696736297957, .9891990357870394], y, axis=0)
    n, h = int(.4 * SR), int(.1 * SR); e = np.array([(y[i:i + n] ** 2).mean(0).sum() for i in range(0, len(y) - n, h)]); l = -.691 + 10 * np.log10(e + 1e-12); g = e[l > -70]; r = -.691 + 10 * np.log10(g.mean()) - 10; return -.691 + 10 * np.log10(e[l > max(r, -70)].mean())

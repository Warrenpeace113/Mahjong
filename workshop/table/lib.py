"""Tools for the table sounds: cutting and cleaning public-domain recordings, and making the sounds that no recording has."""
import sys, glob, json, numpy as np, soundfile as sf
sys.path.insert(0, '/home/claude/tune')
from band import SR, S, eq, wet, room, lufs, squeeze, limit, hz, midi, read, V, O
from numba import njit
ESC = {p.split('/')[-1].rsplit('-', 1)[0]: p for p in glob.glob('/home/claude/esc/e/audio/*.wav')}
LIC = {x[0][:-4]: x for v in json.load(open('/tmp/esc.json')).values() for x in v}
USED = {}
R = np.random.default_rng(12)
DB = lambda d: 10 ** (d / 20)
T = lambda sec: np.arange(int(sec * SR)) / SR
def esc(k, a=0, b=None):
    assert LIC[k][4] == 'CC0', k; USED[k] = LIC[k][1:4]; x, sr = sf.read(ESC[k], dtype='float32'); assert sr == SR; return x[int(a * SR):int(b * SR) if b else None].copy()
ANT = {}
for line in open('/home/claude/ant/a/sources.md'):
    m = __import__('re').match(r'\| \[(\w+)\*?\]\[(\w*)\]\*?\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|', line)
    if m: ANT[m[1]] = (m[3], m[4])
def ant(n, a=0, b=None): # from AntumDeluge's sound pack, whose table gives the license of every file
    k = n if n in ANT else __import__('re').sub(r'_\d+$', '', n); assert ANT[k][1] == 'CC0', (n, ANT[k]); USED['ant:' + n] = (n, '', ANT[k][0]); x, sr = sf.read('/home/claude/ant/a/sounds/sounds_' + n + '.ogg', dtype='float32', always_2d=True); x = x.mean(1); x = S.resample_poly(x, SR, sr).astype(np.float32) if sr != SR else x; return x[int(a * SR):int(b * SR) if b else None].copy()
def raw(n, a=0, b=None):
    x, sr = sf.read('/home/claude/tune/raw/' + n + '.ogg', dtype='float32', always_2d=True); x = x if sr == SR else S.resample_poly(x, SR, sr, axis=0).astype(np.float32); return x[int(a * SR):int(b * SR) if b else None]
def mono(x): return x.mean(1) if x.ndim == 2 else x
def st(x): return np.repeat(x[:, None], 2, 1) if x.ndim == 1 else x
def E(x, *b): return eq(x if x.ndim == 2 else x[:, None], *b) if x.ndim == 2 else eq(x[:, None], *b)[:, 0]
def speed(x, r): # faster and higher (r > 1) or slower and lower
    n = int(len(x) / r); t = np.arange(n) * r; return np.interp(t, np.arange(len(x)), x).astype(np.float32) if x.ndim == 1 else np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
def fade(x, a=.005, b=.05):
    x = x.copy(); n, m = max(1, int(a * SR)), max(1, int(b * SR)); w = np.ones(len(x), np.float32); w[:n] *= np.linspace(0, 1, n) ** 1; w[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x * (w[:, None] if x.ndim == 2 else w)
def clean(x, k=2.2, low=-26, p=15): # takes the steady hiss and rumble out of a recording
    f, t, Z = S.stft(x, SR, nperseg=2048, noverlap=1536); A = np.abs(Z); N = np.percentile(A, p, axis=1, keepdims=True) * k; g = np.clip(1 - (N / (A + 1e-9)) ** 2, DB(low) ** 2, 1) ** .5
    g = S.convolve2d(g, np.ones((5, 3)) / 15, 'same', 'symm'); return S.istft(Z * g, SR, nperseg=2048, noverlap=1536)[1][:len(x)].astype(np.float32)
def trim(x, db=-42, pre=.01, post=.05):
    e = np.sqrt(np.convolve(mono(x) ** 2, np.ones(441) / 441, 'same')); i = np.flatnonzero(e > e.max() * DB(db)); return x[max(0, i[0] - int(pre * SR)):i[-1] + int(post * SR)]
def pad(x, sec): return np.concatenate([x, np.zeros((int(sec * SR),) + x.shape[1:], np.float32)])
IRS = {}
def far(x, lp=4000, mix=.5, sec=1.2, hp=120, tail=None): # heard from across a room or a field
    k = (sec,); IRS.setdefault(k, room(sec, 5000, .012, 21)[:, 0]); x = E(x, ('hp', hp), ('lp', lp)); y = pad(x, tail if tail is not None else sec * .8); w = S.oaconvolve(y, IRS[k])[:len(y)]; return fade((y * (1 - mix) + w * mix * 1.6).astype(np.float32), .002, .12)
def loudest(x): # the loudest 250 ms, in LUFS
    y = st(x); y = np.concatenate([y, np.zeros((int(.5 * SR), 2), np.float32)]); a = S.lfilter([1.5308412300498355, -2.6509799951536985, 1.1690790799210682], [1, -1.6636551132560204, .7125954280732254], y, axis=0); a = S.lfilter([1, -2, 1], [1, -1.9891696736297957, .9891990357870394], a, axis=0); e = np.convolve((a ** 2).sum(1), np.ones(int(.25 * SR)) / int(.25 * SR), 'same'); return -.691 + 10 * np.log10(e.max() + 1e-12)
def level(x, to=-20, top=.36): # as loud as asked, and without sharp points that would crackle when it's turned up
    for _ in range(4):
        x = x * DB(to - loudest(x))
        if np.abs(x).max() <= top: break
        x = limit(st(x), 20 * np.log10(top), .0015, .03)[:, 0]
    return x.astype(np.float32)
def loop(x, sec, cross=3.): # a piece that goes round without a seam
    n, c = int(sec * SR), int(cross * SR); assert len(x) >= n + c, (len(x) / SR, sec, cross); r = np.linspace(0, np.pi / 2, c)[:, None]; y = x[:n].copy(); y[:c] = x[:c] * np.sin(r) + x[n:n + c] * np.cos(r); return y
def put(out, x, at, g=1., pan=0.): # adds x to a stereo piece, round the corner if need be
    n = len(out); i = int(at * SR) % n; x = st(x); a, b = np.cos((pan + 1) * np.pi / 4) * 1.414 * g, np.sin((pan + 1) * np.pi / 4) * 1.414 * g; k = 0
    while k < len(x): m = min(n - i, len(x) - k); out[i:i + m, 0] += x[k:k + m, 0] * a; out[i:i + m, 1] += x[k:k + m, 1] * b; k += m; i = 0
# ---- making sounds
def ring(parts, sec, hit=.0006, seed=None): # a struck thing: (Hz, loudness, seconds to die away) for each of its tones
    t = T(sec); r = np.random.default_rng(seed) if seed is not None else R; y = sum(a * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * np.exp(-6.9 * t / d) for f, a, d in parts); return (y * np.minimum(1, t / hit)).astype(np.float32)
def noise(sec, *b): return E(R.normal(size=int(sec * SR)).astype(np.float32) * .2, *b)
def curve(sec, pts): # pts: (seconds, value) joined up smoothly
    t = T(sec); a = np.array(pts, float); from scipy.interpolate import PchipInterpolator as P; return P(a[:, 0], a[:, 1])(np.clip(t, a[0, 0], a[-1, 0]))
def voice(sec, pitch, loud, forms, buzz=.5, breath=.1, bright=1.2, jitter=.006): # a throat: a buzz at 'pitch' (points in Hz) shaped by its mouth: forms = (Hz, width, loudness)
    n = int(sec * SR); f = curve(sec, pitch); j = E(R.normal(size=n).astype(np.float32), ('lp', 30)); j = j / (np.abs(j).max() + 1e-9); f = f * (1 + jitter * j); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(n)
    for h in range(1, 40):
        if f.min() * h > 9000: break
        y += np.sin(ph * h) * h ** -bright * (f * h < 10000) * (1 if h == 1 else buzz)
    y = y + breath * R.normal(size=n); out = np.zeros(n)
    for c, w, a in forms: b, aa = S.iirpeak(c, c / w, fs=SR); out += a * S.lfilter(b, aa, y)
    return (out * curve(sec, loud)).astype(np.float32)
def hear(x, n=6):
    from ears import hear as h, NAMES
    y = S.resample_poly(mono(x), 160, 441).astype(np.float32); y = y * (.5 / max(1e-6, np.abs(y).max())); m = h(np.concatenate([np.zeros(1600, np.float32), y, np.zeros(max(0, 15600 - len(y)), np.float32)]), 3900).max(0); i = np.argsort(-m); i = [k for k in i if NAMES[k] not in ('Silence', 'Inside, small room')][:n]; return ', '.join(f'{NAMES[k]} {m[k]:.2f}' for k in i)
def picture(xs, path, cols=6): # little spectrograms side by side
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; rows = (len(xs) + cols - 1) // cols; fig, ax = plt.subplots(rows, cols, figsize=(cols * 2.6, rows * 1.9), squeeze=False); [a.axis('off') for a in ax.flat]
    for a, (n, x) in zip(ax.flat, xs): f, t, Z = S.spectrogram(mono(x), SR, nperseg=1024, noverlap=768); D = 10 * np.log10(Z + 1e-13); a.pcolormesh(t, f, D, vmin=D.max() - 70, vmax=D.max(), cmap='magma', shading='auto'); a.set_yscale('log'); a.set_ylim(80, 16000); a.set_title(n, fontsize=8); a.axis('on'); a.tick_params(labelsize=5)
    plt.tight_layout(); plt.savefig(path, dpi=75); plt.close()

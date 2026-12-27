"""python3 look.py name.npy|file out.png : how a piece looks: spectrum over time, loudness second by second, tone balance"""
import sys, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from band import *
def load(p):
    if p.endswith('.npy'): return np.load(p)
    x, sr = sf.read(p, dtype='float32', always_2d=True); return x if sr == SR else S.resample_poly(x, SR, sr, axis=0)
def octaves(x):
    m = x.mean(1); f, P = S.welch(m, SR, nperseg=16384); return [(c, 10 * np.log10(P[(f >= c / 1.414) & (f < c * 1.414)].sum() + 1e-15)) for c in (31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)]
if __name__ == '__main__':
    x = load(sys.argv[1]); m = x.mean(1); fig, ax = plt.subplots(3, 1, figsize=(15, 9), gridspec_kw={'height_ratios': [3, 1, 1]})
    f, t, Z = S.spectrogram(m, SR, nperseg=4096, noverlap=2048); ax[0].pcolormesh(t, f, 10 * np.log10(Z + 1e-12), vmin=-110, vmax=-40, cmap='magma', shading='auto'); ax[0].set_yscale('log'); ax[0].set_ylim(40, 16000)
    n = int(1.8 * SR); l = [(i / SR + .9, lufs(x[i:i + n])) for i in range(0, len(x) - n, n // 2)]; ax[1].plot(*zip(*l)); ax[1].set_ylim(-34, -8); ax[1].grid(); ax[1].set_xlim(0, len(x) / SR)
    o = octaves(x); ax[2].bar(range(len(o)), [v - max(w for _, w in o) + 50 for _, v in o]); ax[2].set_xticks(range(len(o)), [str(c) for c, _ in o]); ax[2].grid(axis='y')
    plt.tight_layout(); plt.savefig(sys.argv[2], dpi=60); print('octaves', ' '.join(f'{c:g}:{v - max(w for _, w in o):.0f}' for c, v in o)); print('width (side against middle, dB)', round(10 * np.log10(((x[:, 0] - x[:, 1]) ** 2).mean() / ((x[:, 0] + x[:, 1]) ** 2).mean()), 1)); print('eight bars at a time', [round(lufs(x[int(.2 * SR) + i:int(.2 * SR) + i + int(14.4 * SR)]), 1) for i in range(0, len(x) - int(14 * SR), int(14.4 * SR))])

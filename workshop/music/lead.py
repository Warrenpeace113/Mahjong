"""How far the tune stands out: the tracks that carry it against all the others, 400 to 5000 Hz, bar by bar (dB)."""
import sys, desk, theme
from band import *
grab = {}
def run(name, leads):
    d = np.load('cache/' + name + '.npz'); import io, contextlib
    old = desk.sf.write, desk.np.save
    y, info = None, None
    with contextlib.redirect_stdout(io.StringIO()): y, info = {'lively': desk.lively, 'calm': desk.calm}[name]({k: d[k] for k in d.files})
    f = lambda x: S.sosfilt(S.butter(2, [400, 5000], 'bp', fs=SR, output='sos'), x, axis=0)
    a = {k: f(v) for k, v in info.items()}; n = int(1.8 * SR); out = []
    for b in range(40):
        L = sum((a[k][b * n:(b + 1) * n] for k in leads(b) if k in a), np.zeros((n, 2))); R = sum((v[b * n:(b + 1) * n] for k, v in a.items() if k not in leads(b)), np.zeros((n, 2))); out.append(10 * np.log10((L ** 2).mean() + 1e-12) - 10 * np.log10((R ** 2).mean() + 1e-12))
    for i in range(0, 40, 8): print(f'{name} bars {i + 1}-{i + 8}:', ' '.join(f'{v:+5.1f}' if theme.TUNE[i + j] else '   - ' for j, v in enumerate(out[i:i + 8])))
if __name__ == '__main__':
    run('lively', lambda b: ('vibes', 'flute') if b < 8 else ('trumpets', 'sax') if b < 16 else ('sax', 'strings', 'vibes') if b < 24 else ('trumpets', 'flute', 'vibes') if b < 32 else ('vibes', 'flute', 'marimba', 'piano', 'trumpets', 'sax'))
    run('calm', lambda b: ('lead', 'glock') if b < 16 else ('flute', 'lead') if b < 24 else ('lead', 'glock'))

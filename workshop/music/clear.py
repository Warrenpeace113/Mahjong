"""Can the tune be made out? A note recognizer (Basic Pitch) listens to the mix: how sure it is of each note of the tune, bar by bar."""
import sys, numpy as np, onnxruntime as ort
from look import load
from band import *
import theme
m = ort.InferenceSession('/home/claude/tune/bp/basic_pitch/saved_models/icassp_2022/nmp.onnx', providers=['CPUExecutionProvider'])
def notes(x):
    y = S.resample_poly(x.mean(1), 1, 2).astype(np.float32); y = y / np.abs(y).max() * .7; n, ov = 43844, 30 * 256; hop = n - ov; y = np.r_[np.zeros(ov // 2, np.float32), y, np.zeros(n, np.float32)]; out = []
    for i in range(0, len(y) - n, hop):
        r = m.run(None, {m.get_inputs()[0].name: y[i:i + n][None, :, None]}); r = [a for a in r if a.shape[-1] == 88]; out.append(r[ORDER][0][15:-15])
    return np.concatenate(out)
ORDER = 0
FPS = 22050 / 256
if __name__ == '__main__':
    x = load(sys.argv[1])[int(.2 * SR):]; oct_ = [int(v) for v in sys.argv[2].split(',')] if len(sys.argv) > 2 else [0]
    a = notes(x); ORDER = 1; b = notes(x); N = a if a.mean() > b.mean() else b; print('frames', N.shape, 'expected', len(x) / SR * FPS)
    row = []
    for k, bar in enumerate(theme.TUNE):
        got = []
        for at, p, d in bar:
            t0 = (k * 4 + at) * theme.BEAT; i0, i1 = int((t0 + .03) * FPS), int((t0 + min(d * theme.BEAT, .4)) * FPS) + 1; got.append(max(N[i0:i1, p + 12 * o - 21].max() for o in oct_ if 0 <= p + 12 * o - 21 < 88))
        row.append(np.mean(got) if got else np.nan)
    for i in range(0, 40, 8): print(f'bars {i + 1}-{i + 8}:', ' '.join('  - ' if np.isnan(v) else f'{v:.2f}' for v in row[i:i + 8]), f'  mean {np.nanmean(row[i:i + 8]):.2f}')

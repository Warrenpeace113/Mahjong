"""Builds every background sound and writes them out as small files, with a list of what is where: python3 bundle.py"""
import json, subprocess, os
from kinds import *
import kinds, beds, voices, tunes
OUT = '/home/claude/amb/sound/'; os.makedirs(OUT, exist_ok=True)
def club(): # the other tables of a mahjong club
    def clack(v, f): t = T(.08); n = R.normal(size=len(t)).astype(np.float32) * np.exp(-t / .0058); return (E(n, ('pk', f, 18, 1.4), ('hp', 700), ('lp', 9000)) * .32 + .5 * np.sin(2 * np.pi * np.cumsum(f * .55 * np.exp(-t / .07)) / SR) * np.exp(-t / .012)).astype(np.float32) * v
    def wash(i): # both hands stir the tiles
        D = U(2.6, 4.2); h = []; t = 0
        while t < D: h.append((t, clack(U(.15, 1) ** 1.5, U(1700, 3600)), .4 + .6 * np.sin(np.pi * min(1, (t + .2) / (D + .2))))); t += R.exponential(.028)
        return far(seq(D + .3, h), 3600, .3, 1.3, 300)
    def few(i):
        h = []; t = 0
        for k in range(int(U(2, 6))): f = U(1800, 3000); h += [(t, clack(.9, f), U(.5, 1)), (t + .022, clack(.4, f * 1.35), 1)]; t += U(.16, .6)
        return far(seq(t + .3, h), 4200, .26, 1.3, 300)
    kind('wash', [wash(i) for i in range(3)]); kind('tiles', [few(i) for i in range(5)])
# scene: beds (name, dB) and what comes now and then (kind, dB, at least and at most so many seconds apart, how far to the sides)
SCENES = {
    'classic': ([('people', -5)], [('tiles', -4, 5, 14, .9), ('wash', -6, 22, 50, .9), ('cup', -5, 14, 34, .8), ('pour', -6, 35, 80, .7), ('laugh', -8, 40, 90, .9)]),
    'nature': ([('birds', -2), ('brook', -10)], [('thrush', -4, 14, 34, .9), ('chirp', -7, 10, 26, .9), ('quail', -8, 26, 60, .9), ('bee', -7, 28, 70, .6), ('croak', -7, 30, 70, .8)]),
    'animals': ([('jungle', -4), ('brook', -16)], [('roar', -2, 30, 70, .8), ('trunk', -3, 34, 80, .8), ('frog', -5, 14, 36, .9), ('croak', -7, 24, 55, .9), ('chirp', -7, 14, 34, .9)]),
    'ocean': ([('waves', -4)], [('gull', -2, 11, 28, .9), ('ship', -5, 34, 80, .8), ('dock', -6, 24, 60, .8)]),
    'princess': ([('brook', -10), ('birds', -8)], [('box', -5, 20, 45, .4), ('harp', -5, 24, 55, .5), ('bells', -8, 45, 100, .7), ('star', -9, 22, 55, .7), ('croak', -8, 40, 90, .8), ('neigh', -11, 60, 130, .8)]),
    'weather': ([('rain', -5), ('wind', -9)], [('thunder', 2, 16, 40, .6), ('drops', -5, 9, 26, .8), ('chimes', -7, 24, 60, .7), ('duck', -7, 34, 80, .8)]),
    'western': ([('people', -7)], [('rag', -4, 6, 18, .25), ('mouth', -6, 60, 140, .5), ('clink', -5, 9, 24, .9), ('laugh', -6, 22, 55, .9), ('spurs', -4, 24, 60, .8), ('pour', -8, 34, 80, .8), ('chips', -6, 18, 45, .8), ('door', -9, 40, 95, .8), ('neigh', -8, 45, 110, .9), ('hoofs', -7, 50, 110, .9)]),
    'astrology': ([('stars', -5)], [('glass', -4, 12, 28, .8), ('star', -7, 20, 50, .8), ('chimes', -7, 18, 46, .7), ('owl', -10, 60, 130, .8)]),
    'newyear': ([('people', -5), ('tick', -13)], [('clink', -4, 6, 17, .9), ('laugh', -5, 14, 36, .9), ('cork', -4, 26, 60, .8), ('clap', -6, 38, 90, .5), ('fw', -4, 12, 32, .9), ('burst', -5, 28, 70, .8), ('pour', -8, 34, 80, .7)]),
    'valentine': ([('people', -10), ('birds', -7)], [('harp', -3, 15, 34, .5), ('dove', -5, 12, 30, .9), ('box', -6, 34, 80, .4), ('clink', -7, 18, 45, .8), ('pour', -9, 40, 90, .7), ('chirp', -7, 16, 40, .9)]),
    'stpatrick': ([('people', -7), ('fire', -11)], [('jig', -3, 7, 22, .4), ('clink', -5, 9, 24, .9), ('laugh', -6, 20, 50, .9), ('coin', -7, 24, 60, .8), ('pour', -8, 32, 75, .8), ('clap', -9, 50, 110, .5)]),
    'easter': ([('birds', -2)], [('chick', -5, 8, 22, .9), ('lamb', -6, 22, 55, .9), ('bells', -7, 40, 90, .7), ('hen', -7, 28, 70, .8), ('bee', -7, 30, 75, .6), ('rooster', -9, 60, 140, .9)]),
    'july': ([('night', -4), ('people', -13)], [('fw', 0, 7, 20, .9), ('burst', 0, 18, 45, .8), ('clap', -6, 34, 80, .5), ('laugh', -8, 26, 65, .9), ('sizzle', -8, 32, 80, .7)]),
    'halloween': ([('wind', -6), ('night', -14)], [('owl', -3, 13, 32, .9), ('howl', -5, 34, 80, .8), ('crow', -6, 26, 65, .9), ('creak', -8, 24, 60, .8), ('organ', -5, 34, 80, .3), ('cackle', -8, 50, 110, .8), ('bubble', -5, 22, 55, .6), ('toll', -5, 44, 100, .5), ('leafwalk', -8, 45, 100, .9), ('cat', -9, 55, 120, .9)]),
    'thanksgiving': ([('fire', -8), ('people', -10)], [('plates', -3, 11, 28, .9), ('clink', -5, 18, 45, .9), ('laugh', -6, 20, 50, .9), ('gobble2', -7, 45, 100, .9), ('pour', -8, 34, 80, .8), ('leafwalk', -10, 55, 120, .9)]),
    'hanukkah': ([('fire', -8), ('people', -11)], [('top', -3, 14, 36, .7), ('coin', -6, 16, 42, .8), ('sizzle', -6, 30, 70, .6), ('laugh', -7, 24, 60, .9), ('dove', -8, 40, 90, .8), ('plates', -8, 34, 80, .8)]),
    'christmas': ([('fire', -8), ('wind', -11), ('tick', -16)], [('sleigh', -3, 20, 50, .8), ('bells', -8, 38, 90, .7), ('box', -7, 34, 80, .4), ('snow', -8, 34, 80, .9), ('cup', -9, 30, 75, .8)]),
}
TUNES = ['rag', 'mouth', 'jig', 'box', 'harp', 'organ'] # never two of these at once
def reach(x): # how high a sound goes, in Hz
    f, P = S.welch(mono(x), SR, nperseg=2048); c = np.cumsum(P * np.maximum(1, f / 1000) ** .8); return float(f[np.searchsorted(c, c[-1] * .996)])
def mp3(x, name, q, sr=44100, mono_=True): sf.write('/tmp/x.wav', x, SR, subtype='PCM_16'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/x.wav', '-map_metadata', '-1', '-ar', str(sr), *(['-ac', '1'] if mono_ else ['-joint_stereo', '1']), '-c:a', 'libmp3lame', *q, OUT + name + '.mp3'], check=True); return os.path.getsize(OUT + name + '.mp3')
if __name__ == '__main__':
    R_ = [kinds.people, kinds.western, kinds.outdoors, voices.wild, voices.things, tunes.music, club]
    for f in R_: f()
    K['star'] = [fade(x[:int(4.6 * SR)], .002, 1.5) for x in K['star']]; K['glass'] = [fade(x[:int(7.5 * SR)], .01, 1.5) for x in K['glass'][:4]]; K['laugh'] = [fade(x[:int(4.6 * SR)], .01, .5) for x in K['laugh']]; K['fw'] = [fade(x[:int(5.6 * SR)], .01, .8) for x in K['fw']]
    beds.make(); lo = {}; ls = {}; size = 0; used = sorted({e[0] for _, ev in SCENES.values() for e in ev}); ub = sorted({b for bs, _ in SCENES.values() for b, _ in bs})
    tk = np.zeros((int(12 * SR), 2), np.float32); x = K['tick'][0]; beds.B['tick'] = None
    for b in ub:
        if b == 'tick': # a clock on the wall: one second there and back, eight times
            t = clean(esc('3-170377-A'), 1.4); from voices import onsets; on = onsets(t, .16, .3); parts = [fade(t[max(0, k - 350):k + int(.14 * SR)], .003, .06) for k in on][:4]; parts = [p / np.abs(p).max() for p in parts]; y = np.zeros((int(8 * SR), 2), np.float32); [put(y, far(parts[i % len(parts)], 5200, .12, .8, 250), i * .5 + .01, 1 if i % 2 == 0 else .75) for i in range(16)]; y = beds.bed('tick', y, -31)
        else: y = beds.B[b]
        a, c = int(.2 * SR), int(.45 * SR); n = mp3(np.concatenate([y[-a:], y, y[:c]]), 'b-' + b, ['-b:a', '72k', '-abr', '1'], 32000, mono_=False); size += n; lo[b] = round(len(y) / SR, 3); print(f'b-{b}: {len(y) / SR:.0f} s, {n / 1000:.0f} kB')
    for k in used:
        at, parts, l = .12, [np.zeros(int(.12 * SR), np.float32)], []
        for x in K[k]: l.append([round(at - .03, 2), round(len(x) / SR + .06, 2)]); parts += [x * .9 if np.abs(x).max() > .9 else x, np.zeros(int(.12 * SR), np.float32)]; at += len(x) / SR + .12
        x = np.concatenate(parts); h = reach(x); rate = (22050, '32k') if h < 4500 else (32000, '44k') if h < 10500 else (44100, '56k'); n = mp3(x, k, ['-b:a', rate[1], '-abr', '1'], rate[0]); size += n; ls[k] = l; print(f'{k}: {len(l)} of them, {len(x) / SR:.0f} s, up to {h:.0f} Hz, {n / 1000:.0f} kB')
    json.dump({'beds': lo, 'kinds': ls, 'scenes': SCENES, 'tunes': TUNES}, open('sounds.json', 'w'), indent=0); print('in all', round(size / 1e6, 2), 'MB'); json.dump({k: v for k, v in USED.items()}, open('used.json', 'w'), indent=1)

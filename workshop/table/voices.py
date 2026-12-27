"""Sounds made from nothing, or put together from small pieces: owls, doves, gulls, wolves, coins, spinning tops, party horns."""
from kinds import *
from kinds import _N
def wild():
    kind('owl', [far(wild_('owl_hoot', sp=s), 3500, .2, 2.4) for s in (1, .9, 1.08)])
    kind('howl', [far(wild_('wolf_howl', o=.6, hp=200, sp=s), 2600, .34, 3.) for s in (1, .88)])
    kind('dove', [far(wild_('pigeon', hp=250, sp=s), 4000, .12, 1.3) for s in (1, .93, 1.07)])
    kind('gull', [far(x, 7000, .1, 1.6) for x in (wild_('seagulls', 0, 1.9, hp=500), wild_('seagulls', 1.9, 4.5, hp=500), wild_('seagulls', 4.4, 7, hp=500), wild_('seagull_01', 0, 2.2, .3, .7, 500), seq(1.2, [(0, wild_('seagull_02', hp=500), 1), (.55, wild_('seagull_02', hp=500, sp=.93), .7)]))])
    kind('trunk', [far(wild_('elephant_trumpet', o=.4, sp=s), 3200, .3, 2.6) for s in (1, .9)])
    kind('roar', [far(wild_('lion_bellow', o=.4, hp=50, sp=.9), 1700, .28, 2.6, 40)] + [far(speed(cut('1-202111-A', a, b, .05, .3, 40), .86), 1700, .26, 2.4, 40) for a, b in ((.4, 2.3), (2.8, 4.9))])
    kind('neigh', [far(wild_('horse_neigh_02', o=.4, sp=s), 3400, .26, 2.0, 200) for s in (1, .92)])
    kind('hoofs', [cut('5-263491-A', 0, 5, .5, .9), speed(cut('5-263491-A', 0, 5, .5, .9), 1.08)])
    kind('quail', [far(wild_('quail', hp=600, sp=s), 6000, .25, 1.6) for s in (1, .92)])
    kind('croak', [far(wild_('frog', sp=s), 6000, .14, 1.1, 200) for s in (1, .88)])
    kind('gobble2', [far(wild_('turkey_gobble', sp=s), 5000, .16, 1.2, 250) for s in (1, .94)])
    kind('duck', [far(seq(1.5, [(t, wild_('duck_quack_02', o=.05, sp=s), g) for t, s, g in h]), 6000, .1, .9, 200) for h in (((0, 1, 1), (.27, .98, .9), (.52, .95, .75)), ((0, 1.03, 1), (.33, .96, .8)), ((0, .97, .9), (.24, 1.02, 1), (.46, .99, .8), (.7, .95, .6)))])
    def peeps(i):
        h, t = [], 0
        for k in range(int(U(5, 14))): d = U(.05, .11); f = U(3000, 4300); y = (np.sin(2 * np.pi * np.cumsum(curve(d, [(0, f * U(.8, .95)), (d * .3, f * 1.12), (d, f * U(.68, .85))])) / SR) * curve(d, [(0, 0), (d * .25, 1), (d * .6, .7), (d, 0)])).astype(np.float32); h.append((t, y, U(.35, 1))); t += U(.09, .4)
        return far(seq(t + .1, h), 9000, .08, .7, 900)
    kind('chick', best(peeps, {'Chirp, tweet': 1, 'Chicken, rooster': 1, 'Bird': .5, 'Fowl': .5}, 40, 4))
    def bubbles(i):
        h, t, D = [], 0, U(2.4, 3.6)
        while t < D: d = U(.03, .12); f = U(220, 900); y = (np.sin(2 * np.pi * np.cumsum(f * np.exp(T(d) / d * U(.2, .7))) / SR) * np.exp(-T(d) / d * 3.2) * np.minimum(1, T(d) / .003)).astype(np.float32); h.append((t, y, U(.2, 1) * np.sin(np.pi * min(1, (t + .3) / (D + .3))))); t += R.exponential(U(.03, .06))
        return far(seq(D + .2, h), 3000, .1, .8, 120)
    kind('bubble', best(bubbles, {'Gurgling': 1, 'Boiling': 2, 'Liquid': .5, 'Water': .5}, 40, 3))
    kind('cat', [far(cut(k, a, b, .02, .25), 5000, .2, 1.8) for k, a, b in (('4-149940-A', .8, 2.0), ('4-149940-A', 2.3, 4.2))])
    kind('cackle', [far(cut('5-259514-A', a, b, .03, .4), 5000, .22, 2.0) for a, b in ((0, 3), (2.6, 5))])
    kind('creak', [far(speed(cut(c, a, b, .05, .35), sp), 5500, .16, 1.8) for c, a, b, sp in (('3-103401-D', 0, 4, .8), ('3-103401-D', 2.5, 5, 1), ('3-103401-C', 0, 3.4, .75))] + [far(wild_('tree_creak', .5, 4), 5000, .16, 1.8)])
    kind('burst', [far(wild_('fireworks_01', o=.6, hp=40), 5000, .12, 2.2, 40)])
def things():
    def coins(i):
        h, t = [], 0; f = U(4600, 8800); rat = (U(1.4, 1.62), U(2.0, 2.4), U(2.7, 3.3)); dec = U(.1, .5)
        def hit(ff, d): n = int(.004 * SR); x = ring([(ff, 1, .5 * d), (ff * rat[0], U(.4, 1), .42 * d), (min(17000, ff * rat[1]), U(.2, .8), .3 * d)], .5, .0002); x[:n] += (R.normal(size=n) * np.linspace(1, 0, n) * U(.1, .6)).astype(np.float32); return x
        if i % 2: # one coin that bounces and settles
            g = U(.12, .3)
            for k in range(int(U(7, 16))): h.append((t, hit(f * U(.995, 1.005), dec * U(.7, 1.2)), U(.8, .92) ** k)); t += g; g *= U(.66, .86)
        else: # a handful
            for k in range(int(U(6, 18))): h.append((t, hit(U(4600, 9000), dec * U(.5, 1.3)), U(.2, 1))); t += U(.015, .1)
        return far(seq(t + .5, h), 14000, .08, .6, 900)
    kind('coin', best(coins, {'Coin (dropping)': 1, 'Clang': -.2, 'Ding': -.1}, 120, 5))
    def top(i): # a wooden top falls over and rattles to a stop
        def tok(f, d): t = T(.05); return (E(R.normal(size=len(t)).astype(np.float32), ('pk', f, 14, 1.1), ('hp', 350), ('lp', 6000)) * np.exp(-t / d) + .25 * np.sin(2 * np.pi * f * .5 * t) * np.exp(-t / (d * 1.6))).astype(np.float32)
        f = U(900, 2100); d = U(.004, .009); h = []; t, g = 0, U(.09, .18); q = U(.8, .92); fall = U(.8, .93)
        for k in range(int(U(10, 24))): x = tok(f * (1 if k % 2 else 1.18) * U(.96, 1.04), d); h.append((t, x / np.abs(x).max(), fall ** k * U(.8, 1.1))); t += g; g = max(.02, g * q)
        r = E(R.normal(size=int(1.4 * SR)).astype(np.float32), ('hp', 200), ('lp', 900)); r = r * curve(1.4, [(0, 0), (.2, 1), (1.1, .8), (1.4, 0)])[:len(r)] * (.7 + .3 * np.sin(2 * np.pi * U(9, 14) * T(1.4)[:len(r)])); r = r / np.abs(r).max() * U(.04, .14)
        return far(seq(1.3 + t + .3, [(0, r, 1)] + [(1.25 + a, x, g) for a, x, g in h]), 8000, .1, .7, 200)
    kind('top', best(top, {'Wood': 1, 'Bouncing': 1, 'Knock': .5, 'Tap': .5, 'Rattle': .5, 'Coin (dropping)': .3}, 60, 4))
    def cork(i):
        f = U(420, 760); t = T(.16); p = np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t / .02))) / SR) * np.exp(-t / U(.012, .03)) + .5 * E(R.normal(size=len(t)).astype(np.float32), ('hp', 1200)) * np.exp(-t / .006); fz = E(R.normal(size=int(1.7 * SR)).astype(np.float32), ('hp', 4500)) * curve(1.7, [(0, 0), (.08, 1), (.6, .35), (1.7, 0)]) * .12; return far(seq(2, [(0, p.astype(np.float32), 1), (.05, fz.astype(np.float32), 1)]), 9000, .15, 1.)
    kind('cork', best(cork, {'Burst, pop': 1, 'Plop': 1, 'Pop music': -1, 'Hiss': .3}, 30, 3))
    mt = V + 'Idiophones/Struck Idiophones/Mark Trees/Legacy/windchimes_'; bt = sorted(glob.glob(glob.escape(V + 'Idiophones/Struck Idiophones/Bell Tree') + '/Stroke/*.wav'))
    kind('star', [far(trim(one(mt + n + '.wav'), -44), 12000, .25, 1.8, 600) for n in ('desc1', 'fastAsc1', 'asc1')] + [far(trim(one(p), -40), 12000, .22, 1.6, 600) for p in bt[:2]])
    hc = {p.split('_')[1]: p for p in glob.glob(glob.escape(V + 'Idiophones/Struck Idiophones/Hand Chimes') + '/sus_*.wav')}; tones = [n for n in ('C5', 'D5', 'E5', 'G#5', 'C6', 'A4', 'F#5') if n in hc]
    def chimes(i): # a wind chime on a porch
        h, t = [], 0; pent = [0, 2, 4, 7, 9, 12]
        for k in range(int(U(5, 12))): f = 620 * 2 ** (pent[int(R.integers(6))] / 12); h.append((t, ring([(f, 1, 1.9), (f * 2.76, .5, .9), (f * 5.4, .22, .4)], 1.8, .0006), U(.2, .9))); t += R.exponential(.24) + .03
        return far(seq(t + 1.8, h), 10000, .14, 1.4, 300)
    kind('chimes', best(chimes, {'Wind chime': 2, 'Chime': 1}, 24, 4))
    sb = [one(p) for p in sorted(glob.glob(glob.escape(V + 'Idiophones/Struck Idiophones/Sleigh Bells') + '/*.wav'))]; sb = [x / np.abs(x).max() for x in sb]
    def sleigh(i): # comes by and goes
        n = int(U(14, 20)); g = U(.29, .36); h = []
        for k in range(n): x = sb[int(R.integers(len(sb)))]; x = fade(x[:int(.5 * SR)], .002, .25); h.append((k * g + U(-.01, .01), speed(x, U(.95, 1.05)), (np.sin(np.pi * (k + 1) / (n + 1)) ** 1.4) * (1 if k % 2 == 0 else .6)))
        return far(seq(n * g + .6, h), 9000, .16, 1.6, 700)
    kind('sleigh', best(sleigh, {'Jingle bell': 1, 'Jingle, tinkle': 1, 'Sleigh bells' if 'Sleigh bells' in _N else 'Bell': .5}, 16, 3))
    def bell(f, sec): return ring([(f * r, a, d * sec) for r, a, d in ((.5, .6, 1.), (1, .8, .7), (1.19, .5, .55), (1.5, .3, .45), (2, .7, .4), (2.52, .3, .25), (3.01, .25, .2), (4.1, .15, .12))], sec * 1.1, .002)
    kind('toll', [far(bell(f, 4.2), 2600, .3, 3., 80) for f in (233, 208)])
    def ship(f): b = lambda: ring([(f, .8, 1.6), (f * 2.02, .6, .9), (f * 2.74, .5, .8), (f * 3.76, .3, .4), (f * 5.1, .2, .2)], 1.7, .0008); return far(seq(2.4, [(0, b(), 1), (.36, b(), .85)]), 5000, .22, 2.0, 300)
    kind('ship', [ship(910), ship(860)])
    tk = clean(esc('3-170377-A'), 1.4); on = onsets(tk, .16, .3); parts = [fade(tk[max(0, k - 350):k + int(.12 * SR)], .003, .06) for k in on]; parts = [p / np.abs(p).max() for p in parts]; kind('tick', [far(fade(seq(12, [(i * .5, parts[i % 2 + (2 if (i // 2) % 2 and len(parts) > 3 else 0)], 1 if i % 2 == 0 else .8) for i in range(24)]), 1.5, 2.), 6000, .16, .9, 200)])
    wg = sorted(glob.glob(glob.escape(V + 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow') + '/*.wav')) + sorted(glob.glob(glob.escape(V + 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Fast') + '/*.wav')); g = [one(p) for p in wg]; f = [pitch0(x) for x in g]; print('    glasses', [round(v, 1) for v in f])
    want = [(69, 76), (64, 71), (66, 73), (71, 78), (68, 76)]
    def pair(a, b):
        out = []
        for m, at in ((a, 0), (b, 1.3)): k = int(np.argmin([abs(v - m) for v in f])); x = speed(g[k], 2 ** ((m - f[k]) / 12))[:int(5 * SR)]; out.append((at, fade(x / np.abs(x).max(), 1.2, 2.2), .8))
        return far(seq(7, out), 6000, .4, 3.2, 200)
    kind('glass', [pair(a, b) for a, b in want])
    x = mono(raw('fireplace', 3, 12)); kind('sizzle', [fade(E(x[:int(6 * SR)], ('hp', 1800), ('hi', 6000, 3)) * curve(6, [(0, 0), (.25, 1), (2.5, .55), (6, 0)])[:int(6 * SR)], .05, 1.)])
def pitch0(x):
    F = np.abs(np.fft.rfft(x[int(.5 * SR):int(2.5 * SR)] * np.hanning(len(x[int(.5 * SR):int(2.5 * SR)])), 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / SR); F[fr < 100] = 0; return 69 + 12 * np.log2(fr[int(np.argmax(F))] / 440)
if __name__ == '__main__':
    for f in sys.argv[1:] or ('wild', 'things'): globals()[f]()
    picture([(f'{k}{i}', x) for k, v in K.items() for i, x in enumerate(v)], '/tmp/s/voices.png', 9)

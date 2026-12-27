"""The sounds that come now and then. Each kind has a few variants, so the ear gets no pattern."""
from lib import *
from beds import breeze, drift, texture
K = {}
from ears import hear as _H, NAMES as _N
def score(x, names):
    y = S.resample_poly(mono(x), 160, 441).astype(np.float32); y = y * (.5 / max(1e-6, np.abs(y).max())); m = _H(np.concatenate([np.zeros(1200, np.float32), y, np.zeros(max(0, 15600 - len(y)), np.float32)]), 3900).max(0); return sum(w * float(m[_N.index(n)]) for n, w in names.items())
def best(make, names, n=14, keep=4): # makes many, keeps the ones that sound most like the real thing
    c = [make(i) for i in range(n)]; p = [score(x, names) for x in c]; o = np.argsort(p)[::-1][:keep]; print('    best of', n, [round(p[i], 2) for i in o], flush=True); return [c[i] for i in o]
def kind(name, xs, to=-22):
    xs = [level(np.asarray(mono(x), np.float32), to) for x in xs]; K[name] = xs
    for x in xs: print(f'{name:9s} {len(x) / SR:4.1f} s  {hear(x, 5)}', flush=True)
def wild_(n, a=0, b=None, i=.01, o=.2, hp=80, sp=1., k2=.8, low=-9): # the same for the other pack
    x = clean(ant(n, a, b), k2, low); return speed(fade(E(trim(x, -34, .02, .12), ('hp', hp)), i, o), sp)
def seq(sec, hits): # hits: (seconds, sound, loudness)
    n = int(sec * SR); y = np.zeros(n, np.float32)
    for at, x, g in hits:
        i = max(0, int(at * SR)); m = min(n - i, len(x))
        if m > 0: y[i:i + m] += x[:m] * g
    return y
U = lambda a, b: float(R.uniform(a, b))
def glass(f, soft=1., sec=1.1): return ring([(f * k * U(.997, 1.003), a, d * soft) for k, a, d in ((1, 1, 1.0), (2.32, .55, .55), (4.25, .3, .3), (6.63, .16, .16), (9.38, .07, .09))], sec, .0004)
def china(f, sec=.35): return ring([(f * k * U(.99, 1.01), a, d) for k, a, d in ((1, .8, .16), (1.73, 1, .13), (2.61, .6, .09), (3.9, .4, .06), (5.3, .25, .04))], sec, .0003) + E(noise(sec, ('hp', 3000)) * np.exp(-T(sec) / .004), ('lp', 9000)).astype(np.float32) * .8
def metal(f, sec=.6, d=1.): return ring([(f * k * U(.995, 1.005), a, dd * d) for k, a, dd in ((1, .7, .45), (1.483, 1, .4), (2.12, .7, .3), (2.94, .5, .2), (3.87, .3, .14))], sec, .0002)
def block(word='wood', v=1): fs = sorted(glob.glob(glob.escape(V + 'Idiophones/Struck Idiophones/Woodblock') + '/*wood_click_' + v * '' + '*.wav')); return fs
VI = V + 'Idiophones/Struck Idiophones/'; VM = V + 'Membranophones/Struck Membranophones/'
def one(p): return mono(read(p))
def cut(k, a=0, b=None, i=.03, o=.3, hp=70, k2=.9, low=-9): # a piece of a recording, hardly touched: a little of its hiss taken away, and soft ends
    x = clean(esc(k, a, b), k2, low); return fade(E(trim(x, -32, .03, .12), ('hp', hp)), i, o)
def people():
    kind('clink', best(lambda i: far(seq(1.2, [(0, glass(U(1700, 2700), U(.35, .8)), .8), (.001, glass(U(2600, 3900), U(.35, .8)), .7), (U(.03, .09), glass(U(1700, 2700), .4), U(.1, .3))]), 9500, .24, .9), {'Chink, clink': 1, 'Glass': 1, 'Alarm': -1, 'Clang': -.5}, 24, 5))
    kind('cup', best(lambda i: far(seq(1.0, [(0, china(U(2100, 3000)), .9), (U(.07, .12), china(U(2900, 3900)), .45), (U(.17, .24), china(U(2500, 3300)), .22)][:2 + i % 2]), 8000, .22, .7), {'Chink, clink': 1, 'Glass': .6, 'Dishes, pots, and pans': 2, 'Cutlery, silverware': 2, 'Ding': -.5}, 24, 4))
    def plate(i):
        h = [(0, china(U(900, 1700), .5) + .3 * metal(U(3300, 4600), .5, .4), 1)]; t = 0
        for _ in range(int(U(3, 9))): t += U(.05, .3); h.append((t, china(U(1100, 2300), .5) if U(0, 1) < .5 else metal(U(3200, 5600), .5, U(.1, .35)), U(.25, .8)))
        return far(seq(t + .7, h), 8000, .28, .8)
    kind('plates', best(plate, {'Dishes, pots, and pans': 3, 'Cutlery, silverware': 3, 'Chink, clink': .5, 'Marimba, xylophone': -1, 'Wood block': -.5}, 40, 5))
    kind('laugh', best(lambda i: far(cut(*(('1-36164-B', 0, 5), ('1-73123-A', 0, 5), ('3-119459-A', 0, 4.4), ('5-244526-A', 0, 5), ('3-118487-A', 0, 5), ('4-164243-A', 0, 4.3), ('1-36164-A', 0, 5), ('1-33658-A', 0, 5))[i]), 6000, .12, .9), {'Laughter': 1, 'Dog': -.5, 'Burping, eructation': -.5}, 8, 5))
    kind('clap', [far(cut(k, a, 5, .5, 1.3), 7000, .1, 1.) for k, a in (('3-138114-A', 0), ('5-221568-A', 0), ('2-25292-A', 0))])
    kind('pour', [far(cut(k, a, 5, .06, .3), 9000, .08, .6) for k, a in (('3-154439-A', 0), ('5-205589-A', 0), ('3-142349-A', 0), ('1-118559-A', 0))])
    kind('steps', [cut(k, 0, 5, .3, .6) for k in ('1-155858-F', '1-155858-C', '1-155858-D', '1-155858-A')])
def onsets(x, gap=.28, least=.25): # where the steps fall
    e = np.convolve(np.abs(E(x, ('hp', 60))), np.ones(500) / 500, 'same'); top = e.max(); at = []
    while True:
        k = int(np.argmax(e))
        if e[k] < top * least: return sorted(at)
        at.append(k); e[max(0, k - int(gap * SR)):k + int(gap * SR)] = 0
def western():
    shake = [one(p) for p in sorted(glob.glob(glob.escape(VI + 'Tambourine 1') + '/*Shake*.wav')) + sorted(glob.glob(glob.escape(VI + 'Sleigh Bells') + '/*Hit*.wav'))]
    def spur(i):
        x = cut(('1-155858-F', '1-155858-C', '1-155858-D', '1-155858-A')[i % 4], 0, 5, .3, .6); x = x / np.abs(x).max()
        for k in onsets(x): j = shake[int(R.integers(len(shake)))]; j = E(j[:int(.36 * SR)], ('hp', 3800)); j = fade(j / np.abs(j).max(), .004, .2) * U(.08, .2); m = k + int(U(.01, .05) * SR); n = min(len(j), len(x) - m); x[m:m + n] += j[:n]
        return x
    kind('spurs', best(spur, {'Walk, footsteps': 1, 'Jingle, tinkle': 1, 'Keys jangling': .7, 'Tambourine': -.4}, 16, 4))
    src = cut('1-155858-E', 0, 5, .01, .01); hoofs = [fade(src[max(0, k - 300):k + int(.13 * SR)], .002, .05) for k in onsets(src)]; hoofs = [h / np.abs(h).max() for h in hoofs]
    def clop(f): b = T(.11); return ((np.sin(2 * np.pi * f * b) * np.exp(-b / .009) + .6 * np.sin(2 * np.pi * f * 1.9 * b) * np.exp(-b / .006)) * .55 + .6 * E(R.normal(size=len(b)).astype(np.float32), ('hp', 700), ('lp', 5000)) * np.exp(-b / .006)).astype(np.float32)
    def horse(_):
        n, gap = int(U(6, 10)), U(.62, 1.05); h = []; hoof = [clop(U(700, 1500)) * U(.2, 1) for _ in range(4)]; low = [speed(hoofs[int(R.integers(len(hoofs)))], U(.9, 1.9)) * U(.3, 1) for _ in range(4)]; tr = U(0, 1) < .5
        for i in range(n):
            for j, (o, a) in enumerate(((0, 1), (.5, .9)) if tr else ((0, 1), (.27, .7), (.5, .95), (.76, .65))): u = (i + o) / n; g = a * U(.8, 1.1) * np.sin(np.pi * np.clip(u * .96 + .02, 0, 1)) ** .6; t = (i + o) * gap + U(-.012, .012); h += [(t, hoof[j], g), (t + .004, low[j], g)] + ([(t + .03, speed(hoof[j], 1.12), g * .7)] if tr else [])
        return far(seq(n * gap + .4, h), 6000, .08, .9, 90)
    kind('horse', best(horse, {'Clip-clop': 1, 'Horse': 1, 'Walk, footsteps': .1}, 60, 3))
    kind('door', [far(speed(cut(c, a, b, .02, .3), sp), 5000, .14, .9) for c, a, b, sp in (('2-91912-A', 0, 2.5, 1), ('2-91912-A', 2.4, 5, .9), ('3-103401-A', 0, 2.8, .9))])
    def chips(_):
        t, h = 0, []
        for i in range(int(U(5, 15))): f = U(2000, 3400); h.append((t, ring([(f, 1, .05), (f * 1.62, .7, .035), (f * 2.4, .4, .02)], .12, .0003), U(.35, 1))); t += U(.03, .085)
        return far(seq(t + .3, h), 7500, .12, .6)
    kind('chips', best(chips, {'Coin (dropping)': 1, 'Chink, clink': .5, 'Shuffling cards': 1}, 24, 4))
def outdoors():
    wood = [one(p) for p in block()]
    def pecker(i): p = E(speed(wood[int(R.integers(3, len(wood)))], U(.8, 1.5)), ('hp', 400)); p = fade(p[:int(U(.03, .06) * SR)], .0005, .02); p /= np.abs(p).max(); n, r = int(U(12, 22)), U(15, 22); return far(seq(n / r + .3, [(i / r + U(-.002, .002), p, (.55 + .45 * np.sin(np.pi * min(1, (i + 2) / n))) * U(.85, 1)) for i in range(n)]), 5000, .3, 1.5)
    kind('pecker', best(pecker, {'Tap': 1, 'Wood': 1, 'Knock': 1, 'Bird': 1, 'Telephone': -1, 'Sonar': -1}, 24, 3))
    kind('thrush', [far(cut('2-122616-A', a, b, .05, .3), 9000, .2, 1.4) for a, b in ((0, 1.9), (1.7, 3.5), (3.2, 5))])
    kind('chirp', [far(cut(k, a, b, .05, .3, 900), 9000, .12, 1.1) for k, a, b in (('3-181132-A', 0, 2.5), ('3-181132-A', 2.5, 5), ('4-223127-A', 0, 2.6), ('4-182795-A', 0, 5))])
    def cuckoo(i):
        h = []; n = 2 + i % 2; f = U(560, 700); br = U(.02, .1); h2 = U(0, .12); q = lambda f, d: ((np.sin(p := 2 * np.pi * np.cumsum(curve(d, [(0, f * .96), (.05, f), (d, f * .975)])) / SR) + h2 * np.sin(2 * p)) * curve(d, [(0, 0), (.05, 1), (d * .7, .8), (d, 0)]) + br * E(R.normal(size=len(T(d))).astype(np.float32), ('hp', 300), ('lp', 2500)) * curve(d, [(0, 0), (.04, 1), (d, 0)])).astype(np.float32)
        for i in range(n): h += [(i * 1.4, q(f, .19), 1), (i * 1.4 + .36, q(f * .8, .3), .95)]
        return far(seq(n * 1.4, h), 3000, .3, 1.8)
    kind('cuckoo', best(cuckoo, {'Bird': 1, 'Cuckoo' if 'Cuckoo' in _N else 'Bird vocalization, bird call, bird song': 1, 'Owl': .5, 'Coo': .3, 'Music': -.5}, 24, 2))
    def bee(k): x = clean(esc(k), .8, -9); n = len(x); return E(x * np.sin(np.pi * np.linspace(0, 1, n)) ** 2.2, ('hp', 140), ('lp', 5000))
    kind('bee', [bee('1-46938-A'), bee('5-198278-B')])
    kind('leaves', best(lambda i: (lambda w: (w[:, 0] * np.sin(np.pi * np.linspace(0, 1, len(w))) ** 1.3))(E(breeze(U(3.5, 5), U(1500, 3000), 100 + i, U(.7, 1.1), U(.2, .5), U(.4, 1.2), 1.6, 0), ('hp', 700))), {'Rustling leaves': 1, 'Rustle': .5, 'Wind': .4}, 16, 3))
    kind('frog', [far(cut('5-187201-B', a, b, .02, .15), 7000, .12, 1.0) for a, b in ((0, 1.7), (1.7, 3.3), (3.3, 5))])
    kind('crow', best(lambda i: far(cut(*(('1-75162-A', 0, 4.1), ('4-188287-A', 0, 3.8), ('4-138344-A', 0, 3), ('1-56233-A', 0, 3), ('1-56234-A', 0, 3.6), ('4-173865-B', 0, 3))[i], .01, .3), 6500, .15, 1.8), {'Crow': 1, 'Caw': 1}, 6, 4))
    kind('lamb', [far(cut(k, 0, 5, .05, .5), 5000, .14, 1.6) for k in ('5-200329-A', '5-200329-B', '5-200329-C', '1-121951-A')])
    kind('hen', [far(cut(k, 0, 5, .05, .4), 6000, .08, 1.1) for k in ('4-200330-A', '4-200330-B', '3-171281-A')])
    kind('rooster', [far(cut(k, 0, 5, .02, .3), 4200, .25, 2.2) for k in ('5-233160-A', '4-208021-A')])
    kind('gobble', best(lambda i: far(cut('4-234879-A', *((0, 1.8), (1.2, 3), (2, 4), (3, 5), (0, 3), (2, 5))[i], .03, .25), 7000, .08, 1.1), {'Turkey': 1, 'Gobble': 1}, 6, 2))
    kind('bells', [far(cut(k, 0, 5, .5, 1.8), 3600, .3, 2.6) for k in ('1-56907-A', '2-56926-A', '4-125825-A', '4-125825-B')])
    kind('thunder', best(lambda i: fade(E(cut(*(('1-101296-A', 0), ('1-101296-B', 0), ('4-161519-A', 0), ('3-144891-A', 0), ('4-156993-A', 0), ('5-156999-A', 0), ('3-144891-B', 0))[i], None, .35, 1.8, 25), ('lp', 2600)), .3, 1.6), {'Thunder': 1, 'Thunderstorm': 1}, 7, 5))
    kind('drops', best(lambda i: far(seq(1.0 * (1 + i % 3) + .3, [(1.0 * j * U(.8, 1.05), speed(cut(*(('3-156907-A', 0, 2.4), ('4-212604-B', 0, 1.2), ('3-164592-A', 0, 2.1), ('3-164593-A', 0, 2.5))[i % 4], .004, .1), U(.9, 1.7)), U(.4, 1)) for j in range(1 + i % 3)]), 9000, .15, 1.2), {'Drip': 1, 'Plop': 1, 'Water': .5, 'Raindrop': .5}, 24, 4))
    kind('fw', best(lambda i: far(cut(*(('5-160614-A', 0), ('5-160614-B', 0), ('5-160614-D', 0), ('5-160614-H', 0), ('1-160563-A', 0), ('1-160563-B', 0), ('2-117615-A', 0), ('5-160614-C', 0))[i], 5, .1, .9, 40), 4200, .12, 2.), {'Fireworks': 1, 'Explosion': .3}, 8, 5))
    kind('snow', best(lambda i: cut(('5-263501-A', '5-263491-A', '5-263490-A', '3-94344-A')[i], 0, 5, .3, .6), {'Walk, footsteps': 1}, 4, 2))
    kind('leafwalk', best(lambda i: cut(('3-94342-A', '4-218304-A', '4-218304-B')[i], 0, 5, .4, .8), {'Walk, footsteps': 1}, 3, 2))
    kind('dock', [far(speed(cut(c, a, b, .1, .5), sp), 5000, .1, 1.2) for c, a, b, sp in (('2-91912-A', 0, 5, .75), ('2-91912-A', 1.25, 3.75, .8), ('2-91912-B', 1.25, 3.75, .6))])
if __name__ == '__main__':
    for f in sys.argv[1:]: globals()[f]()
    picture([(f'{k}{i}', x) for k, v in K.items() for i, x in enumerate(v)], '/tmp/s/kinds.png', 9)

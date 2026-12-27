"""Music that is part of the scenery: a saloon pianist, a mouth organ, a tin whistle in a pub, a music box, a harp, an organ. All tunes are our own."""
from kinds import *
from insts import files, Inst, N, SI
from band import Song
def cast():
    A = V + 'Aerophones/'; H = {}
    H['knight'] = Inst('knight', files(V + 'Chordophones/Zithers/Upright Piano, Knight/Sustains', '*.wav', r'_([A-G]#?-?\d)\.wav', (r'_vl(\d)_',)), rel=.16, cut=4)
    H['mouth'] = Inst('mouth', files(A + 'Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Vib', '*.wav', r'_([A-G]#?-?\d)[_.]'), rel=.12, cut=5, att=.03)
    H['rec'] = Inst('rec', files(A + 'Edge-blown Aerophones/Baroque Soprano Recorder/Sustain', '*.wav', r'_([A-G]#?-?\d)_'), rel=.05, cut=4)
    H['organ'] = Inst('organ', files(A + 'Edge-blown Aerophones/Pipe Organ/Quiet', '*.wav', r'_([A-G]#?-?\d)_'), rel=.5, cut=9, att=.05)
    H['harp'] = Inst('harp', files(O + 'Strings/Harp', '*.wav', N), rel=2.2, cut=6)
    H['folk'] = Inst('folk', files(V + 'Chordophones/Composite Chordophones/Folk Harp', '*.wav', r'_([A-G]#?-?\d)_', (r'_v(\d)_',)), rel=1.5, cut=5)
    H['glock'] = Inst('glock', files(SI + 'Glockenspiel', '*.wav', N, (r'_(soft|medium|loud)_', {'soft': 0, 'medium': 1, 'loud': 2})), ring=True, cut=4)
    H['fiddle'] = Inst('fiddle', files(O + 'Strings/Solo Violin', '**/*.wav' if False else '*/*.wav', r'_([A-G]#?-?\d)_'), rel=.08, cut=4) if 0 else None
    fd = V + 'Membranophones/Struck Membranophones/Frame Drum'; fs = sorted(glob.glob(glob.escape(fd) + '/HDrumL_Hit_v2*')), sorted(glob.glob(glob.escape(fd) + '/HDrumS_HitMuted_v2*')); H['bod'] = Inst('d-bod', [(p, 0, 0) for p in fs[0]], ring=True, tuned=False, cut=1); H['bodm'] = Inst('d-bodm', [(p, 0, 0) for p in fs[1]], ring=True, tuned=False, cut=.6); return H
def lay(beat, beats, play, tail=1.6, seed=1): # plays a piece once and cuts it out, with its last notes ringing on
    lead = int(np.ceil(.3 / beat)); s = Song(beat, beats + lead + int(np.ceil((tail + .4) / beat)), seed); play(lambda t, i, n, at, d, v: s.play(t, i, n, at + lead, d, v)); return sum(s.tracks.values()), s
def shift(m, a): return [(t + a, n, d) for t, n, d in m]
def tune(text, unit=1.): # 'C5:2 E5 -:1' -> notes one after another, lengths in units
    t, out, d = 0., [], 1.
    for w in text.split():
        if w == '|': continue
        n, *l = w.split(':'); d = float(l[0]) if l else d; out += [] if n == '-' else [(t, midi(n), d * unit)]; t += d * unit
    return out, t
def rag1(P, H): # 16 bars in C, two beats each
    rh = [('E5:1 G5:2 E5:1 C5:2 G4:2'), ('A4:1 C5:2 A4:1 G4:4'), ('D5:1 F5:2 D5:1 B4:2 G4:2'), ('A4:1 B4:2 A4:1 G4:4'), ('F4:1 G4:1 B4:1 D5:2 B4:1 G4:2'), ('A4:1 B4:1 D5:1 F5:2 D5:1 B4:2'), ('E5:1 D#5:1 E5:1 G5:2 E5:1 C5:2'), ('E5:2 G4:2 A4:1 B4:1 C5:1 D5:1'),
          ('E5:1 G5:2 E5:1 C5:2 G4:2'), ('G5:1 Bb5:2 G5:1 E5:2 C5:2'), ('A5:1 A5:2 F5:1 C5:2 A4:2'), ('Ab5:1 Ab5:2 F5:1 D5:2 C5:2'), ('G5:1 E5:2 C5:1 E5:1 C#5:2 A4:1'), ('F#5:1 D5:2 A4:1 F5:1 D5:2 B4:1'), ('C5:1 E5:1 G5:1 C6:2 G5:1 E5:2'), ('C5:2 G4:2 C5:4')]
    lh = ['C C', 'C C', 'G7 G7', 'G7 G7', 'G7 G7', 'G7 G7', 'C C', 'C C', 'C C', 'C7 C7', 'F F', 'Fm Fm', 'Cg A7', 'D7 G7', 'C C', 'C C.']
    L = {'C': ('C2', 'G2', 'E3 G3 C4'), 'G7': ('G2', 'D2', 'F3 G3 B3'), 'C7': ('C2', 'G2', 'E3 G3 Bb3'), 'F': ('F2', 'C2', 'F3 A3 C4'), 'Fm': ('F2', 'Ab2', 'F3 Ab3 D4'), 'Cg': ('G2', 'G2', 'E3 G3 C4'), 'A7': ('A2', 'A2', 'E3 G3 C#4'), 'D7': ('D2', 'D2', 'F#3 A3 C4'), 'C.': ('C2', 'C2', 'E3 G3 C4')}
    for b, (r, l) in enumerate(zip(rh, lh)):
        for t, n, d in tune(r, .25)[0]:
            P('p', H['knight'], n, b * 2 + t + (.03 if (t * 4) % 2 else 0), d * .95, .62 + .1 * (d > .3)); (P('p', H['knight'], n - 12, b * 2 + t, d * .95, .42) if b % 8 in (0, 2, 6) and d > .3 else None)
        for k, c in enumerate(l.split()):
            lo, lo2, ch = L[c]; x = lo if k == 0 else lo2; P('p', H['knight'], midi(x), b * 2 + k, .45, .58); P('p', H['knight'], midi(x) - 12 if midi(x) > 40 else midi(x), b * 2 + k, .45, .36)
            if c != 'C.' : [P('p', H['knight'], midi(n), b * 2 + k + .5, .32, .4) for n in ch.split()]
def rag2(P, H): # an old waltz in G, 16 bars of three
    rh = ['D5:2 B4:1', 'G5:3', 'F#5:1 E5:1 D5:1', 'E5:3', 'C5:2 A4:1', 'F#5:3', 'E5:1 D5:1 C5:1', 'B4:3', 'D5:2 B4:1', 'G5:2 A5:1', 'B5:1 A5:1 G5:1', 'E5:2 C5:1', 'D5:1 B4:1 G4:1', 'C5:1 A4:1 F#4:1', 'G4:1 B4:1 D5:1', 'G5:3']
    lh = ['G', 'G', 'G', 'C', 'Am', 'D7', 'D7', 'G', 'G', 'G7', 'G7', 'C', 'G', 'D7', 'G', 'G']; L = {'G': ('G2', 'B3 D4'), 'C': ('C3', 'C4 E4'), 'Am': ('A2', 'C4 E4'), 'D7': ('D3', 'C4 F#4'), 'G7': ('G2', 'B3 F4')}
    for b, (r, l) in enumerate(zip(rh, lh)):
        for t, n, d in tune(r)[0]:
            P('p', H['knight'], n, b * 3 + t, d * .98, .6); P('p', H['knight'], n - (3 if (n - 3) % 12 in (7, 9, 11, 0, 2, 4, 6) else 4), b * 3 + t, d * .98, .4)
            if d == 3: [P('p', H['knight'], n + (12 if k % 2 else 0), b * 3 + t + 1 + k * .25, .3, .26) for k in range(8)] # a little shake on the long notes
        lo, ch = L[l]; P('p', H['knight'], midi(lo), b * 3, .9, .56); [P('p', H['knight'], midi(n), b * 3 + k, .5, .36) for k in (1, 2) for n in ch.split()]
def lonesome(P, H, k): # mouth organ, slow
    for t, n, d in tune(('G4:1 C5:2 D5:1 E5:3 D5:.5 C5:.5 A4:2 G4:3', 'E5:1.5 D5:.5 C5:2 A4:1 C5:1 D5:3 G4:1 C5:3')[k])[0]: P('m', H['mouth'], n, t, d * .97, .6); (P('m', H['mouth'], n - 5 if n % 12 in (0, 5) else n - 3, t + .05, d * .9, .3) if d >= 2 else None)
JIG = ('D5:1 F#5 A5 B5 A5 F#5 A5 F#5 D5 E5 F#5 E5 D5 F#5 A5 B5 C#6 D6 B5 A5 F#5 E5:3 G5:1 B5 G5 F#5 A5 F#5 E5 F#5 G5 A5 B5 C#6 D6 B5 A5 F#5 A5 F#5 E5 F#5 E5 D5:3',
       'A5:1 B5 A5 F#5 A5 D6 B5 G5 B5 A5 F#5 D5 G5 F#5 E5 F#5 D5 F#5 E5 D5 C#5 B4 C#5 A4 A5 B5 A5 F#5 A5 D6 B5 C#6 D6 E6 D6 B5 A5 F#5 A5 G5 E5 C#5 D5 E5 F#5 D5:3')
def jig(P, H, k):
    m, L = tune(JIG[k]); bar = [('D3', 'A3 D4 F#4'), ('D3', 'A3 D4 F#4'), ('D3', 'A3 D4 F#4'), ('A2', 'A3 C#4 E4'), ('G2', 'G3 B3 D4'), ('A2', 'A3 C#4 E4'), ('D3', 'A3 D4 F#4'), ('D3', 'A3 D4 F#4')]
    if k: bar = [bar[j] for j in (0, 4, 0, 3, 0, 4, 3, 0)]
    for i, (t, n, d) in enumerate(m):
        if t % 3 == 0 and i % 4 == 0: P('w', H['rec'], n + 2, t - .02, .16, .45) # a flick of the finger before some notes
        P('w', H['rec'], n, t, d * .93, 1. if t % 3 == 0 else .85)
    for b in range(int(L // 6)):
        lo, ch = bar[b % 8]; P('h', H['folk'], midi(lo), b * 6, 3, .3); P('h', H['folk'], midi(lo) + 12, b * 6 + 3, 2, .24); [P('h', H['folk'], midi(n), b * 6 + o, 1.4, .18) for o in (2, 5) for n in ch.split()]
        for o, w, v in ((0, 'bod', .34), (2, 'bodm', .2), (3, 'bod', .28), (4, 'bodm', .14), (5, 'bodm', .2)): P('d', H[w], 0, b * 6 + o, 1, v)
BOX = ('G5:1 E5:.5 G5 C6:1 B5 A5:.5 G5 E5:1 F5 A5:.5 F5 D5:1 G5:3', 'E5:.5 G5 C6 G5 E6:1 D6:.5 C6 A5:1 C6 B5:.5 A5 G5 F5 E5:1 D5 C5:2', 'C6:1 A5:.5 F5 A5:1 G5:.5 E5 C5:1 E5 D5:.5 F5 A5 B5 C6:3')
def box(P, H, k): # a music box running down
    for t, n, d in tune(BOX[k])[0]: P('b', H['glock'], n + 12, t * (1 + t * .012), 2, .34); (P('b', H['glock'], n, t * (1 + t * .012), 2, .2) if t % 1 == 0 else None)
def strings(P, H, k):
    run = (['C3', 'G3', 'C4', 'D4', 'E4', 'G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'E6'], ['F3', 'C4', 'E4', 'G4', 'A4', 'C5', 'E5', 'G5', 'C6', 'E6'], ['E6', 'C6', 'B5', 'G5', 'E5', 'D5', 'B4', 'G4', 'E4', 'C4', 'G3', 'C3'], ['A3', 'E4', 'G4', 'B4', 'C5', 'E5', 'G5', 'B5', 'E6', 'G6'])[k]
    for i, n in enumerate(run): P('h', H['harp'], midi(n), i * .5, 5, .36 + .02 * i)
def dark(P, H, k): # a few low chords on an organ, somewhere behind a wall
    for t, c, d in (((0, 'D2 A2 D3 F3', 3), (3, 'Bb1 F2 D3 F3', 3), (6, 'E2 Bb2 D3 G3', 2), (8, 'A1 A2 C#3 E3', 4)), ((0, 'D3 F3 A3', 1.5), (1.5, 'D3 F3 Bb3', 1.5), (3, 'D3 G#3 B3', 3), (6, 'C#3 G3 A3', 1.5), (7.5, 'D2 A2 D3 F3 A3', 4.5)))[k]: [P('o', H['organ'], midi(n), t, d * .98, .5) for n in c.split()]
def music():
    H = cast(); say = lambda x: mono(x).astype(np.float32)
    def worn(P): # two strings a hair apart: a piano that has seen better days
        def play(t, i, n, at, d, v): P(t, i, n - .045, at, d, v); P(t, i, n + .085, at + .004, d, v * .72)
        return play
    saloon = lambda x: far(E(x, ('pk', 900, 3, .9), ('pk', 250, -3, 1)), 3800, .2, 1.2, 150)
    kind('rag', [saloon(say(lay(.66, 32, lambda P: rag1(worn(P), H))[0])), saloon(say(lay(.40, 48, lambda P: rag2(worn(P), H), seed=4)[0]))], -22)
    kind('mouth', [far(say(lay(.62, 14, lambda P: lonesome(P, H, k), 1.2, 3 + k)[0]), 3800, .3, 1.8, 200) for k in (0, 1)], -22)
    kind('jig', [far(say(lay(.178, 48, lambda P: jig(P, H, k), 1.4, 5 + k)[0]), 5200, .2, 1.1, 90) for k in (0, 1)], -22)
    kind('box', [far(trim(say(lay(.62, 9, lambda P: box(P, H, k), 2.6, 8 + k)[0]), -46), 9000, .25, 1.6, 400) for k in (0, 1, 2)], -22)
    kind('harp', [far(trim(say(lay(.24, 6, lambda P: strings(P, H, k), 3.4, 12 + k)[0]), -46), 9000, .22, 1.8, 90) for k in range(4)], -22)
    kind('organ', [far(trim(say(lay(.8, 12, lambda P: dark(P, H, k), 1.5, 20 + k)[0]), -46), 2600, .38, 2.6, 50) for k in (0, 1)], -22)
if __name__ == '__main__': music(); picture([(f'{k}{i}', x) for k, v in K.items() for i, x in enumerate(v)], '/tmp/s/tunes.png', 5); [sf.write(f'out/{k}{i}.wav', x, SR) for k, v in K.items() for i, x in enumerate(v)]

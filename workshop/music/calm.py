"""The screens behind the main menu: the same tune, half asleep. Electric piano, vibraphone, strings, a soft bossa."""
from theme import *
from insts import make
I = make(); I['vibsoft'].rel = .9; s = Song(BEAT, BARS * 4, seed=9); P = s.play
sec = lambda b: 'A' if b < 8 else 'A2' if b < 16 else 'B' if b < 24 else 'A3' if b < 32 else 'C'
VO = {'F6': 'A3 C4 E4 G4', 'F#o': 'A3 C4 Eb4 F#4', 'Gm7': 'Bb3 D4 F4 A4', 'G#o': 'B3 D4 F4 G#4', 'Am7': 'C4 E4 G4 A4', 'Ab7': 'C4 Eb4 Gb4 Bb4', 'C9': 'Bb3 D4 E4 A4', 'Gm7C9': 'Bb3 D4 F4 A4', 'Gm7C7': 'Bb3 D4 F4 A4', 'BbM7': 'A3 C4 D4 F4', 'Bbm6': 'G3 C4 Db4 F4', 'D7b9': 'F#3 C4 Eb4 A4', 'G9': 'F3 A3 B3 E4', 'Db7': 'F3 B3 Eb4 G4', 'Gm9': 'F3 A3 Bb3 D4', 'C7+': 'E3 G#3 Bb3 D4'}
VO = {k: [midi(n) for n in v.split()] for k, v in VO.items()}; VO2 = [midi(n) for n in 'Bb3 D4 E4 A4'.split()]
SCALE = {'F6': 'F G A C D', 'C9': 'C D E G A Bb', 'C7+': 'C E G# Bb', 'Gm7C9': 'G A Bb C D E', 'Gm7C7': 'G A Bb C D E'}
def hit(track, word, b, at, vel, pan=0., bend=0.): P(track, I[word], 0, b * 4 + at, 1, vel, pan, .006, {'conga': 1.1, 'tumba': -1.0}.get(word, bend))
def strum(v, at, d, vel, gap=.03):
    for k, n in enumerate(v): P('ep', I['ep'], n, at + k * gap, d - k * gap, vel * (1 if k else .92) * (1.06 if k == len(v) - 1 else 1), -.12 + .08 * k, .004)
def tune(m, t, d, v, who='lead'): # a bell-like voice: vibraphone, with the electric piano inside it, an octave lower
    end = 4 - t % 4 + .1; P('lead', I['vibsoft'], m, t, min(d + 1.2, max(end, d)), v, .1, .006); P('lead', I['ep'], m - 12, t, min(d + .5, max(end, d)), v * .8, -.1, .006)
for b in range(BARS):
    q, c = sec(b), CH[b]; R, F = c[1]; v = VO[c[0]]; split = c[0] in ('Gm7C9', 'Gm7C7'); nxt = CH[(b + 1) % BARS][1][0]; last = b % 8 == 7
    # ---- bass
    P('bass', I['bass'], R, b * 4, 1.4, .56)
    if split: P('bass', I['bass'], F, b * 4 + 2, 1.4, .52); P('bass', I['bass'], F - 7 if F > 45 else F, b * 4 + 3.5, .45, .4)
    else: P('bass', I['bass'], F, b * 4 + 1.5, .5, .4); P('bass', I['bass'], F, b * 4 + 2, 1.4, .5); a = nxt - 1 if nxt > R else nxt + 1 if nxt < R else F; P('bass', I['bass'], a if 28 <= a <= 52 else R, b * 4 + 3.5, .45, .42)
    # ---- electric piano
    w = VO2 if split else v
    if b % 2 == 0: strum(v, b * 4, 1.45 if not split else 1.9, .44); strum(w[1:], b * 4 + 1.5 + (.5 if split else 0), 1.2, .28); strum(w[1:], b * 4 + 3, .95, .32)
    else: strum(v, b * 4, 2.4 if not split else 1.9, .42); strum(w[1:], b * 4 + 2.5 - (.5 if split else 0), 1.4, .34)
    # ---- strings, one long breath a bar
    hi = sorted({(n - 60) % 12 + 72 if (n - 60) % 12 < 5 else (n - 60) % 12 + 60 for n in v[-2:]}); g = .30 if q in ('A', 'C') else .38
    for n in hi: P('pad', I['vln'], n, b * 4 - .06, 4.1, g, -.5 + .25 * (n % 3), .02)
    for n in v[1:3]: P('pad', I['vla'], n, b * 4 - .06, 4.1, g * 1.05, .35, .02)
    P('pad', I['vlc'], R + 12, b * 4 - .06, 4.1, g * .95, .1, .02)
    # ---- a soft bossa
    for k in range(8): hit('shaker', 'shld' if k % 2 == 0 else 'shlu', b, k / 2, .5 if k in (0, 3, 6) else .3, .45)
    for at in ((0, 1.5, 3) if b % 2 == 0 else (1, 2.5)): hit('stick', 'clave', b, at, .5, -.4, -5)
    for at, x in ((3, .4), (3.5, .46)): hit('congas', 'conga' if b % 2 == 0 else 'tumba', b, at, x, -.3)
    if b % 2: hit('congas', 'tumba', b, 1.5, .3, -.35)
    # ---- the tune
    bar = TUNE[b]
    for i, (at, m, d) in enumerate(bar):
        t = b * 4 + at; tail = at >= 3
        if q == 'A':
            if not tail: tune(m, t, d if d < 1 else 2.4 if at == 1.5 else 1.4, .56 if d > 1 else .47)
        if q == 'A2':
            if not tail: tune(m, t, d if d < 1 else 2.4 if at == 1.5 else 1.4, .56 if d > 1 else .47); (P('glock', I['glock'], m + 12, t, 1, .3, .2) if d > 1 else None)
            else: P('flute', I['flute'], m + (12 if m < 74 else 0), t, d + .1, .5, .3, .008)
        if q == 'B':
            P('flute', I['flute'], m, t, d + .05, .62 if d > 1 else .52, .12, .008)
            if d > 1: tune(m - 12, t + (.0 if at == 0 else .0), d, .34)
        if q == 'A3':
            if not tail or b % 2: tune(m, t, d if d < 1 else 2.4 if at == 1.5 else 1.4, .58 if d > 1 else .48)
            if not tail: P('glock', I['glock'], m + 12, t, 1, .34 if d > 1 else .24, .2); P('pad', I['vln'], m, t, d + .3, .3, -.3, .015)
        if q == 'C' and b >= 38: tune(m, t, d, .46)
    if q == 'A2' and bar and b < 14: P('flute', I['flute'], v[2] + 12 if v[2] < 66 else v[2], b * 4 + 1.5 if b >= 12 else b * 4, 1.3, .3, .3, .01) if b % 4 == 0 else None
    if q == 'B': # broken chords
        for k, n in enumerate([v[0], v[1], v[2], v[3], v[2] + 12, v[3] + 0, v[2], v[1]]): P('harp', I['harp'], n + (12 if k in (0, 1) else 0), b * 4 + k / 2, 1.5, .34 + .06 * (k == 0), .4 - k * .1)
    if q == 'C' and b < 38:
        up = [v[0], v[1], v[2], v[3], v[0] + 12, v[1] + 12, v[2] + 12, v[3] + 12]
        for k, n in enumerate(up if b % 2 == 0 else up[::-1]): P('harp', I['harp'], n, b * 4 + k / 2, 2, .42, -.5 + k * .13); (P('lead', I['vibsoft'], n + (12 if n < 72 else 0), b * 4 + k / 2, 1.4, .30, .1) if k % 2 == 0 else None)
        if b % 2 == 0: P('marimba', I['marimba'], v[3], b * 4 + 1.5, 1, .34, .2); P('marimba', I['marimba'], v[2] + 12, b * 4 + 2, 1, .4, .2)
    if last: # the harp runs up into the next eight bars
        pcs = {midi(x + '4') % 12 for x in SCALE[c[0] if c[0] in SCALE else 'F6'].split()}; run = [n for n in range(60, 97) if n % 12 in pcs][:12]
        for k, n in enumerate(run): P('harp', I['harp'], n, b * 4 + 2.5 + k * .125, 2.5, .26 + .016 * k, -.5 + k * .08, .003)
        P('tree', I['tree'], 0, ((b + 1) % BARS) * 4 - .25, 1, .4, .3)
if __name__ == '__main__': import desk; desk.save(s, 'calm')

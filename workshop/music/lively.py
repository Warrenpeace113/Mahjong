"""The title screen and the main menu: a cha-cha for a small dance band."""
from theme import *
from insts import make
I = make(); s = Song(BEAT, BARS * 4, seed=5); P = s.play
sec = lambda b: 'A' if b < 8 else 'A2' if b < 16 else 'B' if b < 24 else 'A3' if b < 32 else 'C'
TUNED = {'conga': 1.1, 'tumba': -1.0, 'kick': 1.1, 'bellm': -1.1, 'bell': .2, 'timh': 7.7, 'timl': 7.3, 'bongo': .2} # drums have a pitch too: F or C, which sit well with every chord
def hit(track, word, b, at, vel, pan=0., bend=0., loose=.004): P(track, I[word], 0, b * 4 + at, 1, vel, pan, loose, TUNED.get(word, bend))
def third(m, names, low=3, high=9): # the nearest chord tone below, for a second voice
    pcs = {midi(t + '4') % 12 for t in names}
    for d in range(low, high):
        if (m - d) % 12 in pcs: return m - d
    return m - low
for b in range(BARS):
    q, c = sec(b), CH[b]; (R, F), (i1, i2, top) = c[1], c[2]; nxt = CH[(b + 1) % BARS][1][0]; split = c[0] in ('Gm7C9', 'Gm7C7'); fill = b % 8 == 7; last = b % 8 == 6
    # ---- bass
    P('bass', I['bass'], R, b * 4, 1.35, .82)
    if split: P('bass', I['bass'], R + 7 if R < 46 else R, b * 4 + 1.5, .45, .66); P('bass', I['bass'], F, b * 4 + 2, .9, .8); P('bass', I['bass'], F - 5 if F > 43 else F + 7, b * 4 + 3, .45, .64); P('bass', I['bass'], F - 7 if F > 45 else F, b * 4 + 3.5, .4, .66)
    else:
        P('bass', I['bass'], F, b * 4 + 1.5, 1.1, .72); P('bass', I['bass'], R + 12 if R < 40 else F, b * 4 + 3, .45, .66); a = nxt - 1 if nxt > R else nxt + 1 if nxt < R else F; P('bass', I['bass'], a if 28 <= a <= 52 else R, b * 4 + 3.5, .42, .7)
    # ---- piano: a montuno, two bars long
    v = {'A': .46, 'A2': .5, 'B': .44, 'A3': .5, 'C': .7}[q]; two = b % 2 == 0; solo = q == 'C' and len(TUNE[b]) > 3 # in a solo bar the piano plays along instead
    if solo:
        for at, m, d in TUNE[b]: P('piano', I['piano'], m, b * 4 + at, d, .74, -.22); P('piano', I['piano'], m - 12, b * 4 + at, d, .7, -.22)
    for at, k in ((0, 'all'), (1, 'top'), (1.5, 'in'), (2.5, 'top'), (3.5, 'in')) if two else ((.5, 'top'), (1.5, 'in'), (2.5, 'top'), (3.5, 'in')):
        if solo or fill and at > 2 and q != 'B': continue
        x = CH[(b + 1) % BARS][2] if at == 3.5 else [48 + (n - 48) % 12 + 12 for n in (F, F + 4 + (0 if split else 0))] and c[2]
        if split and at >= 2: x = [midi('E4'), midi('Bb4'), midi('C5')] if at < 3.5 else x
        for n in ([top + 12, top] if k == 'top' else x[:2] if k == 'in' else [x[0], x[1], top]): P('piano', I['piano'], n - (12 if k == 'in' and q != 'C' else 0) + (0 if k != 'top' else (0 if q == 'C' else -12)), b * 4 + at, .42 if k != 'all' else .7, v * (1.08 if k == 'top' else .9), -.22)
        if q == 'C' and k == 'top': P('piano', I['piano'], top - 12, b * 4 + at, .42, v * .8, -.22)
    # ---- drums
    for at, w, vel, p in ((0, 'heel', .42, -.3), (.5, 'heel', .26, -.3), (1, 'slap', .74, -.22), (1.5, 'heel', .3, -.3), (2, 'heel', .4, -.3), (2.5, 'heel', .26, -.3), (3, 'conga', .8, -.3), (3.5, 'conga', .88, -.3)): hit('congas', w, b, at, vel, p)
    if b % 2: hit('congas', 'tumba', b, 1.5, .62, -.42); hit('congas', 'tumba', b, 2, .7, -.42)
    for at in (0, 2): hit('guiro', 'glong', b, at, .62 if q != 'B' else .4, -.55, 2)
    for at in (1, 1.5, 3, 3.5): hit('guiro', 'gshort', b, at, (.6 if at % 1 == 0 else .46) * (1 if q != 'B' else .65), -.55, 2)
    if q != 'B':
        for at in range(4): hit('bell', 'bellm' if q in ('A', 'A2') else 'bell', b, at, (.6 if at % 2 == 0 else .44) * (.8 if q == 'A' else 1), .34)
        if q in ('A3', 'C'):
            for at in (1.5, 2.5, 3.5) if b % 2 else (.5, 2.5, 3.5): hit('bell', 'bellm', b, at, .34, .34)
    for at in ((1, 2) if b % 2 == 0 else (0, 1.5, 3)): hit('clave', 'clave', b, at, .56 if q != 'C' else .74, .6)
    for k in range(8): hit('shaker', 'shd' if k % 2 == 0 else 'shu', b, k / 2, .62 if k % 2 else .42, .5)
    if q in ('B', 'C', 'A3'):
        for k in range(8): hit('bongos', {0: 'bongo', 4: 'bongo', 6: 'bongol'}.get(k, 'bongom'), b, k / 2, {0: .72, 4: .66, 6: .76}.get(k, .36), .42)
    if q != 'A':
        for at in (1, 3): hit('claps', 'clap', b, at, .56 if q == 'A2' else .4 if q == 'B' else .72, -.05)
    for at in (0, 2) if q in ('A', 'B') else (0, 1, 2, 3): hit('kick', 'kick', b, at, .62 if at == 0 else .5, 0)
    if q in ('A2', 'A3', 'C'):
        for at in (.5, 1.5, 2.5, 3.5): hit('hat', 'hat', b, at, .5, .2)
    if q == 'A' and b % 2 == 1 and b < 7: [hit('claps', 'clap', b + d, at, .6, -.05) for d, at in ((0, 3), (0, 3.5), (1, 0))] # cha-cha-cha
    if fill: # sticks on the timbales into the next eight bars
        r = [(3, 'timh', .5), (3.25, 'timh', .6), (3.5, 'timh', .74), (3.75, 'timl', .9)] if q != 'C' else [(2.75, 'timh', .5), (3, 'timh', .62), (3.25, 'timh', .7), (3.5, 'timl', .8), (3.75, 'timl', .95)]
        for at, w, vel in r: hit('timbales', w, b, at, vel, .3)
        hit('crash', 'crash', (b + 1) % BARS, 0, .72 if q != 'A' else .56, .35)
    if q == 'B' and b == 23: hit('crash', 'swell2', b, 0, .42, .3)
    # ---- the tune
    bar = TUNE[b]
    for at, m, d in bar:
        t = b * 4 + at; acc = 1.12 if d > 1 else 1
        if q == 'A': P('vibes', I['vibes'], m, t, d + .3, .6 * acc, .18); P('flute', I['flutes'] if d <= .5 else I['flute'], m + 12, t, d, .62 * acc, -.12, .008)
        if q == 'A2': P('trumpets', I['tpts'] if d <= .5 else I['tpt'], m, t, d, .72 * acc, -.3); P('trumpets', I['tpts'] if d <= .5 else I['tpt'], third(m, tones(c[0])), t, d, .58 * acc, -.05); P('sax', I['saxn'], m - 12, t, d, .5 * acc, .25)
        if q == 'B': P('sax', I['sax'] if d > .6 else I['saxn'], m - 12, t, d, .74 * acc, -.16, .009); P('strings', I['vln'], m, t, d + .1, .62, -.35); P('strings', I['vln'], m, t + .02, d + .1, .5, .4); P('vibes', I['vibes'], m, t, d, .34, .18)
        if q == 'A3': P('trumpets', I['tpts'] if d <= .5 else I['tpt'], m, t, d, .76 * acc, -.3); P('trumpets', I['tpts'] if d <= .5 else I['tpt'], third(m, tones(c[0])), t, d, .62 * acc, -.05); P('flute', I['flutes'] if d <= .5 else I['flute'], m + 12, t, d, .58 * acc, .1); P('vibes', I['vibes'], m, t, d + .2, .46 * acc, .18)
        if q == 'C': P('vibes', I['vibes'], m, t, d + .1, .82, .18); P('flute', I['flutes'], m if m > 84 else m + 12, t, d, .72, -.12); P('marimba', I['marimba'], m, t, d, .55, .3)
    # ---- the brass answers
    def stab(at, d, vel, up, low, fall=False):
        for k, n in enumerate(up): P('brass', I['tpts'] if d < .6 else I['tpt'], midi(n), b * 4 + at, d, vel, -.42 + k * .2)
        for k, n in enumerate(low): P('bones', I['tbns'] if d < .6 else I['tbn'], midi(n), b * 4 + at, d, vel * .95, .3 + k * .15)
        if fall: P('bones', I['fall'], midi(low[-1]), b * 4 + at + d * .8, 1, vel * .7, .4)
    if b == 7: stab(2, .4, .7, ('G4', 'Bb4', 'E5'), ('C3', 'E3')); stab(2.5, .8, .95, ('Bb4', 'E5', 'A5'), ('C3', 'G3'), True)                       # Mah-jong!
    if b in (15, 31): stab(1.5, .4, .7, ('A4', 'C5', 'F5'), ('F3', 'C4')); stab(2, .9, .95, ('C5', 'F5', 'A5'), ('F3', 'D4'), True)
    if q == 'A' and b in (1, 2, 3): stab(0, .35, .5, {1: ('A4', 'C5', 'Eb5'), 2: ('Bb4', 'D5', 'F5'), 3: ('B4', 'D5', 'F5')}[b], {1: ('F#3', 'C4'), 2: ('G3', 'D4'), 3: ('G#3', 'D4')}[b])
    if q == 'A2' and b < 14: # the trombones walk up under the tune
        P('bones', I['tbn'], R + 12 if R < 43 else R + 12, b * 4, 1.8, .5, .35); P('bones', I['tbns'], i1 - 12 if i1 > 60 else i1, b * 4 + 2.5, .4, .5, .5); P('bones', I['tbns'], i2 - 12, b * 4 + 2.5, .4, .5, .3)
    if q == 'B':
        for k, n in enumerate((i1 - 12, i2 - 12, top - 12)): P('bones', I['tbn'], n, b * 4, 3.7, .3 + .02 * (b - 16), .2 + k * .15, .012)
        if b >= 20: stab(2.5, .35, .34 + .07 * (b - 20), {20: ('B4', 'D5', 'F5'), 21: ('B4', 'Db5', 'F5'), 22: ('Bb4', 'D5', 'F5'), 23: ('Bb4', 'E5', 'G#5')}[b], ()); stab(3.5, .35, .4 + .07 * (b - 20), {20: ('B4', 'D5', 'F5'), 21: ('B4', 'Db5', 'F5'), 22: ('Bb4', 'D5', 'F5'), 23: ('C5', 'E5', 'G#5')}[b], ())
    if q == 'A3' and b < 30:
        P('bones', I['tbn'], R + 12, b * 4, 1.4, .56, .3); P('bones', I['tbn'], F + 5 if F < 48 else F, b * 4 + 1.5, 1.4, .52, .3); P('bones', I['tbns'], top - 12, b * 4 + 3, .4, .56, .45); P('bones', I['tbns'], top - 12, b * 4 + 3.5, .4, .62, .45)
        P('strings', I['vln'], top + 12, b * 4, 3.8, .4, -.4, .012); P('strings', I['vln'], i2 + 12 if i2 + 12 != top + 12 else i1 + 12, b * 4, 3.8, .34, .4, .012)
    if b in (32, 34, 36): u = {32: (('A4', 'C5', 'F5'), ('C5', 'F5', 'A5')), 34: (('Bb4', 'D5', 'F5'), ('D5', 'F5', 'Bb5')), 36: (('A4', 'C5', 'F5'), ('D5', 'F5', 'A5'))}[b]; w = {32: ('F3', 'C4'), 34: ('G3', 'D4'), 36: ('F3', 'C4')}[b]; stab(1.5, .4, .76, u[0], w); stab(2, 1.0, 1., u[1], w, b == 36)
    if b == 38: [P('trumpets', I['tpts'], m, b * 4 + at, d, .7, -.2) for at, m, d in bar]; [P('sax', I['saxn'], m - 12, b * 4 + at, d, .66, .2) for at, m, d in bar]
    if b == 39: stab(0, .4, .85, ('C5', 'F5', 'A5'), ('F3', 'D4')); stab(1.5, .4, .8, ('A4', 'C5', 'F5'), ('F3', 'C4')); stab(2, .8, 1., ('C5', 'F5', 'C6'), ('F3', 'D4'), True); hit('slapv', 'slapv', b, 2.5, .5, .5)
if __name__ == '__main__': import desk; desk.save(s, 'lively')

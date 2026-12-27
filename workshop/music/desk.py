"""The mixing desk: every track gets its place, its tone and its share of the room. python3 desk.py lively|calm mixes what the score saved."""
import json
from band import *
DB = lambda d: 10 ** (d / 20)
PRE, POST = int(8 * SR), int(1 * SR) # what the end of the piece leaves in the air is there when it starts again
def around(x): return np.concatenate([x[-PRE:], x, x[:POST]])
def save(s, name): np.savez('/home/claude/tune/cache/' + name + '.npz', **s.tracks); print(name, 'played:', len(s.log), 'notes'); mix(name)
def desk(tracks, chart, sends, master, name, target):
    """chart: track -> (level in dB, [tone], squeeze or None, share of the room)"""
    L = len(next(iter(tracks.values()))); n = L + PRE + POST; dry = np.zeros((n, 2), np.float32); buses = {k: np.zeros((n, 2), np.float32) for k in sends}; info = {}
    for t, x in tracks.items():
        if t not in chart: print('no channel for', t); continue
        g, tone, sq, send = chart[t]; y = eq(around(x), *tone)
        if sq: y = squeeze(y, *sq)
        y = y * DB(g); dry += y; info[t] = y[PRE:PRE + L]
        for k, a in send.items(): buses[k] += y * a
    out = dry
    for k, f in sends.items(): out = out + f(buses[k])
    out = master(out); cur = lufs(out[PRE:PRE + L]); out = limit(out * DB(target - cur)); y = out[PRE:PRE + L]
    print(f'{name}: {len(y) / SR:.3f} s, {lufs(y):.1f} LUFS, peak {20 * np.log10(np.abs(y).max()):.1f} dB'); tot = lufs(sum(info.values()))
    print('   ' + ', '.join(f'{t} {lufs(x) - tot:.0f}' for t, x in sorted(info.items(), key=lambda v: -lufs(v[1]))))
    a, b = int(.2 * SR), int(.5 * SR); z = out[PRE - a:PRE + L + b]; np.save(f'/home/claude/tune/{name}.npy', z); sf.write(f'/home/claude/tune/{name}.wav', z, SR, subtype='PCM_16'); return y, info
def mix(name): d = np.load('/home/claude/tune/cache/' + name + '.npz'); return {'lively': lively, 'calm': calm}[name]({k: d[k] for k in d.files})
def lively(s):
    ir = room(1.25, 6000, .010, 7)
    chart = {
        'bass': (-0.5, [('hp', 42), ('pk', 110, 2, 1), ('pk', 750, 3, 1.1), ('lp', 5000)], (-24, 3), {'r': .05}),
        'kick': (-3, [('hp', 38), ('pk', 300, -5, 1), ('lp', 4000)], None, {}),
        'congas': (-2.5, [('hp', 95), ('pk', 380, -2, 1), ('hi', 4200, 3)], (-20, 2.4), {'r': .16}),
        'bongos': (-8, [('hp', 180), ('hi', 5000, 2)], None, {'r': .16}),
        'guiro': (-14, [('hp', 500), ('hi', 7000, -2)], None, {'r': .10}),
        'bell': (-13, [('hp', 350), ('pk', 2600, -3, 1.2)], None, {'r': .16}),
        'clave': (-15, [('hp', 600)], None, {'r': .24}),
        'shaker': (-18, [('hp', 1800)], None, {'r': .06}),
        'hat': (-15, [('hp', 2500)], None, {'r': .05}),
        'claps': (-11.5, [('hp', 350), ('pk', 1500, 2, 1)], None, {'r': .26}),
        'timbales': (-7.5, [('hp', 150), ('hi', 4000, 3)], None, {'r': .28}),
        'crash': (-16, [('hp', 500)], None, {'r': .12}),
        'slapv': (-17, [('hp', 400)], None, {'r': .25}),
        'piano': (-6, [('hp', 170), ('pk', 420, -3, .9), ('pk', 2500, 3, .8), ('hi', 6000, 2)], (-22, 2.6), {'r': .12}),
        'vibes': (-6, [('hp', 200), ('hi', 4500, 2)], None, {'r': .24}),
        'marimba': (-6, [('hp', 200)], None, {'r': .2}),
        'flute': (-6, [('hp', 350), ('pk', 900, -1.5, 1), ('hi', 5000, 2.5)], (-24, 2.4), {'r': .26}),
        'trumpets': (-7, [('hp', 220), ('pk', 1200, 1.5, .8), ('hi', 6500, -1)], (-20, 2.6), {'r': .24}),
        'brass': (-7.5, [('hp', 220), ('hi', 6500, -1)], (-20, 2.6), {'r': .26}),
        'bones': (-8, [('hp', 90), ('pk', 350, -1.5, .9)], (-20, 2.4), {'r': .22}),
        'sax': (-6, [('hp', 130), ('pk', 700, -1.5, .9), ('pk', 2400, 2, .9)], (-22, 2.6), {'r': .24}),
        'strings': (-10, [('hp', 250), ('hi', 6000, 1)], None, {'r': .34}),
    }
    return desk(s, chart, {'r': lambda b: wet(eq(b, ('hp', 220)), ir) * 1.15}, lambda x: squeeze(eq(x, ('hp', 32), ('lo', 95, 1.5), ('pk', 330, -1, .8), ('pk', 1050, -2.6, .7), ('hi', 3600, 2.6), ('hi', 9000, 1.5)), -17, 1.8, .02, .2), 'lively', -16)
def calm(s):
    ir = room(2.6, 4200, .022, 11)
    chart = {
        'bass': (3, [('hp', 42), ('pk', 120, 1.5, 1), ('pk', 700, 2, 1), ('lp', 3200)], (-26, 2.4), {'r': .08}),
        'ep': (-4, [('hp', 120), ('pk', 380, -2, .9), ('hi', 5000, 1)], (-26, 2), {'r': .30, 'e': .10}),
        'lead': (-3.5, [('hp', 220), ('hi', 6000, 0)], None, {'r': .42, 'e': .34}),
        'glock': (-9, [('hp', 500), ('hi', 9000, -4)], None, {'r': .5, 'e': .3}),
        'pad': (-4.5, [('hp', 170), ('pk', 500, -1.5, .8), ('lp', 5200)], None, {'r': .5}),
        'flute': (-6, [('hp', 300), ('hi', 6000, -1)], None, {'r': .48, 'e': .12}),
        'harp': (-11.5, [('hp', 150), ('hi', 6000, 1)], None, {'r': .46}),
        'marimba': (-6, [('hp', 150)], None, {'r': .4}),
        'shaker': (-18, [('hp', 2200), ('hi', 9000, -3)], None, {'r': .16}),
        'stick': (-15, [('hp', 500), ('lp', 6000)], None, {'r': .4}),
        'congas': (-7, [('hp', 90), ('hi', 4000, -2)], None, {'r': .3}),
        'tree': (-24, [('hp', 1500)], None, {'r': .5}),
    }
    return desk(s, chart, {'r': lambda b: wet(eq(b, ('hp', 200)), ir) * 1.3, 'e': lambda b: echo(b, 1.5, 1, BEAT_, .32, 2800)}, lambda x: squeeze(eq(x, ('hp', 34), ('lo', 170, 2.2), ('pk', 1050, -3.2, .75), ('hi', 8000, -1)), -20, 1.5, .03, .3), 'calm', -20)
BEAT_ = .45
if __name__ == '__main__':
    import sys
    for n in sys.argv[1:]: mix(n)

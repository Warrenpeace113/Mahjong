"""The menu music: one tune of 40 bars, played twice. 'lively' is for the title screen and the main menu, 'calm' for the
screens behind it. Both have the same chords, bars and tempo, so the game can glide from one to the other at any moment."""
from band import *
BEAT, BARS = .45, 40
def ch(s): # 'F6:F2 C3|F4 A4 C5' -> bass and fifth, inner two, top
    n, r = s.split(':'); b, u = r.split('|'); return (n, *[[midi(x) for x in v.split()] for v in (b, u)])
A = [ch(s) for s in ('F6:F2 C3|F4 A4 C5', 'F#o:F#2 C3|F#4 A4 C5', 'Gm7:G2 D3|G4 Bb4 D5', 'G#o:G#2 D3|G#4 B4 D5', 'Am7:A2 E3|A4 C5 E5', 'Ab7:Ab2 Eb3|Gb4 C5 Eb5', 'Gm7:G2 D3|F4 Bb4 D5', 'C9:C2 G2|E4 Bb4 D5')]
A2 = A[:6] + [ch('Gm7C9:G2 C3|F4 Bb4 D5'), ch('F6:F2 C3|F4 A4 C5')]
B = [ch(s) for s in ('BbM7:Bb1 F2|F4 A4 D5', 'Bbm6:Bb1 F2|F4 G4 Db5', 'Am7:A2 E3|E4 G4 C5', 'D7b9:D2 A2|Eb4 F#4 C5', 'G9:G2 D3|F4 A4 B4', 'Db7:Db2 Ab2|F4 B4 Db5', 'Gm9:G2 D3|F4 A4 Bb4', 'C7+:C2 G#2|E4 Bb4 C5')]
C = [ch(s) for s in ('F6:F2 C3|F4 A4 C5', 'F#o:F#2 C3|F#4 A4 C5', 'Gm7:G2 D3|G4 Bb4 D5', 'C9:C2 G2|E4 Bb4 D5', 'F6:F2 C3|F4 A4 C5', 'D7b9:D2 A2|F#4 A4 Eb5', 'Gm7C7:G2 C3|F4 Bb4 D5', 'F6:F2 C3|F4 A4 C5')]
CH = A + A2 + B + A2 + C; assert len(CH) == BARS
def mel(*bars): return [[tuple([float(a), midi(b), float(c)]) for a, b, c in (x.split(':') for x in s.split())] for s in bars]
MA = mel('.5:C5:.5 1:D5:.5 1.5:F5:1.4 3:D5:.45 3.5:C5:.4', '.5:C5:.5 1:Eb5:.5 1.5:F#5:1.4 3:Eb5:.45 3.5:C5:.4', '.5:D5:.5 1:F5:.5 1.5:G5:1.4 3:F5:.45 3.5:D5:.4', '.5:D5:.5 1:F5:.5 1.5:G#5:1.4 3:F5:.45 3.5:D5:.4',
         '0:A5:1.4 1.5:E5:.5 2:C5:.9 3:D5:.5 3.5:E5:.45', '0:Gb5:1.4 1.5:Eb5:.5 2:C5:.9 3:Db5:.5 3.5:Eb5:.45', '0:F5:1.4 1.5:D5:.5 2:Bb4:.9 3:C5:.5 3.5:D5:.45', '0:E5:.5 .5:D5:.5 1:C5:.7')
MA2 = MA[:6] + mel('0:F5:1.4 1.5:D5:.5 2:E5:.9 3:G5:.5 3.5:E5:.45', '0:F5:.8')
MB = mel('0:F5:1.45 1.5:D5:.5 2:A5:1.9', '0:F5:1.45 1.5:Db5:.5 2:G5:1.9', '0:E5:1.45 1.5:C5:.5 2:G5:1.9', '0:Eb5:1.45 1.5:C5:.5 2:F#5:1.9', '0:D5:1.45 1.5:B4:.5 2:F5:1.9', '0:Db5:1.45 1.5:B4:.5 2:F5:1.9', '0:D5:.5 .5:F5:.5 1:A5:.5 1.5:C6:1.4 3:Bb5:.5 3.5:A5:.45', '0:G#5:1.45 1.5:E5:.5 2:C5:1.6')
LICK = mel('', '0:C5:.5 .5:Eb5:.5 1:F#5:.5 1.5:A5:.5 2:C6:.5 2.5:A5:.5 3:F#5:.5 3.5:Eb5:.4', '', '0:D6:.5 .5:C6:.5 1:Bb5:.5 1.5:G5:.5 2:E5:.5 2.5:G5:.5 3:Bb5:.5 3.5:D6:.4', '', '0:F#5:.5 .5:A5:.5 1:C6:.5 1.5:Eb6:.5 2:D6:.5 2.5:C6:.5 3:A5:.5 3.5:F#5:.4', '0:G5:.5 .5:Bb5:.5 1:A5:.5 1.5:G5:.5 2:F5:.5 2.5:E5:.5 3:G5:.5 3.5:Bb5:.4', '0:A5:.5')
TUNE = MA + MA2 + MB + MA2 + LICK
def tones(name): # what fits the chord, as pitch classes
    return {'F6': 'F A C D G', 'F#o': 'F# A C Eb', 'Gm7': 'G Bb D F A C', 'G#o': 'G# B D F', 'Am7': 'A C E G D', 'Ab7': 'Ab C Eb Gb Db', 'C9': 'C E G Bb D A', 'Gm7C9': 'G Bb D F A C E', 'Gm7C7': 'G Bb D F A C E', 'BbM7': 'Bb D F A C', 'Bbm6': 'Bb Db F G C', 'D7b9': 'D F# A C Eb', 'G9': 'G B D F A E', 'Db7': 'Db F Ab B G Eb', 'Gm9': 'G Bb D F A C', 'C7+': 'C E G# Bb'}[name].split()
if __name__ == '__main__':
    for b, (c, bar) in enumerate(zip(CH, TUNE)):
        ok = {midi(t + '4') % 12 for t in tones(c[0])}; bad = [(a, m, d) for a, m, d in bar if m % 12 not in ok]
        if bad: print(b, c[0], bad)
    print('checked', sum(map(len, TUNE)), 'notes over', len(CH), 'bars')

from band import *
def files(root, pat, note, layer=None):
    """pat: glob under root; note: regex with the note's name in group 1; layer: regex -> number, or a dict of words"""
    out = []
    for p in sorted(glob.glob(glob.escape(root) + '/' + pat)):
        b = os.path.basename(p); m = re.search(note, b)
        if not m: continue
        l = 0
        if layer: k = re.search(layer[0], b); l = (layer[1][k[1]] if len(layer) > 1 else int(k[1])) if k else 0
        out.append((p, m[1], l))
    assert out, (root, pat); return out
SI = V + 'Idiophones/Struck Idiophones/'; SM = V + 'Membranophones/Struck Membranophones/'
N = r'_([A-G]#?-?\d)_'
def hits(root, names): # drums: a word for each sound, several recordings of it, soft to loud
    d = {}
    for word, pats in names.items():
        fs = [(p, 0, i) for i, l in enumerate(pats) for p in sorted(q for x in l.split('|') for q in glob.glob(glob.escape(root) + '/' + x))]; assert fs and len({f[2] for f in fs}) == len(pats), (root, word); d[word] = fs
    return d
def make():
    I = {}
    I['vibes'] = Inst('vibes', files(SI + 'Vibraphone/Hard Mallets', '*.wav', N, (r'_v(\d)_',)), rel=.9, cut=6)
    I['vibsoft'] = Inst('vibsoft', files(SI + 'Vibraphone/Soft Mallets', '*.wav', N, (r'_v(\d)_',)), rel=1.6, cut=8)
    I['marimba'] = Inst('marimba', files(SI + 'Marimba', '*.wav', N, (r'_(soft|med|loud)_', {'soft': 0, 'med': 1, 'loud': 2})), ring=True, cut=3)
    I['glock'] = Inst('glock', files(SI + 'Glockenspiel', '*.wav', N, (r'_(soft|medium|loud)_', {'soft': 0, 'medium': 1, 'loud': 2})), ring=True, cut=4)
    I['chimes'] = Inst('chimes', files(SI + 'Hand Chimes', '*.wav', N), rel=1.2, cut=7)
    I['ep'] = Inst('ep', files(V + 'Electrophones/TX81Z/FM Piano', '*.wav', N, (r'_vl(\d)',)), rel=.35, cut=8)
    I['piano'] = Inst('piano', [(p, n, l) for p, n, l in files(V + 'Chordophones/Zithers/Upright Piano, Yamaha/Sustains', '*.wav', r'[_ -]?([A-G]#?\d)[_ .-]')], rel=.14, cut=5)
    I['bass'] = Inst('bass', files(O + 'Strings/Solo Contrabass/Pizz', '*.wav', N, (r'_v(\d)_',)), rel=.10, cut=3)
    I['tpt'] = Inst('tpt', files(O + 'Brass/Trumpet/sus', '*.wav', N, (r'_v(\d)_',)), rel=.07, cut=5)
    I['tptv'] = Inst('tptv', files(O + 'Brass/Trumpet/susvib', '*.wav', N, (r'_v(\d)_',)), rel=.09, cut=5)
    I['tpts'] = Inst('tpts', files(O + 'Brass/Trumpet/stac', '*.wav', N, (r'_v(\d)_',)), rel=.06, cut=1.2)
    I['tbn'] = Inst('tbn', files(O + 'Brass/Tenor Trombone/sus', '*.wav', N, (r'_v(\d)_',)), rel=.08, cut=5)
    I['tbns'] = Inst('tbns', files(O + 'Brass/Tenor Trombone/stac', '*.wav', N, (r'_v(\d)_',)), rel=.07, cut=1.2)
    I['fall'] = Inst('fall', files(O + 'Brass/OldTrombone/Fall', '*.wav', N), ring=True, cut=2.5)
    I['sax'] = Inst('sax', files(V + 'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato', '*.wav', N, (r'_vl(\d)_',)), rel=.08, cut=6)
    I['saxn'] = Inst('saxn', files(V + 'Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato', '*.wav', N, (r'_vl(\d)_',)), rel=.07, cut=5)
    I['flute'] = Inst('flute', files(O + 'Woodwinds/Flute/susvib', '*.wav', N, (r'_v(\d)_',)), rel=.08, cut=5)
    I['flutes'] = Inst('flutes', files(O + 'Woodwinds/Flute/stac', '*.wav', N, (r'_v(\d)_',)), rel=.08, cut=1.5)
    I['vln'] = Inst('vln', files(O + 'Strings/Violin Section/susVib', '*.wav', N, (r'_v(\d)_',)), rel=.25, cut=7, att=.05)
    I['vlnp'] = Inst('vlnp', files(O + 'Strings/Violin Section/Pizz', '*.wav', N, (r'_v(\d)_',)), ring=True, cut=2)
    I['vla'] = Inst('vla', files(O + 'Strings/Viola Section/susvib', '*.wav', N, (r'_v(\d)_',)), rel=.3, cut=7, att=.06)
    I['vlc'] = Inst('vlc', files(O + 'Strings/Cello Section/susvib', '*.wav', r'susvib_([A-G]#?\d)_', (r'_v(\d)_',)), rel=.3, cut=7, att=.06)
    I['harp'] = Inst('harp', files(O + 'Strings/Harp', '*.wav', N), rel=2.2, cut=6)
    D = {}
    D.update(hits(SM + 'Conga', {'conga': ['Conga_HitN_v1*', 'Conga_HitN_v2*', 'Conga_HitN_v3*'], 'heel': ['Conga_HitFM_v1*', 'Conga_HitFM_v2*'], 'quinto': ['Quinto_HitN_v1*', 'Quinto_HitN_v2*', 'Quinto_HitN_v3*'], 'slap': ['Quinto_HitFM1_v1*', 'Quinto_HitFM1_v2*'], 'tumba': ['Tumba_HitN_v1*', 'Tumba_HitN_v2*', 'Tumba_HitN_v3*', 'Tumba_HitN_v4*'], 'tumbam': ['Tumba_HitFM_v2*', 'Tumba_HitFM_v3*', 'Tumba_HitFM_v4*']}))
    D.update(hits(SM + 'Bongos', {'bongo': ['BongoH_Hit1_v1*', 'BongoH_Hit1_v2*', 'BongoH_Hit1_v3*'], 'bongom': ['BongoH_HitMuted1_v1*', 'BongoH_HitMuted1_v2*', 'BongoH_HitMuted1_v3*'], 'bongol': ['BongoL_Hit1_v1*', 'BongoL_Hit1_v2*', 'BongoL_Hit1_v3*']}))
    D.update(hits(SM + 'Bass Drum 1', {'kick': ['*_v2_*', '*_v3_*', '*_v5_*']})); D.update(hits(SM + 'Legacy Toms', {'timh': ['tenor_higher/tenorH_mp*', 'tenor_higher/tenorH_mf*', 'tenor_higher/tenorH_f_*', 'tenor_higher/tenorH_ff_*'], 'timl': ['tenor_lower/tenor_mp*', 'tenor_lower/tenor_mf*', 'tenor_lower/tenor_f_*', 'tenor_lower/tenor_ff_*']}))
    D.update(hits(SI + 'Claves', {'clave': ['Claves1_Hit_v1*', 'Claves1_Hit_v2*', 'Claves1_Hit_v3*']})); D.update(hits(SI + 'Cowbells', {'bell': ['Cowbell1_Normal_v2*', 'Cowbell1_Normal_v3*'], 'bellm': ['Cowbell1_Muted_v2*', 'Cowbell1_Muted_v3*'], 'bell2': ['Cowbell2_Normal_v2*', 'Cowbell2_Normal_v3*'], 'bell2m': ['Cowbell2_Muted_v2*', 'Cowbell2_Muted_v3*']}))
    D.update(hits(SI + 'Guiro', {'glong': ['Legacy/guiro_long*.wav'], 'gshort': ['Legacy/guiro_short*.wav'], 'gmed': ['Guiro_Med*'], 'gfast': ['Guiro_Fast*']})); D.update(hits(SI + 'Cabasa', {'cab': ['Cabasa1_Rub_v1*', 'Cabasa1_Rub_v2*'], 'cabhit': ['Cabasa1_Hit*']}))
    D.update(hits(SI + 'Shaker, Small', {'shd': ['Mid_ShakerHighFaster_Down*'], 'shu': ['Mid_ShakerHighFaster_Up*'], 'shld': ['Mid_ShakerLowFaster_Down*'], 'shlu': ['Mid_ShakerLowFaster_Up*'], 'shroll': ['Mid_Shaker_Roll*']})); D.update(hits(SI + 'Hi-Hat Cymbal', {'hat': ['HiHat_HitC_v1*', 'HiHat_HitC_v2*', 'HiHat_HitC_v3*', 'HiHat_HitC_v4*'], 'hato': ['HiHat_HitO_*|HiHat_HitOC*']}))
    D.update(hits(SI + 'Claps', {'clap': ['Clap_rr*'], 'clap1': ['SoloClap_vl1*', 'SoloClap_vl2*', 'SoloClap_vl3*', 'SoloClap_vl4*']})); D.update(hits(SI + 'Suspended Cymbal 1', {'crash': ['*hit_stick_mp1*', '*hit_stick_f1*'], 'crash2': ['*hit_f1*'], 'swell': ['*cresc_1.5s*'], 'swell2': ['*cresc_2s*'], 'ride': ['*bell_pp1*', '*bell_mf1*']}))
    D.update(hits(SI + 'Vibraslap', {'slapv': ['Legacy/*.wav']})); D.update(hits(SI + 'Woodblock', {'wood': ['wood_click_pp*', 'wood_click_mp*', 'wood_click_f_*']})); D.update(hits(SI + 'Tambourine 1', {'tamb': ['*.wav']})); D.update(hits(SI + 'Bell Tree', {'tree': ['Stroke/*.wav']}))
    for k, f in D.items(): I[k] = Inst('d-' + k, f, ring=True, tuned=False, cut={'kick': .5, 'crash': 4, 'crash2': 4, 'swell': 5, 'swell2': 5, 'tree': 5}.get(k, 2))
    return I
if __name__ == '__main__':
    I = make()
    for k, i in I.items(): print(f'{k:8s} {len(i.z):3d} recordings, layers {sorted({a for _, a, _ in i.z})}, {min(m for m, _, _ in i.z):.2f} to {max(m for m, _, _ in i.z):.2f}, {np.median([len(x) for _, _, x in i.z]) / SR:.2f} s')

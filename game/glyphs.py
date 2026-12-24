# Outlines of the 16 Chinese characters on the tiles, from Noto Serif CJK Bold (SIL Open Font License)
from fontTools.ttLib import TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import json
col = TTCollection('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc')
font = next(f for f in col.fonts if 'TC' in f['name'].getDebugName(1))
cmap, gs = font.getBestCmap(), font.getGlyphSet()
out = {}
for ch in '一二三四五六七八九萬東南西北中發':
    g = gs[cmap[ord(ch)]]
    b = BoundsPen(gs); g.draw(b); x0, y0, x1, y1 = b.bounds
    # centre each glyph on 0,0 in a box 100 units wide (em = 100)
    k = .1; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    pen = SVGPathPen(gs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.') or '0')
    g.draw(TransformPen(pen, (k, 0, 0, -k, -cx * k, cy * k)))
    out[ch] = pen.getCommands()
    print(ch, len(out[ch]), round((x1-x0)*k), round((y1-y0)*k))
json.dump(out, open('glyphs.json', 'w'), ensure_ascii=False)

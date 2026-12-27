# Outlines of the letters and numbers on the tiles, for the falling tiles behind the menus: a picture made from SVG can't use
# the page's fonts. Capra for the big ones, Jost Bold for the small names (see fonts/, both SIL Open Font License)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import json
out = {}
for name, chars in (('capra', '123456789ADEFJKNORSTW'), ('jost', 'GRSadenopr')):
    font = TTFont('fonts/%s.woff2' % name)
    if 'fvar' in font: font = instantiateVariableFont(font, {'wght': 700})
    k, cmap, gs = 1000 / font['head'].unitsPerEm, font.getBestCmap(), font.getGlyphSet(); out[name] = {}
    for ch in chars: # how wide it is, and its outline, in a font of size 1000 with its baseline at 0
        pen = SVGPathPen(gs, ntos=lambda v: str(round(v))); g = gs[cmap[ord(ch)]]
        g.draw(TransformPen(pen, (k, 0, 0, -k, 0, 0))); out[name][ch] = [round(g.width * k), pen.getCommands()]
json.dump(out, open('letters.json', 'w'), separators=(',', ':')); print(sum(len(v[1]) for f in out.values() for v in f.values()), 'characters of outline')

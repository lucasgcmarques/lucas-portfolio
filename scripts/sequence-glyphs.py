"""
Gera src/components/sequence-glyphs.ts: as letras das palavras que se
alternam na home (VJ, CREATIVE CODING...), em curvas, a partir da Roboto Flex
(a fonte do site, licença OFL), numa instância que imita a logo: condensada,
pesada e inclinada.

Uso (precisa de fonttools):
  python scripts/sequence-glyphs.py caminho/RobotoFlex[...].ttf "VJCREATIVODNGSULM;-)"
"""
import json
import math
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

AXES = {"wght": 760, "wdth": 25, "slnt": -10, "opsz": 144, "GRAD": 0}
SKEW = 4  # graus a mais de inclinação, para chegar ao ângulo da logo

font_path, chars = sys.argv[1], sys.argv[2]
font = instantiateVariableFont(TTFont(font_path), AXES)
glyph_set = font.getGlyphSet()
cmap = font.getBestCmap()
k = math.tan(math.radians(SKEW))
# y para baixo (como no SVG) e a inclinação extra já aplicada.
matrix = (1, 0, -k, -1, 0, 0)

glyphs = {}
for ch in sorted(set(chars)):
    name = cmap[ord(ch)]
    pen = SVGPathPen(glyph_set, ntos=lambda v: str(round(v)))
    glyph_set[name].draw(TransformPen(pen, matrix))
    bounds = BoundsPen(glyph_set)
    glyph_set[name].draw(TransformPen(bounds, matrix))
    x0, y0, x1, y1 = bounds.bounds
    glyphs[ch] = {
        "adv": font["hmtx"][name][0],
        "x": round(x0), "y": round(y0), "w": round(x1 - x0), "h": round(y1 - y0),
        "d": pen.getCommands(),
    }

space = font["hmtx"][cmap[ord(" ")]][0]
cap = font["OS/2"].sCapHeight
out = f"""/**
 * Letras das palavras que se alternam na home, em curvas (y para baixo,
 * linha de base em 0). Roboto Flex {AXES}, mais {SKEW}° de inclinação.
 * Gerado por scripts/sequence-glyphs.py; não edite à mão.
 */

export type SequenceGlyph = {{ adv: number; x: number; y: number; w: number; h: number; d: string }};

export const GLYPH_CAP = {cap};
export const GLYPH_SPACE = {space};

export const sequenceGlyphs: Record<string, SequenceGlyph> = {json.dumps(glyphs, indent=2, ensure_ascii=False)};
"""
open("src/components/sequence-glyphs.ts", "w").write(out)
print(len(glyphs), "letras;", len(out), "bytes")

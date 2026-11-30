r"""
Gera src/components/sequence-glyphs.ts: as letras das palavras que se
alternam na home (VJ, CREATIVE CODING...), em curvas, a partir da Roboto Flex
(a fonte do site, licença OFL), numa instância que imita a logo: condensada,
pesada e inclinada.

Uso (precisa de fonttools):
  python scripts/sequence-glyphs.py caminho/RobotoFlex[...].ttf 'VJCREATIVODNGSULMWKH’;-)¯\_(ツ)/'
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
for ch in sorted(set(chars) - {"ツ"}):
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



def stroke(points, width):
    """Contorno de um traço grosso por uma linha de pontos (pontas retas)."""
    left, right = [], []
    for i, (x, y) in enumerate(points):
        ax, ay = points[max(i - 1, 0)]
        bx, by = points[min(i + 1, len(points) - 1)]
        dx, dy = bx - ax, by - ay
        n = math.hypot(dx, dy) or 1
        nx, ny = -dy / n * width / 2, dx / n * width / 2
        left.append((x + nx, y + ny))
        right.append((x - nx, y - ny))
    return left + right[::-1]


def curve(a, c, b, steps=20):
    return [
        ((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
         (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1])
        for t in (i / steps for i in range(steps + 1))
    ]


def drawn(shapes, adv):
    """Letra desenhada à mão (para o que a Roboto Flex não tem), com a mesma
    inclinação das outras (a do I da instância: 155 unidades em 1456)."""
    lean = 0.106
    polys = [[(x - lean * y, y) for x, y in poly] for poly in shapes]
    xs = [x for poly in polys for x, _ in poly]
    ys = [y for poly in polys for _, y in poly]
    d = "".join("M" + "L".join(f"{round(x)} {round(y)}" for x, y in poly) + "Z" for poly in polys)
    return {"adv": adv, "x": round(min(xs)), "y": round(min(ys)),
            "w": round(max(xs) - min(xs)), "h": round(max(ys) - min(ys)), "d": d}


# ツ: dois tiques e o traço grande que desce da direita para a esquerda.
if "ツ" in chars:
    glyphs["ツ"] = drawn([
        stroke([(140, -1240), (300, -830)], 270),
        stroke([(520, -1310), (660, -900)], 270),
        stroke(curve((1130, -1290), (1030, -260), (110, 30)), 300),
    ], 1250)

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

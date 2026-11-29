"use client";

import { useRef } from "react";
import { useElastic, type ElasticBox } from "./elastic";
import { horizontal, wordmarkLetters } from "./logo-paths";

/**
 * Logo horizontal: o olho + OLHO NEGRO (ExtraCondensed UltraBlack Italic da
 * marca), montada a partir dos desenhos originais com um pouco mais de
 * espaço entre o olho e o texto. Com o mouse em cima, as letras reagem como
 * na home, só que mais de leve, e o olho cresce com o mesmo balanço.
 */

// No desenho original o texto começa 153,7 unidades depois do wordmark solto.
const TEXT_X = 153.7;
// Espaço a mais entre o olho e o texto (o original tem ~11,6).
const EXTRA_GAP = 12;
const DX = TEXT_X + EXTRA_GAP;

const EYE = horizontal.paths[0];
const EYE_BOX: ElasticBox = { x: 0, y: 9.1, w: 142.5, h: 81.9, icon: true };

const BOXES: ElasticBox[] = [EYE_BOX, ...wordmarkLetters];
const OFFSETS = [{ ox: 0, oy: 0 }, ...wordmarkLetters.map(() => ({ ox: DX, oy: 0 }))];

export const BRAND_LOGO_WIDTH = 499.1 + EXTRA_GAP;
export const BRAND_LOGO_HEIGHT = horizontal.height;

export function BrandLogo({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useElastic(
    () =>
      ref.current
        ? {
            svg: ref.current,
            groups: Array.from(ref.current.querySelectorAll<SVGGElement>("g[data-i]")),
            boxes: BOXES,
            offsets: OFFSETS,
          }
        : null,
    { reach: 32, pull: [0.1, 0.18], stretch: 0.18, squeeze: 0.06, impulse: 0.02, iconGrow: 0.14, scope: "self" },
  );

  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${BRAND_LOGO_WIDTH} ${BRAND_LOGO_HEIGHT}`}
      fill="currentColor"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <g data-i={0}>
        <path d={EYE} />
      </g>
      {wordmarkLetters.map((letter, i) => (
        <g key={i} data-i={i + 1} transform={`translate(${DX} 0)`}>
          <path d={letter.d} />
        </g>
      ))}
    </svg>
  );
}

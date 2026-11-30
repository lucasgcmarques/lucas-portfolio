"use client";

import { useRef } from "react";
import { useElastic } from "./elastic";
import { wordmarkLetters as LETTERS } from "./logo-paths";
import styles from "./ElasticWordmark.module.css";

/**
 * OLHONEGRO com letras elásticas: cada letra é uma mola. Quando o mouse (ou o
 * dedo) passa perto, ela é puxada e esticada na direção dele; quando ele sai,
 * volta balançando até parar.
 *
 * Duas montagens do mesmo desenho: numa linha (telas largas) e em duas linhas,
 * OLHO / NEGRO (celular). O CSS mostra uma só; a física anima a visível.
 */

type Layout = { viewBox: string; offsets: { ox: number; oy: number }[] };

const GAP = 9; // espaço entre OLHO e NEGRO na versão em duas linhas
const SPLIT = 4; // OLHO = 4 primeiras letras

function bounds(from: number, to: number) {
  const part = LETTERS.slice(from, to);
  const x0 = Math.min(...part.map((l) => l.x));
  const x1 = Math.max(...part.map((l) => l.x + l.w));
  const y0 = Math.min(...part.map((l) => l.y));
  const y1 = Math.max(...part.map((l) => l.y + l.h));
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

const all = bounds(0, LETTERS.length);
const top = bounds(0, SPLIT);
const bottom = bounds(SPLIT, LETTERS.length);
const stackW = Math.max(top.w, bottom.w);

const WIDE: Layout = {
  viewBox: `${all.x0} ${all.y0} ${all.w} ${all.h}`,
  offsets: LETTERS.map(() => ({ ox: 0, oy: 0 })),
};

const STACKED: Layout = {
  viewBox: `0 0 ${stackW} ${top.h + GAP + bottom.h}`,
  offsets: LETTERS.map((_, i) =>
    i < SPLIT
      ? { ox: (stackW - top.w) / 2 - top.x0, oy: -top.y0 }
      : { ox: (stackW - bottom.w) / 2 - bottom.x0, oy: top.h + GAP - bottom.y0 },
  ),
};

/** Proporção da versão em duas linhas (largura / altura). */
export const STACKED_RATIO = stackW / (top.h + GAP + bottom.h);

export function ElasticWordmark({ label, stacked: alwaysStacked = false }: { label: string; stacked?: boolean }) {
  const wideRef = useRef<SVGSVGElement>(null);
  const stackedRef = useRef<SVGSVGElement>(null);

  // A física anima a montagem visível: uma linha, ou duas no celular.
  useElastic(
    () => {
      const stacked = alwaysStacked || window.matchMedia("(max-width: 600px)").matches;
      const svg = stacked ? stackedRef.current : wideRef.current;
      if (!svg) return null;
      return {
        svg,
        groups: Array.from(svg.querySelectorAll<SVGGElement>("g[data-i]")),
        boxes: LETTERS,
        offsets: (stacked ? STACKED : WIDE).offsets,
      };
    },
    { reach: 42, pull: [0.2, 0.32], stretch: 0.3, squeeze: 0.1, impulse: 0.04, scope: "window", intro: true },
  );

  // A versão em duas linhas ganha ids: as formas da home usam as letras
  // (com a deformação ao vivo) para passar por trás de algumas delas.
  const draw = (layout: Layout, ids = false) =>
    LETTERS.map((l, i) => {
      const { ox, oy } = layout.offsets[i];
      return (
        <g key={i} id={ids ? `wm-letter-${i}` : undefined} data-i={i} transform={ox || oy ? `translate(${ox} ${oy})` : undefined}>
          <path d={l.d} />
        </g>
      );
    });

  return (
    <h1
      className={`${styles.title} ${alwaysStacked ? styles.alwaysStacked : ""}`}
      style={alwaysStacked ? ({ "--ratio": STACKED_RATIO } as React.CSSProperties) : undefined}
    >
      <span className="visually-hidden">{label}</span>
      <svg
        ref={wideRef}
        className={styles.wide}
        viewBox={WIDE.viewBox}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {draw(WIDE)}
      </svg>
      <svg
        ref={stackedRef}
        className={styles.stacked}
        data-wordmark="stacked"
        viewBox={STACKED.viewBox}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {draw(STACKED, true)}
      </svg>
    </h1>
  );
}

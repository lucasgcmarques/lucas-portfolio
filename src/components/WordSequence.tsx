"use client";

import { useEffect, useRef } from "react";
import { wordmarkLetters as LOGO } from "./logo-paths";
import { GLYPH_CAP, GLYPH_SPACE, sequenceGlyphs } from "./sequence-glyphs";
import styles from "./WordSequence.module.css";

/**
 * O título da home troca de palavra com o tempo: VJ, CREATIVE CODING, VISUAL
 * ARTIST, ;-), OLHO NEGRO, LET’S WORK TOGETHER, ¯\_(ツ)_/¯, e volta ao começo. A troca é letra por letra,
 * da esquerda para a direita: cada letra fecha devagar como uma aba, some, e
 * abre já como a letra nova, com um balanço leve. Clicar na tela pula para a próxima palavra.
 *
 * Todas as letras continuam elásticas (o ponteiro puxa e estica). O OLHO NEGRO
 * usa os desenhos da logo; as outras palavras, a Roboto Flex numa instância
 * parecida com ela (sequence-glyphs.ts).
 *
 * O palco é sempre a caixa do OLHO / NEGRO em duas linhas: o SVG não muda de
 * tamanho, então as formas da arte (ArtShapes) continuam no lugar. Cada casa
 * de letra tem um id fixo (wm-letter-i), que as formas usam para passar por
 * trás de algumas letras.
 */

/** Uma letra pronta para desenhar: o path, a caixa dele e onde fica no palco. */
type Letter = {
  d: string;
  /** Centro da caixa do desenho, nas unidades do path. */
  bx: number;
  by: number;
  /** Escala do path para o palco. */
  k: number;
  /** Centro da letra no palco. */
  cx: number;
  cy: number;
  /** Altura da letra no palco (o alcance do ponteiro acompanha). */
  size: number;
};

type Phrase = { label: string; letters: Letter[]; hold: number };

// --- Palco: OLHO / NEGRO em duas linhas ------------------------------------

const GAP = 9; // espaço entre as linhas do OLHO / NEGRO
const SPLIT = 4; // OLHO = 4 primeiras letras

function logoBounds(from: number, to: number) {
  const part = LOGO.slice(from, to);
  const x0 = Math.min(...part.map((l) => l.x));
  const x1 = Math.max(...part.map((l) => l.x + l.w));
  const y0 = Math.min(...part.map((l) => l.y));
  const y1 = Math.max(...part.map((l) => l.y + l.h));
  return { x0, y0, w: x1 - x0, h: y1 - y0 };
}

const top = logoBounds(0, SPLIT);
const bottom = logoBounds(SPLIT, LOGO.length);
const STAGE_W = Math.max(top.w, bottom.w);
const STAGE_H = top.h + GAP + bottom.h;
/** Altura de uma letra reta da logo (o L, o H): a medida das outras palavras. */
const LOGO_CAP = LOGO[1].h;

/** Proporção do palco (largura / altura). */
export const STAGE_RATIO = STAGE_W / STAGE_H;

const logoPhrase = (): Letter[] =>
  LOGO.map((l, i) => {
    const line = i < SPLIT ? top : bottom;
    const ox = (STAGE_W - line.w) / 2 - line.x0;
    const oy = i < SPLIT ? -top.y0 : top.h + GAP - bottom.y0;
    return {
      d: l.d,
      bx: l.x + l.w / 2,
      by: l.y + l.h / 2,
      k: 1,
      cx: ox + l.x + l.w / 2,
      cy: oy + l.y + l.h / 2,
      size: l.h,
    };
  });

/**
 * Monta uma palavra em uma ou mais linhas, centrada no palco, do maior tamanho
 * que cabe na largura. `size` limita a altura das letras (1 = o palco todo;
 * sem ele, a altura das letras da logo).
 */
function textPhrase(lines: string[], size?: number): Letter[] {
  const TRACK = 40; // espaço extra entre letras, em unidades da fonte
  const laid = lines.map((line) => {
    let pen = 0;
    const glyphs: { ch: string; x: number }[] = [];
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const ch of line) {
      if (ch === " ") {
        pen += GLYPH_SPACE;
        continue;
      }
      const g = sequenceGlyphs[ch];
      glyphs.push({ ch, x: pen });
      x0 = Math.min(x0, pen + g.x);
      x1 = Math.max(x1, pen + g.x + g.w);
      pen += g.adv + TRACK;
    }
    return { glyphs, x0, w: x1 - x0 };
  });

  const n = lines.length;
  const gapRatio = GAP / LOGO_CAP;
  const widest = Math.max(...laid.map((l) => l.w));
  const capMax = size ? (STAGE_H / (n + (n - 1) * gapRatio)) * size : LOGO_CAP;
  const k = Math.min(STAGE_W / widest, capMax / GLYPH_CAP);
  const cap = GLYPH_CAP * k;
  const gap = cap * gapRatio;
  const blockTop = (STAGE_H - (n * cap + (n - 1) * gap)) / 2;

  return laid.flatMap((line, j) => {
    const baseline = blockTop + cap + j * (cap + gap);
    const left = (STAGE_W - line.w * k) / 2 - line.x0 * k;
    return line.glyphs.map(({ ch, x }) => {
      const g = sequenceGlyphs[ch];
      const bx = g.x + g.w / 2;
      const by = g.y + g.h / 2;
      return { d: g.d, bx, by, k, cx: left + (x + bx) * k, cy: baseline + by * k, size: cap };
    });
  });
}

/** A sequência. `hold` é quanto tempo cada palavra fica parada (ms). */
const PHRASES: Phrase[] = [
  { label: "VJ", letters: textPhrase(["VJ"], 1), hold: 2400 },
  { label: "Creative Coding", letters: textPhrase(["CREATIVE", "CODING"]), hold: 2400 },
  { label: "Visual Artist", letters: textPhrase(["VISUAL", "ARTIST"]), hold: 2400 },
  { label: ";-)", letters: textPhrase([";-)"], 0.8), hold: 1600 },
  { label: "Olho Negro", letters: logoPhrase(), hold: 4200 },
  { label: "Let’s work together", letters: textPhrase(["LET’S WORK", "TOGETHER"]), hold: 2800 },
  { label: "¯\\_(ツ)_/¯", letters: textPhrase(["¯\\_(ツ)_/¯"]), hold: 2600 },
];

/** Casas de letra: tantas quanto a palavra mais longa. */
const SLOTS = Math.max(...PHRASES.map((p) => p.letters.length));
/** A palavra que aparece quando o movimento está reduzido. */
const STILL = PHRASES.findIndex((p) => p.label === "Olho Negro");

// --- Física ----------------------------------------------------------------

/** Mola das letras (a mesma do elastic.ts): puxão, estica e balanço. */
const STIFFNESS = 240;
const DAMPING = 13;
/** Aba fechando: sem balanço; abrindo: com um balanço leve (~8%). */
const CLOSE = { stiffness: 140, damping: 24 };
const OPEN = { stiffness: 120, damping: 15 };
/** Abaixo desta abertura a letra troca (já quase invisível). */
const SWAP = 0.12;
/** Atraso entre uma letra e a seguinte na troca (ms). */
const STAGGER = 70;
/** O ponteiro: alcance (para uma letra do tamanho das da logo), puxão etc. */
const REACH = 42;
const PULL: [number, number] = [0.2, 0.32];
const STRETCH = 0.3;
const SQUEEZE = 0.1;
const IMPULSE = 0.04;

type Spring = { x: number; v: number };
type Slot = {
  letter: Letter | null;
  /** A letra que entra na próxima troca (undefined: nenhuma troca pendente). */
  next?: Letter | null;
  /** Quando a troca desta casa começa. */
  at: number;
  /** Abertura da aba: 0 fechada, 1 aberta. */
  open: Spring;
  tx: Spring;
  ty: Spring;
  sx: Spring;
  sy: Spring;
};

const spring = (x: number): Spring => ({ x, v: 0 });

function transform(l: Letter, tx = 0, ty = 0, sx = 1, sy = 1, open = 1) {
  const o = Math.max(open, 0);
  // A aba fecha na vertical e afina um pouco na horizontal.
  const kx = l.k * sx * (0.7 + 0.3 * Math.min(o, 1.2));
  const ky = l.k * sy * o;
  return (
    `translate(${(l.cx + tx).toFixed(2)} ${(l.cy + ty).toFixed(2)}) ` +
    `scale(${kx.toFixed(5)} ${ky.toFixed(5)}) translate(${-l.bx} ${-l.by})`
  );
}

export function WordSequence({ label }: { label: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const groups = Array.from(svg.querySelectorAll<SVGGElement>("g[data-slot]"));
    const paths = groups.map((g) => g.querySelector("path")!);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let current = 0;
    const slots: Slot[] = groups.map((_, i) => ({
      letter: PHRASES[0].letters[i] ?? null,
      at: 0,
      open: spring(PHRASES[0].letters[i] ? 1 : 0),
      tx: spring(0),
      ty: spring(0),
      sx: spring(1),
      sy: spring(1),
    }));

    let pointer: { x: number; y: number } | null = null;
    let last: { x: number; y: number; t: number } | null = null;
    let velocity = { x: 0, y: 0 };
    let frame = 0;
    let timer = 0;
    let prev = performance.now();

    const draw = (i: number) => {
      const s = slots[i];
      const g = groups[i];
      if (!s.letter || s.open.x <= 0.001) {
        g.setAttribute("visibility", "hidden");
        return;
      }
      g.removeAttribute("visibility");
      // Some enquanto fecha e aparece enquanto abre: a troca fica macia.
      g.setAttribute("opacity", Math.min(1, s.open.x * 1.6).toFixed(3));
      g.setAttribute("transform", transform(s.letter, s.tx.x, s.ty.x, s.sx.x, s.sy.x, s.open.x));
    };

    const put = (i: number, letter: Letter | null) => {
      slots[i].letter = letter;
      paths[i].setAttribute("d", letter?.d ?? "");
    };

    const step = (s: Spring, target: number, dt: number, k = STIFFNESS, c = DAMPING) => {
      s.v += (k * (target - s.x) - c * s.v) * dt;
      s.x += s.v * dt;
    };

    // Movimento reduzido: o OLHO NEGRO parado; o clique troca sem animação.
    const jump = (index: number) => {
      current = index;
      slots.forEach((s, i) => {
        put(i, PHRASES[index].letters[i] ?? null);
        s.open.x = s.letter ? 1 : 0;
        s.next = undefined;
        draw(i);
      });
    };

    const tick = (t: number) => {
      const dt = Math.min((t - prev) / 1000, 1 / 30);
      prev = t;
      let moving = false;

      slots.forEach((s, i) => {
        // A troca: a aba fecha, a letra muda com ela fechada e a aba abre.
        if (s.next !== undefined && t >= s.at) {
          if (!s.letter || s.open.x < SWAP) {
            put(i, s.next);
            s.next = undefined;
            s.open.v = 0;
            // Entra subindo de leve.
            if (s.letter) s.ty.v -= 6 * (s.letter.size / LOGO_CAP);
          } else {
            step(s.open, 0, dt, CLOSE.stiffness, CLOSE.damping);
          }
          moving = true;
        } else if (s.next !== undefined) {
          moving = true;
        } else {
          step(s.open, s.letter ? 1 : 0, dt, OPEN.stiffness, OPEN.damping);
        }

        const l = s.letter;
        let tx = 0;
        let ty = 0;
        let sx = 1;
        let sy = 1;
        if (l && pointer) {
          const dx = pointer.x - l.cx;
          const dy = pointer.y - l.cy;
          const reach = REACH * (l.size / LOGO_CAP);
          const f = Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach));
          tx = dx * PULL[0] * f;
          ty = dy * PULL[1] * f;
          sy = 1 + STRETCH * f;
          sx = 1 - SQUEEZE * f;
          s.tx.v += velocity.x * IMPULSE * f;
          s.ty.v += velocity.y * IMPULSE * f;
        }
        step(s.tx, tx, dt);
        step(s.ty, ty, dt);
        step(s.sx, sx, dt);
        step(s.sy, sy, dt);
        s.sx.x = Math.min(Math.max(s.sx.x, 0.5), 1.6);
        s.sy.x = Math.min(Math.max(s.sy.x, 0.3), 1.8);

        const want = s.letter ? 1 : 0;
        const off =
          Math.abs(s.tx.x - tx) +
          Math.abs(s.ty.x - ty) +
          (Math.abs(s.sx.x - sx) + Math.abs(s.sy.x - sy) + Math.abs(s.open.x - want)) * 40;
        const speed = Math.abs(s.tx.v) + Math.abs(s.ty.v) + (Math.abs(s.sx.v) + Math.abs(s.sy.v) + Math.abs(s.open.v)) * 40;
        if (off > 0.02 || speed > 0.05) moving = true;
        draw(i);
      });
      velocity = { x: velocity.x * 0.5, y: velocity.y * 0.5 };
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (!frame) {
        prev = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    // Próxima palavra: cada casa troca um pouco depois da anterior.
    const advance = () => {
      window.clearTimeout(timer);
      current = (current + 1) % PHRASES.length;
      const phrase = PHRASES[current];
      if (reduced) {
        jump(current);
        return;
      }
      const now = performance.now();
      let n = 0;
      slots.forEach((s, i) => {
        const next = phrase.letters[i] ?? null;
        if (!s.letter && !next && s.next === undefined) return;
        s.next = next;
        s.at = now + n++ * STAGGER;
      });
      wake();
      timer = window.setTimeout(advance, n * STAGGER + 900 + phrase.hold);
    };

    const toSvg = (clientX: number, clientY: number) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return { x: p.x, y: p.y };
    };

    const onMove = (event: PointerEvent) => {
      const point = toSvg(event.clientX, event.clientY);
      if (!point) return;
      const t = event.timeStamp;
      if (last && t > last.t) {
        const dt = (t - last.t) / 1000;
        const clamp = (v: number) => Math.max(-900, Math.min(900, v));
        velocity = { x: clamp((point.x - last.x) / dt), y: clamp((point.y - last.y) / dt) };
      }
      last = { ...point, t };
      pointer = point;
      wake();
    };

    const onLeave = () => {
      pointer = null;
      last = null;
      wake();
    };
    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) onLeave();
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") onLeave();
    };

    // Clique em qualquer lugar da tela (fora de links e botões): próxima palavra.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target as Element | null;
      if (target?.closest("a, button, input, textarea, select, label, [role='button'], [role='dialog']")) return;
      advance();
    };

    const listeners: [EventTarget, string, EventListener][] = [
      [window, "click", onClick as EventListener],
    ];
    if (!reduced) {
      listeners.push(
        [window, "pointermove", onMove as EventListener],
        [window, "pointerdown", onMove as EventListener],
        [window, "pointerup", onUp as EventListener],
        [window, "pointercancel", onLeave],
        [window, "blur", onLeave],
        [document, "pointerout", onOut as EventListener],
      );
    }
    for (const [el, type, fn] of listeners) el.addEventListener(type, fn, { passive: true });

    if (reduced) {
      jump(STILL);
    } else {
      // Entrada: as letras do VJ viram, uma depois da outra.
      slots.forEach((s, i) => {
        if (!s.letter) return;
        s.at = performance.now() + 250 + i * STAGGER;
        s.next = s.letter;
      });
      wake();
      timer = window.setTimeout(advance, 250 + PHRASES[0].hold);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      for (const [el, type, fn] of listeners) el.removeEventListener(type, fn);
    };
  }, []);

  // No servidor, a primeira palavra já desenhada (sem esperar o JavaScript).
  const first = PHRASES[0].letters;
  return (
    <h1 className={styles.title} style={{ "--ratio": STAGE_RATIO } as React.CSSProperties}>
      <span className="visually-hidden">{label}</span>
      <svg
        ref={svgRef}
        className={styles.svg}
        data-wordmark="stacked"
        viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {Array.from({ length: SLOTS }, (_, i) => {
          const letter = first[i];
          return (
            <g
              key={i}
              id={`wm-letter-${i}`}
              data-slot={i}
              transform={letter ? transform(letter) : undefined}
              visibility={letter ? undefined : "hidden"}
            >
              <path d={letter?.d ?? ""} />
            </g>
          );
        })}
      </svg>
    </h1>
  );
}

"use client";

import { useEffect, useRef } from "react";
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

// Mola: rigidez e amortecimento (pouco amortecida = balança antes de parar).
const STIFFNESS = 240;
const DAMPING = 13;
// Alcance do mouse, em unidades do desenho (uma letra tem ~40 de largura).
const REACH = 42;

type Spring = { v: number; x: number };
type State = { tx: Spring; ty: Spring; sx: Spring; sy: Spring; start: number; kicked: boolean };

export function ElasticWordmark({ label }: { label: string }) {
  const wideRef = useRef<SVGSVGElement>(null);
  const stackedRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svgs = [wideRef.current, stackedRef.current];
    if (!svgs[0] || !svgs[1]) return;
    const layouts = [WIDE, STACKED];
    const groups = svgs.map((svg) => Array.from(svg!.querySelectorAll<SVGGElement>("g[data-i]")));

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    const stackedQuery = window.matchMedia("(max-width: 600px)");
    let active = stackedQuery.matches ? 1 : 0;

    const spring = (x: number): Spring => ({ x, v: 0 });
    const now = performance.now();
    // Entrada: cada letra leva um peteleco e balança, uma depois da outra.
    // Começam paradas no lugar, então nada pisca quando a página carrega.
    const states: State[] = LETTERS.map((_, i) => ({
      tx: spring(0),
      ty: spring(0),
      sx: spring(1),
      sy: spring(1),
      start: now + 250 + i * 60,
      kicked: false,
    }));

    let pointer: { x: number; y: number } | null = null;
    let last: { x: number; y: number; t: number } | null = null;
    let velocity = { x: 0, y: 0 };
    let frame = 0;
    let prev = now;

    const toSvg = (clientX: number, clientY: number) => {
      const svg = svgs[active]!;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const point = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return { x: point.x, y: point.y };
    };

    const step = (spring: Spring, target: number, dt: number) => {
      const a = STIFFNESS * (target - spring.x) - DAMPING * spring.v;
      spring.v += a * dt;
      spring.x += spring.v * dt;
    };

    const render = () => {
      const layout = layouts[active];
      groups[active].forEach((g, i) => {
        const l = LETTERS[i];
        const { ox, oy } = layout.offsets[i];
        const cx = l.x + l.w / 2;
        const cy = l.y + l.h / 2;
        const s = states[i];
        g.setAttribute(
          "transform",
          `translate(${(ox + cx + s.tx.x).toFixed(2)} ${(oy + cy + s.ty.x).toFixed(2)}) ` +
            `scale(${s.sx.x.toFixed(4)} ${s.sy.x.toFixed(4)}) translate(${-cx} ${-cy})`,
        );
      });
    };

    const tick = (t: number) => {
      const dt = Math.min((t - prev) / 1000, 1 / 30);
      prev = t;
      const layout = layouts[active];
      let moving = false;

      LETTERS.forEach((l, i) => {
        const s = states[i];
        if (t < s.start) {
          moving = true;
          return;
        }
        if (!s.kicked) {
          s.kicked = true;
          s.sy.v = 4.5;
          s.sx.v = -2;
          s.ty.v = -40;
        }
        const { ox, oy } = layout.offsets[i];
        let tx = 0;
        let ty = 0;
        let sx = 1;
        let sy = 1;
        if (pointer) {
          const dx = pointer.x - (ox + l.x + l.w / 2);
          const dy = pointer.y - (oy + l.y + l.h / 2);
          const f = Math.exp(-(dx * dx + dy * dy) / (2 * REACH * REACH));
          // Puxada na direção do mouse e esticada; afina um pouco ao esticar.
          tx = dx * 0.2 * f;
          ty = dy * 0.32 * f;
          sy = 1 + 0.3 * f;
          sx = 1 - 0.1 * f;
          // Mouse rápido dá um tranco: a letra balança mais.
          s.tx.v += velocity.x * 0.04 * f;
          s.ty.v += velocity.y * 0.04 * f;
        }
        step(s.tx, tx, dt);
        step(s.ty, ty, dt);
        step(s.sx, sx, dt);
        step(s.sy, sy, dt);
        // Segurança: nada estica demais nem vira do avesso.
        s.sx.x = Math.min(Math.max(s.sx.x, 0.5), 1.6);
        s.sy.x = Math.min(Math.max(s.sy.x, 0.3), 1.8);
        const off =
          Math.abs(s.tx.x - tx) + Math.abs(s.ty.x - ty) + Math.abs(s.sx.x - sx) * 40 + Math.abs(s.sy.x - sy) * 40;
        const speed = Math.abs(s.tx.v) + Math.abs(s.ty.v) + Math.abs(s.sx.v) * 40 + Math.abs(s.sy.v) * 40;
        if (off > 0.02 || speed > 0.05) moving = true;
      });
      velocity = { x: velocity.x * 0.5, y: velocity.y * 0.5 };

      render();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (!frame) {
        prev = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const onMove = (event: PointerEvent) => {
      const point = toSvg(event.clientX, event.clientY);
      if (!point) return;
      const t = event.timeStamp;
      if (last && t > last.t) {
        const dt = (t - last.t) / 1000;
        // Velocidade em unidades/s, limitada para não explodir.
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

    const onLayout = () => {
      active = stackedQuery.matches ? 1 : 0;
      render();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onLeave);
    document.addEventListener("pointerout", onOut);
    window.addEventListener("blur", onLeave);
    stackedQuery.addEventListener("change", onLayout);
    render();
    wake();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("blur", onLeave);
      stackedQuery.removeEventListener("change", onLayout);
    };
  }, []);

  const draw = (layout: Layout) =>
    LETTERS.map((l, i) => {
      const { ox, oy } = layout.offsets[i];
      return (
        <g key={i} data-i={i} transform={ox || oy ? `translate(${ox} ${oy})` : undefined}>
          <path d={l.d} />
        </g>
      );
    });

  return (
    <h1 className={styles.title}>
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
        viewBox={STACKED.viewBox}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {draw(STACKED)}
      </svg>
    </h1>
  );
}

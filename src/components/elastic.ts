"use client";

import { useEffect } from "react";

/**
 * Letras elásticas: cada <g> do SVG é uma mola. O ponteiro perto puxa e
 * estica a letra na direção dele; quando sai, ela volta balançando. Um item
 * "icon" não segue o ponteiro: cresce (com o mesmo balanço) enquanto o
 * ponteiro está em cima do desenho.
 *
 * Usado na home (OLHONEGRO grande, reage à tela toda) e na logo do header
 * (mais sutil, só com o mouse em cima).
 */

export type ElasticBox = { x: number; y: number; w: number; h: number; icon?: boolean };

export type ElasticTarget = {
  svg: SVGSVGElement;
  groups: SVGGElement[];
  boxes: ElasticBox[];
  /** Deslocamento de cada item na montagem atual (unidades do desenho). */
  offsets: { ox: number; oy: number }[];
};

export type ElasticOptions = {
  /** Alcance do ponteiro, em unidades do desenho. */
  reach: number;
  /** Quanto a letra anda na direção do ponteiro (x, y). */
  pull: [number, number];
  /** Quanto estica na vertical e afina na horizontal. */
  stretch: number;
  squeeze: number;
  /** Tranco do ponteiro rápido. */
  impulse: number;
  /** Quanto o ícone cresce com o ponteiro em cima (0,15 = 15%). */
  iconGrow?: number;
  /** "window": a tela toda; "self": só em cima do elemento pai do SVG. */
  scope: "window" | "self";
  /** Peteleco de entrada, uma letra depois da outra. */
  intro?: boolean;
};

const STIFFNESS = 240;
const DAMPING = 13;

type Spring = { x: number; v: number };
type State = { tx: Spring; ty: Spring; sx: Spring; sy: Spring; start: number; kicked: boolean };

export function useElastic(getTarget: () => ElasticTarget | null, options: ElasticOptions) {
  useEffect(() => {
    const first = getTarget();
    if (!first) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { reach, pull, stretch, squeeze, impulse, iconGrow = 0, scope, intro = false } = options;

    const spring = (x: number): Spring => ({ x, v: 0 });
    const now = performance.now();
    const states: State[] = first.boxes.map((_, i) => ({
      tx: spring(0),
      ty: spring(0),
      sx: spring(1),
      sy: spring(1),
      start: intro ? now + 250 + i * 60 : now,
      kicked: !intro,
    }));

    let pointer: { x: number; y: number } | null = null;
    let hover = false;
    let last: { x: number; y: number; t: number } | null = null;
    let velocity = { x: 0, y: 0 };
    let frame = 0;
    let prev = now;

    const step = (s: Spring, target: number, dt: number) => {
      s.v += (STIFFNESS * (target - s.x) - DAMPING * s.v) * dt;
      s.x += s.v * dt;
    };

    const render = (target: ElasticTarget) => {
      target.groups.forEach((g, i) => {
        const b = target.boxes[i];
        const { ox, oy } = target.offsets[i];
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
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
      const target = getTarget();
      if (!target) return;
      let moving = false;

      target.boxes.forEach((b, i) => {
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
        let tx = 0;
        let ty = 0;
        let sx = 1;
        let sy = 1;
        if (b.icon) {
          sx = sy = hover ? 1 + iconGrow : 1;
        } else if (pointer) {
          const { ox, oy } = target.offsets[i];
          const dx = pointer.x - (ox + b.x + b.w / 2);
          const dy = pointer.y - (oy + b.y + b.h / 2);
          const f = Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach));
          tx = dx * pull[0] * f;
          ty = dy * pull[1] * f;
          sy = 1 + stretch * f;
          sx = 1 - squeeze * f;
          s.tx.v += velocity.x * impulse * f;
          s.ty.v += velocity.y * impulse * f;
        }
        step(s.tx, tx, dt);
        step(s.ty, ty, dt);
        step(s.sx, sx, dt);
        step(s.sy, sy, dt);
        s.sx.x = Math.min(Math.max(s.sx.x, 0.5), 1.6);
        s.sy.x = Math.min(Math.max(s.sy.x, 0.3), 1.8);
        const off =
          Math.abs(s.tx.x - tx) + Math.abs(s.ty.x - ty) + Math.abs(s.sx.x - sx) * 40 + Math.abs(s.sy.x - sy) * 40;
        const speed = Math.abs(s.tx.v) + Math.abs(s.ty.v) + Math.abs(s.sx.v) * 40 + Math.abs(s.sy.v) * 40;
        if (off > 0.02 || speed > 0.05) moving = true;
      });
      velocity = { x: velocity.x * 0.5, y: velocity.y * 0.5 };

      render(target);
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (!frame) {
        prev = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const toSvg = (clientX: number, clientY: number) => {
      const ctm = getTarget()?.svg.getScreenCTM();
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
      hover = true;
      wake();
    };

    const onLeave = () => {
      pointer = null;
      last = null;
      hover = false;
      wake();
    };

    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) onLeave();
    };

    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") onLeave();
    };

    // Onde ouvir: a tela toda, ou só o elemento em volta do SVG (o link da logo).
    const area: HTMLElement | Window = scope === "window" ? window : (first.svg.parentElement ?? window);
    const listeners: [EventTarget, string, EventListener][] = [
      [area, "pointermove", onMove as EventListener],
      [area, "pointerdown", onMove as EventListener],
      [window, "pointerup", onUp as EventListener],
      [window, "pointercancel", onLeave],
      [window, "blur", onLeave],
      scope === "window" ? [document, "pointerout", onOut as EventListener] : [area, "pointerleave", onLeave],
    ];
    for (const [el, type, fn] of listeners) el.addEventListener(type, fn, { passive: true });
    render(first);
    if (intro) wake();

    return () => {
      cancelAnimationFrame(frame);
      for (const [el, type, fn] of listeners) el.removeEventListener(type, fn);
    };
    // As opções são constantes de cada componente; getTarget lê refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

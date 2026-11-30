"use client";

import { useEffect, useRef } from "react";
import { ClothVideo } from "./cloth-video";
import styles from "./ArtShapes.module.css";

/**
 * As formas da arte OLHO NEGRO (estrelas vermelhas, fita ciano, círculos
 * amarelos e o quadradinho) soltas na home. Cada uma é um corpo rígido:
 * deriva devagar, o ponteiro empurra e gira, e as pontas batem nas bordas da
 * área abaixo do menu, sem nunca sair dela.
 *
 * Física própria e pequena (sem biblioteca): só colisão com as quatro paredes,
 * as formas não colidem entre si (na arte elas se sobrepõem).
 *
 * Uma das formas é um quadrado de tecido com o vídeo da home antiga passando
 * nele (cloth-video.ts, em WebGL): anda como as outras, e o pano ondula.
 */

type Pt = [number, number];

type ShapeDef = {
  id: string;
  layer: "back" | "front";
  /** Na camada da frente: letras (0–8, O L H O N E G R O) que passam por cima. */
  under?: number[];
  /** Pontas elásticas: dobram no choque e ficam para trás na aceleração. */
  soft?: boolean;
  /** Posição na arte original (unidades do arquivo). */
  at: Pt;
  scale?: number;
} & (
  | { kind: "poly"; points: Pt[]; color: string }
  | { kind: "circle"; r: number; color: string }
  | { kind: "ribbon"; length: number; amp: number; width: number; color: string }
  | { kind: "cloth"; size: number; src: string }
);

// Caixa do OLHO / NEGRO na arte: serve de régua para levar tudo à tela.
const ART = { x: 2100, y: 100, w: 1620, h: 1360 };

const RED = "#c1272d";
const CYAN = "#65c8d0";
const YELLOW = "#ffff00";
const WHITE = "var(--fg)";

const SHAPES: ShapeDef[] = [
  // O tecido com o vídeo, atrás das letras, à esquerda do OLHO.
  { id: "cloth", layer: "back", kind: "cloth", at: [1650, 650], size: 720, src: "/videos/hero-sesc-quadrado.mp4" },
  {
    id: "star",
    layer: "back",
    soft: true,
    kind: "poly",
    color: RED,
    at: [0, 0],
    points: [
      [2675, 1825],
      [2100, 1825],
      [2575, 1725],
      [2402.4, 875],
      [2799.2, 1615.8],
      [3074.3, 1338.5],
      [2985.6, 1675],
      [3450, 1900],
      [2875, 1775],
      [2825, 1975],
    ],
  },
  // O sol passa na frente do NEGRO, mas some atrás do último O.
  { id: "sun", layer: "front", under: [8], kind: "circle", color: YELLOW, at: [3625, 1712.5], r: 162.5 },
  { id: "moon", layer: "back", kind: "circle", color: YELLOW, at: [3960, 575], r: 100 },
  {
    id: "ribbon",
    layer: "front",
    // A fita se entrelaça: por trás de uma letra, pela frente da seguinte.
    under: [0, 2, 4, 6, 8],
    kind: "ribbon",
    color: CYAN,
    at: [2700, 640],
    length: 1500,
    amp: 120,
    width: 30,
  },
  {
    id: "spark",
    layer: "front",
    soft: true,
    // Como na arte: a faísca some atrás do H e brilha na frente do O.
    under: [2],
    kind: "poly",
    color: RED,
    at: [0, 0],
    points: [
      [3515, 100],
      [3560.6, 362.2],
      [3708, 426],
      [3547, 439],
      [3491, 704],
      [3478, 492],
      [3306, 551],
      [3475, 443],
      [3192, 183],
      [3455, 349],
    ],
  },
  {
    id: "dot",
    layer: "front",
    kind: "poly",
    color: WHITE,
    at: [0, 0],
    points: [
      [2100, 100],
      [2155, 100],
      [2155, 150],
      [2100, 150],
    ],
  },
];

/** Tamanho das formas em relação à arte: um pouco menores, para respirar. */
const SHAPE_SCALE = 0.72;
const RESTITUTION = 0.55;
const LINEAR_DAMPING = 0.35;
const ANGULAR_DAMPING = 0.6;
const DRIFT = 9; // px/s², a deriva lenta de cada forma
const RIBBON_STEPS = 28;
// Pontas elásticas (estrelas): mola de cada vértice, em relação ao desenho.
const TIP_STIFFNESS = 200;
const TIP_DAMPING = 9;
const TIP_LAG = 2.5; // quanto a aceleração deixa as pontas para trás
const TIP_KICK = 2.2; // quanto o choque na parede amassa as pontas
const TIP_MAX = 0.38; // deslocamento máximo, em fração do tamanho da ponta

type Body = {
  def: ShapeDef;
  el: SVGGElement;
  path?: SVGPathElement;
  /** Contorno no próprio eixo, já na escala da tela. */
  local: Pt[];
  radius: number;
  pad: number;
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  inv: number;
  invI: number;
  seed: number;
  /** Estrelas: deslocamento e velocidade de cada vértice (eixo da forma). */
  tips?: { off: Pt[]; vel: Pt[]; w: number[]; pvx: number; pvy: number };
};

function centroid(points: Pt[]): Pt {
  const x = points.reduce((s, p) => s + p[0], 0) / points.length;
  const y = points.reduce((s, p) => s + p[1], 0) / points.length;
  return [x, y];
}

function ribbonPoints(length: number, amp: number, phase: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= RIBBON_STEPS; i++) {
    const u = i / RIBBON_STEPS;
    // Duas ondas e um pouco de ondulação viva, como a fita da arte.
    const x = (u - 0.5) * length;
    const y = amp * Math.sin(u * Math.PI * 2.2 + phase) * Math.sin(u * Math.PI);
    pts.push([x, y]);
  }
  return pts;
}

function smoothPath(pts: Pt[]): string {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
}

export function ArtShapes({ anchor }: { anchor: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<SVGSVGElement>(null);
  const frontRef = useRef<SVGSVGElement>(null);
  const clothRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    if (!box || !back || !front) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clothDef = SHAPES.find((d) => d.kind === "cloth");
    const cloth =
      clothRef.current && clothDef?.kind === "cloth" ? ClothVideo.create(clothRef.current, clothDef.src) : null;

    let W = 0;
    let H = 0;
    let bodies: Body[] = [];
    let pointer: { x: number; y: number; vx: number; vy: number; t: number } | null = null;
    let frame = 0;
    let prev = performance.now();
    let start = prev;

    const measure = () => {
      const rect = box.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      back.setAttribute("viewBox", `0 0 ${W} ${H}`);
      front.setAttribute("viewBox", `0 0 ${W} ${H}`);
      cloth?.resize(W, H);
      // Leva as letras (do SVG do OLHO / NEGRO) para as coordenadas da caixa,
      // para as máscaras de "passar por trás" baterem certinho com elas.
      const mark = document.querySelector<SVGSVGElement>(anchor);
      if (mark) {
        const m = mark.getBoundingClientRect();
        const vb = mark.viewBox.baseVal;
        const k = vb.width ? m.width / vb.width : 1;
        const map = `translate(${(m.left - rect.left - vb.x * k).toFixed(2)} ${(m.top - rect.top - vb.y * k).toFixed(2)}) scale(${k.toFixed(5)})`;
        front.querySelectorAll("[data-letters]").forEach((g) => g.setAttribute("transform", map));
      }
      return rect;
    };

    // Monta os corpos a partir da posição do OLHO / NEGRO na tela.
    const build = () => {
      const rect = measure();
      const mark = document.querySelector(anchor)?.getBoundingClientRect();
      const markW = mark && mark.width > 0 ? mark.width : Math.min(W * 0.8, 900);
      const s = markW / ART.w;
      const ox = (mark ? mark.left - rect.left : (W - markW) / 2) - ART.x * s;
      const oy = (mark ? mark.top - rect.top : (H - ART.h * s) / 2) - ART.y * s;
      const k = s * SHAPE_SCALE;

      bodies = SHAPES.map((def, i) => {
        const el = (def.layer === "back" ? back : front).querySelector<SVGGElement>(`[data-shape="${def.id}"]`)!;
        let local: Pt[];
        let center: Pt;
        let pad = 0;
        if (def.kind === "poly") {
          center = centroid(def.points);
          local = def.points.map(([x, y]) => [(x - center[0]) * k, (y - center[1]) * k]);
          el.querySelector("path")!.setAttribute(
            "d",
            `M${local.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")}Z`,
          );
        } else if (def.kind === "cloth") {
          // Colide pelos quatro cantos, como um quadrado rígido.
          center = def.at;
          const h = (def.size * k) / 2;
          local = [
            [-h, -h],
            [h, -h],
            [h, h],
            [-h, h],
          ];
        } else if (def.kind === "circle") {
          center = def.at;
          local = [];
          pad = def.r * k;
          el.querySelector("circle")!.setAttribute("r", pad.toFixed(1));
        } else {
          center = def.at;
          local = ribbonPoints(def.length * k, def.amp * k, 0);
          pad = (def.width * k) / 2;
          el.querySelector("path")!.setAttribute("stroke-width", (def.width * k).toFixed(1));
        }
        const radius = Math.max(pad, ...local.map(([x, y]) => Math.hypot(x, y) + pad));
        // Massa pela área aproximada: a estrela grande é pesada, o ponto é leve.
        const mass = Math.max(radius * radius, 400) / 10000;
        const body: Body = {
          def,
          el,
          path: def.kind === "ribbon" ? el.querySelector("path")! : undefined,
          local,
          radius,
          pad,
          x: ox + center[0] * s,
          y: oy + center[1] * s,
          a: 0,
          vx: 0,
          vy: 0,
          va: 0,
          inv: 1 / mass,
          invI: 1 / (mass * radius * radius * 0.35),
          seed: i * 1.7 + 0.4,
        };
        if (def.kind === "poly" && def.soft) {
          // Peso de cada vértice: as pontas (longe do centro) mexem, o miolo quase não.
          const far = Math.max(...local.map(([x, y]) => Math.hypot(x, y)));
          body.path = el.querySelector("path")!;
          body.tips = {
            off: local.map(() => [0, 0]),
            vel: local.map(() => [0, 0]),
            w: local.map(([x, y]) => (Math.hypot(x, y) / far) ** 2),
            pvx: 0,
            pvy: 0,
          };
        }
        return body;
      });
      bodies.forEach((b) => collide(b, true));
      bodies.forEach(render);
    };

    // O tecido segue o corpo do quadrado.
    const clothFrame = (b: Body) => ({ x: b.x, y: b.y, a: b.a, vx: b.vx, vy: b.vy, size: b.local[1][0] * 2 });

    // Pontos do contorno na tela (com o raio do traço/círculo como folga).
    const world = (b: Body): Pt[] => {
      if (b.def.kind === "circle") return [[b.x, b.y]];
      const c = Math.cos(b.a);
      const sn = Math.sin(b.a);
      return b.local.map(([x, y]) => [b.x + x * c - y * sn, b.y + x * sn + y * c]);
    };

    // Paredes: para cada lado, o ponto que mais passou da borda volta para
    // dentro e a forma quica, girando conforme onde bateu.
    const collide = (b: Body, settle = false) => {
      const walls: { n: Pt; edge: number; axis: 0 | 1; sign: 1 | -1 }[] = [
        { n: [1, 0], edge: 0, axis: 0, sign: 1 },
        { n: [-1, 0], edge: W, axis: 0, sign: -1 },
        { n: [0, 1], edge: 0, axis: 1, sign: 1 },
        { n: [0, -1], edge: H, axis: 1, sign: -1 },
      ];
      for (let pass = 0; pass < 2; pass++) {
        const pts = world(b);
        for (const wall of walls) {
          let depth = 0;
          let hit: Pt | null = null;
          for (const p of pts) {
            const d = wall.sign * (wall.edge - p[wall.axis]) + b.pad;
            if (d > depth) {
              depth = d;
              hit = p;
            }
          }
          if (!hit) continue;
          // Tira de dentro da parede.
          if (wall.axis === 0) b.x += wall.sign * depth;
          else b.y += wall.sign * depth;
          if (settle) continue;
          const rx = hit[0] - b.x;
          const ry = hit[1] - b.y;
          // Velocidade do ponto de contato (translação + giro).
          const vpx = b.vx - b.va * ry;
          const vpy = b.vy + b.va * rx;
          const vn = vpx * wall.n[0] + vpy * wall.n[1];
          if (vn >= 0) continue;
          const rn = rx * wall.n[1] - ry * wall.n[0];
          const j = (-(1 + RESTITUTION) * vn) / (b.inv + rn * rn * b.invI);
          b.vx += j * wall.n[0] * b.inv;
          b.vy += j * wall.n[1] * b.inv;
          b.va += rn * j * b.invI;
          // Atrito leve na parede: a forma rola um pouco em vez de escorregar.
          const tx = -wall.n[1];
          const ty = wall.n[0];
          const vt = vpx * tx + vpy * ty;
          const rt = rx * ty - ry * tx;
          const jt = Math.max(-0.2 * j, Math.min(0.2 * j, -vt / (b.inv + rt * rt * b.invI)));
          b.vx += jt * tx * b.inv;
          b.vy += jt * ty * b.inv;
          b.va += rt * jt * b.invI;

          // Pontas: as que estão perto do ponto de choque amassam contra a
          // parede (empurradas para dentro) e depois voltam balançando.
          if (b.tips) {
            const c = Math.cos(b.a);
            const sn = Math.sin(b.a);
            const nlx = wall.n[0] * c + wall.n[1] * sn;
            const nly = -wall.n[0] * sn + wall.n[1] * c;
            const near = b.radius * 0.45;
            pts.forEach((p, i) => {
              const d2 = (p[0] - hit[0]) ** 2 + (p[1] - hit[1]) ** 2;
              const f = Math.exp(-d2 / (near * near)) * b.tips!.w[i] * -vn * TIP_KICK;
              b.tips!.vel[i][0] += nlx * f;
              b.tips!.vel[i][1] += nly * f;
            });
          }
        }
      }
    };

    const render = (b: Body) => {
      b.el.setAttribute("transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${((b.a * 180) / Math.PI).toFixed(2)})`);
      if (!b.tips || !b.path) return;
      // Desenha com as pontas deslocadas, sempre dentro da caixa: uma ponta
      // que encosta na parede fica achatada nela, nunca passa.
      const c = Math.cos(b.a);
      const sn = Math.sin(b.a);
      const pts = b.local.map(([x, y], i) => {
        const lx = x + b.tips!.off[i][0];
        const ly = y + b.tips!.off[i][1];
        const wx = Math.min(W, Math.max(0, b.x + lx * c - ly * sn));
        const wy = Math.min(H, Math.max(0, b.y + lx * sn + ly * c));
        const dx = wx - b.x;
        const dy = wy - b.y;
        return `${(dx * c + dy * sn).toFixed(1)} ${(-dx * sn + dy * c).toFixed(1)}`;
      });
      b.path.setAttribute("d", `M${pts.join(" L")}Z`);
    };

    // Molas das pontas: a aceleração da forma as deixa para trás (inércia).
    const flex = (b: Body, dt: number) => {
      const tips = b.tips;
      if (!tips || dt <= 0) return;
      const clamp = (v: number) => Math.max(-6000, Math.min(6000, v));
      const ax = clamp((b.vx - tips.pvx) / dt);
      const ay = clamp((b.vy - tips.pvy) / dt);
      tips.pvx = b.vx;
      tips.pvy = b.vy;
      const c = Math.cos(b.a);
      const sn = Math.sin(b.a);
      const alx = ax * c + ay * sn;
      const aly = -ax * sn + ay * c;
      b.local.forEach(([x, y], i) => {
        const o = tips.off[i];
        const v = tips.vel[i];
        const w = tips.w[i];
        v[0] += (-TIP_STIFFNESS * o[0] - TIP_DAMPING * v[0] - alx * TIP_LAG * w) * dt;
        v[1] += (-TIP_STIFFNESS * o[1] - TIP_DAMPING * v[1] - aly * TIP_LAG * w) * dt;
        o[0] += v[0] * dt;
        o[1] += v[1] * dt;
        const max = Math.hypot(x, y) * TIP_MAX;
        const len = Math.hypot(o[0], o[1]);
        if (len > max) {
          o[0] *= max / len;
          o[1] *= max / len;
        }
      });
    };

    const tick = (t: number) => {
      const dt = Math.min((t - prev) / 1000, 1 / 30);
      prev = t;
      const time = (t - start) / 1000;

      for (const b of bodies) {
        // Deriva: uma força fraca que muda de direção bem devagar.
        const dir = b.seed + time * 0.11 + Math.sin(time * 0.07 + b.seed) * 2;
        b.vx += Math.cos(dir) * DRIFT * dt;
        b.vy += Math.sin(dir) * DRIFT * dt;
        b.va += Math.sin(time * 0.09 + b.seed * 3) * 0.02 * dt;

        // Ponteiro: empurra e gira quem está perto, na direção do movimento.
        if (pointer) {
          const dx = b.x - pointer.x;
          const dy = b.y - pointer.y;
          const reach = b.radius * 1.05 + 40;
          const f = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
          if (f > 0.01) {
            const push = 0.05 * f * Math.sqrt(b.inv);
            b.vx += pointer.vx * push;
            b.vy += pointer.vy * push;
            b.va += ((-dx * pointer.vy + dy * pointer.vx) / (reach * reach)) * 0.05 * f;
          }
        }

        const ld = Math.exp(-LINEAR_DAMPING * dt);
        b.vx *= ld;
        b.vy *= ld;
        b.va *= Math.exp(-ANGULAR_DAMPING * dt);
        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 1600) {
          b.vx *= 1600 / speed;
          b.vy *= 1600 / speed;
        }
        b.va = Math.max(-8, Math.min(8, b.va));
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.va * dt;

        // A fita ondula sozinha; o contorno de colisão acompanha a onda.
        if (b.def.kind === "ribbon" && b.path) {
          const k = (b.pad * 2) / b.def.width;
          b.local = ribbonPoints(b.def.length * k, b.def.amp * k, time * 0.8);
          b.path.setAttribute("d", smoothPath(b.local));
        }
        collide(b);
        flex(b, dt);
        render(b);
        if (cloth && b.def.kind === "cloth") cloth.step(clothFrame(b), dt, time, pointer);
      }
      cloth?.draw();
      if (pointer) {
        pointer.vx *= 0.5;
        pointer.vy *= 0.5;
      }
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const t = event.timeStamp;
      if (pointer && t > pointer.t) {
        const d = (t - pointer.t) / 1000;
        const clamp = (v: number) => Math.max(-2500, Math.min(2500, v));
        pointer = { x, y, vx: clamp((x - pointer.x) / d), vy: clamp((y - pointer.y) / d), t };
      } else {
        pointer = { x, y, vx: 0, vy: 0, t };
      }
    };
    const onLeave = () => {
      pointer = null;
    };
    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) onLeave();
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") onLeave();
    };

    // Fita: desenha o primeiro quadro antes de qualquer movimento.
    build();
    for (const b of bodies) {
      if (b.def.kind === "ribbon" && b.path) b.path.setAttribute("d", smoothPath(b.local));
    }
    if (reduced) {
      // Movimento reduzido: o tecido parado, no primeiro quadro do vídeo.
      const still = bodies.find((b) => b.def.kind === "cloth");
      let tries = 0;
      const paint = () => {
        if (!cloth || !still) return;
        cloth.step(clothFrame(still), 1 / 60, 0, null);
        cloth.draw();
        if (tries++ < 240) frame = requestAnimationFrame(paint);
      };
      frame = requestAnimationFrame(paint);
      return () => {
        cancelAnimationFrame(frame);
        cloth?.destroy();
      };
    }
    cloth?.play();

    const onResize = () => {
      measure();
      bodies.forEach((b) => collide(b, true));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onLeave);
    window.addEventListener("blur", onLeave);
    document.addEventListener("pointerout", onOut);
    window.addEventListener("resize", onResize);
    prev = performance.now();
    start = prev;
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("resize", onResize);
      cloth?.destroy();
    };
  }, [anchor]);

  // Cada forma: um grupo parado (que leva a máscara, nas coordenadas da
  // caixa) com o grupo que se move dentro.
  const draw = (layer: "back" | "front") =>
    SHAPES.filter((s) => s.layer === layer).map((s) => (
      <g key={s.id} mask={s.under?.length ? `url(#under-${s.id})` : undefined}>
        <g data-shape={s.id}>
          {s.kind === "cloth" ? null : s.kind === "circle" ? (
            <circle cx={0} cy={0} r={0} fill={s.color} />
          ) : s.kind === "ribbon" ? (
            <path fill="none" stroke={s.color} strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path fill={s.color} />
          )}
        </g>
      </g>
    ));

  // Máscara: tudo visível, menos onde estão as letras que ficam por cima.
  // <use> copia cada letra ao vivo, já com a deformação elástica.
  const masks = SHAPES.filter((s) => s.layer === "front" && s.under?.length).map((s) => (
    <mask key={s.id} id={`under-${s.id}`} maskUnits="userSpaceOnUse" x={-1e4} y={-1e4} width={3e4} height={3e4}>
      <rect x={-1e4} y={-1e4} width={3e4} height={3e4} fill="#fff" />
      <g data-letters fill="#000">
        {s.under!.map((i) => (
          <use key={i} href={`#wm-letter-${i}`} />
        ))}
      </g>
    </mask>
  ));

  // Duas caixas iguais, uma atrás e outra na frente das letras.
  return (
    <>
      <div ref={boxRef} className={`${styles.box} ${styles.back}`} aria-hidden="true">
        <svg ref={backRef} className={styles.layer}>
          {draw("back")}
        </svg>
        {/* O tecido com o vídeo, por cima das formas de trás. */}
        <canvas ref={clothRef} className={styles.layer} />
      </div>
      <div className={`${styles.box} ${styles.front}`} aria-hidden="true">
        <svg ref={frontRef} className={styles.layer}>
          <defs>{masks}</defs>
          {draw("front")}
        </svg>
      </div>
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
import type { LogoArt } from "./logo-paths";
import styles from "./HeroWordmark.module.css";

// Pixelização do vídeo em volta do mouse: tamanho do bloco (px) e raio do
// círculo que acompanha o cursor, com borda em fade. O mesmo círculo revela o
// contorno fino da logo.
const PIXEL = 14;
const LENS_RADIUS = 220;

type Variant = { art: LogoArt; viewBox: string; className: string };

/**
 * Máscara do topo da Home: a logo exata (paths da marca) recorta o vídeo.
 * Uma camada preta com a logo em branco fica por cima do vídeo em
 * "multiply": o branco deixa ver, o preto esconde. Desktop usa OLHO NEGRO
 * em uma linha; celular, a versão empilhada com o olho.
 */
export function HeroLogo({ variants }: { variants: Variant[] }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hovering = useRef(false);
  const pixelFrame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (pixelFrame.current !== null) cancelAnimationFrame(pixelFrame.current);
    },
    [],
  );

  /** Desenha o vídeo em blocos grandes; o canvas só aparece dentro da lente. */
  function drawPixels() {
    const canvas = canvasRef.current;
    const stage = canvas?.parentElement;
    const source = stage?.querySelector<HTMLVideoElement | HTMLImageElement>("video, img");
    const context = canvas?.getContext("2d");
    if (!canvas || !stage || !source || !context) return;

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const cols = Math.ceil(width / PIXEL);
    const rows = Math.ceil(height / PIXEL);
    if (canvas.width !== cols || canvas.height !== rows) {
      canvas.width = cols;
      canvas.height = rows;
    }

    const sourceWidth = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    const sourceHeight = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
    if (sourceWidth && sourceHeight) {
      // Mesmo enquadramento do object-fit: cover do vídeo.
      const scale = Math.max(width / sourceWidth, height / sourceHeight);
      const cropW = width / scale;
      const cropH = height / scale;
      context.drawImage(source, (sourceWidth - cropW) / 2, (sourceHeight - cropH) / 2, cropW, cropH, 0, 0, cols, rows);
    }

    pixelFrame.current = hovering.current ? requestAnimationFrame(drawPixels) : null;
  }

  function move(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const stage = layerRef.current?.parentElement;
    if (!stage) return;
    const box = stage.getBoundingClientRect();
    stage.style.setProperty("--lens-x", `${event.clientX - box.left}px`);
    stage.style.setProperty("--lens-y", `${event.clientY - box.top}px`);
    stage.style.setProperty("--lens-r", `${LENS_RADIUS}px`);
    stage.dataset.lens = "on";
    if (!hovering.current) {
      hovering.current = true;
      if (pixelFrame.current === null) drawPixels();
    }
  }

  function leave() {
    const stage = layerRef.current?.parentElement;
    hovering.current = false;
    if (stage) delete stage.dataset.lens;
  }

  const shapes = (art: LogoArt) => art.paths.map((d) => <path key={d.slice(0, 24)} d={d} />);

  return (
    <>
      <canvas ref={canvasRef} className={styles.pixels} aria-hidden="true" />
      <div ref={layerRef} className={styles.layer} onPointerMove={move} onPointerLeave={leave}>
        {variants.map(({ art, viewBox, className }) => {
          const [x, y, w, h] = viewBox.split(" ").map(Number);
          return (
            <div key={viewBox} className={`${styles.variant} ${className}`}>
              {/* Máscara: preto em volta (com folga além da caixa), logo em branco. */}
              <svg className={styles.mask} viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect x={x - w} y={y - h} width={w * 3} height={h * 3} fill="#000" />
                <g fill="#fff">{shapes(art)}</g>
              </svg>
              {/* Contorno fino da logo, aceso só dentro da lente. */}
              <svg className={styles.outline} viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <g className={styles.outlineShapes}>{shapes(art)}</g>
              </svg>
            </div>
          );
        })}
      </div>
      <div className={styles.cursor} aria-hidden="true" />
    </>
  );
}

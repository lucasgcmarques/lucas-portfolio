"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ReelVideo.module.css";

/**
 * Vídeo vertical do projeto (a edição curta, sem som): roda sozinho em loop,
 * como uma capa viva. Com "reduzir movimento" ligado, fica parado no poster
 * até a pessoa tocar. Um botão discreto pausa e volta a tocar.
 */
export function ReelVideo({
  src,
  title,
  labels,
}: {
  src: string;
  title: string;
  labels: { play: string; pause: string };
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // O poster tem o mesmo nome do vídeo, em .jpg (gerado junto com a edição).
  const poster = src.replace(/\.(mp4|webm|mov|m4v)(?=$|[?#])/i, ".jpg");

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.play().catch(() => {});
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <figure className={styles.reel}>
      <video
        ref={ref}
        className={styles.video}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={title}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className={`label ${styles.toggle}`}
        onClick={toggle}
        aria-label={playing ? labels.pause : labels.play}
      >
        <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
      </button>
    </figure>
  );
}

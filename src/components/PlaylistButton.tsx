"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./PlaylistButton.module.css";

/**
 * Botão "Olho Negro Playlist": toca um set do SoundCloud sem sair da página.
 * O player oficial do SoundCloud (escondido) só carrega no primeiro clique;
 * as barrinhas ao lado do texto mexem devagar e, tocando, dançam um pouco mais.
 */

type Widget = {
  play: () => void;
  pause: () => void;
  bind: (event: string, fn: () => void) => void;
};
type SC = { Widget: ((iframe: HTMLIFrameElement) => Widget) & { Events: Record<string, string> } };

const API = "https://w.soundcloud.com/player/api.js";

function loadApi(): Promise<SC> {
  const w = window as unknown as { SC?: SC };
  if (w.SC) return Promise.resolve(w.SC);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = API;
    script.async = true;
    script.onload = () => (w.SC ? resolve(w.SC) : reject(new Error("SoundCloud")));
    script.onerror = reject;
    document.head.append(script);
  });
}

export function PlaylistButton({ url, label, play, pause }: { url: string; label: string; play: string; pause: string }) {
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const holder = useRef<HTMLDivElement>(null);
  const widget = useRef<Widget | null>(null);

  useEffect(() => () => widget.current?.pause(), []);

  const toggle = async () => {
    if (widget.current) {
      if (state === "playing") widget.current.pause();
      else widget.current.play();
      return;
    }
    if (!holder.current) return;
    setState("loading");
    try {
      const sc = await loadApi();
      const iframe = document.createElement("iframe");
      iframe.allow = "autoplay";
      iframe.title = label;
      iframe.tabIndex = -1;
      iframe.src =
        "https://w.soundcloud.com/player/?" +
        new URLSearchParams({ url, auto_play: "true", visual: "false", show_artwork: "false" }).toString();
      holder.current.append(iframe);
      const w = sc.Widget(iframe);
      w.bind(sc.Widget.Events.READY, () => w.play());
      w.bind(sc.Widget.Events.PLAY, () => setState("playing"));
      w.bind(sc.Widget.Events.PAUSE, () => setState("paused"));
      w.bind(sc.Widget.Events.FINISH, () => setState("paused"));
      widget.current = w;
    } catch {
      // Sem o player (bloqueado ou fora do ar): abre o set no SoundCloud.
      setState("idle");
      window.open(url, "_blank", "noopener");
    }
  };

  const playing = state === "playing";
  return (
    <>
      <button
        type="button"
        className={styles.button}
        data-state={state}
        aria-pressed={playing}
        aria-label={`${playing ? pause : play}: ${label}`}
        onClick={toggle}
      >
        <span className={styles.bars} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>{label}</span>
      </button>
      <div ref={holder} className={styles.player} aria-hidden="true" />
    </>
  );
}

"use client";

import { useRef } from "react";
import { signals } from "@/lib/signals";
import { useExperience } from "@/lib/store";
import { useRaf } from "@/lib/useRaf";
import styles from "./ui.module.css";

export default function ScrollCue() {
  const ref = useRef<HTMLDivElement>(null);
  const audioPlaying = useExperience((s) => s.audioPlaying);
  const muted = useExperience((s) => s.muted);

  useRaf(() => {
    const el = ref.current;
    if (!el) return;
    const topFade = Math.max(0, 1 - signals.scroll * 34);
    const o = !audioPlaying && !muted ? Math.max(topFade, 0.72) : topFade;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < 0.01 ? "hidden" : "visible";
  });

  return (
    <div ref={ref} className={`${styles.corner} ${styles.scrollCue}`} aria-hidden>
      <span className={styles.label}>
        {audioPlaying || muted ? "Scroll into the void" : "Click anywhere for sound · Scroll to explore"}
      </span>
      <div className={styles.mouse} />
    </div>
  );
}

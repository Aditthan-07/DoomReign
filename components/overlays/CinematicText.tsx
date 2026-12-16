"use client";

import { useRef } from "react";
import { TIMELINE_UNITS } from "@/lib/constants";
import { signals } from "@/lib/signals";
import { useRaf } from "@/lib/useRaf";
import styles from "./cinematic.module.css";

type Variant = "rise" | "chroma" | "loom" | "metallic";

interface Beat {
  id: string;
  lines: string[];
  startU: number;
  endU: number;
  variant: Variant;
  kicker?: string;
  hold?: boolean;
}

const BEATS: Beat[] = [
  { id: "worlds-collide", lines: ["WORLDS ARE", "COLLIDING"], startU: 0.18, endU: 0.94, variant: "rise" },
  { id: "void-entry", lines: ["INTO THE", "EMERALD VOID"], startU: 4.68, endU: 5.36, variant: "chroma" },
  { id: "multiverse", lines: ["THE MULTIVERSE", "IS BREAKING"], startU: 5.45, endU: 6.18, variant: "rise", kicker: "I" },
  { id: "avengers", lines: ["AVENGERS FIGHT TO", "SAVE THE UNIVERSE"], startU: 6.28, endU: 7.05, variant: "chroma", kicker: "II" },
  { id: "doom-coming", lines: ["DOOM IS COMING"], startU: 7.15, endU: 7.85, variant: "loom", kicker: "III" },
  { id: "legends", lines: ["ONLY LEGENDS", "REMAIN"], startU: 7.95, endU: 8.62, variant: "metallic", kicker: "IV" },
  { id: "end", lines: ["THE END BEGINS"], startU: 10.75, endU: 12.0, variant: "rise", hold: true },
];

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function CinematicText() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useRaf(() => {
    const s = signals.scroll;
    for (let i = 0; i < BEATS.length; i++) {
      const el = refs.current[i];
      if (!el) continue;
      const b = BEATS[i];
      const start = b.startU / TIMELINE_UNITS;
      const end = b.endU / TIMELINE_UNITS;
      if (s < start - 0.02 || (!b.hold && s > end + 0.02)) {
        if (el.style.visibility !== "hidden") {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
        }
        continue;
      }

      const t = Math.max(0, Math.min(1, (s - start) / (end - start)));
      const enter = smoothstep(0, b.hold ? 0.25 : 0.2, t);
      const leave = b.hold ? 0 : smoothstep(0.72, 1, t);
      const opacity = enter * (1 - leave);
      const y = (1 - enter) * 38 + leave * -32;
      const blur = (1 - enter) * 11 + leave * 9;
      const scale = b.variant === "loom" ? 1.35 - 0.35 * enter : 1;

      el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate(-50%, -50%) translateY(${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      el.style.filter = blur > 0.12 ? `blur(${blur.toFixed(1)}px)` : "none";
    }
  });

  return (
    <div className={styles.wrap} aria-hidden>
      {BEATS.map((b, i) => {
        const small = b.lines.length > 1;
        return (
          <div
            key={b.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={styles.beat}
            style={{ opacity: 0, visibility: "hidden" }}
          >
            {b.kicker && <span className={styles.kicker}>{b.kicker}</span>}
            {b.lines.map((line, li) =>
              b.variant === "chroma" ? (
                <span
                  key={li}
                  className={`${styles.line} ${styles.glow} ${small ? styles.small : ""} ${styles.chroma}`}
                  data-text={line}
                >
                  {line}
                </span>
              ) : (
                <span
                  key={li}
                  className={`${styles.line} ${styles.glow} ${small ? styles.small : ""} ${
                    b.variant === "metallic" ? styles.metallic : ""
                  }`}
                >
                  {line}
                </span>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}

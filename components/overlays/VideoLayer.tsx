"use client";

import { useEffect, useRef } from "react";
import { ASSETS } from "@/lib/constants";
import { signals } from "@/lib/signals";
import { primeElement, scrubEl, setVideoEl } from "@/lib/videos";

/**
 * Fullscreen `<video>` layers scrubbed synchronously by scroll.
 */
export default function VideoLayer() {
  const marvelRef = useRef<HTMLVideoElement>(null);
  const heroRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const m = marvelRef.current;
    const h = heroRef.current;
    if (m) m.muted = true;
    if (h) h.muted = true;
    setVideoEl("marvel", m);
    setVideoEl("hero", h);

    const primeM = () => {
      primeElement(m);
      if (m && signals.marvelT > 0) scrubEl(m, signals.marvelT);
    };
    const primeH = () => {
      primeElement(h);
      if (h && signals.heroT > 0) scrubEl(h, signals.heroT);
    };
    m?.addEventListener("loadeddata", primeM, { once: true });
    h?.addEventListener("loadeddata", primeH, { once: true });

    let primed = false;
    const onGesture = () => {
      if (primed) return;
      primed = true;
      primeElement(m);
      primeElement(h);
    };
    const evs = ["pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;
    evs.forEach((e) => window.addEventListener(e, onGesture, { passive: true }));

    return () => {
      m?.removeEventListener("loadeddata", primeM);
      h?.removeEventListener("loadeddata", primeH);
      evs.forEach((e) => window.removeEventListener(e, onGesture));
      setVideoEl("marvel", null);
      setVideoEl("hero", null);
    };
  }, []);

  return (
    <div className="video-layer" aria-hidden>
      <video
        ref={marvelRef}
        className="cover-video"
        src={ASSETS.marvelVideo}
        poster={ASSETS.marvelPoster}
        preload="auto"
        muted
        playsInline
        style={{ opacity: 0 }}
      />
      <video
        ref={heroRef}
        className="cover-video"
        src={ASSETS.heroVideo}
        poster={ASSETS.heroPoster}
        preload="auto"
        muted
        playsInline
        style={{ opacity: 0 }}
      />
    </div>
  );
}

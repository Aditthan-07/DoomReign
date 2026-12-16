"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";

export function useLenis() {
  const ref = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
      lerp: 0.1,
    });
    ref.current = lenis;
    (window as unknown as Record<string, unknown>).__doomLenis = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      ref.current = null;
    };
  }, []);

  return ref;
}

export function scrollToProgress(progress: number): void {
  const docH = document.documentElement.scrollHeight - window.innerHeight;
  const targetY = Math.max(0, Math.min(docH, docH * progress));
  const lenis = (window as unknown as { __doomLenis?: Lenis }).__doomLenis;
  if (lenis) {
    lenis.scrollTo(targetY, { duration: 1.35 });
  } else {
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }
}

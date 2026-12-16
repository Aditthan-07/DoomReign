"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { audioEngine } from "@/lib/audioEngine";
import { useLenis } from "@/lib/useLenis";
import { useExperience } from "@/lib/store";
import { signals } from "@/lib/signals";
import { getVideoEl, scrubEl } from "@/lib/videos";
import { VIDEO, SCROLL, TIMELINE_UNITS } from "@/lib/constants";

import CinematicCanvas from "@/components/webgl/CinematicCanvas";
import VideoLayer from "@/components/overlays/VideoLayer";
import FlashOverlay from "@/components/overlays/FlashOverlay";
import CinematicText from "@/components/overlays/CinematicText";
import ScrollCue from "@/components/ui/ScrollCue";
import SiteHeader from "@/components/ui/SiteHeader";
import HeroOverlay from "@/components/ui/HeroOverlay";

const T = {
  introEnd: 1.15,
  marvelStart: 1.15,
  marvelEnd: 3.45,
  voidDelayStart: 3.7,
  voidRise: 4.45,
  portalStart: 4.55,
  heroEnter: 5.4,
  videoStart: 8.65,
  videoEnd: 11.2,
  total: TIMELINE_UNITS,
};

export default function Experience() {
  const [mounted, setMounted] = useState(false);
  useLenis();
  const trackRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const builtRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = audioRef.current;
    audioEngine.attachElement(el, (playing) => {
      useExperience.getState().setAudioPlaying(playing);
    });

    const onAudioPlaying = () => useExperience.getState().setAudioPlaying(true);
    const onAudioPause = () => useExperience.getState().setAudioPlaying(false);
    el?.addEventListener("playing", onAudioPlaying);
    el?.addEventListener("pause", onAudioPause);

    // Attempt immediate autoplay for environments/webviews that permit it
    audioEngine.playFromGesture(false);

    const onMove = (e: PointerEvent) => {
      signals.mtx = (e.clientX / window.innerWidth) * 2 - 1;
      signals.mty = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let started = false;
    const onGesture = (ev: Event) => {
      if (!started) {
        started = true;
        useExperience.getState().start();
      }
      if (ev.type === "keydown" && (ev as KeyboardEvent).key.toLowerCase() === "m") {
        const nextMute = !audioEngine.isMuted();
        audioEngine.setMuted(nextMute);
        useExperience.getState().setMuted(nextMute);
        return;
      }
      if (!audioEngine.isPlaying() && !audioEngine.isMuted()) {
        const isActivation =
          ev.type === "pointerdown" ||
          ev.type === "pointerup" ||
          ev.type === "mousedown" ||
          ev.type === "click" ||
          ev.type === "keydown" ||
          ev.type === "touchstart" ||
          ev.type === "touchend";
        audioEngine.playFromGesture(isActivation);
        useExperience.getState().setMuted(false);
      }
    };

    const evs = [
      "pointerdown",
      "pointerup",
      "mousedown",
      "click",
      "keydown",
      "touchstart",
      "touchend",
      "wheel",
      "scroll",
    ] as const;
    evs.forEach((e) => window.addEventListener(e, onGesture, { passive: true, capture: true }));

    const rm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (rm?.matches) useExperience.getState().setReduceMotion(true);

    return () => {
      el?.removeEventListener("playing", onAudioPlaying);
      el?.removeEventListener("pause", onAudioPause);
      window.removeEventListener("pointermove", onMove);
      evs.forEach((e) => window.removeEventListener(e, onGesture, { capture: true }));
      audioEngine.dispose();
    };
  }, []);

  useEffect(() => {
    if (!mounted || builtRef.current || !trackRef.current) return;
    builtRef.current = true;
    useExperience.getState().setPhase("intro");

    const heroThreshold = T.heroEnter / T.total;

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: trackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          signals.scroll = self.progress;
          const marvel = getVideoEl("marvel");
          const hero = getVideoEl("hero");
          if (marvel) {
            marvel.style.opacity = signals.marvelOp.toFixed(3);
            if (signals.marvelOp > 0.002) scrubEl(marvel, signals.marvelT);
          }
          if (hero) {
            hero.style.opacity = signals.heroOp.toFixed(3);
            if (signals.heroOp > 0.002) scrubEl(hero, signals.heroT);
          }
          const next = self.progress >= heroThreshold ? "hero" : "intro";
          if (useExperience.getState().phase !== next) {
            useExperience.getState().setPhase(next);
          }
        },
      },
    });

    // Opening Emerald Void 1 -> fades cleanly into Marvel Studios intro
    tl.to(signals, { energy: 0.9, duration: 0.95 }, 0);
    tl.to(signals, { voidOp: 0, duration: 0.35 }, T.marvelStart - 0.15);
    tl.fromTo(signals, { marvelOp: 0 }, { marvelOp: 1, duration: 0.35 }, T.marvelStart - 0.15);
    tl.to(signals, { energy: 0.22, duration: 0.45 }, T.marvelStart + 0.15);
    tl.to(signals, { marvelT: VIDEO.marvelDur, duration: T.marvelEnd - (T.marvelStart + 0.2) }, T.marvelStart + 0.2);

    // Marvel Studios fades out cleanly into a dark pause (delay before second Void)
    tl.to(signals, { marvelOp: 0, duration: 0.25 }, T.marvelEnd);
    tl.to(signals, { energy: 0.05, duration: 0.3 }, T.marvelEnd);

    // After the delay, the second Emerald Void & swirling portal emerge cleanly
    tl.to(signals, { voidOp: 1, duration: 0.7, ease: "power1.out" }, T.voidRise);
    tl.to(signals, { energy: 0.72, duration: 0.65 }, T.voidRise);
    tl.to(signals, { portal: 1, duration: 0.85, ease: "power1.in" }, T.portalStart);
    tl.to(signals, { dolly: 1, duration: 0.9 }, T.portalStart);
    tl.to(signals, { header: 1, duration: 0.7 }, T.heroEnter);
    tl.to(signals, { portal: 0, duration: 0.8, ease: "power1.out" }, T.heroEnter + 0.1);
    tl.to(signals, { dolly: 0, duration: 0.85 }, T.heroEnter + 0.1);

    // Original story statements play in the second Void -> Doom reveal video
    tl.to(signals, { energy: 0.35, duration: 0.8 }, T.heroEnter + 0.4);
    tl.to(signals, { voidOp: 0, duration: 0.4 }, T.videoStart - 0.1);
    tl.to(signals, { heroOp: 1, duration: 0.35, ease: "power2.out" }, T.videoStart);
    tl.to(signals, { energy: 0.15, duration: 0.6 }, T.videoStart);
    tl.to(signals, { heroT: VIDEO.heroDur, duration: T.videoEnd - T.videoStart }, T.videoStart);
    tl.to(signals, { energy: 0.13, duration: 0.8 }, T.videoEnd);

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      builtRef.current = false;
    };
  }, [mounted]);

  const marvelVh = SCROLL.introAtmos + SCROLL.marvelScrub + SCROLL.voidDelay + SCROLL.transition;
  const heroVh = SCROLL.heroText + SCROLL.heroScrub + SCROLL.heroOutro;

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/doom-theme.mp3"
        autoPlay
        loop
        preload="auto"
        playsInline
      />

      <div className="stage">
        <VideoLayer />
        {mounted && <CinematicCanvas />}
        <FlashOverlay />
        <CinematicText />
        <div className="cinema-matte-top" aria-hidden />
        <div className="cinema-matte-bottom" aria-hidden />
      </div>

      <SiteHeader />
      <HeroOverlay />
      <ScrollCue />

      <div className="scroll-track" ref={trackRef} aria-hidden>
        <section style={{ height: `${marvelVh}vh` }} aria-label="Intro" />
        <section style={{ height: `${heroVh}vh` }} aria-label="Hero" />
      </div>
    </>
  );
}

"use client";

import { create } from "zustand";
import type { Phase } from "./constants";

interface ExperienceState {
  phase: Phase;
  started: boolean;
  muted: boolean;
  audioPlaying: boolean;
  reduceMotion: boolean;
  activeOrbitSlug: string | null;
  setPhase: (phase: Phase) => void;
  start: () => void;
  setMuted: (muted: boolean) => void;
  setAudioPlaying: (playing: boolean) => void;
  toggleMute: () => void;
  setReduceMotion: (val: boolean) => void;
  setActiveOrbitSlug: (slug: string | null) => void;
}

export const useExperience = create<ExperienceState>((set) => ({
  phase: "intro",
  started: false,
  muted: false,
  audioPlaying: false,
  reduceMotion: false,
  activeOrbitSlug: null,
  setPhase: (phase) => set({ phase }),
  start: () => set({ started: true }),
  setMuted: (muted) => set({ muted }),
  setAudioPlaying: (audioPlaying) => set({ audioPlaying }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  setReduceMotion: (reduceMotion) => set({ reduceMotion }),
  setActiveOrbitSlug: (activeOrbitSlug) => set({ activeOrbitSlug }),
}));

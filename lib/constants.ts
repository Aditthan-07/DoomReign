/**
 * DOOMREIGN — global design + scroll-timeline constants.
 * Scroll position scrubs both sequences frame-by-frame up to "THE END BEGINS".
 */

export const COLORS = {
  black: "#000000",
  graphite: "#07090b",
  ink: "#04140f",
  green: "#00ff9c",
  greenDeep: "#00b473",
  greenDark: "#083b2a",
  emerald: "#12855b",
  mint: "#9dffd6",
  core: "#e6fff4",
  white: "#eafff6",
  silver: "#aebbb5",
} as const;

export const HEX = {
  green: 0x00ff9c,
  greenDeep: 0x00b473,
  greenDark: 0x083b2a,
  emerald: 0x12855b,
  mint: 0x9dffd6,
  core: 0xe6fff4,
} as const;

export const ASSETS = {
  marvelVideo: "/videos/prelude-sequence.mp4",
  marvelPoster: "/videos/prelude-poster.jpg",
  heroVideo: "/videos/doom-reveal.mp4",
  heroPoster: "/videos/doom-reveal-poster.jpg",
} as const;

export const VIDEO = {
  marvelDur: 5.35,
  heroDur: 10.67,
} as const;

export const SCROLL = {
  introAtmos: 115,  // Section 1 — Void 1 ("WORLDS ARE COLLIDING")
  marvelScrub: 230, // Section 1 — Marvel Studios intro fullscreen (no overlapping text)
  voidDelay: 110,   // Clean dark delay after Marvel fades before second Void emerges
  transition: 85,   // Second Emerald Void blooms + portal opens
  heroText: 320,    // Second Void — original story statements up to Doom
  heroScrub: 260,   // Hero — Doom reveal video appears fullscreen + scrubs
  heroOutro: 80,    // Hero settle & hold cleanly on "THE END BEGINS"
} as const;

export const SCROLL_VH_TOTAL = Object.values(SCROLL).reduce((a, b) => a + b, 0);
export const TIMELINE_UNITS = SCROLL_VH_TOTAL / 100;

export type Phase = "loading" | "intro" | "hero";

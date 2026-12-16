# DoomReign — Interactive 3D Scroll Experience

> **Work in Progress:** Just started building this *Avengers: Doomsday*-inspired 3D WebGL experience — currently showcasing the Emerald-to-Void opening sequence up to **"THE END BEGINS"**, with the rest of the build planned after watching the movie.

## Architecture & Visual Pipeline

- **Emerald-to-Void Shaders:** Custom GLSL shaders built on React Three Fiber and Three.js (`VoidHorizon`, `VolumetricFog`, `Portal`), paired with GPU `ParticleField` systems, fractal `Lightning`, and kinetic `Sparks`.
- **Scroll Choreography:** Driven by GSAP ScrollTrigger + Lenis smooth scrolling across a 12-unit timeline:
  1. Opening Emerald Void (`WORLDS ARE COLLIDING`)
  2. Fullscreen prelude sequence with dark pause delay
  3. Second Emerald Void emergence (`INTO THE EMERALD VOID`)
  4. Narrative beats (`THE MULTIVERSE IS BREAKING` → `AVENGERS FIGHT TO SAVE THE UNIVERSE` → `DOOM IS COMING` → `ONLY LEGENDS REMAIN`)
  5. Frame-scrubbed reveal ending cleanly on **`THE END BEGINS`**
- **Audio Engine:** Normalized soundtrack playback (`public/audio/doom-theme.mp3`) with synchronous user-gesture unlocking and Web Audio API fallback.

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **3D / Shaders:** Three.js, `@react-three/fiber`, `@react-three/drei`, custom GLSL
- **Motion & Scroll:** GSAP ScrollTrigger, Lenis, CSS Modules
- **Testing & CI:** Vitest, Testing Library, ESLint, TypeScript, GitHub Actions

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome or Edge. Click once anywhere on the viewport (if browser autoplay requires a gesture) and scroll through the sequence.

### Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## License

MIT — © 2026 Aditthan J K

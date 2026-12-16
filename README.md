# DoomReign — Interactive 3D Scroll Experience

> **Work in Progress:** Just started building this *Avengers: Doomsday*-inspired 3D WebGL experience — currently focused on the Emerald-to-Void opening sequence up to **"THE END BEGINS"**, with the full project planned after watching the movie.

Built with **Next.js 16**, **React 19**, **Three.js / React Three Fiber**, custom **GLSL shaders** (`VoidHorizon`, `VolumetricFog`, `Portal`, `Lightning`, `Sparks`), **GSAP ScrollTrigger**, **Lenis** smooth scroll, frame-scrubbed fullscreen video layers, and synchronized soundtrack playback (`public/audio/doom-theme.mp3`).

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome or Edge. Click once anywhere on the viewport (if browser autoplay requires a gesture) and scroll through the sequence.

### Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Acknowledgments

- Visual and architectural inspiration from [`gireeshkumarreddy/AVENGERS-DOOMSDAY-`](https://github.com/gireeshkumarreddy/AVENGERS-DOOMSDAY-), reimagined with an Emerald-to-Void gravitational shader aesthetic and trimmed opening sequence.

## License

MIT — © 2026 Aditthan J K

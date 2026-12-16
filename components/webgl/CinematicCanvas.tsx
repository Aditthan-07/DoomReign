"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr } from "@react-three/drei";
import { useExperience } from "@/lib/store";
import { emitStrike } from "@/lib/signals";
import CameraRig from "./CameraRig";
import Lightning from "./Lightning";
import ParticleField from "./ParticleField";
import Portal from "./Portal";
import SceneDriver from "./SceneDriver";
import Sparks from "./Sparks";
import VoidHorizon from "./VoidHorizon";
import VolumetricFog from "./VolumetricFog";

/**
 * Transparent WebGL atmosphere compositing an Emerald-to-Void gravitational
 * horizon, nebula haze, lightning, and embers cleanly over fullscreen videos.
 */
export default function CinematicCanvas() {
  const reduceMotion = useExperience((s) => s.reduceMotion);

  return (
    <div
      className="canvas-layer"
      onClick={(e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = -((e.clientY / window.innerHeight) * 2 - 1);
        emitStrike({ x: nx, y: ny, power: 0.9, mega: false });
      }}
    >
      <Canvas
        dpr={reduceMotion ? 1 : [1, 1.5]}
        camera={{ position: [0, 0, 6], fov: 45, near: 0.1, far: 120 }}
        gl={{
          antialias: false,
          alpha: true,
          stencil: false,
          depth: true,
          premultipliedAlpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl, scene }) => {
          gl.setClearColor(0x000000, 0);
          scene.background = null;
        }}
      >
        <Suspense fallback={null}>
          <SceneDriver />
          <CameraRig />
          <VoidHorizon />
          <ParticleField
            mode="dust"
            count={reduceMotion ? 1200 : 5200}
            colorA="#00ff9c"
            colorB="#9dffd6"
            size={4.5}
            spread={[38, 22, 18]}
            drift={1}
            mouseStrength={1.2}
          />
          <VolumetricFog />
          <ParticleField
            mode="ember"
            count={reduceMotion ? 400 : 1400}
            colorA="#12b877"
            colorB="#d7ffef"
            size={5.8}
            spread={[26, 20, 9]}
            rise={1.5}
            drift={0.6}
            mouseStrength={0.5}
            opacity={0.88}
          />
          <Lightning />
          <Sparks />
          <Portal />
          <AdaptiveDpr pixelated />
        </Suspense>
      </Canvas>
    </div>
  );
}

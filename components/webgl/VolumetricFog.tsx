"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLSL_FBM, GLSL_SIMPLEX } from "@/lib/glsl";
import { signals } from "@/lib/signals";

type LayerCfg = {
  z: number;
  w: number;
  h: number;
  scale: number;
  speed: number;
  opacity: number;
  color: string;
  color2: string;
  seed: number;
};

const LAYERS: LayerCfg[] = [
  { z: -7, w: 46, h: 28, scale: 2.1, speed: 0.5, opacity: 0.18, color: "#063a27", color2: "#0e6b47", seed: 0.0 },
  { z: -4, w: 38, h: 24, scale: 2.6, speed: 0.85, opacity: 0.15, color: "#0a5236", color2: "#18a06e", seed: 3.1 },
  { z: -1.5, w: 30, h: 19, scale: 3.2, speed: 1.2, opacity: 0.12, color: "#0a6b45", color2: "#2bd694", seed: 6.2 },
];

export default function VolumetricFog() {
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);

  const configs = useMemo(
    () =>
      LAYERS.map((cfg, i) => ({
        key: i,
        cfg,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0 },
          uFlash: { value: 0 },
          uCollapse: { value: 0 },
          uOpacity: { value: cfg.opacity },
          uScale: { value: cfg.scale },
          uSpeed: { value: cfg.speed },
          uSeed: { value: cfg.seed },
          uColor: { value: new THREE.Color(cfg.color) },
          uColor2: { value: new THREE.Color(cfg.color2) },
        },
      })),
    []
  );

  useEffect(() => {
    const mats = matRefs.current;
    return () => {
      mats.forEach((m) => m?.dispose());
    };
  }, []);

  useFrame(() => {
    for (let i = 0; i < configs.length; i++) {
      const m = matRefs.current[i];
      if (!m?.uniforms) continue;
      m.uniforms.uTime.value = signals.time;
      m.uniforms.uEnergy.value = signals.energy;
      m.uniforms.uFlash.value = signals.flash;
      m.uniforms.uCollapse.value = signals.collapse;
    }
  });

  return (
    <group>
      {configs.map(({ key, cfg, uniforms }) => (
        <mesh key={key} position={[0, 0, cfg.z]} renderOrder={2}>
          <planeGeometry args={[cfg.w, cfg.h, 1, 1]} />
          <shaderMaterial
            ref={(el) => {
              matRefs.current[key] = el;
            }}
            transparent
            depthWrite={false}
            depthTest={false}
            blending={THREE.AdditiveBlending}
            uniforms={uniforms}
            vertexShader={/* glsl */ `
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={/* glsl */ `
              precision highp float;
              varying vec2 vUv;
              uniform float uTime, uEnergy, uFlash, uCollapse, uOpacity, uScale, uSpeed, uSeed;
              uniform vec3 uColor, uColor2;
              ${GLSL_SIMPLEX}
              ${GLSL_FBM}
              void main() {
                vec2 uv = vUv;
                float t = uTime * 0.06 * uSpeed;
                vec3 p = vec3(uv * uScale, uSeed + t);
                p.x += t * 0.6;
                float n = fbm(p) * 0.5 + 0.5;
                float wisp = pow(n, 1.5);
                vec2 c = uv - 0.5;
                float fall = smoothstep(0.6, 0.08, length(c));
                float bright = 0.11 + uEnergy * 0.42 + uFlash * 0.55 + uCollapse * 0.32;
                vec3 col = mix(uColor, uColor2, n) * bright;
                float a = max(0.0, wisp * fall * uOpacity * (0.4 + uEnergy * 0.32 + uFlash * 0.5));
                gl_FragColor = vec4(col, a);
              }
            `}
          />
        </mesh>
      ))}
    </group>
  );
}

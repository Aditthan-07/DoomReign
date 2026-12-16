"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLSL_FBM, GLSL_SIMPLEX } from "@/lib/glsl";
import { signals } from "@/lib/signals";

/**
 * Smooth radial Emerald-Green-to-Void gravitational event horizon.
 * No sharp lines or polygonal grids — pure liquid emerald aurora fading
 * seamlessly into deep black void around an abyssal core.
 */
export default function VoidHorizon() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uFlash: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uVisibility: { value: 1 },
    }),
    []
  );

  useFrame(() => {
    const videoCover = Math.min(1, signals.marvelOp * 1.15 + signals.heroOp * 1.15);
    const vis = Math.max(0, 1 - videoCover) * Math.max(0, Math.min(1, signals.voidOp));

    if (matRef.current) {
      matRef.current.uniforms.uTime.value = signals.time;
      matRef.current.uniforms.uEnergy.value = signals.energy;
      matRef.current.uniforms.uFlash.value = signals.flash;
      (matRef.current.uniforms.uMouse.value as THREE.Vector2).set(signals.mx, signals.my);
      matRef.current.uniforms.uVisibility.value = vis;
    }
  });

  return (
    <mesh position={[0, 0, -5.2]} renderOrder={1}>
      <planeGeometry args={[28, 16, 1, 1]} />
      <shaderMaterial
        ref={matRef}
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
          uniform float uTime, uEnergy, uFlash, uVisibility;
          uniform vec2 uMouse;
          ${GLSL_SIMPLEX}
          ${GLSL_FBM}

          void main() {
            if (uVisibility < 0.01) discard;
            vec2 uv = (vUv - 0.5) * vec2(1.78, 1.0);
            vec2 p = uv - uMouse * 0.06;
            float r = length(p);
            float ang = atan(p.y, p.x);

            // Organic fluid orbital FBM waves radiating from deep emerald into black void
            float swirl = ang * 2.0 - uTime * 0.22 + (1.0 - smoothstep(0.0, 0.9, r)) * 1.8;
            float wave = fbm(vec3(cos(swirl) * r * 3.0, sin(swirl) * r * 3.0, uTime * 0.14));

            float ring = exp(-pow((r - (0.38 + wave * 0.055)) * 7.2, 2.0));
            float outerWash = smoothstep(0.95, 0.25, r) * (0.35 + 0.65 * (wave * 0.5 + 0.5));
            float abyssCore = smoothstep(0.18, 0.36, r);

            vec3 voidBlack = vec3(0.0, 0.01, 0.006);
            vec3 emeraldDeep = vec3(0.02, 0.32, 0.19);
            vec3 emeraldBright = vec3(0.0, 1.0, 0.61);
            vec3 mintPeak = vec3(0.62, 1.0, 0.84);

            vec3 col = mix(voidBlack, emeraldDeep, outerWash * 0.9);
            col = mix(col, emeraldBright, ring * (0.48 + uEnergy * 0.45));
            col += mintPeak * ring * uFlash * 0.65;

            float glowPower = 0.38 + uEnergy * 0.55 + uFlash * 0.6;
            float alpha = clamp((outerWash * 0.36 + ring * 0.52) * abyssCore * glowPower * uVisibility, 0.0, 0.85);
            if (alpha < 0.004) discard;
            gl_FragColor = vec4(col * alpha, alpha);
          }
        `}
      />
    </mesh>
  );
}

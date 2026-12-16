"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLSL_SIMPLEX } from "@/lib/glsl";
import { signals } from "@/lib/signals";

interface ParticleFieldProps {
  mode: "dust" | "ember";
  count: number;
  size: number;
  spread: [number, number, number];
  drift?: number;
  rise?: number;
  mouseStrength?: number;
  opacity?: number;
  colorA: string;
  colorB: string;
}

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export default function ParticleField({
  mode,
  count,
  size,
  spread,
  drift = 1,
  rise = 0,
  mouseStrength = 0.6,
  opacity = 0.85,
  colorA,
  colorB,
}: ParticleFieldProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const [sx, sy, sz] = spread;

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const scales = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const offset = mode === "ember" ? 10000 : 0;
      const rx = deterministicRand(i * 5 + 1 + offset);
      const ry = deterministicRand(i * 5 + 2 + offset);
      const rz = deterministicRand(i * 5 + 3 + offset);
      const rs = deterministicRand(i * 5 + 4 + offset);
      const rc = deterministicRand(i * 5 + 5 + offset);

      positions[i * 3] = (rx - 0.5) * sx;
      positions[i * 3 + 1] = (ry - 0.5) * sy;
      positions[i * 3 + 2] = mode === "ember" ? rz * sz - sz * 0.15 : (rz - 0.5) * sz - 2.0;
      seeds[i] = rs;
      scales[i] = 0.35 + Math.pow(rc, 1.8) * 1.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    return geo;
  }, [count, mode, sx, sy, sz]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uMouseRange: { value: new THREE.Vector2(sx * 0.42, sy * 0.42) },
      uEnergy: { value: 0 },
      uReveal: { value: 0 },
      uSize: { value: size },
      uPixelRatio: { value: 1 },
      uOpacity: { value: opacity },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uDrift: { value: drift },
      uRise: { value: rise },
      uSpreadY: { value: sy },
      uMouseStrength: { value: mouseStrength },
    }),
    [colorA, colorB, drift, mouseStrength, opacity, rise, size, sx, sy]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, dt) => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = signals.time;
    (mat.uniforms.uMouse.value as THREE.Vector2).set(signals.mx, signals.my);
    mat.uniforms.uEnergy.value = signals.energy;
    mat.uniforms.uPixelRatio.value = Math.min(2, state.gl.getPixelRatio());
    mat.uniforms.uReveal.value = Math.min(1, mat.uniforms.uReveal.value + Math.min(dt, 0.05) * 0.9);
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={mode === "ember" ? 5 : 1}>
      <shaderMaterial
        ref={materialRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          attribute float aSeed;
          attribute float aScale;
          uniform float uTime, uEnergy, uReveal, uSize, uPixelRatio, uDrift, uRise, uSpreadY, uMouseStrength;
          uniform vec2 uMouse, uMouseRange;
          varying float vAlpha;
          varying float vMix;
          ${GLSL_SIMPLEX}

          void main() {
            vec3 p = position;
            if (uRise > 0.001) {
              float range = uSpreadY + 6.0;
              p.y = mod(position.y + uTime * uRise * (0.5 + aScale) + aSeed * 40.0, range) - range * 0.5;
            }
            float t = uTime * 0.12 * uDrift;
            vec3 np = p * 0.05 + vec3(aSeed * 12.0, t, t * 0.7);
            vec3 disp = vec3(snoise(np), snoise(np + 19.1), snoise(np + 7.3));
            p += disp * (1.1 + uEnergy * 0.6);

            vec2 m = uMouse * uMouseRange;
            vec2 d = p.xy - m;
            float dist = length(d);
            float infl = smoothstep(5.0, 0.0, dist);
            p.xy += normalize(d + 1e-4) * infl * uMouseStrength * (0.7 + 0.3 * sin(uTime * 2.0 + aSeed * 6.28));

            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;

            float depth = max(0.3, -mv.z);
            float sizeAtten = clamp(9.0 / depth, 0.3, 7.0);
            gl_PointSize = uSize * aScale * uPixelRatio * sizeAtten * (0.75 + uEnergy * 0.4);

            float twinkle = 0.6 + 0.4 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 30.0);
            float near = smoothstep(0.2, 2.2, depth);
            float far = smoothstep(42.0, 12.0, depth);
            vAlpha = twinkle * uReveal * near * far * (0.9 + uEnergy * 0.45);
            vMix = aSeed;
          }
        `}
        fragmentShader={/* glsl */ `
          precision highp float;
          uniform vec3 uColorA, uColorB;
          uniform float uOpacity;
          varying float vAlpha;
          varying float vMix;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float mask = smoothstep(0.5, 0.0, d);
            float core = smoothstep(0.16, 0.0, d);
            vec3 col = mix(uColorA, uColorB, vMix) + core * 0.9;
            float a = mask * vAlpha * uOpacity;
            if (a < 0.003) discard;
            gl_FragColor = vec4(col, a);
          }
        `}
      />
    </points>
  );
}

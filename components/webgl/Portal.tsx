"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLSL_FBM, GLSL_SIMPLEX } from "@/lib/glsl";
import { signals } from "@/lib/signals";

/**
 * Swirling polar-coordinate emerald rift that scales forward as signals.portal
 * approaches 1 (diving the viewer straight through the rift).
 */
export default function Portal() {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpen: { value: 0 },
      uDive: { value: 0 },
      uColorDeep: { value: new THREE.Color("#06120d") },
      uColorMid: { value: new THREE.Color("#0aa76a") },
      uColorBright: { value: new THREE.Color("#7dffc4") },
    }),
    []
  );

  useFrame(() => {
    const m = meshRef.current;
    const mat = matRef.current;
    if (!m || !mat) return;
    const portal = signals.portal;
    m.visible = portal > 0.001;
    if (!m.visible) return;

    mat.uniforms.uTime.value = signals.time;
    mat.uniforms.uOpen.value = THREE.MathUtils.clamp(portal / 0.14, 0, 1);
    mat.uniforms.uDive.value = THREE.MathUtils.smoothstep(portal, 0.55, 1.0);
    m.scale.setScalar(0.25 + Math.pow(portal, 2.3) * 16.0);
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -1.0]} renderOrder={4} visible={false}>
      <planeGeometry args={[6, 6, 1, 1]} />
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
          uniform float uTime, uOpen, uDive;
          uniform vec3 uColorDeep, uColorMid, uColorBright;
          ${GLSL_SIMPLEX}
          ${GLSL_FBM}
          void main() {
            vec2 c = vUv - 0.5;
            float r = length(c) * 2.0;
            float ang = atan(c.y, c.x);

            float swirl = ang * 3.0 + (1.0 - r) * 6.0 - uTime * 1.6;
            vec3 sp = vec3(cos(swirl) * r * 2.2, sin(swirl) * r * 2.2, uTime * 0.35);
            float fil = fbm(sp) * 0.5 + 0.5;
            fil = pow(fil, 1.6);

            float rimFade = smoothstep(1.02, 0.45, r);
            float ring = smoothstep(0.17, 0.0, abs(r - 0.54)) * 1.6;
            float eye = smoothstep(0.34, 0.0, r);
            float body = fil * rimFade * (1.0 - eye * 0.7);

            vec3 col = mix(uColorDeep, uColorMid, body);
            col = mix(col, uColorBright, ring + body * 0.35);

            float flash = smoothstep(0.55, 0.0, r) * uDive;
            col += flash * vec3(1.0);

            float alpha = (ring + body + flash) * rimFade * uOpen;
            if (alpha < 0.004) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `}
      />
    </mesh>
  );
}

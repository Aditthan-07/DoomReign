"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { onCue, onStrike } from "@/lib/signals";

const HALF_W = 5.4;
const HALF_H = 3.1;
const COUNT = 1200;

function seeded(n: number): number {
  const x = Math.sin(n * 17.31 + 31.7) * 43758.5453;
  return x - Math.floor(x);
}

export default function Sparks() {
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const vel = useRef(new Float32Array(COUNT * 3));
  const life = useRef(new Float32Array(COUNT));
  const maxLife = useRef(new Float32Array(COUNT));
  const cursor = useRef(0);

  const geometry = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const aLife = new Float32Array(COUNT);
    const aSeed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3 + 1] = -9999;
      aSeed[i] = seeded(i + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aLife", new THREE.BufferAttribute(aLife, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uPixelRatio: { value: 1 },
      uColorHot: { value: new THREE.Color("#eafff2") },
      uColorCool: { value: new THREE.Color("#00ff9c") },
    }),
    []
  );

  useEffect(() => {
    const burst = (x: number, y: number, power: number, big = false) => {
      const pts = pointsRef.current;
      if (!pts) return;
      const pos = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
      const parr = pos.array as Float32Array;
      const n = big ? 280 : Math.floor(36 + power * 70);
      const wx = x * HALF_W;
      const wy = y * HALF_H;
      for (let k = 0; k < n; k++) {
        const i = cursor.current % COUNT;
        cursor.current += 1;
        const speed = (big ? 6 : 3) * (0.3 + Math.random());
        const ang = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.5) * Math.PI;
        const ce = Math.cos(elev);
        vel.current[i * 3] = Math.cos(ang) * ce * speed;
        vel.current[i * 3 + 1] = Math.sin(elev) * speed + 1.2;
        vel.current[i * 3 + 2] = Math.sin(ang) * ce * speed * 0.6;
        parr[i * 3] = wx + (Math.random() - 0.5) * 0.3;
        parr[i * 3 + 1] = wy + (Math.random() - 0.5) * 0.3;
        parr[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
        const lf = (big ? 1.4 : 0.7) * (0.5 + Math.random() * 0.8);
        life.current[i] = lf;
        maxLife.current[i] = lf;
      }
      pos.needsUpdate = true;
    };

    const off1 = onStrike((d) => burst(d.x, d.y, d.power, d.mega));
    const off2 = onCue("detonate", () => burst(0, 0.05, 1, true));
    return () => {
      off1();
      off2();
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, dt) => {
    const pts = pointsRef.current;
    const mat = matRef.current;
    if (!pts || !mat) return;

    const d = Math.min(dt, 1 / 20);
    const pos = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const parr = pos.array as Float32Array;
    const aLife = pts.geometry.getAttribute("aLife") as THREE.BufferAttribute;
    const larr = aLife.array as Float32Array;
    const v = vel.current;
    let dirty = false;

    for (let i = 0; i < COUNT; i++) {
      if (life.current[i] <= 0) {
        if (larr[i] !== 0) {
          larr[i] = 0;
          dirty = true;
        }
        continue;
      }
      life.current[i] -= d;
      v[i * 3 + 1] -= 7.5 * d;
      const drag = Math.exp(-d * 1.7);
      v[i * 3] *= drag;
      v[i * 3 + 1] *= drag;
      v[i * 3 + 2] *= drag;
      parr[i * 3] += v[i * 3] * d;
      parr[i * 3 + 1] += v[i * 3 + 1] * d;
      parr[i * 3 + 2] += v[i * 3 + 2] * d;
      larr[i] = Math.max(0, life.current[i] / maxLife.current[i]);
      dirty = true;
    }

    if (dirty) {
      pos.needsUpdate = true;
      aLife.needsUpdate = true;
    }
    mat.uniforms.uPixelRatio.value = Math.min(2, state.gl.getPixelRatio());
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false} renderOrder={7}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          attribute float aLife;
          attribute float aSeed;
          uniform float uPixelRatio;
          varying float vLife;
          void main() {
            vLife = aLife;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            float depth = max(0.8, -mv.z);
            gl_PointSize = (2.2 + aSeed * 7.0) * aLife * uPixelRatio * clamp(24.0 / depth, 0.4, 2.6);
          }
        `}
        fragmentShader={/* glsl */ `
          precision highp float;
          uniform vec3 uColorHot, uColorCool;
          varying float vLife;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float mask = smoothstep(0.5, 0.0, d);
            vec3 col = mix(uColorCool, uColorHot, smoothstep(0.3, 1.0, vLife));
            float a = mask * vLife;
            if (a < 0.004) discard;
            gl_FragColor = vec4(col, a);
          }
        `}
      />
    </points>
  );
}

"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { onStrike, signals, type StrikeDetail } from "@/lib/signals";

const HALF_W = 5.4;
const HALF_H = 3.1;
const MAX_VERTS = 900;

interface BoltState {
  life: number;
  ttl: number;
}

function fractalPath(a: THREE.Vector3, b: THREE.Vector3, iters: number, amp: number) {
  let pts = [a.clone(), b.clone()];
  for (let it = 0; it < iters; it++) {
    const next: THREE.Vector3[] = [];
    const a2 = amp * Math.pow(0.55, it);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const dir = p1.clone().sub(p0);
      const perp = new THREE.Vector3(-dir.y, dir.x, 0).normalize();
      mid.add(perp.multiplyScalar((Math.random() - 0.5) * a2));
      mid.z += (Math.random() - 0.5) * a2 * 0.4;
      next.push(p0, mid);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

function buildStrike(detail: StrikeDetail): Float32Array {
  const verts: number[] = [];
  const push = (pts: THREE.Vector3[]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      verts.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    }
  };

  const root = new THREE.Vector3(detail.x * HALF_W, detail.y * HALF_H, (Math.random() - 0.5) * 2);
  const spread = detail.mega ? 1.9 : 1.0;

  const arteries = detail.mega ? 5 : 2 + Math.floor(Math.random() * 2);
  const mains: THREE.Vector3[][] = [];
  for (let m = 0; m < arteries; m++) {
    const ang = Math.random() * Math.PI * 2;
    const len = (2.6 + Math.random() * 4.2) * spread;
    const end = new THREE.Vector3(
      root.x + Math.cos(ang) * len,
      root.y + Math.sin(ang) * len - (detail.mega ? 0 : 1.2),
      root.z + (Math.random() - 0.5) * 2
    );
    const path = fractalPath(root, end, 6, 1.5 * spread);
    mains.push(path);
    push(path);
  }

  const branchCount = detail.mega ? 26 : 6 + Math.floor(Math.random() * 6);
  for (let b = 0; b < branchCount; b++) {
    const main = mains[Math.floor(Math.random() * mains.length)];
    const start = main[Math.floor(Math.random() * main.length)].clone();
    const ang = Math.random() * Math.PI * 2;
    const len = (0.6 + Math.random() * 1.8) * spread;
    const end = new THREE.Vector3(
      start.x + Math.cos(ang) * len,
      start.y + Math.sin(ang) * len,
      start.z + (Math.random() - 0.5) * 1.5
    );
    push(fractalPath(start, end, 4, 0.8 * spread));
    if (verts.length / 6 > MAX_VERTS) break;
  }

  const arr = new Float32Array(MAX_VERTS * 6);
  arr.set(verts.slice(0, MAX_VERTS * 6));
  return arr;
}

export default function Lightning() {
  const segRefs = useRef<(THREE.LineSegments | null)[]>([]);
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const statesRef = useRef<BoltState[]>(
    Array.from({ length: 7 }, () => ({ life: 0, ttl: 1 }))
  );
  const cursorRef = useRef(0);

  const boltConfigs = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_VERTS * 6), 3));
        geo.setDrawRange(0, 0);
        return {
          key: i,
          geo,
          uniforms: {
            uOpacity: { value: 0 },
            uColor: { value: new THREE.Color("#a8ffcf") },
          },
        };
      }),
    []
  );

  useEffect(() => {
    return () => {
      boltConfigs.forEach((b) => b.geo.dispose());
    };
  }, [boltConfigs]);

  useEffect(() => {
    return onStrike((detail) => {
      const idx = cursorRef.current % boltConfigs.length;
      cursorRef.current += 1;

      const seg = segRefs.current[idx];
      const mat = matRefs.current[idx];
      const st = statesRef.current[idx];
      if (!seg || !mat || !st) return;

      const arr = buildStrike(detail);
      const attr = seg.geometry.getAttribute("position") as THREE.BufferAttribute;
      (attr.array as Float32Array).set(arr);
      attr.needsUpdate = true;

      let used = MAX_VERTS * 6;
      for (let i = arr.length - 3; i >= 0; i -= 3) {
        if (arr[i] !== 0 || arr[i + 1] !== 0 || arr[i + 2] !== 0) {
          used = i + 3;
          break;
        }
      }
      seg.geometry.setDrawRange(0, used / 3);
      (mat.uniforms.uColor.value as THREE.Color).set(detail.mega ? "#eafff5" : "#a8ffcf");
      st.life = 1;
      st.ttl = detail.mega ? 0.5 : 0.16 + Math.random() * 0.12;
    });
  }, [boltConfigs]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 1 / 20);
    for (let i = 0; i < boltConfigs.length; i++) {
      const mat = matRefs.current[i];
      const st = statesRef.current[i];
      if (!mat || !st) continue;
      if (st.life <= 0) {
        if (mat.uniforms.uOpacity.value !== 0) mat.uniforms.uOpacity.value = 0;
        continue;
      }
      st.life -= d / st.ttl;
      const flick = 0.35 + 0.65 * Math.abs(Math.sin(signals.time * 90 + st.ttl * 30));
      mat.uniforms.uOpacity.value = Math.max(0, st.life) * flick * 1.6;
    }
  });

  return (
    <group>
      {boltConfigs.map((b, i) => (
        <lineSegments
          key={b.key}
          ref={(el) => {
            segRefs.current[i] = el;
          }}
          geometry={b.geo}
          frustumCulled={false}
          renderOrder={6}
        >
          <shaderMaterial
            ref={(el) => {
              matRefs.current[i] = el;
            }}
            transparent
            depthWrite={false}
            depthTest={false}
            blending={THREE.AdditiveBlending}
            uniforms={b.uniforms}
            vertexShader={/* glsl */ `
              void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
            `}
            fragmentShader={/* glsl */ `
              uniform float uOpacity;
              uniform vec3 uColor;
              void main() { gl_FragColor = vec4(uColor, uOpacity); }
            `}
          />
        </lineSegments>
      ))}
    </group>
  );
}

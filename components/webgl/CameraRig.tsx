"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { signals } from "@/lib/signals";

const target = new THREE.Vector3();

export default function CameraRig() {
  useFrame((state) => {
    const cam = state.camera;
    const t = signals.time;
    const shake = signals.shake;

    const sx = (Math.sin(t * 54.0) + Math.sin(t * 97.3)) * 0.5 * shake * 0.4;
    const sy = (Math.cos(t * 61.0) + Math.sin(t * 88.7)) * 0.5 * shake * 0.4;

    const tx = signals.mx * 0.7 + sx;
    const ty = signals.my * 0.5 + sy;
    const tz = 6 - signals.dolly * 1.7;

    cam.position.x += (tx - cam.position.x) * 0.06;
    cam.position.y += (ty - cam.position.y) * 0.06;
    cam.position.z += (tz - cam.position.z) * 0.07;

    target.set(signals.mx * -0.22, signals.my * -0.16, 0);
    cam.lookAt(target);

    const roll = shake * Math.sin(t * 40.0) * 0.03;
    cam.rotateZ(roll);
  });

  return null;
}

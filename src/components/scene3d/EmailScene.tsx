"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import type { SceneTier } from "@/lib/scene3d/capabilities";

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources(tier: SceneTier) {
  const bodyGeometry = new THREE.BoxGeometry(1.2, 0.8, 0.06);
  // Flap: a triangle hanging from its hinge edge (y = 0), pointing down.
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.6, 0);
  flapShape.lineTo(0.6, 0);
  flapShape.lineTo(0, -0.46);
  flapShape.closePath();
  const flapGeometry = new THREE.ShapeGeometry(flapShape);
  // Paper plane: a flattened 3-sided cone, tip rotated to point along +X so
  // rotation.z can steer it along its flight path.
  const planeGeometry = new THREE.ConeGeometry(0.13, 0.55, 3);
  planeGeometry.rotateZ(-Math.PI / 2);
  planeGeometry.scale(1, 1, 0.35);
  const ringGeometry = new THREE.TorusGeometry(0.34, 0.03, 8, tier === "full" ? 40 : 20);
  const coreGeometry = new THREE.SphereGeometry(0.11, tier === "full" ? 16 : 8, tier === "full" ? 16 : 8);

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: "#150f24",
    emissive: "#6d3fc7",
    emissiveIntensity: 0.35,
    metalness: 0.3,
    roughness: 0.35,
    transparent: true,
  });
  const flapMaterial = new THREE.MeshStandardMaterial({
    color: "#1c1433",
    emissive: "#9b6cf0",
    emissiveIntensity: 0.5,
    metalness: 0.3,
    roughness: 0.3,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const planeMaterial = new THREE.MeshStandardMaterial({
    color: "#f3eefc",
    emissive: "#9b6cf0",
    emissiveIntensity: 0.6,
    metalness: 0.1,
    roughness: 0.4,
    transparent: true,
  });
  const linkMaterial = new THREE.MeshStandardMaterial({
    color: "#d9b872",
    emissive: "#d9b872",
    emissiveIntensity: 0.2,
    metalness: 0.6,
    roughness: 0.3,
    transparent: true,
  });

  return {
    bodyGeometry,
    flapGeometry,
    planeGeometry,
    ringGeometry,
    coreGeometry,
    bodyMaterial,
    flapMaterial,
    planeMaterial,
    linkMaterial,
  };
}

function disposeResources(res: Resources) {
  res.bodyGeometry.dispose();
  res.flapGeometry.dispose();
  res.planeGeometry.dispose();
  res.ringGeometry.dispose();
  res.coreGeometry.dispose();
  res.bodyMaterial.dispose();
  res.flapMaterial.dispose();
  res.planeMaterial.dispose();
  res.linkMaterial.dispose();
}

const smooth = THREE.MathUtils.smoothstep;
const clamp01 = (v: number) => THREE.MathUtils.clamp(v, 0, 1);

/**
 * Emails chapter (docs/REDESIGN_BRIEF.md "3D layer", object 3): an envelope
 * that opens and sends a paper plane; a payment link glows on return.
 * Driven by getProgress("email"), written by EmailChapter.tsx's existing
 * pinned ScrollTrigger — no scroll listener here. Every value is a pure
 * function of progress (no easing state), so a scroll jump straight past the
 * chapter can never leave anything frozen mid-fade.
 */
export default function EmailScene({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
  const planeRef = useRef<THREE.Mesh>(null);
  const linkRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = getProgress("email");
    const { width: vw, height: vh } = state.viewport;

    // Sit in the top-right, clear of the chapter's heading (left) and the
    // email panel (right-center); scale with the viewport so it survives
    // a 390px phone.
    const narrow = vw < vh;
    const s = THREE.MathUtils.clamp(vw / 9.9, 0.5, 1);
    group.scale.setScalar(s);
    group.position.set(vw * (narrow ? 0.3 : 0.27), vh * (narrow ? 0.34 : 0.3), 0);

    // On a phone there's no free space: the scene sits behind the heading,
    // so it's dimmed to an ambient accent rather than competing with text.
    const chapter = smooth(t, 0, 0.05) * (1 - smooth(t, 0.95, 1)) * (narrow ? 0.4 : 1);
    const open = smooth(t, 0.42, 0.56);
    const fly = clamp01((t - 0.55) / 0.22);
    const ret = smooth(t, 0.72, 0.85);

    res.bodyMaterial.opacity = chapter;
    res.flapMaterial.opacity = chapter;
    if (flapRef.current) flapRef.current.rotation.x = open * Math.PI * 0.92;

    // Plane leaves the opened envelope, arcs left across the top of the
    // screen and fades out as it goes.
    const plane = planeRef.current;
    if (plane) {
      const travel = vw * 0.34;
      const x = -fly * travel / s;
      const y = (Math.sin(fly * Math.PI) * 0.9 - fly * 0.5) ;
      const dx = -travel / s;
      const dy = Math.cos(fly * Math.PI) * 0.9 * Math.PI - 0.5;
      plane.position.set(x, 0.1 + y, 0.1);
      plane.rotation.z = Math.atan2(dy, dx);
      plane.visible = fly > 0 && fly < 1;
      res.planeMaterial.opacity = chapter * (1 - smooth(fly, 0.75, 1));
    }

    // Payment link comes back: a gold ring + core rising into place, then
    // pulsing while it's the live element of the chapter.
    const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 3);
    const inPulse = ret > 0.99 && t < 0.98;
    res.linkMaterial.opacity = chapter * ret;
    res.linkMaterial.emissiveIntensity = 0.3 + ret * 0.7 + (inPulse ? pulse * 0.5 : 0);
    if (linkRef.current) {
      // Beside the envelope (not below it: the email panel covers that area).
      linkRef.current.position.x = narrow ? -1.35 : 1.45;
      linkRef.current.position.y = -0.4 + ret * 0.35;
      linkRef.current.rotation.z = state.clock.elapsedTime * 0.4 * ret;
    }
    if (lightRef.current) lightRef.current.intensity = chapter * ret * (4 + (inPulse ? pulse * 3 : 0));

    // frameloop="demand": everything above is a pure function of scroll
    // progress except the pulse, so only self-invalidate while it's visible.
    if (inPulse) invalidate();
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={res.bodyGeometry} material={res.bodyMaterial} />
      <group ref={flapRef} position={[0, 0.4, 0.035]}>
        <mesh geometry={res.flapGeometry} material={res.flapMaterial} />
      </group>
      <mesh ref={planeRef} geometry={res.planeGeometry} material={res.planeMaterial} visible={false} />
      <group ref={linkRef} position={[1.45, -0.4, 0.05]}>
        <mesh geometry={res.ringGeometry} material={res.linkMaterial} />
        <mesh geometry={res.coreGeometry} material={res.linkMaterial} />
        {tier === "full" && <pointLight ref={lightRef} color="#d9b872" distance={5} decay={2} intensity={0} />}
      </group>
    </group>
  );
}

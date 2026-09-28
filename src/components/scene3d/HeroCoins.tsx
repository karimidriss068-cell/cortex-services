"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import type { SceneTier } from "@/lib/scene3d/capabilities";

const COIN_COUNT = 10;
const PARTICLE_COUNT = 90;

// Deterministic PRNG (client-only component, just needs a stable seed
// across re-renders of the same session, not cross-server-client parity).
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

type Resources = ReturnType<typeof buildResources>;

// Everything here is built once per mount and mutated every frame inside
// useFrame (opacity fades, particle positions, …), which runs outside
// React's render cycle. That mutation is only safe on values React treats
// as an explicit escape hatch — a ref — not on a useMemo result, which the
// project's react-hooks/immutability rule (correctly) refuses to let this
// file reassign. So every mutable three.js object here is built once into
// a single ref via lazy init, instead of one useMemo per object.
function buildResources(tier: SceneTier) {
  const coinCount = tier === "full" ? COIN_COUNT : Math.round(COIN_COUNT * 0.6);
  const particleCount = tier === "full" ? PARTICLE_COUNT : Math.round(PARTICLE_COUNT * 0.5);

  const coinRand = seededRandom(7);
  const coinLayout = Array.from({ length: coinCount }, (_, i) => ({
    position: [2.6 + (coinRand() - 0.5) * 0.4, -1.5 + i * 0.16, (coinRand() - 0.5) * 0.4] as [
      number,
      number,
      number,
    ],
    rotation: [Math.PI / 2, coinRand() * Math.PI, 0] as [number, number, number],
  }));

  const sheetLayout = Array.from({ length: 3 }, (_, i) => ({
    position: [2.2 + i * 0.18, 0.4 + i * 0.12, -0.3 - i * 0.1] as [number, number, number],
    rotation: [((-15 + i * 6) * Math.PI) / 180, ((10 - i * 8) * Math.PI) / 180, ((i - 1) * 4 * Math.PI) / 180] as [
      number,
      number,
      number,
    ],
  }));

  // Each particle's outward direction/speed and resting (pre-burst)
  // position, computed once — useFrame only displaces along that fixed
  // direction by the current scroll progress.
  const particleRand = seededRandom(21);
  const dirs = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);
  const base = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const theta = particleRand() * Math.PI * 2;
    const phi = Math.acos(particleRand() * 2 - 1);
    dirs[i * 3] = Math.sin(phi) * Math.cos(theta);
    dirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta);
    dirs[i * 3 + 2] = Math.cos(phi);
    speeds[i] = 0.6 + particleRand() * 1.2;
    base[i * 3] = 2.4 + (particleRand() - 0.5) * 0.6;
    base[i * 3 + 1] = -0.8 + (particleRand() - 0.5) * 1.8;
    base[i * 3 + 2] = (particleRand() - 0.5) * 0.6;
  }
  const positions = base.slice();

  const coinGeometry = new THREE.CylinderGeometry(0.32, 0.32, 0.05, tier === "full" ? 24 : 12);
  const sheetGeometry = new THREE.BoxGeometry(0.9, 1.2, 0.02);
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const goldMaterial = new THREE.MeshStandardMaterial({
    color: "#d9b872",
    emissive: "#7a5a24",
    emissiveIntensity: 0.35,
    metalness: 0.7,
    roughness: 0.35,
    transparent: true,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: "#150f24",
    emissive: "#9b6cf0",
    emissiveIntensity: 0.4,
    metalness: 0.2,
    roughness: 0.2,
    transparent: true,
  });
  const particleMaterial = new THREE.PointsMaterial({
    color: "#d9b872",
    size: 0.05,
    transparent: true,
    opacity: 0,
    sizeAttenuation: true,
    depthWrite: false,
  });

  return {
    coinCount,
    particleCount,
    coinLayout,
    sheetLayout,
    dirs,
    speeds,
    base,
    positions,
    coinGeometry,
    sheetGeometry,
    particleGeometry,
    goldMaterial,
    glassMaterial,
    particleMaterial,
    dummy: new THREE.Object3D(),
  };
}

function disposeResources(res: Resources) {
  res.coinGeometry.dispose();
  res.sheetGeometry.dispose();
  res.particleGeometry.dispose();
  res.goldMaterial.dispose();
  res.glassMaterial.dispose();
  res.particleMaterial.dispose();
}

/**
 * Hero chapter (docs/REDESIGN_BRIEF.md "3D layer", object 1): a floating
 * coin stack + a few invoice sheets that dissolve into particles as the
 * hero scrolls away. Driven by getProgress("hero"), written by Hero.tsx's
 * existing dissolve ScrollTrigger — no second scroll listener here.
 */
export default function HeroCoins({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const coinsGroupRef = useRef<THREE.Group>(null);
  const sheetsGroupRef = useRef<THREE.Group>(null);
  const instRef = useRef<THREE.InstancedMesh>(null);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  // Instanced coin transforms are static — set once, not per frame, via
  // the ref callback so it happens synchronously at mount (before
  // anything, including R3F's own auto-render-on-mount, can compute a
  // bounding sphere or draw from the default identity matrices). Also
  // calls invalidate() as a second guarantee, and disables frustum
  // culling: an InstancedMesh's aggregate bounding sphere can otherwise
  // get cached from whichever matrices existed at the first computation.
  const setCoinRef = (mesh: THREE.InstancedMesh | null) => {
    instRef.current = mesh;
    if (!mesh) return;
    mesh.frustumCulled = false;
    res.coinLayout.forEach((coin, i) => {
      res.dummy.position.set(...coin.position);
      res.dummy.rotation.set(...coin.rotation);
      res.dummy.updateMatrix();
      mesh.setMatrixAt(i, res.dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    invalidate();
  };

  useFrame((state) => {
    if (!groupRef.current) return;
    // 0 = hero fully in view, 1 = scrolled past.
    const p = getProgress("hero");

    const solidOpacity = THREE.MathUtils.clamp(1 - p * 1.4, 0, 1);
    res.goldMaterial.opacity = solidOpacity;
    res.glassMaterial.opacity = solidOpacity;

    // A gentle in-place bob, not a spin: rotating this group would swing
    // the whole cluster around the scene's origin (which is nowhere near
    // the coins themselves), sending them careening across the screen
    // instead of rotating in place.
    if (coinsGroupRef.current) coinsGroupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.03;
    if (sheetsGroupRef.current) {
      sheetsGroupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.04;
    }

    const burst = THREE.MathUtils.clamp((p - 0.15) / 0.6, 0, 1);
    res.particleMaterial.opacity = burst * 0.85;
    if (burst > 0) {
      const { positions, base, dirs, speeds, particleCount } = res;
      for (let i = 0; i < particleCount; i++) {
        const d = burst * speeds[i] * 1.6;
        positions[i * 3] = base[i * 3] + dirs[i * 3] * d;
        positions[i * 3 + 1] = base[i * 3 + 1] + dirs[i * 3 + 1] * d + burst * 0.5;
        positions[i * 3 + 2] = base[i * 3 + 2] + dirs[i * 3 + 2] * d;
      }
      res.particleGeometry.attributes.position.needsUpdate = true;
    }

    // frameloop="demand" only renders on invalidate() — the idle coin
    // rotation/sheet bob and the particle burst are continuous-over-time
    // motion, not scroll-driven, so they need to keep requesting the next
    // frame themselves. Stops the instant nothing here is still visible or
    // moving, rather than running a free background loop.
    if (solidOpacity > 0.001 || (burst > 0 && burst < 1)) invalidate();
  });

  return (
    <group ref={groupRef}>
      <group ref={coinsGroupRef}>
        <instancedMesh ref={setCoinRef} args={[res.coinGeometry, res.goldMaterial, res.coinCount]}>
          <meshBasicMaterial attach="material" color="red" toneMapped={false} />
        </instancedMesh>
      </group>
      <group ref={sheetsGroupRef}>
        {res.sheetLayout.map((sheet, i) => (
          <mesh
            key={i}
            position={sheet.position}
            rotation={sheet.rotation}
            geometry={res.sheetGeometry}
            material={res.glassMaterial}
          />
        ))}
      </group>
      <points geometry={res.particleGeometry} material={res.particleMaterial} />
    </group>
  );
}

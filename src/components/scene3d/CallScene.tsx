"use client";

import { Component, Suspense, useEffect, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import type { SceneTier } from "@/lib/scene3d/capabilities";

const MODEL_URL = "/models/calls-phone.glb";
// Draco decoder is self-hosted (copied from three/examples/jsm/libs/draco/gltf)
// rather than drei's default gstatic CDN, so the 3D layer has no third-party
// runtime dependency.
const DRACO_PATH = "/draco/";

// Module scope: starts the fetch as soon as the lazy 3D chunk loads, which
// only happens for clients that pass the capability check (Scene3D.tsx).
useGLTF.preload(MODEL_URL, DRACO_PATH);

// Longest side of the normalized model, in world units (the envelope in
// EmailScene.tsx is 1.2 wide, for scale).
const MODEL_SIZE = 1.5;

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources(source: THREE.Object3D) {
  // clone(true) shares geometry/materials with useGLTF's cache; materials
  // are then cloned so the scroll-driven opacity/emissive writes below never
  // touch the cached asset. Geometry and textures stay shared (read-only).
  const model = source.clone(true);
  const materials: THREE.MeshStandardMaterial[] = [];
  const cloned = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const swap = (m: THREE.Material) => {
      let copy = cloned.get(m);
      if (!copy) {
        copy = (m as THREE.MeshStandardMaterial).clone();
        copy.transparent = true;
        cloned.set(m, copy);
        materials.push(copy);
      }
      return copy;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });

  // Normalize whatever scale/origin the image-to-3D export came with:
  // centre on the origin and fit the longest side to MODEL_SIZE.
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const fit = MODEL_SIZE / Math.max(size.x, size.y, size.z, 1e-6);
  model.scale.setScalar(fit);
  model.position.copy(center).multiplyScalar(-fit);

  const baseEmissive = materials.map((m) => m.emissiveIntensity);
  return { model, materials, baseEmissive };
}

function disposeResources(res: Resources) {
  res.materials.forEach((m) => m.dispose());
}

const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function PhoneModel({ tier }: { tier: SceneTier }) {
  const { scene } = useGLTF(MODEL_URL, DRACO_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(scene);
  const res = resourcesRef.current;

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    // The model arrives after the rest of the scene; draw it once in case
    // the page is already parked inside the chapter.
    invalidate();
    return () => disposeResources(res);
  }, [res, invalidate]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = getProgress("call");
    const { width: vw, height: vh } = state.viewport;

    // Desktop: lower-centre, under the gutter between the call card (left)
    // and the SMS panel (right) and below both. Phone: the cards stack and
    // fill the screen, so it sits top-right behind the heading instead.
    // Scales with the viewport like EmailScene.tsx.
    const narrow = vw < vh;
    const s = THREE.MathUtils.clamp(vw / 9.9, 0.5, 1);

    // Chapter beats (CallsSmsChapter.tsx timeline, 4.5 units long):
    // dialing 0–0.18, live call 0.18–0.55, SMS phone in at ~0.31,
    // summary from ~0.57.
    const appear = smooth(t, 0.01, 0.14);
    const chapter = appear * (1 - smooth(t, 0.95, 1)) * (narrow ? 0.4 : 1);
    const live = smooth(t, 0.16, 0.22) * (1 - smooth(t, 0.52, 0.58));
    const settle = smooth(t, 0.55, 0.75);

    // Clock-driven "ringing" pulse, amplitude gated by the (pure) live
    // window — so a scroll jump out of the window zeroes it immediately.
    const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 5);
    const inPulse = live > 0.001 && chapter > 0.001;
    const buzz = inPulse ? Math.sin(state.clock.elapsedTime * 22) * 0.035 * live : 0;

    group.scale.setScalar(s * lerp(0.7, 1, appear) * (1 + (inPulse ? pulse * 0.04 * live : 0)));
    group.position.set(
      vw * (narrow ? 0.3 : 0.03),
      vh * (narrow ? 0.26 : -0.37) + (1 - appear) * -0.4,
      narrow ? -1 : -0.5,
    );
    // Turns from three-quarter view to face the viewer through the call,
    // then settles into a slight resting tilt for the summary.
    group.rotation.set(
      lerp(0.2, -0.08, settle),
      lerp(-0.9, 0, smooth(t, 0, 0.45)) + lerp(0, 0.22, settle),
      buzz + lerp(0.12, 0, smooth(t, 0, 0.3)),
    );
    group.visible = chapter > 0.001;

    res.materials.forEach((m, i) => {
      m.opacity = chapter;
      // Opaque once fully faded in: avoids transparent-sort artefacts on a
      // closed mesh while it's the focus of the chapter.
      m.depthWrite = chapter > 0.99;
      m.emissiveIntensity = res.baseEmissive[i] * (1 + live * (0.6 + (inPulse ? pulse * 0.8 : 0)) + settle * 0.3);
    });
    if (lightRef.current) lightRef.current.intensity = chapter * (live * (2 + (inPulse ? pulse * 3 : 0)) + settle * 2.5);

    // frameloop="demand": everything above is a pure function of scroll
    // progress except the pulse/buzz, so only self-invalidate while it runs.
    if (inPulse) invalidate();
  });

  return (
    <group ref={groupRef} visible={false}>
      <primitive object={res.model} />
      {tier === "full" && <pointLight ref={lightRef} position={[0.6, 0.4, 1.2]} color="#d9b872" distance={5} decay={2} intensity={0} />}
    </group>
  );
}

// A failed GLB fetch/decode must not take the rest of the 3D layer (or the
// page) down with it — the chapter works fine without the phone.
class ModelErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Calls & SMS chapter (docs/REDESIGN_BRIEF.md "3D layer", object 4): a
 * phone that fades in while dialing, rings/pulses through the live call and
 * settles into a resting pose for the summary. Driven by getProgress("call"),
 * written by CallsSmsChapter.tsx's existing pinned ScrollTrigger — no scroll
 * listener here. Every value is a pure function of progress (the pulse only
 * adds a clock-driven wobble whose amplitude is itself a function of
 * progress), so a scroll jump straight past the chapter can never leave
 * anything frozen mid-fade.
 */
export default function CallScene({ tier }: { tier: SceneTier }) {
  // Local Suspense: useGLTF suspends while the model streams in, and without
  // this boundary the whole Canvas (hero coins, orb, envelope) would suspend
  // with it.
  return (
    <ModelErrorBoundary>
      <Suspense fallback={null}>
        <PhoneModel tier={tier} />
      </Suspense>
    </ModelErrorBoundary>
  );
}

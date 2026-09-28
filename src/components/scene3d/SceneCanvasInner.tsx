"use client";

import { useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneTier } from "@/lib/scene3d/capabilities";
import { subscribeProgress } from "@/lib/scene3d/store";
import HeroCoins from "./HeroCoins";
import OrchestratorOrb from "./OrchestratorOrb";

// frameloop="demand" means R3F only renders when something calls
// invalidate() — this is what wires that up to the 2D chapters' scroll
// progress without giving the Canvas its own ScrollTrigger/scroll listener.
function ProgressInvalidator() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const unsubscribe = subscribeProgress(invalidate);
    return () => {
      unsubscribe();
    };
  }, [invalidate]);
  return null;
}

// "demand" already skips idle frames, but a backgrounded tab shouldn't even
// keep the GL context primed for the next invalidate() — stop the loop
// outright while hidden, matching the "pause when the tab is hidden" rule.
function VisibilityGate() {
  const set = useThree((state) => state.set);
  useEffect(() => {
    const onVisibility = () => set({ frameloop: document.hidden ? "never" : "demand" });
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [set]);
  return null;
}

// TEMP debug: minimal isolated instancing test.
function MinimalInstanceTest() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  return (
    <instancedMesh
      ref={(mesh) => {
        ref.current = mesh;
        if (!mesh) return;
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 3; i++) {
          dummy.position.set(i * 1.5 - 1.5, 0, 0);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.frustumCulled = false;
        invalidate();
      }}
      args={[new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: "lime", toneMapped: false }), 3]}
    />
  );
}

export default function SceneCanvasInner({ tier, dpr }: { tier: SceneTier; dpr: number }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        frameloop="always"
        dpr={dpr}
        gl={{
          antialias: tier === "full",
          alpha: false,
          powerPreference: "low-power",
          preserveDrawingBuffer: true,
        }}
        camera={{ position: [0, 0, 9], fov: 38 }}
      >
        <ProgressInvalidator />
        <VisibilityGate />
        <color attach="background" args={["red"]} />
        <ambientLight intensity={0.35} color="#9b6cf0" />
        <pointLight position={[4, 3, 6]} intensity={24} color="#d9b872" distance={20} decay={2} />
        <pointLight position={[-5, -2, 4]} intensity={16} color="#6d3fc7" distance={22} decay={2} />
        <MinimalInstanceTest />
        <HeroCoins tier={tier} />
        <OrchestratorOrb tier={tier} />
      </Canvas>
    </div>
  );
}

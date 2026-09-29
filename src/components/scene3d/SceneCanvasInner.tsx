"use client";

import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import type { SceneTier } from "@/lib/scene3d/capabilities";
import { subscribeProgress } from "@/lib/scene3d/store";
import HeroCoins from "./HeroCoins";
import OrchestratorOrb from "./OrchestratorOrb";
import EmailScene from "./EmailScene";
import CallScene from "./CallScene";
import MoneyFlowScene from "./MoneyFlowScene";
import StatsScene from "./StatsScene";
import BusinessCardsScene from "./BusinessCardsScene";
import FinalCtaScene from "./FinalCtaScene";
import IndustryScene from "./IndustryScene";
import HowItWorksScene from "./HowItWorksScene";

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
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const onVisibility = () => {
      set({ frameloop: document.hidden ? "never" : "demand" });
      // Progress may have changed while backgrounded (e.g. bfcache restore
      // after navigating away and back); force one render on return so the
      // canvas doesn't sit on a stale frame until the next scroll tick.
      if (!document.hidden) invalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [set, invalidate]);
  return null;
}

export type SceneVariant = "home" | "industries" | "how-it-works";

// Each page mounts its own canvas with only its own scenes (Scene3D.tsx).
function HomeScenes({ tier }: { tier: SceneTier }) {
  return (
    <>
      <HeroCoins tier={tier} />
      <OrchestratorOrb tier={tier} />
      <EmailScene tier={tier} />
      <CallScene tier={tier} />
      <MoneyFlowScene tier={tier} />
      <StatsScene tier={tier} />
      <BusinessCardsScene tier={tier} />
      <FinalCtaScene tier={tier} />
    </>
  );
}

export default function SceneCanvasInner({ tier, dpr, variant }: { tier: SceneTier; dpr: number; variant: SceneVariant }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        frameloop="demand"
        dpr={dpr}
        gl={{ antialias: tier === "full", alpha: true, powerPreference: "low-power" }}
        camera={{ position: [0, 0, 9], fov: 38 }}
      >
        <ProgressInvalidator />
        <VisibilityGate />
        <ambientLight intensity={0.35} color="#9b6cf0" />
        <pointLight position={[4, 3, 6]} intensity={24} color="#d9b872" distance={20} decay={2} />
        <pointLight position={[-5, -2, 4]} intensity={16} color="#6d3fc7" distance={22} decay={2} />
        {variant === "home" && <HomeScenes tier={tier} />}
        {variant === "industries" && <IndustryScene tier={tier} />}
        {variant === "how-it-works" && <HowItWorksScene tier={tier} />}
      </Canvas>
    </div>
  );
}

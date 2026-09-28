"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { computeSceneCapability, type SceneTier } from "@/lib/scene3d/capabilities";

// The chunk holding three/@react-three/fiber/drei is only ever requested
// when a capable client actually renders SceneCanvasInner below — a
// reduced-motion or no-WebGL visitor never fetches it. next/dynamic with
// ssr:false keeps it out of the server bundle entirely.
const SceneCanvasInner = dynamic(() => import("./SceneCanvasInner"), { ssr: false });

/**
 * Persistent 3D layer, currently mounted once at the top of the homepage
 * (src/app/page.tsx) rather than the root layout — it was global there
 * previously, which leaked the homepage's "hero visible" default progress
 * onto every other page. Only homepage chapters write to the progress
 * store it reads (src/lib/scene3d/store.ts), so it stays scoped there
 * until other pages' chapters (e.g. /how-it-works, /industries per the
 * brief) get their own progress keys. Mounted first in DOM so later,
 * opaquely-backed sections paint over it. See "3D layer" in
 * docs/REDESIGN_BRIEF.md for the full contract.
 */
export default function Scene3D() {
  const [capability, setCapability] = useState<{ tier: SceneTier; dpr: number } | null>(null);

  useEffect(() => {
    // Deliberately not a lazy useState initializer: that would run this
    // browser-only probe during the very first client render, before
    // hydration reconciles against the (always-null) server output, and
    // produce a hydration mismatch. Deferring to an effect keeps the first
    // client render identical to the server's, then upgrades after mount —
    // the standard pattern for client-only feature detection.
    const cap = computeSceneCapability();
    if (cap.enabled) setCapability({ tier: cap.tier, dpr: cap.dpr });
  }, []);

  if (!capability) return null;
  return <SceneCanvasInner tier={capability.tier} dpr={capability.dpr} />;
}

"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { computeSceneCapability, type SceneTier } from "@/lib/scene3d/capabilities";
import { resetScene3dState } from "@/lib/scene3d/store";
import type { SceneVariant } from "./SceneCanvasInner";

// The chunk holding three/@react-three/fiber/drei is only ever requested
// when a capable client actually renders SceneCanvasInner below — a
// reduced-motion or no-WebGL visitor never fetches it. next/dynamic with
// ssr:false keeps it out of the server bundle entirely.
const SceneCanvasInner = dynamic(() => import("./SceneCanvasInner"), { ssr: false });

/**
 * Persistent 3D layer, mounted per page — never in the root layout. It was
 * global there once, which leaked the homepage's "hero visible" default
 * progress onto every other page. Each page that has 3D mounts its own
 * instance with its own `variant` (src/app/page.tsx: "home",
 * src/app/industries/page.tsx: "industries"), so a page only ever renders
 * its own scenes. Unmounting resets the shared progress store, so nothing
 * one page wrote survives a client-side navigation into another (or back).
 * Mounted first in DOM so later, opaquely-backed sections paint over it.
 * See "3D layer" in docs/REDESIGN_BRIEF.md for the full contract.
 */
export default function Scene3D({ variant }: { variant: SceneVariant }) {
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
    return () => resetScene3dState();
  }, []);

  if (!capability) return null;
  return <SceneCanvasInner tier={capability.tier} dpr={capability.dpr} variant={variant} />;
}

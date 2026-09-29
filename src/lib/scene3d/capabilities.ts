export type SceneTier = "full" | "lite";
export type SceneCapability = { enabled: boolean; tier: SceneTier; dpr: number };

// Extend the DOM lib's Navigator locally rather than adding a project-wide
// `dom.iterable`/experimental lib entry just for this one optional field.
type NavigatorWithMemory = Navigator & { deviceMemory?: number };

/**
 * Client-only, synchronous capability probe for the persistent 3D layer.
 * Disabled entirely (no Canvas mounted, no chunk fetched) under
 * prefers-reduced-motion or when WebGL can't be created — the 2D content
 * already rendered for every chapter is the fallback in both cases, per
 * REDESIGN_BRIEF.md's "3D layer" performance budget.
 */
export function computeSceneCapability(): SceneCapability {
  if (typeof window === "undefined") return { enabled: false, tier: "lite", dpr: 1 };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return { enabled: false, tier: "lite", dpr: 1 };
  }

  let hasWebGL = false;
  try {
    const canvas = document.createElement("canvas");
    hasWebGL = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    hasWebGL = false;
  }
  if (!hasWebGL) return { enabled: false, tier: "lite", dpr: 1 };

  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const narrow = window.matchMedia("(max-width: 767px)").matches;
  const deviceMemory = (navigator as NavigatorWithMemory).deviceMemory;
  const lowMemory = typeof deviceMemory === "number" && deviceMemory <= 4;
  const lite = coarsePointer || narrow || lowMemory;

  return {
    enabled: true,
    tier: lite ? "lite" : "full",
    dpr: Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.5),
  };
}

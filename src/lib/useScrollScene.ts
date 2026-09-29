"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";
import { gsap } from "@/lib/gsap";

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The one way the homepage sets up scroll-tied animation.
 *
 * - Under `prefers-reduced-motion` it does nothing at all: no tweens, no
 *   ScrollTriggers, no pins. Components must therefore render their
 *   *finished* state in markup (all nodes lit, chart drawn, final numbers)
 *   and let `build` rewind it to the start state when motion is allowed.
 *   `npm run audit` verifies this at runtime (see "Reduced motion" in the
 *   report).
 * - Everything `build` creates runs inside a `gsap.context` scoped to the
 *   section, so unmount reverts every tween and ScrollTrigger in one call.
 * - `build` runs once after mount. It's an effect event, so re-renders
 *   (e.g. a toast changing) never tear the scene down and rebuild it.
 */
export function useScrollScene<T extends HTMLElement>(
  scope: RefObject<T | null>,
  build: (el: T) => void | (() => void)
) {
  const onBuild = useEffectEvent(build);

  useEffect(() => {
    const el = scope.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => onBuild(el), el);
    return () => ctx.revert();
  }, [scope]);
}

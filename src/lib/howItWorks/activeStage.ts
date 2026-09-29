// Which /how-it-works stage is active (0-based) — the single source of
// truth for the sticky device mockup and the progress rail. Plain module
// state + subscribe rather than React state, for the same reason as
// src/lib/scene3d/store.ts: listeners write straight to the DOM, so
// switching stages never re-renders the page.
//
// Written by StageSequence.tsx from an IntersectionObserver, not a
// ScrollTrigger: this is page state rather than scroll-tied motion, so it
// must keep working under prefers-reduced-motion, where the site creates no
// ScrollTriggers at all (checked by `npm run audit`).

let active = 0;
const listeners = new Set<(stage: number) => void>();

export function setActiveStage(stage: number) {
  if (stage === active) return;
  active = stage;
  listeners.forEach((listener) => listener(stage));
}

export function getActiveStage() {
  return active;
}

export function subscribeActiveStage(listener: (stage: number) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

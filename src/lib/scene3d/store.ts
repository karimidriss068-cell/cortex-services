// Tiny cross-cutting channel between the 2D scroll chapters and the
// persistent 3D layer. Chapters that already have a scrubbed ScrollTrigger
// (Hero, AgentOrchestra, …) call setChapterProgress from their existing
// onUpdate — no second scroll listener is created for the 3D layer, per
// the "3D layer" section of docs/REDESIGN_BRIEF.md.
//
// Plain module state + subscribe, not React state: this is read inside
// react-three-fiber's useFrame (which runs outside React's render cycle)
// and must never trigger a React re-render of the 2D page.

export type ChapterKey = "hero" | "orchestrator" | "email" | "call" | "moneyFlow" | "stats";

const progress: Record<ChapterKey, number> = {
  hero: 0,
  orchestrator: 0,
  email: 0,
  call: 0,
  moneyFlow: 0,
  stats: 0,
};

const listeners = new Set<() => void>();

export function setChapterProgress(key: ChapterKey, value: number) {
  if (progress[key] === value) return;
  progress[key] = value;
  listeners.forEach((listener) => listener());
}

export function getProgress(key: ChapterKey) {
  return progress[key];
}

/** Called once from inside the Canvas to invalidate a demand-frameloop render whenever any chapter's progress changes. */
export function subscribeProgress(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

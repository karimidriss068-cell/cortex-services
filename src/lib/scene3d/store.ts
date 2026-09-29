// Tiny cross-cutting channel between the 2D scroll chapters and the
// persistent 3D layer. Chapters that already have a scrubbed ScrollTrigger
// (Hero, AgentOrchestra, …) call setChapterProgress from their existing
// onUpdate — no second scroll listener is created for the 3D layer, per
// the "3D layer" section of docs/REDESIGN_BRIEF.md.
//
// Plain module state + subscribe, not React state: this is read inside
// react-three-fiber's useFrame (which runs outside React's render cycle)
// and must never trigger a React re-render of the 2D page.

// "business" is a 0/1 in-view flag, not a scrub: BusinessCards isn't pinned.
// "businessScroll" is the progress of that same in-view trigger (section top
// at 90% of the viewport → section bottom at 10%), which is how the 3D layer
// knows where the scrolling cards are on screen without a scroll listener.
// "finalCta" / "finalCtaScroll" are the same pair for FinalCta.tsx.
export type ChapterKey =
  | "hero"
  | "orchestrator"
  | "email"
  | "call"
  | "moneyFlow"
  | "stats"
  | "business"
  | "businessScroll"
  | "finalCta"
  | "finalCtaScroll";

const progress: Record<ChapterKey, number> = {
  hero: 0,
  orchestrator: 0,
  email: 0,
  call: 0,
  moneyFlow: 0,
  stats: 0,
  business: 0,
  businessScroll: 0,
  finalCta: 0,
  finalCtaScroll: 0,
};

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function setChapterProgress(key: ChapterKey, value: number) {
  if (progress[key] === value) return;
  progress[key] = value;
  notify();
}

export function getProgress(key: ChapterKey) {
  return progress[key];
}

// Per-card pointer offset for the Built for Business props: -1..1 from the
// card's centre on each axis (y down), 0,0 = resting. Same plain-module
// pattern as progress; a change invalidates the demand-frameloop canvas.
const cardPointers = [0, 1, 2].map(() => ({ x: 0, y: 0 }));

export function setCardPointer(index: number, x: number, y: number) {
  const p = cardPointers[index];
  if (!p || (p.x === x && p.y === y)) return;
  p.x = x;
  p.y = y;
  notify();
}

export function getCardPointer(index: number): Readonly<{ x: number; y: number }> {
  return cardPointers[index] ?? { x: 0, y: 0 };
}

/** Called once from inside the Canvas to invalidate a demand-frameloop render whenever any chapter's progress (or a card pointer) changes. */
export function subscribeProgress(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

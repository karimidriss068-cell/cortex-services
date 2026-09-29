import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

  // Read-only hook for scripts/audit.mjs: lets the reduced-motion check
  // assert that no scroll-tied animation was created. Not used by the app.
  (window as Window & { __kortexMotion?: unknown }).__kortexMotion = {
    scrollTriggers: () =>
      ScrollTrigger.getAll().map((t) => ({
        trigger:
          t.trigger instanceof HTMLElement
            ? t.trigger.id || t.trigger.dataset.chapter || t.trigger.tagName.toLowerCase()
            : null,
        pin: Boolean(t.pin),
        scrub: Boolean(t.vars.scrub),
      })),
  };
}

export { gsap, ScrollTrigger };

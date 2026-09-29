"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getIndustryAudience, getProgress, type IndustryAudience } from "@/lib/scene3d/store";
import { docOffset, sectionTopOnScreen } from "@/lib/scene3d/layout";
import type { SceneTier } from "@/lib/scene3d/capabilities";
import { buildHardHatGeometry, buildPlusGeometry, hatRidgeMaterial, plusMaterials, propGoldMaterial } from "./props";

// IndustryShowcase.tsx's example grid swaps with AnimatePresence
// mode="wait": the old cards fade out over 0.35s, then the new ones fade in
// over 0.35s (rising from +16px; the old ones drift to -8px). The prop
// crossfade runs on the same clock so the 2D and 3D swaps read as one.
const FADE_OUT = 0.35;
const FADE_IN = 0.35;
const ENTER_RISE_PX = 16;
const EXIT_DRIFT_PX = 8;
// Its tab buttons reveal once the intro's top reaches 75% of the viewport,
// 0.3s into the intro timeline, over 0.5s. The prop reveals with them.
const REVEAL_AT = 0.75;
const REVEAL_DELAY = 0.3;
const REVEAL_DURATION = 0.5;

// Wide: each prop sits in the empty gutter beside its own tab button — the
// hard hat left of "For Contractors", the plus right of "For Medical
// Businesses" — at the edge of the section's glow, clear of every button
// and card. Phones (buttons stacked full width): both share one spot,
// centred in the section's top padding above its heading, dimmed.
const GUTTER_GAP_PX = 36; // between a prop and its tab button
const WIDE_MIN_GUTTER_PX = 150;
const SIZE_PX = { max: 116, min: 70, narrow: 58 };
const NARROW_ABOVE_HEADING_PX = 48; // prop centre above the heading's top

type Layout = {
  sectionHeight: number;
  // Tab buttons (document x, y relative to the section).
  contractors: { left: number; top: number; height: number };
  medical: { right: number; top: number; height: number };
  headingTop: number; // relative to the section
  headingCentreX: number;
} | null;

function measure(): Layout {
  const section = document.getElementById("industries");
  const contractors = section?.querySelector<HTMLElement>('[data-industry-tab="contractors"]');
  const medical = section?.querySelector<HTMLElement>('[data-industry-tab="medical"]');
  const heading = section?.querySelector<HTMLElement>("h2");
  if (!section || !contractors || !medical || !heading) return null;
  const s = docOffset(section);
  const c = docOffset(contractors);
  const m = docOffset(medical);
  const h = docOffset(heading);
  return {
    sectionHeight: section.offsetHeight,
    contractors: { left: c.left, top: c.top - s.top, height: contractors.offsetHeight },
    medical: { right: m.left + medical.offsetWidth, top: m.top - s.top, height: medical.offsetHeight },
    headingTop: h.top - s.top,
    headingCentreX: h.left + heading.offsetWidth / 2,
  };
}

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources(tier: SceneTier) {
  const hat = buildHardHatGeometry(tier === "full" ? 40 : 20);
  const plus = buildPlusGeometry();
  const hatGold = propGoldMaterial();
  const hatRidge = hatRidgeMaterial();
  const plusMats = plusMaterials();
  return {
    hat,
    plus,
    hatGold,
    hatRidge,
    plusVertical: plusMats.vertical,
    plusHorizontal: plusMats.horizontal,
    materials: {
      contractors: [hatGold, hatRidge],
      medical: [plusMats.vertical, plusMats.horizontal],
    } satisfies Record<IndustryAudience, THREE.MeshStandardMaterial[]>,
  };
}

function disposeResources(res: Resources) {
  Object.values(res.hat).forEach((g) => g.dispose());
  Object.values(res.plus).forEach((g) => g.dispose());
  res.hatGold.dispose();
  res.hatRidge.dispose();
  res.plusVertical.dispose();
  res.plusHorizontal.dispose();
}

// Resting poses: each turned a little toward the page's centre line.
const POSES: Record<IndustryAudience, { rotation: [number, number, number]; yOffset: number; scale: number }> = {
  // The hat rests on y = 0; lift its visual centre (~0.2) onto the anchor.
  contractors: { rotation: [0.3, 0.4, 0], yOffset: -0.2, scale: 1 },
  medical: { rotation: [0.12, -0.4, -0.1], yOffset: 0, scale: 0.8 },
};

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * /industries (docs/REDESIGN_BRIEF.md "3D layer", object 10): a hard hat for
 * contractors and a stylised violet plus for medical businesses, crossfaded
 * with IndustryShowcase's audience toggle. Reads the toggle and the
 * section's in-view trigger from the store (both written by
 * IndustryShowcase.tsx — no listeners here). Nothing moves on its own:
 * frames are only self-requested while the reveal or a crossfade plays.
 * Under prefers-reduced-motion the swap snaps instead of fading.
 */
export default function IndustryScene({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const propRefs = useRef<Record<IndustryAudience, THREE.Group | null>>({ contractors: null, medical: null });
  const layoutRef = useRef<Layout>(null);
  // The prop currently on screen and how faded-in it is (0..1). When the
  // toggle points elsewhere, it fades out, then the other one fades in —
  // which also handles a click landing mid-crossfade.
  const shownRef = useRef<{ audience: IndustryAudience; amount: number } | null>(null);
  const revealStartRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const remeasure = () => {
      layoutRef.current = measure();
      invalidate();
    };
    remeasure();
    const section = document.getElementById("industries");
    const observer = new ResizeObserver(remeasure);
    if (section) observer.observe(section);
    document.fonts?.ready.then(remeasure);

    // Matches IndustryShowcase's MotionConfig reducedMotion="user". The 3D
    // layer isn't mounted when it's set on load (capabilities.ts); this
    // catches it being switched on mid-session.
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      reducedMotionRef.current = query.matches;
      invalidate();
    };
    onMotionChange();
    query.addEventListener("change", onMotionChange);
    return () => {
      observer.disconnect();
      query.removeEventListener("change", onMotionChange);
    };
  }, [invalidate]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const layout = layoutRef.current;
    if (!group) return;
    if (!layout || getProgress("industries") < 0.5) {
      group.visible = false;
      return;
    }
    const { height: vh } = state.viewport;
    const { width: px, height: py } = state.size;
    const upp = vh / py; // world units per CSS pixel at z = 0
    const sectionTop = sectionTopOnScreen(getProgress("industriesScroll"), layout.sectionHeight, py, 0);

    // One-shot reveal with the tab buttons.
    const now = state.clock.elapsedTime;
    const introTop = sectionTop + layout.headingTop;
    if (revealStartRef.current === null && introTop <= REVEAL_AT * py) revealStartRef.current = now;
    const revealLocal =
      revealStartRef.current === null ? 0 : (now - revealStartRef.current - REVEAL_DELAY) / REVEAL_DURATION;
    const reveal = easeOutCubic(THREE.MathUtils.clamp(revealLocal, 0, 1));
    let busy = revealStartRef.current !== null && revealLocal < 1;

    // Crossfade toward the toggle's current audience.
    const target = getIndustryAudience();
    shownRef.current ??= { audience: target, amount: 1 };
    const shown = shownRef.current;
    const snap = reducedMotionRef.current;
    const step = Math.min(delta, 0.1);
    let entering = false;
    if (shown.audience !== target) {
      if (snap) {
        shown.audience = target;
        shown.amount = 1;
      } else {
        shown.amount = Math.max(0, shown.amount - step / FADE_OUT);
        if (shown.amount === 0) shown.audience = target;
        busy = true;
      }
    } else if (shown.amount < 1) {
      shown.amount = snap ? 1 : Math.min(1, shown.amount + step / FADE_IN);
      entering = true;
      busy = shown.amount < 1;
    }

    const wide = layout.contractors.left >= WIDE_MIN_GUTTER_PX;
    const sizePx = wide
      ? THREE.MathUtils.clamp(layout.contractors.left - GUTTER_GAP_PX * 2, SIZE_PX.min, SIZE_PX.max)
      : SIZE_PX.narrow;
    const dim = wide ? 1 : 0.4;

    let anyVisible = false;
    (["contractors", "medical"] as const).forEach((audience) => {
      const prop = propRefs.current[audience];
      if (!prop) return;
      const isShown = audience === shown.audience;
      const eased = isShown ? easeOutCubic(shown.amount) : 0;
      const opacity = eased * reveal * dim;
      if (opacity < 0.001) {
        prop.visible = false;
        return;
      }

      // Anchor: beside its own tab button (wide), or above the heading.
      let xPx: number;
      let yPx: number;
      if (wide) {
        const tab = audience === "contractors" ? layout.contractors : layout.medical;
        const edge = audience === "contractors" ? layout.contractors.left : layout.medical.right;
        const side = audience === "contractors" ? -1 : 1;
        xPx = edge + side * (GUTTER_GAP_PX + sizePx / 2);
        yPx = sectionTop + tab.top + tab.height / 2;
      } else {
        xPx = layout.headingCentreX;
        yPx = sectionTop + layout.headingTop - NARROW_ABOVE_HEADING_PX;
      }
      // Framer's enter rise / exit drift, applied to the prop too.
      yPx += entering ? (1 - eased) * ENTER_RISE_PX : -(1 - eased) * EXIT_DRIFT_PX;
      // Off screen: hide (and nothing here needs frames).
      if (yPx + sizePx < 0 || yPx - sizePx > py) {
        prop.visible = false;
        return;
      }

      prop.visible = true;
      anyVisible = true;
      res.materials[audience].forEach((m) => (m.opacity = opacity));
      const pose = POSES[audience];
      const s = sizePx * upp * pose.scale;
      prop.scale.setScalar(s * (0.9 + 0.1 * eased));
      const x = (xPx - px / 2) * upp;
      const y = (py / 2 - yPx) * upp;
      prop.position.set(x, y + pose.yOffset * s, 0);
      // Face the camera wherever the prop sits: off-axis, perspective alone
      // would show it from above/the side (low on screen, the hat reads as
      // a gold blob), so the pose only looks right mid-screen otherwise.
      const camZ = state.camera.position.z;
      prop.rotation.set(pose.rotation[0] + Math.atan(y / camZ), pose.rotation[1] + Math.atan(-x / camZ), pose.rotation[2]);
    });
    group.visible = anyVisible;

    // frameloop="demand": scroll and toggle changes invalidate via the
    // store; only an in-progress reveal or crossfade needs more frames.
    if (busy) invalidate();
  });

  return (
    <group ref={groupRef} visible={false}>
      <group
        ref={(g) => {
          propRefs.current.contractors = g;
        }}
        visible={false}
      >
        <mesh geometry={res.hat.dome} material={res.hatGold} position={[0, 0.03, 0]} />
        <mesh geometry={res.hat.brim} material={res.hatGold} position={[0, 0.02, 0]} />
        <mesh geometry={res.hat.ridge} material={res.hatRidge} position={[0, 0.03, 0]} />
      </group>
      <group
        ref={(g) => {
          propRefs.current.medical = g;
        }}
        visible={false}
      >
        <mesh geometry={res.plus.vertical} material={res.plusVertical} />
        <mesh geometry={res.plus.horizontal} material={res.plusHorizontal} />
      </group>
    </group>
  );
}

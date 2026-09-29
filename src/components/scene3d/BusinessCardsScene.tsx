"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getCardPointer, getProgress } from "@/lib/scene3d/store";
import { docOffset, sectionTopOnScreen } from "@/lib/scene3d/layout";
import { buildHardHatGeometry, buildPlusGeometry, hatRidgeMaterial, plusMaterials, propGoldMaterial } from "./props";
import type { SceneTier } from "@/lib/scene3d/capabilities";

// BusinessCards.tsx's own reveal: cards fade + rise 32px over 0.7s
// (power3.out), staggered 0.12s, once the section's top reaches 70% of the
// viewport. The props replay the same curve at the same moment.
const REVEAL_AT = 0.7;
const REVEAL_DURATION = 0.7;
const REVEAL_STAGGER = 0.12;
const REVEAL_RISE_PX = 32;
// The in-view trigger's range (BusinessCards.tsx): section top at 90% of
// the viewport → section bottom at 10%.
const TRIGGER_START = 0.9;
const TRIGGER_END = 0.1;

// Pointer tilt toward the pointer, eased with an exponential follow. Kept
// gentle, but anything under ~12° is invisible on a 64px prop.
const MAX_TILT = THREE.MathUtils.degToRad(15);
const TILT_EASE = 9; // 1/s
// Snap once within 0.05% of full tilt (invisibly small) so the ease stops
// requesting frames promptly.
const TILT_EPSILON = 5e-4;

// Props sit on each card's top edge, near its right corner: the only free
// space is the ~48px gap above the cards (and 20px between stacked cards on
// phones), and every card's text runs its full width. Each prop's base
// tucks a little behind the card's opaque top edge.
const PROP_SIZE_PX = { wide: 64, narrow: 34 };
const PROP_INSET_PX = { wide: 64, narrow: 40 }; // from the card's right edge
const NARROW_BELOW_PX = 768; // md: — the cards stack below it

// Where each card is within its section, and the section's height, from
// layout offsets (not rects: the cards start translated 32px by their own
// fade-in). Measured on mount and resize, never per frame; combined each
// frame with the in-view trigger's progress to place the props on screen.
type CardLayout = { cards: { left: number; right: number; top: number }[]; sectionHeight: number } | null;

function measureCards(): CardLayout {
  const section = document.getElementById("built-for-business");
  const cards = section?.querySelectorAll<HTMLElement>("[data-business-card]");
  if (!section || !cards || cards.length !== 3) return null;
  const s = docOffset(section);
  return {
    cards: [...cards].map((card) => {
      const c = docOffset(card);
      return { left: c.left, right: c.left + card.offsetWidth, top: c.top - s.top };
    }),
    sectionHeight: section.offsetHeight,
  };
}

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle. Each prop
// is modelled ~1 unit across, resting on y = 0.
function buildResources(tier: SceneTier) {
  const hat = buildHardHatGeometry(tier === "full" ? 32 : 16);
  const plus = buildPlusGeometry();

  // Coin stack: HeroCoins.tsx's coin, stacked with slight offsets.
  const coinGeometry = new THREE.CylinderGeometry(0.34, 0.34, 0.07, tier === "full" ? 28 : 14);
  const coinStack = [
    [0.0, 0.0],
    [0.03, -0.02],
    [-0.02, 0.03],
    [0.04, 0.01],
    [-0.03, -0.02],
  ].map(([x, z], i) => [x, 0.035 + i * 0.075, z] as [number, number, number]);

  // One material set per prop so each fades on its own stagger.
  const hatMaterial = propGoldMaterial();
  const hatRimMaterial = hatRidgeMaterial();
  const { vertical: crossMaterial, horizontal: crossFaceMaterial } = plusMaterials();
  const coinMaterial = propGoldMaterial();

  return {
    domeGeometry: hat.dome,
    brimGeometry: hat.brim,
    ridgeGeometry: hat.ridge,
    crossVGeometry: plus.vertical,
    crossHGeometry: plus.horizontal,
    coinGeometry,
    coinStack,
    hatMaterial,
    hatRimMaterial,
    crossMaterial,
    crossFaceMaterial,
    coinMaterial,
    // Per-prop material lists for the fade.
    propMaterials: [[hatMaterial, hatRimMaterial], [crossMaterial, crossFaceMaterial], [coinMaterial]],
  };
}

function disposeResources(res: Resources) {
  res.domeGeometry.dispose();
  res.brimGeometry.dispose();
  res.ridgeGeometry.dispose();
  res.crossVGeometry.dispose();
  res.crossHGeometry.dispose();
  res.coinGeometry.dispose();
  res.hatMaterial.dispose();
  res.hatRimMaterial.dispose();
  res.crossMaterial.dispose();
  res.crossFaceMaterial.dispose();
  res.coinMaterial.dispose();
}

// Resting pose per prop (tipped toward the camera so their tops read), and
// how far above the card edge the prop's origin sits, in prop units (its
// base tucks slightly behind the card).
const POSES = [
  { rotation: [0.32, -0.35, 0], lift: 0.04, scale: 1 }, // hard hat
  // Plus: centred on its origin and the tallest prop, under the heading's
  // last line — scaled down so the whole plus fits in the gap (with half of
  // it tucked away it read as an upside-down T).
  { rotation: [0.1, -0.3, 0.12], lift: 0.27, scale: 0.66 },
  { rotation: [0.42, 0, 0], lift: -0.02, scale: 1 }, // coin stack
] as const;

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Built for Business (docs/REDESIGN_BRIEF.md "3D layer", object 7): one prop
 * per card — hard hat, stylised plus, coin stack — that reveals with its
 * card and tilts toward the pointer while it's over that card. Driven by
 * the "business" in-view flag, the in-view trigger's progress (to follow
 * the scrolling cards) and getCardPointer(i), all written by
 * BusinessCards.tsx — no listeners here. Nothing moves on its own: frames
 * are only self-requested while the reveal plays or a tilt is still easing,
 * so an idle, un-hovered section renders nothing.
 */
export default function BusinessCardsScene({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const propRefs = useRef<(THREE.Group | null)[]>([]);
  const tiltRefs = useRef<(THREE.Group | null)[]>([]);
  const layoutRef = useRef<CardLayout>(null);
  // Stateful by nature (pointer-follow and a one-shot reveal), unlike the
  // scroll-scrubbed scenes: current tilt per prop, and when the reveal began.
  const tiltRef = useRef([0, 1, 2].map(() => ({ x: 0, y: 0 })));
  const revealStartRef = useRef<number | null>(null);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const measure = () => {
      layoutRef.current = measureCards();
      invalidate();
    };
    measure();
    const section = document.getElementById("built-for-business");
    const observer = new ResizeObserver(measure);
    if (section) observer.observe(section);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [invalidate]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const layout = layoutRef.current;
    if (!group) return;
    const inView = getProgress("business") > 0.5;
    if (!layout || !inView) {
      group.visible = false;
      return;
    }
    const { height: vh } = state.viewport;
    const { width: px, height: py } = state.size;
    const upp = vh / py; // world units per CSS pixel at z = 0

    // Section top on screen, from the in-view trigger's progress.
    const sectionTop = sectionTopOnScreen(
      getProgress("businessScroll"),
      layout.sectionHeight,
      TRIGGER_START * py,
      TRIGGER_END * py,
    );

    const now = state.clock.elapsedTime;
    if (revealStartRef.current === null && sectionTop <= REVEAL_AT * py) revealStartRef.current = now;
    const revealStart = revealStartRef.current;

    const narrow = px < NARROW_BELOW_PX;
    const sizePx = narrow ? PROP_SIZE_PX.narrow : PROP_SIZE_PX.wide;
    const insetPx = narrow ? PROP_INSET_PX.narrow : PROP_INSET_PX.wide;
    const dim = narrow ? 0.4 : 1;
    let busy = false;
    let anyVisible = false;

    layout.cards.forEach((card, i) => {
      const prop = propRefs.current[i];
      const tiltGroup = tiltRefs.current[i];
      if (!prop || !tiltGroup) return;

      const local = revealStart === null ? 0 : (now - revealStart - i * REVEAL_STAGGER) / REVEAL_DURATION;
      const reveal = easeOutCubic(THREE.MathUtils.clamp(local, 0, 1));
      if (revealStart !== null && local < 1) busy = true;
      prop.visible = reveal > 0.001;
      if (!prop.visible) return;
      anyVisible = true;
      res.propMaterials[i].forEach((m) => (m.opacity = reveal * dim));

      const pose = POSES[i];
      const xPx = card.right - insetPx;
      const yPx = sectionTop + card.top + (1 - reveal) * REVEAL_RISE_PX;
      prop.scale.setScalar(sizePx * upp * pose.scale);
      prop.position.set((xPx - px / 2) * upp, (py / 2 - yPx) * upp + pose.lift * sizePx * upp, 0);
      prop.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);

      // Pointer tilt (faces the pointer). Phones: no hover, so rest pose.
      const target = narrow ? { x: 0, y: 0 } : getCardPointer(i);
      const tilt = tiltRef.current[i];
      const k = 1 - Math.exp(-TILT_EASE * Math.min(delta, 0.1));
      tilt.x += (target.x - tilt.x) * k;
      tilt.y += (target.y - tilt.y) * k;
      if (Math.abs(target.x - tilt.x) < TILT_EPSILON) tilt.x = target.x;
      else busy = true;
      if (Math.abs(target.y - tilt.y) < TILT_EPSILON) tilt.y = target.y;
      else busy = true;
      tiltGroup.rotation.set(tilt.y * MAX_TILT, tilt.x * MAX_TILT, 0);
    });
    group.visible = anyVisible;

    // frameloop="demand": pointer moves and scroll already invalidate via
    // the store; only the reveal and an in-progress tilt ease need more.
    if (busy) invalidate();
  });

  return (
    <group ref={groupRef} visible={false}>
      {[0, 1, 2].map((i) => (
        <group
          key={i}
          ref={(g) => {
            propRefs.current[i] = g;
          }}
          visible={false}
        >
          <group
            ref={(g) => {
              tiltRefs.current[i] = g;
            }}
          >
            {i === 0 && (
              <>
                <mesh geometry={res.domeGeometry} material={res.hatMaterial} position={[0, 0.03, 0]} />
                <mesh geometry={res.brimGeometry} material={res.hatMaterial} position={[0, 0.02, 0]} />
                <mesh geometry={res.ridgeGeometry} material={res.hatRimMaterial} position={[0, 0.03, 0]} />
              </>
            )}
            {i === 1 && (
              <>
                <mesh geometry={res.crossVGeometry} material={res.crossMaterial} />
                <mesh geometry={res.crossHGeometry} material={res.crossFaceMaterial} />
              </>
            )}
            {i === 2 &&
              res.coinStack.map((position, c) => (
                <mesh key={c} geometry={res.coinGeometry} material={res.coinMaterial} position={position} />
              ))}
          </group>
        </group>
      ))}
    </group>
  );
}

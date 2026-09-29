"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import { docOffset, sectionTopOnScreen } from "@/lib/scene3d/layout";
import type { SceneTier } from "@/lib/scene3d/capabilities";

// FinalCta.tsx's own reveal: the card fades + rises 28px over 0.7s
// (power3.out) once the section's top reaches 75% of the viewport. The K
// replays the same curve at the same moment.
const REVEAL_AT = 0.75;
const REVEAL_DURATION = 0.7;
const REVEAL_RISE_PX = 28;
// The in-view trigger's range (FinalCta.tsx): section top 100px below the
// viewport → section bottom at 10%.
const TRIGGER_START_OFFSET_PX = 100;
const TRIGGER_END = 0.1;

// One full turn every 16s about Y, with a slow, shallow nod about X.
const SPIN_SPEED = (Math.PI * 2) / 16;
const NOD_SPEED = 0.35;
const NOD_AMPLITUDE = 0.14;
// Resting pose under reduced motion: a slight three-quarter turn so the
// extrusion and bevel still read.
const STILL_POSE = { x: -0.08, y: -0.4 };

// The K sits centred above the CTA card, over the section's glow, in the
// open band between the Built for Business cards and the card: the card is
// opaque and its heading, lede and button fill it, so it can't go behind or
// beside the text. Its bottom sits GAP_PX above the card's top edge.
const K_HEIGHT_PX = { wide: 128, narrow: 76 };
const GAP_PX = { wide: 18, narrow: 12 };
const NARROW_BELOW_PX = 768;

// ---------------------------------------------------------------------------
// The glyph, from LogoMark.tsx (viewBox 0 0 176 176):
//   bar:       <rect x=64 y=58 width=12 height=60 rx=6>
//   upper leg: M76 90 L108 58 L108 74 L88 90 Z   (drawn at 55% opacity)
//   lower leg: M76 90 L108 118 L108 102 L88 90 Z
// The glyph's box is x 64–108, y 58–118, so it's centred on (86, 88) and
// scaled by its 60-unit height to 1 unit tall. SVG's y points down, so y is
// negated; that flips each outline's winding, which ExtrudeGeometry
// normalises, so nothing ends up mirrored.
const GLYPH_CX = 86;
const GLYPH_CY = 88;
const GLYPH_SCALE = 1 / 60;
const gx = (x: number) => (x - GLYPH_CX) * GLYPH_SCALE;
const gy = (y: number) => -(y - GLYPH_CY) * GLYPH_SCALE;

function polygon(points: [number, number][]) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(gx(x), gy(y)) : shape.lineTo(gx(x), gy(y))));
  shape.closePath();
  return shape;
}

function barShape() {
  // 12 wide with rx=6: a stadium — straight sides, semicircular ends.
  const shape = new THREE.Shape();
  const r = 6 * GLYPH_SCALE;
  const cx = gx(70);
  const top = gy(58 + 6); // centre of the top cap
  const bottom = gy(118 - 6); // centre of the bottom cap
  shape.moveTo(cx - r, bottom);
  shape.lineTo(cx - r, top);
  shape.absarc(cx, top, r, Math.PI, 0, true);
  shape.lineTo(cx + r, bottom);
  shape.absarc(cx, bottom, r, 0, Math.PI, true);
  return shape;
}

const EXTRUDE: THREE.ExtrudeGeometryOptions = {
  depth: 0.16,
  bevelEnabled: true,
  // One bevel segment = a single flat chamfer: faceted, jewel-like edges.
  bevelSegments: 1,
  bevelThickness: 0.035,
  bevelSize: 0.022,
  curveSegments: 10,
};

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources() {
  const extrude = (shape: THREE.Shape) => {
    const geometry = new THREE.ExtrudeGeometry(shape, EXTRUDE);
    // Centre the extrusion (0..depth) on z = 0 so it spins about its middle.
    geometry.translate(0, 0, -EXTRUDE.depth! / 2);
    return geometry;
  };
  // Bar + lower leg share the solid tone; the upper leg is the lighter,
  // translucent half of the logo's two-tone split.
  const barGeometry = extrude(barShape());
  const lowerLegGeometry = extrude(polygon([[76, 90], [108, 118], [108, 102], [88, 90]]));
  const upperLegGeometry = extrude(polygon([[76, 90], [108, 58], [108, 74], [88, 90]]));

  // ExtrudeGeometry's groups: 0 = front/back faces, 1 = sides incl. bevel.
  // Violet glass faces (EmailScene's bodyMaterial family), gold-emissive
  // sides and chamfer (its linkMaterial family) for the premium rim.
  const faceMaterial = new THREE.MeshStandardMaterial({
    color: "#1c1433",
    emissive: "#8b5cf6",
    emissiveIntensity: 0.55,
    metalness: 0.35,
    roughness: 0.25,
    transparent: true,
  });
  const lightFaceMaterial = new THREE.MeshStandardMaterial({
    color: "#2a1d4a",
    emissive: "#c4b0fa",
    emissiveIntensity: 0.4,
    metalness: 0.3,
    roughness: 0.25,
    transparent: true,
  });
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: "#d9b872",
    emissive: "#d9b872",
    emissiveIntensity: 0.35,
    metalness: 0.6,
    roughness: 0.3,
    transparent: true,
  });

  return {
    barGeometry,
    lowerLegGeometry,
    upperLegGeometry,
    faceMaterial,
    lightFaceMaterial,
    rimMaterial,
    solid: [faceMaterial, rimMaterial],
    light: [lightFaceMaterial, rimMaterial],
  };
}

function disposeResources(res: Resources) {
  res.barGeometry.dispose();
  res.lowerLegGeometry.dispose();
  res.upperLegGeometry.dispose();
  res.faceMaterial.dispose();
  res.lightFaceMaterial.dispose();
  res.rimMaterial.dispose();
}

type CtaLayout = { cardTop: number; cardCentreX: number; sectionHeight: number } | null;

function measureCta(): CtaLayout {
  const section = document.getElementById("book-a-call");
  const card = section?.querySelector<HTMLElement>("[data-final-cta-card]");
  if (!section || !card) return null;
  const s = docOffset(section);
  const c = docOffset(card);
  return { cardTop: c.top - s.top, cardCentreX: c.left + card.offsetWidth / 2, sectionHeight: section.offsetHeight };
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Final CTA (docs/REDESIGN_BRIEF.md "3D layer", object 8): the logo's K
 * monogram, extruded with a faceted bevel, turning slowly above the CTA
 * card. Revealed with the card, positioned from the in-view trigger's
 * progress (both written by FinalCta.tsx — no listeners here). The spin is
 * genuinely continuous, so it self-invalidates every frame — but only
 * while the K is on screen, and never under prefers-reduced-motion, where
 * it holds a still pose.
 */
export default function FinalCtaScene({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const layoutRef = useRef<CtaLayout>(null);
  // Spin angle accumulates only while visible, so the K resumes where it
  // left off instead of jumping; the reveal is a one-shot, like the card's.
  const angleRef = useRef(0);
  const revealStartRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources();
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const measure = () => {
      layoutRef.current = measureCta();
      invalidate();
    };
    measure();
    const section = document.getElementById("book-a-call");
    const observer = new ResizeObserver(measure);
    if (section) observer.observe(section);
    document.fonts?.ready.then(measure);

    // The 3D layer isn't mounted at all when reduced motion is set on load
    // (capabilities.ts); this catches it being switched on mid-session.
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
    const spin = spinRef.current;
    const layout = layoutRef.current;
    if (!group || !spin) return;
    if (!layout || getProgress("finalCta") < 0.5) {
      group.visible = false;
      return;
    }
    const { height: vh } = state.viewport;
    const { width: px, height: py } = state.size;
    const upp = vh / py; // world units per CSS pixel at z = 0

    const sectionTop = sectionTopOnScreen(
      getProgress("finalCtaScroll"),
      layout.sectionHeight,
      py + TRIGGER_START_OFFSET_PX,
      TRIGGER_END * py,
    );
    const now = state.clock.elapsedTime;
    if (revealStartRef.current === null && sectionTop <= REVEAL_AT * py) revealStartRef.current = now;
    const revealStart = revealStartRef.current;
    const local = revealStart === null ? 0 : (now - revealStart) / REVEAL_DURATION;
    const reveal = easeOutCubic(THREE.MathUtils.clamp(local, 0, 1));

    const narrow = px < NARROW_BELOW_PX;
    const heightPx = narrow ? K_HEIGHT_PX.narrow : K_HEIGHT_PX.wide;
    const centreY = sectionTop + layout.cardTop - (narrow ? GAP_PX.narrow : GAP_PX.wide) - heightPx / 2;
    const yPx = centreY + (1 - reveal) * REVEAL_RISE_PX;
    // Off screen (or not yet revealed): hide, and don't spin unseen.
    const onScreen = yPx + heightPx / 2 > 0 && yPx - heightPx / 2 < py;
    group.visible = reveal > 0.001 && onScreen;
    if (!group.visible) {
      if (revealStart !== null && local < 1) invalidate();
      return;
    }

    group.position.set((layout.cardCentreX - px / 2) * upp, (py / 2 - yPx) * upp, 0);
    group.scale.setScalar(heightPx * upp * (0.85 + 0.15 * reveal));
    const opacity = reveal * (narrow ? 0.4 : 1);
    res.faceMaterial.opacity = opacity;
    res.rimMaterial.opacity = opacity;
    res.lightFaceMaterial.opacity = opacity * 0.75;

    const still = reducedMotionRef.current;
    if (still) {
      spin.rotation.set(STILL_POSE.x, STILL_POSE.y, 0);
    } else {
      angleRef.current += Math.min(delta, 0.1);
      const a = angleRef.current;
      spin.rotation.set(Math.sin(a * NOD_SPEED) * NOD_AMPLITUDE, a * SPIN_SPEED, 0);
    }

    // frameloop="demand": the spin is continuous, so it asks for the next
    // frame itself — only while on screen and motion is allowed (plus
    // whatever's left of the reveal).
    if (!still || local < 1) invalidate();
  });

  return (
    <group ref={groupRef} visible={false}>
      <group ref={spinRef}>
        <mesh geometry={res.barGeometry} material={res.solid} />
        <mesh geometry={res.lowerLegGeometry} material={res.solid} />
        <mesh geometry={res.upperLegGeometry} material={res.light} />
        {tier === "full" && <pointLight color="#d9b872" intensity={1.5} distance={3} decay={2} position={[0.4, 0.3, 0.9]} />}
      </group>
    </group>
  );
}

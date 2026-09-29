"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import type { SceneTier } from "@/lib/scene3d/capabilities";

// One ring per stat in PinnedStats.tsx. Each is an open arc (a gap in the
// torus) tilted nearly edge-on into a wide, flat ellipse around its figure
// and spun about its own axis: the spin is visible (the gap travels round),
// but the ring's silhouette never changes, so it can't sweep across the
// digits the way a tumbling ring would. Tilt is about X only — any yaw or
// roll skews the ellipse into the digits — so the rings differ in arc
// length, spin speed and direction instead.
const RINGS = [
  { arc: Math.PI * 1.7, speed: 0.35 },
  { arc: Math.PI * 1.5, speed: -0.5 },
  { arc: Math.PI * 1.8, speed: 0.42 },
];

// The figures are Playfair's old-style numerals (3/5/7/9 descend): measured
// at 1440px, their ink runs from ~4px below the top of their 48px line box
// to ~2px below its bottom, and the label's ink starts ~11px below it. The
// ellipse's lower arc has to thread that ~9px gap, so its centre sits 6px
// below the line box's centre (this also cancels the few px the tilted
// ring's projection lifts it by), with a 29px half-height; the upper arc
// then clears the tallest figures by ~7px.
const INK_CENTRE_OFFSET_PX = 6;
const HALF_HEIGHT_PX = 29;
// PinnedStats' grid is 3 columns from `sm` (640px) and stacked below it.
const COLUMNS_FROM_PX = 640;
// Columns narrower than this can't fit an ellipse wide enough to clear the
// widest figure ("0 hrs") at that height, so the rings are hidden...
const HIDE_BELOW_COLUMN_PX = 240;
// ...and until they're comfortably wide they dim to an accent.
const DIM_BELOW_COLUMN_PX = 300;

// Where each figure sits while PinnedStats' panel is pinned, in CSS px
// from the viewport's top-left. The panel pins at the top of the viewport,
// so a figure's offset within the pinned element is exactly its on-screen
// position during the pin — and, unlike its current rect, independent of
// scroll. Measured from the DOM (on mount and on resize, never per frame)
// because the row's height depends on how the heading and lede wrap, and
// the ring's clearance around the digits is only a few pixels.
type FigureLayout = { x: number[]; y: number[]; columnPx: number } | null;

function measureFigures(): FigureLayout {
  const pin = document.querySelector<HTMLElement>("[data-stats-pin]");
  const figures = document.querySelectorAll<HTMLElement>("[data-stat-figure]");
  if (!pin || figures.length !== RINGS.length) return null;
  const pinTop = pin.getBoundingClientRect().top;
  const rects = [...figures].map((f) => f.getBoundingClientRect());
  return {
    x: rects.map((r) => r.left + r.width / 2),
    y: rects.map((r) => r.top - pinTop + r.height / 2 + INK_CENTRE_OFFSET_PX),
    columnPx: rects[0].width,
  };
}

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources(tier: SceneTier) {
  const segments = tier === "full" ? 72 : 36;
  const geometries = RINGS.map((r) => new THREE.TorusGeometry(1, 0.01, 6, segments, r.arc));
  // Per-ring material, like EmailScene.tsx's linkMaterial: each ring fades
  // and glows on its own schedule.
  const materials = RINGS.map(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#d9b872",
        emissive: "#9b6cf0",
        emissiveIntensity: 0.3,
        metalness: 0.3,
        roughness: 0.3,
        transparent: true,
      }),
  );
  return {
    geometries,
    materials,
    violet: new THREE.Color("#9b6cf0"),
    gold: new THREE.Color("#d9b872"),
  };
}

function disposeResources(res: Resources) {
  res.geometries.forEach((g) => g.dispose());
  res.materials.forEach((m) => m.dispose());
}

const smooth = THREE.MathUtils.smoothstep;

/**
 * Stats chapter (docs/REDESIGN_BRIEF.md "3D layer", object 6): rotating
 * rings framing the three pinned figures. Driven by getProgress("stats"),
 * written by PinnedStats.tsx's existing pinned ScrollTrigger — no scroll
 * listener here. Visibility and glow are pure functions of progress; the
 * spin is the one clock-driven motion, and it only self-invalidates while
 * at least one ring is visible.
 */
export default function StatsScene({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const frameRefs = useRef<(THREE.Group | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const layoutRef = useRef<FigureLayout>(null);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const measure = () => {
      layoutRef.current = measureFigures();
      invalidate();
    };
    measure();
    // The pinned element's size changes with the viewport and with late
    // layout shifts (web fonts swapping in re-wrap the heading).
    const pin = document.querySelector("[data-stats-pin]");
    const observer = new ResizeObserver(measure);
    if (pin) observer.observe(pin);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [invalidate]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = getProgress("stats");
    const layout = layoutRef.current;
    const { height: vh } = state.viewport;
    const { width: px, height: py } = state.size;
    const upp = vh / py; // world units per CSS pixel at z = 0

    // Stacked (phone) layout: each figure has its label tight beneath it and
    // the next figure 100px down — no room for a ring that doesn't cross
    // text, so the rings stay hidden there rather than cluttering it. Same
    // for 3 columns too narrow to clear the figures.
    if (!layout || px < COLUMNS_FROM_PX || layout.columnPx < HIDE_BELOW_COLUMN_PX) {
      group.visible = false;
      return;
    }
    // Wide and flat: up to ~145px out to each side of the figure.
    const radiusPx = Math.min(145, layout.columnPx * 0.43);

    // The count-up runs across the whole pin and every figure lands at
    // progress 1, so the rings arrive left to right early on and "land" (glow
    // gold) as the figures settle. The panel unpins and scrolls away at 1,
    // which the fixed canvas can't follow, so they're gone by then.
    const out = 1 - smooth(t, 0.965, 1);
    const dim = layout.columnPx < DIM_BELOW_COLUMN_PX ? 0.4 : 1;
    const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 2.4);
    let anyVisible = false;

    RINGS.forEach((ring, i) => {
      const frame = frameRefs.current[i];
      const mesh = ringRefs.current[i];
      if (!frame || !mesh) return;
      const appear = smooth(t, 0.04 + i * 0.1, 0.16 + i * 0.1);
      const landed = smooth(t, 0.8 + i * 0.04, 0.9 + i * 0.03);
      const opacity = appear * out * dim;
      frame.visible = opacity > 0.001;
      if (!frame.visible) return;
      anyVisible = true;

      const offsetPx = layout.y[i] - py / 2; // below the camera's axis
      frame.position.set((layout.x[i] - px / 2) * upp, -offsetPx * upp, 0);
      // Perspective: a ring below the camera's axis is seen from above, so
      // it reads flatter than its tilt alone. Subtract that viewing angle so
      // the on-screen half-height is exactly HALF_HEIGHT_PX.
      const viewAngle = Math.atan((offsetPx * upp) / state.camera.position.z);
      frame.rotation.set(Math.acos(HALF_HEIGHT_PX / radiusPx) - viewAngle, 0, 0);
      // Grows outward only (x), so the height never exceeds its budget.
      frame.scale.set(radiusPx * upp * (0.8 + 0.2 * appear), radiusPx * upp, radiusPx * upp);
      mesh.rotation.z = state.clock.elapsedTime * ring.speed;

      const m = res.materials[i];
      m.opacity = opacity;
      m.emissive.copy(res.violet).lerp(res.gold, landed);
      m.emissiveIntensity = 0.35 + landed * 0.8 + landed * pulse * 0.4;
    });
    group.visible = anyVisible;

    // frameloop="demand": the spin (and landed pulse) is the only
    // clock-driven motion, so keep rendering only while a ring is on screen.
    if (anyVisible) invalidate();
  });

  return (
    <group ref={groupRef} visible={false}>
      {RINGS.map((_, i) => (
        <group
          key={i}
          ref={(g) => {
            frameRefs.current[i] = g;
          }}
          visible={false}
        >
          <mesh
            ref={(m) => {
              ringRefs.current[i] = m;
            }}
            geometry={res.geometries[i]}
            material={res.materials[i]}
          />
        </group>
      ))}
    </group>
  );
}

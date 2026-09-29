"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import type { SceneTier } from "@/lib/scene3d/capabilities";

// Bills leave on a stagger across the chart draw, mirroring
// MoneyFlowChapter.tsx's PARTICLE_LAUNCHES (own constants — deliberately
// not read from the GSAP timeline). Each flight takes BILL_FLIGHT of
// progress, so the last one lands at ~0.88.
const BILL_LAUNCHES = [0.18, 0.3, 0.42, 0.54, 0.66, 0.78];
const BILL_FLIGHT = 0.1;
// Resting stack inside the vault: slightly offset and fanned, not flush.
const BILL_REST = [
  { x: 0.03, z: 0.02, yaw: 0.12 },
  { x: -0.05, z: -0.03, yaw: -0.18 },
  { x: 0.06, z: 0.01, yaw: 0.07 },
  { x: -0.02, z: 0.04, yaw: -0.1 },
  { x: 0.04, z: -0.02, yaw: 0.21 },
  { x: -0.06, z: 0.0, yaw: -0.05 },
];

const BAR_HEIGHTS = [0.35, 0.55, 0.75, 1.0, 1.25];
const BAR_SPACING = 0.22;
const BAR_BASE_Y = -1.75;

// Local layout (vault centre = origin): flight path from off-screen left,
// arcing over into the slot on the vault's lid.
const FLIGHT_START = new THREE.Vector3(-4.2, -1.2, 0.6);
// Kept low so a cresting bill stays under the MoneyWall marquee band above.
const FLIGHT_CTRL = new THREE.Vector3(-1.4, 0.7, 0.4);
const SLOT = new THREE.Vector3(0, 0.5, 0);
const STACK_FLOOR = -0.27;

// Chart panel geometry from MoneyFlowChapter.tsx (max-w-4xl, px-4/sm:px-6).
const PANEL_MAX_PX = 896;
// Narrowest side gutter that still fits the vault + bars beside the panel.
const MIN_GUTTER_PX = 180;
// Composition width in world units at scale 1 (bars ~1.0, plus margin).
const COMPOSITION_WIDTH = 1.9;

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources(tier: SceneTier) {
  const vaultGeometry = new THREE.BoxGeometry(0.9, 0.6, 0.5);
  const rimGeometry = new THREE.EdgesGeometry(vaultGeometry);
  const slotGeometry = new THREE.BoxGeometry(0.5, 0.015, 0.07);
  // A bill is a flat slab at a real bill's ~1.6:0.7 aspect — plain glass-look
  // gold, no printed detail (like HeroCoins.tsx's plain invoice sheets).
  const billGeometry = new THREE.BoxGeometry(0.56, 0.245, 0.012);

  // Bars: unit-height boxes with their base at y = 0 (so scale.y grows them
  // upward), vertex-coloured violet at the foot to gold at the top.
  const barGeometry = new THREE.BoxGeometry(0.16, 1, 0.16, 1, tier === "full" ? 4 : 1, 1);
  barGeometry.translate(0, 0.5, 0);
  const foot = new THREE.Color("#6d3fc7");
  const top = new THREE.Color("#d9b872");
  const pos = barGeometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.copy(foot).lerp(top, pos.getY(i));
    c.toArray(colors, i * 3);
  }
  barGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const glassMaterial = new THREE.MeshStandardMaterial({
    color: "#150f24",
    emissive: "#6d3fc7",
    emissiveIntensity: 0.12,
    metalness: 0.2,
    roughness: 0.15,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rimMaterial = new THREE.LineBasicMaterial({ color: "#9b6cf0", transparent: true });
  const slotMaterial = new THREE.MeshStandardMaterial({
    color: "#d9b872",
    emissive: "#d9b872",
    emissiveIntensity: 0.4,
    metalness: 0.6,
    roughness: 0.3,
    transparent: true,
  });
  // One material per bill so each can fade in on its own threshold.
  const billMaterials = BILL_LAUNCHES.map(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#d9b872",
        emissive: "#7a5a24",
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.3,
        transparent: true,
        side: THREE.DoubleSide,
      }),
  );
  const barMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    emissive: "#d9b872",
    emissiveIntensity: 0.18,
    metalness: 0.4,
    roughness: 0.35,
    transparent: true,
  });

  return {
    vaultGeometry,
    rimGeometry,
    slotGeometry,
    billGeometry,
    barGeometry,
    glassMaterial,
    rimMaterial,
    slotMaterial,
    billMaterials,
    barMaterial,
    point: new THREE.Vector3(),
  };
}

function disposeResources(res: Resources) {
  res.vaultGeometry.dispose();
  res.rimGeometry.dispose();
  res.slotGeometry.dispose();
  res.billGeometry.dispose();
  res.barGeometry.dispose();
  res.glassMaterial.dispose();
  res.rimMaterial.dispose();
  res.slotMaterial.dispose();
  res.billMaterials.forEach((m) => m.dispose());
  res.barMaterial.dispose();
}

const smooth = THREE.MathUtils.smoothstep;
const clamp01 = (v: number) => THREE.MathUtils.clamp(v, 0, 1);
const lerp = THREE.MathUtils.lerp;

/**
 * Money-flow chapter (docs/REDESIGN_BRIEF.md "3D layer", object 5): bills
 * stream into a glass vault beside the Recovered counter while a 3D bar
 * cluster rises with the chart. Driven by getProgress("moneyFlow"), written
 * by MoneyFlowChapter.tsx's existing pinned ScrollTrigger — no scroll
 * listener here. Every value is a pure function of progress — including the
 * vault's landing glow — so nothing here animates on its own: it never
 * self-invalidates, and a scroll jump straight past the chapter can never
 * leave anything frozen mid-flight.
 */
export default function MoneyFlowScene({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const billRefs = useRef<(THREE.Mesh | null)[]>([]);
  const barRefs = useRef<(THREE.Mesh | null)[]>([]);
  const lightRef = useRef<THREE.PointLight>(null);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = getProgress("moneyFlow");
    const { width: vw, height: vh } = state.viewport;
    const { width: px, height: py } = state.size;
    const upp = vh / py; // world units per CSS pixel at z = 0

    // Wide: the vault sits in the empty gutter left of the chart panel,
    // level with the Recovered counter, bars below it — clear of the panel.
    // Otherwise (phones, narrow tablets) the panel spans the width, so the
    // scene drops into the free space under it, dimmed to an accent.
    const panelPx = Math.min(PANEL_MAX_PX, px - (px >= 640 ? 48 : 32));
    const gutterPx = (px - panelPx) / 2;
    const wide = vw >= vh && gutterPx >= MIN_GUTTER_PX;
    const s = wide
      ? THREE.MathUtils.clamp((gutterPx * upp) / COMPOSITION_WIDTH, 0.5, 1)
      : THREE.MathUtils.clamp(vw / 9.9, 0.42, 1);
    group.scale.setScalar(s);
    if (wide) group.position.set((-px / 2 + gutterPx / 2) * upp, -vh * 0.075, 0);
    // Low enough that a bill cresting the arc stays under the panel's edge.
    else group.position.set(0, -vh * 0.37, -0.5);

    const chapter = smooth(t, 0, 0.06) * (1 - smooth(t, 0.95, 1)) * (wide ? 1 : 0.4);
    group.visible = chapter > 0.001;
    if (!group.visible) return;

    // Bills: arc in, drop through the slot, settle fanned on the stack.
    let landed = 0;
    let glow = 0;
    BILL_LAUNCHES.forEach((launch, i) => {
      const bill = billRefs.current[i];
      if (!bill) return;
      const f = clamp01((t - launch) / BILL_FLIGHT);
      bill.visible = f > 0;
      const rest = BILL_REST[i];
      if (f < 0.8) {
        // Quadratic Bézier from off-screen to just above the slot.
        const u = f / 0.8;
        const a = (1 - u) * (1 - u);
        const b = 2 * (1 - u) * u;
        const d = u * u;
        res.point.set(
          a * FLIGHT_START.x + b * FLIGHT_CTRL.x + d * SLOT.x,
          a * (FLIGHT_START.y + i * 0.12) + b * FLIGHT_CTRL.y + d * SLOT.y,
          a * FLIGHT_START.z + b * FLIGHT_CTRL.z + d * SLOT.z,
        );
      } else {
        const u = smooth(f, 0.8, 1);
        res.point.set(
          lerp(SLOT.x, rest.x, u),
          lerp(SLOT.y, STACK_FLOOR + i * 0.03, u),
          lerp(SLOT.z, rest.z, u),
        );
      }
      bill.position.copy(res.point);
      // Tumbles in flight, lies flat (and fanned) once it lands.
      const flat = smooth(f, 0.55, 1);
      bill.rotation.set(
        lerp(0.5, -Math.PI / 2, flat),
        lerp(0, rest.yaw, smooth(f, 0.8, 1)),
        (1 - flat) * 1.1 * (i % 2 ? 1 : -1),
      );
      const appear = smooth(f, 0, 0.25);
      bill.scale.setScalar(lerp(0.4, 1, appear));
      res.billMaterials[i].opacity = chapter * appear;

      landed += smooth(f, 0.9, 1);
      // Brief glow as each bill lands — a triangle pulse in progress units.
      glow = Math.max(glow, clamp01(1 - Math.abs(t - (launch + BILL_FLIGHT)) / 0.035));
    });
    const filled = landed / BILL_LAUNCHES.length;

    res.glassMaterial.opacity = chapter * 0.28;
    res.glassMaterial.emissiveIntensity = 0.12 + filled * 0.12 + glow * 0.4;
    res.rimMaterial.opacity = chapter * (0.55 + glow * 0.45);
    res.slotMaterial.opacity = chapter;
    res.slotMaterial.emissiveIntensity = 0.4 + glow * 1.2;

    // Bars rise across ~0.15–0.9, staggered left to right, alongside the
    // chart line's draw.
    res.barMaterial.opacity = chapter;
    BAR_HEIGHTS.forEach((h, i) => {
      const bar = barRefs.current[i];
      if (!bar) return;
      const start = 0.15 + i * 0.13;
      const grow = smooth(t, start, start + 0.23);
      bar.scale.y = Math.max(0.001, h * grow);
      bar.visible = grow > 0.001;
    });

    if (lightRef.current) lightRef.current.intensity = chapter * (filled * 2.5 + glow * 4);
    // No invalidate(): nothing above depends on the clock, so the renders
    // ProgressInvalidator requests on each progress change are enough.
  });

  const barsLeft = -((BAR_HEIGHTS.length - 1) * BAR_SPACING) / 2;
  return (
    <group ref={groupRef} visible={false}>
      {/* A slight tilt so the vault and bars read as solids, not flat cards.
          The yaw faces them back toward the camera: on desktop they sit far
          off-axis, and perspective alone already shows their right sides. */}
      <group rotation={[0.16, 0.12, 0]}>
        {BILL_LAUNCHES.map((_, i) => (
          <mesh
            key={i}
            ref={(m) => {
              billRefs.current[i] = m;
            }}
            geometry={res.billGeometry}
            material={res.billMaterials[i]}
            visible={false}
          />
        ))}
        {/* Glass drawn after the bills so they show through it. */}
        <mesh geometry={res.vaultGeometry} material={res.glassMaterial} renderOrder={1} />
        <lineSegments geometry={res.rimGeometry} material={res.rimMaterial} renderOrder={2} />
        <mesh geometry={res.slotGeometry} material={res.slotMaterial} position={[0, 0.305, 0]} />
        {tier === "full" && (
          <pointLight ref={lightRef} color="#d9b872" distance={3} decay={2} intensity={0} position={[0, 0, 0.6]} />
        )}
        {BAR_HEIGHTS.map((_, i) => (
          <mesh
            key={i}
            ref={(m) => {
              barRefs.current[i] = m;
            }}
            geometry={res.barGeometry}
            material={res.barMaterial}
            position={[barsLeft + i * BAR_SPACING, BAR_BASE_Y, 0]}
            visible={false}
          />
        ))}
      </group>
    </group>
  );
}

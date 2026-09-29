"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { getProgress } from "@/lib/scene3d/store";
import { docOffset } from "@/lib/scene3d/layout";
import type { SceneTier } from "@/lib/scene3d/capabilities";

// ---------------------------------------------------------------------------
// Wireframe HUD objects, one per /how-it-works stage. Instead of solid glass
// (the homepage's look), each is line-art: the stage's own StageIcon glyph
// (StageChapter.tsx) extruded into a 3D wireframe — a violet front outline,
// a dimmer back outline, faint gold depth struts — so it reads as the same
// instrument readout as the panel beside it. Monitoring and reporting get
// true 3D parts (a radar sweep, rising bars) where the icon suggests them.
// ---------------------------------------------------------------------------

const VIOLET = new THREE.Color("#9b6cf0");
const VIOLET_DIM = VIOLET.clone().multiplyScalar(0.42);
const GOLD_DIM = new THREE.Color("#d9b872").multiplyScalar(0.55);
const DEPTH = 0.07; // half-depth of the extrusion, in glyph units (1 = 24px icon)

// Traced from StageChapter.tsx's StageIcon (24×24 viewBox).
const GLYPHS: Record<"connect" | "email" | "call" | "sms" | "payment", string> = {
  connect: `<path d="M8 12h8"/><path d="M9.5 6.5 7 4 4 7l2.5 2.5"/><path d="M14.5 17.5 17 20l3-3-2.5-2.5"/>`,
  email: `<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 7l8 6 8-6"/>`,
  call: `<path d="M5 4.5c1.2 0 2.4.3 2.7 1.2l.9 2.5c.2.6 0 1.3-.5 1.7l-1.4 1.2a11 11 0 0 0 5.2 5.2l1.2-1.4c.4-.5 1.1-.7 1.7-.5l2.5.9c.9.3 1.2 1.5 1.2 2.7 0 1.6-1.3 2.9-2.9 2.6C9.6 19.9 4.1 14.4 3.4 8.4 3.1 6.8 4.4 4.5 5 4.5z"/>`,
  sms: `<path d="M4 5.5h16v10H9l-3.5 3v-3H4z"/><path d="M7.5 9.5h9M7.5 12.5h5.5"/>`,
  payment: `<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 10h18"/><path d="M7 14.5h4"/>`,
};

// SVG (24-unit, y-down) → centred glyph units (1 across, y-up).
const toGlyph = (p: THREE.Vector2) => new THREE.Vector2((p.x - 12) / 24, -(p.y - 12) / 24);

function svgPolylines(markup: string) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${markup}</svg>`);
  const lines: THREE.Vector2[][] = [];
  for (const path of data.paths) {
    for (const sub of path.subPaths) lines.push(sub.getPoints(6).map(toGlyph));
  }
  return lines;
}

function circle(r: number, n = 48) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
}

/**
 * One LineSegments geometry for a set of polylines, extruded to a 3D wire:
 * the front outline first, then the back, then a strut every few points —
 * in that order, so setDrawRange() "traces" it in like the panel's scan line.
 */
function wireGeometry(polylines: THREE.Vector2[][]) {
  const pos: number[] = [];
  const col: number[] = [];
  const seg = (a: THREE.Vector2, az: number, b: THREE.Vector2, bz: number, c: THREE.Color) => {
    pos.push(a.x, a.y, az, b.x, b.y, bz);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
  };
  for (const [z, c] of [[DEPTH, VIOLET], [-DEPTH, VIOLET_DIM]] as const) {
    for (const line of polylines) {
      for (let i = 1; i < line.length; i++) seg(line[i - 1], z, line[i], z, c);
    }
  }
  for (const line of polylines) {
    const step = Math.max(1, Math.round(line.length / 6));
    for (let i = 0; i < line.length; i += step) seg(line[i], DEPTH, line[i], -DEPTH, GOLD_DIM);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/**
 * Grid floor: violet lines on the plane y = 0 (x ±halfWidth, z nearZ..farZ),
 * with per-vertex alpha fading to nothing with distance and toward the
 * sides — so there's no hard horizon line under the panels, just a floor
 * that dissolves into the dark.
 */
function floorGeometry(halfWidth: number, nearZ: number, farZ: number, step: number) {
  const pos: number[] = [];
  const col: number[] = [];
  const alpha = (x: number, z: number) => {
    const depth = THREE.MathUtils.clamp((z - farZ) / (nearZ - farZ), 0, 1);
    const side = 1 - Math.pow(Math.abs(x) / halfWidth, 2);
    return Math.pow(depth, 1.6) * Math.max(0, side);
  };
  const push = (x: number, z: number) => {
    pos.push(x, 0, z);
    col.push(VIOLET.r, VIOLET.g, VIOLET.b, alpha(x, z));
  };
  for (let z = farZ; z <= nearZ + 1e-6; z += step) {
    // Split across x so the side fade reads on these lines too.
    for (let x = -halfWidth; x < halfWidth - 1e-6; x += step) {
      push(x, z);
      push(x + step, z);
    }
  }
  for (let x = -halfWidth; x <= halfWidth + 1e-6; x += step) {
    push(x, nearZ);
    push(x, farZ);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** EdgesGeometry of a box, coloured so it can share the vertex-colour material. */
function barGeometry(width: number, depth: number) {
  const box = new THREE.BoxGeometry(width, 1, depth);
  box.translate(0, 0.5, 0);
  const edges = new THREE.EdgesGeometry(box);
  box.dispose();
  const n = edges.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Violet sides, gold top edges.
    const c = edges.attributes.position.getY(i) > 0.99 ? GOLD_DIM : VIOLET;
    c.toArray(col, i * 3);
  }
  edges.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return edges;
}

// Reporting's bars, from its StageIcon: M4 20V10 M10 20V6 M16 20v-8 M20 20V4.
const BARS = [
  { x: 4, top: 10 },
  { x: 10, top: 6 },
  { x: 16, top: 12 },
  { x: 20, top: 4 },
].map(({ x, top }) => ({ x: (x - 12) / 24, height: (20 - top) / 24 }));
const BAR_BASE_Y = -(20 - 12) / 24;

type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why mutable three.js objects live in one lazily
// built ref: useFrame mutates them outside React's render cycle.
function buildResources(tier: SceneTier) {
  const glyph = (name: keyof typeof GLYPHS) => wireGeometry(svgPolylines(GLYPHS[name]));
  // Monitoring: the StageIcon's ring + inner ring + crosshair ticks, plus a
  // separate sweep arm (rotated by progress) and a faint outer range ring.
  const r = 8.5 / 24;
  const ticks = [
    [0, r, 0, r - 2.2 / 24],
    [0, -r, 0, -r + 2.2 / 24],
    [r, 0, r - 2.2 / 24, 0],
    [-r, 0, -r + 2.2 / 24, 0],
  ].map(([a, b, c, d]) => [new THREE.Vector2(a, b), new THREE.Vector2(c, d)]);
  const monitor = wireGeometry([circle(r), circle(2 / 24, 16), ...ticks]);
  const sweep = wireGeometry([[new THREE.Vector2(0, 0), new THREE.Vector2(r * 0.94, 0)]]);
  const bar = barGeometry(0.06, 0.06);
  const barBase = wireGeometry([[new THREE.Vector2(-0.4, BAR_BASE_Y), new THREE.Vector2(0.4, BAR_BASE_Y)]]);

  const lineMaterial = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });

  // Grid floor: a perspective plane of violet lines in the lower third —
  // the brief's "grid floor", separate from HudGrid.tsx's flat CSS backdrop.
  const floorGeom = floorGeometry(14, 6, -16, tier === "full" ? 1 : 1.4);
  const floorMaterial = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });

  return {
    // Indexed by stage: connect, monitor, email, call, sms, payment, reporting.
    traced: [glyph("connect"), monitor, glyph("email"), glyph("call"), glyph("sms"), glyph("payment"), barBase],
    sweep,
    bar,
    lineMaterial,
    floorGeom,
    floorMaterial,
  };
}

function disposeResources(res: Resources) {
  res.traced.forEach((g) => g.dispose());
  res.sweep.dispose();
  res.bar.dispose();
  res.lineMaterial.dispose();
  res.floorGeom.dispose();
  res.floorMaterial.dispose();
}

// Each stage's panel, relative to its (pinned) section — which sits at the
// top of the viewport while pinned, so these are its on-screen position.
// Offsets, not rects: the panel's own reveal starts it translated 24px.
type StageLayout = { left: number; right: number; top: number; bottom: number; reversed: boolean };

function measureStages(): StageLayout[] {
  return [...document.querySelectorAll<HTMLElement>("[data-hiw-stage]")].map((section, i) => {
    const panel = section.querySelector<HTMLElement>("[data-panel]");
    if (!panel) return { left: 0, right: 0, top: 0, bottom: 0, reversed: false };
    const s = docOffset(section);
    const p = docOffset(panel);
    const top = p.top - s.top;
    return { left: p.left, right: p.left + panel.offsetWidth, top, bottom: top + panel.offsetHeight, reversed: i % 2 === 1 };
  });
}

// Stacked (single-column) below md: the stage title sits above the panel,
// so the object goes below it instead.
const STACKED_BELOW_PX = 768;
const NAV_PX = 80; // sticky navbar + margin: the band above a panel starts here
const GAP_PX = 18;
const SIZE_PX = { max: 112, min: 60, stacked: 64 };
const MAX_OPACITY = { wide: 0.6, stacked: 0.32 };
const FLOOR_OPACITY = { wide: 0.3, stacked: 0.18 }; // × the per-vertex fade

const smooth = THREE.MathUtils.smoothstep;

/**
 * /how-it-works (docs/REDESIGN_BRIEF.md "3D layer", object 9): wireframe HUD
 * versions of each stage's agent object, floating over its panel, above a
 * perspective grid floor. Driven by howItWorksStage/howItWorksProgress,
 * written by the pinned StageChapter ScrollTriggers — no listeners here.
 * Every value is a pure function of those two numbers (the trace-in, the
 * radar sweep, the rising bars, the fades) and the floor is static, so
 * nothing here ever requests a frame of its own: idle renders nothing.
 */
export default function HowItWorksScene({ tier }: { tier: SceneTier }) {
  const objectRefs = useRef<(THREE.Group | null)[]>([]);
  const sweepRef = useRef<THREE.LineSegments>(null);
  const barRefs = useRef<(THREE.LineSegments | null)[]>([]);
  const layoutRef = useRef<StageLayout[]>([]);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources(tier);
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const measure = () => {
      layoutRef.current = measureStages();
      invalidate();
    };
    measure();
    const first = document.querySelector("[data-hiw-stage]");
    const observer = new ResizeObserver(measure);
    if (first) observer.observe(first);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [invalidate]);

  useFrame((state) => {
    const stage = Math.round(getProgress("howItWorksStage"));
    const p = getProgress("howItWorksProgress");
    const { height: vh } = state.viewport;
    const { width: px, height: py } = state.size;
    const upp = vh / py;
    const stacked = px < STACKED_BELOW_PX;
    const camZ = state.camera.position.z;

    res.floorMaterial.opacity = stacked ? FLOOR_OPACITY.stacked : FLOOR_OPACITY.wide;

    // In with the panel (it's in by ~0.15), out just before the pin ends —
    // the section then scrolls away, which the fixed canvas can't follow.
    const opacity =
      smooth(p, 0.02, 0.14) * (1 - smooth(p, 0.9, 0.985)) * (stacked ? MAX_OPACITY.stacked : MAX_OPACITY.wide);
    // Traced in alongside the scan line and the first log lines.
    const trace = smooth(p, 0.04, 0.4);
    const layout = layoutRef.current[stage];

    objectRefs.current.forEach((group, i) => {
      if (!group) return;
      group.visible = i === stage && opacity > 0.001 && Boolean(layout);
    });
    const group = objectRefs.current[stage];
    if (!group || !group.visible || !layout) return;
    res.lineMaterial.opacity = opacity;

    // Above the panel's outer end (away from the title column); below the
    // panel when stacked. Sized to the free band above the panel.
    let sizePx: number;
    let xPx: number;
    let yPx: number;
    const width = layout.right - layout.left;
    if (stacked) {
      sizePx = SIZE_PX.stacked;
      xPx = layout.left + width / 2;
      yPx = layout.bottom + GAP_PX + sizePx / 2;
    } else {
      sizePx = THREE.MathUtils.clamp(layout.top - NAV_PX - GAP_PX * 2, SIZE_PX.min, SIZE_PX.max);
      xPx = layout.left + width * (layout.reversed ? 0.2 : 0.8);
      yPx = layout.top - GAP_PX - sizePx / 2;
    }
    const x = (xPx - px / 2) * upp;
    const y = (py / 2 - yPx) * upp;
    group.position.set(x, y, 0);
    group.scale.setScalar(sizePx * upp);
    // Turned a little toward the page's centre, plus the camera-facing
    // correction so the pose reads the same wherever it sits on screen.
    const turn = stacked ? 0.3 : layout.reversed ? 0.45 : -0.45;
    group.rotation.set(-0.22 + Math.atan(y / camZ), turn + Math.atan(-x / camZ), 0);

    // Progress-driven details (pure functions of p).
    const traced = res.traced[stage];
    const count = traced.attributes.position.count;
    traced.setDrawRange(0, Math.floor((count * trace) / 2) * 2);
    if (stage === 1 && sweepRef.current) sweepRef.current.rotation.z = -p * Math.PI * 3;
    if (stage === 6) {
      BARS.forEach((bar, b) => {
        const mesh = barRefs.current[b];
        if (!mesh) return;
        const grow = smooth(p, 0.2 + b * 0.13, 0.34 + b * 0.13);
        mesh.scale.y = Math.max(0.001, bar.height * grow);
        mesh.visible = grow > 0.001;
      });
    }
    // No invalidate(): scroll changes already re-render via the store.
  });

  return (
    <>
      <lineSegments geometry={res.floorGeom} material={res.floorMaterial} position={[0, -2.9, 0]} />
      {res.traced.map((geometry, i) => (
        <group
          key={i}
          ref={(g) => {
            objectRefs.current[i] = g;
          }}
          visible={false}
        >
          <lineSegments geometry={geometry} material={res.lineMaterial} />
          {i === 1 && <lineSegments ref={sweepRef} geometry={res.sweep} material={res.lineMaterial} />}
          {i === 6 &&
            BARS.map((bar, b) => (
              <lineSegments
                key={b}
                ref={(m) => {
                  barRefs.current[b] = m;
                }}
                geometry={res.bar}
                material={res.lineMaterial}
                position={[bar.x, BAR_BASE_Y, 0]}
                visible={false}
              />
            ))}
        </group>
      ))}
    </>
  );
}

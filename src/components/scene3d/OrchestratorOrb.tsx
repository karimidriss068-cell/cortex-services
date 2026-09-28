"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getProgress } from "@/lib/scene3d/store";
import type { SceneTier } from "@/lib/scene3d/capabilities";

const AGENT_COUNT = 5;
const RADIUS = 1.9;
const ORBIT_CENTER: [number, number, number] = [-2.4, 0.2, -1.5];

type Agent = { position: [number, number, number]; distance: number; beamRotationZ: number };
type Resources = ReturnType<typeof buildResources>;

// See HeroCoins.tsx for why these live in one lazily-built ref instead of
// several useMemo calls: useFrame mutates them every frame, outside
// React's render cycle, and only a ref is safe to mutate that way under
// this project's react-hooks/immutability rule.
function buildResources(): { agents: Agent[]; orbMaterial: THREE.MeshStandardMaterial; agentMaterial: THREE.MeshStandardMaterial; beamMaterials: THREE.MeshBasicMaterial[] } {
  const agents: Agent[] = Array.from({ length: AGENT_COUNT }, (_, i) => {
    const angle = (i / AGENT_COUNT) * Math.PI * 2;
    const position: [number, number, number] = [
      Math.cos(angle) * RADIUS,
      Math.sin(angle) * RADIUS * 0.6,
      Math.sin(angle * 1.3) * 0.6,
    ];
    return { position, distance: Math.hypot(...position), beamRotationZ: Math.atan2(position[1], position[0]) - Math.PI / 2 };
  });

  const orbMaterial = new THREE.MeshStandardMaterial({
    color: "#1c1433",
    emissive: "#9b6cf0",
    emissiveIntensity: 0.6,
    metalness: 0.3,
    roughness: 0.25,
    transparent: true,
  });
  const agentMaterial = new THREE.MeshStandardMaterial({
    color: "#150f24",
    emissive: "#6d3fc7",
    emissiveIntensity: 0.25,
    metalness: 0.4,
    roughness: 0.4,
    transparent: true,
  });
  // One material per beam (rather than shared) — each needs an
  // independent opacity so they can light up one at a time.
  const beamMaterials = Array.from(
    { length: AGENT_COUNT },
    () => new THREE.MeshBasicMaterial({ color: "#d9b872", transparent: true, opacity: 0 })
  );

  return { agents, orbMaterial, agentMaterial, beamMaterials };
}

function disposeResources(res: Resources) {
  res.orbMaterial.dispose();
  res.agentMaterial.dispose();
  res.beamMaterials.forEach((material) => material.dispose());
}

/**
 * Subagents chapter (docs/REDESIGN_BRIEF.md "3D layer", object 2): a
 * glowing orchestrator orb with five orbiting agent props, linked by beams
 * that light up in sequence — the 3D mirror of the 2D diagram in
 * AgentOrchestra.tsx. Driven by getProgress("orchestrator"), written by
 * that component's existing pinned ScrollTrigger.
 */
export default function OrchestratorOrb({ tier }: { tier: SceneTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const orbRef = useRef<THREE.Mesh>(null);
  const orbLightRef = useRef<THREE.PointLight>(null);
  const agentRefs = useRef<Array<THREE.Group | null>>([]);
  const resourcesRef = useRef<Resources | null>(null);
  resourcesRef.current ??= buildResources();
  const res = resourcesRef.current;

  useEffect(() => () => disposeResources(res), [res]);

  const invalidate = useThree((state) => state.invalidate);
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = getProgress("orchestrator");

    // Fade the whole scene in/out at the edges of the chapter's pinned
    // scroll range rather than snapping, since it's always mounted.
    const chapterOpacity =
      THREE.MathUtils.smoothstep(t, 0, 0.06) * (1 - THREE.MathUtils.smoothstep(t, 0.94, 1));
    res.orbMaterial.opacity = chapterOpacity;
    res.agentMaterial.opacity = chapterOpacity;

    const pulse = 0.6 + Math.sin(state.clock.elapsedTime * 1.6) * 0.15;
    res.orbMaterial.emissiveIntensity = pulse * (0.4 + t * 0.6);
    if (orbRef.current) orbRef.current.scale.setScalar(1 + t * 0.2);
    // Scaled by chapterOpacity too — otherwise this light keeps
    // illuminating the hero coins from a distance even off-chapter.
    if (orbLightRef.current) orbLightRef.current.intensity = chapterOpacity * (8 + t * 10);

    // Matches AgentOrchestra.tsx's own node order: each agent lights up in
    // turn as t sweeps 0→1, independent of that component's internal GSAP
    // timeline durations (both just read the same 0..1 chapter progress).
    const litCount = Math.floor(t * (AGENT_COUNT + 1));
    // Tracks whether any beam/agent is still easing toward its target, so a
    // scroll jump (the audit's window.scrollTo, or a fast real flick) that
    // lands past this chapter in one step can't leave a beam frozen
    // mid-fade: self-invalidation below keeps going until it's settled,
    // not just until chapterOpacity itself reaches 0.
    let settling = false;
    res.agents.forEach((_, i) => {
      const lit = i < litCount;
      const beamMaterial = res.beamMaterials[i];
      const beamTarget = chapterOpacity * (lit ? 0.9 : 0.12);
      beamMaterial.opacity = THREE.MathUtils.lerp(beamMaterial.opacity, beamTarget, 0.2);
      if (Math.abs(beamMaterial.opacity - beamTarget) > 0.002) settling = true;
      const agentGroup = agentRefs.current[i];
      if (agentGroup) {
        const target = lit ? 1.12 : 1;
        agentGroup.scale.lerp(new THREE.Vector3(target, target, target), 0.15);
        if (Math.abs(agentGroup.scale.x - target) > 0.002) settling = true;
      }
    });

    groupRef.current.rotation.y = t * 0.4 + state.clock.elapsedTime * 0.03;

    // frameloop="demand" only renders on invalidate() — the orb's pulse,
    // slow rotation and the beam/agent easing above are continuous-over-
    // time, not scroll-driven, so they must keep requesting the next frame
    // themselves, but only while the chapter is visible or still settling;
    // it stops for good once both are false, rather than running a free loop.
    if (chapterOpacity > 0.001 || settling) invalidate();
  });

  return (
    <group ref={groupRef} position={ORBIT_CENTER}>
      <mesh ref={orbRef} material={res.orbMaterial}>
        <icosahedronGeometry args={[0.55, tier === "full" ? 2 : 1]} />
      </mesh>
      <pointLight ref={orbLightRef} color="#d9b872" distance={6} decay={2} intensity={0} />

      {res.agents.map((agent, i) => {
        const mid: [number, number, number] = [agent.position[0] / 2, agent.position[1] / 2, agent.position[2] / 2];
        return (
          <group key={i}>
            <mesh position={mid} rotation={[0, 0, agent.beamRotationZ]} material={res.beamMaterials[i]}>
              <cylinderGeometry args={[0.01, 0.01, agent.distance, 6]} />
            </mesh>
            <group
              ref={(el) => {
                agentRefs.current[i] = el;
              }}
              position={agent.position}
            >
              <mesh material={res.agentMaterial}>
                <boxGeometry args={[0.32, 0.32, 0.14]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

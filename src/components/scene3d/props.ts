import * as THREE from "three";

// Procedural props shared by more than one scene (BusinessCardsScene on the
// homepage, IndustryScene on /industries), so the hard hat and the plus look
// the same everywhere. Each is modelled ~1 unit across; callers own (and
// dispose) everything these return.

/** Hard hat, resting on y ≈ 0: top-half dome, a brim that reaches further forward than back, and a ridge running front to back over the crown. */
export function buildHardHatGeometry(segments: number) {
  const dome = new THREE.SphereGeometry(0.42, segments, segments / 2, 0, Math.PI * 2, 0, Math.PI / 2);
  const brim = new THREE.CylinderGeometry(0.58, 0.58, 0.035, segments);
  brim.scale(1, 1, 1.12);
  brim.translate(0, 0, 0.06);
  const ridge = new THREE.TorusGeometry(0.43, 0.03, 6, segments, Math.PI);
  ridge.rotateY(Math.PI / 2);
  return { dome, brim, ridge };
}

/** Stylised plus (not a literal medical cross), centred on the origin: two slabs, the horizontal one slightly thinner so their front faces never z-fight. */
export function buildPlusGeometry() {
  return {
    vertical: new THREE.BoxGeometry(0.3, 0.9, 0.16),
    horizontal: new THREE.BoxGeometry(0.9, 0.3, 0.13),
  };
}

/** Gold for props: brighter emissive than HeroCoins' gold, since props sit well away from the scene's gold key light and otherwise read as dull brown. */
export function propGoldMaterial() {
  return new THREE.MeshStandardMaterial({
    color: "#d9b872",
    emissive: "#b8913f",
    emissiveIntensity: 0.5,
    metalness: 0.5,
    roughness: 0.35,
    transparent: true,
  });
}

/** The hard hat's violet ridge. */
export function hatRidgeMaterial() {
  return new THREE.MeshStandardMaterial({
    color: "#150f24",
    emissive: "#9b6cf0",
    emissiveIntensity: 0.55,
    metalness: 0.3,
    roughness: 0.3,
    transparent: true,
  });
}

/** The plus's two slabs: both violet glass, one a touch brighter, so it reads as one stylised plus in the theme's palette rather than a two-tone bandage. */
export function plusMaterials() {
  const violet = (emissiveIntensity: number) =>
    new THREE.MeshStandardMaterial({
      color: "#2a1d4a",
      emissive: "#9b6cf0",
      emissiveIntensity,
      metalness: 0.3,
      roughness: 0.25,
      transparent: true,
    });
  return { vertical: violet(0.7), horizontal: violet(0.5) };
}

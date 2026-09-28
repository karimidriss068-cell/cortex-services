"use client";
import { Canvas } from "@react-three/fiber";
export default function R3FTest() {
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <Canvas>
        <color attach="background" args={["red"]} />
        <mesh>
          <boxGeometry />
          <meshBasicMaterial color="lime" />
        </mesh>
      </Canvas>
    </div>
  );
}

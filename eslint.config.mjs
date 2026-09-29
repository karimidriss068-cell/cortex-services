import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    // react-three-fiber's whole model is: retain plain three.js objects
    // (geometries, materials) across frames and mutate them imperatively
    // inside useFrame, which runs outside React's render/commit cycle —
    // that's the documented pattern for every R3F scene, not a bug
    // (https://r3f.docs.pmnd.rs/api/hooks#useframe). The react-hooks
    // "compiler-readiness" rules assume plain render-cycle code — no
    // hook-returned value mutated after render, no ref read/written during
    // render, no setState from inside an effect body — assumptions this
    // directory's imperative Three.js scenes necessarily break. Scoped
    // here rather than disabled per-line so the rules keep doing their job
    // everywhere else in the app.
    files: ["src/components/scene3d/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;

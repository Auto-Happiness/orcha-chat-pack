import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      react: "src/react.tsx",
      "web-component": "src/web-component.ts",
    },
    format: ["esm", "cjs"],
    dts: true,
    sourcemap: true,
    clean: true,
    external: ["react", "react-dom"],
    banner: {
      js: "",
    },
  },
  {
    entry: {
      "orcha-widget": "src/web-component.ts",
    },
    format: ["iife"],
    globalName: "OrchaChatPack",
    minify: true,
    clean: false,
  },
]);

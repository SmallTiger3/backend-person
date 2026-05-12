import { builtinModules } from "node:module";
import { defineConfig } from "vite";

const external = [
  ...builtinModules,
  ...builtinModules.map((moduleName) => `node:${moduleName}`),
  "koa",
  "@koa/router",
  "koa-bodyparser",
  "dotenv",
  "livekit-server-sdk"
];

export default defineConfig({
  build: {
    target: "node20",
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "index.js"
    },
    rollupOptions: {
      external
    }
  }
});

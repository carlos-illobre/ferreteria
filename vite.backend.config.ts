// ADR-0020: the backend compiled to one file, dist/backend/main.js; its dependencies (better-sqlite3 is native)
// stay external and come from node_modules. `pnpm dev:full` runs the same config without building.
import { defineConfig } from "vite";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;

export default defineConfig({
  publicDir: false,
  resolve: {
    alias: {
      "@backend": dir("./src/backend"),
      "@shared": dir("./src/shared"),
      "@modules": dir("./src/modules"),
    },
  },
  build: {
    ssr: "src/backend/app/main.ts",
    target: "node22",
    outDir: dir("./dist/backend"),
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "main.js" } },
  },
});

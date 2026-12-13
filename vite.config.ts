import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;

// The browser app lives in src/frontend; src/backend will have its own build (ADR-0008).
export default defineConfig({
  root: dir("./src/frontend"),
  plugins: [preact()],
  resolve: {
    alias: {
      "@lib": dir("./src/frontend/lib"),
      "@app": dir("./src/frontend/app"),
      "@features": dir("./src/frontend/features"),
      "@shared": dir("./src/shared"),
    },
  },
  build: { target: "chrome120", cssCodeSplit: true, outDir: dir("./dist/frontend"), emptyOutDir: true },
});

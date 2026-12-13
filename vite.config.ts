import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;

// The browser app lives in src/frontend; src/backend will have its own build (ADR-0008).
// APP_BASE: the folder where GitHub Pages serves this build (ADR-0011); "/" locally.
export default defineConfig({
  root: dir("./src/frontend"),
  base: process.env["APP_BASE"] ?? "/",
  plugins: [preact()],
  resolve: {
    alias: {
      "@lib": dir("./src/frontend/lib"),
      "@domain": dir("./src/frontend/domain"),
      "@app": dir("./src/frontend/app"),
      "@features": dir("./src/frontend/features"),
      "@shared": dir("./src/shared"),
    },
  },
  build: { target: "chrome120", cssCodeSplit: true, outDir: dir("./dist/frontend"), emptyOutDir: true },
});

import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { demoMocks } from "./tools/vite/demoMocks.ts";
import { firstPaint } from "./tools/vite/firstPaint.ts";
import { licenseNotices } from "./tools/vite/licenseNotices.ts";
import { mocksMode } from "./tools/vite/mocksMode.ts";
import { serviceWorker } from "./tools/vite/serviceWorker.ts";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;

// The browser app lives in src/frontend; src/backend will have its own build (ADR-0008).
// APP_BASE: the folder where GitHub Pages serves this build (ADR-0011); "/" locally.
// --mode mocks (pnpm dev, pnpm build:mocks): each api.ts answers from its mocks/ (ADR-0046); any other mode
// talks to the backend, but for the sample phone of the computer's Ingreso, which runs on the mocks (demoMocks).
export default defineConfig({
  root: dir("./src/frontend"),
  base: process.env["APP_BASE"] ?? "/",
  plugins: [
    preact(),
    { ...mocksMode(), apply: (_, { mode }) => mode === "mocks" },
    { ...demoMocks(dir("./src/frontend")), apply: (_, { mode }) => mode !== "mocks" },
    serviceWorker(dir("./src/frontend/sw.ts")),
    firstPaint(),
    licenseNotices(dir("./src/frontend/public/LICENSES.txt")),
  ],
  resolve: {
    alias: {
      "@lib": dir("./src/frontend/lib"),
      "@domain": dir("./src/frontend/domain"),
      "@app": dir("./src/frontend/app"),
      "@features": dir("./src/frontend/features"),
      "@shared": dir("./src/shared"),
      "@modules": dir("./src/modules"),
    },
  },
  build: {
    target: "chrome120",
    cssCodeSplit: true,
    // The app, and the page an employee opens their receipt with, apart from it (ADR-0063).
    rollupOptions: {
      input: { index: dir("./src/frontend/index.html"), recibo: dir("./src/frontend/recibo.html") },
    },
    outDir: dir("./dist/frontend"),
    emptyOutDir: true,
  },
});

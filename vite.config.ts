import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

const dir = (path: string): string => new URL(path, import.meta.url).pathname;

export default defineConfig({
  plugins: [preact()],
  resolve: {
    alias: {
      "@lib": dir("./src/lib"),
      "@app": dir("./src/app"),
      "@features": dir("./src/features"),
    },
  },
  build: { target: "chrome120", cssCodeSplit: true },
});

// ADR-0020: the backend compiled to dist/backend/main.js, and the restore command to backupRestore.js (ADR-0048 §12,
// deploy/backup-restore.sh); their dependencies (better-sqlite3 is native) stay external and come from node_modules. `pnpm dev:full` runs the same config without building.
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
    ssr: true,
    target: "node22",
    outDir: dir("./dist/backend"),
    emptyOutDir: true,
    rollupOptions: {
      input: { main: "src/backend/app/main.ts", backupRestore: "src/backend/backupRestore.ts" },
      output: { entryFileNames: "[name].js" },
    },
  },
});

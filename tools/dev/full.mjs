// `pnpm dev:full` (plan B1): the real backend, with its database file in .data/, and Vite serving the app with
// /api sent to it, filled with the invented data of db/seed the first time. The backend restarts when a file of
// src/backend or src/shared changes.
import { createServer } from "vite";
import tellMissing from "../python/tellMissing.ts";

tellMissing();

// Development is a tests' installation (RF-CF-21), unless the terminal says another.
process.env.BACKUP_ENVIRONMENT ??= "pruebas";

const backendUrl = "http://127.0.0.1:3001";
const backend = await createServer({
  configFile: "vite.backend.config.ts",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  // Only the server code runs here: nothing to pre-bundle for a browser.
  optimizeDeps: { noDiscovery: true, entries: [] },
});
// The invented data (plan B2), only into a database that has no users yet.
const { readConfig } = await backend.ssrLoadModule("/src/backend/app/readConfig.ts");
const { seedFile } = await backend.ssrLoadModule("/src/backend/db/seed/seedFile.ts");
await seedFile(readConfig(process.env).dbFile, new Date());

const start = async () => (await backend.ssrLoadModule("/src/backend/app/main.ts")).mainServer;
let running = await start();

backend.watcher.on("change", async (file) => {
  if (!/src\/(backend|shared)\//.test(file)) return;
  await running.close();
  backend.moduleGraph.invalidateAll();
  running = await start();
});

// changeOrigin off: the backend checks that Origin matches the Host the browser asked for (originCheck.ts).
const proxy = { "/api": { target: backendUrl, changeOrigin: false } };
const frontend = await createServer({ configFile: "vite.config.ts", server: { proxy } });
await frontend.listen();
frontend.printUrls();

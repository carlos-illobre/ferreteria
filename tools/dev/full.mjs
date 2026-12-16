// `pnpm dev:full` (plan B1): the real backend, with its database file in .data/, and Vite serving the app with
// /api sent to it. The backend restarts when a file of src/backend or src/shared changes.
import { createServer } from "vite";

const backendUrl = "http://127.0.0.1:3001";
const backend = await createServer({
  configFile: "vite.backend.config.ts",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  // Only the server code runs here: nothing to pre-bundle for a browser.
  optimizeDeps: { noDiscovery: true, entries: [] },
});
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

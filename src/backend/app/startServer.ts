// Starting an instance (ADR-0041 §2): migrate first, then the features' start tasks, then serve. A failed
// migration stops the start, so the deploy goes back to the previous version. Closing writes the metrics and
// records the orderly stop first (ADR-0024 §3).
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { serve } from "@hono/node-server";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Clock } from "./clock";
import type { FeatureModules } from "./featureModules";
import { startMetrics } from "./metrics";
import type { ServerConfig } from "./readConfig";
import { createServer } from "./server";

export interface RunningServer {
  port: number;
  close: () => Promise<void>;
}

export const startServer = async (
  config: ServerConfig,
  modules: FeatureModules,
  clock: Clock,
): Promise<RunningServer> => {
  // The stored files live next to the database, in the same volume (ADR-0026 §6).
  const filesDir = join(dirname(config.dbFile), "files");
  mkdirSync(filesDir, { recursive: true });
  const db = openDatabase(config.dbFile);
  await migrate(db, migrationFiles);
  for (const module of Object.values(modules.onStart)) await module.onStart({ db, clock, filesDir });
  const metrics = await startMetrics({ db, clock });
  const app = createServer({
    db,
    clock,
    version: config.version,
    staticDir: config.staticDir,
    filesDir,
    modules,
    metrics,
  });
  return new Promise((resolve) => {
    const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, ({ port }) => {
      console.log(`Ferrebress: http://${config.host}:${port}`);
      const closeServer = (): Promise<void> =>
        new Promise((closed) => server.close(() => closed(db.destroy())));
      resolve({ port, close: () => metrics.stop().then(closeServer) });
    });
  });
};

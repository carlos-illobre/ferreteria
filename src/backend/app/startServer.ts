// Starting an instance (ADR-0041 §2): migrate first, then the features' start tasks, then serve. A failed
// migration stops the start, so the deploy goes back to the previous version.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { serve } from "@hono/node-server";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Clock } from "./clock";
import type { FeatureModules } from "./featureModules";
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
  mkdirSync(dirname(config.dbFile), { recursive: true });
  const db = openDatabase(config.dbFile);
  await migrate(db, migrationFiles);
  for (const module of Object.values(modules.onStart)) await module.onStart({ db, clock });
  const app = createServer({ db, clock, version: config.version, staticDir: config.staticDir, modules });
  return new Promise((resolve) => {
    const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, ({ port }) => {
      console.log(`Ferrebress: http://${config.host}:${port}`);
      resolve({ port, close: () => new Promise((closed) => server.close(() => closed(db.destroy()))) });
    });
  });
};

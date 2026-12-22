// The HTTP server (ADR-0028), in order: health, the built frontend, body size (100 KB, but files with session),
// API version, Origin (all measured, ADR-0024), the common services (events, files), no-store, public routes,
// session, idempotency, the feature routes; the common checks are the request-guard module's (ADR-0054 §1). The
// daily tasks run after the first signed-in request of the day (ADR-0037). Each feature's routes mount at
// /api/<feature>.
import { Hono } from "hono";
import type { Kysely } from "kysely";
import { dailyTasks } from "@backend/daily/dailyTasks";
import { runDailyTasks } from "@backend/daily/runDailyTasks";
import type { Database } from "@backend/db/schema";
import { answerNotFound } from "@modules/request-guard/server/answerError";
import { noStore } from "@modules/request-guard/server/noStore";
import { originCheck } from "@modules/request-guard/server/originCheck";
import type { AppEnv } from "./appEnv";
import type { Clock } from "./clock";
import { commonRoutes } from "./commonRoutes";
import type { FeatureModules } from "./featureModules";
import type { ServerMetrics } from "./metrics";
import { answerError, apiVersionCheck, bodyLimit, idempotency } from "./requestGuard";
import { sessionCheck } from "./sessionCheck";
import { staticFrontend } from "./staticFrontend";

export interface ServerDeps {
  db: Kysely<Database>;
  clock: Clock;
  version: string;
  staticDir: string;
  filesDir: string;
  modules: FeatureModules;
  metrics: ServerMetrics;
}

// "../sell/routes.ts" → "/api/sell".
const prefixOf = (path: string): string => `/api/${path.split("/")[1]}`;

export const createServer = (deps: ServerDeps): Hono<AppEnv> => {
  const app = new Hono<AppEnv>();
  app.onError(answerError);
  app.notFound(answerNotFound);
  app.use(async (c, next) => {
    c.set("db", deps.db);
    c.set("clock", deps.clock);
    c.set("filesDir", deps.filesDir);
    await next();
  });
  app.get("/api/health", (c) => c.json({ version: deps.version }));
  app.get("*", staticFrontend(deps.staticDir));
  app.use("/api/*", deps.metrics.middleware, bodyLimit, apiVersionCheck, originCheck);
  app.route("/api", commonRoutes);
  app.use("/api/*", noStore);
  for (const [path, module] of Object.entries(deps.modules.publicRoutes))
    app.route(prefixOf(path), module.publicRoutes);
  app.use("/api/*", sessionCheck, runDailyTasks(dailyTasks), idempotency);
  for (const [path, module] of Object.entries(deps.modules.routes)) app.route(prefixOf(path), module.routes);
  return app;
};

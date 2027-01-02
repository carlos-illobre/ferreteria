// The HTTP server (ADR-0028), in order: what every answer carries (siteAnswer) and the addresses it opens with (knownHost), health,
// the built frontend, compression, body size (100 KB, but files with session),
// API version, Origin (all measured, ADR-0024), the common services (events, files), no-store, public routes,
// session, idempotency, the feature routes; the common checks are the request-guard module's (ADR-0054 §1). The
// daily tasks run after the first signed-in request of the day (ADR-0037). Each feature's routes mount at
// /api/<feature>.
import { Hono, type MiddlewareHandler } from "hono";
import type { Kysely } from "kysely";
import { dailyTasks } from "@backend/daily/dailyTasks";
import { runDailyTasks } from "@backend/daily/runDailyTasks";
import type { Database } from "@backend/db/schema";
import { answerNotFound } from "@modules/request-guard/server/answerError";
import { isRead } from "@modules/request-guard/server/isRead";
import { liveAnswer } from "@modules/request-guard/server/liveAnswer";
import { noStore } from "@modules/request-guard/server/noStore";
import { originCheck } from "@modules/request-guard/server/originCheck";
import type { AppEnv } from "./appEnv";
import type { Clock } from "./clock";
import { commonRoutes } from "./commonRoutes";
import { compressJson } from "./compressJson";
import type { FeatureModules } from "./featureModules";
import { knownHost } from "./knownHost";
import { maintenance } from "./maintenance";
import type { ServerMetrics } from "./metrics";
import { onceDatabaseIsBack } from "./onceDatabaseIsBack";
import { sameAccount } from "./sameAccount";
import { answerError, apiVersionCheck, bodyLimit, idempotency } from "./requestGuard";
import { signin } from "./signin";
import { siteAnswer } from "./siteAnswer";
import { staticFrontend } from "./staticFrontend";

export interface ServerDeps {
  db: Kysely<Database>;
  clock: Clock;
  version: string;
  staticDir: string;
  // The addresses that open it (knownHost); none: any.
  hosts: readonly string[];
  filesDir: string;
  modules: FeatureModules;
  metrics: ServerMetrics;
}

// "../sell/routes.ts" → "/api/sell".
const prefixOf = (path: string): string => `/api/${path.split("/")[1]}`;

// S5 SRV-9: an action that could write says the database is back: what failed meanwhile is told then.
const tellOnceBack: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next();
  if (!isRead(c.req.method) && c.res.ok) await onceDatabaseIsBack.tell(c.var.db);
};

export const createServer = (deps: ServerDeps): Hono<AppEnv> => {
  const app = new Hono<AppEnv>();
  app.onError(answerError);
  app.notFound(answerNotFound);
  app.use(siteAnswer, knownHost(deps.hosts));
  app.use(async (c, next) => {
    c.set("db", deps.db);
    c.set("clock", deps.clock);
    c.set("filesDir", deps.filesDir);
    await next();
  });
  // recovering: the screens wait for the server to come back with the copy (RF-CF-33).
  app.get("/api/health", (c) =>
    c.json({ version: deps.version, ...(maintenance.isOn() && { isRecovering: true }) }),
  );
  app.get("*", staticFrontend(deps.staticDir));
  app.use("/api/*", compressJson);
  // Around everything else: whoever sees an action being done goes through every check, and its answer is the same.
  app.use("/api/*", liveAnswer(app));
  app.use(
    "/api/*",
    deps.metrics.middleware,
    bodyLimit,
    apiVersionCheck,
    originCheck,
    maintenance.refuseWrites,
  );
  app.route("/api", commonRoutes);
  app.use("/api/*", noStore);
  for (const [path, module] of Object.entries(deps.modules.publicRoutes))
    app.route(prefixOf(path), module.publicRoutes);
  app.use("/api/*", signin.sessionCheck, sameAccount, runDailyTasks(dailyTasks), tellOnceBack, idempotency);
  for (const [path, module] of Object.entries(deps.modules.routes)) app.route(prefixOf(path), module.routes);
  return app;
};

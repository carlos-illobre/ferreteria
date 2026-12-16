// The HTTP server (ADR-0028), in order: health, the built frontend, body size, API version, Origin, public
// routes, session, idempotency, ETag, the feature routes. Each feature's routes mount at /api/<feature>.
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { etag } from "hono/etag";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { answerError } from "./answerError";
import type { AppEnv } from "./appEnv";
import { ApiError } from "./apiError";
import { apiVersionCheck } from "./apiVersionCheck";
import type { Clock } from "./clock";
import type { FeatureModules } from "./featureModules";
import { idempotency } from "./idempotency";
import { originCheck } from "./originCheck";
import { sessionCheck } from "./sessionCheck";
import { staticFrontend } from "./staticFrontend";

// Larger bodies (photos, sheets) get their own limit on their route; Caddy cuts them first (ADR-0043 §5).
const maxBodyBytes = 100 * 1024;

export interface ServerDeps {
  db: Kysely<Database>;
  clock: Clock;
  version: string;
  staticDir: string;
  modules: FeatureModules;
}

// "../sell/routes.ts" → "/api/sell".
const prefixOf = (path: string): string => `/api/${path.split("/")[1]}`;

const tooLarge = (): never => {
  throw new ApiError(413, "body_too_large", "The request is too large.");
};

export const createServer = (deps: ServerDeps): Hono<AppEnv> => {
  const app = new Hono<AppEnv>();
  app.onError(answerError);
  app.notFound((c) => c.json({ code: "not_found", message: "Nothing here." }, 404));
  app.use(async (c, next) => {
    c.set("db", deps.db);
    c.set("clock", deps.clock);
    await next();
  });
  app.get("/api/health", (c) => c.json({ version: deps.version }));
  app.get("*", staticFrontend(deps.staticDir));
  app.use("/api/*", bodyLimit({ maxSize: maxBodyBytes, onError: tooLarge }), apiVersionCheck, originCheck);
  app.get("/api/*", etag());
  for (const [path, module] of Object.entries(deps.modules.publicRoutes))
    app.route(prefixOf(path), module.publicRoutes);
  app.use("/api/*", sessionCheck, idempotency);
  for (const [path, module] of Object.entries(deps.modules.routes)) app.route(prefixOf(path), module.routes);
  return app;
};

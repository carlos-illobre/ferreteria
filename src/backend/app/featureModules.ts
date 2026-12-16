// What each feature plugs into the server, found by glob so a feature adds files and touches no shared one
// (plan «Cómo no chocan»): <feature>/routes.ts (with session), publicRoutes.ts (without) and onStart.ts.
import type { Hono } from "hono";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "./appEnv";
import type { Clock } from "./clock";

export interface FeatureModules {
  routes: Record<string, { routes: Hono<AppEnv> }>;
  publicRoutes: Record<string, { publicRoutes: Hono<AppEnv> }>;
  onStart: Record<string, { onStart: (start: { db: Kysely<Database>; clock: Clock }) => Promise<void> }>;
}

export const featureModules: FeatureModules = {
  routes: import.meta.glob("../*/routes.ts", { eager: true }),
  publicRoutes: import.meta.glob("../*/publicRoutes.ts", { eager: true }),
  onStart: import.meta.glob("../*/onStart.ts", { eager: true }),
};

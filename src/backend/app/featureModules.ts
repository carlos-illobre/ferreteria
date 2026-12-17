// What each feature plugs into the server, found by glob so a feature adds files and touches no shared one
// (plan «Cómo no chocan»): <feature>/routes.ts (with session), publicRoutes.ts (without) and onStart.ts.
import type { Hono } from "hono";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "./appEnv";
import type { Clock } from "./clock";

// What a start task gets: the database, the clock and the folder of the stored files (ADR-0026 §2).
export interface StartContext {
  db: Kysely<Database>;
  clock: Clock;
  filesDir: string;
}

export interface FeatureModules {
  routes: Record<string, { routes: Hono<AppEnv> }>;
  publicRoutes: Record<string, { publicRoutes: Hono<AppEnv> }>;
  onStart: Record<string, { onStart: (start: StartContext) => Promise<void> }>;
}

export const featureModules: FeatureModules = {
  routes: import.meta.glob("../*/routes.ts", { eager: true }),
  publicRoutes: import.meta.glob("../*/publicRoutes.ts", { eager: true }),
  onStart: import.meta.glob("../*/onStart.ts", { eager: true }),
};

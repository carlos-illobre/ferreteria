// What each feature plugs into the server, found by glob so a feature adds files and touches no shared one
// (plan «Cómo no chocan»): <feature>/routes.ts (with session), publicRoutes.ts (without) and onStart.ts, which may
// leave work for once the server listens.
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

// What a start task leaves for after the server listens (S3 SRV-4): work that waits on another service, so the start
// never does.
export type AfterListen = () => Promise<void>;

export interface FeatureModules {
  routes: Record<string, { routes: Hono<AppEnv> }>;
  publicRoutes: Record<string, { publicRoutes: Hono<AppEnv> }>;
  onStart: Record<string, { onStart: (start: StartContext) => Promise<void> | Promise<AfterListen> }>;
}

export const featureModules: FeatureModules = {
  routes: import.meta.glob("../*/routes.ts", { eager: true }),
  publicRoutes: import.meta.glob("../*/publicRoutes.ts", { eager: true }),
  onStart: import.meta.glob("../*/onStart.ts", { eager: true }),
};

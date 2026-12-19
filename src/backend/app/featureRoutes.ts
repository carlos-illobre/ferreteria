// Tests only (ADR-0046, ADR-0047 §3): every route of every <feature>/routes.ts once, with its full path and its
// first handler (the allow guard each must start with), for the tests that walk them all.
import type { Hono } from "hono";
import type { AppEnv } from "./appEnv";

export interface FeatureRoute {
  method: string;
  path: string;
  first: unknown;
}

// Hono lists each handler of a route apart, in order: the first of each method and path is its guard.
export const featureRoutes = (modules: Record<string, { routes: Hono<AppEnv> }>): FeatureRoute[] => {
  const all = Object.entries(modules).flatMap(([file, { routes }]) =>
    routes.routes
      .filter((route) => route.method !== "ALL")
      .map(({ method, path, handler }) => ({
        method,
        path: `/api/${file.split("/")[1]}${path}`,
        first: handler,
      })),
  );
  return all.filter(
    (route, index) =>
      all.findIndex(({ method, path }) => method === route.method && path === route.path) === index,
  );
};

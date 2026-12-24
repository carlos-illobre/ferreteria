// Tests only (ADR-0046, ADR-0047 §3): every route of every <feature>/routes.ts once, with its full path and its
// handlers in order (the first, the allow guard each must start with; next, the audit of an action), for the tests that
// walk them all.
import type { Hono } from "hono";
import type { AppEnv } from "./appEnv";

export interface FeatureRoute {
  method: string;
  path: string;
  first: unknown;
  handlers: unknown[];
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
  const isSame = (one: { method: string; path: string }, other: { method: string; path: string }): boolean =>
    one.method === other.method && one.path === other.path;
  return all
    .filter((route, index) => all.findIndex((other) => isSame(other, route)) === index)
    .map((route) => ({
      ...route,
      handlers: all.filter((other) => isSame(other, route)).map(({ first }) => first),
    }));
};

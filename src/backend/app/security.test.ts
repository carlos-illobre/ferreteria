// The security test (ADR-0046, ADR-0043 §4–5): it walks every route of every <feature>/routes.ts, so a new
// route is covered without writing anything: 401 without session, 403 from another site, 413 with too much
// body. The probe stands for the features until the first one exists.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "./appEnv";
import { featureModules } from "./featureModules";
import { isRead } from "./isRead";
import { testApp } from "./testApp";

const probe = new Hono<AppEnv>().get("/screen", (c) => c.json({})).post("/action", (c) => c.json({}));
const modules = { ...featureModules.routes, "../probe/routes.ts": { routes: probe } };

const routes = Object.entries(modules).flatMap(([file, { routes }]) =>
  routes.routes
    .filter((route) => route.method !== "ALL")
    .map((route) => ({ method: route.method, path: `/api/${file.split("/")[1]}${route.path}` })),
);
const actions = routes.filter((route) => !isRead(route.method));
const name = ({ method, path }: { method: string; path: string }): string => `${method} ${path}`;

describe("security of every route", () => {
  it.each(routes.map((route) => [name(route), route] as const))(
    "ADR-0043 §4: %s without session answers 401",
    async (_, { method, path }) => {
      const { request } = await testApp({ routes: modules });
      expect((await request(path, { method, headers: { Cookie: "" } })).status).toBe(401);
    },
  );

  it.each(actions.map((route) => [name(route), route] as const))(
    "ADR-0043 §4: %s from another site answers 403",
    async (_, { method, path }) => {
      const { request } = await testApp({ routes: modules });
      for (const origin of ["https://other.example", "", "null"]) {
        expect((await request(path, { method, headers: { Origin: origin } })).status).toBe(403);
      }
    },
  );

  it.each(actions.map((route) => [name(route), route] as const))(
    "ADR-0043 §5: %s with more than 100 KB of body answers 413",
    async (_, { method, path }) => {
      const { request } = await testApp({ routes: modules });
      const body = JSON.stringify({ text: "x".repeat(100 * 1024) });
      expect((await request(path, { method, body })).status).toBe(413);
    },
  );
});

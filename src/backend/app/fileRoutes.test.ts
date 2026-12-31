// ADR-0043 §3 and §5: Caddy's body limits per route (deploy/site.caddy) name exactly the routes whose backend
// takes a file: it walks every action of every <feature>/routes.ts, so a new photo or sheet route that is missing
// in Caddy (or a route that no longer takes one) fails here. A route takes a kind when it raises the body's
// limit to that kind's (saveFile, phonePhoto); every other route stays at requestBytes. Caddy's sizes are the same
// numbers as securityLimits (inventario de números §2): changing one is changing both.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { featureModules } from "./featureModules";
import { featureRoutes } from "./featureRoutes";
import { fileKinds } from "./fileKinds";
import { isRead } from "@modules/request-guard/server/isRead";
import { testApp } from "./testApp";

const site = readFileSync(new URL("../../../deploy/site.caddy", import.meta.url), "utf8").split("\n");

// The path lines inside a matcher's block, in order.
const pathsIn = (matcher: string): string[][] => {
  const start = site.findIndex((line) => line.trim() === `@${matcher} {`);
  const end = site.findIndex((line, index) => index > start && line === "\t}");
  return site
    .slice(start, end)
    .filter((line) => line.trim().startsWith("path "))
    .map((line) => line.trim().split(/\s+/).slice(1).sort());
};

const actions = featureRoutes(featureModules.routes).filter((route) => !isRead(route.method));

// The kinds whose limit each route raises the body to (saveFile, phonePhoto): every read of a kind's maxBytes
// is noted for the request in flight.
const raised = new Map<string, Set<string>>();
let inFlight = "";
for (const kind of Object.values(fileKinds)) {
  const { maxBytes } = kind;
  Object.defineProperty(kind, "maxBytes", {
    get: () => {
      raised.get(inFlight)?.add(kind.contentType);
      return maxBytes;
    },
  });
}

// Each request on its own app: one may close the session (Salir).
const routesRaisingTo = async (contentType: string): Promise<string[]> => {
  for (const { method, path } of actions) {
    const { request } = await testApp();
    inFlight = path;
    raised.set(path, new Set());
    await request(path, { method, body: new Uint8Array(16), headers: { "Content-Type": contentType } });
  }
  return actions
    .map(({ path }) => path)
    .filter((path) => raised.get(path)?.has(contentType))
    .sort();
};

// Each test opens a new server per action of the API (64), whose first request also runs the day's tasks: slower than
// the default 5 s under a loaded machine.
describe("Caddy's body limits per route", { timeout: 20_000 }, () => {
  it("ADR-0043 §3: the 5 MiB of a photo, only on the routes that take one", async () => {
    const [photo] = pathsIn("photo");
    expect(photo).toEqual(await routesRaisingTo(fileKinds.webp.contentType));
    expect(pathsIn("other")[0]).toEqual(photo);
  });

  it("ADR-0043 §3: the 20 MiB of a sheet, only on the routes that take one", async () => {
    const [sheet] = pathsIn("sheet");
    expect(sheet).toEqual(await routesRaisingTo(fileKinds.csv.contentType));
    expect(pathsIn("other")[1]).toEqual(sheet);
  });

  it("ADR-0051 §4, RF-PN-19: the 512 KiB of a diagram, only on the route that saves one", async () => {
    const [diagram] = pathsIn("diagram");
    expect(diagram).toEqual(await routesRaisingTo(fileKinds.bpmn.contentType));
    expect(diagram).toEqual(["/api/processes/save"]);
    expect(pathsIn("other")[2]).toEqual(diagram);
  });
});

// Caddy's max_size of a matcher, in bytes.
const caddyBytes = (matcher: string): number => {
  const start = site.findIndex((line) => line.trim() === `request_body @${matcher} {`);
  const [, size, unit] = /max_size (\d+)(KiB|MiB)/.exec(site[start + 1] ?? "") ?? [];
  return Number(size) * (unit === "MiB" ? 1024 * 1024 : 1024);
};

describe("Caddy's sizes", () => {
  it("ADR-0043 §5, RF-CF-17: they are securityLimits' own", () => {
    expect([caddyBytes("photo"), caddyBytes("sheet"), caddyBytes("diagram"), caddyBytes("other")]).toEqual([
      securityLimits.photoBytes,
      securityLimits.sheetBytes,
      securityLimits.diagramBytes,
      securityLimits.requestBytes,
    ]);
    expect(Object.values(fileKinds).map(({ maxBytes }) => maxBytes)).toEqual([
      securityLimits.photoBytes,
      ...Array(3).fill(securityLimits.sheetBytes),
      securityLimits.diagramBytes,
    ]);
  });
});

// The Content-Type pattern of each header_regexp inside a matcher's block, in order (@other: one per `not`).
const typesIn = (matcher: string): string[] => {
  const start = site.findIndex((line) => line.trim() === `@${matcher} {`);
  const end = site.findIndex((line, index) => index > start && line === "\t}");
  return site
    .slice(start, end)
    .map((line) => /^header_regexp Content-Type (\S+)$/.exec(line.trim())?.[1])
    .filter((pattern): pattern is string => pattern !== undefined);
};

describe("Caddy's file types", () => {
  const kinds = {
    photo: [fileKinds.webp],
    sheet: [fileKinds.csv, fileKinds.xls, fileKinds.xlsx],
    diagram: [fileKinds.bpmn],
  };
  const all = Object.values(fileKinds).map(({ contentType }) => contentType);

  it("S6 DEP-2: each matcher takes its kinds' types, and @other leaves out the same ones", () => {
    expect(Object.keys(kinds).map((matcher) => typesIn(matcher))).toEqual(
      typesIn("other").map((pattern) => [pattern]),
    );
  });

  it("S6 DEP-2, DEP-3: a type takes its parameters but nothing glued after it, nor another kind's type", () => {
    Object.entries(kinds).forEach(([matcher, own], index) => {
      const [pattern] = typesIn(matcher);
      const type = new RegExp(pattern ?? "$^");
      const types = own.map(({ contentType }) => contentType);
      for (const contentType of types) {
        expect(
          [contentType, `${contentType}; charset=utf-8`, `${contentType} ;x`].map((value) =>
            type.test(value),
          ),
        ).toEqual([true, true, true]);
        expect(
          [`${contentType}foo`, `${contentType}+x`, `${contentType}/x`].some((value) => type.test(value)),
        ).toBe(false);
      }
      expect(all.filter((contentType) => type.test(contentType)).sort()).toEqual(types.sort());
      expect(typesIn("other")[index]).toBe(pattern);
    });
  });
});

describe("Caddy's Content-Security-Policy", () => {
  it("S6 DEP-1, DEP-2: exactly this one; forms only go to the site itself", () => {
    const csp = site
      .map((line) => /^\?Content-Security-Policy "(.*)"$/.exec(line.trim())?.[1])
      .filter(Boolean);
    expect(csp).toEqual([
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
    ]);
  });
});

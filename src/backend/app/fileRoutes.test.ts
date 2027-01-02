// ADR-0043 §5, ADR-0068 §2: the routes that take a body larger than requestBytes, and up to how much: the server's own limit, the only
// one there is. It walks every action of every <feature>/routes.ts: a route that starts taking a photo, a sheet or a diagram
// (or stops) is decided on purpose here. A route takes a kind when it raises the body's
// limit to that kind's (saveFile, phonePhoto); every other route stays at requestBytes. That a request over it is refused, over real HTTP:
// sentOverHttp.test.ts.
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { featureModules } from "./featureModules";
import { featureRoutes } from "./featureRoutes";
import { fileKinds } from "./fileKinds";
import { isRead } from "@modules/request-guard/server/isRead";
import { testApp } from "./testApp";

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

const photo = [
  "/api/catalog/photo",
  "/api/customers/logo",
  "/api/expenses/read",
  "/api/feedback/shot",
  "/api/invoices/read",
  "/api/receive/phonePhoto",
  "/api/receive/read",
  "/api/sales/readNotebook",
];

// Each test opens a new server per action of the API (64), whose first request also runs the day's tasks: slower than
// the default 5 s under a loaded machine.
describe("the body limits per route", { timeout: 20_000 }, () => {
  it("ADR-0043 §5: the 5 MiB of a photo, only on the routes that take one", async () => {
    expect(await routesRaisingTo(fileKinds.webp.contentType)).toEqual(photo);
  });

  it("ADR-0043 §5: the 20 MiB of a sheet, only on the route that takes one", async () => {
    for (const { contentType } of [fileKinds.csv, fileKinds.xls, fileKinds.xlsx])
      expect(await routesRaisingTo(contentType)).toEqual(["/api/lists/sheet"]);
  });

  it("ADR-0051 §4, RF-PN-19: the 512 KiB of a diagram, only on the route that saves one", async () => {
    expect(await routesRaisingTo(fileKinds.bpmn.contentType)).toEqual(["/api/processes/save"]);
  });

  it("ADR-0043 §5, RF-CF-17: the sizes are securityLimits' own", () => {
    expect(Object.values(fileKinds).map(({ maxBytes }) => maxBytes)).toEqual([
      securityLimits.photoBytes,
      ...Array(3).fill(securityLimits.sheetBytes),
      securityLimits.diagramBytes,
    ]);
  });
});

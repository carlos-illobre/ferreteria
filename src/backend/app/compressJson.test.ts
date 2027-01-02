// ADR-0068 §3, ADR-0028 §4: the API's JSON compressed by the app itself: once, only when it is worth it and the client takes it,
// and never an answer that carries what opens something.
import { gunzipSync } from "node:zlib";
import { Hono } from "hono";
import { expect, it } from "vitest";
import type { AppEnv } from "./appEnv";
import { testApp } from "./testApp";

const rows = { rows: Array.from({ length: 200 }, (_, index) => ({ name: `producto ${String(index)}` })) };
const probe = new Hono<AppEnv>()
  .get("/rows", (c) => c.json(rows))
  .get("/short", (c) => c.json({ ok: true }))
  .get("/page", (c) => c.json(rows))
  .get("/photo", (c) => c.body(JSON.stringify(rows), 200, { "Content-Type": "image/webp" }))
  .get("/packed", (c) => c.json(rows, 200, { "Content-Encoding": "br" }));
const asked = async (path: string, encodings = "gzip, deflate, br, zstd"): Promise<Response> => {
  const { request } = await testApp({
    routes: { "../probe/routes.ts": { routes: probe }, "../secrets/routes.ts": { routes: probe } },
    publicRoutes: { "../login/publicRoutes.ts": { publicRoutes: probe } },
  });
  return request(path, { headers: { "Accept-Encoding": encodings } });
};
const encodingOf = (response: Response): string | null => response.headers.get("Content-Encoding");

it("ADR-0028 §4: a client that takes gzip gets it, and a cache in between tells them apart", async () => {
  const response = await asked("/api/probe/rows");
  const bytes = Buffer.from(await response.arrayBuffer());
  expect([encodingOf(response), response.headers.get("Vary")]).toEqual(["gzip", "Accept-Encoding"]);
  expect(JSON.parse(gunzipSync(bytes).toString())).toEqual(rows);
  expect(bytes.byteLength).toBeLessThan(JSON.stringify(rows).length / 4);
});

it.each([
  ["a client that does not take it", "/api/probe/rows", "identity"],
  ["one that refuses it", "/api/probe/rows", "gzip;q=0"],
  ["an answer too short", "/api/probe/short", "gzip"],
  ["a photo", "/api/probe/photo", "gzip"],
])("ADR-0068 §3: %s: as it is", async (_, path, encodings) => {
  const response = await asked(path, encodings);
  expect([response.status, encodingOf(response)]).toEqual([200, null]);
});

it("ADR-0068 §3: what is already compressed is not compressed again", async () => {
  const response = await asked("/api/probe/packed");
  expect([encodingOf(response), await response.json()]).toEqual(["br", rows]);
});

it.each(["/api/secrets/rows", "/api/login/rows"])(
  "ADR-0068 §3 (BREACH): %s may carry what opens something: nobody compresses it",
  async (path) => {
    const response = await asked(path);
    expect([encodingOf(response), response.headers.get("Cache-Control")]).toEqual([
      null,
      "private, no-store, no-transform",
    ]);
    expect(await response.json()).toEqual(rows);
  },
);

it("ADR-0068 §3: nor a refusal of one of those, from before its route", async () => {
  const { request } = await testApp();
  const refused = await request("/api/login/qr/new", { method: "POST", body: "x".repeat(200_000) });
  expect([refused.status, refused.headers.get("Cache-Control")]).toEqual([413, "no-transform"]);
});

// The catalog the devices keep (ADR-0029 §1–4, RF-LP-19, CU-06): the screen's data, the rows changed since a
// version, the ids to drop and the whole catalog gzipped.
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { databaseId } from "@backend/app/databaseId";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges, CatalogScreenData, FullCatalog } from "@shared/catalog/types";
import { seededApp } from "@backend/app/seededApp";
import { addProvisional, ids, provisionalId } from "./catalogFixtures";

const changes = async ({ request }: TestApp, since: number | string): Promise<CatalogChanges> =>
  (await request(`/api/catalog/changes?since=${since}`)).json() as Promise<CatalogChanges>;
const bump = (app: TestApp, id: string): Promise<number> =>
  app.db.transaction().execute((trx) => bumpCatalogVersion(trx, [id]));

describe("the rows changed since a version (ADR-0029 §2)", () => {
  it("ADR-0029 §2: since 0 every product; since a version, only what changed after it", async () => {
    const app = await seededApp();
    const all = await changes(app, 0);
    expect([all.version, all.rows.length, all.deletedIds]).toEqual([1, 8, []]);
    expect(await changes(app, 1)).toMatchObject({ version: 1, rows: [], deletedIds: [] });
    await bump(app, ids.wrench);
    const after = await changes(app, 1);
    expect([after.version, after.rows.map(({ id }) => id)]).toEqual([2, [ids.wrench]]);
  });

  it("RF-VE-07, ADR-0029 §2: a product's new sale step reaches the devices with its next version", async () => {
    const app = await seededApp();
    await app.db.updateTable("product").set({ sale_step_milli: 250 }).where("id", "=", ids.cable).execute();
    expect((await changes(app, 1)).rows).toEqual([]);
    await bump(app, ids.cable);
    const after = await changes(app, 1);
    expect([after.version, after.rows.map(({ id, saleStep }) => [id, saleStep])]).toEqual([
      2,
      [[ids.cable, 0.25]],
    ]);
  });

  it("RF-CO-08, ADR-0029 §2: a provisional product once linked is dropped from the devices", async () => {
    const app = await seededApp();
    await addProvisional(app);
    expect((await changes(app, 1)).rows.map(({ id }) => id)).toEqual([provisionalId]);
    await app.db
      .updateTable("product")
      .set({ linked_product_id: ids.wrench })
      .where("id", "=", provisionalId)
      .execute();
    await bump(app, provisionalId);
    expect(await changes(app, 2)).toMatchObject({ version: 3, rows: [], deletedIds: [provisionalId] });
    expect((await changes(app, 0)).rows.map(({ id }) => id)).not.toContain(provisionalId);
  });

  it.each(["", "-1", "1.5", "abc"])(
    "ADR-0029 §2: since=%j is not a version and answers 400",
    async (since) => {
      const response = await (await seededApp()).request(`/api/catalog/changes?since=${since}`);
      expect([response.status, await response.json()]).toMatchObject([400, { code: "invalid_since" }]);
    },
  );

  it("ADR-0029 §2: without since it answers 400", async () => {
    expect((await (await seededApp()).request("/api/catalog/changes")).status).toBe(400);
  });
});

describe("the whole catalog (ADR-0029 §4, RF-LP-19)", () => {
  it("RF-LP-19: every row and its version, as a gzip file with its length", async () => {
    const app = await seededApp();
    await addProvisional(app);
    const response = await app.request("/api/catalog/full");
    const bytes = new Uint8Array(await response.arrayBuffer());
    const full = JSON.parse(gunzipSync(bytes).toString()) as FullCatalog;
    expect(response.headers.get("Content-Type")).toBe("application/gzip");
    expect(response.headers.get("Content-Length")).toBe(String(bytes.byteLength));
    expect(full).toEqual({
      databaseId: await databaseId(app.db),
      version: 2,
      rows: (await changes(app, 0)).rows,
      bestSellers: { mark: expect.any(String), ids: [] },
    });
    expect(full.rows).toHaveLength(9);
  });
});

describe("Productos (CU-06, RF-LP-08, RF-PR-02)", () => {
  it("RF-LP-08, RF-PR-02: every supplier by name and the markups of Administración", async () => {
    const app = await seededApp();
    await app.db
      .insertInto("param")
      .values({ id: "pcts0", value_e4: 4_000_000, updated_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    const screen = (await (await app.request("/api/catalog/catalog")).json()) as CatalogScreenData;
    expect(screen).toEqual({ suppliers: ["3GE", "ERPA", "IXNOVA"], markups: [400, 200, 100, 50, 25] });
  });
});

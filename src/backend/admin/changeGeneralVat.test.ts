// RF-PR-16 RF-LP-06 ADR-0065: the general VAT rate of Administración: what it reprices at once, what it does not touch, and
// that by default no price changes.
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { eventText, openChannel } from "@backend/app/eventsFixtures";
import { postJson } from "@backend/app/postJson";
import { sellProducts } from "@backend/app/sellProducts";
import { seededApp } from "@backend/app/seededApp";
import { tempFolder } from "@backend/app/tempFolder";
import type { TestApp } from "@backend/app/testApp";
import { openDatabase } from "@backend/db/dialect";
import { commonIds } from "@backend/db/seed/commonIds";
import { seedFile } from "@backend/db/seed/seedFile";
import type { CatalogRow } from "@shared/catalog/types";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { PriceFacts } from "@shared/sell/types";

const { products } = commonIds;
let app: TestApp;
beforeEach(async () => {
  app = await seededApp();
});

const save = (vat: number): Promise<Response> =>
  app.request("/api/admin/params", postJson({ values: { vat } }));
const rateOf = async (id: string): Promise<number | undefined> =>
  (await sellProducts(app.db, [id])).get(id)?.vatRate;
const version = async (): Promise<number> =>
  (await app.db.selectFrom("counter").select("value").where("name", "=", "catalog").executeTakeFirstOrThrow())
    .value;
const since = async (from: number): Promise<CatalogRow[]> =>
  ((await (await app.request(`/api/catalog/changes?since=${from}`)).json()) as { rows: CatalogRow[] }).rows;

describe("the general VAT rate", () => {
  it("RF-PR-16: with the initial rate no price of the seed changes: each is its list with the fixed 21 % there was", async () => {
    const file = join(tempFolder(), "seed.db");
    await seedFile(file, new Date("2026-12-16T15:00:00.000Z"));
    const db = openDatabase(file);
    const rows = await db.selectFrom("product").select(["id", "list_price_e4"]).execute();
    const priced = await sellProducts(
      db,
      rows.map(({ id }) => id),
      { isAnyStatus: true },
    );
    await db.destroy();
    expect(rows.length).toBeGreaterThanOrEqual(10);
    for (const { id, list_price_e4 } of rows) {
      const facts = priced.get(id) as PriceFacts;
      const off = 1 - (facts.lastOrderDiscount ?? 0) / 100;
      const before = (Number(list_price_e4) / 10_000) * off * (1 + 21 / 100) * (1 + 100 / 100);
      expect(priceFromCost(facts, 100, null).unitPrice).toBe(before);
    }
  });

  it("RF-PR-16: changing it reprices the products whose list says no rate, and only those", async () => {
    expect((await save(10.5)).status).toBe(200);
    expect(await rateOf(products.wrench)).toBe(10.5);
    expect(await rateOf(products.cable)).toBe(10.5);
    // IXNOVA's list says 21 % for each of its products.
    expect(await rateOf(products.silicone)).toBe(21);
  });

  it("RF-PR-16 ADR-0029 §3: the open devices are told, and get the repriced products alone", async () => {
    const before = await version();
    const channel = await openChannel(app);
    await save(27);
    const told = eventText("catalogChanged", { version: before + 1 });
    await vi.waitUntil(async () => (await channel.next()).includes(told));
    await channel.close();
    const rows = await since(before);
    expect(rows.find(({ id }) => id === products.wrench)?.vatRate).toBe(27);
    expect(rows.some(({ id }) => id === products.silicone)).toBe(false);
  });

  it("RF-PR-16: saved as it was, or another parameter, nothing is downloaded again nor kept as a change", async () => {
    const before = await version();
    await save(21);
    await app.request("/api/admin/params", postJson({ values: { round: 500 } }));
    expect(await version()).toBe(before);
    expect(await app.db.selectFrom("general_vat_change").selectAll().execute()).toEqual([]);
  });

  it("ADR-0065: two changes in the same instant keep the rate there was before both", async () => {
    await save(10.5);
    await save(27);
    const kept = await app.db.selectFrom("general_vat_change").select("before_e2").execute();
    expect(kept).toEqual([{ before_e2: 2100 }]);
    expect(await rateOf(products.wrench)).toBe(27);
  });

  it.each([-1, 100.5, 10.555])("RF-PR-16: %f is not a rate: nothing changes", async (vat) => {
    expect((await save(vat)).status).toBe(400);
    expect(await rateOf(products.wrench)).toBe(21);
  });
});

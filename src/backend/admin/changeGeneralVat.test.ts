// RF-PR-16 RF-LP-06 ADR-0065: the general VAT rate of Administración: what it reprices at once, what it does not touch, and
// that by default no price changes.
import { beforeEach, describe, expect, it } from "vitest";
import { eventText, openChannel } from "@backend/app/eventsFixtures";
import { postJson } from "@backend/app/postJson";
import { sellProducts } from "@backend/app/sellProducts";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { CatalogRow } from "@shared/catalog/types";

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
  it("RF-PR-16: with the initial rate every product of the seed has the one it had: 21 %", async () => {
    const rows = await app.db.selectFrom("product").select("vat_rate_e2").execute();
    expect(rows.length).toBeGreaterThan(8);
    expect(new Set(rows.map(({ vat_rate_e2 }) => vat_rate_e2))).toEqual(new Set([2100]));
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
    expect(await channel.next()).toBe(eventText("catalogChanged", { version: before + 1 }));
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

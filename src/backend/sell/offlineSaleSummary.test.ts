// RF-SC-16: how a sale that waits for a review reads.
import { expect, it } from "vitest";
import { wrenchSale } from "./offlineSaleFixtures";
import type { OfflineSummary } from "@backend/app/appOfflineKind";
import { seededApp } from "@backend/app/seededApp";
import { bag, bagApp, sellBy } from "@backend/app/saleUnitFixtures";
import { offlineSaleSummary } from "./offlineSaleSummary";
import { addCustomers, customerIds, ids, line } from "./sellFixtures";

const summaryOf = async (data: unknown) => {
  const { db } = await seededApp();
  return db.transaction().execute((trx) => offlineSaleSummary(trx, data));
};

const cables = Array.from({ length: 20 }, () => line(ids.cable));
const many = { ...wrenchSale, lines: [line(ids.wrench), line("gone"), ...cables] };

it("how many products, for how much and how it was paid", async () => {
  expect(await summaryOf(many)).toMatchObject({
    subject: expect.stringMatching(/^22 productos · \$ 18\.000 · Efectivo$/),
  });
});

it("each product with its name of today, also one that is gone; the rest, how many", async () => {
  const { facts } = (await summaryOf(many)) as OfflineSummary;
  expect(facts).toHaveLength(21);
  expect(facts.map(([name]) => name)[1]).toBe("Un producto que ya no está");
  expect(facts.at(-1)).toEqual(["Y además", "2 productos"]);
});

it("RV-4: who bought it, and how many of each", async () => {
  const app = await seededApp();
  await addCustomers(app);
  const { db } = app;
  const lines = [line(ids.wrench, { quantity: 2 }), line(ids.cable, { quantity: 12.5 })];
  const factsFor = async (customerId: string) => {
    const summary = await db
      .transaction()
      .execute((trx) => offlineSaleSummary(trx, { ...wrenchSale, lines, customerId }));
    return summary?.facts.map(([label, value]) => `${label}: ${value}`);
  };
  expect(await factsFor(customerIds.plain)).toEqual([
    "Cliente: Constructora Los Álamos",
    expect.stringMatching(/: 2 un\. · \$ /),
    expect.stringMatching(/: 12,5 m · \$ /),
  ]);
  expect((await factsFor("gone"))?.[0]).toBe("Cliente: Uno que ya no está");
});

it("RF-VE-18: in the unit it was sold in, whatever the product is sold by now", async () => {
  const app = await bagApp();
  await sellBy(app, ["kg", 25]);
  const lines = [line(bag), line(bag, { unit: null }), line(bag, { quantity: 0.3, unit: "kg" })];
  const summary = await app.db
    .transaction()
    .execute((trx) => offlineSaleSummary(trx, { ...wrenchSale, lines }));
  expect(summary?.facts.map(([, value]) => value.split(" · ")[0])).toEqual(["1 un.", "1 un.", "0,3 kg"]);
});

it("null when it is no sale", async () => {
  expect(await summaryOf({ total: 1 })).toBeNull();
});

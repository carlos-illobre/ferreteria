// RF-SC-16 (ADR-0060 §5): what nobody can accept stays for review whoever decides it: recording it again finds it.
import { expect, it } from "vitest";
import { ForReview } from "@modules/offline-queue/server/forReview";
import type { TestApp } from "@backend/app/testApp";
import { setUp, sold, wrenchSale } from "./offlineSaleFixtures";
import { recordOfflineSale } from "./recordOfflineSale";
import { line } from "./sellFixtures";

const now = new Date("2026-12-16T15:00:00.000Z");

const recordAnyway = ({ db, userId }: TestApp, change: object) =>
  db.transaction().execute((trx) =>
    recordOfflineSale(trx, {
      ...{ id: "sale-1", kind: "sale", version: 1, data: { ...wrenchSale, ...change } },
      ...{ userId, doneAt: now, isExact: true, now },
    }),
  );

it.each([
  ["product_not_found", { lines: [line("nothing")] }],
  ["customer_not_found", { customerId: "nobody" }],
])("%s", async (reason, change) => {
  const { app } = await setUp();
  await expect(recordAnyway(app, change)).rejects.toEqual(new ForReview([reason]));
  expect(await sold(app)).toEqual([]);
});

it("a failure of the server is one, not a reason", async () => {
  const { app } = await setUp();
  await app.db.schema.alterTable("supplier").renameTo("away").execute();
  await app.db.schema.alterTable("product").renameTo("gone").execute();
  await expect(recordAnyway(app, {})).rejects.toThrow("no such table");
});

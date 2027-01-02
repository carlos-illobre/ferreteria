// CU-08, RF-IN-01, RF-IN-02: the stock moves only through the ledger, and a counted product left below zero
// opens an anomaly.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { seed } from "@backend/db/seed/common";
import { commonIds } from "@backend/db/seed/commonIds";
import type { Database } from "@backend/db/schema";
import { moveStock, type StockMove } from "./moveStock";
import { testApp } from "./testApp";

const now = new Date("2026-12-16T15:00:00.000Z");
const productId = commonIds.products.wrench;
const userId = commonIds.users[0];

const withProduct = async (stockMilli: number, isCounted: 0 | 1): Promise<Kysely<Database>> => {
  const { db } = await testApp();
  await seed(db, now);
  await db
    .updateTable("product")
    .set({ stock_milli: stockMilli, is_counted: isCounted })
    .where("id", "=", productId)
    .execute();
  return db;
};

// The move without what every one of these tests shares.
type Change = StockMove extends infer Move
  ? Move extends StockMove
    ? Omit<Move, keyof Shared>
    : never
  : never;
type Shared = { productId: string; originId: string | null; userId: string; now: Date };
const move = (db: Kysely<Database>, change: Change): Promise<void> =>
  db
    .transaction()
    .execute((trx) => moveStock(trx, { productId, originId: "origin-1", userId, now, ...change }));
const product = (db: Kysely<Database>) =>
  db
    .selectFrom("product")
    .select(["name", "stock_milli", "is_counted", "catalog_version"])
    .where("id", "=", productId)
    .executeTakeFirstOrThrow();
// Without the seed's first counts.
const moves = (db: Kysely<Database>) => db.selectFrom("stock_movement").where("origin_id", "=", "origin-1");
const anomalies = (db: Kysely<Database>) => db.selectFrom("anomaly").selectAll().execute();

describe("moveStock", () => {
  it.each([
    {
      name: "sale subtracts",
      change: { kind: "sale", quantityMilli: 2000, soldBy: {} },
      after: 3000,
      moved: -2000,
    },
    {
      name: "return adds",
      change: { kind: "return", quantityMilli: 1000, soldBy: {} },
      after: 6000,
      moved: 1000,
    },
    { name: "receiving adds", change: { kind: "receiving", quantityMilli: 1000 }, after: 6000, moved: 1000 },
    { name: "count sets the count", change: { kind: "count", countedMilli: 4500 }, after: 4500, moved: -500 },
  ] as const)("RF-IN-01, CU-08: a $name", async ({ change, after, moved }) => {
    const db = await withProduct(5000, 1);
    await move(db, change);
    expect((await product(db)).stock_milli).toBe(after);
    expect(await moves(db).select(["kind", "quantity_milli", "stock_after_milli"]).execute()).toEqual([
      { kind: change.kind, quantity_milli: moved, stock_after_milli: after },
    ]);
  });

  it("RF-IN-01, CU-08: a write-off subtracts and keeps its reason, origin, day and user", async () => {
    const db = await withProduct(5000, 1);
    await move(db, {
      kind: "writeOff",
      quantityMilli: 1000,
      reason: "other",
      reasonText: "Muestra",
    });
    expect(await moves(db).selectAll().executeTakeFirstOrThrow()).toEqual(
      expect.objectContaining({
        kind: "writeOff",
        quantity_milli: -1000,
        stock_after_milli: 4000,
        write_off_reason: "other",
        reason_text: "Muestra",
        origin_id: "origin-1",
        user_id: userId,
        day: "2026-12-16",
      }),
    );
  });

  it("RF-IN-02: the first count makes the product counted", async () => {
    const db = await withProduct(-3000, 0);
    await move(db, { kind: "count", countedMilli: 2000 });
    expect(await product(db)).toEqual(expect.objectContaining({ stock_milli: 2000, is_counted: 1 }));
  });

  it("ADR-0029 §2: every movement changes the product row the devices keep", async () => {
    const db = await withProduct(5000, 1);
    await move(db, { kind: "sale", quantityMilli: 1000, soldBy: {} });
    expect((await product(db)).catalog_version).toBe(2);
  });

  const sale = { kind: "sale", quantityMilli: 2000, soldBy: {} } as const;
  const writeOff = { quantityMilli: 2000, kind: "writeOff", reason: "breakage", reasonText: null } as const;
  // Each case takes away 2 units from the stock before.
  it.each([
    { name: "a sale, counted, 1 → −1", counted: 1, before: 1000, change: sale, opens: 1 },
    { name: "a sale, counted, 0 → −2", counted: 1, before: 0, change: sale, opens: 1 },
    { name: "a write-off, counted, 1 → −1", counted: 1, before: 1000, change: writeOff, opens: 1 },
    { name: "a sale, counted, 2 → 0", counted: 1, before: 2000, change: sale, opens: 0 },
    { name: "a sale, counted, already −1 → −3", counted: 1, before: -1000, change: sale, opens: 0 },
    { name: "a sale, uncounted (RF-IN-02), 1 → −1", counted: 0, before: 1000, change: sale, opens: 0 },
  ] as const)(
    "CU-08 «Anomalías que genera»: $name opens $opens",
    async ({ counted, before, change, opens }) => {
      const db = await withProduct(before, counted);
      await move(db, change);
      expect(await anomalies(db)).toHaveLength(opens);
    },
  );

  it("CU-08 «Anomalías que genera»: the negative-stock anomaly says which product, how much and where from", async () => {
    const db = await withProduct(1000, 1);
    await move(db, { kind: "sale", quantityMilli: 3000, soldBy: {} });
    const { id } = await moves(db).select("id").executeTakeFirstOrThrow();
    expect(await anomalies(db)).toEqual([
      expect.objectContaining({
        type: "negativeStock",
        key: `negativeStock:${id}`,
        subject: (await product(db)).name,
        data: JSON.stringify({ productId, stockMilli: -2000 }),
        origin_id: "origin-1",
        user_id: userId,
      }),
    ]);
  });
});

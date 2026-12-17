// CU-08, RF-IN-01, RF-IN-02: the stock changes only through a movement, written to the ledger with its origin,
// day and user in the same transaction as the balance. Sales and write-offs subtract, returns and receivings
// add, a count sets the counted value and makes the product counted. A movement that takes a counted product
// below zero opens an anomaly (CU-08); an uncounted one never does (RF-IN-02).
import type { Insertable, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import type { WriteOffReason } from "@backend/db/tables/common";
import { forUpdate } from "@backend/db/dialect";
import { bumpCatalogVersion } from "./bumpCatalogVersion";
import { businessDay } from "./businessDay";
import { newId } from "./newId";
import { openAnomaly } from "./openAnomaly";

export type StockMove = { productId: string; originId: string | null; userId: string; now: Date } & (
  | { kind: "sale" | "return" | "receiving"; quantityMilli: number }
  | { kind: "writeOff"; quantityMilli: number; reason: WriteOffReason; reasonText: string | null }
  | { kind: "count"; countedMilli: number }
);

const signs = { sale: -1, writeOff: -1, return: 1, receiving: 1 };

interface Moved {
  name: string;
  before: number;
  after: number;
  isCounted: boolean;
}

// Add or subtract in SQL (ADR-0022 §5); the balance before is the one after minus the change.
const addStock = async (trx: Transaction<Database>, productId: string, change: number): Promise<Moved> => {
  const row = await trx
    .updateTable("product")
    .set((eb) => ({ stock_milli: eb("stock_milli", "+", change) }))
    .where("id", "=", productId)
    .returning(["name", "stock_milli", "is_counted"])
    .executeTakeFirstOrThrow();
  return {
    name: row.name,
    before: row.stock_milli - change,
    after: row.stock_milli,
    isCounted: row.is_counted === 1,
  };
};

// A count replaces the balance: read it locked, then write (ADR-0022 §5).
const setStock = async (trx: Transaction<Database>, productId: string, counted: number): Promise<Moved> => {
  const row = await forUpdate(
    trx.selectFrom("product").select(["name", "stock_milli"]).where("id", "=", productId),
  ).executeTakeFirstOrThrow();
  await trx
    .updateTable("product")
    .set({ stock_milli: counted, is_counted: 1 })
    .where("id", "=", productId)
    .execute();
  return { name: row.name, before: row.stock_milli, after: counted, isCounted: true };
};

const isNewlyNegative = (moved: Moved): boolean => moved.isCounted && moved.before >= 0 && moved.after < 0;

const ledgerRow = (id: string, move: StockMove, moved: Moved): Insertable<Database["stock_movement"]> => ({
  id,
  product_id: move.productId,
  kind: move.kind,
  quantity_milli: moved.after - moved.before,
  stock_after_milli: moved.after,
  origin_id: move.originId,
  write_off_reason: move.kind === "writeOff" ? move.reason : null,
  reason_text: move.kind === "writeOff" ? move.reasonText : null,
  user_id: move.userId,
  created_at: move.now.toISOString(),
  day: businessDay(move.now),
});

export const moveStock = async (trx: Transaction<Database>, move: StockMove): Promise<void> => {
  const moved =
    move.kind === "count"
      ? await setStock(trx, move.productId, move.countedMilli)
      : await addStock(trx, move.productId, signs[move.kind] * move.quantityMilli);
  const id = newId(move.now);
  await trx
    .insertInto("stock_movement")
    .values(ledgerRow(id, move, moved))
    .execute();
  await bumpCatalogVersion(trx, [move.productId]);
  if (!isNewlyNegative(moved)) return;
  await openAnomaly(trx, {
    type: "negativeStock",
    key: id,
    subject: moved.name,
    data: { productId: move.productId, stockMilli: moved.after },
    originId: move.originId,
    userId: move.userId,
    now: move.now,
  });
};

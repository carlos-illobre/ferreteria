// RF-VE-14, ADR-0029 §8: the products in the order they sell: in how many sales each one was in the 90 days before today,
// voided ones aside. Whole days, so it hardly changes during one. What a provisional product sold counts for the listed
// one it was linked to (RF-CO-08). Only ids go out, with a mark of what the list says: no quantity nor amount, since
// whoever has the finder gets it, also without Reportes. Every device asks after every sale, and working the list out takes a
// tenth of a second with the shop's whole catalog, in which every other request waits (RNF-20 `time.server`): the last one
// is kept in memory while nothing that decides it changed.
import { createHash } from "node:crypto";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { BestSellers } from "@shared/catalog/types";
import { businessDay } from "./businessDay";

const DAYS = 90;

// Few: distinct makes SQLite read them once, instead of looking each line's product up.
const linkedProducts = (db: Kysely<Database>) =>
  db
    .selectFrom("product")
    .select(["id", "linked_product_id"])
    .distinct()
    .where("linked_product_id", "is not", null)
    .as("linked");

const soldSince = (db: Kysely<Database>, today: string) =>
  db
    .selectFrom("sale")
    .innerJoin("sale_line as line", "line.sale_id", "sale.id")
    .leftJoin(linkedProducts(db), "linked.id", "line.product_id")
    .select((eb) => [
      eb.fn.coalesce("linked.linked_product_id", "line.product_id").as("product_id"),
      eb.fn.count<number | string>("sale.id").distinct().as("sales"),
    ])
    .where("sale.day", ">=", addDays(today, -DAYS))
    .where("sale.day", "<", today)
    .where("sale.voided_at", "is", null)
    .groupBy((eb) => eb.fn.coalesce("linked.linked_product_id", "line.product_id"));

// What decides the list: the day, the sales counted, the voided ones and the products linked. The last three only grow, so
// the same numbers are the same sales. A product's text that changes only breaks ties, and waits for the next list.
const decidedBy = async (db: Kysely<Database>, today: string): Promise<string> => {
  const sales = await db
    .selectFrom("sale")
    .select((eb) => [
      eb.fn.countAll<number | string>().as("all"),
      eb.fn.count<number | string>("voided_at").as("voided"),
    ])
    .where("day", ">=", addDays(today, -DAYS))
    .where("day", "<", today)
    .executeTakeFirstOrThrow();
  const products = await db
    .selectFrom("product")
    .select((eb) => eb.fn.count<number | string>("linked_product_id").as("linked"))
    .executeTakeFirstOrThrow();
  return [today, sales.all, sales.voided, products.linked].join();
};

const compareTexts = (a: string, b: string): number => Number(a > b) - Number(a < b);

const workedOut = async (db: Kysely<Database>, today: string): Promise<BestSellers> => {
  const rows = await db
    .selectFrom(soldSince(db, today).as("counted"))
    .innerJoin("product", "product.id", "counted.product_id")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "product.search_text", "supplier.name as supplier", "counted.sales"])
    .execute();
  // With the same sales, the finder's own tie-break. Compared here: each database orders texts its own way.
  const ids = rows
    .sort(
      (a, b) =>
        Number(b.sales) - Number(a.sales) ||
        compareTexts(a.search_text, b.search_text) ||
        compareTexts(a.supplier, b.supplier) ||
        compareTexts(a.id, b.id),
    )
    .map(({ id }) => id);
  return { mark: createHash("sha256").update(ids.join()).digest("hex").slice(0, 16), ids };
};

// By database: a test has its own.
const lastOf = new WeakMap<Kysely<Database>, { key: string; bestSellers: BestSellers }>();

export const bestSellersOf = async (db: Kysely<Database>, now: Date): Promise<BestSellers> => {
  const today = businessDay(now);
  const key = await decidedBy(db, today);
  const last = lastOf.get(db);
  if (last?.key === key) return last.bestSellers;
  const bestSellers = await workedOut(db, today);
  lastOf.set(db, { key, bestSellers });
  return bestSellers;
};

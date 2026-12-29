// RF-IN-10, RF-IN-13: the figures of Inventario compared with the ones worked out the plain way (app/booksFixtures) over an
// invented year seen from many moments: the progress, what each product sold, its last count and what to count next.
import { beforeAll, expect, it } from "vitest";
import { type Books, moments, progressFigures, soldSince, yearBooks } from "@backend/app/booksFixtures";
import { businessDay } from "@backend/app/businessDay";
import { importedWhen } from "@backend/app/importedWhen";
import type { ProductSales } from "@backend/app/countSales";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { CountFacts, CountSuggestion } from "@shared/count/types";
import { countScreen } from "./countScreen";

let books: Books;
beforeAll(async () => {
  books = await yearBooks();
}, 60_000);

// The best sellers among the ones not counted yet, a linked one and a discontinued one aside.
const nextOf = async (
  sold: Map<string, ProductSales>,
): Promise<Pick<CountSuggestion, "productId" | "sales">[]> => {
  const products = await books.db.selectFrom("product").selectAll().orderBy("id").execute();
  return products
    .filter(({ is_counted, linked_product_id }) => is_counted === 0 && linked_product_id === null)
    .filter(({ status }) => status !== "discontinued")
    .map(({ id }) => ({ productId: id, sales: sold.get(id)?.sales ?? 0 }))
    .filter(({ sales }) => sales > 0)
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 3);
};

const factsOf = async (sold: Map<string, ProductSales>, now: Date): Promise<Record<string, CountFacts>> => {
  const moves = await books.db.selectFrom("stock_movement").selectAll().orderBy("created_at").execute();
  const counts = new Map(
    moves
      .filter(({ kind }) => kind === "count")
      .map((one) => [one.product_id, importedWhen(one.created_at, now)]),
  );
  return Object.fromEntries(
    [...new Set([...sold.keys(), ...counts.keys()])].map((id) => [
      id,
      { sold: sold.get(id)?.sold ?? 0, countedAt: counts.get(id) ?? null },
    ]),
  );
};

it.each(moments)("Inventario at %s", async (moment) => {
  const now = new Date(moment);
  const from = addDays(businessDay(now), -29);
  const sold = soldSince(books, from);
  const data = await countScreen(books.db, now);
  expect(data.progress).toEqual(await progressFigures(books, from));
  expect(data.facts).toEqual(await factsOf(sold, now));
  const next = await nextOf(sold);
  expect(data.suggestions.map(({ productId, sales }) => ({ productId, sales }))).toEqual(next);
  expect(next).toHaveLength(3);
});

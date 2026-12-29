// Tests only: the figures of the shop worked out the plain way, reading the whole tables and adding up in memory, to compare
// with what the screens answer (Reportes: reports/referenceFixtures; Inventario: here). Slow on purpose: nothing here is
// clever, so it can be read against the requirements. And the year and the moments they are compared at.
import type { Kysely, Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { CountProgress } from "@shared/count/types";
import { catalogRows } from "./catalogRows";
import { countProgress } from "./countProgress";
import type { ProductSales } from "./countSales";
import { seededApp } from "./seededApp";
import { addYear, newDice } from "./yearFixtures";

const LAST = "2026-12-16";
const dice = newDice(3);
// The edges of the periods, and any other moment.
export const moments = [
  "2026-01-01T03:10:00.000Z",
  "2026-03-01T14:00:00.000Z",
  "2026-08-31T20:59:00.000Z",
  `${LAST}T15:00:00.000Z`,
  ...Array.from(
    { length: 8 },
    () => `${addDays(LAST, -dice.roll(420))}T${12 + dice.roll(9)}:${10 + dice.roll(50)}:00.000Z`,
  ),
];

export type All<Table extends keyof Database> = Selectable<Database[Table]>[];

export interface Books {
  db: Kysely<Database>;
  sale: All<"sale">;
  linesOf: Map<string, All<"sale_line">>;
  givenBack: Map<string, number>;
  unitsBack: Map<string, number>;
  names: Map<string, string>;
}

export const added = (rows: [string, number][]): Map<string, number> => {
  const sums = new Map<string, number>();
  for (const [key, value] of rows) sums.set(key, (sums.get(key) ?? 0) + value);
  return sums;
};
const groupedBy = <Item>(items: Item[], keyOf: (item: Item) => string): Map<string, Item[]> => {
  const groups = new Map<string, Item[]>();
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return groups;
};
export const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

export const readBooks = async (db: Kysely<Database>): Promise<Books> => {
  const lines = await db.selectFrom("sale_line").selectAll().execute();
  const returns = await db.selectFrom("sale_return").selectAll().execute();
  const returned = await db.selectFrom("sale_return_line").selectAll().execute();
  const products = await db.selectFrom("product").select(["id", "name"]).execute();
  return {
    db,
    sale: await db.selectFrom("sale").selectAll().execute(),
    linesOf: groupedBy(lines, ({ sale_id }) => sale_id),
    givenBack: added(returns.map((back) => [back.sale_id, back.amount_cents])),
    unitsBack: added(returned.map((back) => [back.sale_line_id, back.quantity_milli])),
    names: new Map(products.map(({ id, name }) => [id, name])),
  };
};

// Ten-thousandths of a peso of what stayed sold of a line, without its fraction, as the database adds them.
export const keptOf = (books: Books, line: Selectable<Database["sale_line"]>, price: number): number =>
  Math.trunc((price * (line.quantity_milli - (books.unitsBack.get(line.id) ?? 0))) / 1000);

export const soldBetween = (books: Books, from: string, to: string): All<"sale"> =>
  books.sale.filter(({ day, voided_at }) => voided_at === null && day >= from && day <= to);

// What each product sold since a day: in how many sales and how much.
export const soldSince = (books: Books, from: string): Map<string, ProductSales> => {
  const lines = soldBetween(books, from, "9999").flatMap(({ id }) => books.linesOf.get(id) ?? []);
  return new Map(
    [...groupedBy(lines, ({ product_id }) => product_id)].map(([id, own]) => [
      id,
      {
        sales: new Set(own.map(({ sale_id }) => sale_id)).size,
        sold: total(own.map(({ quantity_milli }) => quantity_milli)) / 1000,
      },
    ]),
  );
};

export const progressFigures = async (books: Books, from: string): Promise<CountProgress> => {
  const { rows } = await catalogRows(books.db, 0);
  const counted = rows
    .filter(({ isCounted }) => isCounted)
    .map((row) => ({ ...row, stock: Number(row.stock) }));
  return countProgress(30, counted, soldSince(books, from));
};

export const yearBooks = async (): Promise<Books> => {
  const { db } = await seededApp();
  await addYear(db, LAST, { products: 300, days: 450, salesPerDay: 6, linesPerSale: 3 });
  return readBooks(db);
};

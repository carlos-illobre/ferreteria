// The tables of Costos fijos against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { ExpensesTables } from "./expenses";

const expected: ColumnKinds<ExpensesTables> = {
  fixed_cost: {
    id: "text",
    category: "text",
    name: "text",
    amount_cents: "integer",
    paid_day: "text null",
    month: "text",
    is_recurring: "integer",
    recurring_from_id: "text null",
    receipt_name: "text null",
    created_at: "text",
  },
};

it("ADR-0022 §6: the tables of Costos fijos match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

it("ADR-0037 §2: a recurring cost is created once a month, however many times the daily task runs", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  const rent = {
    category: "Alquiler",
    name: "Alquiler del local",
    amount_cents: 50_000_000,
    is_recurring: 1 as const,
    created_at: "2026-11-05T15:00:00.000Z",
  };
  await db
    .insertInto("fixed_cost")
    .values({ ...rent, id: "c1", paid_day: "2026-11-05", month: "2026-11" })
    .execute();
  const december = { ...rent, paid_day: null, month: "2026-12", recurring_from_id: "c1" };
  await db
    .insertInto("fixed_cost")
    .values({ ...december, id: "c2" })
    .execute();
  await expect(
    db
      .insertInto("fixed_cost")
      .values({ ...december, id: "c3" })
      .execute(),
  ).rejects.toThrow(/UNIQUE/);
});

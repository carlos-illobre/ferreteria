// The tables of Costos fijos against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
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

it("ADR-0022 §6: tables of Costos fijos match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

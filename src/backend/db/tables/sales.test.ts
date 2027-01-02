// The tables of Ventas del día y caja against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { SalesTables } from "./sales";

const expected: ColumnKinds<SalesTables> = {
  sale_return: {
    id: "text",
    sale_id: "text",
    reason: "text",
    amount_cents: "integer",
    created_at: "text",
    day: "text",
  },
  sale_return_line: { return_id: "text", sale_line_id: "text", quantity_milli: "integer" },
  cash_register: {
    day: "text",
    opened_at: "text",
    opened_by: "text",
    change_cents: "integer",
    closed_at: "text null",
    closed_by: "text null",
    opening_sale_id: "text null",
    auto_closed_at: "text null",
    auto_written_at: "text null",
    auto_closing_sale_id: "text null",
  },
  cash_expected: { day: "text", payment_method: "text", expected_cents: "integer" },
  cash_count: { day: "text", payment_method: "text", expected_cents: "integer", counted_cents: "integer" },
  paper_text: { text: "text", product_id: "text", times: "integer", last_day: "text" },
};

it("ADR-0022 §6: the tables of Ventas del día y caja match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

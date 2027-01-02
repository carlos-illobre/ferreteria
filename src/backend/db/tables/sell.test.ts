// The tables of Vender against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { SellTables } from "./sell";

const expected: ColumnKinds<SellTables> = {
  sale: {
    id: "text",
    sold_at: "text null",
    day: "text",
    is_paper: "integer",
    payment_method: "text",
    invoice_type: "text",
    customer_id: "text null",
    surcharge_e2: "integer",
    total_cents: "integer",
    voided_at: "text null",
    void_reason: "text null",
    created_at: "text",
    is_void_money_back: "integer null",
    charged_by: "text null",
    loaded_by: "text null",
  },
  sale_line: {
    id: "text",
    sale_id: "text",
    position: "integer",
    product_id: "text",
    quantity_milli: "integer",
    unit_price_e4: "integer",
    unit_cost_e4: "integer",
    markup_e2: "integer null",
    is_manual_price: "integer",
    supplier_discount_e2: "integer null",
    cost_discount_e2: "integer null",
    unit: "text null",
    unit_content_milli: "integer null",
  },
  manual_price: {
    id: "text",
    product_id: "text",
    sale_id: "text",
    price_e4: "integer",
    user_id: "text",
    created_at: "text",
  },
};

it("ADR-0022 §6: the tables of Vender match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

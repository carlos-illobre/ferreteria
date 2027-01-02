// The tables of Pedidos against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { OrdersTables } from "./orders";

const expected: ColumnKinds<OrdersTables> = {
  purchase_order: {
    id: "text",
    number: "integer",
    supplier_id: "text",
    status: "text",
    discount_e2: "integer",
    created_at: "text",
    created_day: "text",
    sent_day: "text null",
    expected_day: "text null",
    received_day: "text null",
    cancelled_day: "text null",
    sent_total_cents: "integer null",
    sent_line_count: "integer null",
    discount_chain: "text null",
  },
  purchase_order_line: {
    id: "text",
    order_id: "text",
    position: "integer",
    product_id: "text",
    list_price_e4: "integer",
    offer_price_e4: "integer null",
    is_list_with_vat: "integer null",
    vat_rate_e2: "integer null",
    quantity_milli: "integer",
    discount_e2: "integer null",
    received_milli: "integer",
    discount_chain: "text null",
  },
};

it("ADR-0022 §6: the tables of Pedidos match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

// The tables of Clientes against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { CustomersTables } from "./customers";

const expected: ColumnKinds<CustomersTables> = {
  customer: {
    id: "text",
    name: "text",
    description: "text",
    logo_hash: "text null",
    invoice_type: "text",
    cuit: "text null",
    can_use_account: "integer",
    blocked_at: "text null",
    created_at: "text",
  },
  account_payment: {
    id: "text",
    customer_id: "text",
    amount_cents: "integer",
    payment_method: "text",
    created_at: "text",
    day: "text",
  },
  account_imputation: { payment_id: "text", sale_id: "text", amount_cents: "integer", is_settled: "integer" },
  account_refund: {
    id: "text",
    payment_id: "text",
    sale_id: "text",
    amount_cents: "integer",
    created_at: "text",
    day: "text",
  },
};

it("ADR-0022 §6: the tables of Clientes match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

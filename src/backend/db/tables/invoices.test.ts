// The tables of Facturas against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { InvoicesTables } from "./invoices";

const expected: ColumnKinds<InvoicesTables> = {
  supplier_invoice: {
    id: "text",
    supplier_id: "text",
    number: "text",
    total_cents: "integer",
    due_day: "text",
    paid_day: "text null",
    receiving_id: "text null",
    created_at: "text",
    day: "text",
  },
};

it("ADR-0022 §6: the tables of Facturas match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

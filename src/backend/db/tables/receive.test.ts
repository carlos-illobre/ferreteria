// The tables of Recepción against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { ReceiveTables } from "./receive";

const expected: ColumnKinds<ReceiveTables> = {
  receiving: {
    id: "text",
    supplier_id: "text",
    order_id: "text null",
    number: "text",
    note_day: "text",
    created_at: "text",
    day: "text",
  },
  receiving_line: {
    id: "text",
    receiving_id: "text",
    position: "integer",
    product_id: "text",
    read_text: "text",
    quantity_milli: "integer",
    units_per_pack: "integer",
    unit_price_e4: "integer",
  },
};

it("ADR-0022 §6: the tables of Recepción match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

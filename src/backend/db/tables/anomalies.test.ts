// The tables of Anomalías against the database the migrations leave (ADR-0022 §6).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { AnomaliesTables } from "./anomalies";

const expected: ColumnKinds<AnomaliesTables> = {
  invoice_cost: {
    product_id: "text",
    cost_e4: "integer",
    list_price_e4: "integer",
    created_at: "text",
    day: "text",
  },
  recount: { product_id: "text", asked_at: "text" },
};

it("ADR-0022 §6: the tables of Anomalías match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

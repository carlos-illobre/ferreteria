// The tables of Anomalías and of the anomalies module (ADR-0052 §7) against the database the migrations leave
// (ADR-0022 §6): the module's migrations keep the table the app made and add what it counts.
import { expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { AnomalyTables } from "@modules/anomalies/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { AnomaliesTables } from "./anomalies";

const expected: ColumnKinds<AnomaliesTables & AnomalyTables> = {
  anomaly: {
    id: "text",
    type: "text",
    key: "text",
    open_key: "text null",
    subject: "text",
    data: "text null",
    origin_id: "text null",
    user_id: "text null",
    created_at: "text",
    day: "text",
    last_at: "text null",
    occurrences: "integer null",
    closed_at: "text null",
    reviewed_at: "text null",
    reviewed_by: "text null",
    review_comment: "text null",
  },
  invoice_cost: {
    product_id: "text",
    cost_e4: "integer",
    list_price_e4: "integer",
    created_at: "text",
    day: "text",
  },
  invoice_cost_change: {
    ...{ product_id: "text", cost_e4: "integer", list_price_e4: "integer" },
    ...{ created_at: "text", day: "text" },
  },
  recount: { product_id: "text", asked_at: "text" },
};

it("ADR-0022 §6: the tables of Anomalías match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});

it("ADR-0052 §9: the anomalies module keeps the table and the rows Ferrebress had, and adds what it counts", async () => {
  const db = openDatabase(":memory:");
  const isModule = /_anomalies_(anomaly|occurrences)$/;
  const before = Object.entries(migrationFiles).filter(([name]) => !isModule.test(name));
  await migrate(db, Object.fromEntries(before));
  const row = {
    id: "a1",
    type: "lateOrder",
    key: "lateOrder:o1",
    subject: "P-0045",
    created_at: "2026-12-16T15:00:00.000Z",
    day: "2026-12-16",
  };
  await db.insertInto("anomaly").values(row).execute();
  await migrate(db, migrationFiles);
  expect(await db.selectFrom("anomaly").selectAll().execute()).toEqual([
    expect.objectContaining({ ...row, open_key: null, occurrences: null, last_at: null }),
  ]);
});

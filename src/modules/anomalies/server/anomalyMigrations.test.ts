// The module's migrations (ADR-0052 §7, RF-AN-09): on an empty database they create the table; on one that already
// has it (as a host made it before the module), they keep it and its rows and only add what counts the repeats. Text
// and integer columns only.
import { describe, expect, it } from "vitest";
import { sql, type Kysely } from "kysely";
import { emptyDb, migrateAnomalies, testSetup, viewer } from "./anomaliesFixtures";
import { listAnomalies } from "./listAnomalies";
import type { AnomalyTables } from "./tables";

const columns = async (db: Kysely<AnomalyTables>) => {
  const [table] = await db.introspection.getTables();
  return Object.fromEntries(
    (table?.columns ?? []).map((column) => [
      column.name,
      `${column.dataType}${column.isNullable ? " null" : ""}`,
    ]),
  );
};

const expected = {
  id: "TEXT",
  type: "TEXT",
  key: "TEXT",
  subject: "TEXT",
  data: "TEXT null",
  origin_id: "TEXT null",
  user_id: "TEXT null",
  created_at: "TEXT",
  day: "TEXT",
  closed_at: "TEXT null",
  reviewed_at: "TEXT null",
  reviewed_by: "TEXT null",
  review_comment: "TEXT null",
  open_key: "TEXT null",
  occurrences: "INTEGER null",
  last_at: "TEXT null",
};

// The table as a host had it before (its own users table aside).
const hostTable = async (db: Kysely<AnomalyTables>): Promise<void> => {
  let table = db.schema.createTable("anomaly").addColumn("id", "text", (column) => column.primaryKey());
  for (const name of ["type", "subject", "created_at", "day"])
    table = table.addColumn(name, "text", (column) => column.notNull());
  table = table.addColumn("key", "text", (column) => column.notNull().unique());
  for (const name of [
    "data",
    "origin_id",
    "user_id",
    "closed_at",
    "reviewed_at",
    "reviewed_by",
    "review_comment",
  ])
    table = table.addColumn(name, "text");
  await table.modifyEnd(sql`strict`).execute();
};

describe("anomalies migrations", () => {
  it("RF-AN-09: on an empty database, the table with text and integer columns only", async () => {
    const db = emptyDb();
    await migrateAnomalies(db);
    expect(await columns(db)).toEqual(expected);
  });

  it("ADR-0052 §7: on a database with the table, its rows stay and read as happening once", async () => {
    const db = emptyDb();
    await hostTable(db);
    await db
      .insertInto("anomaly")
      .values({
        id: "old",
        type: "lateReturn",
        key: "lateReturn:Dune",
        subject: "Dune",
        created_at: "2026-12-01T10:00:00.000Z",
        day: "2026-12-01",
      })
      .execute();
    await migrateAnomalies(db);
    expect(await columns(db)).toEqual(expected);
    const [read] = await listAnomalies(db, testSetup(), viewer("u1", ["loans.view"]));
    expect(read).toMatchObject({ id: "old", occurrences: 1, lastAt: "2026-12-01T10:00:00.000Z", data: null });
  });
});

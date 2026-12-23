// The migration of the diagrams' tables (ADR-0022 §3 and §6, ADR-0051 §5): text and integer columns only, strict,
// and a second run over tables already there changes nothing.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { describe, expect, it } from "vitest";
import { bpmnTestDb } from "../server/bpmnFixtures";
import { up } from "./202612231200_bpmn_diagrams";

describe("202612231200_bpmn_diagrams", () => {
  it("ADR-0022 §3: every column is text or integer", async () => {
    const db = await bpmnTestDb();
    const tables = await db.introspection.getTables();
    const types = new Set(tables.flatMap(({ columns }) => columns.map(({ dataType }) => dataType)));
    expect(tables.map(({ name }) => name).sort()).toEqual(["bpmn_diagram", "bpmn_diagram_version"]);
    expect([...types].sort()).toEqual(["INTEGER", "TEXT"]);
  });

  it("ADR-0022 §3: the tables are strict: a value of the wrong type is refused", async () => {
    const db = await bpmnTestDb();
    const row = { diagram_id: "d1", version: 1, xml: "<x/>", xml_bytes: "many" as unknown as number };
    await expect(
      db
        .insertInto("bpmn_diagram_version")
        .values({ ...row, saved_at: "2026-12-23T12:00:00.000Z", saved_by: "user-ana" })
        .execute(),
    ).rejects.toThrow(/cannot store TEXT/);
  });

  it("ADR-0051 §5: running it over tables already there does not fail", async () => {
    const db = new Kysely<unknown>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
    await up(db, sql`strict`);
    await expect(up(db, sql`strict`)).resolves.toBeUndefined();
  });
});

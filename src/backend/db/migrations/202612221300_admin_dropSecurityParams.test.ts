// RF-CF-17 (ADR-0049 §6): after the migration no row of param holds a security number (the QR's seconds, the days
// a notice shows), and the parameters of Administración stay as they were.
import { describe, expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const name = "202612221300_admin_dropSecurityParams";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file !== name));
const updated_at = "2026-12-16T15:00:00.000Z";

describe("admin_dropSecurityParams", () => {
  it("RF-CF-17: the stored QR seconds and notice days go; the business parameters stay", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, before);
    await db
      .insertInto("param")
      .values([
        { id: "qr", value_e4: 300_000, updated_at },
        { id: "noticeDays", value_e4: 30_000, updated_at },
        { id: "late", value_e4: 50_000, updated_at },
      ])
      .execute();
    await migrate(db, migrationFiles);
    expect(await db.selectFrom("param").select(["id", "value_e4"]).execute()).toEqual([
      { id: "late", value_e4: 50_000 },
    ]);
  });
});

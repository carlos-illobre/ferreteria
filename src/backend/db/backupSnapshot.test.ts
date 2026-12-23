// RF-CF-06, ADR-0048 §4 and §6: the snapshot keeps every table, empties the technical ones and, for the same business
// data, is the same file byte for byte though metrics and sessions changed; a real change gives another file.
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { describe, expect, it } from "vitest";
import { snapshotFacts, takeSnapshot } from "./backupSnapshot";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";

const now = "2026-12-16T15:00:00.000Z";
const technicalTables = ["daily_run", "metric_hour"];

const migrated = async () => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  await db.insertInto("supplier").values({ id: "s1", name: "Proveedor uno", created_at: now }).execute();
  return db;
};

const folder = (): string => mkdtempSync(join(tmpdir(), "ferrebress-snapshot-"));

const shaOf = (file: string): string => createHash("sha256").update(readFileSync(file)).digest("hex");

describe("backupSnapshot", () => {
  it("RF-CF-06: the same business data gives the same file; a change of the business, another", async () => {
    const db = await migrated();
    const dir = folder();
    await db.insertInto("daily_run").values({ day: "2026-12-15", started_at: now }).execute();
    await takeSnapshot(db, { file: join(dir, "1.db"), technicalTables });
    await db.insertInto("daily_run").values({ day: "2026-12-16", started_at: now }).execute();
    await db
      .insertInto("metric_hour")
      .values({ name: "x", hour: "2026-12-16T15", count: 1, sum: 1, max: 1, buckets: "[]" })
      .execute();
    await takeSnapshot(db, { file: join(dir, "2.db"), technicalTables });
    await db.insertInto("supplier").values({ id: "s2", name: "Proveedor dos", created_at: now }).execute();
    await takeSnapshot(db, { file: join(dir, "3.db"), technicalTables });
    expect(shaOf(join(dir, "1.db"))).toBe(shaOf(join(dir, "2.db")));
    expect(shaOf(join(dir, "3.db"))).not.toBe(shaOf(join(dir, "2.db")));
  });

  it("ADR-0048 §4: the snapshot has every table with its rows, the technical ones empty, and reading it changes nothing", async () => {
    const db = await migrated();
    await db.insertInto("daily_run").values({ day: "2026-12-15", started_at: now }).execute();
    const file = join(folder(), "copy.db");
    await takeSnapshot(db, { file, technicalTables });
    const sha = shaOf(file);
    const facts = await snapshotFacts(file, ["supplier", "daily_run"]);
    expect(facts).toEqual({
      migration: Object.keys(migrationFiles).sort().at(-1),
      rows: { supplier: 1, daily_run: 0 },
    });
    expect(shaOf(file)).toBe(sha);
    const copy = openDatabase(file);
    expect((await copy.introspection.getTables()).length).toBe((await db.introspection.getTables()).length);
    await copy.destroy();
  });

  it("ADR-0048 §4: a snapshot with a broken foreign key does not pass the checks", async () => {
    const db = await migrated();
    await sql`pragma foreign_keys = off`.execute(db);
    await db.insertInto("role_permission").values({ role_id: "no-existe", permission: "sell" }).execute();
    const file = join(folder(), "copy.db");
    await takeSnapshot(db, { file, technicalTables });
    expect(await snapshotFacts(file, ["supplier"])).toBeNull();
  });

  it("ADR-0048 §4: a damaged file does not pass the checks", async () => {
    const file = join(folder(), "damaged.db");
    const db = openDatabase(file);
    await sql`create table t (a text)`.execute(db);
    await sql`create index t_a on t (a)`.execute(db);
    for (let n = 0; n < 2000; n += 1) await sql`insert into t values (${`v${n}`})`.execute(db);
    const { rows } = await sql<{ page_count: number }>`pragma page_count`.execute(db);
    await db.destroy();
    const bytes = readFileSync(file);
    const page = 4096 * ((rows[0]?.page_count ?? 0) - 2);
    bytes.fill(0x55, page + 200, page + 260);
    writeFileSync(file, bytes);
    expect(await snapshotFacts(file, ["t"])).toBeNull();
  });
});

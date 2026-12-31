// RF-RS-09, migration 202612311400: the employees' and receipts' tables made again over data of every kind, on disk, row by row; what
// they are made of (columns, keys, indexes, foreign keys) but the CUIL's rule; empty; stopped halfway; and a copy from before, restored.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { afterEach, beforeEach, expect, it } from "vitest";
import { isSoundDatabase, openDatabase, vacuumInto } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";
import { before, fill } from "./payslipRebuildFixtures";
import { rowsIn, shapeOf } from "./tableShapes";

let folder = "";
beforeEach(() => (folder = mkdtempSync(join(tmpdir(), "rebuild-"))));
afterEach(() => rmSync(folder, { recursive: true }));

it("RF-RS-09: every row, column, key and index is as it was, but the CUIL's rule; again changes nothing", async () => {
  const db = openDatabase(join(folder, "a.db"));
  await migrate(db, before);
  await fill(db);
  const [old, was] = [await rowsIn(db), await shapeOf(db)];
  await migrate(db, migrationFiles);
  expect(await rowsIn(db)).toEqual(old);
  const now = await shapeOf(db);
  const cuil = '[["business_id","tax_id"],1,"u",0,""]';
  const employee = was.shape.payslip_employee as { indexes: string[] };
  expect(employee.indexes).toContain(cuil);
  employee.indexes = employee.indexes.filter((index) => index !== cuil);
  expect(now).toEqual(was);
  expect(await isSoundDatabase(db)).toBe(true);
  await migrate(db, migrationFiles);
  expect(await rowsIn(db)).toEqual(old);
  await db.destroy();
});

it("RF-RS-09: on an empty database it leaves the same tables", async () => {
  const [one, two] = [openDatabase(":memory:"), openDatabase(":memory:")];
  await migrate(one, migrationFiles);
  await migrate(two, before);
  await migrate(two, migrationFiles);
  expect(await shapeOf(one)).toEqual(await shapeOf(two));
});

it("RF-RS-09: stopped after it, or in the middle of it, everything stays as before; and then it runs", async () => {
  const file = join(folder, "b.db");
  let db = openDatabase(file);
  await migrate(db, before);
  await fill(db);
  const [old, was] = [await rowsIn(db), await shapeOf(db)];
  const boom = {
    ...migrationFiles,
    "202612319999_boom": { up: async () => Promise.reject(new Error("cut")) },
  };
  await expect(migrate(db, boom)).rejects.toThrow("cut");
  // In the middle: the last index cannot be made.
  await sql`create table payslip_phone_copy (id text) strict`.execute(db);
  await expect(migrate(db, migrationFiles)).rejects.toThrow();
  await sql`drop table payslip_phone_copy`.execute(db);
  await db.destroy();
  db = openDatabase(file);
  expect([await rowsIn(db), await shapeOf(db)]).toEqual([old, was]);
  await migrate(db, migrationFiles);
  expect(await rowsIn(db)).toEqual(old);
  await db.destroy();
});

it("RF-RS-09: a copy from before, restored after, is brought to the same rows; one from after too", async () => {
  const db = openDatabase(join(folder, "c.db"));
  await migrate(db, before);
  await fill(db);
  const old = await rowsIn(db);
  await vacuumInto(db, join(folder, "old.db"));
  await migrate(db, migrationFiles);
  await vacuumInto(db, join(folder, "new.db"));
  for (const copy of ["old.db", "new.db"]) {
    const back = openDatabase(join(folder, copy));
    await migrate(back, migrationFiles);
    expect(await rowsIn(back)).toEqual(old);
    expect(await isSoundDatabase(back)).toBe(true);
    await back.destroy();
  }
  await db.destroy();
});

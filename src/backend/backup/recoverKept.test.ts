// RF-CF-33, ADR-0048 §20: while a database of before is kept, no file it names is deleted by anybody: going back brings it whole.
import { existsSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureModules } from "@backend/app/featureModules";
import { deleteFile } from "@backend/app/deleteFile";
import { knownClock } from "@backend/app/sureClockFixtures";
import { dailyTask as unusedImages } from "@backend/daily/unusedImages";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import { openDatabase } from "@backend/db/dialect";
import { deleteBefore } from "./befores";
import { fileOf, nameSheet } from "./copyFilesFixtures";
import {
  confirm,
  endRecovering,
  prepare,
  recoverBench,
  startAgain,
  type RecoverBench,
} from "./recoverFixtures";
import { recovery } from "./recovery";

vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => 50,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));

afterEach(endRecovering);

// After the copy: a customer's logo and a supplier's sheet it does not know, of some days ago.
const withFiles = async (): Promise<{ bench: RecoverBench; files: string[] }> => {
  const bench = await recoverBench();
  const logo = fileOf(bench, "logo nuevo");
  await bench.db
    .insertInto("customer")
    .values({
      ...{ id: "nuevo", name: "Cliente de prueba", description: "", logo_hash: logo, invoice_type: "B" },
      ...{ cuit: null, can_use_account: 0, blocked_at: null, created_at: "2026-12-16T17:00:00.000Z" },
    })
    .execute();
  const sheet = fileOf(bench, "a,1", "csv");
  await nameSheet(bench.db, sheet, null);
  const files = [`${logo}.webp`, `${sheet}.csv`].map((name) => join(bench.context.filesDir, name));
  const old = new Date("2026-12-01T12:00:00.000Z");
  for (const file of files) utimesSync(file, old, old);
  return { bench, files };
};

describe("the files of the database of before", () => {
  it("RF-CF-33: the start and the daily sweep of the recovered one leave them, and go back to deleting once it is gone", async () => {
    const { bench, files } = await withFiles();
    await prepare(bench);
    await confirm(bench);
    const db = await startAgain(bench);
    const start = { db, clock: bench.context.clock, filesDir: bench.context.filesDir };
    await knownClock(db, bench.context.clock().toISOString());
    const clean = async (): Promise<boolean[]> => {
      await featureModules.onStart["../lists/onStart.ts"]?.onStart(start);
      await unusedImages(start);
      return files.map((file) => existsSync(file));
    };
    expect(await clean()).toEqual([true, true]);
    rmSync(join(bench.dataDir, "ferrebress.db.before-20261216T180000Z"));
    expect(await clean()).toEqual([false, false]);
    await db.destroy();
  });

  it("RF-CF-33: one of the copy being recovered is not deleted either, while it is prepared", async () => {
    const { bench } = await withFiles();
    const photo = fileOf(bench, "foto de la copia");
    await prepare(bench);
    const ready = openDatabase(join(bench.dataDir, ".recover", "ready.db"));
    await ready.updateTable("authorized_user").set({ name: "x" }).execute();
    await ready
      .insertInto("customer")
      .values({
        ...{ id: "viejo", name: "Cliente", description: "", logo_hash: photo, invoice_type: "B" },
        ...{ cuit: null, can_use_account: 0, blocked_at: null, created_at: "2026-12-16T17:00:00.000Z" },
      })
      .execute();
    await ready.destroy();
    await deleteFile(bench.context.filesDir, `${photo}.webp`);
    expect(existsSync(join(bench.context.filesDir, `${photo}.webp`))).toBe(true);
  });

  it("RF-CF-33: one of an older version is recovered too: it is brought up to date before it is emptied", async () => {
    const bench = await recoverBench();
    const id = "ferrebress.db.before-20261201T150000Z";
    const old = openDatabase(join(bench.dataDir, id));
    const until = Object.entries(migrationFiles).filter(([name]) => name < "2026123");
    await migrate(old, Object.fromEntries(until));
    await old.destroy();
    await prepare(bench, id);
    expect(recovery.state()).toMatchObject({ stage: "ready", problem: null });
  });

  it("RF-CF-33: with one that cannot be read, nothing is deleted", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await recoverBench();
    const name = `${fileOf(bench, "foto")}.webp`;
    const broken = join(bench.dataDir, "ferrebress.db.before-20261201T150000Z");
    writeFileSync(broken, "no es una base");
    await deleteFile(bench.context.filesDir, name);
    expect(existsSync(join(bench.context.filesDir, name))).toBe(true);
    rmSync(broken);
    await deleteFile(bench.context.filesDir, name);
    expect(existsSync(join(bench.context.filesDir, name))).toBe(false);
  });

  it("RF-CF-33: deleting it takes the files it alone kept, and no other", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { bench, files } = await withFiles();
    const photo = `${fileOf(bench, "de nadie")}.webp`;
    await prepare(bench);
    await confirm(bench);
    const db = await startAgain(bench);
    const { filesDir } = bench.context;
    const deleting = { db, filesDir, dbFile: bench.dbFile };
    const broken = "ferrebress.db.before-20261201T150000Z";
    writeFileSync(join(bench.dataDir, broken), "no es una base");
    expect(await deleteBefore(deleting, broken)).toBe(true);
    expect(files.map((file) => existsSync(file))).toEqual([true, true]);
    expect(await deleteBefore(deleting, "ferrebress.db.before-20261216T180000Z")).toBe(true);
    expect(files.map((file) => existsSync(file))).toEqual([false, false]);
    expect(existsSync(join(filesDir, photo))).toBe(true);
    await db.destroy();
  });
});

// RF-CF-32, ADR-0048 §17: the files chosen go with the copies, each once to each Google Drive, after the database and without holding it.
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { nameAsLogo, nameAsReading, nameAsSheet, nameAsShot } from "@backend/app/fileOwnerFixtures";
import { securityLimits } from "@shared/security/securityLimits";
import { choose, copyWithFiles, fileOf, filesWorld, left, photo, product, sent } from "./copyFilesFixtures";
import { addSupplier } from "./copyFixtures";
import type { TwoDrives } from "./severalDrivesFixtures";

afterEach(() => void vi.restoreAllMocks());

describe("the files that go with the copies", () => {
  it("RF-CF-32: each once to each Drive, in a folder apart; the next copy sends only what is new", async () => {
    const bench = await filesWorld();
    expect(await copyWithFiles(bench, "2026-12-16T15:00:00.000Z")).toBe("done");
    expect([sent(bench.drive), sent(bench.second)]).toEqual([
      ["a,1", "foto uno"],
      ["a,1", "foto uno"],
    ]);
    expect(bench.copies()).toHaveLength(2);
    const uploads = (): number => bench.drive.calls.filter((call) => call.startsWith("PUT")).length;
    const seen = uploads();
    await photo(bench, "foto dos");
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(uploads() - seen).toBe(3);
    expect(await left(bench)).toEqual([
      [0, null],
      [0, null],
    ]);
  });

  it("RF-CF-07: with nothing chosen only the database goes, and no folder is made", async () => {
    const bench = await filesWorld();
    await choose(bench, 0);
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    expect([...bench.drive.files.values()].some(({ name }) => name.endsWith("-archivos"))).toBe(false);
    expect(await left(bench)).toEqual([
      [0, null],
      [0, null],
    ]);
  });

  it("RF-CF-32: one taken out goes from a Drive only when no copy kept there needs it", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    await photo(bench, null);
    await addSupplier(bench, "a");
    // Tests keep one copy by hand: the one that needs it is still there when this one goes.
    bench.second.full = true;
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z", "manual");
    expect(sent(bench.drive)).toEqual(["a,1"]);
    expect(sent(bench.second)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: what does not fit in the time of one copy goes with the next, also when nothing changed", async () => {
    const bench = await filesWorld();
    vi.spyOn(securityLimits, "backupFilesMinutes", "get").mockReturnValue(-1 as never);
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    // Its folder, just made, is a change of the data too.
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(sent(bench.drive)).toEqual([]);
    expect(await left(bench)).toEqual([
      [2, null],
      [2, null],
    ]);
    vi.restoreAllMocks();
    expect(await copyWithFiles(bench, "2026-12-16T19:00:00.000Z")).toBe("unchanged");
    expect(sent(bench.drive)).toHaveLength(2);
  });

  it("RF-CF-32: a Drive that refuses them keeps why, the copy is good, and the other gets them", async () => {
    const bench = await filesWorld();
    bench.drive.fail(403, { on: "q=name" });
    expect(await copyWithFiles(bench, "2026-12-16T15:00:00.000Z")).toBe("done");
    expect(sent(bench.drive)).toEqual([]);
    expect(sent(bench.second)).toHaveLength(2);
    expect(await left(bench)).toEqual([
      [2, "driveRefused"],
      [0, null],
    ]);
  });

  it("RF-CF-32: one that is not on the server is not waited for; a fault of the application is told, and the copy is good", async () => {
    const bench = await filesWorld();
    const { photo_hash } = await bench.db
      .selectFrom("product")
      .select("photo_hash")
      .where("id", "=", product)
      .executeTakeFirstOrThrow();
    rmSync(join(bench.context.filesDir, `${photo_hash}.webp`));
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1"]);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    // A folder where the photo should be: it cannot be read.
    mkdirSync(join(bench.context.filesDir, `${photo_hash}.webp`));
    await addSupplier(bench, "a");
    expect(await copyWithFiles(bench, "2026-12-16T17:00:00.000Z")).toBe("done");
    expect(await bench.db.selectFrom("anomaly").select("type").execute()).toContainEqual({
      type: "serverError",
    });
  });

  it("ADR-0048 §17: after a restore, or on a new server, what each Drive already has is not sent again", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    await bench.db.deleteFrom("backup_drive_file").execute();
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(sent(bench.drive)).toHaveLength(2);
    await bench.db.deleteFrom("backup_drive_file").execute();
    await bench.db.updateTable("backup_drive").set({ files_folder_id: null }).execute();
    await copyWithFiles(bench, "2026-12-16T19:00:00.000Z");
    expect([...bench.drive.files.values()].filter(({ name }) => name.endsWith("-archivos"))).toHaveLength(1);
  });

  // What happens when the files of a copy are on their way: meanwhile runs once, with the first call for their folder held.
  const whileSending = async (meanwhile: (bench: TwoDrives) => Promise<unknown>): Promise<TwoDrives> => {
    const bench = await filesWorld();
    const { fetch } = bench.context.google;
    let isHeld = false;
    bench.context.google.fetch = async (input, init) => {
      if (!isHeld && String(input).includes("-archivos")) {
        isHeld = true;
        await meanwhile(bench);
      }
      return fetch(input, init);
    };
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    return bench;
  };

  it("RF-CF-32: a copy made while the files of the one before are going leaves them to it", async () => {
    const bench = await whileSending((held) => copyWithFiles(held, "2026-12-16T15:10:00.000Z"));
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: the server stopping while they go leaves it in the log, and nothing falls", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await whileSending((held) => held.db.destroy());
    expect(log).toHaveBeenCalledWith("The files of a copy could not be sent:", expect.any(Error));
  });

  it("RF-CF-32: the documents read and the captures go too, each by its own switch", async () => {
    const bench = await filesWorld();
    const userId = (await bench.db.selectFrom("authorized_user").select("id").executeTakeFirstOrThrow()).id;
    const app = { db: bench.db, userId } as unknown as TestApp;
    await nameAsReading(app, fileOf(bench, "remito"), "deliveryNote");
    await nameAsShot(app, fileOf(bench, "captura"));
    await nameAsLogo(app, fileOf(bench, "logo"));
    // Lost before (RF-CF-07): its row stays, without it.
    await nameAsSheet(app, "perdida");
    await bench.db
      .updateTable("supplier_sheet")
      .set({ file_hash: null })
      .where("file_hash", "=", "perdida")
      .execute();
    await nameAsSheet(app, fileOf(bench, "otra lista", "xlsx"));
    await bench.db
      .updateTable("supplier_sheet")
      .set({ file_kind: "xlsx" })
      .where("file_name", "=", "lista.csv")
      .where("id", "!=", "planilla")
      .execute();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "captura", "foto uno", "logo", "otra lista", "remito"]);
  });
});

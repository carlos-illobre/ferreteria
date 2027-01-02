// RF-CF-32, ADR-0048 §17: no file a kept copy needs is lost: what each copy needs is noted when it is made, whenever the file gets to
// Drive.
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { copyWithFiles, filesWorld, left, photo, sent } from "./copyFilesFixtures";
import { addSupplier } from "./copyFixtures";

afterEach(() => void vi.restoreAllMocks());

const noTime = (): void =>
  void vi.spyOn(securityLimits, "backupFilesMinutes", "get").mockReturnValue(-1 as never);

describe("the files of the copies that are kept", () => {
  it("RF-CF-32: one sent with a later copy stays while the first one that needed it is kept", async () => {
    const bench = await filesWorld();
    noTime();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    vi.restoreAllMocks();
    await addSupplier(bench, "a");
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    await photo(bench, null);
    // The 17:00 one goes: only the one of 15:00 still needs the photo.
    await bench.db
      .updateTable("backup_run")
      .set({ trashed_at: "2026-12-16T18:00:00.000Z" })
      .where("started_at", "=", "2026-12-16T17:00:00.000Z")
      .execute();
    await copyWithFiles(bench, "2026-12-16T19:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: one a kept copy needs still goes after the product was left without it", async () => {
    const bench = await filesWorld();
    noTime();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    vi.restoreAllMocks();
    await photo(bench, null);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: the last copy, sent later to the Drive that lacked it, keeps its files there too", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    bench.second.full = true;
    await photo(bench, "foto dos");
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    // Telling it was a change: this one is new, and nothing changes after it.
    await copyWithFiles(bench, "2026-12-16T18:00:00.000Z", "manual");
    bench.second.full = false;
    expect(await copyWithFiles(bench, "2026-12-16T19:00:00.000Z")).toBe("unchanged");
    await photo(bench, null);
    await copyWithFiles(bench, "2026-12-16T21:00:00.000Z");
    expect(sent(bench.second)).toContain("foto dos");
  });

  it("RF-CF-32: a copy made while the files of the one before are going says what it still lacks, and the next sends it", async () => {
    const bench = await filesWorld();
    const { fetch } = bench.context.google;
    let isHeld = false;
    bench.context.google.fetch = async (input, init) => {
      if (!isHeld && String(init?.body).includes(".webp")) {
        isHeld = true;
        await photo(bench, "foto dos");
        await copyWithFiles(bench, "2026-12-16T15:10:00.000Z", "manual");
      }
      return fetch(input, init);
    };
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    expect(await left(bench)).toEqual([
      [1, null],
      [0, null],
    ]);
    await photo(bench, null);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(sent(bench.drive)).toContain("foto dos");
  });

  it("RF-CF-32: one still waiting that no kept copy needs any more is not sent", async () => {
    const bench = await filesWorld();
    noTime();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    vi.restoreAllMocks();
    await photo(bench, null);
    await bench.db.updateTable("backup_run").set({ trashed_at: "2026-12-16T16:00:00.000Z" }).execute();
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect([sent(bench.drive), (await left(bench))[0]]).toEqual([["a,1"], [0, null]]);
  });

  it("RF-CF-32: one deleted from the server while it waited can no longer go, and is not waited for", async () => {
    const bench = await filesWorld();
    noTime();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    vi.restoreAllMocks();
    const { filesDir } = bench.context;
    for (const name of readdirSync(filesDir)) if (name.endsWith(".webp")) rmSync(join(filesDir, name));
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect([sent(bench.drive), (await left(bench))[0]]).toEqual([["a,1"], [0, null]]);
  });
});

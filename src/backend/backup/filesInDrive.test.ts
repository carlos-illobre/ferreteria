// RF-CF-32, ADR-0048 §17: what a Drive has is what its folder says, and each Drive and each file goes by itself.
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { copyWithFiles, filesWorld, left, photo, product, sent } from "./copyFilesFixtures";
import type { CopyBench } from "./copyFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import type { TwoDrives } from "./severalDrivesFixtures";

afterEach(() => void vi.restoreAllMocks());

const photoId = (drive: FakeDrive): string =>
  String([...drive.files.values()].find(({ bytes }) => String(bytes) === "foto uno")?.id);
const photoPath = async (bench: CopyBench): Promise<string> => {
  const row = await bench.db
    .selectFrom("product")
    .select("photo_hash")
    .where("id", "=", product)
    .executeTakeFirstOrThrow();
  return join(bench.context.filesDir, `${row.photo_hash}.webp`);
};

describe("what a Drive really has", () => {
  const madeTwice = async (spoil: (bench: TwoDrives) => void): Promise<TwoDrives> => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    spoil(bench);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    return bench;
  };

  it("RF-CF-32: one somebody deleted there is sent again", async () => {
    const bench = await madeTwice(({ drive }) => void drive.files.delete(photoId(drive)));
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: one changed there is sent again", async () => {
    const bench = await madeTwice(({ drive }) =>
      Object.assign(drive.files.get(photoId(drive)) ?? {}, { bytes: Buffer.from("otra") }),
    );
    expect(sent(bench.drive)).toContain("foto uno");
  });

  it("RF-CF-32: one that is gone when it goes to the trash does not stop the others", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    const gone = photoId(bench.drive);
    await photo(bench, null);
    await bench.db.updateTable("supplier_sheet").set({ file_hash: null }).execute();
    await bench.db.updateTable("backup_run").set({ trashed_at: "2026-12-16T16:00:00.000Z" }).execute();
    const { fetch } = bench.context.google;
    bench.context.google.fetch = (input, init) => {
      if (init?.method === "PATCH" && String(input).includes(gone)) bench.drive.files.delete(gone);
      return fetch(input, init);
    };
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect([sent(bench.drive), (await left(bench))[0]]).toEqual([[], [0, null]]);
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

  it("ADR-0048 §17: one nobody noted, of before a restore, stays while any copy of before is kept", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    await bench.db.deleteFrom("backup_drive_file").execute();
    await photo(bench, null);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: Drive not taking one to the trash is told, and it is tried again", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    await photo(bench, null);
    await bench.db.updateTable("backup_run").set({ trashed_at: "2026-12-16T16:00:00.000Z" }).execute();
    bench.drive.fail(403, { on: photoId(bench.drive) });
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect((await left(bench))[0]).toEqual([0, "driveRefused"]);
    await copyWithFiles(bench, "2026-12-16T19:00:00.000Z");
    expect([sent(bench.drive), (await left(bench))[0]]).toEqual([["a,1"], [0, null]]);
  });
});

describe("each Drive and each file by itself", () => {
  it("RF-CF-32: a first Drive that uses all its time leaves the second its own", async () => {
    const bench = await filesWorld();
    const { fetch } = bench.context.google;
    bench.context.google.fetch = (input, init) => {
      const isFirst = new Headers(init?.headers).get("authorization") === `Bearer ${bench.drive.accessToken}`;
      if (isFirst && String(input).includes("-archivos")) bench.setNow("2026-12-16T16:00:00.000Z");
      return fetch(input, init);
    };
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    expect(sent(bench.second)).toHaveLength(2);
  });

  it("RF-CF-32: one that cannot be read on the server is told, and the others go to every Drive", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await filesWorld();
    const path = await photoPath(bench);
    rmSync(path);
    mkdirSync(path);
    expect(await copyWithFiles(bench, "2026-12-16T15:00:00.000Z")).toBe("done");
    expect([sent(bench.drive), sent(bench.second)]).toEqual([["a,1"], ["a,1"]]);
    expect(await left(bench)).toEqual([
      [1, "fileUnreadable"],
      [1, "fileUnreadable"],
    ]);
  });
});

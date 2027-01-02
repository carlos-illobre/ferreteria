// RF-CF-32, ADR-0048 §17: a file goes from a Google Drive only when it is known that nobody needs it (freeFiles).
import { describe, expect, it } from "vitest";
import { copyWithFiles, filesWorld, forgetCopies, photo, sent } from "./copyFilesFixtures";
import { addSupplier } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { hideFromLists } from "./hiddenFixtures";
import { openTypes } from "./severalDrivesFixtures";

describe("what may go to the trash", () => {
  it("RF-CF-32: after a restore, what the copies of before need stays, also once the product is left without it", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    await forgetCopies(bench);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    await photo(bench, null);
    await copyWithFiles(bench, "2026-12-16T19:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });

  it("RF-CF-32: with nothing changed and a Drive that refuses the copy, its files stay there", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    await photo(bench, "foto dos");
    bench.second.full = true;
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    bench.second.full = false;
    bench.second.fail(403, { on: "upload", times: 1 });
    await copyWithFiles(bench, "2026-12-16T18:00:00.000Z");
    const before = sent(bench.second);
    bench.second.full = true;
    expect(await copyWithFiles(bench, "2026-12-16T19:00:00.000Z")).toBe("unchanged");
    expect(sent(bench.second)).toEqual(before);
  });

  it("RF-CF-32: one a list does not show yet is not sent twice; twice there, only one stays", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    const file = [...bench.drive.files.values()].find(
      ({ bytes }) => String(bytes) === "foto uno",
    ) as FakeDriveFile;
    const show = hideFromLists(bench, file);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    show();
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
    bench.drive.files.set("repetida", { ...file, id: "repetida" });
    await copyWithFiles(bench, "2026-12-16T19:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
    expect(bench.drive.files.get(file.id)?.trashed).toBe(false);
  });

  it("RF-CF-12: what is free is what is left after the files went", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    const calls = bench.drive.calls.map((call, at) => [call, at] as const);
    const lastOf = (part: string): number => Number(calls.findLast(([call]) => call.includes(part))?.[1]);
    expect(lastOf("/about")).toBeGreaterThan(lastOf("PUT"));
  });

  it("RF-CF-13, RF-CF-32: a copy a list does not show yet is still there: it is not told as missing, and its files stay", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z", "manual");
    const copy = bench.copies().find(({ name }) => name.endsWith(".db.gz")) as FakeDriveFile;
    const show = hideFromLists(bench, copy);
    await photo(bench, null);
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    show();
    await addSupplier(bench, "a");
    await copyWithFiles(bench, "2026-12-16T19:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
    expect(await openTypes(bench)).toEqual([]);
  });

  it("RF-CF-32: one moved by hand out of its folder is sent again", async () => {
    const bench = await filesWorld();
    await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
    const file = [...bench.drive.files.values()].find(({ bytes }) => String(bytes) === "foto uno");
    (file as FakeDriveFile).parents = ["otra-carpeta"];
    await copyWithFiles(bench, "2026-12-16T17:00:00.000Z");
    expect(sent(bench.drive)).toEqual(["a,1", "foto uno"]);
  });
});

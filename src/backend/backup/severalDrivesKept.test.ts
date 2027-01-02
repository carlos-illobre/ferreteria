// RF-CF-31, RF-CF-10, RF-CF-14, RF-CF-18, ADR-0048 §16: the retention, what is missing and what is known again go by Drive; restoring
// and the restore test take the copy from any that answers.
import { rmSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSupplier } from "./copyFixtures";
import { eachCopy, keptCopies } from "./keptCopies";
import { runRestoreTest } from "./restoreTest";
import { before, readyFile, restoreWith } from "./restoreFixtures";
import { testRuns } from "./restoreTestFixtures";
import { runCopy } from "./runCopy";
import { closing } from "./retentionFixtures";
import { twoDrives, type TwoDrives } from "./severalDrivesFixtures";

afterEach(() => void vi.restoreAllMocks());

const days = (files: { name: string }[]): string[] =>
  files.flatMap(({ name }) => /-(\d\d)T.*-(diaria|semanal)\.db\.gz$/.exec(name)?.[1] ?? []).sort();
const gz = (files: { name: string; id: string }[]) => files.filter(({ name }) => name.endsWith(".db.gz"));
const isGone = (bench: TwoDrives): void => bench.drive.fail("network", { times: 100 });

describe("each Google Drive keeps its own", () => {
  it("RF-CF-10: one that missed some days keeps the older ones until it has as many new ones", async () => {
    const bench = await twoDrives();
    for (const day of [21, 22, 23]) await closing(bench, day);
    bench.second.full = true;
    for (const day of [24, 25, 26]) await closing(bench, day);
    bench.second.full = false;
    await closing(bench, 27);
    expect(days(bench.copies())).not.toContain("22");
    expect(days(bench.secondCopies())).toEqual(expect.arrayContaining(["22", "23", "27"]));
    expect(days(bench.secondCopies())).not.toContain("25");
  });

  it("RF-CF-13: one somebody deleted in a Drive is told of that one, and is still kept in the other", async () => {
    const bench = await twoDrives();
    await closing(bench, 21);
    const [file] = gz(bench.secondCopies());
    bench.second.files.delete(String(file?.id));
    await closing(bench, 22);
    const told = await bench.db.selectFrom("anomaly").select(["type", "data"]).execute();
    // The tests' clock jumps some days, which is told too.
    const ofCopies = told.filter(({ type }) => type.startsWith("backup"));
    expect(ofCopies.map(({ type, data }) => [type, JSON.parse(String(data))])).toEqual([
      ["backupCopyMissing", expect.objectContaining({ drive: 2 })],
    ]);
    expect((await keptCopies(bench.db)).map(({ slot }) => slot).sort()).toEqual([1, 1, 2]);
  });

  it("ADR-0048 §9.4: after a restore, what each Drive has is known again, each copy once", async () => {
    const bench = await twoDrives();
    await closing(bench, 21);
    await closing(bench, 22);
    await bench.db.deleteFrom("backup_run").execute();
    await bench.db.deleteFrom("backup_drive_copy").execute();
    await closing(bench, 23);
    const kept = await keptCopies(bench.db);
    expect(kept).toHaveLength(4);
    expect(eachCopy(kept)).toHaveLength(2);
  });

  it("RF-CF-12: what is free in each is kept when a copy goes; an account without a limit says none", async () => {
    const bench = await twoDrives();
    bench.second.isUnlimited = true;
    await closing(bench, 21);
    const spaces = await bench.db.selectFrom("backup_drive_space").select(["slot", "free_bytes"]).execute();
    expect(spaces.map(({ slot, free_bytes }) => [slot, free_bytes && free_bytes > 1e10])).toEqual([
      [1, true],
      [2, null],
    ]);
  });
});

describe("restoring with several Google Drives", () => {
  const made = async (): Promise<[TwoDrives, string]> => {
    const bench = await twoDrives();
    bench.setNow("2026-12-20T06:00:30.000Z");
    await runCopy(bench.context, "manual");
    await addSupplier(bench, "a");
    return [bench, String(gz(bench.copies())[0]?.name)];
  };

  it("RF-CF-14: the list has each copy once; with one Drive that does not answer, it says so and lists the other's", async () => {
    const [bench, name] = await made();
    expect((await restoreWith(bench, ["lista"])).lines.filter((line) => line.startsWith(name))).toHaveLength(
      1,
    );
    isGone(bench);
    const { lines, status } = await restoreWith(bench, ["lista"]);
    expect(status).toBe(0);
    expect(lines[0]).toBe("No se pudo mirar Google Drive: No se pudo llegar a Google Drive.");
    expect(lines.filter((line) => line.startsWith(name))).toHaveLength(1);
  });

  it("RF-CF-14: it restores from the second when the first does not answer, or stops halfway", async () => {
    const [bench, name] = await made();
    const order = ["preparar", name, readyFile(bench), before];
    isGone(bench);
    expect((await restoreWith(bench, order)).status).toBe(0);
    const [other] = await made();
    other.drive.fail("network", { times: 100, on: "alt=media" });
    expect((await restoreWith(other, ["preparar", name, readyFile(other), before])).status).toBe(0);
  });

  it("ADR-0048 §16: one changed in the first is not used: the second's, as it was copied, is", async () => {
    const [bench, name] = await made();
    for (const file of gz(bench.copies())) (file as unknown as { bytes: Buffer }).bytes = Buffer.from("otra");
    expect((await restoreWith(bench, ["probar", name])).status).toBe(0);
    for (const file of gz(bench.secondCopies()))
      (file as unknown as { bytes: Buffer }).bytes = Buffer.from("x");
    expect((await restoreWith(bench, ["probar", name])).lines.join()).toContain(
      "no es igual a la que se copió",
    );
  });

  it("ADR-0048 §16: changed in the first and the second gone, it is refused", async () => {
    const [bench, name] = await made();
    for (const file of gz(bench.copies())) (file as unknown as { bytes: Buffer }).bytes = Buffer.from("otra");
    bench.second.fail("network", { times: 100, on: "alt=media" });
    expect((await restoreWith(bench, ["probar", name])).status).toBe(1);
  });

  it("RF-CF-18: the test takes the copies from whichever answers, and starts by another each time", async () => {
    const [bench] = await made();
    bench.setNow("2026-12-21T04:00:00.000Z");
    const downloads = (drive: TwoDrives["drive"]) =>
      drive.calls.filter((call) => call.includes("alt=media")).length;
    const seen = downloads(bench.second);
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(downloads(bench.second)).toBe(seen);
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(downloads(bench.second)).toBeGreaterThan(seen);
    bench.second.fail("network", { times: 100 });
    expect(await runRestoreTest(bench.context)).toBe("done");
    expect(await runRestoreTest(bench.context)).toBe("done");
  });

  it("RF-CF-18: a copy that is bad in the second says it was there", async () => {
    const [bench] = await made();
    isGone(bench);
    for (const file of gz(bench.secondCopies()))
      (file as unknown as { bytes: Buffer }).bytes = Buffer.from("x");
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench))[0]?.reason_params).toContain("(en Google Drive 2)");
  });

  it("RF-CF-18: with none that answers it fails with why; cut, they are disconnected", async () => {
    const [bench] = await made();
    bench.drive.revoked = bench.second.revoked = true;
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench))[0]?.reason).toBe("accessCut");
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench)).map(({ reason }) => reason)).toContain("notConnected");
    rmSync(bench.dataDir, { recursive: true });
  });
});

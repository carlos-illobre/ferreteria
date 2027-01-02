// RF-CF-34, ADR-0048 §18: incremental copies: small, each rebuilt before it counts, and useless without their full one: never one that
// cannot be restored looks good.
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSupplier, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { localBase } from "./localBase";
import { keptCopies } from "./keptCopies";
import { hideFromLists } from "./hiddenFixtures";
import { chooseIncremental } from "./incrementalFixtures";
import { before, openReady, readyFile, restoreWith } from "./restoreFixtures";
import { runRestoreTest } from "./restoreTest";
import { testRuns } from "./restoreTestFixtures";
import { runCopy } from "./runCopy";
import { spaceFacts } from "./spaceFacts";
import { runsShown } from "./runsShown";
import { openTypes, twoDrives, type TwoDrives } from "./severalDrivesFixtures";

afterEach(() => void vi.restoreAllMocks());

const names = (files: FakeDriveFile[]): string[] =>
  files.flatMap(({ name }) => /T(\d{4}Z-\w+\.(?:db|inc))\.gz$/.exec(name)?.[1] ?? []).sort();

const at = async (
  bench: CopyBench,
  when: string,
  request: "frequent" | "manual" = "frequent",
): Promise<string> => {
  bench.setNow(`2026-12-${when}:00.000Z`);
  await addSupplier(bench, when);
  return runCopy(bench.context, request);
};

// A full one and two incremental ones after it.
const world = async (): Promise<TwoDrives> => {
  const bench = await twoDrives();
  await chooseIncremental(bench);
  for (const when of ["16T13:00", "16T15:00", "16T17:00"]) expect(await at(bench, when)).toBe("done");
  return bench;
};
const fullOf = (files: FakeDriveFile[]): FakeDriveFile =>
  files.find(({ name }) => name.endsWith(".db.gz")) as FakeDriveFile;
const wholes = async (bench: TwoDrives): Promise<string[]> =>
  (await restoreWith(bench, ["lista"])).lines.flatMap(
    (line) => /T(\d{4})Z-\w+\.db\.gz/.exec(line)?.[1] ?? [],
  );

describe("incremental copies", () => {
  it("RF-CF-34: the first is full, the next ones only what changed, in every Drive; restored, each is its day whole", async () => {
    const bench = await world();
    const expected = ["1300Z-frecuente.db", "1500Z-frecuente.inc", "1700Z-frecuente.inc"];
    expect([names(bench.copies()), names(bench.secondCopies())]).toEqual([expected, expected]);
    const sizes = bench
      .copies()
      .filter(({ name }) => name.endsWith(".gz"))
      .map(({ bytes }) => bytes.length);
    expect(Math.max(...sizes.slice(1))).toBeLessThan(Number(sizes[0]) / 2);
    expect(await wholes(bench)).toEqual(["1700", "1500", "1300"]);
    expect((await restoreWith(bench, ["lista"])).lines[1]).toContain(", incremental)");
    const { filesDir, clock } = bench.context;
    const facts = await spaceFacts(bench.db, { filesDir, now: clock() });
    expect([facts.copyBytes, facts.incrementalBytes]).toEqual([
      sizes[0],
      Math.round((Number(sizes[1]) + Number(sizes[2])) / 2),
    ]);
    const name = "ferrebress-pruebas-2026-12-16T1500Z-frecuente.db.gz";
    expect((await restoreWith(bench, ["preparar", name, readyFile(bench), before])).status).toBe(0);
    const db = openReady(bench);
    const suppliers = await db.selectFrom("supplier").select("id").orderBy("id").execute();
    expect(suppliers.map(({ id }) => id)).toEqual(["16T13:00", "16T15:00"]);
    await db.destroy();
    expect(await runRestoreTest(bench.context)).toBe("done");
  });

  it("RF-CF-34: by hand, and past the days chosen, it is a full one; with the setting off again, always", async () => {
    const bench = await world();
    await at(bench, "16T18:00", "manual");
    await at(bench, "24T19:00");
    await chooseIncremental(bench, 0);
    await at(bench, "24T20:00");
    const all = names(bench.copies());
    expect(all).toEqual(
      expect.arrayContaining(["1800Z-manual.db", "1900Z-frecuente.db", "2000Z-frecuente.db"]),
    );
    expect(await localBase.read(bench.context.filesDir, "x")).toBeNull();
  });

  it.each([
    ["deleted", (bench: TwoDrives, full: FakeDriveFile) => void bench.second.files.delete(full.id)],
    ["in the trash", (_: TwoDrives, full: FakeDriveFile) => void (full.trashed = true)],
    ["changed", (_: TwoDrives, full: FakeDriveFile) => void (full.bytes = Buffer.from("rota"))],
  ])(
    "RF-CF-34: with the full one %s in a Drive, a full one is made, it says why, and the others do not count",
    async (_, spoil) => {
      const bench = await world();
      spoil(bench, fullOf(bench.secondCopies()));
      await at(bench, "16T19:00");
      expect(names(bench.secondCopies())).toContain("1900Z-frecuente.db");
      const inSecond = (await keptCopies(bench.db)).filter(({ slot, baseName }) => slot === 2 && baseName);
      expect(inSecond).toEqual([]);
      expect((await runsShown(bench.db, bench.context.clock())).lastCopy?.text).toBe(
        "Se hizo completa: la anterior completa falta o cambió en Google Drive 2.",
      );
      expect((await openTypes(bench)).map(([type]) => type)).toContain("backupCopyMissing");
      // In the first one they still serve, and only from there they are offered.
      expect(await wholes(bench)).toEqual(["1900", "1700", "1500", "1300"]);
      bench.drive.fail("network", { times: 100 });
      expect(await wholes(bench)).toEqual(expect.arrayContaining(["1900"]));
      expect(await wholes(bench)).not.toContain("1700");
    },
  );

  it("RF-CF-34: nothing new, but the full one is gone: the last good copy no longer serves, and a full one is made", async () => {
    const bench = await world();
    for (const files of [bench.copies(), bench.secondCopies()]) fullOf(files).trashed = true;
    bench.setNow("2026-12-16T18:30:00.000Z");
    expect(await runCopy(bench.context, "frequent")).toBe("done");
    expect(names(bench.copies())).toContain("1830Z-frecuente.db");
  });

  it("RF-CF-10: the retention never takes out a full one that an incremental one that stays needs", async () => {
    const bench = await world();
    for (const when of ["16T18:00", "16T19:00", "16T20:00"]) await at(bench, when);
    // Three frequent ones are kept, all incremental: the full one stays with them.
    expect(names(bench.copies())).toEqual([
      "1300Z-frecuente.db",
      "1800Z-frecuente.inc",
      "1900Z-frecuente.inc",
      "2000Z-frecuente.inc",
    ]);
    await chooseIncremental(bench, 0);
    for (const when of ["16T21:00", "16T22:00", "16T23:00"]) await at(bench, when);
    await at(bench, "17T14:00");
    expect(names(bench.copies())).not.toContain("1300Z-frecuente.db");
  });

  it("RF-CF-34: one that does not rebuild the same, or without the full one on the server, is a full one", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await world();
    await localBase.forget(bench.context.filesDir);
    await at(bench, "16T18:00");
    expect(names(bench.copies())).toContain("1800Z-frecuente.db");
  });

  it("RF-CF-18: the restore test says when one lacks its full one", async () => {
    const bench = await world();
    for (const files of [bench.copies(), bench.secondCopies()]) fullOf(files).trashed = true;
    expect(await runRestoreTest(bench.context)).toBe("failed");
    expect((await testRuns(bench)).map(({ reason }) => reason)).toContain("testBaseMissing");
  });

  it("RF-CF-34: with the full ones chosen again, the incremental ones left are still looked after", async () => {
    const bench = await world();
    await chooseIncremental(bench, 0);
    const full = fullOf(bench.secondCopies());
    full.bytes = Buffer.from("rota");
    await at(bench, "16T19:00");
    const inSecond = (await keptCopies(bench.db)).filter(({ slot, baseName }) => slot === 2 && baseName);
    expect(inSecond).toEqual([]);
    // One a list does not show yet is there all the same.
    const show = hideFromLists(bench, fullOf(bench.copies()));
    await at(bench, "16T20:00");
    show();
    const inFirst = (await keptCopies(bench.db)).filter(({ slot, baseName }) => slot === 1 && baseName);
    expect(inFirst.length).toBeGreaterThan(0);
  });
});

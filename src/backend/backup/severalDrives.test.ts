// RF-CF-31, RF-CF-13, ADR-0048 §16: each copy goes to every connected Google Drive; one that fails does not stop the others and
// is told by itself; a copy is good when it is in one, and what is missing goes the next time, never twice.
import { describe, expect, it } from "vitest";
import { addSupplier } from "./copyFixtures";
import { eachCopy, keptCopies } from "./keptCopies";
import { copyAt, openTypes, twoDrives, type TwoDrives } from "./severalDrivesFixtures";

const names = (files: { name: string }[]): string[] => files.map(({ name }) => name).sort();
const placesOf = async (bench: TwoDrives): Promise<[string, number][]> =>
  (await keptCopies(bench.db)).map(({ kind, slot }) => [kind, slot]);

describe("the copies in several Google Drives", () => {
  it("RF-CF-31: the same copy is in both, each in its folder, and neither says anything of the other", async () => {
    const bench = await twoDrives();
    expect(await copyAt(bench, "15:00")).toBe("done");
    expect(names(bench.copies())).toHaveLength(2);
    expect(names(bench.secondCopies())).toEqual(names(bench.copies()));
    const said = (files: Map<string, { bytes: Buffer; name: string }>): string =>
      [...files.values()]
        .filter(({ name }) => name.endsWith(".json"))
        .map(({ bytes }) => String(bytes))
        .join();
    expect(said(bench.drive.files)).not.toContain("000000000002");
    expect(said(bench.second.files)).not.toContain("000000000001");
    expect(said(bench.second.files)).not.toContain("@");
    expect(eachCopy(await keptCopies(bench.db))).toHaveLength(1);
  });

  it("RF-CF-31: one without room does not stop the other; the copy is good and it is told once, until one gets there", async () => {
    const bench = await twoDrives();
    bench.second.full = true;
    expect(await copyAt(bench, "15:00")).toBe("done");
    await addSupplier(bench, "a");
    expect(await copyAt(bench, "17:00")).toBe("done");
    expect(names(bench.secondCopies())).toEqual([]);
    expect(await openTypes(bench)).toEqual([["backupDriveMissed", "2"]]);
    bench.second.full = false;
    await addSupplier(bench, "b");
    expect(await copyAt(bench, "19:00")).toBe("done");
    expect(names(bench.secondCopies())).toHaveLength(2);
    bench.second.full = true;
    await addSupplier(bench, "c");
    await copyAt(bench, "21:00");
    expect(await openTypes(bench)).toEqual([
      ["backupDriveMissed", "2"],
      ["backupDriveMissed", "2"],
    ]);
  });

  it("RF-CF-31: the first one failing, the copy is good in the second", async () => {
    const bench = await twoDrives();
    bench.drive.full = true;
    expect(await copyAt(bench, "15:00")).toBe("done");
    expect(await placesOf(bench)).toEqual([["frecuente", 2]]);
    expect(await openTypes(bench)).toEqual([["backupDriveMissed", "1"]]);
  });

  it("RF-CF-31: nothing changed since, the copy goes as it was to the one that did not get it, and once", async () => {
    const bench = await twoDrives();
    bench.second.full = true;
    // Telling it is a change of the data too: the next one is new, and misses the second all the same.
    await copyAt(bench, "15:00");
    await copyAt(bench, "17:00");
    const own = names(bench.copies());
    bench.second.full = false;
    expect(await copyAt(bench, "19:00")).toBe("unchanged");
    expect(names(bench.secondCopies())).toHaveLength(2);
    expect(own).toEqual(expect.arrayContaining(names(bench.secondCopies())));
    expect(await copyAt(bench, "21:00")).toBe("unchanged");
    expect(names(bench.secondCopies())).toHaveLength(2);
    expect(names(bench.copies())).toEqual(own);
  });

  it("RF-CF-31: completing it may fail too: told, and tried again", async () => {
    const bench = await twoDrives();
    bench.second.full = true;
    await copyAt(bench, "15:00");
    await copyAt(bench, "17:00");
    expect(await copyAt(bench, "19:00")).toBe("unchanged");
    expect(await openTypes(bench)).toEqual([["backupDriveMissed", "2"]]);
  });

  it("ADR-0048 §6: with one that cannot be opened and nothing changed, the run still says there were no changes", async () => {
    const bench = await twoDrives();
    await copyAt(bench, "15:00");
    bench.second.fail("network", { times: 4, on: "oauth2" });
    expect(await copyAt(bench, "17:00")).toBe("unchanged");
    expect(await openTypes(bench)).toEqual([["backupDriveMissed", "2"]]);
  });

  it("RF-CF-31: compressed otherwise, the last copy is not completed with a file that is not the same: a new one goes to both", async () => {
    const bench = await twoDrives();
    bench.second.full = true;
    await copyAt(bench, "15:00");
    await copyAt(bench, "17:00");
    bench.second.full = false;
    await bench.db.updateTable("backup_run").set({ sha256: "otra" }).execute();
    expect(await copyAt(bench, "19:00")).toBe("done");
    expect(names(bench.secondCopies())).toHaveLength(2);
  });

  it("RF-CF-31: both failing, the copy fails once, with the first one's reason", async () => {
    const bench = await twoDrives();
    bench.drive.full = true;
    bench.second.fail("network", { times: 4, on: "upload" });
    expect(await copyAt(bench, "15:00")).toBe("failed");
    const run = await bench.db.selectFrom("backup_run").select(["status", "reason"]).executeTakeFirst();
    expect(run).toEqual({ status: "failed", reason: "driveFull" });
    expect(await openTypes(bench)).toEqual([["backupCopyFailed", "undefined"]]);
  });

  it("RF-CF-31: neither can be opened: the same", async () => {
    const bench = await twoDrives();
    for (const drive of [bench.drive, bench.second]) drive.fail("network", { times: 4, on: "oauth2" });
    expect(await copyAt(bench, "15:00")).toBe("failed");
    expect(await openTypes(bench)).toEqual([["backupCopyFailed", "undefined"]]);
  });
});

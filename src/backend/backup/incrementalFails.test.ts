// RF-CF-34, RF-CF-31, ADR-0048 §18: incremental copies when something else fails: a Google Drive, the server's disk, or a cut halfway.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { missedCopies } from "./copyPlaces";
import { chooseIncremental, copyNewAt, fullOf, incrementalWorld, names } from "./incrementalFixtures";
import { hideFromLists } from "./hiddenFixtures";
import { localBase } from "./localBase";
import { onStart } from "./onStart";
import { before, readyFile, restoreWith } from "./restoreFixtures";
import { runCopy } from "./runCopy";
import { runsShown } from "./runsShown";
import { openTypes, twoDrives } from "./severalDrivesFixtures";
import { takeWholeDir, wholeDirOf } from "./wholeDir";

afterEach(() => void vi.restoreAllMocks());

describe("incremental copies when something fails", () => {
  it.each(["new", "the last one, unchanged"])(
    "RF-CF-31, RF-CF-34: a Drive that fails when asked for its full one misses the copy (%s); the other has it, still incremental",
    async (what) => {
      const bench = await incrementalWorld();
      const full = fullOf(bench.secondCopies());
      bench.second.fail(500, { times: 20, on: `files/${full.id}` });
      if (what === "new") expect(await copyNewAt(bench, "16T19:00")).toBe("done");
      else {
        bench.setNow("2026-12-16T19:00:00.000Z");
        expect(await runCopy(bench.context, "frequent")).toBe("unchanged");
      }
      expect(names(bench.copies()).includes("1900Z-frecuente.inc")).toBe(what === "new");
      expect(names(bench.secondCopies())).not.toContain("1900Z-frecuente.inc");
      expect((await missedCopies(bench.db)).map(({ slot, reason }) => [slot, reason])).toEqual([
        [2, "unreachable"],
      ]);
    },
  );

  it("RF-CF-31, RF-CF-34: none answering about its full one, the copy fails once, with the first one's reason", async () => {
    const bench = await incrementalWorld();
    for (const [drive, files] of [
      [bench.drive, bench.copies()],
      [bench.second, bench.secondCopies()],
    ] as const)
      drive.fail(500, { times: 20, on: `files/${fullOf(files).id}` });
    expect(await copyNewAt(bench, "16T19:00")).toBe("failed");
    expect((await openTypes(bench)).map(([type]) => type)).toEqual(["backupCopyFailed"]);
  });

  it("RF-CF-10, RF-CF-34: with the full one gone, the incremental ones that needed it go to the trash with their .json, only there", async () => {
    const bench = await incrementalWorld();
    fullOf(bench.secondCopies()).trashed = true;
    await copyNewAt(bench, "16T19:00");
    expect(
      bench
        .secondCopies()
        .map(({ name }) => name.slice(29))
        .sort(),
    ).toEqual(["T1300Z-frecuente.json", "T1900Z-frecuente.db.gz", "T1900Z-frecuente.json"]);
  });

  it("RF-CF-34: after a restore, a full one the list does not show yet is asked for by its name: what needs it stays", async () => {
    const bench = await incrementalWorld();
    for (const table of ["backup_drive_copy", "backup_run"] as const)
      await bench.db.deleteFrom(table).execute();
    const show = hideFromLists(bench, fullOf(bench.copies()));
    await copyNewAt(bench, "16T19:00");
    show();
    expect(names(bench.copies())).toEqual(
      expect.arrayContaining(["1500Z-frecuente.inc", "1700Z-frecuente.inc"]),
    );
  });

  it("RF-CF-34: one of its name in another folder, or changed, is not the full one", async () => {
    const bench = await incrementalWorld();
    for (const table of ["backup_drive_copy", "backup_run"] as const)
      await bench.db.deleteFrom(table).execute();
    fullOf(bench.copies()).parents = ["otra-carpeta"];
    const changed = fullOf(bench.secondCopies());
    changed.bytes = Buffer.from("rota");
    const show = hideFromLists(bench, changed);
    await copyNewAt(bench, "16T19:00");
    show();
    for (const files of [bench.copies(), bench.secondCopies()])
      expect(names(files).filter((name) => name.endsWith(".inc"))).toEqual([]);
  });

  it("RF-CF-34: a full copy that cannot be kept on the server is a good copy all the same: it is told, and the next one is full", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await twoDrives();
    await chooseIncremental(bench);
    vi.spyOn(localBase, "keep").mockRejectedValueOnce(new Error("ENOSPC"));
    expect(await copyNewAt(bench, "16T13:00")).toBe("done");
    expect((await runsShown(bench.db, bench.context.clock())).lastCopy?.status).toBe("done");
    expect((await openTypes(bench)).map(([type]) => type)).toEqual(["serverError"]);
    expect(await copyNewAt(bench, "16T15:00")).toBe("done");
    expect(await copyNewAt(bench, "16T17:00")).toBe("done");
    expect(names(bench.copies())).toEqual([
      "1300Z-frecuente.db",
      "1500Z-frecuente.db",
      "1700Z-frecuente.inc",
    ]);
  });

  it("RF-CF-14: what a cut left of putting a copy together goes at the start and before the next one", async () => {
    const bench = await incrementalWorld();
    const left = (by: "server" | "terminal"): string => {
      const folder = join(wholeDirOf(bench.context.filesDir, by), "whole-cortada");
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "whole.db"), "x");
      return folder;
    };
    const ofTerminal = left("terminal");
    const name = "ferrebress-pruebas-2026-12-16T1500Z-frecuente.db.gz";
    expect((await restoreWith(bench, ["preparar", name, readyFile(bench), before])).status).toBe(0);
    expect(existsSync(ofTerminal)).toBe(false);
    expect(existsSync(wholeDirOf(bench.context.filesDir, "terminal"))).toBe(false);
    const ofServer = left("server");
    left("terminal");
    await onStart({ ...bench.context, filesDir: bench.context.filesDir } as never);
    expect([existsSync(ofServer), existsSync(ofTerminal)]).toEqual([false, false]);
  });

  it("RF-CF-14: the start leaves alone what a terminal that is still working has, and not what another process with its number left", async () => {
    const bench = await twoDrives();
    const folder = wholeDirOf(bench.context.filesDir, "terminal");
    await takeWholeDir(folder);
    await onStart(bench.context as never);
    expect(existsSync(folder)).toBe(true);
    for (const left of [`${process.pid} 1`, "999999999 1"]) {
      await takeWholeDir(folder);
      writeFileSync(join(folder, "working"), left);
      await onStart(bench.context as never);
      expect(existsSync(folder)).toBe(false);
    }
  });
});

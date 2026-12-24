// Tests only (ADR-0057 §5): two installations with a database each, and the copy that `bajar` leaves in production's
// for preproduction to restore, with invented data.
import { join } from "node:path";
import { expect } from "vitest";
import { copyBench, thisMark, type CopyBench } from "./copyFixtures";
import { before, readyFile, restoreWith, type Said } from "./restoreFixtures";

export const copyName = "ferrebress-produccion-2026-12-21T0500Z-manual.db.gz";

export const installedAs = async (installation: string): Promise<CopyBench> => {
  const bench = await copyBench({ ...thisMark("2026-12-16T15:00:00.000Z"), environment: "produccion" });
  bench.context = { ...bench.context, env: { ...bench.context.env, BACKUP_ENVIRONMENT: installation } };
  return bench;
};

// `bajar` in production at 04:00 of 21/12/2026 in Argentina; where it leaves the copy.
export const broughtFrom = async (bench: CopyBench): Promise<string> => {
  bench.setNow("2026-12-21T07:00:00.000Z");
  const folder = join(bench.dataDir, ".restore", "out");
  expect((await restoreWith(bench, ["bajar", copyName, folder])).status).toBe(0);
  return join(folder, copyName);
};

export const prepare = (bench: CopyBench, file: string): Promise<Said> =>
  restoreWith(bench, ["preparar-archivo", file, readyFile(bench), before]);

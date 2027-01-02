// RF-CF-32, ADR-0048 §17: the real sizes the estimate of the screen comes from.
import { expect, it } from "vitest";
import { copyWithFiles, filesWorld } from "./copyFilesFixtures";
import { addSupplier } from "./copyFixtures";
import { spaceFacts } from "./spaceFacts";

it("RF-CF-32: the estimate comes from what there is: the last copy, how they grew and each kind of file", async () => {
  const bench = await filesWorld();
  const facts = (now: string) =>
    spaceFacts(bench.db, { filesDir: bench.context.filesDir, now: new Date(now) });
  expect(await facts("2026-12-16T15:00:00.000Z")).toMatchObject({
    ...{ copyBytes: null, monthlyGrowthBytes: null },
    files: {
      photos: { count: 1, bytes: 8 },
      sheets: { count: 1, bytes: 3 },
      captures: { count: 0, bytes: 0 },
    },
  });
  await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
  expect(await facts("2026-12-16T15:00:00.000Z")).toMatchObject({ monthlyGrowthBytes: null });
  await bench.db.updateTable("backup_run").set({ size_bytes: 1000 }).execute();
  await addSupplier(bench, "a");
  await copyWithFiles(bench, "2027-01-15T15:00:00.000Z");
  const later = await facts("2027-01-15T15:00:00.000Z");
  expect(later.monthlyGrowthBytes).toBe(Number(later.copyBytes) - 1000);
});

// Plan C9, ADR-0048 §6: a copy left halfway because the server stopped ends as failed at the next start, with its
// reason, and does not hold back the next copy.
import { describe, expect, it } from "vitest";
import { addSupplier, copyBench } from "./copyFixtures";
import { onStart } from "./onStart";
import { runCopy } from "./runCopy";
import { startBackupRun } from "./startBackupRun";

describe("freeInterrupted", () => {
  it("RF-CF-09: a copy halfway from before the start does not stop the next one, and stays failed", async () => {
    const bench = await copyBench();
    const before = new Date("2026-12-16T14:00:00.000Z");
    const halfway = await startBackupRun(bench.db, {
      run: { operation: "copy", copyKind: "frecuente" },
      now: before,
    });
    expect(await runCopy(bench.context, "frecuente")).toBe("busy");
    await onStart(bench.context);
    await addSupplier(bench, "proveedor-1");
    expect(await runCopy(bench.context, "frecuente")).toBe("done");
    const runs = await bench.db
      .selectFrom("backup_run")
      .select(["id", "status", "busy", "reason", "finished_at"])
      .orderBy("id")
      .execute();
    expect(runs.map(({ id, ...run }) => ({ ...run, isHalfway: id === halfway }))).toEqual([
      {
        status: "failed",
        busy: null,
        reason: "interrupted",
        finished_at: "2026-12-16T15:00:00.000Z",
        isHalfway: true,
      },
      { status: "done", busy: null, reason: null, finished_at: "2026-12-16T15:00:00.000Z", isHalfway: false },
    ]);
  });

  it("ADR-0048 §6: with nothing running, the start changes nothing", async () => {
    const bench = await copyBench();
    await runCopy(bench.context, "manual");
    const before = await bench.db.selectFrom("backup_run").selectAll().execute();
    await onStart(bench.context);
    expect(await bench.db.selectFrom("backup_run").selectAll().execute()).toEqual(before);
  });
});

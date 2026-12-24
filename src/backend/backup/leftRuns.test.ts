// S5 SRV-6, RF-CF-13, ADR-0048 §6: a copy or a test whose failure could not be written (the database locked right then)
// does not keep the slot until the next start: the timer ends it as failed and the next copy enters.
import { afterEach, expect, it, vi } from "vitest";
import * as problems from "./reportBackupProblem";
import { openedAnomalies } from "./backupAnomalyFixtures";
import { backupTimer } from "./backupTimer";
import { addSupplier } from "./copyFixtures";
import { leftRuns } from "./leftRuns";
import { runRestoreTest } from "./restoreTest";
import { benchWithCopies } from "./restoreTestFixtures";
import { runCopy } from "./runCopy";

vi.mock("./reportBackupProblem", { spy: true });

afterEach(() => {
  backupTimer.stop();
  vi.restoreAllMocks();
});

it.each([
  ["copy", "copyFailed", "backupCopyFailed"],
  ["test", "testFailed", "backupTestFailed"],
] as const)(
  "S5 SRV-6: a %s left halfway ends as failed (%s) and frees the slot",
  async (operation, reason, type) => {
    const bench = await benchWithCopies();
    bench.drive.fail("network", { times: 4, on: operation === "test" ? "alt=media" : "/upload/" });
    await addSupplier(bench, "proveedor-1");
    vi.mocked(problems.reportBackupProblem).mockRejectedValueOnce(new Error("database is locked"));
    const task = operation === "copy" ? runCopy(bench.context, "manual") : runRestoreTest(bench.context);
    await expect(task).rejects.toThrow("database is locked");
    expect(await runCopy(bench.context, "manual")).toBe("busy");
    await leftRuns.free(bench.context);
    const left = await bench.db
      .selectFrom("backup_run")
      .select(["operation", "status", "busy"])
      .where("reason", "=", reason)
      .execute();
    expect(left).toEqual([{ operation, status: "failed", busy: null }]);
    expect(await openedAnomalies(bench.db)).toMatchObject([{ type, data: { reason } }]);
    expect(await runCopy(bench.context, "manual")).toBe("done");
  },
);

it("S5 SRV-6: the timer frees it before anything else", async () => {
  const bench = await benchWithCopies();
  bench.context.freeSpace = async () => 1;
  vi.mocked(problems.reportBackupProblem).mockRejectedValueOnce(new Error("database is locked"));
  await expect(runCopy(bench.context, "manual")).rejects.toThrow();
  const nothing = async (): Promise<void> => undefined;
  await backupTimer.start(bench.context, { copy: nothing, test: nothing });
  expect(await bench.db.selectFrom("backup_run").select("id").where("busy", "=", 1).execute()).toEqual([]);
});

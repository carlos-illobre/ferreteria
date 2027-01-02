// RF-CF-18, RF-CF-13, ADR-0048 §10 and §12 (plan C11): the restore test brings each copy to today's schema with the
// migrations it lacks, on a copy apart from the live database; one that fails, and both copies together slower than
// the setting, leave their problem.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { leftovers } from "./copyFixtures";
import { runRestoreTest } from "./restoreTest";
import { benchWithCopies, daily, testRuns, withMigration } from "./restoreTestFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runRestoreTest, bringing an old copy up to date", () => {
  it("RF-CF-18: an old copy gets the migration it lacks and passes", async () => {
    const bench = await benchWithCopies();
    let ran = 0;
    const migrations = withMigration(async (db) => {
      ran += 1;
      expect(readdirSync(join(bench.dataDir, "restore-test"))).toContain("copy.db");
      await db.schema.createTable("prueba_nueva").addColumn("id", "text").execute();
    });
    expect(await runRestoreTest(bench.context, migrations)).toBe("done");
    expect(ran).toBe(1);
    const live = (await bench.db.introspection.getTables()).map(({ name }) => name);
    expect(live).not.toContain("prueba_nueva");
    expect(leftovers(bench)).toEqual([]);
  });

  it("RF-CF-18: a migration that fails with the copy's data fails the test, saying which copy", async () => {
    const bench = await benchWithCopies();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const migrations = withMigration(async () => {
      throw new Error("A migration that fails with old data.");
    });
    expect(await runRestoreTest(bench.context, migrations)).toBe("failed");
    expect(await testRuns(bench)).toMatchObject([
      { status: "failed", reason: "testNotUpToDate", reason_params: JSON.stringify({ copy: daily }) },
    ]);
    expect(leftovers(bench)).toEqual([]);
  });

  it("RF-CF-18: when both copies fail, the second is an alert of its own", async () => {
    const bench = await benchWithCopies({ older: true });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const migrations = withMigration(async () => {
      throw new Error("A migration that fails with old data.");
    });
    expect(await runRestoreTest(bench.context, migrations)).toBe("failed");
    expect(await testRuns(bench)).toMatchObject([
      { operation: "test", status: "failed", reason: "testNotUpToDate" },
      {
        operation: "alert",
        reason: "testNotUpToDate",
        reason_params: JSON.stringify({ copy: "La copia anual de 2025" }),
      },
    ]);
  });

  it("RF-CF-13: both copies together slower than the setting leave the alert, with the minutes", async () => {
    const bench = await benchWithCopies({ older: true });
    const migrations = withMigration(async () => {
      bench.setNow("2026-12-21T06:01:00.000Z");
    });
    expect(await runRestoreTest(bench.context, migrations)).toBe("done");
    expect(await testRuns(bench)).toMatchObject([
      { operation: "test", status: "done", finished_at: "2026-12-21T06:01:00.000Z" },
      { operation: "alert", reason: "testSlow", reason_params: JSON.stringify({ minutes: 121 }) },
    ]);
  });

  it("RF-CF-13: as long as the setting, it leaves no alert", async () => {
    const bench = await benchWithCopies();
    const migrations = withMigration(async () => {
      bench.setNow("2026-12-21T06:00:59.000Z");
    });
    expect(await runRestoreTest(bench.context, migrations)).toBe("done");
    expect(await testRuns(bench)).toHaveLength(1);
  });
});

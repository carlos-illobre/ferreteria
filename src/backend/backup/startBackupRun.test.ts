// ADR-0048 §6, RF-CF-09: one copy at a time; two that start together, only one enters.
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { reportBackupProblem } from "./reportBackupProblem";
import { startBackupRun } from "./startBackupRun";

const now = new Date("2026-12-16T15:00:00.000Z");

describe("startBackupRun", () => {
  it("RF-CF-09: of two copies at once only one enters, and a test waits for it too", async () => {
    const { db } = await testApp();
    const copy = { operation: "copy", copyKind: "frecuente" } as const;
    const started = await Promise.all([
      startBackupRun(db, { run: copy, now }),
      startBackupRun(db, { run: copy, now }),
    ]);
    expect(started.filter((id) => id !== null)).toHaveLength(1);
    expect(await startBackupRun(db, { run: { operation: "test", copyKind: null }, now })).toBeNull();
    expect(await db.selectFrom("backup_run").select(["operation", "copy_kind", "status"]).execute()).toEqual([
      { operation: "copy", copy_kind: "frecuente", status: "running" },
    ]);
  });

  it("RF-CF-09: once the run ends, the next one starts", async () => {
    const { db } = await testApp();
    const id = await startBackupRun(db, { run: { operation: "copy", copyKind: "manual" }, now });
    await reportBackupProblem(db, {
      runId: id ?? "",
      reason: "unreachable",
      params: {},
      now,
      anomaly: async () => null,
    });
    expect(await startBackupRun(db, { run: { operation: "test", copyKind: null }, now })).not.toBeNull();
  });
});

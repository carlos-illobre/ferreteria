// ADR-0048 §11.10, RF-CF-13 (plan C5): a problem stays in backup_run with its reason, read back in plain words as
// «Copias de seguridad» shows it; a run that failed ends and frees the slot.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import { backupReasons } from "@shared/backup/backupReasons";
import { testApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import { reportBackupProblem } from "./reportBackupProblem";
import { startBackupRun } from "./startBackupRun";

const now = new Date("2026-12-16T15:00:00.000Z");
const later = new Date("2026-12-16T15:02:00.000Z");

const anomaly = async (): Promise<null> => null;

// Each row's reason as the screen writes it.
const shown = async (db: Kysely<Database>): Promise<object[]> => {
  const rows = await db.selectFrom("backup_run").selectAll().orderBy("id").execute();
  return rows.map(({ operation, status, busy, finished_at, reason, reason_params }) => {
    const declaration = backupReasons[reason as keyof typeof backupReasons] as {
      params: v.GenericSchema;
      text: (params: unknown) => string;
    };
    const text = declaration.text(v.parse(declaration.params, JSON.parse(reason_params ?? "")));
    return { operation, status, busy, finished_at, text };
  });
};

describe("reportBackupProblem", () => {
  it("RF-CF-13: a copy that failed ends with why, in plain words", async () => {
    const { db } = await testApp();
    const runId = await startBackupRun(db, { run: { operation: "copy", copyKind: "diaria" }, now });
    await reportBackupProblem(db, {
      runId: runId ?? "",
      reason: "wrongFolder",
      params: {},
      now: later,
      anomaly,
    });
    expect(await shown(db)).toEqual([
      {
        operation: "copy",
        status: "failed",
        busy: null,
        finished_at: later.toISOString(),
        text: "La carpeta de Drive no es la de este sistema.",
      },
    ]);
  });

  it("RF-CF-13: an alert without a run is a row of its own, with its parameters", async () => {
    const { db } = await testApp();
    await reportBackupProblem(db, { reason: "uncopiedChanges", params: { hours: 6 }, now, anomaly });
    expect(await shown(db)).toEqual([
      {
        operation: "alert",
        status: "done",
        busy: null,
        finished_at: now.toISOString(),
        text: "Hay cambios sin copiar desde hace 6 horas.",
      },
    ]);
  });

  it("RF-CF-13: parameters that do not fit the reason are refused, so a text never shows a stray value", async () => {
    const { db } = await testApp();
    const params = { copy: "x".repeat(101) };
    await expect(reportBackupProblem(db, { reason: "testDamaged", params, now, anomaly })).rejects.toThrow();
  });
});

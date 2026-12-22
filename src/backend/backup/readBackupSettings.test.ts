// RF-CF-04, ADR-0048 §8: the settings in use are the ones saved in param or the initial ones of the environment.
import { expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { toE4 } from "@shared/units/toE4";
import { readBackupSettings } from "./readBackupSettings";

it("RF-CF-04: a saved setting is read in its unit; the others start at the value of the environment", async () => {
  const { db } = await testApp();
  await db
    .insertInto("param")
    .values([
      { id: "backupEveryHours", value_e4: toE4(4), updated_at: "2026-12-16T15:00:00.000Z" },
      { id: "backupClosingCopy", value_e4: toE4(0), updated_at: "2026-12-16T15:00:00.000Z" },
    ])
    .execute();
  const settings = await readBackupSettings(db, "produccion");
  expect([settings.backupEveryHours, settings.backupClosingCopy, settings.backupKeepDaily]).toEqual([
    4, 0, 7,
  ]);
  expect((await readBackupSettings(db, "pruebas")).backupKeepDaily).toBe(3);
});

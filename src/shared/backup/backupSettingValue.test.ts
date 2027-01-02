// RF-CF-04, RF-CF-09, RF-CF-10, ADR-0048 §8: each backup setting starts at the value of its environment and stays
// within the floors and ceilings of securityLimits.ts, which nobody changes from Administración (RF-CF-17).
import { describe, expect, it } from "vitest";
import { securityLimits } from "../security/securityLimits";
import { backupSettings, type BackupSettingId } from "./backupSettings";
import { backupSettingRange, backupSettingValues, isBackupSettingInRange } from "./backupSettingValue";

// ADR-0048 §8, as its table says it: initial in production and in tests, minimum and maximum.
const table: [BackupSettingId, number, number, number, number][] = [
  ["backupEveryHours", 2, 8, 1, 8],
  ["backupClosingCopy", 1, 1, 0, 1],
  ["backupClosingMinutes", 15, 15, 0, 120],
  ["backupSkipUnchanged", 1, 1, 0, 1],
  ["backupIncremental", 0, 0, 0, 1],
  ["backupFullEveryDays", 7, 7, 1, 30],
  ["backupKeepFrequent", 8, 0, 0, 48],
  ["backupKeepDaily", 7, 3, 1, 60],
  ["backupKeepWeekly", 4, 1, 0, 52],
  ["backupKeepMonthly", 12, 0, 0, 120],
  ["backupAnnualNoticeDays", 30, 30, 7, 90],
  ["backupKeepManual", 3, 1, 0, 20],
  ["backupTestEveryDays", 7, 7, 1, 30],
  ["backupTestMinutes", 60, 60, 15, 600],
  ["backupTestSlowMinutes", 120, 120, 5, 240],
  ["backupFreeSpacePercent", 10, 10, 5, 50],
  ["backupSizeJumpPercent", 50, 50, 10, 500],
];

describe("backup settings", () => {
  it.each(table)("ADR-0048 §8: %s starts at %i in production and %i in tests", (id, produccion, pruebas) => {
    expect(backupSettingValues({}, "produccion")[id]).toBe(produccion);
    expect(backupSettingValues({}, "pruebas")[id]).toBe(pruebas);
  });

  it.each(table)(
    "ADR-0048 §8: %s accepts from %4$i to %5$i, and not one less nor one more",
    (id, ...[, , min, max]) => {
      for (const environment of ["produccion", "pruebas"] as const) {
        expect(backupSettingRange(id, environment)).toEqual({ min, max });
        expect(
          [min - 1, min, max, max + 1].map((value) => isBackupSettingInRange(id, value, environment)),
        ).toEqual([false, true, true, false]);
      }
    },
  );

  it("RF-CF-10: annual copies are kept 10 years at least in production, and none in tests", () => {
    expect(backupSettingValues({}, "produccion").backupAnnualYears).toBe(10);
    expect(backupSettingValues({}, "pruebas").backupAnnualYears).toBe(0);
    expect(isBackupSettingInRange("backupAnnualYears", 9, "produccion")).toBe(false);
    expect(isBackupSettingInRange("backupAnnualYears", 0, "pruebas")).toBe(true);
    expect(isBackupSettingInRange("backupAnnualYears", 31, "pruebas")).toBe(false);
  });

  it("RF-CF-17: every floor and ceiling of the numbers is the one of securityLimits.ts", () => {
    const limits = securityLimits.backupSettings;
    const pairs: [BackupSettingId, { min: unknown; max: number }][] = [
      ["backupEveryHours", limits.everyHours],
      ["backupClosingMinutes", limits.closingCopyMinutes],
      ["backupFullEveryDays", limits.fullEveryDays],
      ["backupKeepFrequent", limits.frequentKept],
      ["backupKeepDaily", limits.dailyKept],
      ["backupKeepWeekly", limits.weeklyKept],
      ["backupKeepMonthly", limits.monthlyKept],
      ["backupAnnualNoticeDays", limits.annualNoticeDays],
      ["backupKeepManual", limits.manualKept],
      ["backupTestEveryDays", limits.restoreTestDays],
      ["backupTestMinutes", limits.restoreTestMinutes],
      ["backupTestSlowMinutes", limits.restoreTestWarnMinutes],
      ["backupFreeSpacePercent", limits.freeSpacePct],
      ["backupSizeJumpPercent", limits.sizeChangePct],
    ];
    expect(pairs).toHaveLength(Object.keys(limits).length - 1);
    for (const [id, { min, max }] of pairs) expect(backupSettings[id]).toMatchObject({ min, max });
    const { min, max } = limits.annualYears;
    expect(backupSettings.backupAnnualYears).toMatchObject({
      min: { produccion: min.production, pruebas: min.tests },
      max,
    });
  });

  it("RF-CF-04: a whole number in range only", () => {
    expect(isBackupSettingInRange("backupEveryHours", 2.5, "produccion")).toBe(false);
  });

  it("RF-CF-17: a value stored before the limits changed counts as the nearest limit", () => {
    const values = backupSettingValues({ backupEveryHours: 12, backupKeepDaily: 0, other: 5 }, "produccion");
    expect([values.backupEveryHours, values.backupKeepDaily]).toEqual([8, 1]);
    expect(values).not.toHaveProperty("other");
  });

  it("ADR-0048 §9: the other numbers of the copies start at three tries, 2 s, 60 s and parts of 8 MiB", () => {
    const values = backupSettingValues({}, "pruebas");
    expect([
      values.backupDriveTries,
      values.backupRetrySeconds,
      values.backupDriveTimeoutSeconds,
      values.backupUploadPartMebibytes,
    ]).toEqual([3, 2, 60, 8]);
  });
});

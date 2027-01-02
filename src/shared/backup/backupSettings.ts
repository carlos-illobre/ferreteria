// The backup settings of Administración (RF-CF-04, RF-CF-09, RF-CF-10, RF-CF-13, RF-CF-18, ADR-0048 §8), stored in
// param like every parameter (value_e4, ten-thousandths of the unit) and changed with backups.settings, confirming
// first. The initial value depends on the environment; the minimum and maximum of the 15 numbers are security
// floors and ceilings, read from securityLimits.ts. The switches are 1 (yes) or 0 (no).
import { securityLimits } from "../security/securityLimits";
import type { BackupEnvironment } from "./backupEnvironment";

export type BackupSettingUnit =
  | "hours"
  | "minutes"
  | "seconds"
  | "days"
  | "years"
  | "copies"
  | "percent"
  | "switch"
  | "times"
  | "mebibytes";

export interface BackupSettingDeclaration {
  unit: BackupSettingUnit;
  initial: number | Readonly<Record<BackupEnvironment, number>>;
  min: number | Readonly<Record<BackupEnvironment, number>>;
  max: number;
}

const byEnvironment = (produccion: number, pruebas: number): Record<BackupEnvironment, number> => ({
  produccion,
  pruebas,
});

const limits = securityLimits.backupSettings;
const noYes = { unit: "switch", initial: 0, min: 0, max: 1 } as const;
const yesNo = { unit: "switch", initial: 1, min: 0, max: 1 } as const;

export const backupSettings = {
  backupEveryHours: { unit: "hours", initial: byEnvironment(2, 8), ...limits.everyHours },
  backupClosingCopy: yesNo,
  backupClosingMinutes: { unit: "minutes", initial: 15, ...limits.closingCopyMinutes },
  backupSkipUnchanged: yesNo,
  // RF-CF-34: full every time (0), or a full one every so many days and incremental ones in between (1).
  backupIncremental: noYes,
  backupFullEveryDays: { unit: "days", initial: 7, ...limits.fullEveryDays },
  backupKeepFrequent: { unit: "copies", initial: byEnvironment(8, 0), ...limits.frequentKept },
  backupKeepDaily: { unit: "copies", initial: byEnvironment(7, 3), ...limits.dailyKept },
  backupKeepWeekly: { unit: "copies", initial: byEnvironment(4, 1), ...limits.weeklyKept },
  backupKeepMonthly: { unit: "copies", initial: byEnvironment(12, 0), ...limits.monthlyKept },
  backupAnnualYears: {
    unit: "years",
    initial: byEnvironment(10, 0),
    min: byEnvironment(limits.annualYears.min.production, limits.annualYears.min.tests),
    max: limits.annualYears.max,
  },
  backupAnnualNoticeDays: { unit: "days", initial: 30, ...limits.annualNoticeDays },
  backupKeepManual: { unit: "copies", initial: byEnvironment(3, 1), ...limits.manualKept },
  backupTestEveryDays: { unit: "days", initial: 7, ...limits.restoreTestDays },
  backupTestMinutes: { unit: "minutes", initial: 60, ...limits.restoreTestMinutes },
  // RTO (RNF-16): the restore test is compared with it.
  backupTestSlowMinutes: { unit: "minutes", initial: 120, ...limits.restoreTestWarnMinutes },
  backupFreeSpacePercent: { unit: "percent", initial: 10, ...limits.freeSpacePct },
  backupSizeJumpPercent: { unit: "percent", initial: 50, ...limits.sizeChangePct },
  // RF-CF-32: what goes besides the database (backupFileKinds).
  backupFilesPhotos: noYes,
  backupFilesDocuments: noYes,
  backupFilesSheets: noYes,
  backupFilesCaptures: noYes,
  // The other numbers of the copies (business, not security): their field is of «Todo número se configura en
  // Administración». Retries of a request to Drive after the first try, on a network error or a 5xx (ADR-0048 §9).
  backupDriveTries: { unit: "times", initial: 3, min: 1, max: 5 },
  // Seconds before the first retry; each next one waits twice as long.
  backupRetrySeconds: { unit: "seconds", initial: 2, min: 1, max: 60 },
  // Seconds a request to Drive may take before it counts as a network error.
  backupDriveTimeoutSeconds: { unit: "seconds", initial: 60, min: 10, max: 600 },
  // Size of each part of the resumable upload (Drive takes multiples of 256 KiB; the probe used 8 MiB, §13).
  backupUploadPartMebibytes: { unit: "mebibytes", initial: 8, min: 1, max: 64 },
} as const satisfies Record<string, BackupSettingDeclaration>;

export type BackupSettingId = keyof typeof backupSettings;

export type BackupSettingValues = Record<BackupSettingId, number>;

// «Hay cambios sin copiar»: past twice the most that may be lost (RPO), a copy was due and did not go (RF-CF-13).
export const uncopiedAlertHours = ({
  backupEveryHours,
}: Pick<BackupSettingValues, "backupEveryHours">): number => backupEveryHours * 2;

// The security configuration file (RF-CF-17, ADR-0049 §6): every number that, weakened, puts access or data at
// risk. One entry per number, with its name and what it is for; it changes only by PR, never from Administración
// nor in param. Server and screens read the same entry. It never holds secrets, hosts or addresses.
export const securityLimits = {
  // ADR-0048 §8: the floors and ceilings of the backup settings of Administración, so a stolen session with
  // backups.manage cannot leave the system without copies nor without the legal ones.
  // Hours between copies within the shop's hours (the RPO): at least one every 8 hours.
  backupEveryHours: { min: 1, max: 8 },
  // Minutes after closing for the closing copy, which holds the whole day.
  backupClosingMinutes: { min: 0, max: 120 },
  // Frequent, daily, weekly, monthly and manual copies kept: at least one daily.
  backupKeepFrequent: { min: 0, max: 48 },
  backupKeepDaily: { min: 1, max: 60 },
  backupKeepWeekly: { min: 0, max: 52 },
  backupKeepMonthly: { min: 0, max: 120 },
  backupKeepManual: { min: 0, max: 20 },
  // Years each annual copy is kept: at least 10 in production, for the legal keeping of records (ADR-0048 §11.8).
  backupAnnualYears: { min: { produccion: 10, pruebas: 0 }, max: 30 },
  // Days of notice before an annual copy is deleted.
  backupAnnualNoticeDays: { min: 7, max: 90 },
  // Days between restore tests: at least one a month.
  backupTestEveryDays: { min: 1, max: 30 },
  // Minutes after closing for the restore test, which always comes after the closing copy.
  backupTestMinutes: { min: 15, max: 600 },
  // Minutes the restore test (both copies) may take before it warns.
  backupTestSlowMinutes: { min: 5, max: 240 },
  // Minimum free space on the server, in % of the disk, to build a copy.
  backupFreeSpacePercent: { min: 5, max: 50 },
  // % a copy may change in size before it warns (a copy that shrinks may be lost or encrypted data).
  backupSizeJumpPercent: { min: 10, max: 500 },
  // Hours with changes not copied before it warns.
  backupUncopiedHours: { min: 1, max: 24 },
  // ADR-0048 §3.1: minutes the state of «Conectar Google Drive» lasts; one alive longer is easier to reuse.
  driveConnectStateMinutes: 10,
  // ADR-0048 §6, §8: the closing copy runs every day; on a day with no closing time (the shop's hours empty, or the
  // closing copy turned off) it runs at this time of Argentina.
  backupClosingFallbackTime: { hour: 23, minute: 0 },
} as const;

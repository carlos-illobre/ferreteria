// RF-CF-32, ADR-0048 §17: what the copies would take in each Google Drive with the settings chosen, now and in a year: the copies of the
// database the retention keeps, at today's size (in a year, at the size it will have by then), and the files that go
// along, once each. An estimate: a copy made before was smaller, so it is rather over than under.
import { sumBy } from "../arrays/sumBy";
import { backupFileKinds, chosenFileKinds, type BackupFileKind } from "./backupFileKinds";
import type { BackupSettingValues } from "./backupSettings";

export interface SpaceFacts {
  // The last good copy; null: none yet.
  copyBytes: number | null;
  // How much bigger a copy gets in a month, from the ones made; null: too little history.
  monthlyGrowthBytes: number | null;
  files: Record<BackupFileKind, { count: number; bytes: number }>;
}

export interface SpaceEstimate {
  copies: number;
  database: number;
  files: { kind: BackupFileKind; bytes: number }[];
  today: number;
  // Without history, as if the database did not grow: only the annual copies add up.
  inAYear: number;
}

const keptNow = (settings: BackupSettingValues): number =>
  settings.backupKeepFrequent +
  settings.backupKeepDaily +
  settings.backupKeepWeekly +
  settings.backupKeepMonthly +
  settings.backupKeepManual +
  Math.min(1, settings.backupAnnualYears);

const months = 12;

// The monthly ones kept in a year, each of the size it had in its month; the rest are of the last weeks.
const databaseInAYear = (settings: BackupSettingValues, copyBytes: number, growth: number): number => {
  const then = copyBytes + growth * months;
  const monthly = Math.min(settings.backupKeepMonthly, months);
  const older = Array.from({ length: monthly }, (_, at) => then - growth * at);
  const recent = keptNow(settings) - settings.backupKeepMonthly;
  // Past a year back they are as today's.
  const before = (settings.backupKeepMonthly - monthly) * copyBytes;
  const firstAnnual = settings.backupAnnualYears > 1 ? copyBytes : 0;
  return sumBy(older, (bytes) => bytes) + recent * then + before + firstAnnual;
};

export const estimateSpace = (
  settings: BackupSettingValues,
  { copyBytes, monthlyGrowthBytes, files }: SpaceFacts,
): SpaceEstimate | null => {
  if (copyBytes === null) return null;
  const chosen = chosenFileKinds(settings);
  const taken = backupFileKinds
    .filter((kind) => chosen.includes(kind))
    .map((kind) => ({ kind, bytes: files[kind].bytes }));
  const filesBytes = sumBy(taken, ({ bytes }) => bytes);
  const copies = keptNow(settings);
  const database = copies * copyBytes;
  return {
    ...{ copies, database, files: taken, today: database + filesBytes },
    inAYear: databaseInAYear(settings, copyBytes, monthlyGrowthBytes ?? 0) + filesBytes,
  };
};

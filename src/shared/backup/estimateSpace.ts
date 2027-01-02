// RF-CF-32, ADR-0048 §17: what the copies would take in each Google Drive with the settings chosen, now and in a year: the copies of the
// database the retention keeps, at today's size (in a year, at the size it will have by then), and the files that go
// along, once each. An estimate: a copy made before was smaller, so it is rather over than under.
import { sumBy } from "../arrays/sumBy";
import { backupFileKinds, chosenFileKinds, type BackupFileKind } from "./backupFileKinds";
import type { BackupSettingValues } from "./backupSettings";

export interface SpaceFacts {
  // The last full copy; null: none yet.
  copyBytes: number | null;
  // What the last incremental ones took, on average; null: none yet.
  incrementalBytes: number | null;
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
  // With incremental ones and none made yet: their size is a guess.
  isGuess: boolean;
}

// RF-CF-34: what an incremental copy takes before any was made, of a full one: measured with invented data on the real
// schema (ADR-0048 §18). Once there are some, their own size.
const guessedShare = 0.15;

interface Recent {
  copies: number;
  // How many full ones they take as much as.
  asFull: number;
}

// The frequent and the daily ones, the only ones that may be incremental: a full one for each so many days of the daily ones
// kept, and one more, which the oldest of them still need.
const recentOnes = (settings: BackupSettingValues, share: number): Recent => {
  const copies = settings.backupKeepFrequent + settings.backupKeepDaily;
  if (settings.backupIncremental === 0) return { copies, asFull: copies };
  const fulls = Math.ceil(settings.backupKeepDaily / settings.backupFullEveryDays);
  return { copies: copies + 1, asFull: fulls + 1 + (copies - fulls) * share };
};

// The rest but the monthly ones, always full.
const otherOnes = (settings: BackupSettingValues): number =>
  settings.backupKeepWeekly + settings.backupKeepManual + Math.min(1, settings.backupAnnualYears);

const months = 12;

// The monthly ones kept in a year, each of the size it had in its month; the rest are of the last weeks.
const databaseInAYear = (
  settings: BackupSettingValues,
  { copyBytes, growth, recent }: { copyBytes: number; growth: number; recent: number },
): number => {
  const then = copyBytes + growth * months;
  const monthly = Math.min(settings.backupKeepMonthly, months);
  const older = Array.from({ length: monthly }, (_, at) => then - growth * at);
  // Past a year back they are as today's.
  const before = (settings.backupKeepMonthly - monthly) * copyBytes;
  const firstAnnual = settings.backupAnnualYears > 1 ? copyBytes : 0;
  return sumBy(older, (bytes) => bytes) + (recent + otherOnes(settings)) * then + before + firstAnnual;
};

export const estimateSpace = (
  settings: BackupSettingValues,
  { copyBytes, incrementalBytes, monthlyGrowthBytes, files }: SpaceFacts,
): SpaceEstimate | null => {
  if (copyBytes === null) return null;
  const chosen = chosenFileKinds(settings);
  const taken = backupFileKinds
    .filter((kind) => chosen.includes(kind))
    .map((kind) => ({ kind, bytes: files[kind].bytes }));
  const filesBytes = sumBy(taken, ({ bytes }) => bytes);
  const share = incrementalBytes === null ? guessedShare : incrementalBytes / copyBytes;
  const recent = recentOnes(settings, share);
  const older = otherOnes(settings) + settings.backupKeepMonthly;
  const copies = recent.copies + older;
  const database = Math.round((recent.asFull + older) * copyBytes);
  const growth = monthlyGrowthBytes ?? 0;
  return {
    ...{ copies, database, files: taken, today: database + filesBytes },
    inAYear: Math.round(databaseInAYear(settings, { copyBytes, growth, recent: recent.asFull })) + filesBytes,
    isGuess: settings.backupIncremental === 1 && incrementalBytes === null,
  };
};

// The retention of the copies (RF-CF-10, ADR-0048 §7): grandfather-father-son plus the legal annual. The last N of
// each kind are kept, and each annual N years. Each copy keeps what the settings said when it was made: lowering a
// number rules for the copies made from then on, and those already made keep the time they had; raising one keeps
// them longer too. Never the last good copy, and never an annual before its time.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupCopyKind } from "@shared/backup/types";
import { latestDate } from "./latestDate";

export interface KeptCopy {
  id: string;
  kind: BackupCopyKind;
  startedAt: string;
  keepCount: number | null;
  keepUntil: string | null;
}

export type Keep = Pick<KeptCopy, "keepCount" | "keepUntil">;

const keptCounts = {
  frecuente: "backupKeepFrequent",
  diaria: "backupKeepDaily",
  semanal: "backupKeepWeekly",
  mensual: "backupKeepMonthly",
  manual: "backupKeepManual",
} as const;

const yearsAfter = (instant: string, years: number): string => {
  const date = new Date(instant);
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return date.toISOString();
};

// What a new copy is kept for.
export const keepOf = (
  copy: { kind: BackupCopyKind; startedAt: string },
  settings: BackupSettingValues,
): Keep =>
  copy.kind === "anual"
    ? { keepCount: null, keepUntil: yearsAfter(copy.startedAt, settings.backupAnnualYears) }
    : { keepCount: settings[keptCounts[copy.kind]], keepUntil: null };

// When an annual copy goes: the later of what it was made with and what the settings say today.
export const annualUntil = (copy: KeptCopy, settings: BackupSettingValues): string => {
  const today = yearsAfter(copy.startedAt, settings.backupAnnualYears);
  return copy.keepUntil !== null && copy.keepUntil > today ? copy.keepUntil : today;
};

const keptCount = (copy: KeptCopy, settings: BackupSettingValues): number =>
  Math.max(copy.keepCount ?? 0, settings[keptCounts[copy.kind as keyof typeof keptCounts]]);

interface Sorting {
  settings: BackupSettingValues;
  now: string;
  // A date that has surely come (sureNow), for the annuals; null: none goes yet.
  sure: string | null;
  // The last good copy: never deleted.
  lastId: string;
}

// The copies that go to the trash, of the ones kept (any order).
export const surplusOf = <C extends KeptCopy>(
  copies: readonly C[],
  { settings, now, sure, lastId }: Sorting,
): C[] => {
  // Those dated ahead (latestDate) after the rest, each group by its date: back on time, they are the first to go.
  const latest = latestDate(new Date(now));
  const isAhead = ({ startedAt }: C): number => Number(startedAt > latest);
  const newest = [...copies].sort(
    (one, other) => isAhead(one) - isAhead(other) || other.startedAt.localeCompare(one.startedAt),
  );
  const isSurplus = (copy: C): boolean => {
    if (copy.kind === "anual") return sure !== null && annualUntil(copy, settings) <= sure;
    const rank = newest.filter((other) => other.kind === copy.kind).indexOf(copy);
    return rank >= keptCount(copy, settings);
  };
  return newest.filter((copy) => copy.id !== lastId && isSurplus(copy));
};

// The kind of a copy (RF-CF-10, ADR-0048 §7), decided before it starts. The closing copy is the annual if the year
// has no good one yet; if not, the monthly (of the month), the weekly (Monday to Sunday) or the daily (of the day),
// each one counting the higher kinds as its own. The copies of the hours are frequent. A scheduled copy that failed
// hands its kind to the next good one; one skipped for having no changes leaves it to the next closing copy, which
// finds its period still without it. With the closing copy off, the first good copy of the day takes the kind. Days,
// weeks, months and years are Argentina's (ADR-0023 §5). A kind kept 0 times (no annuals in pruebas) is never made.
import type { Kysely } from "kysely";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupCopyKind, BackupRunStatus } from "@shared/backup/types";
import { addDays } from "@modules/es-ar/shared/addDays";
import { shopTime } from "@shared/shopHours/shopTime";
import type { Database } from "@backend/db/schema";
import { latestDate } from "./latestDate";

// What asks for the copy: the timer (C13), in the hours or at the closing, or «Hacer una copia ahora» (C16).
export type CopyRequest = "frequent" | "closing" | "manual";

type Scheduled = Exclude<BackupCopyKind, "manual">;
type Tier = Exclude<Scheduled, "frecuente">;

export interface PastRun {
  kind: Scheduled;
  status: Extract<BackupRunStatus, "done" | "failed">;
  startedAt: string;
}

const ranked: readonly Scheduled[] = ["frecuente", "diaria", "semanal", "mensual", "anual"];
const tiers: readonly Tier[] = ["anual", "mensual", "semanal", "diaria"];
// Enough past for a year, a week across it, and the failures since the last good copy.
export const pastDays = 400;
const dayMs = 86_400_000;
// The longest a period lasts, with room for the zone: older copies cannot be of the period of now.
const spanDays: Readonly<Record<Tier, number>> = { anual: 367, mensual: 32, semanal: 8, diaria: 2 };

const higher = (one: Scheduled, other: Scheduled | null): Scheduled =>
  other && ranked.indexOf(other) > ranked.indexOf(one) ? other : one;

const periodOf = (tier: Tier, instant: string): string => {
  const day = shopTime.dayOf(new Date(instant));
  if (tier === "anual") return day.slice(0, 4);
  if (tier === "mensual") return day.slice(0, 7);
  return tier === "semanal" ? addDays(day, -shopTime.weekdayOf(day)) : day;
};

const isKept = (tier: Tier, settings: BackupSettingValues): boolean =>
  ({
    anual: settings.backupAnnualYears,
    mensual: settings.backupKeepMonthly,
    semanal: settings.backupKeepWeekly,
    diaria: settings.backupKeepDaily,
  })[tier] > 0;

// The highest kind whose period has no good copy of it or above.
const owedKind = (now: string, runs: readonly PastRun[], settings: BackupSettingValues): Tier | null => {
  const good = runs.filter(({ status }) => status === "done");
  const isOwed = (tier: Tier): boolean => {
    const since = new Date(Date.parse(now) - spanDays[tier] * dayMs).toISOString();
    const period = periodOf(tier, now);
    return !good.some(
      (run) =>
        run.startedAt >= since &&
        ranked.indexOf(run.kind) >= ranked.indexOf(tier) &&
        periodOf(tier, run.startedAt) === period,
    );
  };
  return tiers.find((tier) => isKept(tier, settings) && isOwed(tier)) ?? null;
};

// The highest kind of the scheduled copies that failed since the last good one (runs, newest first).
const inheritedKind = (runs: readonly PastRun[]): Scheduled | null => {
  const lastGood = runs.findIndex(({ status }) => status === "done");
  const failed = runs.slice(0, lastGood === -1 ? runs.length : lastGood);
  return failed.reduce<Scheduled | null>((kind, run) => higher(run.kind, kind), null);
};

interface Deciding {
  now: string;
  // The scheduled copies that ended done or failed, newest first.
  runs: readonly PastRun[];
  settings: BackupSettingValues;
}

const scheduledKind = (request: "frequent" | "closing", { now, runs, settings }: Deciding): Scheduled => {
  const inherited = inheritedKind(runs);
  const isClosingOn = settings.backupClosingCopy === 1;
  if (request === "frequent" && isClosingOn) return higher("frecuente", inherited);
  // The closing copy is at least the daily; with it off, a copy whose day already has its daily is frequent.
  const owed = owedKind(now, runs, settings) ?? (isClosingOn ? "diaria" : "frecuente");
  return higher(owed, inherited);
};

export const copyKindOf = (request: CopyRequest, deciding: Deciding): BackupCopyKind =>
  request === "manual" ? "manual" : scheduledKind(request, deciding);

export const pastRuns = (db: Kysely<Database>, now: Date): Promise<PastRun[]> =>
  db
    .selectFrom("backup_run")
    .select(["copy_kind as kind", "status", "started_at as startedAt"])
    .where("operation", "=", "copy")
    .where("copy_kind", "!=", "manual")
    .where("status", "in", ["done", "failed"])
    .where("started_at", ">=", new Date(now.getTime() - pastDays * dayMs).toISOString())
    // Not those of a clock that was ahead and is back.
    .where("started_at", "<=", latestDate(now))
    .orderBy("started_at", "desc")
    .orderBy("id", "desc")
    .$narrowType<PastRun>()
    .execute();

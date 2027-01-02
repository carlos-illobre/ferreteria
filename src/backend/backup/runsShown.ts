// The operations of the copies as «Copias de seguridad» shows them (CU-20 «ver el estado», RF-CF-12, RF-CF-20): the
// last copy, the last restore test and the last operations, newest first, each with when it started and, when it
// failed or is an alert, why in plain words (backupReasons); a copy skipped for having no changes says since which.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { backupReasons } from "@shared/backup/backupReasons";
import type { BackupData, BackupOperation, BackupRunShown } from "@shared/backup/types";
import { driveName } from "@shared/backup/driveSlots";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import { whenText } from "@backend/app/whenText";
import { missedCopies } from "./copyPlaces";
import type { Database } from "@backend/db/schema";

// RF-CF-20: the last operations the screen lists.
const shownRuns = 20;

const columns = [
  "id",
  "operation",
  "copy_kind",
  "status",
  "started_at",
  "finished_at",
  "size_bytes",
  "reason",
  "reason_params",
] as const;

type RunRow = Pick<Database["backup_run"], (typeof columns)[number]>;

interface ReasonText {
  params: v.GenericSchema;
  text: (params: never) => string;
}

// A reason this version does not know, or parameters out of shape, say nothing rather than break the screen.
const reasonText = (reason: string, params: string | null): string | null => {
  const declared = (backupReasons as Record<string, ReasonText | undefined>)[reason];
  if (!declared) return null;
  const parsed = v.safeParse(declared.params, JSON.parse(String(params)));
  return parsed.success ? declared.text(parsed.output as never) : null;
};

// «Sin cambios desde la copia de las 15:00», or «del 09/12, 17:15» when it was another day.
const unchangedText = async (db: Kysely<Database>, run: RunRow): Promise<string> => {
  const previous = await db
    .selectFrom("backup_run")
    .select("started_at")
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("started_at", "<", run.started_at)
    .orderBy("started_at", "desc")
    .executeTakeFirst();
  if (!previous) return "Sin cambios desde la última copia";
  const at = new Date(previous.started_at);
  const day = businessDay(at);
  const when = day === businessDay(new Date(run.started_at)) ? "de las" : `del ${dayMonth(day)},`;
  return `Sin cambios desde la copia ${when} ${shopClock(at)}`;
};

// RF-CF-31: a good copy says in which Drives it is not.
const missedText = async (db: Kysely<Database>, run: RunRow): Promise<string | null> => {
  const missed = (await missedCopies(db))
    .filter(({ runId }) => runId === run.id)
    .map(({ slot }) => driveName(slot));
  return missed.length > 0 ? `No llegó a ${missed.join(" ni a ")}` : null;
};

const textOf = (db: Kysely<Database>, run: RunRow): Promise<string | null> | string | null => {
  if (run.reason !== null) return reasonText(run.reason, run.reason_params);
  if (run.status === "unchanged") return unchangedText(db, run);
  return run.operation === "copy" && run.status === "done" ? missedText(db, run) : null;
};

const shown = async (db: Kysely<Database>, run: RunRow, now: Date): Promise<BackupRunShown> => ({
  id: run.id,
  operation: run.operation,
  copyKind: run.copy_kind,
  status: run.status,
  when: whenText(new Date(run.started_at), now),
  sizeBytes: run.size_bytes,
  text: await textOf(db, run),
});

const latest = (db: Kysely<Database>, operation?: BackupOperation) => {
  const query = db
    .selectFrom("backup_run")
    .select(columns)
    .orderBy("started_at", "desc")
    .orderBy("id", "desc");
  return operation ? query.where("operation", "=", operation) : query;
};

const durationOf = ({ started_at, finished_at }: RunRow): number | null =>
  finished_at === null ? null : Date.parse(finished_at) - Date.parse(started_at);

export const runsShown = async (
  db: Kysely<Database>,
  now: Date,
): Promise<Pick<BackupData, "lastCopy" | "lastTest" | "runs">> => {
  const copy = await latest(db, "copy").executeTakeFirst();
  const test = await latest(db, "test").executeTakeFirst();
  const runs = await latest(db).limit(shownRuns).execute();
  return {
    lastCopy: copy ? await shown(db, copy, now) : null,
    lastTest: test ? { ...(await shown(db, test, now)), durationMs: durationOf(test) } : null,
    runs: await Promise.all(runs.map((run) => shown(db, run, now))),
  };
};
